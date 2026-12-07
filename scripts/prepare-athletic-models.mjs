import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { Matrix3, Matrix4, Vector3 } from 'three'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { athleticMask } from './athletic-landmarks.mjs'

const models = new URL('../models/', import.meta.url)
const output = new URL('experimental/', models)
const sources = {
  male: 'anatomy_study_-_male_bodybuilder.glb',
  female: 'woman_body_builder_basemesh.glb',
}

function parseGlb(file) {
  assert.equal(file.toString('ascii', 0, 4), 'glTF')
  assert.equal(file.readUInt32LE(4), 2)
  const end = 20 + file.readUInt32LE(12)
  const gltf = JSON.parse(file.toString('utf8', 20, end))
  assert(!gltf.extensionsRequired?.length, 'Este conversor espera o GLB original sem extensões obrigatórias.')
  const body = file.subarray(end + 8)
  function accessor(id) {
    const item = gltf.accessors[id]
    const view = gltf.bufferViews[item.bufferView]
    const start = (view.byteOffset ?? 0) + (item.byteOffset ?? 0)
    const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
    const types = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }
    const Type = types[item.componentType]
    assert(Type && !item.sparse && view.buffer === 0)
    const packedStride = sizes[item.type] * Type.BYTES_PER_ELEMENT
    assert(!view.byteStride || view.byteStride === packedStride, 'Accessor intercalado inesperado.')
    return new Type(body.buffer, body.byteOffset + start, item.count * sizes[item.type])
  }
  return { gltf, accessor }
}

function scenePrimitives({ gltf, accessor }) {
  const primitives = []
  const direction = new Vector3()
  const point = new Vector3()
  const min = new Vector3(Infinity, Infinity, Infinity)
  const max = new Vector3(-Infinity, -Infinity, -Infinity)
  function visit(index, parent) {
    const node = gltf.nodes[index]
    const local = new Matrix4()
    if (node.matrix) local.fromArray(node.matrix)
    else assert(!node.translation && !node.rotation && !node.scale, 'Transformação inesperada no arquivo de origem.')
    const world = parent.clone().multiply(local)
    if (node.mesh !== undefined) {
      const normalTransform = new Matrix3().getNormalMatrix(world)
      for (const primitive of gltf.meshes[node.mesh].primitives) {
        assert((primitive.mode ?? 4) === 4 && primitive.indices !== undefined && world.determinant() > 0)
        const positions = Float32Array.from(accessor(primitive.attributes.POSITION))
        const normals = Float32Array.from(accessor(primitive.attributes.NORMAL))
        for (let i = 0; i < positions.length; i += 3) {
          point.fromArray(positions, i).applyMatrix4(world).toArray(positions, i)
          direction.fromArray(normals, i).applyNormalMatrix(normalTransform).toArray(normals, i)
          min.min(point)
          max.max(point)
        }
        primitives.push({ positions, normals, indices: accessor(primitive.indices) })
      }
    }
    for (const child of node.children ?? []) visit(child, world)
  }
  for (const root of gltf.scenes[gltf.scene ?? 0].nodes) visit(root, new Matrix4())
  return { primitives, min, max }
}

function weld({ primitives, min, max }, flipFront, smoothSurface) {
  const vertices = new Map()
  const positions = []
  const normals = []
  const indices = []
  const faces = new Set()
  const center = min.clone().add(max).multiplyScalar(.5)
  const scale = 2 / (max.y - min.y)
  let sourceTriangles = 0

  for (const part of primitives) {
    const remap = new Uint32Array(part.positions.length / 3)
    for (let i = 0; i < part.positions.length; i += 3) {
      const x = (part.positions[i] - center.x) * scale * flipFront
      const y = (part.positions[i + 1] - center.y) * scale
      const z = (part.positions[i + 2] - center.z) * scale * flipFront
      const nx = part.normals[i] * flipFront, ny = part.normals[i + 1], nz = part.normals[i + 2] * flipFront
      const grid = smoothSurface ? 2e5 : 1e6
      const space = `${Math.round(x * grid)}:${Math.round(y * grid)}:${Math.round(z * grid)}`
      const key = smoothSurface ? space : `${space}:${Math.round(nx * 1e4)}:${Math.round(ny * 1e4)}:${Math.round(nz * 1e4)}`
      let vertex = vertices.get(key)
      if (vertex === undefined) {
        vertex = positions.length / 3
        vertices.set(key, vertex)
        positions.push(x, y, z)
        normals.push(nx, ny, nz)
      } else if (smoothSurface) {
        normals[vertex * 3] += nx
        normals[vertex * 3 + 1] += ny
        normals[vertex * 3 + 2] += nz
      }
      remap[i / 3] = vertex
    }
    sourceTriangles += part.indices.length / 3
    for (let i = 0; i < part.indices.length; i += 3) {
      const a = remap[part.indices[i]], b = remap[part.indices[i + 1]], c = remap[part.indices[i + 2]]
      if (a === b || b === c || c === a) continue
      const low = Math.min(a, b, c), high = Math.max(a, b, c)
      const key = `${low}:${a + b + c - low - high}:${high}`
      if (faces.has(key)) continue
      faces.add(key)
      indices.push(a, b, c)
    }
  }
  if (smoothSurface) {
    const direction = new Vector3()
    for (let i = 0; i < normals.length; i += 3) direction.fromArray(normals, i).normalize().toArray(normals, i)
  }
  return { indices: Uint32Array.from(indices), positions: Float32Array.from(positions), normals: Float32Array.from(normals), sourceTriangles }
}

function compact({ indices, positions, normals }, targetTriangles, body) {
  const [faces, error] = MeshoptSimplifier.simplifyWithAttributes(
    indices, positions, 3, normals, 3, [.16, .16, .16], null,
    Math.min(indices.length, targetTriangles * 3), .002, ['Regularize'],
  )
  const [remap, count] = MeshoptSimplifier.compactMesh(faces)
  const points = Buffer.alloc(count * 8)
  const directions = Buffer.alloc(count * 4)
  const zones = Buffer.alloc(count * 4)
  const regionCounts = new Array(21).fill(0)
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  for (let vertex = 0; vertex < remap.length; vertex++) {
    const dest = remap[vertex]
    if (dest === 0xffffffff) continue
    const [region, opacity] = athleticMask(body, positions[vertex * 3], positions[vertex * 3 + 1], normals[vertex * 3 + 2])
    zones[dest * 4] = region
    zones[dest * 4 + 1] = opacity
    regionCounts[region]++
    for (let axis = 0; axis < 3; axis++) {
      const position = Math.round(positions[vertex * 3 + axis] * 32767)
      points.writeInt16LE(position, dest * 8 + axis * 2)
      directions.writeInt8(Math.round(normals[vertex * 3 + axis] * 127), dest * 4 + axis)
      min[axis] = Math.min(min[axis], position)
      max[axis] = Math.max(max[axis], position)
    }
  }
  const useShort = count <= 65536
  const elements = useShort ? Uint16Array.from(faces) : faces
  return { count, points, directions, zones, regionCounts, min, max, elements, error, componentType: useShort ? 5123 : 5125 }
}

const meshopt = 'EXT_meshopt_compression'
const extensions = [meshopt, 'KHR_mesh_quantization']
const align = size => Math.ceil(size / 4) * 4

function encodeGlb(mesh, extras) {
  const chunks = []
  const views = []
  let packedSize = 0
  let decodedSize = 0
  function encode(data, count, byteStride, mode, target) {
    const compressed = MeshoptEncoder.encodeGltfBuffer(data, count, byteStride, mode, 0)
    views.push({
      buffer: 1, byteOffset: decodedSize, byteLength: data.byteLength, target,
      ...(mode === 'ATTRIBUTES' ? { byteStride } : {}),
      extensions: { [meshopt]: { buffer: 0, byteOffset: packedSize, byteLength: compressed.length, byteStride, count, mode } },
    })
    chunks.push(Buffer.from(compressed), Buffer.alloc(align(compressed.length) - compressed.length))
    packedSize += align(compressed.length)
    decodedSize += align(data.byteLength)
  }
  encode(mesh.points, mesh.count, 8, 'ATTRIBUTES', 34962)
  encode(mesh.directions, mesh.count, 4, 'ATTRIBUTES', 34962)
  encode(new Uint8Array(mesh.elements.buffer), mesh.elements.length, mesh.elements.BYTES_PER_ELEMENT, 'TRIANGLES', 34963)
  encode(mesh.zones, mesh.count, 4, 'ATTRIBUTES', 34962)
  const gltf = {
    asset: { version: '2.0', generator: 'frame athletic prototype', extras },
    extensionsUsed: extensions, extensionsRequired: extensions,
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, _ZONE: 3 }, indices: 2 }] }],
    accessors: [
      { bufferView: 0, componentType: 5122, count: mesh.count, normalized: true, type: 'VEC3', min: mesh.min, max: mesh.max },
      { bufferView: 1, componentType: 5120, count: mesh.count, normalized: true, type: 'VEC3' },
      { bufferView: 2, componentType: mesh.componentType, count: mesh.elements.length, type: 'SCALAR' },
      { bufferView: 3, componentType: 5121, count: mesh.count, type: 'VEC4' },
    ],
    bufferViews: views,
    buffers: [{ byteLength: packedSize }, { byteLength: decodedSize, extensions: { [meshopt]: { fallback: true } } }],
  }
  const json = Buffer.from(JSON.stringify(gltf))
  const jsonSize = align(json.length)
  const head = Buffer.alloc(20 + jsonSize + 8, 0x20)
  head.write('glTF')
  head.writeUInt32LE(2, 4)
  head.writeUInt32LE(head.length + packedSize, 8)
  head.writeUInt32LE(jsonSize, 12)
  head.write('JSON', 16)
  json.copy(head, 20)
  head.writeUInt32LE(packedSize, 20 + jsonSize)
  head.write('BIN\0', 24 + jsonSize)
  return Buffer.concat([head, ...chunks])
}

await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready, mkdir(output, { recursive: true })])
const manifest = {}
for (const [body, name] of Object.entries(sources)) {
  const input = await readFile(new URL(name, models))
  const model = parseGlb(input)
  const joined = weld(scenePrimitives(model), 1, body === 'female')
  const mesh = compact(joined, body === 'female' ? 115000 : 70000, body)
  assert(mesh.regionCounts.slice(1).every(count => count > 35), 'Uma região muscular está vazia.')
  const encoded = encodeGlb(mesh, {
    ...model.gltf.asset.extras,
    modifications: 'Uniform normalization, vertex welding, duplicate triangle removal, material replacement, quantization and Meshopt compression. Female mesh simplified.',
  })
  await writeFile(new URL(`${body}.glb`, output), encoded)
  manifest[body] = {
    originalBytes: input.length, bytes: encoded.length, originalTriangles: joined.sourceTriangles,
    triangles: mesh.elements.length / 3, vertices: mesh.count, simplificationError: mesh.error, regions: mesh.regionCounts.length - 1,
  }
}
await writeFile(new URL('manifest.json', output), JSON.stringify(manifest, null, 2))
console.table(manifest)

import type { BodyModel } from '../../config/preferences.ts'

export const athleticPath = '/models/experimental/'
export const atlasPath = '/media/anatomia/'
export const athleticEnabled = Boolean(import.meta.env.DEV && import.meta.env.VITE_FRAME_ATHLETIC)

export function platePath(variant: string, body?: BodyModel) {
  return body ? `${athleticPath}${body}-${variant}` : `${atlasPath}${variant}`
}

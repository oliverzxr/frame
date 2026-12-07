import { existsSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  define: {
    'import.meta.env.VITE_FRAME_ATHLETIC': JSON.stringify(
      command === 'serve' && !isPreview && ['male', 'female'].every(
        body => existsSync(new URL(`./models/experimental/${body}-front.webp`, import.meta.url)),
      ),
    ),
  },
  server: {
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/models/anatomy_study_-_male_bodybuilder.glb', '**/models/woman_body_builder_basemesh.glb'],
    },
  },
}))

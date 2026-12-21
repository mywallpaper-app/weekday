import { addon } from '@mywallpaper/sdk/build'
import { defineConfig } from 'vite'
import definition from './addon.ts'

export default defineConfig({
  build: { license: { fileName: '.vite/license.json' } },
  plugins: [addon(definition)],
})

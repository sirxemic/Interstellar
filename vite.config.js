import { defineConfig } from 'vite'
import pkg from './package.json' with { type: 'json' }

export default defineConfig({
  // Relative URLs, so the build works under any GitHub Pages sub-path
  base: './',
  plugins: [{
    name: 'inject-version',
    transformIndexHtml: html => html.replaceAll('%APP_VERSION%', pkg.version)
  }]
})

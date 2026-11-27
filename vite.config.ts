import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'

// Read version from version.json
const versionPath = path.resolve(__dirname, 'version.json')
const versionData = JSON.parse(fs.readFileSync(versionPath, 'utf-8'))
const appVersion = `${versionData.major}.${versionData.minor}.${versionData.build}`

// =============================================================================
// App variants — one codebase, several apps.
//
//   npm run build              → Marcação Mestre          → dist/
//   npm run build:carnarvon    → Carnarvon Choir Cues     → dist/carnarvon/
//
// The variant is picked by Vite's --mode flag. Each variant has its own web
// path, public folder (manifest, service worker, icon, bundled audio), and
// HTML title. `index.html` uses %APP_*% placeholders filled in below.
// =============================================================================

type VariantId = 'marcacao' | 'carnarvon'

interface Variant {
  base: string
  publicDir: string
  outDir: string
  title: string
  shortTitle: string
  description: string
  themeColor: string
}

const VARIANTS: Record<VariantId, Variant> = {
  marcacao: {
    base: '/Marcacao-Mestre/',
    publicDir: 'public',
    outDir: 'dist',
    title: 'Marcação Mestre',
    shortTitle: 'Marcação',
    description: 'Capoeira music DJ app — tempo-grouped track grid with beat-synced transitions',
    themeColor: '#1a6b3c',
  },
  carnarvon: {
    base: '/Marcacao-Mestre/carnarvon/',
    publicDir: 'variants/carnarvon/public',
    outDir: 'dist/carnarvon',
    title: 'Carnarvon Choir Concert Cues',
    shortTitle: 'Choir Cues',
    description: 'Backing-track cue player for the Carnarvon choir Christmas show',
    themeColor: '#6D213C',
  },
}

/** Fills the %APP_*% placeholders in index.html from the active variant. */
function variantHtml(variant: Variant): Plugin {
  const values: Record<string, string> = {
    APP_BASE: variant.base,
    APP_TITLE: variant.title,
    APP_SHORT_TITLE: variant.shortTitle,
    APP_DESCRIPTION: variant.description,
    APP_THEME_COLOR: variant.themeColor,
  }
  return {
    name: 'app-variant-html',
    transformIndexHtml: {
      order: 'pre',
      handler: html => html.replace(/%(APP_[A-Z_]+)%/g, (match, key: string) => values[key] ?? match),
    },
  }
}

export default defineConfig(({ mode }) => {
  const variantId: VariantId = mode === 'carnarvon' ? 'carnarvon' : 'marcacao'
  const variant = VARIANTS[variantId]

  return {
    base: variant.base,
    publicDir: variant.publicDir,
    build: {
      outDir: variant.outDir,
      emptyOutDir: true,
    },
    plugins: [react(), variantHtml(variant)],
    define: {
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(appVersion),
      'import.meta.env.VITE_APP_VARIANT': JSON.stringify(variantId),
    },
    server: {
      headers: {
        'Cache-Control': 'no-store',
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  }
})

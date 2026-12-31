import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const defaultApi = 'http://127.0.0.1:5000'

// During local development an older Rohaa process may still occupy port 5000.
// Select one API at startup. Never retry a form submission on another server.
async function devApi() {
  try {
    const check = path => fetch(path, { signal: AbortSignal.timeout(1200), redirect: 'error' })
    const health = await (await check(defaultApi + '/api/health')).json()
    if (health.message !== 'Rohaa backend is running' || health.supportsReplies) return defaultApi
    const preview = 'http://127.0.0.1:5006'
    const info = await (await check(preview + '/api/health')).json()
    if (info.message === health.message && info.supportsReplies && info.preservesConfirmed && info.resolvesContradictions &&
        (await check(preview + '/api/auth/session')).ok) {
      console.info('Rohaa: port 5000 is running an older version. Using the local preview API on 5006.')
      return preview
    }
  } catch {
    // The API may start after Vite.
  }
  return defaultApi
}

export default defineConfig(async ({ command }) => ({

  server: {
    proxy: {
      '/api': command === 'serve' ? await devApi() : defaultApi
    }
  },

  devtools: {
    apply: 'serve',
  },

  plugins: [
    react(),
    tailwindcss()
  ],

}))

const baseUrl = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`

/** Resolve a file from public/ under Vite's configured deployment base path. */
export function publicAssetPath(path: string): string {
  return `${baseUrl}${path.replace(/^\/+/, '')}`
}

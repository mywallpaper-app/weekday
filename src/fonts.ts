/** Loads custom fonts from local file or verified media URL into `MWCustomFont`. */
export interface FontLoader {
  sync(fileUrl: string | undefined, mediaUrl: string | undefined): void
  stack(systemFamily: string): string
  dispose(): void
}

const CUSTOM_FAMILY = 'MWCustomFont'

export function createFontLoader(onChange: () => void): FontLoader {
  let activeFace: FontFace | undefined
  let loaded = false
  let lastKey = ''
  let token = 0

  function clearFace(): void {
    if (activeFace) {
      document.fonts.delete(activeFace)
      activeFace = undefined
    }
    if (loaded) {
      loaded = false
      onChange()
    }
  }

  async function loadCandidates(candidates: string[], runToken: number): Promise<void> {
    for (const url of candidates) {
      try {
        const escaped = url.replace(/["\\]/g, '\\$&')
        const face = new FontFace(CUSTOM_FAMILY, `url("${escaped}")`, { weight: '100 900' })
        await face.load()
        if (runToken !== token) return
        if (activeFace) document.fonts.delete(activeFace)
        document.fonts.add(face)
        activeFace = face
        loaded = true
        onChange()
        return
      } catch {
        // Try the next candidate or fall back cleanly to the system font.
      }
    }
    if (runToken === token) clearFace()
  }

  return {
    sync(fileUrl, mediaUrl) {
      const candidates = [fileUrl, mediaUrl].filter((url): url is string => Boolean(url))
      const key = candidates.join('\0')
      if (key === lastKey) return
      lastKey = key
      token += 1
      if (candidates.length === 0) {
        clearFace()
        return
      }
      void loadCandidates(candidates, token)
    },
    stack(systemFamily) {
      const clean = systemFamily.replace(/["'\\]/g, '').trim()
      const parts: string[] = []
      if (loaded) parts.push(`"${CUSTOM_FAMILY}"`)
      if (clean) parts.push(`"${clean}"`)
      parts.push('"Segoe UI"', 'system-ui', 'sans-serif')
      return parts.join(', ')
    },
    dispose() {
      token += 1
      if (activeFace) {
        document.fonts.delete(activeFace)
        activeFace = undefined
      }
      loaded = false
    },
  }
}

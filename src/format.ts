import type { SettingsOf } from '@mywallpaper/sdk'
import type definition from '../addon.ts'

export type Settings = SettingsOf<typeof definition>

const JAPANESE_DAYS = ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'] as const
const ENGLISH_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

export function localeOf(settings: Pick<Settings, 'locale'>): string | undefined {
  return settings.locale === 'system' ? undefined : settings.locale
}

function effectiveLang(settings: Pick<Settings, 'locale'>): string {
  return (localeOf(settings) ?? navigator.language ?? 'en').toLowerCase()
}

function parseCustomDays(raw: string): string[] | undefined {
  const parts = raw.split(',').map((item) => item.trim())
  return parts.length === 7 && parts.every(Boolean) ? parts : undefined
}

export function primaryWeekday(now: Date, settings: Settings): string {
  const custom = settings.useCustomNames ? parseCustomDays(settings.customDays) : undefined
  if (custom) return custom[now.getDay()]
  const locale = localeOf(settings)
  try {
    return new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(now)
  } catch {
    return ENGLISH_DAYS[now.getDay()]
  }
}

export interface RibbonItem {
  label: string
  active: boolean
}

export function ribbonDays(now: Date, settings: Settings): RibbonItem[] {
  const order = settings.weekStartsMonday ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6]
  const today = now.getDay()
  const custom = settings.useCustomNames ? parseCustomDays(settings.customDays) : undefined
  const locale = localeOf(settings)
  let shortFmt: Intl.DateTimeFormat | undefined
  if (!custom) {
    try {
      shortFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' })
    } catch {
      shortFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short' })
    }
  }
  return order.map((dayIndex) => {
    let label: string
    if (custom) {
      const chars = [...custom[dayIndex]]
      label = chars.length <= 4 ? custom[dayIndex] : chars.slice(0, 3).join('')
    } else {
      // 2024-01-07 is a Sunday; adding dayIndex (0..6) covers Sunday..Saturday.
      const ref = new Date(2024, 0, 7 + dayIndex, 12, 0, 0)
      label = (shortFmt?.format(ref) ?? ENGLISH_DAYS[dayIndex].slice(0, 3)).replace(/\.$/, '')
    }
    return { label, active: dayIndex === today }
  })
}

/** ISO-8601 week number (1..53) and ISO week-numbering year. */
export function isoWeek(now: Date): { week: number; year: number } {
  const utc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
  const day = utc.getUTCDay() || 7
  utc.setUTCDate(utc.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
  return { week, year: utc.getUTCFullYear() }
}

export function secondaryLabel(now: Date, settings: Settings): string {
  if (settings.secondaryMode === 'japanese') {
    return JAPANESE_DAYS[now.getDay()]
  }
  if (settings.secondaryMode === 'english') {
    return ENGLISH_DAYS[now.getDay()]
  }
  const { week, year } = isoWeek(now)
  const w = String(week).padStart(2, '0')
  const lang = effectiveLang(settings)
  if (lang.startsWith('fr') || lang.startsWith('es') || lang.startsWith('it') || lang.startsWith('pt')) {
    return `S${w} · ${year}`
  }
  if (lang.startsWith('de')) return `KW ${w} · ${year}`
  if (lang.startsWith('ru')) return `Нед ${w} · ${year}`
  if (lang.startsWith('zh')) return `第${w}周 · ${year}`
  if (lang.startsWith('ja')) return `第${w}週 · ${year}`
  if (lang.startsWith('ko')) return `${w}주차 · ${year}`
  return `W${w} · ${year}`
}

/** Milliseconds until local midnight plus a 50 ms safety margin so date rollover is complete. */
export function nextMidnightMs(now: Date): number {
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 50)
  return Math.max(100, midnight.getTime() - now.getTime())
}

interface Rgba {
  r: number
  g: number
  b: number
  a: number
}

export function parseHex(color: string): Rgba {
  const hex = color.startsWith('#') ? color.slice(1) : color
  const r = Number.parseInt(hex.slice(0, 2) || 'ff', 16)
  const g = Number.parseInt(hex.slice(2, 4) || 'ff', 16)
  const b = Number.parseInt(hex.slice(4, 6) || 'ff', 16)
  const a = hex.length >= 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1
  return {
    r: Number.isFinite(r) ? r : 255,
    g: Number.isFinite(g) ? g : 255,
    b: Number.isFinite(b) ? b : 255,
    a: Number.isFinite(a) ? a : 1,
  }
}

export function rgba(color: string, alphaFactor: number): string {
  const { r, g, b, a } = parseHex(color)
  const finalAlpha = Math.max(0, Math.min(1, a * alphaFactor))
  return `rgba(${r}, ${g}, ${b}, ${finalAlpha.toFixed(3)})`
}

export function withOpacity(color: string, opacityPercent: number): string {
  return rgba(color, opacityPercent / 100)
}

export function combinedShadow(
  shadowColor: string,
  shadowStrength: number,
  accentColor: string,
  glowStrength: number,
): string {
  const layers: string[] = []
  if (glowStrength > 0) {
    const g = glowStrength / 100
    layers.push(
      `0 0 ${Math.max(4, Math.round(g * 18))}px ${rgba(accentColor, g * 0.55)}`,
      `0 0 ${Math.max(10, Math.round(g * 44))}px ${rgba(accentColor, g * 0.28)}`,
    )
  }
  if (shadowStrength > 0) {
    const s = shadowStrength / 100
    layers.push(
      `0 2px ${Math.max(2, Math.round(s * 10))}px ${rgba(shadowColor, s * 0.58)}`,
      `0 ${Math.max(2, Math.round(s * 8))}px ${Math.max(6, Math.round(s * 26))}px ${rgba(shadowColor, s * 0.34)}`,
    )
  }
  return layers.length > 0 ? layers.join(', ') : 'none'
}

export function outlineFilter(
  shadowColor: string,
  shadowStrength: number,
  accentColor: string,
  glowStrength: number,
): string {
  const parts: string[] = []
  if (glowStrength > 0) {
    const g = glowStrength / 100
    parts.push(`drop-shadow(0 0 ${Math.max(4, Math.round(g * 20))}px ${rgba(accentColor, g * 0.65)})`)
  }
  if (shadowStrength > 0) {
    const s = shadowStrength / 100
    parts.push(`drop-shadow(0 ${Math.max(2, Math.round(s * 6))}px ${Math.max(4, Math.round(s * 16))}px ${rgba(shadowColor, s * 0.55)})`)
  }
  return parts.length > 0 ? parts.join(' ') : 'none'
}

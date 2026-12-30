import { connect } from '@mywallpaper/sdk'
import definition from '../addon.ts'
import { createFontLoader } from './fonts.ts'
import {
  combinedShadow,
  localeOf,
  nextMidnightMs,
  outlineFilter,
  primaryWeekday,
  rgba,
  ribbonDays,
  secondaryLabel,
  withOpacity,
  type Settings,
} from './format.ts'

const ALIGN = { left: 'flex-start', center: 'center', right: 'flex-end' } as const

const mw = await connect(definition)

const root = document.createElement('div')
root.className = 'weekday-root'
const content = document.createElement('div')
content.className = 'weekday-content'

// 1. Monument view
const monumentWrap = document.createElement('div')
monumentWrap.className = 'style-monument'
const monumentWord = document.createElement('div')
monumentWord.className = 'monument-word'
const monumentRule = document.createElement('div')
monumentRule.className = 'monument-rule'
const monumentJewel = document.createElement('span')
monumentJewel.className = 'monument-jewel'
monumentRule.append(monumentJewel)
monumentWrap.append(monumentWord, monumentRule)

// 2. 7-day Ribbon view
const ribbonWrap = document.createElement('div')
ribbonWrap.className = 'style-ribbon'
ribbonWrap.setAttribute('role', 'list')

// 3. Bilingual editorial view
const bilingualWrap = document.createElement('div')
bilingualWrap.className = 'style-bilingual'
const bilingualPrimary = document.createElement('div')
bilingualPrimary.className = 'bilingual-primary'
const bilingualDivider = document.createElement('div')
bilingualDivider.className = 'bilingual-divider'
const bilingualSecondary = document.createElement('div')
bilingualSecondary.className = 'bilingual-secondary'
bilingualWrap.append(bilingualPrimary, bilingualDivider, bilingualSecondary)

// 4. Sculptural accent / outline view
const accentWrap = document.createElement('div')
accentWrap.className = 'style-accent'
const accentBar = document.createElement('div')
accentBar.className = 'accent-bar'
const accentWord = document.createElement('div')
accentWord.className = 'accent-word'
accentWrap.append(accentBar, accentWord)

content.append(monumentWrap, ribbonWrap, bilingualWrap, accentWrap)
root.append(content)
mw.stage(root)
document.body.append(root)

let timer: number | undefined

function fit(): void {
  const pad = mw.settings.padding * 2
  const availW = Math.max(0, root.clientWidth - pad)
  const availH = Math.max(0, root.clientHeight - pad)
  const scale = Math.min(1, availW / Math.max(1, content.offsetWidth), availH / Math.max(1, content.offsetHeight))
  content.style.setProperty('--scale', String(Math.max(0, scale)))
}

const fonts = createFontLoader(() => {
  root.style.setProperty('--font-family', fonts.stack(mw.settings.fontFamily.family))
  fit()
})

function render(): void {
  const now = new Date()
  const settings = mw.settings
  const dayName = primaryWeekday(now, settings)

  if (settings.style === 'monument') {
    monumentWord.textContent = dayName
  } else if (settings.style === 'ribbon') {
    const items = ribbonDays(now, settings)
    const nodes: HTMLElement[] = []
    items.forEach((item, index) => {
      if (index > 0) {
        const dot = document.createElement('span')
        dot.className = 'ribbon-sep'
        dot.setAttribute('aria-hidden', 'true')
        nodes.push(dot)
      }
      const pill = document.createElement('span')
      pill.className = item.active ? 'ribbon-day is-active' : 'ribbon-day'
      pill.setAttribute('role', 'listitem')
      if (item.active) pill.setAttribute('aria-current', 'date')
      const text = document.createElement('span')
      text.className = 'ribbon-label'
      text.textContent = item.label
      const indicator = document.createElement('span')
      indicator.className = 'ribbon-dot'
      pill.append(text, indicator)
      nodes.push(pill)
    })
    ribbonWrap.replaceChildren(...nodes)
  } else if (settings.style === 'bilingual') {
    bilingualPrimary.textContent = dayName
    bilingualSecondary.textContent = secondaryLabel(now, settings)
    bilingualSecondary.dataset.mode = settings.secondaryMode
  } else {
    accentWord.textContent = dayName
  }

  fit()
}

function schedule(): void {
  window.clearTimeout(timer)
  timer = undefined
  if (!mw.running()) return
  timer = window.setTimeout(() => {
    render()
    schedule()
  }, nextMidnightMs(new Date()))
}

function applyVisuals(settings: Settings): void {
  const set = (name: string, value: string): void => root.style.setProperty(`--${name}`, value)
  const opacityFactor = settings.opacity / 100
  const strokePx = Math.max(1.2, Math.min(4, settings.fontSize * 0.028))

  root.lang = localeOf(settings) ?? navigator.language
  root.dataset.style = settings.style
  root.dataset.orientation = settings.orientation
  root.dataset.align = settings.alignment

  set('align', ALIGN[settings.alignment])
  set('text-align', settings.alignment)
  set('origin', `${settings.alignment} center`)
  set('font-family', fonts.stack(settings.fontFamily.family))
  set('font-weight', settings.fontWeight)
  set('font-style', settings.fontStyle)
  set('transform', settings.textTransform)
  set('font-size', `${settings.fontSize}px`)
  set('letter-spacing', `${settings.letterSpacing}px`)
  set('optical-indent', settings.alignment === 'center' && settings.letterSpacing > 0 ? `${settings.letterSpacing}px` : '0px')
  set('stroke-width', `${strokePx.toFixed(2)}px`)

  set('primary', withOpacity(settings.primaryColor, settings.opacity))
  set('primary-ghost', rgba(settings.primaryColor, opacityFactor * 0.08))
  set('accent', withOpacity(settings.accentColor, settings.opacity))
  set('accent-pill', rgba(settings.accentColor, opacityFactor * 0.18))
  set('accent-border', rgba(settings.accentColor, opacityFactor * 0.48))
  set('accent-glow', rgba(settings.accentColor, opacityFactor * (0.18 + (settings.glowStrength / 100) * 0.48)))
  set('muted', withOpacity(settings.mutedColor, settings.opacity * 0.72))
  set('muted-faint', rgba(settings.mutedColor, opacityFactor * 0.28))

  set('text-shadow', combinedShadow(settings.shadowColor, settings.shadowStrength, settings.accentColor, settings.glowStrength))
  set('outline-filter', outlineFilter(settings.shadowColor, settings.shadowStrength, settings.accentColor, settings.glowStrength))

  set('background', settings.backgroundColor)
  set('blur', `${settings.backgroundBlur}px`)
  set('radius', `${settings.cornerRadius}px`)
  set('padding', `${settings.padding}px`)

  monumentWrap.hidden = settings.style !== 'monument'
  ribbonWrap.hidden = settings.style !== 'ribbon'
  bilingualWrap.hidden = settings.style !== 'bilingual'
  accentWrap.hidden = settings.style !== 'accent'
}

function apply(settings: Settings): void {
  fonts.sync(mw.mediaUrl('fontFile'), mw.mediaUrl('fontUrl'))
  applyVisuals(settings)
  render()
  schedule()
}

const resized = new ResizeObserver(fit)
resized.observe(root)
resized.observe(content)
document.fonts.addEventListener('loadingdone', fit)

const stopSettings = mw.onSettings(apply)
const stopSurroundings = mw.onSurroundings(() => {
  applyVisuals(mw.settings)
  render()
})
const stopSuspend = mw.onSuspend(() => {
  window.clearTimeout(timer)
  timer = undefined
})
const stopResume = mw.onResume(() => {
  render()
  schedule()
})
mw.onDispose(() => {
  window.clearTimeout(timer)
  stopSettings()
  stopSurroundings()
  stopSuspend()
  stopResume()
  resized.disconnect()
  document.fonts.removeEventListener('loadingdone', fit)
  fonts.dispose()
})

apply(mw.settings)
mw.ready()

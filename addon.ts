import { defineAddon, section, setting } from '@mywallpaper/sdk'

const whenBilingual = { setting: 'style', equals: 'bilingual' }
const whenRibbon = { setting: 'style', equals: 'ribbon' }
const whenCustom = { setting: 'useCustomNames', equals: true }
const int = (label: string, min: number, max: number, fallback: number) =>
  setting.number({ label, min, max, step: 1, integer: true, default: fallback })

export default defineAddon({
  id: 'rayandu924/weekday',
  madeWithAi: true,
  systems: ['windows', 'linux'],
  places: ['layer', 'desktop', 'slot'],
  surface: {
    kind: 'vector',
    items: [
      {
        content: { from: 'clockWeekday' },
        fontSize: 'fontSize',
        color: 'primaryColor',
        lineHeight: 1.06,
      },
    ],
    padding: 'padding',
    radius: 'cornerRadius',
    background: 'backgroundColor',
    alignment: 'alignment',
    fontFamily: 'fontFamily',
    fontWeight: 'fontWeight',
    fontStyle: 'fontStyle',
    textTransform: 'textTransform',
    letterSpacing: 'letterSpacing',
    opacity: 'opacity',
    shadowColor: 'shadowColor',
    shadowStrength: 'shadowStrength',
    locale: 'locale',
    customNames: 'useCustomNames',
    customDays: 'customDays',
    gap: 8,
  },
  settings: {
    display: section('display'),
    style: setting.list({
      label: 'style',
      options: ['monument', 'ribbon', 'bilingual', 'accent'],
      default: 'monument',
    }),
    orientation: setting.list({
      label: 'orientation',
      options: ['horizontal', 'vertical'],
      default: 'horizontal',
    }),
    secondaryMode: setting.list({
      label: 'secondaryMode',
      options: ['japanese', 'weekNumber', 'english'],
      default: 'japanese',
      showIf: whenBilingual,
    }),
    weekStartsMonday: setting.boolean({
      label: 'weekStartsMonday',
      default: true,
      showIf: whenRibbon,
    }),
    language: section('language'),
    locale: setting.list({
      label: 'locale',
      description: 'locale.about',
      options: ['system', 'fr-FR', 'en-US', 'de-DE', 'es-ES', 'it-IT', 'pt-BR', 'ru-RU', 'zh-CN', 'ja-JP', 'ko-KR'],
      default: 'system',
    }),
    customNames: section('customNames', { collapsed: true }),
    useCustomNames: setting.boolean({ label: 'useCustomNames', default: false }),
    customDays: setting.text({
      label: 'customDays',
      description: 'customDays.about',
      multiline: true,
      default: 'Sunday,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday',
      showIf: whenCustom,
    }),
    typography: section('typography'),
    fontFamily: setting.font({ label: 'fontFamily', default: { family: 'Segoe UI' } }),
    fontUrl: setting.media({ label: 'fontUrl', description: 'fontUrl.about', accept: ['font'] }),
    fontFile: setting.file({ label: 'fontFile', description: 'fontFile.about', accept: ['font'] }),
    fontWeight: setting.list({
      label: 'fontWeight',
      options: ['200', '300', '400', '500', '600', '700', '800', '900'],
      default: '300',
    }),
    fontStyle: setting.list({
      label: 'fontStyle',
      options: ['normal', 'italic', 'oblique'],
      default: 'normal',
    }),
    textTransform: setting.list({
      label: 'textTransform',
      options: ['uppercase', 'none', 'lowercase', 'capitalize'],
      default: 'uppercase',
    }),
    fontSize: int('fontSize', 16, 220, 72),
    letterSpacing: setting.number({ label: 'letterSpacing', min: -4, max: 48, step: 0.5, default: 14 }),
    alignment: setting.list({ label: 'alignment', options: ['left', 'center', 'right'], default: 'center' }),
    appearance: section('appearance'),
    primaryColor: setting.color({ label: 'primaryColor', default: '#ffffff' }),
    accentColor: setting.color({ label: 'accentColor', default: '#7dd3fc' }),
    mutedColor: setting.color({ label: 'mutedColor', default: '#94a3b8' }),
    opacity: int('opacity', 10, 100, 100),
    glowStrength: int('glowStrength', 0, 100, 25),
    shadowStrength: int('shadowStrength', 0, 100, 35),
    shadowColor: setting.color({ label: 'shadowColor', default: '#000000' }),
    backgroundColor: setting.color({ label: 'backgroundColor', default: '#00000000' }),
    backgroundBlur: int('backgroundBlur', 0, 40, 0),
    cornerRadius: int('cornerRadius', 0, 64, 18),
    padding: int('padding', 0, 80, 24),
  },
})

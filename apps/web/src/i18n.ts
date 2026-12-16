import { Locale } from './preferences'

export type Translation = Readonly<{
  documentTitle: string
  description: string
  pitchBeforeBluesky: string
  pitchAfterBluesky: string
  progressLabel: string
  progressValue: string
  footer: string
  sourceCode: string
  megaphoneLabel: string
  languageLabel: string
  switchToDark: string
  switchToLight: string
  pauseAnimations: string
  playAnimations: string
  pauseShort: string
  playShort: string
}>

const french: Translation = {
  documentTitle: 'reepost.social — bientôt',
  description:
    'reepost.social — un réseau social branché sur Bluesky et l’AT Protocol. Bientôt.',
  pitchBeforeBluesky: 'Un réseau social branché sur ',
  pitchAfterBluesky:
    ' et le réseau décentralisé de l’AT Protocol. On monte le son, on arrive bientôt.',
  progressLabel: 'Développement en cours',
  progressValue: 'En cours',
  footer: 'Propulsé par l’AT Protocol · ©\u00a0reepost.social',
  sourceCode: 'Code source',
  megaphoneLabel: 'Monter le son du mégaphone',
  languageLabel: 'Langue',
  switchToDark: 'Passer en mode sombre',
  switchToLight: 'Passer en mode clair',
  pauseAnimations: 'Mettre en pause les animations',
  playAnimations: 'Reprendre les animations',
  pauseShort: 'Pause',
  playShort: 'Lecture',
}

const english: Translation = {
  documentTitle: 'reepost.social — coming soon',
  description:
    'reepost.social — a social network plugged into Bluesky and the AT Protocol. Coming soon.',
  pitchBeforeBluesky: 'A social network plugged into ',
  pitchAfterBluesky:
    ' and the decentralized AT Protocol network. We’re turning up the volume, coming soon.',
  progressLabel: 'Development in progress',
  progressValue: 'In progress',
  footer: 'Powered by the AT Protocol · ©\u00a0reepost.social',
  sourceCode: 'Source code',
  megaphoneLabel: 'Turn up the megaphone',
  languageLabel: 'Language',
  switchToDark: 'Switch to dark mode',
  switchToLight: 'Switch to light mode',
  pauseAnimations: 'Pause animations',
  playAnimations: 'Play animations',
  pauseShort: 'Pause',
  playShort: 'Play',
}

export const translate = (locale: Locale): Translation =>
  Locale.match(locale, { En: () => english, Fr: () => french })

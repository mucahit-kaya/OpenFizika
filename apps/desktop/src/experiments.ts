import { motionText } from './motion/text.js'
import type { Locale } from './locale.js'
import { messages } from './text.js'
import { pendulumDefaults } from './pendulum.js'

export const pendulumTitle = {
  tr: 'Basit sarkaç', en: 'Simple pendulum', de: 'Fadenpendel',
} satisfies Record<Locale, string>

export const experiments = [
  {
    id: 'free-fall', status: 'runnable',
    title: (locale: Locale) => messages[locale].text.experiment,
  },
  {
    id: 'simple-pendulum', status: 'runnable',
    title: (locale: Locale) => pendulumTitle[locale],
    defaults: pendulumDefaults,
  },
  { id: 'projectile', status: 'runnable', title: (locale: Locale) => motionText[locale].projectile },
  { id: 'spring', status: 'runnable', title: (locale: Locale) => motionText[locale].spring },
  { id: 'ramp', status: 'runnable', title: (locale: Locale) => motionText[locale].ramp },
  { id: 'circle', status: 'runnable', title: (locale: Locale) => motionText[locale].circle },
] as const

export function runnable(id: string) {
  const entry = experiments.find(item => item.id === id)
  return entry?.status === 'runnable' ? entry : undefined
}

import type { EntryId } from '../home'
import type { PendulumParameters } from '../pendulum'
import type { Parameters } from '../playback'
import type { Spec } from '../motion/model'
import type { Level } from './copy'

export type Bookmark<P> = { parameters: P; time: number }

// Only the last accepted input and time survive a section switch. Never retain
// a native session, its generation, sampled curves or a running clock.
export type Lab = {
  drop?: Bookmark<Parameters>
  swing?: Bookmark<PendulumParameters>
  motion?: Bookmark<Spec>
  second?: boolean
}

export class Study {
  topic = $state<EntryId>()
  level = $state<Level>()
  step = $state(0)
  answer = $state<number>()
  solution = $state(false)
  lab = $state.raw<Lab>({})

  visit(topic?: EntryId, level?: Level) {
    this.topic = topic
    this.level = level
    this.step = 0
    this.answer = undefined
    this.solution = false
    this.lab = {}
  }
}

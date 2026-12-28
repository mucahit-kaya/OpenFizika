<script lang="ts">
  import { Minus, Plus } from '@lucide/svelte'

  let { label, value, min, max, reading, lower, raise, pending, adjust, set }: {
    label: string
    value: number
    min: number
    max: number
    reading: string
    lower: string
    raise: string
    pending: boolean
    adjust: (step: number) => void
    set: (value: number) => void
  } = $props()
  const id = $props.id()
</script>

<div class="ac-control">
  <label for={id}>{label}<b>{reading}</b></label>
  <div class="stepper">
    <button class="icon" aria-label={lower} disabled={value === min && !pending} onclick={() => adjust(-1)}><Minus /></button>
    <input {id} type="range" {min} {max} step="1" {value} aria-valuetext={reading}
      oninput={event => set(event.currentTarget.valueAsNumber)}
      onpointercancel={event => {
        const input = event.currentTarget
        if (input.hasPointerCapture(event.pointerId)) input.releasePointerCapture(event.pointerId)
        input.valueAsNumber = value
      }} />
    <button class="icon" aria-label={raise} disabled={value === max && !pending} onclick={() => adjust(1)}><Plus /></button>
  </div>
</div>

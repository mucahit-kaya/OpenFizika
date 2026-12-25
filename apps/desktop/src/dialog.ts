// Keep Tab and Shift+Tab inside the native dialog, including at the browser chrome.
export function containTab(event: KeyboardEvent) {
  if (event.key !== 'Tab' || !(event.currentTarget instanceof HTMLDialogElement)) return
  const targets = event.currentTarget.querySelectorAll<HTMLElement>('button, [tabindex="0"]')
  const first = targets[0]
  const last = targets[targets.length - 1]
  if (document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault()
    const next = event.shiftKey ? last : first
    next.focus()
  }
}

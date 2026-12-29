import type { Locale } from './locale'

type Key = Pick<KeyboardEvent, 'key' | 'defaultPrevented' | 'isComposing' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'>

// A modal owns Escape and Tab. Never reinterpret a control's native keystrokes.
export function shortcut(key: Key, dialog: boolean, control: boolean) {
  if (dialog || key.defaultPrevented || key.isComposing || key.altKey || key.ctrlKey || key.metaKey || key.shiftKey) return
  if (key.key === 'F1') return 'help'
  if (key.key === 'F11') return 'fullscreen'
  if (key.key === 'Escape') return 'exit'
  if (control) return
  if (key.key === ' ') return 'toggle'
  if (key.key === 'ArrowRight') return 'step'
  if (key.key.toLowerCase() === 'r') return 'reset'
}

export function command(event: KeyboardEvent) {
  const target = event.target
  const control = target instanceof Element && (
    (target instanceof HTMLElement && target.isContentEditable) ||
    !!target.closest('input,select,textarea,button,a[href],summary,[contenteditable],[role=button],[role=slider],[role=textbox]')
  )
  return shortcut(event, document.hidden || !!document.querySelector('dialog[open]'), control)
}

type Labels = Record<'title' | 'enter' | 'exit' | 'toggle' | 'escape' | 'play' | 'space' | 'hint' | 'error', string>

export const keys = {
  tr: {
    title: 'Klavye kısayolları', enter: 'Tam ekrana geç', exit: 'Tam ekrandan çık',
    toggle: 'Tam ekranı aç veya kapat', escape: 'İletişim kutusunu kapat veya tam ekrandan çık',
    play: 'Başlat veya duraklat', space: 'Boşluk',
    hint: 'Oynatma kısayollarını kullanmak için deney alanında boş bir yere tıklayın. Bir düğme veya kaydırıcı seçiliyse tuşlar o öğeyi denetler.',
    error: 'Tam ekran ayarı değiştirilemedi. Pencere ayarlarınızı kontrol edin.',
  },
  en: {
    title: 'Keyboard shortcuts', enter: 'Enter full screen', exit: 'Exit full screen',
    toggle: 'Toggle full screen', escape: 'Close the dialog or exit full screen',
    play: 'Play or pause', space: 'Space',
    hint: 'Click an empty area of the scene to use playback shortcuts. Buttons and sliders keep their own keys.',
    error: 'Could not change full screen. Check your window settings.',
  },
  de: {
    title: 'Tastenkürzel', enter: 'Vollbild einschalten', exit: 'Vollbild verlassen',
    toggle: 'Vollbild ein- oder ausschalten', escape: 'Dialog schließen oder Vollbild verlassen',
    play: 'Starten oder pausieren', space: 'Leertaste',
    hint: 'Klicke für die Wiedergabe auf eine freie Stelle der Szene. Auf Schaltflächen und Reglern gelten die üblichen Tasten.',
    error: 'Vollbild konnte nicht umgeschaltet werden. Prüfe die Fenstereinstellungen.',
  },
} satisfies Record<Locale, Labels>

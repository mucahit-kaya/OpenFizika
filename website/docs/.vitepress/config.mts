import { defineConfig, type DefaultTheme } from 'vitepress'
import katex from 'katex'

const sections = [
  { title: ['Desktop', 'Masaüstü', 'Desktop'], pages: [
    ['', 'Getting started', 'Başlarken', 'Einstieg'],
    ['install', 'Installation', 'Kurulum', 'Installation'],
    ['usage', 'Using the app', 'Uygulama kullanımı', 'Bedienung'],
    ['academy', 'Academy', 'Akademi', 'Akademie'],
    ['linux', 'Linux', 'Linux', 'Linux'],
  ] },
  { title: ['Physics', 'Fizik', 'Physik'], pages: [
    ['free-fall', 'Free fall', 'Serbest düşüş', 'Freier Fall'],
    ['simple-pendulum', 'Simple pendulum', 'Basit sarkaç', 'Fadenpendel'],
    ['projectile', 'Projectile motion', 'Eğik atış', 'Schräger Wurf'],
    ['spring', 'Mass–spring system', 'Yaylı sarkaç', 'Federpendel'],
    ['ramp', 'Inclined plane', 'Eğik düzlem', 'Schiefe Ebene'],
    ['circle', 'Uniform circular motion', 'Düzgün çembersel hareket', 'Gleichförmige Kreisbewegung'],
  ] },
  { title: ['Project', 'Proje', 'Projekt'], pages: [
    ['architecture', 'Architecture', 'Mimari', 'Architektur'],
    ['development', 'Development', 'Geliştirme', 'Entwicklung'],
    ['contributing', 'Contributing', 'Katkıda bulunma', 'Mitwirken'],
  ] },
]

function navigation(index: number, root: string): DefaultTheme.Config {
  const sidebar = sections.map(({ title, pages }) => ({
    text: title[index],
    items: pages.map(([slug, ...labels]) => ({ text: labels[index], link: root + slug })),
  }))
  return { sidebar, nav: [sidebar[0].items[1], sidebar[0].items[2], sidebar[2].items[1]] }
}

export default defineConfig({
  title: 'OpenFizika Docs',
  base: '/OpenFizika/',
  head: [['link', { rel: 'icon', href: '/OpenFizika/project/icon.png' }]],
  locales: {
    root: {
      label: 'English', lang: 'en', description: 'OpenFizika desktop, physics and development guides',
      themeConfig: navigation(0, '/'),
    },
    tr: {
      label: 'Türkçe', lang: 'tr', description: 'OpenFizika masaüstü, fizik ve geliştirme belgeleri',
      themeConfig: {
        ...navigation(1, '/tr/'),
        outline: { label: 'Bu sayfada' }, docFooter: { prev: 'Önceki', next: 'Sonraki' },
        sidebarMenuLabel: 'Menü', returnToTopLabel: 'Başa dön', langMenuLabel: 'Dili değiştir',
        skipToContentLabel: 'İçeriğe geç', darkModeSwitchLabel: 'Görünüm',
        darkModeSwitchTitle: 'Koyu temaya geç', lightModeSwitchTitle: 'Açık temaya geç',
      },
    },
    de: {
      label: 'Deutsch', lang: 'de', description: 'OpenFizika für Desktop, Physik und Entwicklung',
      themeConfig: {
        ...navigation(2, '/de/'),
        outline: { label: 'Auf dieser Seite' }, docFooter: { prev: 'Zurück', next: 'Weiter' },
        sidebarMenuLabel: 'Menü', returnToTopLabel: 'Nach oben', langMenuLabel: 'Sprache wechseln',
        skipToContentLabel: 'Zum Inhalt', darkModeSwitchLabel: 'Darstellung',
        darkModeSwitchTitle: 'Dunkles Design', lightModeSwitchTitle: 'Helles Design',
      },
    },
  },
  themeConfig: {
    logo: '/project/icon.png',
    socialLinks: [{ icon: 'github', link: 'https://github.com/mucahit-kaya/OpenFizika' }],
    search: {
      provider: 'local',
      options: {
        locales: {
          tr: { translations: {
            button: { buttonText: 'Ara', buttonAriaLabel: 'Belgelerde ara' },
            modal: {
              displayDetails: 'Ayrıntıları göster', resetButtonTitle: 'Aramayı temizle',
              backButtonTitle: 'Kapat', noResultsText: 'Sonuç bulunamadı',
              footer: {
                selectText: 'Seç', navigateText: 'Gezin', closeText: 'Kapat',
                navigateUpKeyAriaLabel: 'Yukarı', navigateDownKeyAriaLabel: 'Aşağı',
              },
            },
          } },
          de: { translations: {
            button: { buttonText: 'Suche', buttonAriaLabel: 'Dokumentation durchsuchen' },
            modal: {
              displayDetails: 'Details anzeigen', resetButtonTitle: 'Suche löschen',
              backButtonTitle: 'Schließen', noResultsText: 'Keine Treffer',
              footer: {
                selectText: 'Auswählen', navigateText: 'Navigieren', closeText: 'Schließen',
                navigateUpKeyAriaLabel: 'Nach oben', navigateDownKeyAriaLabel: 'Nach unten',
              },
            },
          } },
        },
      },
    },
  },
  markdown: {
    config(md) {
      // Equations ship as typeset HTML and accessible MathML, with no client renderer.
      const fence = md.renderer.rules.fence!
      md.renderer.rules.fence = (tokens, i, ...args) => {
        if (tokens[i].info.trim() !== 'math') return fence(tokens, i, ...args)
        return katex.renderToString(tokens[i].content, { displayMode: true, output: 'htmlAndMathml' })
      }
    },
  },
})

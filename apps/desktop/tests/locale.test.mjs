import assert from 'node:assert/strict'
import test from 'node:test'
import { initialLanguage, locales, names, saveLanguage } from '../build/tests/locale.js'
import { messages } from '../build/tests/text.js'

const preference = 'openfizika.locale.v1'

test('all supported languages have the full English key set and native choice names', () => {
  assert.deepEqual(locales.map(code => names[code]), ['Türkçe', 'English', 'Deutsch'])
  for (const locale of locales) {
    const { text } = messages[locale]
    assert.deepEqual(Object.keys(text).sort(), Object.keys(messages.en.text).sort())
    for (const value of Object.values(text)) assert.ok(value.trim())
  }
})

test('suggest a regional match in preference order without treating it as a choice', () => {
  assert.deepEqual(initialLanguage(), { locale: 'en', prompt: false })
  for (const [languages, language, locale] of [
    [['fr', 'de-AT', 'tr-TR'], 'en', 'de'],
    [['TR-tr', 'de'], 'en', 'tr'],
    [[], 'tr-TR', 'tr'],
    [undefined, 'DE', 'de'],
    [['nl', 'pt'], 'pt-BR', 'en'],
  ]) {
    for (const invalid of [null, ' en ', 'en-US', 'EN', '"en"', 'es']) {
      const browser = { navigator: { languages, language }, localStorage: { getItem: () => invalid } }
      assert.deepEqual(initialLanguage(browser), { locale, prompt: true })
    }
  }
})

test('only an explicit choice suppresses the prompt, including accepting the suggestion', () => {
  const values = new Map()
  const browser = {
    navigator: { languages: ['tr-TR'] },
    localStorage: { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) },
  }
  assert.deepEqual(initialLanguage(browser), { locale: 'tr', prompt: true })
  assert.equal(values.size, 0)
  for (const locale of locales) {
    saveLanguage(browser, locale)
    assert.deepEqual([...values], [[preference, locale]])
    assert.deepEqual(initialLanguage(browser), { locale, prompt: false })
  }
})

test('unavailable storage and throwing methods do not block selection', () => {
  const blocked = () => { throw Error('Storage disabled') }
  for (const storage of [blocked, () => ({ getItem: blocked, setItem: blocked })]) {
    const browser = { navigator: { languages: ['de-AT'] }, get localStorage() { return storage() } }
    assert.deepEqual(initialLanguage(browser), { locale: 'de', prompt: true })
    assert.doesNotThrow(() => saveLanguage(browser, 'tr'))
  }
})

for (const [locale, decimal, above, contact] of [
  ['en', '.', 'Above ground', 'Ground contact'],
  ['tr', ',', 'Zeminin üzerinde', 'Yere temas'],
  ['de', ',', 'Über dem Boden', 'Bodenkontakt'],
]) {
  test(locale + ' distinguishes airborne and contact even when the displayed times coincide', () => {
    const { format, formatTime, formatHeight, spokenHeight, tickLabel, timelineValue } = messages[locale]
    const local = s => s.replace('.', decimal)
    assert.equal(formatTime(-0), local('0.000'))
    assert.equal(format(-0.00001), local('0.00'))
    assert.equal(format(-11.872), local('-11.87'))
    assert.equal(format(1.62), local('1.62'))
    assert.equal(tickLabel(0.25), local('0.25'))
    assert.equal(tickLabel(0.1), local('0.1'))
    assert.equal(tickLabel(40), '40')
    assert.equal(formatHeight(-0), local('0.00'))
    assert.equal(formatHeight(0.0048), local('<0.01'))
    assert.equal(formatHeight(0.01), local('0.01'))
    assert.equal(spokenHeight(0), local('0.00 m'))
    assert.equal(spokenHeight(0.01), local('0.01 m'))
    const time = local('3.200 s')
    assert.equal(timelineValue(3.2, 0.01, false), time)
    assert.equal(timelineValue(3.2, 0.0048, false), time + ' · ' + above)
    assert.equal(timelineValue(Math.sqrt(38 / 3.71), 0, true), time + ' · ' + contact)
  })
}

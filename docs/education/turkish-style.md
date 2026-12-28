# Turkish UI and lesson writing

Address learners respectfully at every level. Adapt the ideas, sentence length and technical vocabulary to the reader. A short action label names a command. An instruction speaks to a person.

| Context | Example |
| --- | --- |
| Button or menu command | Başlat · Deneyi aç · Ayarları değiştir |
| Instruction | “Başlat” düğmesine basın. Topun yere ulaşma süresini okuyun. |
| Question | Sizce top önce Dünya’da mı, Ay’da mı yere düşer? |
| Feedback | Tahmininizle ölçümü karşılaştırın. Hangi büyüklük değişti? |
| Error and recovery | Tercihler kaydedilemedi. Bu oturumda uygulamayı kullanmaya devam edebilirsiniz. |

- Use the polite second-person plural in prose. Prefer “seçin” to “seçiniz” in everyday explanations. Use “siz” only when emphasis or contrast needs it. Avoid switching to “sen” for younger learners.
- Use sentence case. Quote the exact label when referring to a control. Keep accessible names consistent with visible labels. Write one action per sentence when feasible.
- Preserve placeholders, SI symbols, signs and significant digits. Use the existing locale formatter for numbers, including “0,50 m”, “+30°” and “−1,62 rad/s”. Distinguish signed velocity (“hız”) from speed (“sürat”).
- Read the result aloud. Check the same screen in board mode, including wrapping, focus and screen-reader labels. Do not promise that preferences or measurements are stored unless that matches the actual runtime.

## References

- [KDE Türkiye localization guide](https://tr.kde.org/localization/)
- [Mozilla Turkish localization guide](https://mozilla-l10n.github.io/styleguides/tr/)
- [Turkish Native writing guidance, reviewed revision](https://github.com/oguzhankayan/turkish-native/tree/6c25f8cbed384763abd33cfa94110ccb8d96d349). Optional reading only. No installation or external tooling is needed.

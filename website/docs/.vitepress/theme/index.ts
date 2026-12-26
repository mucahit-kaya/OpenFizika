import type { Theme } from 'vitepress'
import Layout from './Layout.vue'
import Lab from './Lab.vue'
import Prediction from './Prediction.vue'
import 'katex/dist/katex.min.css'
import './style.css'

export default {
  Layout,
  enhanceApp({ app }) {
    app.component('Lab', Lab)
    app.component('Prediction', Prediction)
  },
} satisfies Theme

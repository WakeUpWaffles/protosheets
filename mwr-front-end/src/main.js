import './assets/main.css'
import 'vue-final-modal/style.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createVfm } from 'vue-final-modal'
import Vue3DragResize from 'vue3-drag-resize'
import App from './App.vue'

const vfm = createVfm()
const pinia = createPinia()
const app = createApp(App)

app.component('vue-drag-resize3', Vue3DragResize)

app.use(pinia)
app.use(vfm)

app.mount('#app')
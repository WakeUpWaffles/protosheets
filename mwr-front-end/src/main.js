import './assets/main.css'
import 'vue-final-modal/style.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createVfm } from 'vue-final-modal'
import App from './App.vue'

const vfm = createVfm()
const pinia = createPinia()
const app = createApp(App)

app.use(pinia)
app.use(vfm)

app.mount('#app')

function setElemActive(activeClass, event) {
    let activeItems = document.getElementsByClassName(activeClass);
    if(activeItems.length > 0) {
        for(var index = 0; index < activeItems.length; index++) {
            activeItems[index].classList.remove(activeClass);
        }
    }
    event.target.classList.add(activeClass);
}
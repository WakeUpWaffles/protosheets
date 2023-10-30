import { reactive } from "vue";
import { io } from "socket.io-client";
import { useUserStore } from '@/stores/user';
import { usePlayerStore } from "./stores/player";

export const state = reactive({
  connected: false,
  fooEvents: [],
  barEvents: []
});

let userStore = null;
let playerStore = null;

// "undefined" means the URL will be computed from the `window.location` object
const URL = process.env.NODE_ENV === "production" ? undefined : "http://localhost:3000";

export const socket = io(URL);

socket.on("connect", () => {
    userStore = useUserStore();
    playerStore = usePlayerStore();
    state.connected = true;
    playerStore.$subscribe((mutation, state) => {
        //console.log("player store change", state);
        socket.emit("updateSheet", state);
        
    })
});

socket.on("disconnect", () => {
  state.connected = false;
});


socket.on("foo", (...args) => {
  state.fooEvents.push(args);
});

socket.on("bar", (...args) => {
  state.barEvents.push(args);
});

socket.on('loginValid', (userValue, sheetValue) => {
  console.log(userValue);
  localStorage.setItem("username", userValue.username);
  localStorage.setItem("sessionId", userValue.private.sessionId);
  const sheetNames = sheetValue.map(sheet => sheet.sheetName)
  userStore.$patch({
    username: userValue.username,
    sessionId: userValue.private.sessionId,
    sheets: sheetNames
  })
});

socket.on('loginInvalid', (username) => {
  localStorage.setItem("username", '');
  localStorage.setItem("sessionId", '');
  userStore.$patch({
    username: '',
    sessionId: ''
  })
  console.log('Login Invalid for ' + username)
});

socket.on('returnSheet', (data) => {
    //console.log(data)
    playerStore.$patch(data);
    //console.log('new sheet returned')
})


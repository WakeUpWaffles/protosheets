<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { usePlayerStore } from '@/stores/player';
  import { useUserStore } from '@/stores/user';
  import { socket } from "@/utilities/socket";

  const playerStore = usePlayerStore();
  const userStore = useUserStore();

  const props = defineProps([
    'sheetName'
  ])

  let newUser = ''

  socket.emit("getSheet", userStore.username, localStorage.getItem("sessionId"), props.sheetName);

  /**
   * Emits addUserAccess from the modal and adds the var newUser to the sheet's accessible user list.
   * Emit caught in backend's index.js
   */
  function addUser(){
    playerStore.accessableBy.push(newUser);
    socket.emit("addUserAccess", newUser, playerStore.sheetName);
  }

  /**
   * Emits removeUserAccess from the modal to revoke access to the sheet for param name.
   * Emit caught in backend's index.js
   * @param {string} name Username to emit as removed from the sheet access.
   */
  function removeUser(user) {
    playerStore.accessableBy = playerStore.accessableBy.filter(u => u !== user);
    socket.emit("removeUserAccess", user, playerStore.sheetName);
  }

</script>

<template>
  <VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade"
  >
    <h1>Editing {{ props.sheetName }}</h1>
    <br>
    <h3>User Access</h3>
    <div v-for="user in playerStore.accessableBy">
      - {{ user }} <button @click="removeUser(user)">Remove</button>
    </div>
    <div>
      <input type="textbox" v-model="newUser"><button @click="addUser()">Add User</button>
    </div>      
  </VueFinalModal>
</template>

<style>
</style>
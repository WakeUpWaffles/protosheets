<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { usePlayerStore } from '@/stores/player';
  import { useUserStore } from '@/stores/user';
  import { socket } from "@/utilities/socket";
import { onMounted } from 'vue';

  const playerStore = usePlayerStore();
  const userStore = useUserStore();

  const props = defineProps([
    'sheet'
  ])

  const emit = defineEmits([
    'confirm'
  ])

  let newUser = ''

  socket.emit("getSheet", userStore.username, localStorage.getItem("sessionId"), props.sheet.name);

  /**
   * Emits addUserAccess from the modal and adds the var newUser to the sheet's accessible user list.
   * Emit caught in backend's index.js
   */
  function addUser(){
    playerStore.accessableBy.push({'user': newUser, 'role': 'Read'});
    socket.emit("addUserAccess", newUser, playerStore.sheetName);
  }

  /**
   * Emits removeUserAccess from the modal to revoke access to the sheet for param name.
   * Emit caught in backend's index.js
   * @param {string} name Username to emit as removed from the sheet access.
   */
  function removeUser(user) {
    playerStore.accessableBy = playerStore.accessableBy.filter(u => u.user !== user.user);
    socket.emit("removeUserAccess", userStore.username, user.user, playerStore.sheetName);
    if(userStore.username === user.user){
      emit('confirm');
    }
  }

  const roleMap = {
    'Owner': ['Owner', 'DM', 'Edit', 'Read'],
    'DM': ['DM', 'Edit', 'Read'],
    'Edit': ['Edit'],
    'Read': ['Read']
  }

  function roleChecker(){
    let rm = roleMap[props.sheet.role];
    return rm;
  }

  function updateRole(e, user){
    if(e.target.value === 'REMOVE'){
      removeUser(user);
    }else{
      user.role = e.target.value;
    }
  }

</script>

<template>
  <VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade"
  >
    <h1>Editing {{ props.sheet.name }}</h1>
    <br>
    <h3>User Access</h3>
    <div v-for="user in playerStore.accessableBy" :key="user.user">
      - {{ user.user }} 
      <select :disabled="!roleChecker().includes(user.role)" @change="updateRole($event, user)">
        <template v-for="role in roleChecker()" :key="role">
          <option v-if="!roleChecker().includes(user.role)" selected disabled>{{ user.role }}</option>
          <option :selected="roleChecker().includes(user.role) && user.role === role" >{{ role }}</option>
        </template>
        <option v-if="props.sheet.role === 'Owner' || props.sheet.role === 'DM' || user.user === userStore.username">REMOVE</option>
      </select>
      
      <!-- <button @click="removeUser(user)">Remove</button> -->
    </div>
    <div v-if="['Owner', 'DM'].includes(props.sheet.role)">
      <input type="textbox" v-model="newUser"><button @click="addUser()">Add User</button>
    </div>      
  </VueFinalModal>
</template>

<style>
</style>
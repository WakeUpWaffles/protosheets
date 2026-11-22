<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { usePlayerStore } from '@/stores/player';
  import { useUserStore } from '@/stores/user';
  import { socket } from "@/utilities/socket";
import { computed, ref } from 'vue';

  const playerStore = usePlayerStore();
  const userStore = useUserStore();

  const props = defineProps([
    'sheet'
  ])

  const emit = defineEmits([
    'confirm'
  ])

  let newUser = ''

  socket.emit("getSheet", userStore.username, props.sheet.id);

  // props.sheet is a snapshot, so read the live name from the store list.
  const currentName = computed(() => userStore.sheets.find(s => s.id === props.sheet.id)?.name ?? props.sheet.name);
  const newName = ref(props.sheet.name);
  const copied = ref(false);
  const canRename = computed(() => ['Owner', 'DM'].includes(props.sheet.role));
  const canSaveName = computed(() => newName.value.trim() !== '' && newName.value.trim() !== currentName.value);

  /**
   * Emits renameSheet for this sheet. Emit caught in backend's index.js, which requires Owner or DM.
   */
  function saveName(){
    if(!canSaveName.value) return;
    socket.emit("renameSheet", props.sheet.id, newName.value.trim(), localStorage.getItem('csrfToken'));
  }

  /**
   * Copies the sheet ID so it can be pasted into a campaign's Sheet Access.
   */
  async function copyId(){
    try {
      await navigator.clipboard.writeText(props.sheet.id);
      copied.value = true;
      setTimeout(() => { copied.value = false; }, 1500);
    } catch (err) {
      console.error('Failed to copy sheet ID', err);
    }
  }

  /**
   * Emits addUserAccess from the modal and adds the var newUser to the sheet's accessible user list.
   * Emit caught in backend's index.js
   */
  function addUser(){
    playerStore.accessableBy.push({'user': newUser, 'role': 'Read'});
    socket.emit("addUserAccess", newUser, playerStore.id, 'Read');
  }

  /**
   * Emits removeUserAccess from the modal to revoke access to the sheet for param name.
   * Emit caught in backend's index.js
   * @param {string} name Username to emit as removed from the sheet access.
   */
  function removeUser(user) {
    playerStore.accessableBy = playerStore.accessableBy.filter(u => u.user !== user.user);
    socket.emit("removeUserAccess", userStore.username, user.user, playerStore.id);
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
    <h1>Editing {{ currentName }}</h1>
    <br>
    <div>
      Sheet ID: <code>{{ props.sheet.id }}</code>
      <button @click="copyId()">{{ copied ? 'Copied' : 'Copy ID' }}</button>
    </div>
    <br>
    <div v-if="canRename">
      <h3>Sheet Name</h3>
      <input type="text" v-model="newName" maxlength="100" @keyup.enter="saveName()">
      <button :disabled="!canSaveName" @click="saveName()">Save Name</button>
      <br><br>
    </div>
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
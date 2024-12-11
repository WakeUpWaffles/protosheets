<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { usePlayerStore } from '@/stores/player';
  import { useUserStore } from '@/stores/user';
  import { useConstantStore } from '@/stores/constant';
  import { ref, watch } from 'vue'
  import { socket } from "@/utilities/socket";
  import Swal from 'sweetalert2';

  const playerStore = usePlayerStore();
  const userStore = useUserStore();
  const constantStore = useConstantStore();

  let newUser = ''

  socket.emit("getSheet", userStore.username, localStorage.getItem("sessionId"), props.sheetName);

  const props = defineProps([
    'sheetName'
  ])

  function addUser(){
    playerStore.accessableBy.push(newUser);
    socket.emit("addUserAccess", newUser, playerStore.sheetName);
  }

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
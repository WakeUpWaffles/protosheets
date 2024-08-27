<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { usePlayerStore } from '@/stores/player';
  import { useUserStore } from '@/stores/user';
  import { useConstantStore } from '@/stores/constant';
  import { ref, watch } from 'vue'
  import { socket } from "@/socket";

  const playerStore = usePlayerStore();
  const userStore = useUserStore();
  const constantStore = useConstantStore();

  let newUser = ''
  let newSheet = ''

  socket.emit("getSheet", userStore.username, localStorage.getItem("sessionId"), props.sheetName);

  const props = defineProps([
    'campaign'
  ])

  function addUser(){
    console.log(newUser);
    props.campaign.accessableBy.push(newUser);
    socket.emit("addUserCampaignAccess", newUser, props.campaign.name);
  }

  function addSheet(){
    console.log(props.campaign.name, newSheet);
    props.campaign.sheets.push(newSheet);
    socket.emit("addSheetCampaignAccess", newSheet, props.campaign.name);
  }

  function removeUser(name){
    props.campaign.accessableBy = props.campaign.accessableBy.filter(user => user !== name);
    socket.emit("removeUserCampaignAccess", name, props.campaign.name);
  }

  function removeSheet(name){
    props.campaign.sheets = props.campaign.sheets.filter(user => user !== name);
    socket.emit("removeSheetCampaignAccess", name, props.campaign.name);
  }

  function campaignSheetForUser(sheet){
    return userStore.sheets.includes(sheet)
  }

</script>

  <template>
    <VueFinalModal
      class="confirm-modal"
      content-class="confirm-modal-content"
      overlay-transition="vfm-fade"
      content-transition="vfm-fade"
    >
      <h1>Editing {{ props.campaign.name }}</h1>
      <br>
      <h3>User Access</h3>
      <div v-for="user in props.campaign.accessableBy">
        - {{ user }} <button @click="removeUser(user)">Remove</button>
      </div>
      <div>
        <input type="textbox" v-model="newUser"><button @click="addUser()">Add User</button>
      </div>   

      <h3>Sheet Access</h3>
      <div v-for="sheet in props.campaign.sheets">
        <div v-if="campaignSheetForUser(sheet)">
          - {{ sheet }} <button @click="removeSheet(sheet)">Remove</button>
        </div>
      </div>
      <div>
        <input type="textbox" v-model="newSheet"><button @click="addSheet()">Add Sheet</button>
      </div> 
    </VueFinalModal>
  </template>

  <style>
  .confirm-modal {
    display: flex;
    justify-content: center;
    align-items: center;
  }
  .confirm-modal-content {
    display: flex;
    flex-direction: column;
    padding: 1rem;
    background: #fff;
    border-radius: 0.5rem;
  }
  .confirm-modal-content > * + *{
    margin: 0.5rem 0;
  }
  .confirm-modal-content h1 {
    font-size: 1.375rem;
  }
  .confirm-modal-content button {
    margin: 0.25rem 0 0 auto;
    padding: 0 8px;
    border: 1px solid;
    border-radius: 0.5rem;
  }
  .dark .confirm-modal-content {
    background: #000;
  }
  </style>
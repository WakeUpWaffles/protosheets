<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { useUserStore } from '@/stores/user';
  import { socket } from "@/utilities/socket";

  const userStore = useUserStore();

  const props = defineProps([
    'campaign'
  ])

  let newUser = ''
  let newSheet = ''

  // Pull in sheets from the userStore based on username
  socket.emit("getSheet", userStore.username, localStorage.getItem("sessionId"), props.sheetName);

  /**
   * Emits addUserCampaignAccess from the modal and adds the var newUser to the campaign's accessible user list.
   * Emit caught in backend's index.js
   */
  function addUser(){
    //console.log(newUser); // DEBUG: Console log user being added.
    props.campaign.accessableBy.push(newUser);
    socket.emit("addUserCampaignAccess", newUser, props.campaign.name);
  }

  /**
   * Emits addSheetCampaignAccess from the modal and adds the newSheet var to the campaign's list
   * Emit caught in backend's ndex.js
   */
  function addSheet(){
    //console.log(props.campaign.name, newSheet); // DEBUG: Console log campaign name & sheet name
    props.campaign.sheets.push(newSheet);
    socket.emit("addSheetCampaignAccess", newSheet, props.campaign.name);
  }

  /**
   * Emits removeUserCampaignAccess from the modal to revoke access to the sheet for param name.
   * Emit caught in backend's index.js
   * @param {string} name Username to emit as removed from the campaign access.
   */
  function removeUser(name){
    props.campaign.accessableBy = props.campaign.accessableBy.filter(user => user !== name);
    socket.emit("removeUserCampaignAccess", name, props.campaign.name);
  }

  /**
   * Emits removeSheetCampaignAccess from the modal to revoke a sheet from being included in the campaign.
   * Emit caught in backend's index.js
   * @param {string} name Name of sheet to remove from the campaign being edited. Case-sensitive
   */
  function removeSheet(name){
    props.campaign.sheets = props.campaign.sheets.filter(user => user !== name);
    socket.emit("removeSheetCampaignAccess", name, props.campaign.name);
  }

  /**
   * Checks to see if the user's sheet list includes param sheet
   * @param {string} sheet Sheet object checked to see if in user's sheet list.
   * @return {boolean} True/False if sheet is present in userStore's list.
   */
  function campaignSheetForUser(sheet){
    return userStore.sheets.find(s => s.name === sheet) !== undefined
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
        - {{ user.user }} <button @click="removeUser(user)">Remove</button>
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
  </style>
<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { useUserStore } from '@/stores/user';
  import { socket } from "@/utilities/socket";
  import ScoreSettingsMain from '../parts/scoreSettings/scoreSettingsMain.vue';

  const userStore = useUserStore();

  const props = defineProps([
    'campaign'
  ])

  let newUser = ''
  let newSheet = ''

  // Pull in sheets from the userStore based on username
  //socket.emit("getSheet", userStore.username, localStorage.getItem("sessionId"), props.sheetName);

  /**
   * Emits addUserCampaignAccess from the modal and adds the var newUser to the campaign's accessible user list.
   * Emit caught in backend's index.js
   */
  function addUser(){
    //console.log(newUser); // DEBUG: Console log user being added.
    props.campaign.accessableBy.push({'user': newUser, 'role': 'Read'});
    socket.emit("addUserCampaignAccess", newUser, props.campaign.id);
  }

  /**
   * Emits addSheetCampaignAccess from the modal and adds the newSheet var to the campaign's list
   * Emit caught in backend's ndex.js
   */
  function addSheet(){
    //console.log(props.campaign.id, newSheet); // DEBUG: Console log campaign name & sheet name
    props.campaign.sheets.push(newSheet);
    socket.emit("addSheetCampaignAccess", newSheet, props.campaign.id);
  }

  /**
   * Emits removeUserCampaignAccess from the modal to revoke access to the sheet for param name.
   * Emit caught in backend's index.js
   * @param {object} user User to emit as removed from the campaign access.
   */
  function removeUser(user){
    console.log(user);
    props.campaign.accessableBy = props.campaign.accessableBy.filter(u => u.user !== user.user);
    socket.emit("removeUserCampaignAccess", user.user, props.campaign.id);
    if(userStore.username === user.user){
      emit('confirm');
    }
  }

  /**
   * Emits removeSheetCampaignAccess from the modal to revoke a sheet from being included in the campaign.
   * Emit caught in backend's index.js
   * @param {string} name Name of sheet to remove from the campaign being edited. Case-sensitive
   */
  function removeSheet(name){
    props.campaign.sheets = props.campaign.sheets.filter(user => user !== name);
    socket.emit("removeSheetCampaignAccess", name, props.campaign.id);
  }

  /**
   * Checks to see if the user's sheet list includes param sheet
   * @param {string} sheet Sheet object checked to see if in user's sheet list.
   * @return {boolean} True/False if sheet is present in userStore's list.
   */
  function campaignSheetForUser(sheet){
    return userStore.sheets.find(s => s.name === sheet) !== undefined
  }

  const roleMap = {
    'Owner': ['Owner', 'Edit', 'Read'],
    'Edit': ['Edit'],
    'Read': ['Read']
  }

  function roleChecker(){
    let rm = roleMap[props.campaign.role];
    //console.log(props.campaign.id, rm)
    return rm;
  }

  function updateRole(e, user){
    
    if(e.target.value === 'REMOVE'){
      removeUser(user);
    }else{
      user.role = e.target.value;
      socket.emit('updateUserCampaignAccess', user.user, props.campaign.id, e.target.value);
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
      <h1>Editing {{ props.campaign.name }}</h1>
      <br>
      <h3>User Access</h3>
      <div v-for="user in props.campaign.accessableBy" :key="user.user">
        - {{ user.user }} 
        <select :disabled="!roleChecker().includes(user.role)" @change="updateRole($event, user)">
          <template v-for="role in roleChecker()" :key="role">
            <option v-if="!roleChecker().includes(user.role)" selected disabled>{{ user.role }}</option>
            <option :selected="roleChecker().includes(user.role) && user.role === role" >{{ role }}</option>
          </template>
          <option v-if="props.campaign.role === 'Owner' || user.user === userStore.username">REMOVE</option>
        </select>
        <!-- <button @click="removeUser(user)">Remove</button> -->
      </div>
      <div v-if="['Owner', 'DM'].includes(props.campaign.role)">
        <input type="textbox" v-model="newUser"><button @click="addUser()">Add User</button>
      </div>   

      <h3>Sheet Access</h3>
      <template v-for="sheet in props.campaign.sheets" :key="sheet.name">
        <div v-if="campaignSheetForUser(sheet)">
          - {{ sheet }} 
          <button v-if="['Owner', 'Edit'].includes(props.campaign.role)" @click="removeSheet(sheet)">Remove</button>
        </div>
      </template>
      <div v-if="['Owner', 'Edit'].includes(props.campaign.role)">
        <input type="textbox" v-model="newSheet"><button @click="addSheet()">Add Sheet</button>
      </div> 

      <h2>Skills</h2>
      <ScoreSettingsMain :campaign="campaign">
      </ScoreSettingsMain>
    </VueFinalModal>
  </template>

  <style>
  </style>
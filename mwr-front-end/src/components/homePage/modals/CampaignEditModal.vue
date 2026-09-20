<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { useUserStore } from '@/stores/user';
  import { socket } from "@/utilities/socket";
  import ScoreSettingsMain from '../parts/scoreSettings/scoreSettingsMain.vue';
  import CurrencySettings from '../parts/scoreSettings/currencySettings.vue'
  import { onMounted, onUnmounted, ref, nextTick } from "vue";
import TrackerSettings from '../parts/scoreSettings/trackerSettings.vue';
import { suppressCampaignSharedSync } from '@/utilities/library';

  const userStore = useUserStore();

  const props = defineProps([
    'campaign'
  ])

  onMounted(() => {
    console.log('connectToCampaign', userStore.username, "", props.campaign.name);
    socket.emit('connectToCampaign', userStore.username, "", props.campaign.name);
    userStore.currentCampaign = props.campaign.name;
})

  onUnmounted(() => {
      suppressCampaignSharedSync.value = true;
      userStore.currentCampaign = '';
      userStore.currentCampaignShared = {
          gear: [],
          skills: {},
          trackers: []
      };
      nextTick(() => {
        suppressCampaignSharedSync.value = false;
      })
  })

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
      <div class="h-[90vh] overflow-y-auto p-6 space-y-6">
        <!-- Header -->
        <h1 class="text-2xl font-bold text-gray-100">Editing {{ props.campaign.name }}</h1>

        <!-- Two Column Layout -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- User Access Section -->
          <div class="bg-gray-800 rounded-lg p-4 shadow-sm flex flex-col space-y-3">
            <div class="text-lg font-semibold text-gray-100 border-b border-gray-600 pb-2">User Access</div>
            <div class="flex-1 space-y-2">
              <div v-for="user in props.campaign.accessableBy" :key="user.user" class="flex items-center justify-between p-3 bg-gray-700 rounded-md hover:bg-gray-650 transition-colors">
                <span class="font-medium text-gray-100">{{ user.user }}</span>
                <select :disabled="!roleChecker().includes(user.role)" @change="updateRole($event, user)" class="px-2 py-1 bg-gray-600 text-gray-100 border border-gray-500 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-500 disabled:cursor-not-allowed hover:bg-gray-550 transition-colors">
                  <template v-for="role in roleChecker()" :key="role">
                    <option v-if="!roleChecker().includes(user.role)" selected disabled>{{ user.role }}</option>
                    <option :selected="roleChecker().includes(user.role) && user.role === role">{{ role }}</option>
                  </template>
                  <option v-if="props.campaign.role === 'Owner' || user.user === userStore.username">REMOVE</option>
                </select>
              </div>
            </div>
            <div v-if="['Owner', 'DM'].includes(props.campaign.role)" class="flex gap-2 pt-2">
              <input type="text" v-model="newUser" placeholder="Username" class="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 text-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-400">
              <button @click="addUser()" class="px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors duration-200 text-sm font-medium">Add User</button>
            </div>
          </div>

          <!-- Sheet Access Section -->
          <div class="bg-gray-800 rounded-lg p-4 shadow-sm flex flex-col space-y-3">
            <div class="text-lg font-semibold text-gray-100 border-b border-gray-600 pb-2">Sheet Access</div>
            <div class="flex-1 space-y-2">
              <template v-for="sheet in props.campaign.sheets" :key="sheet.name">
                <div v-if="campaignSheetForUser(sheet)" class="flex items-center justify-between p-3 bg-gray-700 rounded-md hover:bg-gray-650 transition-colors">
                  <span class="font-medium text-gray-100">{{ sheet }}</span>
                  <button v-if="['Owner', 'Edit'].includes(props.campaign.role)" @click="removeSheet(sheet)" class="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 transition-colors duration-200 font-medium">Remove</button>
                </div>
              </template>
            </div>
            <div v-if="['Owner', 'Edit'].includes(props.campaign.role)" class="flex gap-2 pt-2">
              <input type="text" v-model="newSheet" placeholder="Sheet name" class="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 text-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-400">
              <button @click="addSheet()" class="px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors duration-200 text-sm font-medium">Add Sheet</button>
            </div>
          </div>
        </div>

        <!-- Skills Section -->
        <div class="bg-gray-800 rounded-lg p-4 shadow-sm">
          <h2 class="text-lg font-semibold text-gray-100 border-b border-gray-600 pb-2 mb-4">Skills</h2>
          <ScoreSettingsMain></ScoreSettingsMain>
        </div>

        <!-- Currencies Section -->
        <div class="bg-gray-800 rounded-lg p-4 shadow-sm">
          <h2 class="text-lg font-semibold text-gray-100 border-b border-gray-600 pb-2 mb-4">Currencies</h2>
          <CurrencySettings :campaign="props.campaign"></CurrencySettings>
        </div>

        <!-- Tracker Section -->
        <div class="bg-gray-800 rounded-lg p-4 shadow-sm">
          <h2 class="text-lg font-semibold text-gray-100 border-b border-gray-600 pb-2 mb-4">Trackers</h2>
          <TrackerSettings :campaign="props.campaign"></TrackerSettings>
        </div>
      </div>
    </VueFinalModal>
  </template>

  <style>
  </style>
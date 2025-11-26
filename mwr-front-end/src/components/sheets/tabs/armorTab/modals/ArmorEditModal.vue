<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { usePlayerStore } from '@/stores/player';
  import { useConstantStore } from '@/stores/constant';
  import { ref, watch } from 'vue'

  const props = defineProps([
    'armor'
  ])


  const emit = defineEmits([
    'change'
  ])


  const playerStore = usePlayerStore();
  const constantStore = useConstantStore();

  let displayName = ref(props.armor.displayName);

  /**
   * Edit the weapon relevant to the modal.
   * Emits a confirm to close the modal.
   */
  function editArmor(){
    // Get armor details from the playerStore, filtered based on armor ID
    let armor = playerStore.armor.find(w => w.id === props.armor.id);
    armor.displayName = displayName;

    // Emit confirm to close the modal.
    emit('confirm');
  }


</script>

  <template>
    <VueFinalModal
      class="confirm-modal"
      content-class="confirm-modal-content"
      overlay-transition="vfm-fade"
      content-transition="vfm-fade"
    >
      <h1>Edit Weapon</h1>

      <div class="spellDetails">
        <div class="row">
            <span class="spellDetailsName">{{ armor.baseArmor }} {{ armor.pieceType }}</span>
        </div>
        <div class="row">
            Display Name: <input v-model="displayName">
        </div>
    </div>

      <button @click="editArmor()">
        Confirm
      </button>
    </VueFinalModal>
  </template>

  <style>
  </style>
<script setup>
    import { computed, ref } from 'vue'
    import SimpleAddAbilityModal from '../modals/SimpleAddAbilityModal.vue';
    import { useModal, useModalSlot } from 'vue-final-modal'
    import { usePlayerStore } from '../../../../../stores/player';
    import { useUserStore } from '../../../../../stores/user';
    
    const props = defineProps({
        abilityName: String,
        abilityFields: Object
    })

    const playerStore = usePlayerStore();
    const userStore = useUserStore();

    
    let displayDesc = ref(false);
    let popupStyle = ref({ top: '0px', left: '0px' });
    let popupRef = ref(null);

    const showDesc = computed(() => {
        return props.abilityFields.full && displayDesc.value
    })

    /**
     * Opens a bounding box with the display content underneath and left of
     * the attribute box. CSS handled locally below.
     * @param {boolean} display Whether to display the popup
     * @param {object} event Hover event on object to place the box relative to. 
    */
    function setPopupDisplay(display, event) {
        // Ignore events from img elements or their parents
        if (event.target.tagName === 'IMG' || event.target.closest('img')) {
            displayDesc.value = false;
            return;
        }
        
        displayDesc.value = display;
        
        if (display && popupRef.value) {
            const rowElement = event.currentTarget;
            const attrBounding = rowElement.getBoundingClientRect();
            popupStyle.value = {
                top: `${attrBounding.bottom + 10}px`,
                left: `${attrBounding.left}px`
            };
        }
    }


    const simpleAddAbilityModal = useModal({
        component: SimpleAddAbilityModal,
        attrs: {
            name: props.abilityName,
            fields: props.abilityFields,
            onConfirm() {
                simpleAddAbilityModal.close()
            }
        }
    })


    function removeAbility(){
        if(userStore.currentSheet.role !== 'Read'){
            delete playerStore.abilities[props.abilityName]
        }
    }

</script>

<template>
    <div class="abilityRow">
        <div class="row" @mouseover="setPopupDisplay(true, $event)" @mouseleave="displayDesc = false">
            <img v-if="!props.disabled" class="rowIcon handle" src="@/assets/icons/draggable.png">
            {{props.abilityName}} - {{props.abilityFields.simple}}
            <img v-if="!props.disabled" class="rowIcon selectable" src="@/assets/icons/edit.svg" @click="simpleAddAbilityModal.open()" v-bind:style="'margin-left: auto'">
            <img v-if="!props.disabled" class="rowIcon selectable" src="@/assets/icons/trash.svg" @click="removeAbility()">
        </div>
        <div class="row">
            <div class="wepAttrBox" v-for="(value, name) in props.abilityFields.tags">{{ name }}</div>
        </div>
        <div class="popup" ref="popupRef" v-show="showDesc" :style="popupStyle"> 
            {{ props.abilityFields.full }}
        </div>
    </div>


</template>

<style scoped>
.abilityRow {
    width: 100%;
    margin-bottom: var(--colMargin);
    display: flex;
    flex-direction: column;
    border: 0px;
    padding: var(--colMargin);
    border-radius: var(--cornerRadius);
    background-color: var(--color-border);
}

.popup {
    position: fixed;
    height: auto;
    max-width: 400px;
    max-height: none;
    word-wrap: break-word;
    white-space: normal;
    overflow: visible;
    z-index: 1000;
}

</style>
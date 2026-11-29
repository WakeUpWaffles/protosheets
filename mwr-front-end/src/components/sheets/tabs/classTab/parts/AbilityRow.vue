<script setup>
    import { computed, ref } from 'vue'
    import SimpleAddAbilityModal from '../modals/SimpleAddAbilityModal.vue';
    import { useModal, useModalSlot } from 'vue-final-modal'
    import { usePlayerStore } from '../../../../../stores/player';
    import { useUserStore } from '../../../../../stores/user';
    import { useConstantStore } from '@/stores/constant';
    import { defineAsyncComponent } from 'vue'
    import GenericPopup from '../../../../generic/GenericPopup.vue';
    import GenericTag from '../../../../generic/GenericTag.vue';
    import { useHoverDelay } from '@/utilities/composables/useHoverDelay';
    
    const props = defineProps({
        abilityName: String,
        abilityFields: Object
    })

    const playerStore = usePlayerStore();
    const userStore = useUserStore();
    const constantStore = useConstantStore();

    /**
     * Looks up a tag's description, ignoring any extra text such as "Reach (10)".
     * @param {string} tagName Tag as stored on the ability.
     * @return {string} Tag description, or empty if the tag is custom.
     */
    function tagDesc(tagName) {
        return constantStore.getTag(tagName.replace(/\s*\(.*\)\s*$/, ''))?.desc ?? '';
    }

    let rowEl = ref(null);
    const { show: displayDesc, schedule: scheduleDesc, cancel: hideDesc } = useHoverDelay();

    const showDesc = computed(() => {
        return props.abilityFields.full && displayDesc.value
    })

    /**
     * Shows the ability description popup below the row. Ignores hover events
     * originating from img elements (icons) so their own tooltips/clicks aren't affected.
     * @param {object} event Hover event on object to place the box relative to. 
    */
    function showPopup(event) {
        // Ignore events from img elements or their parents
        if (event.target.tagName === 'IMG' || event.target.closest('img')) {
            hideDesc();
            return;
        }

        scheduleDesc();
    }


    let simpleAddAbilityModal = null;

    function openEditModal() {
        simpleAddAbilityModal = useModal({
            component: SimpleAddAbilityModal,
            attrs: {
                name: props.abilityName,
                fields: props.abilityFields,
                isEdit: true,
                onConfirm() {
                    simpleAddAbilityModal.close()
                }
            }
        })
        simpleAddAbilityModal.open();
    }


    function removeAbility(){
        if(userStore.currentSheet.role !== 'Read'){
            playerStore.abilities = playerStore.abilities.filter(a => a.name !== props.abilityName)
        }
    }

    function openDetailsModal() {
        const abilityDetailsModal = useModal({
            component: defineAsyncComponent(() => import('../modals/AbilityDetailsModal.vue')),
            attrs: {
                background: 'interactive',
                'focus-trap': false,
                'lock-scroll': false,
                ability: props.abilityFields,
                onBeforeUnmount() { destroy() }
            }
        })
        abilityDetailsModal.open();
    }

</script>

<template>
    <div class="abilityRow">
        <div class="row" ref="rowEl" @mouseover="showPopup($event)" @mouseleave="hideDesc">
            <img v-if="!props.disabled" class="rowIcon handle" src="@/assets/icons/draggable.png">
            <span class="ablName">{{props.abilityName}}</span>
            <img class="rowIcon selectable" src="@/assets/icons/search.svg" @click="openDetailsModal()" v-bind:style="'margin-left: auto'">
            <img v-if="!props.disabled" class="rowIcon selectable" src="@/assets/icons/edit.svg" @click="openEditModal()">
            <img v-if="!props.disabled" class="rowIcon selectable" src="@/assets/icons/trash.svg" @click="removeAbility()">
        </div>
        <div class="row simpleDesc prevent-highlight">
            {{ props.abilityFields.simple }}
        </div>
        <div class="row prevent-highlight">
            <GenericTag v-for="(value, name) in props.abilityFields.tags" :key="name" :name="name" :desc="tagDesc(name)"></GenericTag>
        </div>
        <GenericPopup :show="displayDesc && !!props?.abilityFields.full" :anchor-el="rowEl" placement="below">
            {{ props.abilityFields.full }}
        </GenericPopup>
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

.ablName {
    margin-right: 1em;
}

.simpleDesc {
    overflow-y: auto;
    max-height: 12rem;
    word-wrap: break-word;
    white-space: pre-wrap;
    /* background-color: var(--color-background); */
    padding: var(--colMargin);
    border-radius: var(--cornerRadius);
}

</style>
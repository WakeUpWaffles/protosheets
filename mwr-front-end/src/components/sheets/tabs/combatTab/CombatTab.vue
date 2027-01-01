<script setup>
import { usePlayerStore } from '@/stores/player';
import { useParserStore } from '@/stores/parser';
import { useModal } from 'vue-final-modal';
import { defineAsyncComponent } from 'vue';

const playerStore = usePlayerStore();
const parserStore = useParserStore();

const flashingPotions = new Set();
const flashingSpells = new Set();

const consumePotion = (potion) => {
  // Find the potion in the playerStore's actual inventory
  const inventory = playerStore.Inventory.find(container => container.isMain);
  const actualPotion = inventory.items.find(item => item.id === potion.id);
  
  if (actualPotion && actualPotion.count > 0) {
    actualPotion.count -= 1;
    
    // Trigger flash animation
    flashingPotions.add(potion.id);
    setTimeout(() => {
      flashingPotions.delete(potion.id);
    }, 300);
  }
};

const useSpellSlot = (spellLevel) => {
  // Find the spell level in the playerStore's actual spells
  const actualSpellLevel = playerStore.Spells.knownSpells.find(level => level.level === spellLevel.level);
  
  if (actualSpellLevel && actualSpellLevel.used > 0) {
    actualSpellLevel.used -= 1;
    
    // Trigger flash animation
    flashingSpells.add(spellLevel.level);
    setTimeout(() => {
      flashingSpells.delete(spellLevel.level);
    }, 300);
  }
};

const openDetailsModal = (ability) => {
  const abilityDetailsModal = useModal({
    component: defineAsyncComponent(() => import('../classTab/modals/AbilityDetailsModal.vue')),
    attrs: {
      background: 'interactive',
      'focus-trap': false,
      'lock-scroll': false,
      ability: ability,
    }
  })
  abilityDetailsModal.open();
};

const openSpellDetailsModal = (spell) => {
  const spellDetailsModal = useModal({
    component: defineAsyncComponent(() => import('../spellTab/modals/SpellDetailsModal.vue')),
    attrs: {
      background: 'interactive',
      'focus-trap': false,
      'lock-scroll': false,
      spell: spell,
    }
  })
  spellDetailsModal.open();
};

const hasAbilityTag = (ability, ...tagVariants) => {
  if (!ability.tags) return false;
  const lowerTags = Object.keys(ability.tags).map(tag => tag.toLowerCase());
  return tagVariants.some(variant => lowerTags.includes(variant.toLowerCase()));
};


</script>

<template>
    <div id="combatTab" class="tab combatGrid">
        <!-- Column 1: Attacks Section -->
        <div class="section">
            <div class="sectionHeader">Actions</div>
            <div class="sectionContent">
                <div class="itemList">
                    <template v-for="equippedWeapon in parserStore.weapons.filter(w => w.equipped)" :key="equippedWeapon.id">
                        <div class="dummyItem">{{equippedWeapon.displayName}} (Attack: {{equippedWeapon.attackVal}}, Damage: {{equippedWeapon.damageDiceFormattedVal}}{{ equippedWeapon.damageStaticVal }})</div>
                    </template>
                    <template v-for="ability in parserStore.abilities" :key="ability.name">
                        <template v-if="hasAbilityTag(ability, 'Action')">
                            <div class="dummyItem">{{ ability.name }}<img class="rowIcon selectable" src="@/assets/icons/search.svg" @click="openDetailsModal(ability)"></div>
                        </template>
                    </template>
                    <template v-for="level in parserStore.spells.knownSpells" :key="level.level">
                        <template v-for="spell in level.spells" :key="spell.name">
                            <template v-if="spell['Casting Time'] === 'Action' && (parserStore.spells.isPrepared === false || spell['prepared'] === true)">
                                <div class="dummyItem">{{spell.name}} ({{level.level}})<img class="rowIcon selectable" src="@/assets/icons/search.svg" @click="openSpellDetailsModal(spell)"></div>
                            </template>
                        </template>
                        
                    </template>
                </div>
            </div>
        </div>

        <!-- Column 2: Reactions and Bonus Actions -->
        <div class="col2">
            <!-- Bonus Actions Section -->
            <div class="section">
                <div class="sectionHeader">Bonus Actions</div>
                <div class="sectionContent">
                    <div class="itemList">
                        <template v-for="potion in parserStore.Inventory.find(container => container.isMain).items.filter(item => item.name.toLowerCase().includes('potion'))" :key="potion.id">
                            <div class="dummyItem">Drink {{ potion.name }}<span @click="consumePotion(potion)" :class="{ flashing: flashingPotions.has(potion.id) }" class="potionCount">({{ potion.count }})</span></div>
                        </template>
                        <template v-for="ability in parserStore.abilities" :key="ability.name">
                            <template v-if="hasAbilityTag(ability, 'Bonus', 'Bonus Action')">
                                <div class="dummyItem">{{ ability.name }}<img class="rowIcon selectable" src="@/assets/icons/search.svg" @click="openDetailsModal(ability)"></div>
                            </template>
                        </template>
                        <template v-for="level in parserStore.spells.knownSpells" :key="level.level">
                            <template v-for="spell in level.spells" :key="spell.name">
                                <template v-if="spell['Casting Time'] === 'Bonus' && (parserStore.spells.isPrepared === false || spell['prepared'] === true)">
                                    <div class="dummyItem">{{spell.name}} ({{level.level}})<img class="rowIcon selectable" src="@/assets/icons/search.svg" @click="openSpellDetailsModal(spell)"></div>
                                </template>
                            </template>
                            
                        </template>
                    </div>
                </div>
            </div>

            <!-- Reactions and Free Actions Section -->
            <div class="section reactionsRow">
                <!-- Reactions -->
                <div class="subSection">
                    <div class="sectionHeader">Reactions</div>
                    <div class="sectionContent">
                        <div class="itemList">
                            <template v-for="ability in parserStore.abilities" :key="ability.name">
                                <template v-if="hasAbilityTag(ability, 'Reaction')">
                                    <div class="dummyItem">{{ ability.name }}<img class="rowIcon selectable" src="@/assets/icons/search.svg" @click="openDetailsModal(ability)"></div>
                                </template>
                            </template>
                            <template v-for="level in parserStore.spells.knownSpells" :key="level.level">
                                <template v-for="spell in level.spells" :key="spell.name">
                                    <template v-if="spell['Casting Time'] === 'Reaction' && (parserStore.spells.isPrepared === false || spell['prepared'] === true)">
                                        <div class="dummyItem">{{spell.name}} ({{level.level}})<img class="rowIcon selectable" src="@/assets/icons/search.svg" @click="openSpellDetailsModal(spell)"></div>
                                    </template>
                                </template>
                                
                            </template>
                        </div>
                    </div>
                </div>

                <!-- Free Actions -->
                <div class="subSection">
                    <div class="sectionHeader">Free Actions</div>
                    <div class="sectionContent">
                        <div class="itemList">
                            <template v-for="ability in parserStore.abilities" :key="ability.name">
                                <template v-if="hasAbilityTag(ability, 'Free', 'Free Action', 'Passive')">
                                    <div class="dummyItem">{{ ability.name }}<img class="rowIcon selectable" src="@/assets/icons/search.svg" @click="openDetailsModal(ability)"></div>
                                </template>
                            </template>
                            <template v-for="level in parserStore.spells.knownSpells" :key="level.level">
                                <template v-for="spell in level.spells" :key="spell.name">
                                    <template v-if="spell['Casting Time'] === 'Free' && (parserStore.spells.isPrepared === false || spell['prepared'] === true)">
                                        <div class="dummyItem">{{spell.name}} ({{level.level}})<img class="rowIcon selectable" src="@/assets/icons/search.svg" @click="openSpellDetailsModal(spell)"></div>
                                    </template>
                                </template>
                                
                            </template>
                        </div>
                    </div>
                </div>
            </div>

        </div>

        <!-- Column 3: Spell Slots & Save Info -->
        <div class="section">
            <div class="sectionHeader">Spell Slots</div>
            <div class="sectionContent">
                <div class="spellSlotsDisplay">
                    <template v-for="spellLevel in parserStore.spells.knownSpells.filter(level => level.level !== 'Cantrip')" :key="spellLevel.level">
                        <div class="dummyStat">
                            <span class="statLabel">{{ spellLevel.level }}:</span>
                            <span @click="useSpellSlot(spellLevel)" :class="{ flashing: flashingSpells.has(spellLevel.level) }" class="statValue">{{ spellLevel.used }}/{{ spellLevel.slots }}</span>
                        </div>
                    </template>
                    <div class="dummyStat">
                        <span class="statLabel">DC:</span>
                        <span class="statValue">{{ parserStore.spells.saveDC }}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Hit Die Section -->
        <!-- <div class="section">
            <div class="sectionHeader">Hit Die</div>
            <div class="sectionContent">
                <div class="hitDieDisplay">
                    <div class="dummyHitDie">12d8 (Level 12)</div>
                </div>
            </div>
        </div> -->
    </div>
</template>

<style scoped>
.combatGrid {
    display: grid;
    grid-template-columns: 1fr 1fr 0.2fr;
    gap: var(--colMargin);
    padding: var(--colMargin);
    height: 100%;
    width: 100%;
}

.col2 {
    display: flex;
    flex-direction: column;
    gap: var(--colMargin);
}

.col2 .section {
    flex: 1;
}

.section {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--color-border);
    background-color: var(--color-background-secondary);
    overflow-y: auto;
    min-width: 110px;
}

.reactionsRow {
    flex-direction: row;
    overflow-y: visible;
    gap: var(--colMargin);
    border: none;
}

.subSection {
    display: flex;
    flex-direction: column;
    flex: 1;
    border: 1px solid var(--color-border);
    background-color: var(--color-background-secondary);
    overflow-y: auto;
}

.sectionHeader {
    padding: calc(var(--colMargin) * 0.5);
    background-color: var(--color-border);
    font-weight: 500;
    font-size: 0.9em;
    color: var(--color-text);
}

.sectionContent {
    padding: calc(var(--colMargin) * 0.75);
    min-height: 2em;
    flex: 1;
    display: flex;
    flex-direction: column;
}

.itemList {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: calc(var(--colMargin) * 0.35);
    overflow-y: auto;
    font-size: 1em;
    line-height: 1.4;
}

.equipmentDisplay,
.hitDieDisplay {
    display: flex;
    flex-direction: column;
    gap: calc(var(--colMargin) * 0.5);
}

.spellSlotsDisplay {
    display: grid;
    grid-template-columns: 1fr;
    gap: calc(var(--colMargin) * 0.25);
    font-size: 1.1em;
    line-height: 1.4;
}

.dummyStat {
    display: flex;
    gap: 0.25em;
    align-items: center;
    padding: calc(var(--colMargin) * 0.35);
    background-color: var(--color-background);
}

.statLabel {
    font-weight: 500;
    text-align: right;
    font-size: 0.85em;
    min-width: 2.2em;
}

.statValue {
    background-color: var(--color-border);
    padding: 2px 4px;
    border-radius: 3px;
    font-weight: 600;
    text-align: center;
    cursor: pointer;
    transition: background-color 0.1s ease;
    font-size: 0.85em;
    min-width: 2.5em;
}

.statValue:hover {
    opacity: 0.8;
}

.statValue.flashing {
    animation: potionFlash 0.3s ease-out;
}

.spellSaveDC {
    grid-column: 1 / -1;
}

.dummyItem {
    padding: calc(var(--colMargin) * 0.35);
    background-color: var(--color-background);
    display: flex;
    align-items: center;
    gap: 0.4em;
}

.rowIcon {
    width: 0.9em;
    height: 0.9em;
    cursor: pointer;
    flex-shrink: 0;
}

.dummyEquipment,
.dummyHitDie {
    padding: calc(var(--colMargin) * 0.75);
    background-color: var(--color-background);
    font-size: 0.9em;
}

.potionCount {
    cursor: pointer;
    padding: 0 4px;
    border-radius: 3px;
    transition: background-color 0.1s ease;
}

.potionCount:hover {
    background-color: var(--color-border);
}

.potionCount.flashing {
    animation: potionFlash 0.3s ease-out;
}

@keyframes potionFlash {
    0% {
        background-color: var(--color-border);
        transform: scale(1.1);
    }
    100% {
        background-color: transparent;
        transform: scale(1);
    }
}
</style>
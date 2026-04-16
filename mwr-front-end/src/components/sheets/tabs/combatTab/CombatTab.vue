<script setup>
import { usePlayerStore } from '@/stores/player';
import { useParserStore } from '@/stores/parser';
import { useConstantStore } from '@/stores/constant';

const playerStore = usePlayerStore();
const parserStore = useParserStore();
const constantStore = useConstantStore();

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


</script>

<template>
    <div id="combatTab" class="tab combatGrid">
        <!-- Attacks Section -->
        <div class="section">
            <div class="sectionHeader">Actions</div>
            <div class="sectionContent">
                <div class="itemList">
                    <template v-for="equippedWeapon in parserStore.weapons">
                        <div class="dummyItem">{{equippedWeapon.displayName}} - Attack: {{equippedWeapon.attackVal}} Damage: {{equippedWeapon.damageDiceFormattedVal}}{{ equippedWeapon.damageStaticVal }}</div>
                    </template>
                    <template v-for="level in parserStore.spells.knownSpells">
                        <template v-for="spell in level.spells">
                            <template v-if="spell['Casting Time'] === 'Action'">
                                <div class="dummyItem">{{spell.name}} ({{level.level}}) </div>
                            </template>
                        </template>
                        
                    </template>
                </div>
            </div>
        </div>

        <!-- Class Abilities Section -->
        <div class="section">
            <div class="sectionHeader">Reactions</div>
            <div class="sectionContent">
                <div class="itemList">
                    <template v-for="level in parserStore.spells.knownSpells">
                        <template v-for="spell in level.spells">
                            <template v-if="spell['Casting Time'] === 'Reaction'">
                                <div class="dummyItem">{{spell.name}} ({{level.level}}) </div>
                            </template>
                        </template>
                        
                    </template>
                </div>
            </div>
        </div>

        <!-- Other Spells Section -->
        <div class="section">
            <div class="sectionHeader">Bonus Actions</div>
            <div class="sectionContent">
                <div class="itemList">
                    <template v-for="potion in parserStore.Inventory.find(container => container.isMain).items.filter(item => item.name.toLowerCase().includes('potion'))">
                        <div class="dummyItem">Drink {{ potion.name }}<span @click="consumePotion(potion)" :class="{ flashing: flashingPotions.has(potion.id) }" class="potionCount">({{ potion.count }})</span></div>
                    </template>
                    
                    <template v-for="level in parserStore.spells.knownSpells">
                        <template v-for="spell in level.spells">
                            <template v-if="spell['Casting Time'] === 'Bonus'">
                                <div class="dummyItem">{{spell.name}} ({{level.level}}) </div>
                            </template>
                        </template>
                        
                    </template>
                </div>
            </div>
        </div>

        <!-- Spell Slots & Save Info Section -->
        <div class="section">
            <div class="sectionHeader">Spell Slots & Save Info</div>
            <div class="sectionContent">
                <div class="spellSlotsDisplay">
                    <template v-for="spellLevel in parserStore.spells.knownSpells.filter(level => level.level !== 'Cantrip')">
                        <div class="dummyStat">
                            <span class="statLabel">{{ spellLevel.level }} Level:</span>
                            <span @click="useSpellSlot(spellLevel)" :class="{ flashing: flashingSpells.has(spellLevel.level) }" class="statValue">{{ spellLevel.used }}/{{ spellLevel.slots }}</span>
                        </div>
                    </template>
                    <div class="dummyStat">
                        <span class="statLabel">Spell Save DC:</span>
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
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    gap: var(--colMargin);
    padding: var(--colMargin);
    height: 100%;
    width: 100%;
}

.section {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--color-border);
    background-color: var(--color-background-secondary);
    overflow-y: auto;
}

.sectionHeader {
    padding: calc(var(--colMargin) * 0.75);
    background-color: var(--color-border);
    font-weight: 500;
    font-size: 0.95em;
    color: var(--color-text);
}

.sectionContent {
    padding: var(--colMargin);
    min-height: 2em;
    flex: 1;
    display: flex;
    flex-direction: column;
}

.itemList {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: calc(var(--colMargin) * 0.5);
    overflow-y: auto;
}

.equipmentDisplay,
.hitDieDisplay {
    display: flex;
    flex-direction: column;
    gap: calc(var(--colMargin) * 0.5);
}

.spellSlotsDisplay {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: calc(var(--colMargin) * 0.5);
}

.dummyStat {
    display: flex;
    gap: 0.5em;
    align-items: center;
    padding: calc(var(--colMargin) * 0.5);
    background-color: var(--color-background);
    font-size: 0.9em;
}

.statLabel {
    font-weight: 500;
    min-width: 6.5em;
    text-align: right;
}

.statValue {
    background-color: var(--color-border);
    padding: 2px 6px;
    border-radius: 3px;
    font-weight: 600;
    min-width: 3.5em;
    text-align: center;
    cursor: pointer;
    transition: background-color 0.1s ease;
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
    padding: calc(var(--colMargin) * 0.5);
    background-color: var(--color-background);
    font-size: 0.9em;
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
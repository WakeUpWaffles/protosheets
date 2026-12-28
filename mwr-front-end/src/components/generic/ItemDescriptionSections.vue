<script setup>
import { computed } from 'vue';
import { formatDescription } from '@/utilities/library';

const props = defineProps(['description', 'rowLayout'])

const sections = computed(() => formatDescription(props.description));
</script>

<template>
  <template v-for="(section, sectionIndex) in sections" :key="sectionIndex">
    <div v-if="section.type === 'text'" :class="['formatting', { row: rowLayout }]">{{ section.body }}</div>
    <table v-else-if="section.type === 'table'" :class="{ row: rowLayout }">
      <tr v-for="(row, rowIndex) in section.body" :key="rowIndex">
        <td v-for="(col, colIndex) in row" :key="colIndex">{{ col }}</td>
      </tr>
    </table>
  </template>
</template>

<style scoped>
.formatting {
  white-space: pre-wrap;
}
</style>
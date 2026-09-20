<script setup>
import { computed } from 'vue';
import { formatDescription } from '@/utilities/library';

const props = defineProps(['description', 'rowLayout'])

const sections = computed(() => formatDescription(props.description));
</script>

<template>
  <template v-for="section in sections">
    <div v-if="section.type === 'text'" :class="['formatting', { row: rowLayout }]">{{ section.body }}</div>
    <table v-else-if="section.type === 'table'" :class="{ row: rowLayout }">
      <tr v-for="row in section.body">
        <td v-for="col in row">{{ col }}</td>
      </tr>
    </table>
  </template>
</template>

<style scoped>
.formatting {
  white-space: pre-wrap;
}
</style>

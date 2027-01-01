# Generic Modal Components

This app uses three interconnected modal components to create a consistent, feature-rich interface for selecting, filtering, and creating items. Together they form a complete modal ecosystem for managing content with tabs, search, filtering, and creation workflows.

## Component Overview

The three components work together in a hierarchy:

```
GenericModalLayout (main modal with tabs, search, filters)
├── GenericFilterModal (nested modal for filter configuration)
└── GenericCreateModal (nested modal for creating new items)
```

---

## `GenericModalLayout.vue`

The main modal component that provides a complete item selection interface with:
- Tabbed navigation to organize content by category
- Real-time search functionality
- Advanced multi-source filtering (whitelist/blacklist/default states)
- Item selection with details panel
- Optional "Create New" button integrated with a custom component

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `title` | String | Yes | Title displayed at the top of the modal |
| `content` | Array | Yes | Array of item objects to display in the list |
| `contentName` | String | Yes | Property name in each item to display (e.g., `'name'`, `'title'`) |
| `tabs` | Array | Yes | Array of tab category names for organizing content |
| `tabFilter` | String | Yes | Property name in items to match against the selected tab |
| `selected` | String | Yes | Currently selected item identifier (controls details panel visibility) |
| `hasSearch` | Boolean | No | Whether to show the search input field (default: false) |
| `hasFilter` | Boolean | No | Whether to show the filter button (default: false) |
| `filters` | Object | Conditional | Filter configuration object; required if `hasFilter` is true |
| `hasCreateNew` | Boolean | No | Whether to show the "Create New" button (default: false) |
| `createTitle` | String | Conditional | Title for the create modal; required if `hasCreateNew` is true |
| `createComponent` | Object | Conditional | Vue component to render inside the create modal; required if `hasCreateNew` is true |
| `createClosesAll` | Boolean | No | If true, closing the create modal also closes this modal (default: false) |
| `confirmDisabled` | Boolean | No | If true, the Confirm button is disabled and greyed out (default: false). Armor add uses it until a piece and material are chosen |

### Emitted Events

- **`confirm`** — Fired when:
  - The Confirm button is clicked, OR
  - The create modal closes with `createClosesAll=true`

- **`itemClick`** — Fired when a user clicks an item in the list.
  - Payload: The item's `contentName` value (e.g., the selected spell name)

### Filtering System

The filtering logic is sophisticated and processes in this order:

1. **Tab filtering** — Show only items where `item[tabFilter] === selectedTab`
2. **Whitelist filtering** — If any chip in a filter row has state `2` (whitelist), **only** show items with at least one whitelisted value (any whitelisted chip within a row, or all of them when the row sets `MatchAll`; AND across rows)
3. **Blacklist filtering** — Remove items with any value in state `0`. Values with no chip stay visible
4. **Search filtering** — Filter by substring match on the `contentName` property (case-insensitive)

#### Filter State Values

- **`0`** — Blacklist: Item is hidden
- **`1`** — Default: Item is shown
- **`2`** — Whitelist: Item is shown only if whitelist mode is active

#### Filter Configuration Structure

```javascript
{
  "Book Sources": {
    "Attribute": "Source",        // Property name in items to check
    "Data": {                     // Source values and their filter state
      "PHB": 1,                   // Player's Handbook (default, always shown)
      "TCE": 0,                   // Tasha's (blacklist, always hidden)
      "XGE": 2                    // Xanathar's (whitelist, shown only if enabled)
    }
  },
  "Classes": {
    "Attribute": "Classes",
    "Extract": (spell) => splitList(spell.Classes), // Optional: returns the value(s) to match for an item
    "MatchAll": true,             // Optional: whitelisted chips must all be present (AND) instead of any (OR)
    "Data": { "Bard": 1, "Wizard": 1 }
  }
}
```

`Extract` lets a row match list or derived fields (comma-separated strings, arrays, yes/no flags). Items with no value match a `"None"` chip. Build rows with `buildFilter(items, { attribute, extract, order })` from `src/utilities/filters.js`, which creates one chip per distinct value in the data.

Chip state is saved to `localStorage` as `mwr-filter:<modal title>:<filter name>:<value>` (default state is not stored). Filter rows are defined in `SpellsTab.vue`, `WeaponTab.vue`, `InventoryBox.vue` and `ArmorTab.vue`.

### Usage Example

```vue
<script setup>
import GenericModalLayout from '@/components/generic/modals/GenericModalLayout.vue';
import { ref } from 'vue';

const showModal = ref(false);
const selectedItem = ref('');
const items = ref([
  { name: 'Fireball', Source: 'PHB', Duration: 'Instant' },
  { name: 'Magic Missile', Source: 'PHB', Duration: 'Instant' },
  { name: 'Flame Arrows', Source: 'XGE', Duration: 'Concentration' }
]);

const filters = {
  "Book Sources": {
    "Attribute": "Source",
    "Data": { "PHB": 1, "XGE": 2 }
  }
};

function handleConfirm() {
  console.log('Item selected:', selectedItem.value);
  showModal.value = false;
}

function handleItemClick(event, itemName) {
  selectedItem.value = itemName;
}
</script>

<template>
  <button @click="showModal = true">Open Modal</button>
  
  <GenericModalLayout
    v-if="showModal"
    title="Select a Spell"
    :content="items"
    content-name="name"
    :tabs="['All', 'Evocation', 'Abjuration']"
    tab-filter="School"
    :selected="selectedItem"
    :has-search="true"
    :has-filter="true"
    :filters="filters"
    :has-create-new="true"
    create-title="Create Custom Spell"
    :create-component="CustomSpellForm"
    @confirm="handleConfirm"
    @itemClick="handleItemClick"
  />
</template>
```

---

## `GenericCreateModal.vue`

A lightweight wrapper modal for creating new items. It provides a consistent modal layout (title + divider) and delegates the actual form logic to an injected component.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `title` | String | Yes | Title displayed at the top of the modal |

### Emitted Events

- **`confirm`** — Bubbles up from the slotted component; triggers modal closure

### Slot

The default slot receives your custom creation form component. That component is responsible for:
- Building the form UI
- Emitting `confirm` when the user submits

### Usage Example

```vue
<template>
  <GenericCreateModal title="Create New Spell">
    <CustomSpellForm @confirm="handleSpellCreated" />
  </GenericCreateModal>
</template>
```

The `CustomSpellForm` component should emit `confirm` when the user finishes creating the spell:

```vue
<script setup>
const emit = defineEmits(['confirm']);

function submitForm() {
  // ... save spell logic
  emit('confirm');
}
</script>
```

---

## `GenericFilterModal.vue`

A modal for configuring filter states across all sources in all filter categories. Users click sources to cycle through filter states: blacklist (0) → default (1) → whitelist (2) → repeat.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `title` | String | Yes | Title displayed at the top (usually `"Filter"`) |
| `sources` | Object | Yes | Filter configuration object from the parent `GenericModalLayout` |

### Emitted Events

- **`confirm`** — Fired when the modal is closed; handled by parent to dismiss the filter modal

- **`filter`** — Fired when a user cycles a filter state
  - Payload: `(filterCategory, sourceName, newState)`
  - The parent modal reactively updates the content list and persists the state to localStorage

### Visual States

The UI provides visual feedback for each filter state:

- **Blacklist (0)** — Red border and dark red background
- **Default (1)** — No special styling
- **Whitelist (2)** — Contrast/highlight color border and muted background

### Usage Example

In `GenericModalLayout`, the filter modal is opened like this:

```javascript
const filterModal = useModal({
  component: GenericFilterModal,
  attrs: {
    title: 'Filter',
    sources: filters,
    onConfirm() {
      filterModal.close();
    },
    onFilter(filter, dataPoint, value) {
      filters[filter]["Data"][dataPoint] = value;
      saveFilterState(props.title, filter, dataPoint, value); // Persist under a namespaced key
    }
  }
});
```

---

## Integration Example: Complete Workflow

Here's how all three modals work together in a real scenario:

```vue
<script setup>
import GenericModalLayout from '@/components/generic/modals/GenericModalLayout.vue';
import SpellCreationForm from '@/components/sheets/tabs/spellTab/SpellCreationForm.vue';
import { ref, reactive } from 'vue';

const showSpellModal = ref(false);
const selectedSpell = ref('');
const allSpells = ref([...]); // Your spell list

const filters = reactive({
  "Book Sources": {
    "Attribute": "Source",
    "Data": {
      "PHB": 1,
      "XGE": 2,
      "TCE": 0
    }
  },
  "Spell Level": {
    "Attribute": "Level",
    "Data": {
      "Cantrip": 1,
      "1st": 1,
      "2nd": 1,
      "9th": 2
    }
  }
});

function handleAddSpell() {
  // selectedSpell is already set by @itemClick
  console.log('Adding spell:', selectedSpell.value);
  showSpellModal.value = false;
}

function handleSpellSelected(event, spellName) {
  selectedSpell.value = spellName;
  // Parent updates details panel via slot content
}
</script>

<template>
  <button @click="showSpellModal = true">Add Spell</button>

  <GenericModalLayout
    v-if="showSpellModal"
    title="Select a Spell"
    :content="allSpells"
    content-name="name"
    :tabs="['All', 'Evocation', 'Transmutation', 'Abjuration']"
    tab-filter="School"
    :selected="selectedSpell"
    :has-search="true"
    :has-filter="true"
    :filters="filters"
    :has-create-new="true"
    create-title="Create Custom Spell"
    :create-component="SpellCreationForm"
    :create-closes-all="true"
    @confirm="handleAddSpell"
    @itemClick="handleSpellSelected"
  >
    <!-- Details panel slot: renders details of selectedSpell -->
    <SpellDetailsPanel :spell-name="selectedSpell" />
  </GenericModalLayout>
</template>
```

### What Happens:

1. User clicks "Add Spell" → `GenericModalLayout` opens
2. User can:
   - Switch tabs to filter by school
   - Type in search to find spells by name
   - Click the filter button → `GenericFilterModal` opens to toggle book sources
   - Click "Create New" → `GenericCreateModal` opens with `SpellCreationForm` inside
3. User selects a spell → `@itemClick` updates `selectedSpell`, details panel updates
4. User clicks Confirm → `@confirm` emits, parent adds the spell, modal closes

---

## Best Practices

1. **Filter persistence**: Store filter preferences in localStorage so users' choices persist across sessions.
2. **Detail panels**: The right column is for showing metadata about the selected item. Use a slot to inject custom detail components.
3. **Create component responsibilities**: The component inside `GenericCreateModal` should handle its own state, validation, and API calls. Just emit `confirm` when done.
4. **Search performance**: Since search is applied last in the filter chain, it won't cause unnecessary re-filtering on every keystroke.
5. **Whitelist mode**: Use whitelist filters sparingly. They're useful for DM-banned content or restricted item lists, but default (1) is the most common state.

---

## File Locations

- [`GenericModalLayout.vue`](../../mwr-front-end/src/components/generic/modals/GenericModalLayout.vue)
- [`GenericCreateModal.vue`](../../mwr-front-end/src/components/generic/modals/GenericCreateModal.vue)
- [`GenericFilterModal.vue`](../../mwr-front-end/src/components/generic/modals/GenericFilterModal.vue)

See [GENERIC_POPUPS.md](./GENERIC_POPUPS.md) for similar documentation on hover popup components.

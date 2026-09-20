# Consistent Hover Popups with `GenericPopup` and `useHoverDelay`

This app uses two shared utilities to create consistent hover-triggered popups/tooltips
throughout the sheet UI:

- [`GenericPopup.vue`](../mwr-front-end/src/components/generic/GenericPopup.vue) — renders the
  popup itself, teleported to `<body>` and positioned relative to an anchor element.
- [`useHoverDelay.js`](../mwr-front-end/src/utilities/composables/useHoverDelay.js) — a composable
  that manages the delayed show/hide state for a hover interaction.

Using them together keeps popup behavior (delay, positioning, styling) consistent across
components like `ItemRow`, `InventoryBox`, `AbilityRow`, and `WeaponAttributeItem`.

## `useHoverDelay(delay = 400)`

Returns:

- `show` — a `ref<boolean>`, true once the hover delay has elapsed.
- `schedule()` — call on `@mouseover` to start (or restart) the delay timer.
- `cancel()` — call on `@mouseleave` to clear the timer and hide immediately.

It automatically clears any pending timer when the component unmounts, so you don't need to
handle that yourself.

## `GenericPopup` props

| Prop        | Type      | Default  | Description                                                              |
|-------------|-----------|----------|---------------------------------------------------------------------------|
| `show`      | Boolean   | —        | Whether the popup should be visible.                                     |
| `anchorEl`  | Object    | —        | The `HTMLElement` (usually a template ref) the popup is positioned against. |
| `placement` | String    | `'auto'` | `'auto'` flips above/below the anchor to stay in the viewport; `'below'` always renders below-left of the anchor. |

The popup content goes in the default slot. It won't render if `anchorEl` isn't laid out yet
(e.g. zero width/height), which avoids stale popups appearing over hidden tab panels.

## Basic usage pattern

1. Add a template ref to the element that triggers the popup.
2. Wire up `@mouseover="schedule"` / `@mouseleave="cancel"` on that element.
3. Render `GenericPopup` with `:show`, `:anchor-el`, and optional `placement`, passing the
   tooltip content into its slot.

```vue
<script setup>
import { ref } from 'vue';
import GenericPopup from '@/components/generic/GenericPopup.vue';
import { useHoverDelay } from '@/utilities/composables/useHoverDelay';

const props = defineProps({
  name: String,
  desc: String
});

const attrEl = ref(null);
const { show: displayDesc, schedule: scheduleDesc, cancel: hideDesc } = useHoverDelay();
</script>

<template>
  <div ref="attrEl" @mouseover="scheduleDesc" @mouseleave="hideDesc">
    {{ props.name }}
  </div>
  <GenericPopup :show="displayDesc && !!props.desc" :anchor-el="attrEl" placement="below">
    {{ props.desc }}
  </GenericPopup>
</template>
```

This is essentially the pattern used in
[`WeaponAttributeItem.vue`](../mwr-front-end/src/components/sheets/tabs/weaponTab/parts/WeaponAttributeItem.vue)
and [`ItemRow.vue`](../mwr-front-end/src/components/sheets/tabs/gearTab/parts/ItemRow.vue).

## Conventions to follow

- Always guard `show` with a check that there's actual content to display (e.g.
  `displayDesc && !!props.desc`), so the popup doesn't flash empty.
- Alias the destructured `show`/`schedule`/`cancel` per-instance (e.g. `displayDesc`,
  `scheduleDesc`, `hideDesc`) when a component has multiple popups, to avoid naming collisions.
- Use `placement="below"` for popups anchored to inline elements where flipping above the
  anchor isn't desired (e.g. attribute badges, labels); use the default `'auto'` when the
  anchor could be near the top of the viewport.
- Don't reimplement hover-delay timers or positioning logic in individual components — always
  go through these two shared utilities so popup behavior stays consistent.

# Generic Tracker Component

[GenericTracker.vue](../../mwr-front-end/src/components/generic/GenericTracker.vue) renders a list of tracker columns and, in edit mode, lets the parent restructure them. It is presentational: it never writes to a store. Every change is emitted, and the parent mutates its own data.

## Used By

| Parent | Data | Mode | Notes |
|---|---|---|---|
| [MainTrackersField.vue](../../mwr-front-end/src/components/sheets/hud/tracker/parts/MainTrackersField.vue) | Layout: `userStore.currentCampaignShared.trackers`. Values: `parserStore.core` | Display only | Only handles `update-value`, which writes `playerStore.coreInfo[id]`. |
| [trackerSettings.vue](../../mwr-front-end/src/components/homePage/parts/scoreSettings/trackerSettings.vue) | `userStore.currentCampaignShared.trackers` | Edit only | Passes `sources` and handles every edit event. Shown from the campaign edit modal. |
| [PlayerInfo.vue](../../mwr-front-end/src/components/sheets/hud/tracker/parts/PlayerInfo.vue) | `playerStore.playerInfo` (layout and values together) | Toggled by an Edit/Confirm button | No `sources`, no `set-source` handler. Passes `hideAdd` because it has its own Add button. |

## Data Format

`trackers` is an array of columns. Each column holds one or two cells.

```javascript
[
  { data: [{ id: "hp", name: "HP" }] },                       // single cell
  { data: [{ id: "maxHP", name: "Max HP" },                   // two cells stacked in one column
           { id: "tempHP", name: "Temp HP" }] },
  { data: [{ id: "ac", name: "AC", type: "computed", source: "armorsAc" }] },
  { data: [{ id: "info_ab12cd34", name: "Notes", display: "wide" }] }
]
```

| Cell field | Meaning |
|---|---|
| `id` | Key into the `values` prop. Also used as the row `:key`. |
| `name` | Label. Double-click to rename in edit mode. |
| `type: 'computed'` | The value input is disabled. See `isDisabled` in the component. |
| `source` | Key into the `sources` prop. Only used for the edit-mode dropdown; the component does not compute anything. |
| `display: 'wide'` | Widens the cell. Only honored on single-cell columns (`isWide`). |

The column `:key` is the cell ids joined with `|`, so changing which cells a column holds re-creates it.

## Props

| Prop | Type | Description |
|---|---|---|
| `trackers` | Array | Column array described above. Nothing renders if it is falsy. |
| `isEdit` | Boolean | Switches between value inputs and edit controls. Also enables dragging. |
| `values` | Object | Map of cell `id` to displayed value. |
| `disabled` | Boolean | Disables all value inputs (used for `Read` role). |
| `sources` | Object | `{ key: { label } }` options for the edit-mode dropdown, plus a "Manual" option. Campaign settings pass `TRACKER_SOURCES` from [trackerSources.js](../../mwr-front-end/src/utilities/trackerSources.js). |
| `hideAdd` | Boolean | Hides the built-in "+ Add Tracker" button in edit mode, for parents that render their own. |

## Events

All index arguments are column indices unless stated.

| Event | Arguments | Emitted when |
|---|---|---|
| `update-value` | `id, value` | A value input changes (blur/enter), outside edit mode. |
| `rename-tracker` | `index, newName` | A rename is confirmed with Enter or blur and the name is not blank. `index` is a number for single-cell columns or a `"col-row"` string for two-cell columns. |
| `add-tracker` | none | The "+ Add Tracker" button (edit mode only, unless `hideAdd`). |
| `reorder` | `newList` | A drag finishes. The parent must replace its array with `newList`; the component never mutates the prop. |
| `remove-tracker` | `index` | The remove button on a column. |
| `split-column` | `index` | The split button, shown on two-cell columns. |
| `combine-column` | `index` | The combine button, shown on a single, non-wide column when the next column is also single and non-wide. |
| `set-source` | `id, source` | The dropdown changes. `source` is `''` for Manual. |
| `set-display` | `id, display` | The width toggle, shown on single-cell columns. Sends `'wide'` or `''`. |

## Edit Mode Behavior

- Value inputs are replaced by a source dropdown on each cell.
- Hovering a column reveals the control buttons (width, split or combine, remove) at its right edge. The list gets right padding so the buttons at the row end are not clipped.
- Columns can be dragged. `VueDraggable` binds to a computed list whose setter emits `reorder`.
- The dropdown is sized to match the value input it replaces (`w-14 h-10`, `w-full` when wide, `w-12 h-7` in two-cell columns) so the layout does not shift when toggling edit mode.

## Styling

- Colour utilities (`bg-background`, `bg-border`, `bg-contrast`, `text-background`, `text-contrast`, `border-contrast`) are defined as `@utility` rules in [main.css](../../mwr-front-end/src/assets/main.css) and read the theme variables from `base.css`. Tailwind has no theme entries for these names, so other classes like `bg-primary` would generate nothing.
- The component's scoped `input, select` rule sets `background-color: var(--color-background)`. The unlayered global `select` rule in `main.css` otherwise wins over utility classes and paints the dropdown `var(--color-border)`, the same as the tracker tab.
- The root element uses the class `genericTracker`, not an id, so it does not collide with `id="mainTrackers"` in `MainTrackersField.vue`.
- `PlayerInfo.vue` gives `.trackLeftCol` a fixed `width: 90%` and `align-self: flex-start`. Its parent `.row` centres children, so a content-sized box moved when edit mode changed its width.

## Wiring a New Parent

1. Pass `trackers` and `values` (and `isEdit`).
2. Handle `update-value`. In edit mode also handle the structural events and mutate the same array you passed in.
3. Add `sources` and `set-source` only if cells can be computed. The parent must set or clear `type` and `source` on the cell.

## Known Caveats

Tracked in [KNOWN_ISSUES.md](../KNOWN_ISSUES.md):

- `PlayerInfo.vue` passes a filtered copy of `playerInfo` and its `reorder` handler replaces the whole array, so any legacy flat entries the filter excluded would be dropped on reorder. The watcher normally converts them first.
- Computed values are filled by the Rapture parser only; this component just disables the input.

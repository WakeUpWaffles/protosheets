# `GenericTag`

[`GenericTag.vue`](../../mwr-front-end/src/components/generic/GenericTag.vue) renders a small pill-style
tag. It can show a hover description (via [`GenericPopup`](./GENERIC_POPUPS.md)) and can optionally act
as a toggle, which is used for things like Equipped/Unequipped, Versatile and Aqen's Protection.

Styling comes from the global `.wepAttrBox`, `.wepAttrBoxHover` and `.attrEnabled` classes in
[`main.css`](../../mwr-front-end/src/assets/main.css). The component has no scoped CSS.

## Props

| Prop         | Type    | Default | Description                                                                 |
|--------------|---------|---------|-----------------------------------------------------------------------------|
| `name`       | String  | —       | Text displayed in the tag. Also passed back as the second `update` argument. |
| `desc`       | String  | —       | Description shown in a popup after the hover delay. No popup if empty.      |
| `selectable` | Boolean | `false` | Makes the tag a toggle. Clicking flips its state and emits `update`.        |
| `enabled`    | Boolean | `false` | Whether the toggle is on. Only meaningful when `selectable` is true.        |
| `disabled`   | Boolean | `false` | Blocks toggling and removes the pointer cursor and hover border.            |

## Events

| Event    | Payload                           | Description                                                  |
|----------|-----------------------------------|--------------------------------------------------------------|
| `update` | `(enabled: boolean, name: string)` | Emitted after a click on a selectable, non-disabled tag.     |

## Behavior

- **State ownership:** The tag keeps a local toggled state for instant feedback, and resyncs whenever
  `enabled` changes. The parent is responsible for persisting the change from `@update`.
  If the parent rejects a change, it must update `enabled` itself (a same-value update will not
  resync the local state).
- **Highlight:** The enabled border (`.attrEnabled`) only appears on `selectable` tags.
- **Attribute forwarding:** The component renders the tag plus a teleported `GenericPopup`, so it uses
  `inheritAttrs: false` and binds `$attrs` to the tag element. Classes such as `itemEquipped` passed from
  the parent land on the tag, not the popup.
- **Hover popup:** Uses `useHoverDelay` (400ms) and `placement="below"`.

## Usage

### Plain tag

```vue
<GenericTag :name="armorStats.armorCategory" />
```

### Tag with description

```vue
<GenericTag :name="property.nameVal" :desc="property.descVal" />
```

### Toggle tag

```vue
<GenericTag
  name="Equipped"
  selectable
  :enabled="!!weapon.equipped"
  :disabled="userStore.currentSheet.role === 'Read'"
  @update="setEquipped" />
```

Equipped/Unequipped is rendered as a single tag whose `name` and class switch with state:

```vue
<GenericTag
  :class="weapon.equipped ? 'itemEquipped' : 'itemUnequipped'"
  :name="weapon.equipped ? 'Equipped' : 'Unequipped'"
  selectable
  :enabled="!!weapon.equipped"
  @update="setEquipped" />
```

## Where it is used

- [`WeaponRow.vue`](../../mwr-front-end/src/components/sheets/tabs/weaponTab/parts/WeaponRow.vue) — Equipped toggle
  and weapon properties. Descriptions and the `action` come from the `tags` constant (matched by the name before
  any `(extra)` text). Tags with `action: "toggle"` (Versatile, Aqen's Protection) are selectable; the parser sets
  `selectedVal` and `updateVals` stores the full property string in `enabledAttributes`.
- [`ArmorRow.vue`](../../mwr-front-end/src/components/sheets/tabs/armorTab/parts/ArmorRow.vue) — Equipped toggle,
  armor category and properties. Equipping a piece unequips others of the same type, which `enabled` resyncs.
- [`AbilityRow.vue`](../../mwr-front-end/src/components/sheets/tabs/classTab/parts/AbilityRow.vue) — ability tags.

## Adding a new toggleable tag

1. Pass `selectable` and bind `:enabled` to the persisted value.
2. Handle `@update="(enabled, name) => ..."` and write the value to the store.
3. Pass `:disabled` for read-only sheets.
4. For weapon properties, set `action: "toggle"` on the tag in the DB `tags` list instead of editing the parser.
5. If the toggle affects calculations, add the check in the relevant parser (see
   `hasTagEnabled` and its callers in `utilities/parsers/Rapture.js`).

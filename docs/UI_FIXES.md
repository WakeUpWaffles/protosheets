# UI Fixes (proposed)

Review date: 2026-11-21. Source of findings: live inspection of `http://localhost:5173` (Playwright) plus reading the Vue/CSS source. Nothing in `mwr-front-end/` has been changed; every entry below is a proposal.

## Scope and limits

| Area | Tested | Notes |
|------|--------|-------|
| Login page | Desktop | Mobile not tested |
| Home page | 375, 768, 1280, 1920 px | No horizontal overflow at any width |
| Create Campaign / Edit Sheet modals | 1280 (and 375 for Create Campaign) | Other modals not opened |
| Campaign view / sheet (Test Bren) | 375 px, and an effective ~905 px | See caveat below |
| Sheet tabs | All 7 tabs at 375 px (programmatic clicks) | Armor to Combat not visually inspected at desktop |

Caveats:
- On the sheet page the viewport reported `innerWidth` 905 even after `setViewportSize(1280)`, so the "desktop" sheet results are really ~905 px. 768, 1280 and 1920 px have not been verified for sheet pages.
- Playwright could click the Weapons tab but later tab clicks at ~905 px timed out with `.mainAttr.row` (in the score panel) reported as intercepting pointer events. Clicks dispatched through the DOM worked, and `elementFromPoint` returned the button itself. This is unconfirmed; check by hand with a real mouse.
- No console errors or page errors were captured in the runs where a listener was attached.
- Contrast ratios and keyboard navigation were not measured. Items marked "source" come from reading code, not from observing the behavior.

## Summary

| ID | Priority | Area | Issue |
|----|----------|------|-------|
| 1 | P1 | Sheet tabs | Tab strip clips tab labels and hides Details/Combat on small screens |
| 2 | P1 | Spells tab (mobile) | Controls extend past the viewport and are likely unreachable |
| 3 | P2 | Sheet (mobile) | Floating score-panel toggle overlaps content |
| 4 | P2 | Global | `outline: none` on buttons with no replacement focus style (source) |
| 5 | P2 | Modals, login | Inputs have no associated labels; modals have no close control or accessible name |
| 6 | P2 | Icons | `GenericIcon` renders `<img>` with no `alt` |
| 7 | P2 | Touch targets | Many controls under 44x44 px |
| 8 | P3 | Login | "Login" text sits low in its button |
| 9 | P3 | Login | Enter submits only from the password field (source) |
| 10 | P3 | Campaign view | Blank page until a sheet is picked |
| 11 | P3 | Home page | Sheet rows look clickable but do nothing |

## P1

### 1. Tab strip clips labels and hides tabs

- **Observed:** On the sheet page the tab labels ("Weapons", "Armor", ...) are cut off at the bottom, and a horizontal scrollbar overlaps the tabs. At 375 px the "Details" and "Combat" tabs are off screen, with only the scrollbar to hint they exist.
- **Cause (source):** `#centerColTabs` in `mwr-front-end/src/App.vue` has a fixed `height: var(--centerColTabsHeight)` with `overflow-x: auto; overflow-y: hidden`. The tab buttons in `mwr-front-end/src/components/sheets/hud/topBar/parts/SheetTabList.vue` add `margin: 10px 5px 10px 0` and use `font-size: 1em`, so they are taller than the strip.
- **Proposed fix:**
  - Replace the fixed height with `min-height`, or raise `--centerColTabsHeight`.
  - Reduce the vertical margins on the tab buttons.
  - Add `white-space: nowrap` and `scroll-snap-type: x proximity` so the strip scrolls cleanly.
  - Optionally add a fade or arrow at the right edge so hidden tabs are discoverable.
- **Verify:** Take screenshots at 375, 768 and 1280 px and confirm the tab text is fully visible.

### 2. Spells tab controls past the viewport at 375 px

- **Observed:** With the Spells tab active at 375 px, `Add Spell` and two `-`/`+` buttons had their right edge beyond `innerWidth` while the page's `scrollWidth` stayed 375. That suggests they are clipped by `overflow-x: hidden` on `#centerColTabContent` (`App.vue`) and cannot be reached.
- **Not confirmed:** I did not take a screenshot of this tab. Look at it before fixing.
- **Proposed fix:**
  - Let the spell header or toolbar wrap (`flex-wrap: wrap`).
  - Add `min-width: 0` on the flex children.
  - Check `mwr-front-end/src/components/sheets/tabs/spellTab/SpellsTab.vue`, which sets `overflow-x: hidden` around line 191.

## P2

### 3. Score-panel toggle overlaps content on mobile

- **Observed:** The orange `>` button is fixed at bottom-left and sits on top of the weapon rows (visible over "Greatclub" in the 375 px screenshot).
- **Source:** `mwr-front-end/src/components/sheets/hud/score/ScoreBox.vue`, the `fixed bottom-4 left-4` toggle.
- **Proposed fix:** Add bottom padding to `#centerColTabContent` on small screens, and keep the content clear of the button. Consider making the button smaller or moving it into the header. The 28x44 px size is also too narrow for a touch target.

### 4. No visible keyboard focus style on buttons (source)

- **Source:** `mwr-front-end/src/assets/main.css` sets `button { outline: none; }` (line 50) with no `button:focus-visible` rule in the global CSS. Other files with `outline: none` are `ScoreBox.vue` and `ChangePasswordModal.vue`. `ScoreBox.vue` adds its own focus ring only for the lock button.
- **Proposed fix:** Add a global `button:focus-visible, select:focus-visible { outline: 2px solid var(--color-contrast); outline-offset: 2px; }` and remove it from the places that suppress it.
- **Verify:** Press Tab through the home page and a sheet and confirm the focus ring is visible on every control.

### 5. Missing labels, close controls and dialog names

- **Observed:**
  - In Create Campaign, 2 inputs have no label or `aria-label`. The modal markup is "Campaign Name `<input>` Template `<select>`" with plain text, not `<label>`, in `mwr-front-end/src/components/homePage/modals/CreateCampaignModal.vue`.
  - Edit Sheet has one textbox and two selects with no labels, and no `aria-label`.
  - The login form in `App.vue` uses `<span class="login-label">` instead of `<label>`.
  - None of the modals I opened has a close button. Escape does close them. Clicking the overlay was not tested.
  - The dialogs have `role="dialog"` but no accessible name.
- **Proposed fix:**
  - Use `<label for>` or wrap the control, or add `aria-label`.
  - Add `aria-labelledby` pointing at the modal heading.
  - Add a close ("X" or Cancel) button.
  - Apply the same pattern to the other modals that share `confirm-modal-content` in `main.css`.

### 6. Icons have no `alt` text

- **Observed:** The weapons tab at 375 px had 39 `<img>` elements with no `alt` attribute.
- **Source:** `mwr-front-end/src/components/generic/GenericIcon.vue` renders `<img>` without `alt`. `GenericModalLayout.vue` has three more (search, filter, create_new).
- **Proposed fix:** Give `GenericIcon` an `alt` prop that defaults to `""` for decorative icons. Pass a real description where the icon is the only content of a button, and add an `aria-label` to those buttons.

### 7. Touch targets under 44x44 px

- **Observed (counts of interactive elements under 44 px):**
  - Home page: 16 at every width.
  - Sheet at 375 px: 13 to 45 depending on the tab, 45 on Spells. Examples: score inputs 56x40 and 48x28, mobile sheet select 201x41, panel toggle 28x44.
- **Proposed fix:** Set a `min-height: 44px; min-width: 44px` (or equivalent padding) on touch devices for the small controls, for example through `@media (pointer: coarse)` in `main.css`. The global `button` padding is 8px with a 0.75em font, which produces most of the small buttons.

## P3

### 8. "Login" label sits low in the button

- **Observed:** In the login screenshot the text is near the bottom edge of the button.
- **Likely cause (source):** `.loginButton` sets `height: 2.25rem` and `font-size: 1em`, while the global `button` rule adds `padding: 8px`. The line height of the 1em text is probably larger than the remaining content height, so the text overflows downward. This is inferred from the CSS, not measured.
- **Proposed fix:** In the `.loginButton` rule in `App.vue`, use `padding: 0` with `display: flex; align-items: center; justify-content: center`, or use `min-height` instead of `height`.

### 9. Enter submits only from the password field (source)

- **Source:** `App.vue` puts `@keyup.enter="login"` on the password input only.
- **Proposed fix:** Wrap the fields in a `<form @submit.prevent="login">` and make the button `type="submit"`. That also helps password managers.
- **Related:** The "Wrong login please try again" message is a plain div. Add `role="alert"` so screen readers announce it.

### 10. Blank campaign view

- **Observed:** After "Enter Campaign" the page shows only the header and an empty area until a sheet is chosen in "Select sheet...".
- **Proposed fix:** Show an empty state such as "Select a sheet to begin" (and "No sheets in this campaign" when the list is empty). Alternatively, select the first available sheet by default.

### 11. Sheet rows on the home page look clickable

- **Observed:** Clicking a row in "All Sheets" does nothing.
- **Source:** `mwr-front-end/src/components/homePage/parts/SheetItem.vue` styles the row with `hover:bg-gray-600 transition-colors`, but only the "Edit Sheet" button has a handler.
- **Proposed fix:** Remove the hover style, or make the row open the sheet.

## Not covered

- 768, 1280 and 1920 px on sheet pages.
- Visual review of the Armor, Gear, Abilities, Details and Combat tabs at desktop widths, and the pet, map and other tabs.
- Weapon, armor, spell and tracker add or edit modals, and the change password modal.
- Colour contrast measurements and screen reader behaviour.
- Overlay-click behaviour on modals.

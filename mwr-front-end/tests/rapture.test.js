import test from 'node:test';
import assert from 'node:assert/strict';
import parser from '../src/utilities/parsers/Rapture.js';

// ---------------------------------------------------------------------------
// Fixtures
//
// The Rapture parser reads game data from a `constants` store that is injected
// per call via renderWeapon(state, weapon, constants). Everything below is a
// deterministic stub of that store, so no live services or Vite are needed.
//
// Note: tag toggles (versatile, aqen's protection) are resolved from
// state.weapons (matched by weapon.id), while the weapon argument supplies the
// display fields. The render() helper below keeps the two in sync.
// ---------------------------------------------------------------------------

const WEAPONS = {
    longsword: {
        attackType: 'Melee',
        properties: ['Versatile'],
        baseDieRoll: 8,
        baseDieCount: 1,
        damageType: 'Slashing'
    },
    dagger: {
        attackType: 'Melee',
        properties: ['Finesse', 'Thrown (20/60)'],
        baseDieRoll: 4,
        baseDieCount: 1,
        damageType: 'Piercing'
    },
    bow: {
        attackType: 'Ranged',
        properties: ['Ammunition'],
        baseDieRoll: 8,
        baseDieCount: 1,
        damageType: 'Piercing'
    },
    greatsword: {
        attackType: 'Melee',
        properties: [],
        baseDieRoll: 12,
        baseDieCount: 2,
        damageType: 'Slashing'
    },
    oddDie: {
        attackType: 'Melee',
        properties: [],
        baseDieRoll: 20, // not in [4,6,8,10,12] -> falls back to d4
        baseDieCount: 1,
        damageType: 'Slashing'
    }
};

const METALS = {
    steel: { tier: 1, dieIncrease: 0, damageBonus: 1 },
    adamantium: { tier: 3, dieIncrease: 1, damageBonus: 3 },
    brittle: { tier: 0, dieIncrease: 0, damageBonus: -2 }
};

const TAGS = {
    Versatile: { desc: 'Can be used one-handed with a smaller die.', action: 'toggle' },
    Thrown: { desc: 'Range 20/60.' },
    Finesse: { desc: 'Use Dexterity when it beats Strength.' },
    Ammunition: { desc: 'No ranged option after running out.' }
};

const UPGRADE_DESCS = {
    Sharpened: 'Grants a bonus to damage rolls.',
    Keen: 'Improves the critical range.'
};

function makeConstantStore() {
    return {
        getWeapon(name) {
            const w = WEAPONS[name];
            if (!w) throw new Error(`Unknown weapon fixture: ${name}`);
            return w;
        },
        getMetal(name) {
            return METALS[name]; // undefined for unknown metals (parser uses ?.)
        },
        getTag(name) {
            return TAGS[name]; // undefined for unknown tags (parser uses ?.)
        },
        getWeaponCrit(upgrades) {
            const keen = (upgrades || []).find(u => u.name === 'Keen');
            return keen ? 19 : 20;
        },
        getWeaponBonusDamage(upgrades) {
            return (upgrades || []).reduce((sum, u) => sum + (u.bonusDamage ?? 0), 0);
        },
        getWeaponAttackBonusDamage(upgrades) {
            return (upgrades || []).reduce((sum, u) => sum + (u.attackBonusDamage ?? 0), 0);
        },
        getWeaponUpgrade(name) {
            return { desc: UPGRADE_DESCS[name] ?? '' };
        }
    };
}

// STR 16 -> mod floor(16/2 - 5) = 3; DEX 10 -> mod 0; CON 12 -> mod 1.
function makeState(overrides = {}) {
    return {
        scores: {
            Strength: { score: 16 },
            Dexterity: { score: 10 },
            Constitution: { score: 12 },
            Intelligence: { score: 10 },
            Wisdom: { score: 10 },
            Charisma: { score: 10 }
        },
        proficiencyBonus: 2,
        weapons: [],
        ...overrides
    };
}

function mkWeapon(overrides = {}) {
    return {
        id: 'w1',
        baseWeapon: 'longsword',
        metal: 'steel',
        attackAbility: null,
        damageAbility: null,
        proficient: false,
        bonusAttack: 0,
        bonusDamage: 0,
        enabledAttributes: [],
        WeaponUpgrades: [],
        ...overrides
    };
}

const constants = makeConstantStore();

// render(weapon, stateOverrides) builds a state whose weapons list mirrors the
// weapon's id/enabledAttributes, so tag toggles resolve the same way the real
// app wires them (playerStore.weapons entries carry enabledAttributes).
function render(weapon, stateOverrides = {}) {
    const state = makeState({
        weapons: weapon.id
            ? [{ id: weapon.id, enabledAttributes: weapon.enabledAttributes || [] }]
            : [],
        ...stateOverrides
    });
    return parser.renderWeapon(state, weapon, constants);
}

// ---------------------------------------------------------------------------
// renderWeapon — attack value
// ---------------------------------------------------------------------------

test('renderWeapon: melee attack uses Strength modifier, formatted with +', () => {
    const result = render(mkWeapon());
    // STR 16 -> floor(16/2 - 5) = 3
    assert.equal(result.attackVal, '+3');
    assert.equal(typeof result.attackVal, 'string');
});

test('renderWeapon: finesse melee prefers Dexterity only when it beats Strength', () => {
    const dagger = mkWeapon({ baseWeapon: 'dagger' });
    // DEX (10) does not beat STR (16) -> Strength used: floor(16/2 - 5) = 3
    assert.equal(render(dagger).attackVal, '+3');
    // DEX (16) beats STR (10) -> Dexterity used: floor(16/2 - 5) = 3
    const swapped = render(dagger, {
        scores: { ...makeState().scores, Strength: { score: 10 }, Dexterity: { score: 16 } }
    });
    assert.equal(swapped.attackVal, '+3');
    // Tie (12 vs 12): strict > fails -> Strength used: floor(12/2 - 5) = 1
    const tie = render(dagger, {
        scores: { ...makeState().scores, Strength: { score: 12 }, Dexterity: { score: 12 } }
    });
    assert.equal(tie.attackVal, '+1');
});

test('renderWeapon: ranged attack uses Dexterity modifier', () => {
    const bow = mkWeapon({ baseWeapon: 'bow' });
    // DEX 10 -> floor(10/2 - 5) = 0
    assert.equal(render(bow).attackVal, '+0');
    const dexy = render(bow, {
        scores: { ...makeState().scores, Dexterity: { score: 16 } }
    });
    assert.equal(dexy.attackVal, '+3');
});

test('renderWeapon: explicit attackAbility overrides the weapon attack type', () => {
    // Ranged weapon but forced Strength ability -> STR 16 -> +3
    const bow = mkWeapon({ baseWeapon: 'bow', attackAbility: 'Strength' });
    assert.equal(render(bow).attackVal, '+3');
});

test('renderWeapon: proficiency adds the proficiency bonus', () => {
    const result = render(mkWeapon({ proficient: true }));
    // 3 (STR) + 2 (proficiency) = 5
    assert.equal(result.attackVal, '+5');
});

test('renderWeapon: bonusAttack is added to the attack value', () => {
    const result = render(mkWeapon({ bonusAttack: 2 }));
    assert.equal(result.attackVal, '+5');
});

test('renderWeapon: negative attack values are returned as numbers, not "+ strings"', () => {
    const weak = render(mkWeapon(), {
        scores: { ...makeState().scores, Strength: { score: 4 } }
    });
    // floor(4/2 - 5) = -3
    assert.equal(weak.attackVal, -3);
    assert.equal(typeof weak.attackVal, 'number');
});

// ---------------------------------------------------------------------------
// renderWeapon — damage dice
// ---------------------------------------------------------------------------

test('renderWeapon: base die is emitted unchanged with no metal/versatile increases', () => {
    const result = render(mkWeapon());
    assert.deepEqual(result.damageDiceVal, [8]);
    assert.equal(result.damageDiceFormattedVal, '1d8');
});

test('renderWeapon: metal dieIncrease steps the die up', () => {
    // adamantium: dieIncrease 1 -> d8 becomes d10
    const result = render(mkWeapon({ metal: 'adamantium' }));
    assert.deepEqual(result.damageDiceVal, [10]);
    assert.equal(result.damageDiceFormattedVal, '1d10');
});

test('renderWeapon: versatile attribute adds +1 die increase step', () => {
    const result = render(mkWeapon({ enabledAttributes: ['Versatile'] }));
    // steel dieIncrease 0 + versatile 1 -> d8 becomes d10
    assert.deepEqual(result.damageDiceVal, [10]);
});

test('renderWeapon: tag matching is case-insensitive and ignores parenthesised extras', () => {
    const result = render(mkWeapon({ enabledAttributes: ['versatile (one handed)'] }));
    assert.deepEqual(result.damageDiceVal, [10]);
});

test('renderWeapon: aqen protection adds an extra base die', () => {
    const result = render(mkWeapon({ enabledAttributes: ["Aqen's Protection"] }));
    assert.deepEqual(result.damageDiceVal, [8, 8]);
    assert.equal(result.damageDiceFormattedVal, '2d8');
});

test('renderWeapon: versatile + aqen protection combine (2 dice, +1 step)', () => {
    const result = render(mkWeapon({
        enabledAttributes: ['Versatile', "Aqen's Protection"]
    }));
    assert.deepEqual(result.damageDiceVal, [10, 10]);
    assert.equal(result.damageDiceFormattedVal, '2d10');
});

test('renderWeapon: preview weapons without an id never get tag effects', () => {
    const result = render(mkWeapon({
        id: undefined,
        enabledAttributes: ['Versatile', "Aqen's Protection"]
    }));
    assert.deepEqual(result.damageDiceVal, [8]);
});

test('renderWeapon: die increases past d12 cycle back to d4', () => {
    // greatsword base d12 x2 + adamantium (+1 each): pushes 12 then cycles to d4
    const result = render(mkWeapon({ baseWeapon: 'greatsword', metal: 'adamantium' }));
    assert.deepEqual(result.damageDiceVal, [12, 4, 12, 4]);
    assert.equal(result.damageDiceFormattedVal, '2d12+2d4');
});

test('renderWeapon: base dice outside d4-d12 fall back to d4', () => {
    const result = render(mkWeapon({ baseWeapon: 'oddDie' }));
    assert.deepEqual(result.damageDiceVal, [4]);
    assert.equal(result.damageDiceFormattedVal, '1d4');
});

test('renderWeapon: multiple base dice are compacted into 5e notation', () => {
    const result = render(mkWeapon({ baseWeapon: 'greatsword' }));
    assert.deepEqual(result.damageDiceVal, [12, 12]);
    assert.equal(result.damageDiceFormattedVal, '2d12');
});

// ---------------------------------------------------------------------------
// renderWeapon — static damage
// ---------------------------------------------------------------------------

test('renderWeapon: melee static damage uses Strength + metal bonus + manual bonus', () => {
    const result = render(mkWeapon({ bonusDamage: 2 }));
    // STR 3 + steel damageBonus 1 + bonusDamage 2 = 6
    assert.equal(result.damageStaticVal, '+6');
});

test('renderWeapon: ranged static damage uses Dexterity + metal bonus', () => {
    const result = render(mkWeapon({ baseWeapon: 'bow' }));
    // DEX 0 + steel 1 = 1
    assert.equal(result.damageStaticVal, '+1');
});

test('renderWeapon: explicit damageAbility overrides the attack type for damage', () => {
    // Ranged weapon but forced Constitution (12) -> floor(12/2 - 5) = 1, + metal 1
    const result = render(mkWeapon({ baseWeapon: 'bow', damageAbility: 'Constitution' }));
    assert.equal(result.damageStaticVal, '+2');
});

test('renderWeapon: negative static damage is returned as a number', () => {
    const result = render(mkWeapon({ metal: null, bonusDamage: 0 }), {
        scores: { ...makeState().scores, Strength: { score: 4 } }
    });
    // floor(4/2 - 5) = -3, no metal, no bonus -> -3
    assert.equal(result.damageStaticVal, -3);
    assert.equal(typeof result.damageStaticVal, 'number');
});

test('renderWeapon: metal with negative damageBonus subtracts from damage', () => {
    const result = render(mkWeapon({ metal: 'brittle' }));
    // STR 3 + (-2) = 1
    assert.equal(result.damageStaticVal, '+1');
});

test('renderWeapon: damageTypeVal comes from the base weapon definition', () => {
    assert.equal(render(mkWeapon()).damageTypeVal, 'Slashing');
    assert.equal(render(mkWeapon({ baseWeapon: 'bow' })).damageTypeVal, 'Piercing');
});

// ---------------------------------------------------------------------------
// renderWeapon — upgrades
// ---------------------------------------------------------------------------

test('renderWeapon: weapon without upgrades reports zero bonus damage values', () => {
    const result = render(mkWeapon());
    assert.equal(result.bonusDamageVal, 0);
    assert.equal(result.attackBonusDamageVal, 0);
});

test('renderWeapon: upgrade bonuses are summed from the constants store', () => {
    const result = render(mkWeapon({
        WeaponUpgrades: [
            { name: 'Sharpened', tier: 1, bonusDamage: 2 },
            { name: 'Keen', tier: 2, attackBonusDamage: 1, bonusDamage: 1 }
        ]
    }));
    assert.equal(result.bonusDamageVal, 3);
    assert.equal(result.attackBonusDamageVal, 1);
});

test('renderWeapon: each upgrade becomes a propertiesVal entry with tier description', () => {
    const result = render(mkWeapon({
        WeaponUpgrades: [{ name: 'Sharpened', tier: 1 }]
    }));
    const entry = result.propertiesVal.find(p => p.nameVal === 'Sharpened');
    assert.ok(entry);
    assert.equal(entry.descVal, 'Tier 1: Grants a bonus to damage rolls.');
});

test('renderWeapon: throws when WeaponUpgrades is missing', () => {
    // The parser iterates weapon.WeaponUpgrades unconditionally.
    assert.throws(
        () => render(mkWeapon({ WeaponUpgrades: undefined })),
        TypeError
    );
});

// ---------------------------------------------------------------------------
// renderWeapon — propertiesVal layout
// ---------------------------------------------------------------------------

test('renderWeapon: propertiesVal starts with metal, attack-type and damage-type entries', () => {
    const result = render(mkWeapon());
    assert.deepEqual(result.propertiesVal[0], {
        nameVal: 'steel',
        descVal: 'Tier 1: Bonus Die +0, Damage Bonus +1'
    });
    assert.deepEqual(result.propertiesVal[1], { nameVal: '', descVal: '' });
    assert.deepEqual(result.propertiesVal[2], { nameVal: '', descVal: '' });
});

test('renderWeapon: metal description shows sign of the damage bonus correctly', () => {
    const positive = render(mkWeapon({ metal: 'adamantium' }));
    assert.equal(
        positive.propertiesVal[0].descVal,
        'Tier 3: Bonus Die +1, Damage Bonus +3'
    );
    const negative = render(mkWeapon({ metal: 'brittle' }));
    assert.equal(
        negative.propertiesVal[0].descVal,
        'Tier 0: Bonus Die +0, Damage Bonus -2'
    );
});

test('renderWeapon: missing metal yields an empty description entry', () => {
    const result = render(mkWeapon({ metal: null }));
    assert.equal(result.propertiesVal[0].nameVal, null);
    assert.equal(result.propertiesVal[0].descVal, '');
});

test('renderWeapon: attack/damage ability names are mapped to shorthand labels', () => {
    const result = render(mkWeapon({
        attackAbility: 'Dexterity',
        damageAbility: 'Strength'
    }));
    assert.equal(result.propertiesVal[1].nameVal, 'DEX Attack');
    assert.equal(result.propertiesVal[2].nameVal, 'STR Damage');
});

test('renderWeapon: toggle properties are selectable and reflect enabledAttributes', () => {
    const off = render(mkWeapon());
    const versatileOff = off.propertiesVal.find(p => p.nameVal === 'Versatile');
    assert.equal(versatileOff.descVal, 'Can be used one-handed with a smaller die.');
    assert.equal(versatileOff.actionVal, 'toggle');
    assert.equal(versatileOff.selectableVal, true);
    assert.equal(versatileOff.selectedVal, false);

    const on = render(mkWeapon({ enabledAttributes: ['Versatile'] }));
    const versatileOn = on.propertiesVal.find(p => p.nameVal === 'Versatile');
    assert.equal(versatileOn.selectedVal, true);
});

test('renderWeapon: non-toggle properties get empty actionVal and no selectability', () => {
    const result = render(mkWeapon({ baseWeapon: 'dagger' }));
    const thrown = result.propertiesVal.find(p => p.nameVal === 'Thrown (20/60)');
    assert.ok(thrown);
    assert.equal(thrown.descVal, 'Range 20/60.');
    assert.equal(thrown.actionVal, '');
    assert.equal(thrown.selectableVal, undefined);
    assert.equal(thrown.selectedVal, undefined);
});

test('renderWeapon: unknown tags fall back to empty desc/action', () => {
    WEAPONS.cursed = {
        attackType: 'Melee',
        properties: ['Curses (minor)'],
        baseDieRoll: 6,
        baseDieCount: 1,
        damageType: 'Necrotic'
    };
    try {
        const result = render(mkWeapon({ baseWeapon: 'cursed' }));
        const cursed = result.propertiesVal.find(p => p.nameVal === 'Curses (minor)');
        assert.ok(cursed);
        assert.equal(cursed.descVal, '');
        assert.equal(cursed.actionVal, '');
    } finally {
        delete WEAPONS.cursed;
    }
});

test('renderWeapon: crit entry is added only when crit range is not 20', () => {
    const normal = render(mkWeapon());
    assert.equal(normal.propertiesVal.some(p => p.nameVal === 'Crit on 19'), false);

    const keen = render(mkWeapon({
        WeaponUpgrades: [{ name: 'Keen', tier: 1 }]
    }));
    assert.ok(keen.propertiesVal.some(p => p.nameVal === 'Crit on 19'));
});

test('renderWeapon: proficient weapons get a Proficient entry', () => {
    const no = render(mkWeapon({ proficient: false }));
    assert.equal(no.propertiesVal.some(p => p.nameVal === 'Proficient'), false);
    const yes = render(mkWeapon({ proficient: true }));
    assert.ok(yes.propertiesVal.some(p => p.nameVal === 'Proficient'));
});

// ---------------------------------------------------------------------------
// renderWeapon — purity
// ---------------------------------------------------------------------------

test('renderWeapon: returns a copy and never mutates the input weapon', () => {
    const weapon = mkWeapon();
    const result = render(weapon);
    assert.notEqual(result, weapon);
    assert.equal(result.id, weapon.id);
    assert.equal(weapon.attackVal, undefined);
    assert.equal(weapon.propertiesVal, undefined);
});

// ---------------------------------------------------------------------------
// diffState
// ---------------------------------------------------------------------------

const diffState = (prev, next) => parser.diffState(prev, next);

test('diffState: identical references return undefined', () => {
    const obj = { a: 1 };
    assert.equal(diffState(obj, obj), undefined);
});

test('diffState: unchanged primitives return undefined', () => {
    assert.equal(diffState(5, 5), undefined);
    assert.equal(diffState('x', 'x'), undefined);
    assert.equal(diffState(null, null), undefined);
});

test('diffState: changed primitives return the new value', () => {
    assert.equal(diffState(5, 6), 6);
    assert.equal(diffState('a', 'b'), 'b');
});

test('diffState: type mismatches return the new value', () => {
    assert.equal(diffState(5, '5'), '5');
    assert.deepEqual(diffState(null, { a: 1 }), { a: 1 });
});

test('diffState: objects with no changes return undefined', () => {
    const prev = { hp: 10, name: 'hero', gear: { weight: 5 } };
    const next = { hp: 10, name: 'hero', gear: { weight: 5 } };
    assert.equal(diffState(prev, next), undefined);
});

test('diffState: objects collect only the changed subtree', () => {
    const prev = { hp: 10, name: 'hero', gear: { weight: 5, gold: 3 } };
    const next = { hp: 12, name: 'hero', gear: { weight: 5, gold: 4 } };
    const result = diffState(prev, next);
    assert.deepEqual(result, { hp: 12, gear: { gold: 4 } });
});

test('diffState: keys removed in next are ignored', () => {
    const prev = { hp: 10, mana: 5 };
    const next = { hp: 10 };
    assert.equal(diffState(prev, next), undefined);
});

test('diffState: arrays with equal content return undefined', () => {
    assert.equal(diffState([1, 2, 3], [1, 2, 3]), undefined);
});

test('diffState: arrays replace wholesale on length change', () => {
    const result = diffState([1, 2], [1, 2, 3]);
    assert.deepEqual(result, [1, 2, 3]);
});

test('diffState: arrays replace wholesale when any element changes', () => {
    const prev = [{ id: 'a', hp: 1 }, { id: 'b', hp: 2 }];
    const next = [{ id: 'a', hp: 1 }, { id: 'b', hp: 9 }];
    const result = diffState(prev, next);
    assert.equal(result, next); // whole new array, not a partial patch
});

test('diffState: nested arrays inside objects use replace-on-change', () => {
    const prev = { inventory: [1, 2] };
    const next = { inventory: [1, 3] };
    assert.deepEqual(diffState(prev, next), { inventory: [1, 3] });
});

// ---------------------------------------------------------------------------
// applyChange
// ---------------------------------------------------------------------------

test('applyChange: merges changes into the named character', () => {
    const state = { characters: { hero: { hp: 10, name: 'Hero' } } };
    const result = parser.applyChange(state, {
        character: 'hero',
        changes: { hp: 5 }
    });
    assert.equal(result.characters.hero.hp, 5);
    assert.equal(result.characters.hero.name, 'Hero');
});

test('applyChange: unknown character returns the original state unchanged', () => {
    const state = { characters: { hero: { hp: 10 } } };
    const result = parser.applyChange(state, {
        character: 'ghost',
        changes: { hp: 0 }
    });
    assert.strictEqual(result, state);
});

test('applyChange: empty changes produce an equal character object', () => {
    const state = { characters: { hero: { hp: 10 } } };
    const result = parser.applyChange(state, { character: 'hero', changes: {} });
    assert.deepEqual(result.characters.hero, { hp: 10 });
});
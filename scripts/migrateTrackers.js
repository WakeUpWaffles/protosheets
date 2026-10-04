// Migrates campaign shared.trackers to the id-based format. Dry run unless --apply is passed.
// Usage: MWR_REDIS_URL=... node migrateTrackers.js [--apply]
import { createClient } from 'redis';

const apply = process.argv.includes('--apply');
const client = createClient({ url: process.env.MWR_REDIS_URL });
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

// Old hardcoded layout; ids match the coreInfo keys already stored on sheets.
const LEGACY_LAYOUT = [
    [['hp', 'HP']],
    [['ac', 'AC']],
    [['ap', 'AP']],
    [['maxHP', 'Max HP'], ['tempHP', 'Temp HP']],
    [['maxAP', 'Max AP'], ['initiative', 'Initiative']],
    [['speed', 'Speed'], ['passivePerception', 'PasPer']],
    [['level', 'Level']]
];
const LEGACY_NAME_TO_ID = Object.fromEntries(LEGACY_LAYOUT.flat().map(([id, name]) => [name, id]));

// Keep source names in sync with mwr-front-end/src/utilities/trackerSources.js.
const COMPUTED_DEFAULTS = {
    ac: { type: 'computed', source: 'armorsAc' },
    maxAP: { type: 'computed', source: 'armorsAp' }
};

const toColumns = layout => layout.map(col => ({ data: col.map(([id, name]) => ({ id, name, ...COMPUTED_DEFAULTS[id] })) }));
const randomId = () => 'tracker_' + Math.random().toString(36).slice(2, 10);

const formatColumns = cols => cols.map(col => '[' + col.data.map(c => `${c.name} (${c.id})`).join(' / ') + ']').join(' ');

/**
 * Convert any historical trackers value to the id-based column format.
 * @param {*} trackers Existing shared.trackers value.
 * @returns {{columns: Array, reason: string}|null} New columns and why, or null if already migrated.
 */
function migrate(trackers) {
    if (!trackers || (Array.isArray(trackers) && trackers.length === 0)) {
        return { columns: toColumns(LEGACY_LAYOUT), reason: 'no trackers configured, seeding default layout' };
    }
    if (Array.isArray(trackers)) {
        const needsIds = !trackers.every(col => col.data.every(cell => cell.id));
        const needsComputed = trackers.some(col => col.data.some(c => COMPUTED_DEFAULTS[c.id] && !c.type));
        if (!needsIds && !needsComputed) return null;
        const used = new Set(trackers.flatMap(col => col.data.map(c => c.id)).filter(Boolean));
        const columns = trackers.map(col => ({
            data: col.data.map(cell => {
                let id = cell.id;
                if (!id) {
                    id = LEGACY_NAME_TO_ID[cell.name];
                    if (!id || used.has(id)) id = randomId();
                    used.add(id);
                }
                const computed = cell.type ? { type: cell.type, source: cell.source } : COMPUTED_DEFAULTS[id];
                return { id, name: cell.name, ...computed };
            })
        }));
        return {
            columns,
            reason: needsIds ? 'array without ids, assigning ids to existing trackers' : 'adding computed source to ac/maxAP'
        };
    }
    // Oldest format: object keyed by tracker name.
    return {
        columns: Object.keys(trackers).map(key => ({ data: [{ id: key, name: key }] })),
        reason: 'legacy object format, converting keys to trackers'
    };
}

const res = await client.json.get('campaigns', { path: '$' });
const campaigns = res?.[0] ?? [];

console.log(`Mode: ${apply ? 'APPLY (writing changes)' : 'DRY RUN (no changes written, pass --apply to write)'}`);
console.log(`Found ${campaigns.length} campaign(s)\n`);

let migratedCount = 0;
let skippedCount = 0;
let noSharedCount = 0;

for (let i = 0; i < campaigns.length; i++) {
    const campaign = campaigns[i];
    const label = `"${campaign?.name ?? 'unknown'}" (index ${i})`;
    if (!campaign?.shared) {
        console.log(`SKIP    ${label}: no shared data`);
        noSharedCount++;
        continue;
    }
    const result = migrate(campaign.shared.trackers);
    if (!result) {
        console.log(`SKIP    ${label}: already in new format`);
        skippedCount++;
        continue;
    }
    console.log(`${apply ? 'MIGRATE' : 'WOULD  '} ${label}: ${result.reason}`);
    console.log(`         -> ${formatColumns(result.columns)}`);
    if (apply) {
        await client.json.set('campaigns', `$[${i}].shared.trackers`, result.columns);
    }
    migratedCount++;
}

console.log(`\nSummary: ${migratedCount} ${apply ? 'migrated' : 'would be migrated'}, ${skippedCount} already migrated, ${noSharedCount} without shared data`);

await client.quit();

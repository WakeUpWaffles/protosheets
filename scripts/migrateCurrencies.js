// Converts legacy campaign shared.currencies and sheet Currencies to shared.currencyTrackers and sheet currencyInfo.
// Legacy keys are left in place. Dry run unless --apply is passed.
// Usage: MWR_REDIS_URL=... node migrateCurrencies.js [--apply]
import { createClient } from 'redis';

const apply = process.argv.includes('--apply');
const client = createClient({ url: process.env.MWR_REDIS_URL });
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

// Keep in sync with legacyCurrencyId in mwr-front-end/src/utilities/trackerChildren.js.
const legacyCurrencyId = name => 'cur_' + String(name).replace(/[^a-zA-Z0-9]/g, '_');

function toColumns(currencies) {
    const used = new Set();
    return Object.keys(currencies).map(name => {
        let id = legacyCurrencyId(name);
        while (used.has(id)) id += '_';
        used.add(id);
        return { data: [{ id, name }] };
    });
}

/**
 * @param {object} shared Campaign shared data (or template data).
 * @returns {Array|null} New currencyTrackers columns, or null if nothing to migrate.
 */
function migrateShared(shared) {
    if (!shared || Array.isArray(shared.currencyTrackers)) return null;
    return toColumns(shared.currencies || {});
}

/**
 * @param {object} sheet Sheet object.
 * @returns {object|null} New currencyInfo, or null if nothing to migrate.
 */
function migrateSheet(sheet) {
    if (!sheet || (sheet.currencyInfo && Object.keys(sheet.currencyInfo).length > 0)) return null;
    const entries = Object.entries(sheet.Currencies || {});
    if (entries.length === 0) return null;
    return Object.fromEntries(entries.map(([name, value]) => [legacyCurrencyId(name), Number(value) || 0]));
}

console.log(`Mode: ${apply ? 'APPLY (writing changes)' : 'DRY RUN (no changes written, pass --apply to write)'}\n`);

const counts = { campaigns: 0, templates: 0, sheets: 0, skipped: 0 };

const campaigns = (await client.json.get('campaigns', { path: '$' }))?.[0] ?? [];
for (let i = 0; i < campaigns.length; i++) {
    const label = `campaign "${campaigns[i]?.name ?? 'unknown'}" (index ${i})`;
    const columns = migrateShared(campaigns[i]?.shared);
    if (!columns) { console.log(`SKIP    ${label}`); counts.skipped++; continue; }
    console.log(`${apply ? 'MIGRATE' : 'WOULD  '} ${label}: ${columns.length} currencies`);
    if (apply) await client.json.set('campaigns', `$[${i}].shared.currencyTrackers`, columns);
    counts.campaigns++;
}

const templates = (await client.json.get('campaignTemplates', { path: '$' }))?.[0] ?? [];
for (let i = 0; i < templates.length; i++) {
    const label = `template "${templates[i]?.id ?? 'unknown'}" (index ${i})`;
    const columns = migrateShared(templates[i]?.data);
    if (!columns) { console.log(`SKIP    ${label}`); counts.skipped++; continue; }
    console.log(`${apply ? 'MIGRATE' : 'WOULD  '} ${label}: ${columns.length} currencies`);
    if (apply) await client.json.set('campaignTemplates', `$[${i}].data.currencyTrackers`, columns);
    counts.templates++;
}

const sheets = (await client.json.get('sheets', { path: '$' }))?.[0] ?? [];
for (let i = 0; i < sheets.length; i++) {
    const label = `sheet "${sheets[i]?.id ?? 'unknown'}" (index ${i})`;
    const info = migrateSheet(sheets[i]);
    if (!info) { console.log(`SKIP    ${label}`); counts.skipped++; continue; }
    console.log(`${apply ? 'MIGRATE' : 'WOULD  '} ${label}: ${Object.keys(info).length} values`);
    if (apply) await client.json.set('sheets', `$[${i}].currencyInfo`, info);
    counts.sheets++;
}

console.log(`\nSummary: ${counts.campaigns} campaigns, ${counts.templates} templates, ${counts.sheets} sheets ${apply ? 'migrated' : 'would be migrated'}, ${counts.skipped} skipped`);

await client.quit();

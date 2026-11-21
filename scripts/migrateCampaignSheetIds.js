// Converts campaign.sheets entries from sheet names to sheet IDs.
// Ambiguous or unmatched names are logged and left unchanged. Dry run unless --apply is passed.
// Usage: MWR_REDIS_URL=... node migrateCampaignSheetIds.js [--apply]
import { createClient } from 'redis';

const apply = process.argv.includes('--apply');
const client = createClient({ url: process.env.MWR_REDIS_URL });
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

const isSheetId = value => /^sheet[a-f0-9]{1,20}$/.test(value);

const sheets = (await client.json.get('sheets', { path: '$' }))?.[0] ?? [];
const campaigns = (await client.json.get('campaigns', { path: '$' }))?.[0] ?? [];

/**
 * @param {string} name Sheet name stored in the campaign.
 * @param {object} campaign Campaign being migrated.
 * @returns {{id: string|null, reason: string}} Matched sheet ID, or null with the reason.
 */
function resolveSheetId(name, campaign) {
    const byName = sheets.filter(s => s.sheetName === name);
    if (byName.length === 0) return { id: null, reason: 'no sheet with that name' };
    if (byName.length === 1) return { id: byName[0].id, reason: '' };

    // Prefer sheets owned by someone with access to the campaign.
    const campaignUsers = new Set((campaign.accessableBy ?? []).map(a => a.user));
    const shared = byName.filter(s => (s.accessableBy ?? []).some(a => campaignUsers.has(a.user)));
    if (shared.length === 1) return { id: shared[0].id, reason: '' };

    return { id: null, reason: `${byName.length} sheets share that name` };
}

console.log(`Mode: ${apply ? 'APPLY (writing changes)' : 'DRY RUN (no changes written, pass --apply to write)'}\n`);

const counts = { campaigns: 0, entries: 0, unresolved: 0, skipped: 0 };

for (let i = 0; i < campaigns.length; i++) {
    const campaign = campaigns[i];
    const label = `campaign "${campaign?.name ?? 'unknown'}" (index ${i})`;
    const current = Array.isArray(campaign?.sheets) ? campaign.sheets : [];
    if (current.length === 0 || current.every(isSheetId)) {
        console.log(`SKIP    ${label}`);
        counts.skipped++;
        continue;
    }

    const migrated = [];
    for (const entry of current) {
        if (isSheetId(entry)) { migrated.push(entry); continue; }
        const { id, reason } = resolveSheetId(entry, campaign);
        if (id) {
            console.log(`  ${entry} -> ${id}`);
            migrated.push(id);
            counts.entries++;
        } else {
            console.log(`  UNRESOLVED "${entry}": ${reason}`);
            migrated.push(entry);
            counts.unresolved++;
        }
    }

    console.log(`${apply ? 'MIGRATE' : 'WOULD  '} ${label}`);
    if (apply) await client.json.set('campaigns', `$[${i}].sheets`, migrated);
    counts.campaigns++;
}

console.log(`\nSummary: ${counts.campaigns} campaigns, ${counts.entries} entries ${apply ? 'migrated' : 'would be migrated'}, ${counts.unresolved} unresolved, ${counts.skipped} skipped`);

await client.quit();

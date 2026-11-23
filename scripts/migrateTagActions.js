// Sets action "toggle" on the Versatile and Aqen's Protection tags, adding Aqen's Protection if missing.
// Dry run unless --apply is passed.
// Usage: MWR_REDIS_URL=... node migrateTagActions.js [--apply]
import { createClient } from 'redis';

const apply = process.argv.includes('--apply');
const client = createClient({ url: process.env.MWR_REDIS_URL });
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

const TOGGLE_TAGS = {
    'Versatile': null,
    "Aqen's Protection": { name: "Aqen's Protection", desc: '', action: 'toggle' }
};

console.log(`Mode: ${apply ? 'APPLY (writing changes)' : 'DRY RUN (no changes written, pass --apply to write)'}\n`);

const tags = (await client.json.get('tags', { path: '$' }))?.[0] ?? [];
let changed = 0;

for (const [name, fallback] of Object.entries(TOGGLE_TAGS)) {
    const idx = tags.findIndex(t => t.name === name);
    if (idx === -1) {
        if (!fallback) { console.log(`SKIP    "${name}" not found and no default to add`); continue; }
        console.log(`${apply ? 'ADD    ' : 'WOULD  '} "${name}"`);
        if (apply) await client.json.arrAppend('tags', '$', fallback);
        changed++;
    } else if (tags[idx].action !== 'toggle') {
        console.log(`${apply ? 'UPDATE ' : 'WOULD  '} "${name}" action "${tags[idx].action}" -> "toggle"`);
        if (apply) await client.json.set('tags', `$[${idx}].action`, 'toggle');
        changed++;
    } else {
        console.log(`SKIP    "${name}" already toggle`);
    }
}

console.log(`\nSummary: ${changed} ${apply ? 'changed' : 'would change'}`);

await client.quit();

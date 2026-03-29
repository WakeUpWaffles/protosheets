import { createClient } from 'redis';

const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

/**
 * Migration script to update tracker computeKey values from old nested paths
 * (e.g., "calculators.ap") to new flat property names (e.g., "armorsApVal")
 */

console.log('Starting tracker computeKey migration...');

// Get all campaigns
const campaigns = await client.json.get('campaigns');

if (!campaigns || campaigns.length === 0) {
    console.log('No campaigns found.');
    await client.disconnect();
    process.exit(0);
}

console.log(`Found ${campaigns.length} campaigns to process.`);

let updatedCount = 0;

for (let i = 0; i < campaigns.length; i++) {
    const campaign = campaigns[i];
    
    if (!campaign.shared || !campaign.shared.trackers) {
        continue;
    }
    
    let hasChanges = false;
    
    // Check each tracker column for computeKey that needs updating
    for (let colIdx = 0; colIdx < campaign.shared.trackers.length; colIdx++) {
        const column = campaign.shared.trackers[colIdx];
        
        if (!column.data || !Array.isArray(column.data)) {
            continue;
        }
        
        for (let fieldIdx = 0; fieldIdx < column.data.length; fieldIdx++) {
            const field = column.data[fieldIdx];
            
            if (field.computeKey === 'calculators.ap') {
                console.log(`Campaign ${i} (${campaign.name}): Updating "calculators.ap" → "armorsApVal"`);
                field.computeKey = 'armorsApVal';
                hasChanges = true;
            } else if (field.computeKey === 'calculators.ac') {
                console.log(`Campaign ${i} (${campaign.name}): Updating "calculators.ac" → "armorsAcVal"`);
                field.computeKey = 'armorsAcVal';
                hasChanges = true;
            }
        }
    }
    
    // Write back if changes were made
    if (hasChanges) {
        const sharedPath = `$[${i}].shared`;
        await client.json.set('campaigns', sharedPath, campaign.shared);
        updatedCount++;
    }
}

console.log(`Migration complete: Updated ${updatedCount} campaign(s).`);
await client.disconnect();
process.exit(0);

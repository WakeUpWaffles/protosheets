## Functions

<dl>
<dt><a href="#validateInputFormat">validateInputFormat(input, type)</a> ⇒ <code>string</code> | <code>null</code></dt>
<dd><p>Validate input format to prevent Redis JSON query injection
Uses whitelist approach - only allows expected character patterns</p>
</dd>
<dt><a href="#getCampaign">getCampaign(campaignId)</a> ⇒ <code>Promise.&lt;Array&gt;</code></dt>
<dd><p>Get a single campaign by ID.</p>
</dd>
<dt><a href="#getCampaignByName">getCampaignByName(campaignName)</a> ⇒ <code>Promise.&lt;Array&gt;</code></dt>
<dd><p>Get a single campaign by name.</p>
</dd>
<dt><a href="#getUserCampaigns">getUserCampaigns(userId)</a> ⇒ <code>Promise.&lt;Array&gt;</code></dt>
<dd><p>Get all campaigns a user has access to.</p>
</dd>
<dt><a href="#getTemplate">getTemplate(templateId)</a> ⇒ <code>Promise.&lt;Array&gt;</code></dt>
<dd><p>Get a campaign template by ID.</p>
</dd>
<dt><a href="#addCampaignUserAccess">addCampaignUserAccess(userId, campaignId)</a> ⇒ <code>Promise.&lt;void&gt;</code></dt>
<dd><p>Grant a user &#39;Read&#39; access to a campaign.</p>
</dd>
<dt><a href="#updateCampaignUserAccess">updateCampaignUserAccess(userId, campaignId, role)</a> ⇒ <code>Promise.&lt;boolean&gt;</code></dt>
<dd><p>Update a user&#39;s role on a campaign.</p>
</dd>
<dt><a href="#removeCampaignUserAccess">removeCampaignUserAccess(userId, campaignId)</a> ⇒ <code>Promise.&lt;void&gt;</code></dt>
<dd><p>Revoke a user&#39;s access to a campaign.</p>
</dd>
<dt><a href="#updateCampaignSheetAccess">updateCampaignSheetAccess(sheetId, campaignId)</a> ⇒ <code>Promise.&lt;void&gt;</code></dt>
<dd><p>Add a sheet to a campaign&#39;s sheet list.</p>
</dd>
<dt><a href="#removeCampaignSheetAccess">removeCampaignSheetAccess(sheetId, campaignId)</a> ⇒ <code>Promise.&lt;void&gt;</code></dt>
<dd><p>Remove a sheet from a campaign&#39;s sheet list.</p>
</dd>
<dt><a href="#addCampaign">addCampaign(userId, campaignName)</a> ⇒ <code>Promise.&lt;void&gt;</code></dt>
<dd><p>Create a new blank campaign owned by a user and append it to the store.</p>
</dd>
<dt><a href="#addCampaignFromTemplate">addCampaignFromTemplate(userId, campaignName, templateId)</a> ⇒ <code>Promise.&lt;void&gt;</code></dt>
<dd><p>Create a new campaign owned by a user, seeded with shared data from a template.</p>
</dd>
<dt><a href="#updateCampaignShared">updateCampaignShared(campaignId, sharedState)</a> ⇒ <code>Promise.&lt;boolean&gt;</code></dt>
<dd><p>Replace the shared state of a campaign, looked up by name.</p>
</dd>
</dl>

<a name="validateInputFormat"></a>

## validateInputFormat(input, type) ⇒ <code>string</code> \| <code>null</code>
Validate input format to prevent Redis JSON query injection
Uses whitelist approach - only allows expected character patterns

**Kind**: global function  
**Returns**: <code>string</code> \| <code>null</code> - - Validated input or null if invalid  

| Param | Type | Default | Description |
| --- | --- | --- | --- |
| input | <code>string</code> |  | The input to validate |
| type | <code>string</code> | <code>&quot;username&quot;</code> | Type of input: 'username', 'campaignId', 'campaignName', 'sheetId', 'templateId' |

<a name="getCampaign"></a>

## getCampaign(campaignId) ⇒ <code>Promise.&lt;Array&gt;</code>
Get a single campaign by ID.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Array&gt;</code> - Array containing the matching campaign, or empty if not found/invalid.  

| Param | Type | Description |
| --- | --- | --- |
| campaignId | <code>string</code> | The campaign's ID. |

<a name="getCampaignByName"></a>

## getCampaignByName(campaignName) ⇒ <code>Promise.&lt;Array&gt;</code>
Get a single campaign by name.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Array&gt;</code> - Array containing the matching campaign, or empty if not found/invalid.  

| Param | Type | Description |
| --- | --- | --- |
| campaignName | <code>string</code> | The campaign's name. |

<a name="getUserCampaigns"></a>

## getUserCampaigns(userId) ⇒ <code>Promise.&lt;Array&gt;</code>
Get all campaigns a user has access to.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Array&gt;</code> - List of campaigns the user can access.  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The user's ID. |

<a name="getTemplate"></a>

## getTemplate(templateId) ⇒ <code>Promise.&lt;Array&gt;</code>
Get a campaign template by ID.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Array&gt;</code> - Array containing the matching template, or empty if not found/invalid.  

| Param | Type | Description |
| --- | --- | --- |
| templateId | <code>string</code> | The template's ID. |

<a name="addCampaignUserAccess"></a>

## addCampaignUserAccess(userId, campaignId) ⇒ <code>Promise.&lt;void&gt;</code>
Grant a user 'Read' access to a campaign.

**Kind**: global function  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The user's ID to grant access to. |
| campaignId | <code>string</code> | The campaign's ID. |

<a name="updateCampaignUserAccess"></a>

## updateCampaignUserAccess(userId, campaignId, role) ⇒ <code>Promise.&lt;boolean&gt;</code>
Update a user's role on a campaign.

**Kind**: global function  
**Returns**: <code>Promise.&lt;boolean&gt;</code> - True if the update succeeded, false otherwise.  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The user's ID. |
| campaignId | <code>string</code> | The campaign's ID. |
| role | <code>string</code> | The new role to assign. |

<a name="removeCampaignUserAccess"></a>

## removeCampaignUserAccess(userId, campaignId) ⇒ <code>Promise.&lt;void&gt;</code>
Revoke a user's access to a campaign.

**Kind**: global function  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The user's ID to remove. |
| campaignId | <code>string</code> | The campaign's ID. |

<a name="updateCampaignSheetAccess"></a>

## updateCampaignSheetAccess(sheetId, campaignId) ⇒ <code>Promise.&lt;void&gt;</code>
Add a sheet to a campaign's sheet list.

**Kind**: global function  

| Param | Type | Description |
| --- | --- | --- |
| sheetId | <code>string</code> | The sheet's ID. |
| campaignId | <code>string</code> | The campaign's ID. |

<a name="removeCampaignSheetAccess"></a>

## removeCampaignSheetAccess(sheetId, campaignId) ⇒ <code>Promise.&lt;void&gt;</code>
Remove a sheet from a campaign's sheet list.

**Kind**: global function  

| Param | Type | Description |
| --- | --- | --- |
| sheetId | <code>string</code> | The sheet's ID. |
| campaignId | <code>string</code> | The campaign's ID. |

<a name="addCampaign"></a>

## addCampaign(userId, campaignName) ⇒ <code>Promise.&lt;void&gt;</code>
Create a new blank campaign owned by a user and append it to the store.

**Kind**: global function  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The owning user's ID. |
| campaignName | <code>string</code> | Display name for the new campaign. |

<a name="addCampaignFromTemplate"></a>

## addCampaignFromTemplate(userId, campaignName, templateId) ⇒ <code>Promise.&lt;void&gt;</code>
Create a new campaign owned by a user, seeded with shared data from a template.

**Kind**: global function  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The owning user's ID. |
| campaignName | <code>string</code> | Display name for the new campaign. |
| templateId | <code>string</code> | ID of the template to seed shared data from. |

<a name="updateCampaignShared"></a>

## updateCampaignShared(campaignId, sharedState) ⇒ <code>Promise.&lt;boolean&gt;</code>
Replace the shared state of a campaign, looked up by name.

**Kind**: global function  
**Returns**: <code>Promise.&lt;boolean&gt;</code> - True if the update succeeded, false otherwise.  

| Param | Type | Description |
| --- | --- | --- |
| campaignId | <code>string</code> | The campaign's name (note: matched against the `name` field, not `id`). |
| sharedState | <code>object</code> | The new shared state data. |


## Functions

<dl>
<dt><a href="#validateInputFormat">validateInputFormat(input, type)</a> ⇒ <code>string</code> | <code>null</code></dt>
<dd><p>Validate input format to prevent Redis JSON query injection
Uses whitelist approach - only allows expected character patterns</p>
</dd>
<dt><a href="#getSheet">getSheet(userId, sheetId)</a> ⇒ <code>Promise.&lt;Array&gt;</code></dt>
<dd><p>Get a single sheet by ID.</p>
</dd>
<dt><a href="#getUserSheets">getUserSheets(userId)</a> ⇒ <code>Promise.&lt;Array&gt;</code></dt>
<dd><p>Get all sheets a user has access to.</p>
</dd>
<dt><a href="#updateSheet">updateSheet(newSheet)</a> ⇒ <code>Promise.&lt;boolean&gt;</code></dt>
<dd><p>Overwrite an existing sheet with new data.</p>
</dd>
<dt><a href="#renameSheet">renameSheet(sheetId, newName)</a> ⇒ <code>Promise.&lt;(string|null)&gt;</code></dt>
<dd><p>Change a sheet&#39;s display name.</p>
</dd>
<dt><a href="#updateBackstory">updateBackstory(sheetId, backstoryDelta)</a> ⇒ <code>Promise.&lt;boolean&gt;</code></dt>
<dd><p>Replace the Backstory field of a sheet.</p>
</dd>
<dt><a href="#addSheet">addSheet(userId, sheetName)</a> ⇒ <code>boolean</code></dt>
<dd><p>Create a new blank character sheet owned by a user and append it to the store.</p>
</dd>
<dt><a href="#addUserAccess">addUserAccess(userId, sheetId, role)</a> ⇒ <code>Promise.&lt;void&gt;</code></dt>
<dd><p>Grant a user access to a sheet with the given role.</p>
</dd>
<dt><a href="#removeUserAccess">removeUserAccess(userId, sheetId)</a> ⇒ <code>Promise.&lt;*&gt;</code></dt>
<dd><p>Revoke a user&#39;s access to a sheet.</p>
</dd>
</dl>

<a name="validateInputFormat"></a>

## validateInputFormat(input, type) ⇒ <code>string</code> \| <code>null</code>
Validate input format to prevent Redis JSON query injectionUses whitelist approach - only allows expected character patterns

**Kind**: global function  
**Returns**: <code>string</code> \| <code>null</code> - - Validated input or null if invalid  

| Param | Type | Description |
| --- | --- | --- |
| input | <code>string</code> | The input to validate |
| type | <code>string</code> | Type of input: 'username', 'sheetId' |

<a name="getSheet"></a>

## getSheet(userId, sheetId) ⇒ <code>Promise.&lt;Array&gt;</code>
Get a single sheet by ID.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Array&gt;</code> - Array containing the matching sheet, or empty if not found/invalid.  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The requesting user's ID (unused, reserved for access checks). |
| sheetId | <code>string</code> | The sheet's ID. |

<a name="getUserSheets"></a>

## getUserSheets(userId) ⇒ <code>Promise.&lt;Array&gt;</code>
Get all sheets a user has access to.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Array&gt;</code> - List of sheets the user can access.  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The user's ID. |

<a name="updateSheet"></a>

## updateSheet(newSheet) ⇒ <code>Promise.&lt;boolean&gt;</code>
Overwrite an existing sheet with new data.

**Kind**: global function  
**Returns**: <code>Promise.&lt;boolean&gt;</code> - True if the update succeeded, false otherwise.  

| Param | Type | Description |
| --- | --- | --- |
| newSheet | <code>object</code> | The full sheet object, including its `id`. |

<a name="renameSheet"></a>

## renameSheet(sheetId, newName) ⇒ <code>Promise.&lt;(string\|null)&gt;</code>
Change a sheet's display name.

**Kind**: global function  
**Returns**: <code>Promise.&lt;(string\|null)&gt;</code> - The stored name, or null if the input was invalid or the update failed.  

| Param | Type | Description |
| --- | --- | --- |
| sheetId | <code>string</code> | The sheet's ID. |
| newName | <code>string</code> | The new display name (1-100 characters after trimming). |

<a name="updateBackstory"></a>

## updateBackstory(sheetId, backstoryDelta) ⇒ <code>Promise.&lt;boolean&gt;</code>
Replace the Backstory field of a sheet.

**Kind**: global function  
**Returns**: <code>Promise.&lt;boolean&gt;</code> - True if the update succeeded, false otherwise.  

| Param | Type | Description |
| --- | --- | --- |
| sheetId | <code>string</code> | The sheet's ID. |
| backstoryDelta | <code>object</code> | The new backstory data. |

<a name="addSheet"></a>

## addSheet(userId, sheetName) ⇒ <code>boolean</code>
Create a new blank character sheet owned by a user and append it to the store.

**Kind**: global function  
**Returns**: <code>boolean</code> - True once the sheet has been queued for creation.  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The owning user's ID. |
| sheetName | <code>string</code> | Display name for the new sheet. |

<a name="addUserAccess"></a>

## addUserAccess(userId, sheetId, role) ⇒ <code>Promise.&lt;void&gt;</code>
Grant a user access to a sheet with the given role.

**Kind**: global function  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The user's ID to grant access to. |
| sheetId | <code>string</code> | The sheet's ID. |
| role | <code>string</code> | The role to assign (e.g. 'Owner', 'Editor'). |

<a name="removeUserAccess"></a>

## removeUserAccess(userId, sheetId) ⇒ <code>Promise.&lt;\*&gt;</code>
Revoke a user's access to a sheet.

**Kind**: global function  
**Returns**: <code>Promise.&lt;\*&gt;</code> - Result of the Redis deletion, or undefined if input was invalid.  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The user's ID to remove. |
| sheetId | <code>string</code> | The sheet's ID. |


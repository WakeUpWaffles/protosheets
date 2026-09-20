<a name="validateRole"></a>

## validateRole(userId, sheetId, roleNeeded) ⇒ <code>Promise.&lt;boolean&gt;</code>
Check whether a user has one of the required roles on a given sheet.

**Kind**: global function  
**Returns**: <code>Promise.&lt;boolean&gt;</code> - True if the user's role on the sheet is in roleNeeded.  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The user's ID. |
| sheetId | <code>string</code> | The sheet's ID. |
| roleNeeded | <code>Array.&lt;string&gt;</code> | Roles that satisfy the check. |


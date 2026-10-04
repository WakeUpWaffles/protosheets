## Functions

<dl>
<dt><a href="#validateInputFormat">validateInputFormat(input, type)</a> ⇒ <code>string</code> | <code>null</code></dt>
<dd><p>Validate input format to prevent Redis JSON query injection
Uses whitelist approach - only allows expected character patterns</p>
</dd>
<dt><a href="#getWeapons">getWeapons()</a> ⇒ <code>Promise.&lt;Array&gt;</code></dt>
<dd><p>Get all weapons from the constant data store.</p>
</dd>
<dt><a href="#getWeaponUpgrades">getWeaponUpgrades()</a> ⇒ <code>Promise.&lt;Array&gt;</code></dt>
<dd><p>Get all weapon upgrades from the constant data store.</p>
</dd>
<dt><a href="#getMetals">getMetals()</a> ⇒ <code>Promise.&lt;Array&gt;</code></dt>
<dd><p>Get all metals from the constant data store.</p>
</dd>
<dt><a href="#getSpells">getSpells()</a> ⇒ <code>Promise.&lt;Array&gt;</code></dt>
<dd><p>Get all spells from the constant data store.</p>
</dd>
<dt><a href="#addSpell">addSpell(data)</a> ⇒ <code>Promise.&lt;number&gt;</code></dt>
<dd><p>Append a new spell to the spells data store.</p>
</dd>
<dt><a href="#getArmors">getArmors()</a> ⇒ <code>Promise.&lt;Array&gt;</code></dt>
<dd><p>Get all armors from the constant data store.</p>
</dd>
<dt><a href="#getItems">getItems()</a> ⇒ <code>Promise.&lt;Array&gt;</code></dt>
<dd><p>Get all generic items from the constant data store.</p>
</dd>
<dt><a href="#addItem">addItem(data)</a> ⇒ <code>Promise.&lt;number&gt;</code></dt>
<dd><p>Append a new item to the items data store.</p>
</dd>
<dt><a href="#editItem">editItem(oldName, data)</a> ⇒ <code>Promise.&lt;boolean&gt;</code></dt>
<dd><p>Replace an existing item (matched by name) with new data.</p>
</dd>
</dl>

<a name="validateInputFormat"></a>

## validateInputFormat(input, type) ⇒ <code>string</code> \| <code>null</code>
Validate input format to prevent Redis JSON query injectionUses whitelist approach - only allows expected character patterns

**Kind**: global function  
**Returns**: <code>string</code> \| <code>null</code> - - Validated input or null if invalid  

| Param | Type | Default | Description |
| --- | --- | --- | --- |
| input | <code>string</code> |  | The input to validate |
| type | <code>string</code> | <code>&quot;itemName&quot;</code> | Type of input: 'itemName' |

<a name="getWeapons"></a>

## getWeapons() ⇒ <code>Promise.&lt;Array&gt;</code>
Get all weapons from the constant data store.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Array&gt;</code> - List of weapon objects.  
<a name="getWeaponUpgrades"></a>

## getWeaponUpgrades() ⇒ <code>Promise.&lt;Array&gt;</code>
Get all weapon upgrades from the constant data store.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Array&gt;</code> - List of weapon upgrade objects.  
<a name="getMetals"></a>

## getMetals() ⇒ <code>Promise.&lt;Array&gt;</code>
Get all metals from the constant data store.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Array&gt;</code> - List of metal objects.  
<a name="getSpells"></a>

## getSpells() ⇒ <code>Promise.&lt;Array&gt;</code>
Get all spells from the constant data store.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Array&gt;</code> - List of spell objects.  
<a name="addSpell"></a>

## addSpell(data) ⇒ <code>Promise.&lt;number&gt;</code>
Append a new spell to the spells data store.

**Kind**: global function  
**Returns**: <code>Promise.&lt;number&gt;</code> - Resulting length of the spells array.  

| Param | Type | Description |
| --- | --- | --- |
| data | <code>object</code> | The spell object to add. |

<a name="getArmors"></a>

## getArmors() ⇒ <code>Promise.&lt;Array&gt;</code>
Get all armors from the constant data store.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Array&gt;</code> - List of armor objects.  
<a name="getItems"></a>

## getItems() ⇒ <code>Promise.&lt;Array&gt;</code>
Get all generic items from the constant data store.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Array&gt;</code> - List of item objects.  
<a name="addItem"></a>

## addItem(data) ⇒ <code>Promise.&lt;number&gt;</code>
Append a new item to the items data store.

**Kind**: global function  
**Returns**: <code>Promise.&lt;number&gt;</code> - Resulting length of the items array.  

| Param | Type | Description |
| --- | --- | --- |
| data | <code>object</code> | The item object to add. |

<a name="editItem"></a>

## editItem(oldName, data) ⇒ <code>Promise.&lt;boolean&gt;</code>
Replace an existing item (matched by name) with new data.

**Kind**: global function  
**Returns**: <code>Promise.&lt;boolean&gt;</code> - True if the update succeeded, false otherwise.  

| Param | Type | Description |
| --- | --- | --- |
| oldName | <code>string</code> | Name of the item to replace. |
| data | <code>object</code> | The new item data. |


## Functions

<dl>
<dt><a href="#hashPassword">hashPassword(password)</a> ⇒ <code>Promise.&lt;string&gt;</code></dt>
<dd><p>Hash a plaintext password with bcrypt for storage.</p>
</dd>
<dt><a href="#validatePasswordStrength">validatePasswordStrength(password)</a> ⇒ <code>Object</code></dt>
<dd><p>Validate password strength requirements
Requirements: 8+ chars, uppercase, lowercase, number, special char
Must meet at least 4 requirements to be valid</p>
</dd>
<dt><a href="#validateInputFormat">validateInputFormat(input, type)</a> ⇒ <code>string</code> | <code>null</code></dt>
<dd><p>Validate input format to prevent Redis JSON query injection
Uses whitelist approach - only allows expected character patterns</p>
</dd>
<dt><a href="#validateSession">validateSession(username, sessionId, [clientIp], [userAgent])</a> ⇒ <code>Promise.&lt;(object|null)&gt;</code></dt>
<dd><p>Validate a session ID against Redis-stored session data, including IP/user-agent binding.</p>
</dd>
<dt><a href="#invalidateSessionById">invalidateSessionById(sessionId)</a> ⇒ <code>Promise.&lt;void&gt;</code></dt>
<dd><p>Invalidate a session by deleting its Redis key.</p>
</dd>
<dt><a href="#getUser">getUser(userId)</a> ⇒ <code>object</code></dt>
<dd><p>Look up a user by ID with private fields stripped.</p>
</dd>
<dt><a href="#validateUser">validateUser(userId, userPass, [clientIp], [userAgent])</a> ⇒ <code>Promise.&lt;(object|null)&gt;</code></dt>
<dd><p>Validate a user&#39;s credentials, migrating plaintext passwords to bcrypt on success, and issue a session.</p>
</dd>
<dt><a href="#addUser">addUser(userId)</a></dt>
<dd><p>Register a new user.</p>
</dd>
<dt><a href="#changeUserPassword">changeUserPassword(userId, newPassword)</a> ⇒ <code>Promise.&lt;Object&gt;</code></dt>
<dd><p>Change a user&#39;s password after validating the new password&#39;s strength.</p>
</dd>
</dl>

<a name="hashPassword"></a>

## hashPassword(password) ⇒ <code>Promise.&lt;string&gt;</code>
Hash a plaintext password with bcrypt for storage.

**Kind**: global function  
**Returns**: <code>Promise.&lt;string&gt;</code> - The bcrypt hash.  

| Param | Type | Description |
| --- | --- | --- |
| password | <code>string</code> | The plaintext password. |

<a name="validatePasswordStrength"></a>

## validatePasswordStrength(password) ⇒ <code>Object</code>
Validate password strength requirementsRequirements: 8+ chars, uppercase, lowercase, number, special charMust meet at least 4 requirements to be valid

**Kind**: global function  
**Returns**: <code>Object</code> - - { isValid: boolean, score: number, requirements: {} }  

| Param | Type | Description |
| --- | --- | --- |
| password | <code>string</code> | The password to validate |

<a name="validateInputFormat"></a>

## validateInputFormat(input, type) ⇒ <code>string</code> \| <code>null</code>
Validate input format to prevent Redis JSON query injectionUses whitelist approach - only allows expected character patterns

**Kind**: global function  
**Returns**: <code>string</code> \| <code>null</code> - - Sanitized input or null if invalid  

| Param | Type | Default | Description |
| --- | --- | --- | --- |
| input | <code>string</code> |  | The input to validate |
| type | <code>string</code> | <code>&quot;username&quot;</code> | Type of input: 'username' or 'sessionId' |

<a name="validateSession"></a>

## validateSession(username, sessionId, [clientIp], [userAgent]) ⇒ <code>Promise.&lt;(object\|null)&gt;</code>
Validate a session ID against Redis-stored session data, including IP/user-agent binding.

**Kind**: global function  
**Returns**: <code>Promise.&lt;(object\|null)&gt;</code> - The user object (password stripped) if valid, otherwise null.  

| Param | Type | Description |
| --- | --- | --- |
| username | <code>string</code> | The username associated with the session. |
| sessionId | <code>string</code> | The session UUID. |
| [clientIp] | <code>string</code> | Client IP to verify against the stored session, if provided. |
| [userAgent] | <code>string</code> | Client user-agent to verify against the stored session, if provided. |

<a name="invalidateSessionById"></a>

## invalidateSessionById(sessionId) ⇒ <code>Promise.&lt;void&gt;</code>
Invalidate a session by deleting its Redis key.

**Kind**: global function  

| Param | Type | Description |
| --- | --- | --- |
| sessionId | <code>string</code> | The session UUID to invalidate. |

<a name="getUser"></a>

## getUser(userId) ⇒ <code>object</code>
Look up a user by ID with private fields stripped.

**Kind**: global function  
**Returns**: <code>object</code> - The user object without its `private` field.  
**Todo**

- [ ] Implementation is incomplete; `user` and `users` are undefined.


| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The user's ID. |

<a name="validateUser"></a>

## validateUser(userId, userPass, [clientIp], [userAgent]) ⇒ <code>Promise.&lt;(object\|null)&gt;</code>
Validate a user's credentials, migrating plaintext passwords to bcrypt on success, and issue a session.

**Kind**: global function  
**Returns**: <code>Promise.&lt;(object\|null)&gt;</code> - The user object (with new `sessionId`, password stripped) if valid, otherwise null.  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The username to authenticate. |
| userPass | <code>string</code> | The plaintext password to check. |
| [clientIp] | <code>string</code> | Client IP to bind the new session to. |
| [userAgent] | <code>string</code> | Client user-agent to bind the new session to. |

<a name="addUser"></a>

## addUser(userId)
Register a new user.

**Kind**: global function  
**Todo**

- [ ] Implementation is incomplete; `users` is undefined.


| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The new user's ID. |

<a name="changeUserPassword"></a>

## changeUserPassword(userId, newPassword) ⇒ <code>Promise.&lt;Object&gt;</code>
Change a user's password after validating the new password's strength.

**Kind**: global function  
**Returns**: <code>Promise.&lt;Object&gt;</code> - Result of the change attempt: `{success, error, requirements}`.  

| Param | Type | Description |
| --- | --- | --- |
| userId | <code>string</code> | The user's ID. |
| newPassword | <code>string</code> | The new plaintext password. |


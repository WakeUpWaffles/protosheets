## Functions

<dl>
<dt><a href="#generateCsrfToken">generateCsrfToken(username, socketId)</a> ⇒ <code>string</code></dt>
<dd><p>Generate or retrieve a CSRF token for a user
If user already has a valid token, returns the existing one
Otherwise generates a new token</p>
</dd>
<dt><a href="#validateCsrfToken">validateCsrfToken(token, username)</a> ⇒ <code>boolean</code></dt>
<dd><p>Validate a CSRF token</p>
</dd>
<dt><a href="#clearUserCsrfTokens">clearUserCsrfTokens(username)</a></dt>
<dd><p>Clear CSRF token for a user (on logout)</p>
</dd>
<dt><a href="#checkAccountLockout">checkAccountLockout(username)</a> ⇒ <code>Object</code> | <code>null</code></dt>
<dd><p>Check if an account is currently locked</p>
</dd>
<dt><a href="#recordAccountLockoutAttempt">recordAccountLockoutAttempt(username)</a> ⇒ <code>Object</code></dt>
<dd><p>Record a failed login attempt for an account
Triggers lockout if max attempts exceeded</p>
</dd>
<dt><a href="#getAccountLockoutStatus">getAccountLockoutStatus(username)</a> ⇒ <code>Object</code></dt>
<dd><p>Get lockout status for an account</p>
</dd>
<dt><a href="#clearAccountLockout">clearAccountLockout(username)</a></dt>
<dd><p>Clear lockout for an account (on successful login or admin action)</p>
</dd>
</dl>

<a name="generateCsrfToken"></a>

## generateCsrfToken(username, socketId) ⇒ <code>string</code>
Generate or retrieve a CSRF token for a userIf user already has a valid token, returns the existing oneOtherwise generates a new token

**Kind**: global function  
**Returns**: <code>string</code> - - The CSRF token (new or existing)  

| Param | Type | Description |
| --- | --- | --- |
| username | <code>string</code> | The username |
| socketId | <code>string</code> | The socket ID for validation |

<a name="validateCsrfToken"></a>

## validateCsrfToken(token, username) ⇒ <code>boolean</code>
Validate a CSRF token

**Kind**: global function  
**Returns**: <code>boolean</code> - - True if valid, false otherwise  

| Param | Type | Description |
| --- | --- | --- |
| token | <code>string</code> | The CSRF token to validate |
| username | <code>string</code> | The username (must match token) |

<a name="clearUserCsrfTokens"></a>

## clearUserCsrfTokens(username)
Clear CSRF token for a user (on logout)

**Kind**: global function  

| Param | Type | Description |
| --- | --- | --- |
| username | <code>string</code> | The username |

<a name="checkAccountLockout"></a>

## checkAccountLockout(username) ⇒ <code>Object</code> \| <code>null</code>
Check if an account is currently locked

**Kind**: global function  
**Returns**: <code>Object</code> \| <code>null</code> - - Lockout info if locked, null if not locked  

| Param | Type | Description |
| --- | --- | --- |
| username | <code>string</code> | The username to check |

<a name="recordAccountLockoutAttempt"></a>

## recordAccountLockoutAttempt(username) ⇒ <code>Object</code>
Record a failed login attempt for an accountTriggers lockout if max attempts exceeded

**Kind**: global function  
**Returns**: <code>Object</code> - - { isLocked: boolean, failedAttempts: number, lockoutUntil?: number }  

| Param | Type | Description |
| --- | --- | --- |
| username | <code>string</code> | The username |

<a name="getAccountLockoutStatus"></a>

## getAccountLockoutStatus(username) ⇒ <code>Object</code>
Get lockout status for an account

**Kind**: global function  
**Returns**: <code>Object</code> - - { isLocked: boolean, failedAttempts: number, minutesRemaining: number|null }  

| Param | Type | Description |
| --- | --- | --- |
| username | <code>string</code> | The username |

<a name="clearAccountLockout"></a>

## clearAccountLockout(username)
Clear lockout for an account (on successful login or admin action)

**Kind**: global function  

| Param | Type | Description |
| --- | --- | --- |
| username | <code>string</code> | The username |


import cors from 'cors'
import crypto from 'crypto'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { createGiteaIssue, attachFileToIssue } from './gitea.js'
import { getSheet, getUserSheets, updateSheet, updateBackstory, renameSheet, addSheet, addUserAccess, removeUserAccess } from './sheet.js'
import { changeUserPassword, getUser, validateSession, validateUser} from './users.js'
import { getMetals, getWeapons, getWeaponUpgrades, getSpells, getArmors, addSpell, getItems, getTags, editItem, addItem, addWeapon } from './constant.js'
import { getUserCampaigns, addCampaignUserAccess, updateCampaignSheetAccess, removeCampaignUserAccess, removeCampaignSheetAccess, addCampaign, updateCampaignUserAccess, getCampaign, updateCampaignShared, getCampaignByName, addCampaignFromTemplate} from './data-objects/campaign.js'
import { validateRole } from './functions.js'


// Tally sends a HMAC-SHA256 signature of the raw body in the tally-signature header,
// signed with the secret configured in the Tally webhook settings.
const TALLY_WEBHOOK_SECRET = process.env.TALLY_WEBHOOK_SECRET

function verifyTallySignature(rawBody, signatureHeader) {
  if (!TALLY_WEBHOOK_SECRET || !signatureHeader) return false
  const expected = crypto.createHmac('sha256', TALLY_WEBHOOK_SECRET).update(rawBody).digest('base64')
  const expectedBuf = Buffer.from(expected)
  const givenBuf = Buffer.from(signatureHeader)
  return expectedBuf.length === givenBuf.length && crypto.timingSafeEqual(expectedBuf, givenBuf)
}

function findField(fields, labelPattern) {
  return fields.find(f => labelPattern.test(f.label))
}

// Resolves a field's value to display text, mapping choice/dropdown option ids to their labels.
function fieldText(field) {
  if (!field) return ''
  const ids = Array.isArray(field.value) ? field.value : [field.value]
  if (field.options) {
    return ids
      .map(id => field.options.find(o => o.id === id)?.text ?? id)
      .filter(Boolean)
      .join(', ')
  }
  return ids.filter(v => v != null).join(', ')
}

// Extracts title, body, tags, and file attachments from a Tally "form response" webhook payload.
function formatTallySubmission(payload) {
  const fields = payload?.data?.fields || []

  const reporter = fieldText(findField(fields, /reporter/i))
  const issueType = fieldText(findField(fields, /issue type/i)).toLowerCase()
  const headline = fieldText(findField(fields, /brief headline/i))
  const otherExplain = fieldText(findField(fields, /if other, explain/i))
  const idea = fieldText(findField(fields, /describe.*idea in detail/i))
  const bugContext = fieldText(findField(fields, /what were you doing/i))
  const bugExpectation = fieldText(findField(fields, /what did you expect/i))

  const sections = [`**Reporter**: ${reporter || 'Unknown'}`]

  if (issueType === 'other') {
    sections.push(`**Details**\n${otherExplain}`)
    sections.push(`**Please describe your idea in detail**\n${idea}`)
  } else if (issueType === 'bug') {
    sections.push(`**What were you doing when the bug happened?**\n${bugContext}`)
    sections.push(`**What did you expect to happen, and what actually happened?**\n${bugExpectation}`)
  } else if (issueType === 'feature') {
    sections.push(`**Please describe your idea in detail**\n${idea}`)
  }

  const attachments = fields
    .filter(f => f.type === 'FILE_UPLOAD' || f.type === 'SIGNATURE')
    .flatMap(f => Array.isArray(f.value) ? f.value : [])

  const tags = [...(['bug', 'feature', 'other'].includes(issueType) ? [issueType] : []), 'New Intake']

  return {
    title: headline || payload?.data?.formName || 'New submission',
    body: sections.join('\n\n'),
    tags,
    attachments
  }
}

const httpServer = createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/webhooks/tally-issue') {
    let rawBody = ''
    req.on('data', chunk => {
      rawBody += chunk
      if (rawBody.length > 1e6) req.destroy() // guard against oversized payloads
    })
    req.on('end', async () => {
      try {
        const signature = req.headers['tally-signature']
        if (!verifyTallySignature(rawBody, signature)) {
          res.writeHead(401, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'Invalid signature' }))
          return
        }

        const payload = JSON.parse(rawBody)
        const { title, body, tags, attachments } = formatTallySubmission(payload)
        const issue = await createGiteaIssue(title, body, tags)

        for (const file of attachments) {
          try {
            await attachFileToIssue(issue.number, file)
          } catch (attachErr) {
            console.error(`Failed to attach file "${file.name}" to issue #${issue.number}:`, attachErr.message)
          }
        }

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok: true, issue: issue.number }))
      } catch (err) {
        console.error('Failed to process Tally webhook:', err.message)
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: 'Internal error' }))
      }
    })
    return
  }

  res.writeHead(404)
  res.end()
})

// Frontend origins allowed per environment; unset MWR_ENV falls back to development.
const CORS_ORIGINS = {
  production: ["https://protosheets.com", "https://www.protosheets.com"],
  qa: ["https://qa.protosheets.com", "https://www.qa.protosheets.com"],
  development: ["http://localhost:5173", "https://localhost:5173"],
}

const io = new Server(httpServer, {
  cors: {
    origin: CORS_ORIGINS[process.env.MWR_ENV] ?? CORS_ORIGINS.development,
    credentials: true
  }
})

const PORT = process.env.PORT || 3000

// Map to store active sessions: username -> { sessionId, socketId, timestamp }
// This allows us to keep sessionId server-side without exposing it to client
const activeSessions = new Map();

// Helper function to parse cookies from socket handshake
function parseCookies(cookieString) {
  const cookies = {};
  if (cookieString) {
    cookieString.split(';').forEach(cookie => {
      const [name, value] = cookie.trim().split('=');
      cookies[name] = decodeURIComponent(value);
    });
  }
  return cookies;
}

// Helper to store session server-side
// Now includes IP and user-agent binding for session fixation protection
function storeSession(username, sessionId, socketId, clientIp, userAgent) {
  activeSessions.set(username, {
    sessionId,
    socketId,
    clientIp,
    userAgent,
    timestamp: Date.now()
  });
}

// Helper to validate session by IP and user-agent
function validateSessionBinding(username, clientIp, userAgent) {
  const session = activeSessions.get(username);
  if (!session) return false;
  
  // Session fixation protection: IP and user-agent must match
  if (session.clientIp !== clientIp) {
    console.warn(`⚠️ Session IP mismatch for ${username}: expected ${session.clientIp}, got ${clientIp}`);
    return false;
  }
  
  if (session.userAgent !== userAgent) {
    console.warn(`⚠️ Session user-agent mismatch for ${username}`);
    return false;
  }
  
  return true;
}

// Helper to retrieve session
function getSession(username) {
  return activeSessions.get(username);
}

// Helper to clear session
function clearSession(username) {
  activeSessions.delete(username);
}

// Redis handles automatic session expiration with TTL
// No manual cleanup needed - Redis automatically deletes expired sessions
// This is more efficient than polling and doesn't burden the app with cleanup logic

// Rate limiting for login attempts
const MAX_LOGIN_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;  // 15 minutes

// Map to track login attempts: IP -> [{ timestamp, success }]
const loginAttempts = new Map();

// Helper function to get client IP address
function getClientIp(socket) {
  return socket.request.connection.remoteAddress || 
         socket.request.headers['x-forwarded-for']?.split(',')[0].trim() ||
         'unknown';
}

// Check if IP is rate limited
function checkRateLimit(ip) {
  const now = Date.now();
  const attempts = loginAttempts.get(ip) || [];
  
  // Remove old attempts outside the window
  const recentAttempts = attempts.filter(attempt => attempt.timestamp > now - RATE_LIMIT_WINDOW_MS);
  
  // Count failed attempts
  const failedAttempts = recentAttempts.filter(attempt => !attempt.success).length;
  
  if (failedAttempts >= MAX_LOGIN_ATTEMPTS) {
    return false;  // Rate limited
  }
  
  return true;  // Not rate limited
}

// Record a login attempt
function recordLoginAttempt(ip, success = false) {
  const now = Date.now();
  const attempts = loginAttempts.get(ip) || [];
  
  // Remove old attempts outside the window
  const recentAttempts = attempts.filter(attempt => attempt.timestamp > now - RATE_LIMIT_WINDOW_MS);
  
  // Add new attempt
  recentAttempts.push({ timestamp: now, success });
  loginAttempts.set(ip, recentAttempts);
}

// Get remaining attempts before lockout
function getRemainingAttempts(ip) {
  const now = Date.now();
  const attempts = loginAttempts.get(ip) || [];
  
  const recentAttempts = attempts.filter(attempt => attempt.timestamp > now - RATE_LIMIT_WINDOW_MS);
  const failedAttempts = recentAttempts.filter(attempt => !attempt.success).length;
  
  return Math.max(0, MAX_LOGIN_ATTEMPTS - failedAttempts);
}

// ============================================================================
// CSRF PROTECTION (Topic #10)
// Prevents Cross-Site Request Forgery attacks on state-changing operations
// CSRF tokens issued on successful login, validated on protected operations
// ============================================================================

const CSRF_TOKEN_VALIDITY_MS = 24 * 60 * 60 * 1000;  // 24 hours

// Map to track CSRF tokens: username -> { token, socketId, issuedAt }
// Stores ONE token per user that is reusable until expiration
// Survives page refreshes and multiple operations
const csrfTokens = new Map();

/**
 * Generate or retrieve a CSRF token for a user
 * If user already has a valid token, returns the existing one
 * Otherwise generates a new token
 * @param {string} username - The username
 * @param {string} socketId - The socket ID for validation
 * @returns {string} - The CSRF token (new or existing)
 */
function generateCsrfToken(username, socketId) {
  const now = Date.now();
  const existingToken = csrfTokens.get(username);
  
  // Reuse existing token if still valid
  if (existingToken) {
    const isExpired = now - existingToken.issuedAt > CSRF_TOKEN_VALIDITY_MS;
    if (!isExpired) {
      console.log(`🔐 CSRF token reused for user: ${username} (expires in ${Math.round((CSRF_TOKEN_VALIDITY_MS - (now - existingToken.issuedAt)) / 60000)} minutes)`);
      return existingToken.token;
    }
  }
  
  // Generate new token
  const token = crypto.randomUUID();
  csrfTokens.set(username, {
    token,
    socketId,
    issuedAt: now
  });
  
  console.log(`🔐 CSRF token issued for user: ${username}`);
  return token;
}

/**
 * Validate a CSRF token
 * @param {string} token - The CSRF token to validate
 * @param {string} username - The username (must match token)
 * @returns {boolean} - True if valid, false otherwise
 */
function validateCsrfToken(token, username) {
  const tokenData = csrfTokens.get(username);
  
  if (!tokenData) {
    console.warn(`⚠️ CSRF validation failed: no token found for user ${username}`);
    return false;
  }
  
  if (tokenData.token !== token) {
    console.warn(`⚠️ CSRF validation failed: token mismatch for user ${username}`);
    return false;
  }
  
  const now = Date.now();
  const isExpired = now - tokenData.issuedAt > CSRF_TOKEN_VALIDITY_MS;
  
  if (isExpired) {
    csrfTokens.delete(username);
    console.warn(`⚠️ CSRF validation failed: token expired for user ${username}`);
    return false;
  }
  
  return true;
}

/**
 * Clear CSRF token for a user (on logout)
 * @param {string} username - The username
 */
function clearUserCsrfTokens(username) {
  if (csrfTokens.has(username)) {
    csrfTokens.delete(username);
    console.log(`✓ Cleared CSRF token for user: ${username}`);
  }
}

// ============================================================================
// ACCOUNT LOCKOUT MECHANISM (Topic #11)
// Locks accounts after N failed attempts for M minutes
// Separate from IP-based rate limiting (Topic #4)
// ============================================================================

const MAX_ACCOUNT_LOCKOUT_ATTEMPTS = 5;
const ACCOUNT_LOCKOUT_DURATION_MS = 30 * 60 * 1000;  // 30 minutes

// Map to track account lockouts: username -> { failedAttempts, lockedUntil, lastAttempt }
const accountLockouts = new Map();

/**
 * Check if an account is currently locked
 * @param {string} username - The username to check
 * @returns {Object|null} - Lockout info if locked, null if not locked
 */
function checkAccountLockout(username) {
  const lockout = accountLockouts.get(username);
  
  if (!lockout) {
    return null;  // Not locked
  }
  
  const now = Date.now();
  
  // Only check expiration if lockout has actually been activated (lockedUntil > 0)
  // If lockedUntil is 0, the account has failed attempts but hasn't hit the threshold yet
  if (lockout.lockedUntil > 0 && now >= lockout.lockedUntil) {
    accountLockouts.delete(username);
    console.log(`✓ Account lockout expired for user: ${username}`);
    return null;  // Not locked anymore
  }
  
  // Return lockout info only if it's actually active (lockedUntil > 0 and not expired)
  if (lockout.lockedUntil > 0 && now < lockout.lockedUntil) {
    return lockout;
  }
  
  // Account has failed attempts but no active lockout yet
  return null;
}

/**
 * Record a failed login attempt for an account
 * Triggers lockout if max attempts exceeded
 * @param {string} username - The username
 * @returns {Object} - { isLocked: boolean, failedAttempts: number, lockoutUntil?: number }
 */
function recordAccountLockoutAttempt(username) {
  let lockout = accountLockouts.get(username) || {
    failedAttempts: 0,
    lockedUntil: 0,
    lastAttempt: Date.now()
  };
  
  const now = Date.now();
  
  // If previous lockout expired (only if lockout was actually active, i.e., lockedUntil > 0), reset counter
  if (lockout.lockedUntil > 0 && now >= lockout.lockedUntil) {
    lockout = {
      failedAttempts: 0,
      lockedUntil: 0,
      lastAttempt: now
    };
    console.log(`✓ Previous lockout expired, resetting attempt counter for user: ${username}`);
  }
  
  // Increment failed attempts
  lockout.failedAttempts++;
  lockout.lastAttempt = now;
  
  // Lock account if threshold exceeded
  if (lockout.failedAttempts >= MAX_ACCOUNT_LOCKOUT_ATTEMPTS) {
    lockout.lockedUntil = now + ACCOUNT_LOCKOUT_DURATION_MS;
    console.warn(`🔒 Account lockout triggered for user: ${username} (${lockout.failedAttempts} failed attempts)`);
  }
  
  accountLockouts.set(username, lockout);
  console.log(`📊 Account lockout attempt recorded for ${username}: ${lockout.failedAttempts}/${MAX_ACCOUNT_LOCKOUT_ATTEMPTS} attempts (Locked: ${lockout.failedAttempts >= MAX_ACCOUNT_LOCKOUT_ATTEMPTS})`);
  console.log(`📍 Account lockouts Map size: ${accountLockouts.size}, entries: ${Array.from(accountLockouts.keys()).join(', ')}`);
  
  return {
    isLocked: lockout.failedAttempts >= MAX_ACCOUNT_LOCKOUT_ATTEMPTS,
    failedAttempts: lockout.failedAttempts,
    lockoutUntil: lockout.lockedUntil
  };
}

/**
 * Get lockout status for an account
 * @param {string} username - The username
 * @returns {Object} - { isLocked: boolean, failedAttempts: number, minutesRemaining: number|null }
 */
function getAccountLockoutStatus(username) {
  const lockout = checkAccountLockout(username);
  
  if (!lockout) {
    console.log(`✓ No lockout found for user: ${username} (Map has ${accountLockouts.size} total lockouts)`);
    return {
      isLocked: false,
      failedAttempts: 0,
      minutesRemaining: null
    };
  }
  
  const now = Date.now();
  const minutesRemaining = Math.ceil((lockout.lockedUntil - now) / 60000);
  
  console.warn(`🔒 Lockout ACTIVE for ${username}: ${lockout.failedAttempts}/${MAX_ACCOUNT_LOCKOUT_ATTEMPTS} attempts, ${minutesRemaining} minutes remaining`);
  
  return {
    isLocked: true,
    failedAttempts: lockout.failedAttempts,
    minutesRemaining
  };
}

/**
 * Clear lockout for an account (on successful login or admin action)
 * @param {string} username - The username
 */
function clearAccountLockout(username) {
  if (accountLockouts.has(username)) {
    accountLockouts.delete(username);
    console.log(`✓ Account lockout cleared for user: ${username}`);
  }
}

io.on('connection', (socket) => {
  socket.on("checkSessionId", (username) => {
    const clientIp = getClientIp(socket);
    const userAgent = socket.request.headers['user-agent'] || 'unknown';
    
    // Get sessionId from server-side session store (keyed by username, survives page refresh)
    const session = getSession(username);
    const sessionId = session ? session.sessionId : null;
    
    if (!sessionId) {
      socket.emit("loginSessionInvalid", username);
      return;
    }
    
    // Validate session binding (session fixation protection)
    if (!validateSessionBinding(username, clientIp, userAgent)) {
      socket.emit("loginSessionInvalid", username);
      return;
    }
    
    validateSession(username, sessionId, clientIp, userAgent).then(userInfo => {
      if(userInfo !== null){
        // Update socket session info with new socket ID (important for fresh connections)
        socket.username = username;
        socket.sessionId = sessionId;
        storeSession(username, sessionId, socket.id, clientIp, userAgent);  // Update socket mapping
        
        getUserSheets(username).then(userSheets => {
          // Generate fresh CSRF token for protected operations (Topic #10)
          const csrfToken = generateCsrfToken(username, socket.id);
          
          socket.emit("loginValid", userInfo, userSheets, csrfToken);
          getUserCampaigns(userInfo.username).then(campaigns => {
            socket.emit("returnCampaigns", campaigns)
          })
        });
      }else{
        socket.emit("loginSessionInvalid", username);
      }
    }).catch(err => {
      console.log('Error checking session', err.message);
    })
    
  });

  socket.on("login", (username, password) => {
    // Trim and validate username FIRST to ensure consistent lockout tracking
    const trimmedUsername = (username || '').trim();
    if (!trimmedUsername) {
      return;  // Invalid username
    }
    
    const clientIp = getClientIp(socket);
    const userAgent = socket.request.headers['user-agent'] || 'unknown';
    
    // Check account lockout FIRST (Topic #11)
    // This prevents checking password for locked accounts
    const lockoutStatus = getAccountLockoutStatus(trimmedUsername);
    if (lockoutStatus.isLocked) {
      socket.emit("accountLocked", {
        message: `Account temporarily locked due to too many failed login attempts.`,
        username: trimmedUsername,
        minutesRemaining: lockoutStatus.minutesRemaining,
        retryAfter: lockoutStatus.minutesRemaining
      });
      console.warn(`🔒 Login attempt on locked account: ${trimmedUsername} (${lockoutStatus.minutesRemaining} minutes remaining)`);
      return;
    }
    
    // Check rate limiting (by IP) (Topic #4)
    if (!checkRateLimit(clientIp)) {
      const remaining = getRemainingAttempts(clientIp);
      socket.emit("loginRateLimited", {
        message: `Too many login attempts. Please try again in 15 minutes.`,
        remaining: remaining,
        retryAfter: 15
      });
      console.warn(`⚠️ Rate limit exceeded for IP: ${clientIp}`);
      recordLoginAttempt(clientIp, false);
      return;
    }
    
    validateUser(trimmedUsername, password, clientIp, userAgent).then(async userInfo => {
      if(userInfo !== null){
        // Success - record successful attempt and clear any lockout
        recordLoginAttempt(clientIp, true);
        clearAccountLockout(trimmedUsername);  // Topic #11: Clear account lockout on successful login
        console.log(`✓ Login successful for user: ${trimmedUsername} (account lockout cleared)`);
        
        // Store session server-side (not exposed to client)
        const sessionId = userInfo.private.sessionId;
        socket.sessionId = sessionId;
        socket.username = trimmedUsername;
        storeSession(trimmedUsername, sessionId, socket.id, clientIp, userAgent);
        
        getUserSheets(trimmedUsername).then(userSheets => {
          // Generate CSRF token for protected operations (Topic #10)
          const csrfToken = generateCsrfToken(trimmedUsername, socket.id);
          
          // Send userInfo but remove sessionId from the response (it's server-side only)
          const userInfoWithoutPassword = { ...userInfo };
          delete userInfoWithoutPassword.private.sessionId;
          socket.emit("loginValid", userInfoWithoutPassword, userSheets, csrfToken);
          getUserCampaigns(userInfo.username).then(campaigns => {
            socket.emit("returnCampaigns", campaigns)
          })
        });
      }else{
        // Failed attempt - record it and check account lockout
        recordLoginAttempt(clientIp, false);
        const remaining = getRemainingAttempts(clientIp);
        
        // Topic #11: Record account lockout attempt
        const lockoutResult = recordAccountLockoutAttempt(trimmedUsername);
        const attemptsRemaining = MAX_ACCOUNT_LOCKOUT_ATTEMPTS - lockoutResult.failedAttempts;
        
        if (lockoutResult.isLocked) {
          // Account just got locked
          console.warn(`🔒 Account locked due to too many failed attempts: ${trimmedUsername}`);
          socket.emit("accountLocked", {
            message: `Account locked due to too many failed login attempts. Please try again in 30 minutes.`,
            username: trimmedUsername,
            minutesRemaining: 30,
            retryAfter: 30
          });
        } else {
          // Account still has attempts left
          socket.emit("loginInvalid", {
            message: "Invalid username or password",
            username: trimmedUsername,
            remaining: remaining,
            accountAttemptsRemaining: Math.max(0, attemptsRemaining)
          });
          
          if (attemptsRemaining === 0) {
            console.warn(`⚠️ WARNING: Next failed attempt will lock account ${trimmedUsername}`);
          } else if (attemptsRemaining <= 2) {
            console.warn(`⚠️ Warning: ${attemptsRemaining} account login attempts remaining for user: ${trimmedUsername}`);
          }
          
          if (remaining === 0) {
            console.warn(`⚠️ IP rate limit threshold reached for IP: ${clientIp}`);
          }
        }
      }
    }).catch(err => {
      console.log('Error checking login', err.message)
    })
    
  })

  socket.on("changePassword", async (username, oldPassword, newPassword, csrfToken) => {
    // Topic #10: Validate CSRF token for this protected operation
    if (!validateCsrfToken(csrfToken, username)) {
      console.warn(`⚠️ CSRF validation failed for changePassword: ${username}`);
      socket.emit('isChangePasswordSuccess', { 
        success: false, 
        error: 'Invalid CSRF token - security validation failed',
        requirements: {} 
      });
      socket.emit('csrfValidationFailed', {
        error: 'Security validation failed',
        message: 'Your session may have expired. Please refresh the page and try again.'
      });
      return;
    }
    
    // Validate old password first
    const userInfo = await validateUser(username, oldPassword);
    if(userInfo === null){
      socket.emit('isChangePasswordSuccess', { 
        success: false, 
        error: 'Invalid password',
        requirements: {} 
      });
      return;
    }
    
    // Validate and update password
    const result = await changeUserPassword(username, newPassword);
    
    if (result.success) {
      const clientIp = getClientIp(socket);
      const userAgent = socket.request.headers['user-agent'] || 'unknown';
      
      // Topic #11: Clear account lockout when user successfully authenticates
      clearAccountLockout(username);
      console.log(`✓ Account lockout cleared for user ${username} (successful password change)`);
      
      // Vulnerability 9 Fix: Invalidate old session and create new one
      // User has just authenticated (proved old password), so they get a new session
      clearSession(username);
      console.log(`🔐 Old session invalidated for user ${username} due to password change`);
      
      // Create a new session immediately so user stays logged in
      // Get fresh user info with new sessionId
      const freshUserInfo = await validateUser(username, newPassword, clientIp, userAgent);
      if (freshUserInfo !== null) {
        const newSessionId = freshUserInfo.private.sessionId;
        socket.sessionId = newSessionId;
        socket.username = username;
        storeSession(username, newSessionId, socket.id, clientIp, userAgent);
        console.log(`✅ New session created for user ${username} after password change`);
      }
    }
    
    socket.emit('isChangePasswordSuccess', result);
  })

  socket.on("connectToSheet", async (userId, oldSheetId, sheetId) => {
    if(oldSheetId !== ""){
      await socket.leave(oldSheetId);
      socket.emit("clearSheet");
    }
    // Get sessionId from server-side storage
    const sessionId = socket.sessionId;
    const clientIp = getClientIp(socket);
    const userAgent = socket.request.headers['user-agent'] || 'unknown';
    let user = await validateSession(userId, sessionId, clientIp, userAgent)
    if(user !== null){
      socket.join(sheetId);
      getSheet(userId, sheetId).then(sheetInfo => {
        //console.log(sheetInfo[0])
        socket.emit("returnSheet", sheetInfo[0]);
      }).catch(err => {
        console.log("connection Error", err.message)
      });
    }
  })

  socket.on("connectToCampaign", async (userId, oldCampaignId, campaignId) => {
    if(oldCampaignId !== ""){
      socket.leave(oldCampaignId);
      socket.emit("clearSheet");
    }
    // Get sessionId from server-side storage
    const sessionId = socket.sessionId;
    const clientIp = getClientIp(socket);
    const userAgent = socket.request.headers['user-agent'] || 'unknown';
    let user = await validateSession(userId, sessionId, clientIp, userAgent)
    if(user !== null){
      socket.join(campaignId);
      getCampaignByName(campaignId).then(campaignInfo => {
        socket.emit("returnCampaignShared", campaignInfo[0].shared);
      }).catch(err => {
        console.log("connection to Campaign Error", err.message)
      });
    }
  })

  socket.on("getSheet", async (userId, sheetId) => {
    // Get sessionId from server-side storage
    const sessionId = socket.sessionId;
    const clientIp = getClientIp(socket);
    const userAgent = socket.request.headers['user-agent'] || 'unknown';
    let user = await validateSession(userId, sessionId, clientIp, userAgent)
    if(user !== null){
      getSheet(userId, sheetId).then(sheetInfo => {
        socket.emit("returnSheet", sheetInfo[0]);
      }).catch(err => {
        console.log("getSheet Error", err.message)
      });
    }
  })

  socket.on("updateSheet", (state, userId, csrfToken) => {
    // Topic #10: Validate CSRF token for this protected operation
    // Use socket.username (authenticated user) instead of client-provided userId
    // Token is reusable for multiple operations (valid for 24 hours)
    if (!validateCsrfToken(csrfToken, socket.username)) {
      console.warn(`⚠️ CSRF validation failed for updateSheet: ${socket.username}`);
      socket.emit('csrfValidationFailed', {
        error: 'Security validation failed',
        message: 'Your session may have expired. Please refresh the page and try again.'
      });
      return;
    }
    
    validateRole(socket.username, state?.id, ['Owner', 'DM', 'Edit']).then(res => {
      if(res){
        updateSheet(state).then(res2 => {
          if(!res2) return;
          socket.to(state.id).emit("returnSheet", state);
        })
      } else {
        socket.emit('roleValidationFailed', {
          error: 'Permission denied',
          message: 'You do not have permission to edit this sheet. Your changes were not saved.'
        });
      }
    })
  })

  socket.on("updateBackstory", (backstoryDelta, sheetId, userId, csrfToken) => {
    if (!validateCsrfToken(csrfToken, socket.username)) {
      console.warn(`⚠️ CSRF validation failed for updateBackstory: ${socket.username}`);
      socket.emit('csrfValidationFailed', {
        error: 'Security validation failed',
        message: 'Your session may have expired. Please refresh the page and try again.'
      });
      return;
    }

    validateRole(socket.username, sheetId, ['Owner', 'DM', 'Edit']).then(res => {
      if(res){
        updateBackstory(sheetId, backstoryDelta).then(res2 => {
          if(!res2) return;
          socket.to(sheetId).emit("returnBackstory", backstoryDelta);
        })
      } else {
        socket.emit('roleValidationFailed', {
          error: 'Permission denied',
          message: 'You do not have permission to edit this sheet. Your changes were not saved.'
        });
      }
    })
  })

  socket.on("renameSheet", (sheetId, newName, csrfToken) => {
    if (!validateCsrfToken(csrfToken, socket.username)) {
      console.warn(`⚠️ CSRF validation failed for renameSheet: ${socket.username}`);
      socket.emit('csrfValidationFailed', {
        error: 'Security validation failed',
        message: 'Your session may have expired. Please refresh the page and try again.'
      });
      return;
    }

    validateRole(socket.username, sheetId, ['Owner', 'DM']).then(async res => {
      if(!res){
        socket.emit('roleValidationFailed', {
          error: 'Permission denied',
          message: 'You do not have permission to rename this sheet.'
        });
        return;
      }
      const storedName = await renameSheet(sheetId, newName);
      if(storedName === null) return;
      socket.to(sheetId).emit("returnSheetName", sheetId, storedName);
      // The caller may have the sheet loaded without being in its room (edit modal).
      socket.emit("returnSheetName", sheetId, storedName);
      const userSheets = await getUserSheets(socket.username);
      socket.emit("updateSheetList", userSheets);
    }).catch(err => {
      console.log("renameSheet Error", err.message);
    })
  })

  socket.on("updateCampaignShared", (state, campaignId, csrfToken) => {
      // Topic #10: Validate CSRF token for this protected operation
      // NOTE: Currently no frontend code emits this handler, but validation is ready
      if (!validateCsrfToken(csrfToken, socket.username)) {
        console.warn(`⚠️ CSRF validation failed for updateCampaignShared: ${socket.username}`);
        socket.emit('csrfValidationFailed', {
          error: 'Security validation failed',
          message: 'Your session may have expired. Please refresh the page and try again.'
        });
        return;
      }
      
      updateCampaignShared(campaignId, state).then(res => {
        if (!res) return;
        socket.to(campaignId).emit("returnCampaignShared", state);
      });
      
  })

  socket.on("createSheet", (userId, sheetName) => {
    console.log("Adding Sheet: " + sheetName, "for ", userId)
    addSheet(userId, sheetName);
    getUserSheets(userId).then(userSheets => {
      socket.emit("updateSheetList", userSheets)
    })
  })

  socket.on('createCampaign', (userId, campaignId) => {
    addCampaign(userId, campaignId)
    getUserCampaigns(userId).then(campaigns => {
      socket.emit("returnCampaigns", campaigns)
    })
  })

  socket.on('createCampaignFromTemplate', async (userId, campaignId, templateId) => {
    await addCampaignFromTemplate(userId, campaignId, templateId);
    const campaigns = await getUserCampaigns(userId);
    socket.emit("returnCampaigns", campaigns);
  })

  socket.on("addUserAccess", (userId, sheetId, role) => {
    addUserAccess(userId, sheetId, role);
  })

  socket.on("removeUserAccess", (userRemoving, userToRemove, sheetId) => {
    removeUserAccess(userToRemove, sheetId).then(res => {
      getUserSheets(userRemoving).then(userSheets => {
        socket.emit("updateSheetList", userSheets)
      })
    });
    
  })

  socket.on("addUserCampaignAccess", (userId, campaignId) => {
    addCampaignUserAccess(userId, campaignId);
  })

  socket.on("updateUserCampaignAccess", (userId, campaignId, role) => {
    updateCampaignUserAccess(userId, campaignId, role)
  })

  socket.on("removeUserCampaignAccess", (userId, campaignId) => {
    removeCampaignUserAccess(userId, campaignId);
  })

  socket.on("addSheetCampaignAccess", async (sheetId, campaignId) => {
    try {
      // Pasted IDs are user input: require the sheet to exist and be visible to the caller.
      const canSee = await validateRole(socket.username, sheetId, ['Owner', 'DM', 'Edit', 'Read']);
      if(!canSee){
        socket.emit('roleValidationFailed', {
          error: 'Permission denied',
          message: 'That sheet ID was not found or you do not have access to it.'
        });
        return;
      }
      const campaign = await getCampaign(campaignId);
      if(!campaign[0] || campaign[0].sheets.includes(sheetId)) return;
      updateCampaignSheetAccess(sheetId, campaignId);
    } catch (err) {
      console.log("addSheetCampaignAccess Error", err.message);
    }
  })

  socket.on("removeSheetCampaignAccess", (sheetId, campaignId) => {
    removeCampaignSheetAccess(sheetId, campaignId);
  })
  

  socket.on("getConstants", () => {
    Promise.all([
      getMetals(),
      getWeapons(),
      getWeaponUpgrades(),
      getSpells(),
      getArmors(),
      getItems(),
      getTags().catch(() => [])
    ]).then(constants => {
      socket.emit("updateConstants", constants);
    })
  })

  socket.on("disconnect", () => {
  
  })

  socket.on('newSpell', (data) => {
    addSpell(data).then(res => {
      console.log(res);
      io.emit("appendConstant", 'spells', data)
    });
  })

  socket.on('newItem', (data) => {
    addItem(data).then(res => {
      console.log(res);
      io.emit("appendConstant", 'items', data)
    })
  })

  socket.on('newWeapon', async (data, csrfToken) => {
    if (!socket.username || !validateCsrfToken(csrfToken, socket.username)) {
      console.warn(`⚠️ CSRF validation failed for newWeapon: ${socket.username}`);
      socket.emit('csrfValidationFailed', {
        error: 'Security validation failed',
        message: 'Your session may have expired. Please refresh the page and try again.'
      });
      return;
    }

    try {
      const { weapon, error } = await addWeapon(data);
      if (error) {
        socket.emit('weaponCreateFailed', { message: error });
        return;
      }
      io.emit('appendConstant', 'weapons', weapon);
    } catch (err) {
      console.log('newWeapon Error', err.message);
      socket.emit('weaponCreateFailed', { message: 'Could not create weapon.' });
    }
  })

  socket.on('editItem', (oldName, data) => {
    editItem(oldName, data).then(res => {
      console.log(res);
      io.emit('changeConstant', 'items', oldName, data);
    })
  })

  socket.on('logout', () => {
    // Clear session from server-side storage
    if (socket.username) {
      clearSession(socket.username);
      // Topic #10: Clear CSRF tokens for this user
      clearUserCsrfTokens(socket.username);
    }
    socket.sessionId = null;
    socket.username = null;
    console.log('User logged out');
  })

  socket.on('disconnect', () => {
    // NOTE: Do NOT clear session on disconnect - allow reconnection/page refresh
    // Sessions are only cleared on explicit logout
    if (socket.username) {
      console.log(`User ${socket.username} disconnected (session preserved for reconnection)`);
    }
  })
})


httpServer.listen(PORT)


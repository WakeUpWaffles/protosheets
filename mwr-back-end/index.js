import cors from 'cors'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { getSheet, getUserSheets, updateSheet, updateBackstory, addSheet, addUserAccess, removeUserAccess } from './sheet.js'
import { changeUserPassword, getUser, validateSession, validateUser} from './users.js'
import { getMetals, getWeapons, getWeaponUpgrades, getSpells, getArmors, addSpell, getItems, editItem, addItem } from './constant.js'
import { getUserCampaigns, addCampaignUserAccess, updateCampaignSheetAccess, removeCampaignUserAccess, removeCampaignSheetAccess, addCampaign, updateCampaignUserAccess, getCampaign, updateCampaignShared, getCampaignByName, addCampaignFromTemplate} from './data-objects/campaign.js'
import { validateRole } from './functions.js'


const httpServer = createServer()

const io = new Server(httpServer, {
  cors: {
    origin: [
      "http://localhost:5173",
      "https://localhost:5173",
      "https://protosheets.com",
      "https://www.protosheets.com",
    ],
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
function storeSession(username, sessionId, socketId) {
  activeSessions.set(username, {
    sessionId,
    socketId,
    timestamp: Date.now()
  });
}

// Helper to retrieve session
function getSession(username) {
  return activeSessions.get(username);
}

// Helper to clear session
function clearSession(username) {
  activeSessions.delete(username);
}

// Clean up stale sessions every 30 minutes (older than 24 hours)
setInterval(() => {
  const now = Date.now();
  const maxSessionAge = 24 * 60 * 60 * 1000;  // 24 hours
  
  for (const [username, session] of activeSessions.entries()) {
    if (now - session.timestamp > maxSessionAge) {
      clearSession(username);
      console.log(`Cleaned up stale session for user ${username}`);
    }
  }
}, 30 * 60 * 1000);  // Run every 30 minutes

io.on('connection', (socket) => {
  socket.on("checkSessionId", (username) => {
    // Get sessionId from server-side session store (keyed by username, survives page refresh)
    const session = getSession(username);
    const sessionId = session ? session.sessionId : null;
    
    if (!sessionId) {
      socket.emit("loginSessionInvalid", username);
      return;
    }
    
    validateSession(username, sessionId).then(userInfo => {
      if(userInfo !== null){
        // Update socket session info with new socket ID (important for fresh connections)
        socket.username = username;
        socket.sessionId = sessionId;
        storeSession(username, sessionId, socket.id);  // Update socket mapping with new socket ID
        
        getUserSheets(username).then(userSheets => {
          socket.emit("loginValid", userInfo, userSheets);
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
    validateUser(username, password).then(userInfo => {
      if(userInfo !== null){
        // Store session server-side (not exposed to client)
        const sessionId = userInfo.private.sessionId;
        socket.sessionId = sessionId;
        socket.username = username;
        storeSession(username, sessionId, socket.id);
        
        getUserSheets(username).then(userSheets => {
          // Send userInfo but remove sessionId from the response (it's server-side only)
          const userInfoWithoutPassword = { ...userInfo };
          delete userInfoWithoutPassword.private.sessionId;
          socket.emit("loginValid", userInfoWithoutPassword, userSheets);
          getUserCampaigns(userInfo.username).then(campaigns => {
            socket.emit("returnCampaigns", campaigns)
          })
        });
      }else{
        socket.emit("loginInvalid", username);
      }
    }).catch(err => {
      console.log('Error checking login', err.message)
    })
    
  })

  socket.on("changePassword", (username, oldPassword, newPassword) => {
    validateUser(username, oldPassword).then(userInfo => {
      if(userInfo !== null){
        socket.emit('isChangePasswordSuccess', changeUserPassword(username, newPassword))
      }
    })
  })

  socket.on("connectToSheet", async (userId, oldSheetId, sheetId) => {
    if(oldSheetId !== ""){
      await socket.leave(oldSheetId);
      socket.emit("clearSheet");
    }
    // Get sessionId from server-side storage
    const sessionId = socket.sessionId;
    let user = await validateSession(userId, sessionId)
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
    let user = await validateSession(userId, sessionId)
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
    let user = await validateSession(userId, sessionId)
    if(user !== null){
      getSheet(userId, sheetId).then(sheetInfo => {
        socket.emit("returnSheet", sheetInfo[0]);
      }).catch(err => {
        console.log("getSheet Error", err.message)
      });
    }
  })

  socket.on("updateSheet", (state, userId) => {
    validateRole(userId, state.id, ['Owner', 'DM', 'Edit']).then(res => {
      if(res){
        updateSheet(state).then(res2 => {
          if(!res2) return;
          socket.to(state.id).emit("returnSheet", state);
        })
      }
    })
  })

  socket.on("updateBackstory", (backstoryDelta, sheetId, userId) => {
    validateRole(userId, sheetId, ['Owner', 'DM', 'Edit']).then(res => {
      if(res){
        updateBackstory(sheetId, backstoryDelta).then(res2 => {
          if(!res2) return;
          socket.to(sheetId).emit("returnBackstory", backstoryDelta);
        })
      }
    })
  })

  socket.on("updateCampaignShared", (state, campaignId) => {
      updateCampaignShared(campaignId, state).then(res => {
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

  socket.on("addUserAccess", (userId, sheetId) => {
    addUserAccess(userId, sheetId);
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

  socket.on("addSheetCampaignAccess", (sheetId, campaignId) => {
    updateCampaignSheetAccess(sheetId, campaignId);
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
      getItems()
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


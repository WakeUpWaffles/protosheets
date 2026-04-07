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
      "http://protosheets.com",
      "http://www.protosheets.com",
      "https://protosheets.com",
      "https://www.protosheets.com",
    ]
  }
})

const PORT = process.env.PORT || 3000


io.on('connection', (socket) => {
  socket.on("checkSessionId", (username, sessionId) => {
    validateSession(username, sessionId).then(userInfo => {
      if(userInfo !== null){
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
        getUserSheets(username).then(userSheets => {
          socket.emit("loginValid", userInfo, userSheets);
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

  socket.on("connectToSheet", async (userId, sessionId, oldSheetId, sheetId) => {
    if(oldSheetId !== ""){
      await socket.leave(oldSheetId);
      socket.emit("clearSheet");
    }
    let user = validateSession(userId, sessionId)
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

  socket.on("connectToCampaign", (userId, sessionId, oldCampaignId, campaignId) => {
    if(oldCampaignId !== ""){
      socket.leave(oldCampaignId);
      socket.emit("clearSheet");
    }
    let user = validateSession(userId, sessionId)
    if(user !== null){
      socket.join(campaignId);
      getCampaignByName(campaignId).then(campaignInfo => {
        socket.emit("returnCampaignShared", campaignInfo[0].shared);
      }).catch(err => {
        console.log("connection to Campaign Error", err.message)
      });
    }
  })

  socket.on("getSheet", (userId, sessionId, sheetId) => {
    let user = validateSession(userId, sessionId)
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
})


httpServer.listen(PORT)


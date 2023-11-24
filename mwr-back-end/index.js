import cors from 'cors'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { getSheet, getUserSheets, updateSheet } from './sheet.js'
import {getUser, validateSession, validateUser} from './users.js'

const httpServer = createServer()
const io = new Server(httpServer, {
  cors: {
    origin: [
      "http://localhost:5173",
      "https://localhost:5173",
    ]
  }
})

const PORT = process.env.PORT || 3000


io.on('connection', (socket) => {
  socket.on("checkSessionId", (username, sessionId) => {
    let userInfo = validateSession(username, sessionId);
    if(userInfo !== null){
      getUserSheets(username).then(userSheets => {
        socket.emit("loginValid", userInfo, userSheets);
      });
    }else{
      socket.emit("loginInvalid", username);
    }
  });

  socket.on("login", (username, password) => {
    let userInfo = validateUser(username, password);
    if(userInfo !== null){
      getUserSheets(username).then(userSheets => {
        socket.emit("loginValid", userInfo, userSheets);
      });
    }else{
      socket.emit("loginInvalid", username);
    }
  })

  socket.on("connectToSheet", (userId, sessionId, oldSheetId, sheetId) => {
    if(oldSheetId !== ""){
      socket.leave(oldSheetId);
    }
    let user = validateSession(userId, sessionId)
    if(user !== null){
      socket.join(sheetId);
      getSheet(userId, sheetId).then(sheetInfo => {
        socket.emit("returnSheet", sheetInfo);
      });
    }
  })

  socket.on("getSheet", (userId, sheetId) => {
    let sheetInfo = getSheet(userId, sheetId);
    socket.to(sheetId).emit("returnSheet", sheetInfo);
  })

  socket.on("updateSheet", (state) => {
    // if(updateSheet(state)){
    //   //console.log(state);
    //   socket.to(state.sheetName).emit("returnSheet", state);
    // }
    updateSheet(state).then(res => {
      console.log('updating client sheets')
      if(res === true){
        socket.to(state.sheetName).emit("returnSheet", state);
      }
    })
    
  })

  socket.on("disconnect", () => {
  
  })
})


httpServer.listen(PORT)


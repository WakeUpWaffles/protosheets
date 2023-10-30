import crypto from "crypto";

let users = [
    {
        username: "WakeUpWaffles",
        private: {
            password: "TestPass",
            sessionId: ""
        },
        public: {
            bio: "No Bio",
            profilePicture: ""
        }
        
    },
    {
        username: "Rapture",
        private: {
            password: "TestPass2",
            sessionId: ""
        },
        public: {
            bio: "No Bio",
            profilePicture: ""
        }
        
    },
]

let sessions = [

]

function generateSessionId(username){
    let session = {
        username: username,
        id: crypto.randomUUID(),
        expiration: Date.now() + 43200000
    }
    sessions.push(session);
    return session.id;
}

export function validateSession(username, sessionId){
    let session = sessions.find(sess => sess.username === username && sess.id === sessionId);
    if(!session){
        return null;
    }
    let user = users.find(usr => usr.username === username);
    delete user.private.password;
    return user;
}

export function getUser(userId) {
    let user = users.find(usr => usr.username === userId);
    delete user.private;
    return user;
}

export function validateUser(userId, userPass){
    let user = users.find(usr => usr.username === userId && usr.private.password === userPass);
    console.log('validation: ' + user);
    if(!user){
        return null;
    }
    user.private.sessionId = generateSessionId(userId);
    delete user.private.password;
    return user;
}

export function addUser(userId) {
    users[userId] = {
        sessionId: ""
    }
}


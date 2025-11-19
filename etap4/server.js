const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

app.use(express.static(__dirname));

io.on('connection', (socket) => {
    console.log('Nouvelle connexion :', socket.id);

 
    socket.on('create or join', (channel) => {
        const room = io.sockets.adapter.rooms.get(channel);
        const numClients = room ? room.size : 0;

        if(numClients === 0){
            socket.join(channel);
            socket.emit('created', channel);
            console.log(`Canal créé : ${channel}`);
        } else if(numClients === 1){
            socket.join(channel);
            io.to(channel).emit('joined', `Un nouveau pair a rejoint le canal ${channel}`);
            console.log(`Un pair a rejoint le canal ${channel}`);
        } else {
            socket.emit('full', channel);
            console.log(`Le canal ${channel} est plein`);
        }
    });

    
    socket.on('message', (msg) => {
        socket.to(msg.channel).emit('message', msg.message);
        console.log(`Message pour canal ${msg.channel}:`, msg.message);
    });
});

http.listen(8181, () => console.log("Serveur Socket.io démarré sur le port 8181"));

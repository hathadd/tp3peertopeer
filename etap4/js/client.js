const startBtn = document.getElementById("startBtn");
const sendBtn = document.getElementById("sendBtn");
const chatInput = document.getElementById("chatInput");
const logArea = document.getElementById("log");
const localVideo = document.getElementById("localVideo");
const remoteVideo = document.getElementById("remoteVideo");

let socket, channel;
let localStream;
let pc;
let dataChannel;
let isInitiator = false;

function log(msg){
    logArea.value += msg + "\n";
    console.log(msg);
}

const configuration = {
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
};

async function startLocalStream(){
    try{
        localStream = await navigator.mediaDevices.getUserMedia({video:true, audio:true});
        localVideo.srcObject = localStream;
        log("Flux local capturé");
    } catch(e){
        log("Erreur getUserMedia: " + e);
    }
}

function setupDataChannel(){
    dataChannel.onopen = () => {
        sendBtn.disabled = false;
        log("DataChannel ouvert");
    };
    dataChannel.onmessage = (event) => log("Message reçu: " + event.data);
}

function createPeerConnection(){
    pc = new RTCPeerConnection(configuration);


    localStream.getTracks().forEach(track => pc.addTrack(track, localStream));


    pc.ontrack = (event) => {
        remoteVideo.srcObject = event.streams[0];
        log("Flux distant reçu");
    };


    pc.onicecandidate = (event) => {
        if(event.candidate){
            socket.emit('message', {channel, message: {candidate: event.candidate}});
        }
    };

    if(isInitiator){
        dataChannel = pc.createDataChannel("chatChannel");
        setupDataChannel();
    } else {
        pc.ondatachannel = (event) => {
            dataChannel = event.channel;
            setupDataChannel();
        };
    }
}

async function sendOffer(){
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit('message', {channel, message: {sdp: offer}});
}

startBtn.onclick = async () => {
    channel = prompt("Entrez le nom du canal:");
    if(!channel) return log("Aucun canal saisi");

    socket = io.connect('http://localhost:8181');

    socket.on('connect', () => {
        log(`Connecté au serveur avec id: ${socket.id}`);
        socket.emit('create or join', channel);
    });

    socket.on('created', async () => {
        isInitiator = true;
        log("Canal créé. Vous êtes l’initiateur.");
        await startLocalStream();
        createPeerConnection();
    });

    socket.on('joined', async (msg) => {
        log(msg);
        await startLocalStream();
        createPeerConnection();
        sendOffer();
    });

    socket.on('full', () => log("Le canal est plein"));

    socket.on('message', async (message) => {
        if(message.sdp){
            await pc.setRemoteDescription(message.sdp);
            if(message.sdp.type === "offer"){
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                socket.emit('message', {channel, message: {sdp: pc.localDescription}});
            }
        } else if(message.candidate){
            await pc.addIceCandidate(message.candidate);
        }
    });
};

sendBtn.onclick = () => {
    const msg = chatInput.value;
    if(msg && dataChannel){
        dataChannel.send(msg);
        log("Message envoyé: " + msg);
        chatInput.value = "";
    }
};

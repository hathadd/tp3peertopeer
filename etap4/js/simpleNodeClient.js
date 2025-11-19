const startButton = document.getElementById('startButton');
const sendButton = document.getElementById('sendButton');
const dataChannelSend = document.getElementById('dataChannelSend');
const dataChannelReceive = document.getElementById('dataChannelReceive');
const localVideo = document.getElementById('localVideo');
const remoteVideo = document.getElementById('remoteVideo');

let pc, localStream, dataChannel, socket;
let channel = prompt("Entrez le nom du canal :");
const configuration = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

socket = io.connect('http://localhost:8181');

socket.emit('create or join', channel);

socket.on('created', async () => {
    console.log("Canal créé. Vous êtes l'initiateur");
    await startLocalStream();
    createPeerConnection(true);
});

socket.on('joined', async () => {
    console.log("Un pair a rejoint");
    await startLocalStream();
    createPeerConnection(false);
});

socket.on('message', async message => {
    if(message.sdp){
        await pc.setRemoteDescription(message.sdp);
        if(message.sdp.type === 'offer'){
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit('message', { channel, message: { sdp: pc.localDescription } });
        }
    } else if(message.candidate){
        await pc.addIceCandidate(message.candidate);
    }
});

async function startLocalStream(){
    try{
        localStream = await navigator.mediaDevices.getUserMedia({ video:true, audio:true });
        localVideo.srcObject = localStream;
    }catch(e){ console.error(e); }
}

function createPeerConnection(isInitiator){
    pc = new RTCPeerConnection(configuration);

   
    localStream.getTracks().forEach(track => pc.addTrack(track, localStream));


    pc.ontrack = e => remoteVideo.srcObject = e.streams[0];


    pc.onicecandidate = e => {
        if(e.candidate) socket.emit('message', { channel, message: { candidate: e.candidate } });
    };


    if(isInitiator){
        dataChannel = pc.createDataChannel("chat");
        setupDataChannel();
        createOffer();
    } else {
        pc.ondatachannel = e => {
            dataChannel = e.channel;
            setupDataChannel();
        };
    }
}

function setupDataChannel(){
    dataChannel.onopen = () => {
        sendButton.disabled = false;
        dataChannelSend.disabled = false;
    };
    dataChannel.onmessage = e => {
        dataChannelReceive.value += "Peer: " + e.data + "\n";
    };
}

function createOffer(){
    pc.createOffer()
      .then(offer => pc.setLocalDescription(offer))
      .then(() => socket.emit('message', { channel, message: { sdp: pc.localDescription } }));
}


sendButton.onclick = () => {
    const msg = dataChannelSend.value.trim();
    if(msg){
        dataChannel.send(msg);
        dataChannelReceive.value += "Vous: " + msg + "\n";
        dataChannelSend.value = '';
    }
};

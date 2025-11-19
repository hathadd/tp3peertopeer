let localPeerConnection, remotePeerConnection;
let sendChannel, receiveChannel;

const startButton = document.getElementById("startButton");
const sendButton = document.getElementById("sendButton");
const closeButton = document.getElementById("closeButton");
const dataChannelSend = document.getElementById("dataChannelSend");
const dataChannelReceive = document.getElementById("dataChannelReceive");

sendButton.disabled = true;
closeButton.disabled = true;

startButton.onclick = createConnection;
sendButton.onclick = sendData;
closeButton.onclick = closeDataChannels;

function log(msg) {
    console.log(msg);
}

function createConnection() {
    const servers = null;
    localPeerConnection = new RTCPeerConnection(servers);

    sendChannel = localPeerConnection.createDataChannel("sendDataChannel");
    sendChannel.onopen = handleSendChannelStateChange;
    sendChannel.onclose = handleSendChannelStateChange;

    localPeerConnection.onicecandidate = e => {
        if (e.candidate) {
            remotePeerConnection.addIceCandidate(e.candidate);
        }
    };

    remotePeerConnection = new RTCPeerConnection(servers);
    remotePeerConnection.onicecandidate = e => {
        if (e.candidate) {
            localPeerConnection.addIceCandidate(e.candidate);
        }
    };
    remotePeerConnection.ondatachannel = e => {
        receiveChannel = e.channel;
        receiveChannel.onmessage = handleMessage;
        receiveChannel.onopen = handleReceiveChannelStateChange;
        receiveChannel.onclose = handleReceiveChannelStateChange;
    };

    localPeerConnection.createOffer().then(offer => {
        localPeerConnection.setLocalDescription(offer);
        remotePeerConnection.setRemoteDescription(offer);
        remotePeerConnection.createAnswer().then(answer => {
            remotePeerConnection.setLocalDescription(answer);
            localPeerConnection.setRemoteDescription(answer);
        });
    });

    startButton.disabled = true;
    closeButton.disabled = false;
}

function sendData() {
    const data = dataChannelSend.value;
    sendChannel.send(data);
    dataChannelSend.value = "";
}

function closeDataChannels() {
    sendChannel.close();
    receiveChannel.close();
    localPeerConnection.close();
    remotePeerConnection.close();
    dataChannelSend.disabled = true;
    sendButton.disabled = true;
    closeButton.disabled = true;
    startButton.disabled = false;
}

function handleMessage(event) {
    dataChannelReceive.value = event.data;
}

function handleSendChannelStateChange() {
    if (sendChannel.readyState === "open") {
        dataChannelSend.disabled = false;
        sendButton.disabled = false;
    } else {
        dataChannelSend.disabled = true;
        sendButton.disabled = true;
    }
}

function handleReceiveChannelStateChange() {}

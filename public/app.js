const socket = io();
const statusEl = document.getElementById("status");
const roomCodeEl = document.getElementById("roomCode");
const copyBtn = document.getElementById("copyCode");
const joinInput = document.getElementById("joinInput");
const joinBtn = document.getElementById("joinBtn");
const linkInput = document.getElementById("linkInput");
const sendBtn = document.getElementById("sendBtn");
const linkError = document.getElementById("linkError");
const linkList = document.getElementById("linkList");

let myRoomCode = null;

socket.on("connect", () => {
  setStatus("connected", "Connected");
});

socket.on("disconnect", () => {
  setStatus("disconnected", "Connection Lost");
});

socket.on("reconnect", () => {
  setStatus("connected", "Reconnected");
  if (myRoomCode) socket.emit("join_room", myRoomCode);
});

socket.on("room_created", (code) => {
  myRoomCode = code;
  roomCodeEl.textContent = code;
  setStatus("connected", "Connected");
});

socket.on("room_joined", (code) => {
  myRoomCode = code;
  roomCodeEl.textContent = code;
  joinInput.value = "";
  setStatus("connected", `Joined room ${code}`);
});

socket.on("link_received", (data) => {
  addLink(data.url);
});

function setStatus(type, text) {
  statusEl.className = `status ${type}`;
  statusEl.textContent = text;
}

copyBtn.addEventListener("click", () => {
  if (myRoomCode) {
    navigator.clipboard.writeText(myRoomCode);
    copyBtn.textContent = "Copied!";
    setTimeout(() => { copyBtn.textContent = "Copy"; }, 2000);
  }
});

joinBtn.addEventListener("click", () => {
  const code = joinInput.value.trim().toUpperCase();
  if (code.length === 6) {
    socket.emit("join_room", code);
  }
});

linkInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendLink();
});

sendBtn.addEventListener("click", sendLink);

function sendLink() {
  linkError.classList.add("hidden");
  const url = linkInput.value.trim();
  try {
    new URL(url);
  } catch {
    linkError.classList.remove("hidden");
    return;
  }
  if (myRoomCode) {
    socket.emit("send_link", { url, room: myRoomCode });
    addLink(url);
    linkInput.value = "";
  }
}

function addLink(url) {
  const li = document.createElement("li");
  const a = document.createElement("a");
  a.href = url;
  a.textContent = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  li.appendChild(a);
  linkList.prepend(li);
}

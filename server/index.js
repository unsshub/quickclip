import express from "express";
import { createServer as createHttpServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "..", "public");

function generateRoomCode() {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}

export function createServer(port = 0) {
  return new Promise((resolve) => {
    const app = express();
    app.use(express.static(publicDir));
    const server = createHttpServer(app);
    const io = new SocketIOServer(server);

    io.on("connection", (socket) => {
      const code = generateRoomCode();
      socket.join(code);
      socket.emit("room_created", code);

      socket.on("join_room", (roomCode) => {
        socket.join(roomCode);
        socket.emit("room_joined", roomCode);
      });

      socket.on("send_link", ({ url, room }) => {
        socket.to(room).emit("link_received", { url });
      });
    });

    server.listen(port, () => resolve(server));
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const PORT = parseInt(process.env.PORT, 10) || 3001;
  const server = createServer(PORT);
  server.then((s) => {
    console.log(`QuickClip server listening on http://localhost:${s.address().port}`);
  });
}

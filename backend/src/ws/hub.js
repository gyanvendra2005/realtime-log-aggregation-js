import { Server } from "socket.io";

export function createWebSocketHub(port = Number(process.env.PORT || 8082)) {
  const io = new Server(port, {
    cors: {
      origin: process.env.FRONTEND_URL || "*",
    },
  });

  io.on("connection", (socket) => {
    console.log(`Connected: ${socket.id} (total: ${io.engine.clientsCount})`);
    socket.on("disconnect", () => {
      console.log(`Disconnected: ${socket.id} (total: ${io.engine.clientsCount})`);
    });
  });

  function broadcast(logEvent) {
    io.emit("log", logEvent);
  }

  console.log(`Socket.IO listening on port ${port}`);
  return { broadcast, io };
}
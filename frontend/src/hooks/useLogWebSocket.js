import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";

const MAX_LOGS = 1000;

export function useLogWebSocket() {
  const [logs, setLogs] = useState([]);
  const [connectionState, setConnectionState] = useState("connecting");

  useEffect(() => {
    const url = import.meta.env.VITE_WS_URL ?? "http://localhost:8082";

    const socket = io(url, {
      reconnection: true,
      reconnectionDelay: 2000,
    });

    socket.on("connect", () => setConnectionState("connected"));
    socket.on("disconnect", () => setConnectionState("disconnected"));
    socket.on("connect_error", () => setConnectionState("disconnected"));

    socket.on("log", (incoming) => {
      setLogs((current) => [incoming, ...current].slice(0, MAX_LOGS));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const clearLogs = useCallback(() => setLogs([]), []);
  return { logs, connectionState, clearLogs };
}
import { io } from "socket.io-client";

// Resolve backend URL for local dev and production deployments
const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (window.location.hostname === "localhost"
    ? "http://localhost:3001"
    : window.location.origin);

export const socket = io(SOCKET_URL, {
  transports: ["websocket"],
});

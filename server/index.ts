import express from "express";
import http from "http";
import { Server, Socket } from "socket.io";
import cors from "cors";
import { drawingStore } from "./DrawingStore";
import { Stroke, Point, User } from "./types";

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all for dev
        methods: ["GET", "POST"],
    },
});

const PORT = process.env.PORT ? Number(process.env.PORT) : 3001;

// Temporary buffer for strokes being drawn
// Key: strokeId, Value: Stroke
const activeStrokes: Map<string, Stroke> = new Map();
const users: Map<string, User> = new Map();

io.on("connection", (socket: Socket) => {
    console.log("User connected:", socket.id);

    // Send initial state
    const sendInit = () => {
        socket.emit("init_state", {
            history: drawingStore.getHistory(),
            users: Array.from(users.values()),
        });
    };

    sendInit();

    socket.on("request_history", () => {
        sendInit();
    });

    socket.on("join_room", ({ username }: { username: string }) => {
        const user: User = {
            id: socket.id,
            username: username || `User ${socket.id.substring(0, 4)}`,
            color: "#" + Math.floor(Math.random() * 16777215).toString(16), // Random cursor color
        };
        users.set(socket.id, user);
        io.emit("user_update", { users: Array.from(users.values()) });
        console.log(`${user.username} joined`);
    });

    // Drawing Events
    socket.on("draw_start", (data: { id: string; x: number; y: number; color: string; width: number; tool: "brush" | "eraser" }) => {
        const stroke: Stroke = {
            id: data.id,
            points: [{ x: data.x, y: data.y }],
            color: data.color,
            width: data.width,
            tool: data.tool,
        };

        activeStrokes.set(data.id, stroke);

        // Broadcast to others so they start drawing
        socket.broadcast.emit("remote_draw_start", {
            ...data,
            userId: socket.id
        });
    });

    socket.on("draw_chunk", (data: { strokeId: string; points: Point[] }) => {
        const stroke = activeStrokes.get(data.strokeId);
        if (stroke) {
            stroke.points.push(...data.points);
            // Broadcast chunks
            socket.broadcast.emit("remote_draw_chunk", {
                strokeId: data.strokeId,
                points: data.points
            });
        }
    });

    socket.on("draw_end", (data: { strokeId: string }) => {
        const stroke = activeStrokes.get(data.strokeId);
        if (stroke) {
            drawingStore.addStroke(stroke);
            activeStrokes.delete(data.strokeId);
            socket.broadcast.emit("remote_draw_end", { strokeId: data.strokeId });
        }
    });

    // Cursor Tracking
    socket.on("cursor_move", (data: { x: number; y: number }) => {
        socket.broadcast.emit("remote_cursor_move", {
            userId: socket.id,
            x: data.x,
            y: data.y
        });
    });

    // Global Undo
    socket.on("undo", () => {
        const success = drawingStore.undo();
        if (success) {
            // Broadcast full state reload
            io.emit("state_sync", { history: drawingStore.getHistory() });
            console.log("Global undo triggered");
        }
    });

    // Global Redo
    socket.on("redo", () => {
        const success = drawingStore.redo();
        if (success) {
            io.emit("state_sync", { history: drawingStore.getHistory() });
            console.log("Global redo triggered");
        }
    });

    socket.on("disconnect", () => {
        users.delete(socket.id);
        io.emit("user_update", { users: Array.from(users.values()) });
        console.log("User disconnected:", socket.id);
    });
});

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

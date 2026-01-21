# Architecture Documentation

## Data Flow Diagram

1.  **Draw Event**: User moves mouse on Canvas -> `draw_point` event emits to Socket.
2.  **Server Relay**: Server receives `draw_point` -> pushes to `Session History` -> broadcasts `remote_draw_point` to other clients.
3.  **Client Render**: Other clients receive `remote_draw_point` -> update their local canvas.

```mermaid
sequenceDiagram
    participant UserA
    participant Server
    participant UserB
    
    UserA->>Server: draw_start(x, y, color)
    Server->>UserB: remote_draw_start(id, x, y, color)
    
    loop Drawing
        UserA->>Server: draw_chunk(points)
        Server->>UserB: remote_draw_chunk(points)
    end
    
    UserA->>Server: draw_end()
    Server->>UserB: remote_draw_end()
```

## WebSocket Protocol

### Client -> Server

| Event | Payload | Description |
|-------|---------|-------------|
| `join_room` | `{ username: string }` | User joining the session |
| `draw_start` | `{ x, y, color, width, tool }` | Start of a new stroke |
| `draw_chunk` | `{ strokeId, points: Point[] }` | Stream of points for current stroke |
| `draw_end` | `{ strokeId }` | End of current stroke |
| `undo` | `{}` | Request to undo last global action |
| `cursor_move` | `{ x, y }` | Real-time cursor position |

### Server -> Client

| Event | Payload | Description |
|-------|---------|-------------|
| `init_state` | `{ history: Stroke[], users: User[] }` | Initial state on join |
| `remote_draw_start` | `{ strokeId, userId, color... }` | Another user started drawing |
| `remote_draw_chunk` | `{ strokeId, points: Point[] }` | Updates for remote stroke |
| `remote_draw_end` | `{ strokeId }` | Remote stroke finished |
| `canvas_clear` | `{}` | (Optional) Clear board |
| `state_sync` | `{ history: Stroke[] }` | Full sync after heavy ops (undo) |
| `user_update` | `{ users: User[] }` | List of active users changed |

## Undo/Redo Strategy

**Global Undo (Stack-based)**
- The server maintains a global `StrokeHistory` array.
- When a user performs `Undo`, we pop the last item from `StrokeHistory`.
- The server then broadcasts a `state_sync` event with the new full history.
- Clients, upon receiving `state_sync`, clear their canvas and redraw the entire history. 
- *Performance Note*: Retained mode drawing (clearing and redrawing) is fast enough for < 10k strokes. For larger counts, we would optimize, but for this assignment, it ensures perfect consistency.

## Performance Decisions

1.  **Chunking**: Instead of emitting every single `mousemove` event (which can fire 60-120 times a sec), we batch points into "chunks" or limit emission rate to ~30-60fps to save network bandwidth.
2.  **Off-screen Canvas**: We may use an off-screen canvas if complex compositing is needed, but for simple strokes, direct draw is fine.
3.  **Binary Data**: Not implemented for simplicity, but in production, we'd use ArrayBuffers for coordinate data instead of JSON.

## Conflict Resolution

- **Concurrent Drawing**: Handled by assigning unique `strokeId` (UUID) to every line. Even if packets arrive out of order, we know which line they belong to.
- **Race Conditions**: Rely heavily on the "Server as Source of Truth". If two users undo at the exact same millisecond, the server processes them sequentially in the event loop.

# Collaborative Canvas

A real-time multi-user drawing application using React, Node.js, and Socket.io.

## Features
- **Real-time Drawing**: See other users' strokes as they happen.
- **Multi-user Support**: Join with a username, see active users list.
- **Global Undo**: Undo the last action globally (affects all users).
- **Tools**: Brush, Eraser, Color Picker, Stroke Width.
- **Raw Canvas**: Built using the native HTML5 Canvas API (no drawing libraries).

## Tech Stack
- **Frontend**: React (Vite), TypeScript, Socket.io Client
- **Backend**: Node.js, Express, Socket.io, TypeScript
- **Styling**: Vanilla CSS

## Setup Instructions

### Prerequisites
- Node.js (v18+)
- npm

### Installation

1. **Clone the repository** (if applicable)
2. **Install Dependencies**:

   ```bash
   # Server
   cd server
   npm install

   # Client
   cd ../client
   npm install
   ```

### Running the App

1. **Start the Backend Server**:
   ```bash
   cd server
   npm start
   ```
   Server runs on http://localhost:3001

2. **Start the Frontend**:
   ```bash
   cd client
   npm run dev
   ```
   Client runs on http://localhost:5173

3. **Open Multiple Tabs**:
   - Open http://localhost:5173 in multiple tabs or browsers.
   - Enter a username to join.
   - Start drawing!

## Testing

- **Manual Test**: Open two windows. Draw in one, watch it appear in the other. Click Undo in one, watch it vanish in the other.

## Demo: 
-**https://real-time-collaboration-jzow.onrender.com**

## Known Limitations
- High-frequency drawing events are sent strictly (1:1 with mousemove/chunking) without aggressive compression, which is fine for LAN/localhost but might need optimization for slow networks.
- Canvas history is stored in-memory on the server. Restarting the server clears the canvas.

## Architecture
See [ARCHITECTURE.md](./ARCHITECTURE.md) for protocol details.

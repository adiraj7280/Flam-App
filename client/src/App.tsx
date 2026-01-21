import { useState } from 'react';
import './App.css';
import { CanvasBoard } from './components/CanvasBoard';
import { Toolbar } from './components/Toolbar';
import { UserList } from './components/UserList';
import { socket } from './socket';

function App() {
  const [joined, setJoined] = useState(false);
  const [username, setUsername] = useState("");

  const [tool, setTool] = useState<"brush" | "eraser">("brush");
  const [color, setColor] = useState("#000000");
  const [width, setWidth] = useState(5);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      socket.emit("join_room", { username });
      setJoined(true);
    }
  };

  if (!joined) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', background: '#f5f5f5' }}>
        <form onSubmit={handleJoin} style={{ background: 'white', padding: '2rem', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          <h1 style={{ marginTop: 0 }}>Join Canvas</h1>
          <input
            type="text"
            placeholder="Enter your name"
            value={username}
            onChange={e => setUsername(e.target.value)}
            style={{ padding: '8px', fontSize: '16px', marginRight: '8px' }}
            autoFocus
          />
          <button type="submit" style={{ padding: '8px 16px', fontSize: '16px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
            Join
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Toolbar
        tool={tool} setTool={setTool}
        color={color} setColor={setColor}
        width={width} setWidth={setWidth}
      />

      <CanvasBoard
        tool={tool}
        color={color}
        width={width}
      />

      <UserList />
    </div>
  );
}

export default App;

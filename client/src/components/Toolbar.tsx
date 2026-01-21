import React from 'react';
import { socket } from '../socket';

interface ToolbarProps {
    tool: "brush" | "eraser";
    setTool: (t: "brush" | "eraser") => void;
    color: string;
    setColor: (c: string) => void;
    width: number;
    setWidth: (w: number) => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({ tool, setTool, color, setColor, width, setWidth }) => {
    return (
        <div className="toolbar">
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                    className={`tool-btn ${tool === 'brush' ? 'active' : ''}`}
                    onClick={() => setTool('brush')}
                >
                    🖌️ Brush
                </button>
                <button
                    className={`tool-btn ${tool === 'eraser' ? 'active' : ''}`}
                    onClick={() => setTool('eraser')}
                >
                    🧼 Eraser
                </button>
            </div>

            <div style={{ width: '1px', height: '24px', background: '#eee' }} />

            <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="color-picker"
                disabled={tool === 'eraser'}
            />

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px' }}>Size: {width}px</span>
                <input
                    type="range"
                    min="1"
                    max="50"
                    value={width}
                    onChange={(e) => setWidth(Number(e.target.value))}
                />
            </div>

            <div style={{ width: '1px', height: '24px', background: '#eee' }} />

            <button
                className="tool-btn"
                onClick={() => socket.emit('undo')}
            >
                ↩️ Undo
            </button>

            <button
                className="tool-btn"
                onClick={() => socket.emit('redo')}
            >
                ↪️ Redo
            </button>

            <button
                className="tool-btn"
                onClick={() => {
                    if (confirm("Clear local history? (Does not affect server)")) {
                        window.location.reload();
                    }
                }}
                title="Refresh to clear Glitches"
            >
                🔄 Refresh
            </button>
        </div>
    );
};

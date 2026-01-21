import React, { useEffect, useRef, useState } from 'react';
import { socket } from '../socket';
import type { Point, Stroke, User } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface CanvasBoardProps {
    color: string;
    width: number;
    tool: "brush" | "eraser";
}

export const CanvasBoard: React.FC<CanvasBoardProps> = ({ color, width, tool }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [, setActiveStrokes] = useState<Map<string, Stroke>>(new Map());
    const [, setHistory] = useState<Stroke[]>([]);
    const historyRef = useRef<Stroke[]>([]);
    const activeRef = useRef<Map<string, Stroke>>(new Map());
    const rafRef = useRef<number | null>(null);
    const lastCursorEmitRef = useRef<number>(0);
    const lastDrawEmitRef = useRef<number>(0);
    const isDrawing = useRef(false);
    const currentStrokeId = useRef<string | null>(null);
    const [remoteCursors, setRemoteCursors] = useState<Record<string, { x: number; y: number; user: User }>>({});
    const [localCursor, setLocalCursor] = useState<{ x: number; y: number } | null>(null);

    // Helper to draw a stroke
    const drawStroke = (ctx: CanvasRenderingContext2D, stroke: Stroke) => {
        if (stroke.points.length < 2) return;

        ctx.beginPath();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = stroke.width;
        ctx.strokeStyle = stroke.tool === 'eraser' ? '#ffffff' : stroke.color;
        // Note: detailed eraser (destination-out) needs layer handling, using white for simplicity in "Raw Canvas" context unless we repaint distinct objects
        // If we want real transparency eraser, we'd need to redraw all strokes every frame and set globalCompositeOperation.
        // Let's implement full redraw loop which allows real eraser!

        if (stroke.tool === 'eraser') {
            // Ideally destination-out, but that erases background too if not careful. 
            // For this simple app on white bg, white brush is effectively an eraser.
        }

        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);

        // Smooth curves
        for (let i = 1; i < stroke.points.length - 1; i++) {
            const p1 = stroke.points[i];
            const p2 = stroke.points[i + 1];
            const midX = (p1.x + p2.x) / 2;
            const midY = (p1.y + p2.y) / 2;
            ctx.quadraticCurveTo(p1.x, p1.y, midX, midY);
        }
        // Last point
        const last = stroke.points[stroke.points.length - 1];
        ctx.lineTo(last.x, last.y);

        ctx.stroke();
    };

    // Main Render Loop (single RAF; uses refs to avoid stale captures)
    useEffect(() => {
        const render = () => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            historyRef.current.forEach(stroke => drawStroke(ctx, stroke));
            activeRef.current.forEach(stroke => drawStroke(ctx, stroke));

            rafRef.current = requestAnimationFrame(render);
        };

        rafRef.current = requestAnimationFrame(render);
        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, []);

    // Socket Listeners
    useEffect(() => {
        const applyState = (data: { history: Stroke[]; users?: User[] }) => {
            setHistory(data.history);
            historyRef.current = data.history;
            if (data.users) {
                setRemoteCursors(() => {
                    const next: Record<string, { x: number; y: number; user: User }> = {};
                    data.users?.forEach(user => {
                        next[user.id] = { x: 0, y: 0, user };
                    });
                    return next;
                });
            }
        };

        socket.on('init_state', applyState);
        // On mount, ask server for the latest state in case we connected mid-draw
        socket.emit('request_history');

        socket.on('state_sync', (data: { history: Stroke[] }) => {
            setHistory(data.history);
            historyRef.current = data.history;
        });

        socket.on('remote_draw_start', (data: any) => {
            setActiveStrokes(prev => {
                const newMap = new Map(prev);
                newMap.set(data.id, { ...data, points: [{ x: data.x, y: data.y }] }); // Start with initial point
                activeRef.current = newMap;
                return newMap;
            });
        });

        socket.on('remote_draw_chunk', (data: { strokeId: string, points: Point[] }) => {
            setActiveStrokes(prev => {
                const newMap = new Map(prev);
                const stroke = newMap.get(data.strokeId);
                if (stroke) {
                    stroke.points.push(...data.points);
                    newMap.set(data.strokeId, { ...stroke });
                    activeRef.current = newMap;
                }
                return newMap;
            });
        });

        socket.on('remote_draw_end', (data: { strokeId: string }) => {
            setActiveStrokes(prev => {
                const newMap = new Map(prev);
                const stroke = newMap.get(data.strokeId);
                if (stroke) {
                    setHistory(h => {
                        const updated = [...h, stroke];
                        historyRef.current = updated;
                        return updated;
                    });
                    newMap.delete(data.strokeId);
                    activeRef.current = newMap;
                }
                return newMap;
            });
        });

        socket.on('remote_cursor_move', ({ userId, x, y }: { userId: string; x: number; y: number }) => {
            setRemoteCursors(prev => {
                const currentUser = prev[userId]?.user;
                if (!currentUser) return prev; // wait for user_update for metadata
                return { ...prev, [userId]: { x, y, user: currentUser } };
            });
        });

        socket.on('user_update', (data: { users: User[] }) => {
            setRemoteCursors(prev => {
                const next: typeof prev = {};
                data.users.forEach(user => {
                    const existing = prev[user.id];
                    if (existing) {
                        next[user.id] = { ...existing, user };
                    } else {
                        next[user.id] = { x: 0, y: 0, user };
                    }
                });
                return next;
            });
        });

        return () => {
            socket.off('init_state');
            socket.off('remote_draw_start');
            socket.off('remote_draw_chunk');
            socket.off('remote_draw_end');
            socket.off('state_sync');
            socket.off('remote_cursor_move');
            socket.off('user_update');
        };
    }, []);

    // Event Handlers
    const handleMouseDown = (e: React.MouseEvent) => {
        isDrawing.current = true;
        const rect = canvasRef.current!.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const id = uuidv4();
        currentStrokeId.current = id;

        const newStroke: Stroke = {
            id,
            points: [{ x, y }],
            color,
            width,
            tool
        };

        setActiveStrokes(prev => new Map(prev).set(id, newStroke));
        activeRef.current = new Map(activeRef.current).set(id, newStroke);
        socket.emit('draw_start', { id, x, y, color, width, tool });
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        const rect = canvasRef.current!.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const now = performance.now();

        setLocalCursor({ x, y });

        // Emit cursor for all (even if not drawing), throttled for efficiency
        if (now - lastCursorEmitRef.current > 33) {
            socket.emit('cursor_move', { x, y });
            lastCursorEmitRef.current = now;
        }

        if (!isDrawing.current || !currentStrokeId.current) return;

        setActiveStrokes(prev => {
            const newMap = new Map(prev);
            const stroke = newMap.get(currentStrokeId.current!);
            if (stroke) {
                stroke.points.push({ x, y });
                newMap.set(stroke.id, { ...stroke });
                activeRef.current = newMap;
                // Emit chunk, throttled so we don't spam the network
                if (now - lastDrawEmitRef.current > 16) {
                    socket.emit('draw_chunk', { strokeId: stroke.id, points: [{ x, y }] });
                    lastDrawEmitRef.current = now;
                }
            }
            return newMap;
        });
    };

    const handleMouseUp = () => {
        if (!isDrawing.current || !currentStrokeId.current) return;

        isDrawing.current = false;
        const id = currentStrokeId.current;

        // Move to history
        setActiveStrokes(prev => {
            const newMap = new Map(prev);
            const stroke = newMap.get(id);
            if (stroke) {
                setHistory(h => {
                    const updated = [...h, stroke];
                    historyRef.current = updated;
                    return updated;
                });
                newMap.delete(id);
                activeRef.current = newMap;
            }
            return newMap;
        });

        socket.emit('draw_end', { strokeId: id });
        currentStrokeId.current = null;
    };

    // Resize handler
    useEffect(() => {
        const handleResize = () => {
            if (canvasRef.current) {
                canvasRef.current.width = canvasRef.current.parentElement?.clientWidth || window.innerWidth;
                canvasRef.current.height = canvasRef.current.parentElement?.clientHeight || window.innerHeight;
            }
        };
        window.addEventListener('resize', handleResize);
        handleResize();
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return (
        <div className="canvas-container">
            <canvas
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                style={{ display: 'block', cursor: 'crosshair' }}
            />
            {localCursor && (
                <div
                    className="cursor-tag"
                    style={{ left: localCursor.x, top: localCursor.y, color: '#111827' }}
                >
                    <span className="cursor-pointer" />
                    <span className="cursor-name">You</span>
                </div>
            )}
            {Object.values(remoteCursors).map(({ x, y, user }) => (
                <div
                    key={user.id}
                    className="cursor-tag"
                    style={{ left: x, top: y, color: user.color }}
                >
                    <span className="cursor-pointer" />
                    <span className="cursor-name">{user.username}</span>
                </div>
            ))}
        </div>
    );
};

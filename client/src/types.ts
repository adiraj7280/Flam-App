export type Point = {
    x: number;
    y: number;
};

export type Stroke = {
    id: string;
    points: Point[];
    color: string; // Hex or rgba
    width: number;
    tool: "brush" | "eraser";
};

export type User = {
    id: string;
    username: string;
    color: string;
};

// Events payload types (optional but good for reference)
export interface DrawStartPayload {
    id: string;
    x: number;
    y: number;
    color: string;
    width: number;
    tool: "brush" | "eraser";
    userId?: string; // from server
}

export type Point = {
    x: number;
    y: number;
};

export type Stroke = {
    id: string;
    points: Point[];
    color: string;
    width: number;
    tool: "brush" | "eraser";
};

export type User = {
    id: string; // socketId
    username: string;
    color: string; // assigned cursor color
};

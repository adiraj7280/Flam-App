import { Stroke } from "./types";

class DrawingStore {
    private history: Stroke[] = [];
    private redoStack: Stroke[] = [];

    // Add a new stroke to history
    addStroke(stroke: Stroke) {
        this.history.push(stroke);
        // Once new input happens, redo history is no longer valid.
        this.redoStack = [];
    }

    // Remove the last stroke (Global Undo)
    undo(): boolean {
        if (this.history.length > 0) {
            const stroke = this.history.pop();
            if (stroke) this.redoStack.push(stroke);
            return true; // Undo successful
        }
        return false; // Nothing to undo
    }

    // Re-apply the last undone stroke (Global Redo)
    redo(): boolean {
        const stroke = this.redoStack.pop();
        if (stroke) {
            this.history.push(stroke);
            return true;
        }
        return false;
    }

    getHistory(): Stroke[] {
        return this.history;
    }

    clear() {
        this.history = [];
        this.redoStack = [];
    }
}

export const drawingStore = new DrawingStore();

import { useState, useCallback } from "react";

export function useSingleItemEdit(initialId: string | null = null) {
    const [editingId, setEditingId] = useState<string | null>(initialId);

    const startEditing = useCallback((id: string) => {
        setEditingId(id);
    }, []);

    const stopEditing = useCallback(() => {
        setEditingId(null);
    }, []);

    const isEditing = useCallback((id: string) => editingId === id, [editingId]);

    return {
        editingId,
        startEditing,
        stopEditing,
        isEditing,
    };
}
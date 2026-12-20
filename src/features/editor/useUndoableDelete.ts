import { useCallback, useEffect, useRef, useState } from 'react';

const UNDO_MS = 5000;

// ซ่อน block ไว้ก่อน แล้วค่อยลบจริงเมื่อครบเวลา (กด undo ทัน = ยกเลิกการลบ)
export function useUndoableDelete(commit: (id: string) => Promise<unknown>) {
    const [hidden, setHidden] = useState<string[]>([]);
    const [lastId, setLastId] = useState<string | null>(null);
    const [error, setError] = useState('');
    const timers = useRef(new Map<string, number>());
    const commitRef = useRef(commit);
    commitRef.current = commit;

    const commitNow = useCallback((id: string) => {
        commitRef.current(id)
            .catch((e: Error) => setError(e.message))
            .finally(() => setHidden((ids) => ids.filter((x) => x !== id)));
    }, []);

    const remove = useCallback((id: string) => {
        setError('');
        setHidden((ids) => [...ids, id]);
        setLastId(id);
        timers.current.set(
            id,
            window.setTimeout(() => {
                timers.current.delete(id);
                setLastId((current) => (current === id ? null : current));
                commitNow(id);
            }, UNDO_MS)
        );
    }, [commitNow]);

    const undo = () => {
        if (!lastId) return;
        window.clearTimeout(timers.current.get(lastId));
        timers.current.delete(lastId);
        setHidden((ids) => ids.filter((id) => id !== lastId));
        setLastId(null);
    };

    // ออกจากหน้านี้ก่อนครบเวลา → ลบจริงทันที ไม่ให้การลบหายไป
    useEffect(() => () => {
        timers.current.forEach((timer, id) => {
            window.clearTimeout(timer);
            commitNow(id);
        });
    }, [commitNow]);

    return { hidden, canUndo: lastId !== null, remove, undo, error };
}
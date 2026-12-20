import type { BlockContent } from '../../types';
import type { Conflict, SaveStatus } from './useAutosave';

const LABEL: Record<SaveStatus, string> = {
    idle: '',
    saving: 'กำลังบันทึก...',
    saved: 'บันทึกแล้ว ✓',
    error: 'บันทึกไม่สำเร็จ',
    conflict: 'พบการแก้ไขชนกัน',
};

const preview = (content: BlockContent) => content.text.slice(0, 80) || '(ว่าง)';

interface Props {
    status: SaveStatus;
    errorMessage?: string;
    conflicts: Conflict[];
    onRetry: () => void;
    onResolve: (id: string, choice: 'reload' | 'overwrite') => void;
}

export function SaveStatusBar({ status, errorMessage, conflicts, onRetry, onResolve }: Props) {
    const bad = status === 'error' || status === 'conflict';
    return (
        <div aria-live="polite" style={{ minHeight: 24, margin: '8px 0' }}>
            <small style={{ color: bad ? 'crimson' : 'gray' }}>{LABEL[status]}</small>
            {status === 'error' && (
                <>
                    {' '}
                    <small>{errorMessage} (ข้อความที่พิมพ์ยังอยู่ ไม่หาย)</small>{' '}
                    <button onClick={onRetry}>ลองใหม่</button>
                </>
            )}
            {conflicts.map(({ id, mine, latest }) => (
                <div key={id} role="alert" style={{ border: '1px solid crimson', borderRadius: 6, padding: 8, margin: '8px 0' }}>
                    <p style={{ margin: 0 }}><strong>Block นี้ถูกแก้ไขโดยผู้อื่นก่อนที่คุณจะบันทึก</strong></p>
                    <p style={{ margin: '4px 0' }}>ของคุณ: “{preview(mine)}”</p>
                    <p style={{ margin: '4px 0' }}>เวอร์ชันล่าสุด: “{preview(latest.content)}”</p>
                    <button onClick={() => onResolve(id, 'reload')}>โหลดเวอร์ชันล่าสุด</button>{' '}
                    <button onClick={() => onResolve(id, 'overwrite')}>บันทึกทับ</button>
                </div>
            ))}
        </div>
    );
}
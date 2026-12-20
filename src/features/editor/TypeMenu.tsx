import { useState } from 'react';
import type { BlockType } from '../../types';
import { BLOCK_OPTIONS } from './blockTypes';

export function TypeMenu({ onPick }: { onPick: (type: BlockType) => void }) {
    return (
        <ul
            role="menu"
            style={{
                listStyle: 'none', margin: '4px 0', padding: 4, width: 'fit-content',
                border: '1px solid #ccc', borderRadius: 6, background: 'white', color: 'black',
            }}
        >
            {BLOCK_OPTIONS.map(({ type, label }) => (
                <li key={type}>
                    {/* preventDefault กัน textarea เสียโฟกัส (ไม่งั้นจะ blur แล้วบันทึกตัว "/" โดยไม่ตั้งใจ) */}
                    <button
                        role="menuitem"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => onPick(type)}
                        style={{ display: 'block', width: '100%', textAlign: 'left' }}
                    >
                        {label}
                    </button>
                </li>
            ))}
        </ul>
    );
}

export function AddBlockButton({ onPick, label = '+' }: { onPick: (type: BlockType) => void; label?: string }) {
    const [open, setOpen] = useState(false);
    return (
        <span style={{ position: 'relative' }}>
            <button onClick={() => setOpen(!open)} aria-label="เพิ่ม Block" aria-expanded={open}>
                {label}
            </button>
            {open && (
                <div style={{ position: 'absolute', zIndex: 10 }}>
                    <TypeMenu onPick={(type) => { setOpen(false); onPick(type); }} />
                </div>
            )}
        </span>
    );
}
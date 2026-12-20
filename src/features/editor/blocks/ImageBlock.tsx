import { useState } from 'react';
import { uploadImage } from '../../../api/upload';
import { EditableText } from '../EditableText';
import type { BlockProps } from '../types';

// ข้อมูลของ mock เก็บใน localStorage (~5MB รวมทั้งระบบ) จึงจำกัดขนาดรูป
const MAX_BYTES = 1024 * 1024;

export function ImageBlock({ node, api }: BlockProps) {
    const [progress, setProgress] = useState<number | null>(null);
    const [error, setError] = useState('');
    const { url, caption = '' } = node.content;

    const handleFile = async (file: File | undefined) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            setError('เลือกได้เฉพาะไฟล์รูปภาพ');
            return;
        }
        if (file.size > MAX_BYTES) {
            setError('รูปต้องมีขนาดไม่เกิน 1 MB');
            return;
        }
        setError('');
        setProgress(0);
        try {
            const uploaded = await uploadImage(file, setProgress);
            api.updateContent(node, { url: uploaded.url });
        } catch (e) {
            setError(e instanceof Error ? e.message : 'อัปโหลดไม่สำเร็จ');
        } finally {
            setProgress(null);
        }
    };

    if (!url) {
        if (api.readOnly) return <p><em>(ยังไม่มีรูปภาพ)</em></p>;
        return (
            <div>
                <input
                    type="file"
                    accept="image/*"
                    disabled={progress !== null}
                    onChange={(e) => handleFile(e.target.files?.[0])}
                />
                {progress !== null && <progress value={progress} max={100}>{progress}%</progress>}
                {error && <p role="alert" style={{ color: 'crimson' }}>{error}</p>}
            </div>
        );
    }

    return (
        <figure style={{ margin: 0 }}>
            <img src={url} alt={caption || 'รูปภาพ'} style={{ maxWidth: '100%' }} />
            <EditableText
                value={caption}
                readOnly={api.readOnly}
                placeholder="คำบรรยายภาพ"
                onChange={(text) => api.updateContent(node, { caption: text })}
            />
        </figure>
    );
}
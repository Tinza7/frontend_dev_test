import { getStoredSession, handleUnauthorized } from './client';

interface UploadResult {
    url: string;
    name: string;
    size: number;
}

export function uploadImage(file: File, onProgress: (percent: number) => void): Promise<UploadResult> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/uploads');
        const token = getStoredSession()?.token;
        if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                onProgress(100);
                resolve(JSON.parse(xhr.responseText));
            } else {
                if (xhr.status === 401) handleUnauthorized(); // session หมดอายุ → กลับหน้า Login เหมือน API อื่น
                let message = `อัปโหลดไม่สำเร็จ (${xhr.status})`;
                try {
                    message = JSON.parse(xhr.responseText).message ?? message; // ใช้ข้อความจาก API
                } catch { /* ใช้ข้อความเริ่มต้น */ }
                reject(new Error(message));
            }
        };
        xhr.onerror = () => reject(new Error('อัปโหลดไม่สำเร็จ'));

        const form = new FormData();
        form.append('file', file);
        xhr.send(form);
    });
}
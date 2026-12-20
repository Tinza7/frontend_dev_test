import { getStoredSession } from './client';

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
                reject(new Error(`อัปโหลดไม่สำเร็จ (${xhr.status})`));
            }
        };
        xhr.onerror = () => reject(new Error('อัปโหลดไม่สำเร็จ'));

        const form = new FormData();
        form.append('file', file);
        xhr.send(form);
    });
}
import { http, HttpResponse } from 'msw';
import { readDb } from '../db';
import { maybeFailRandomly, requireAuth, simulateLatency } from '../helpers';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export const uploadsHandlers = [
  http.post('/api/uploads', async ({ request }) => {
    await simulateLatency();
    const fail = maybeFailRandomly();
    if (fail) return fail;

    const db = readDb();
    const auth = requireAuth(request, db);
    if ('error' in auth) return auth.error;

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return HttpResponse.json({ message: 'ไม่พบไฟล์ที่อัปโหลด' }, { status: 400 });
    }

    const buffer = await file.arrayBuffer();
    const mime = file.type || 'image/png';
    const dataUrl = `data:${mime};base64,${arrayBufferToBase64(buffer)}`;

    return HttpResponse.json(
      { url: dataUrl, name: file.name, size: file.size },
      { status: 201 }
    );
  }),
];

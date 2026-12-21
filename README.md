# Block Pages

ระบบจัดการเนื้อหาแบบ Block (คล้าย Notion) — Frontend Programming Test

- **System URL:** https://frontend-dev-test-eight.vercel.app/
- **GitHub:** https://github.com/Tinza7/frontend_dev_test

## บัญชีทดสอบ
| บทบาท | Email | Password |
|---|---|---|
| Super Admin | admin@blockpages.local | Password123! |
| General User | alice@blockpages.local | Password123! |
| General User | bob@blockpages.local | Password123! |

> สมัครสมาชิกใหม่ได้ แต่ต้องให้ Super Admin กด Active ที่หน้า "จัดการผู้ใช้" ก่อนจึงจะเข้าสู่ระบบได้

## วิธีรัน
    npm install
    npm run dev          # http://localhost:5173
    npm run build        # typecheck + build (output: dist)
    npm run preview

## วิธีเทส
    npm run test:run     # รันเทสทั้งหมดครั้งเดียว
    npm test             # watch mode
    npm run typecheck

เทสครอบคลุม: ฟังก์ชันจัดการ tree, Mock API (รวมการตรวจสิทธิ์/ข้อมูล), Editor component, autosave (debounce / retry / 409), Undo-Redo history และ performance ที่ 300 block

## Tech Stack
React 18 + TypeScript + Vite, react-router-dom, TanStack Query, dnd-kit (ลากวางเท่านั้น ไม่ใช้ Block Editor สำเร็จรูป), MSW (Mock API), Vitest

## โครงสร้างโปรเจกต์
    src/
      api/        fetch client (ดัก 401 จุดเดียว), MSW handlers, db (localStorage), seed
      features/
        auth/     Register, Login, AuthContext, ProtectedRoute, validation
        pages/    รายการ Page (ค้นหา + infinite scroll), แชร์, Publish
        editor/   Editor, block 6 ชนิด, SlashMenu, drag & drop, autosave
        admin/    จัดการผู้ใช้ (Super Admin)
        public/   หน้า /p/:slug
      lib/        tree.ts (pure functions), permissions.ts (สิทธิ์ที่เดียว)
      types/

## ฟีเจอร์และการตัดสินใจสำคัญ
- **Block 6 ชนิด:** heading, text, post, image (มี progress), checklist, toggle (ซ้อนได้ 3 ชั้น)
- **Autosave:** หน่วง 800ms หลังหยุดพิมพ์ แสดงสถานะ กำลังบันทึก / บันทึกแล้ว / บันทึกไม่สำเร็จ ถ้าล้มเหลวข้อความไม่หายและมีปุ่ม "ลองใหม่" มีคำเตือนก่อนปิดแท็บถ้ายังมีข้อความที่ยังไม่ได้บันทึก
- **409 Conflict:** หยุดบันทึก block นั้น แสดงเวอร์ชันของเราและเวอร์ชันล่าสุด ให้เลือก "โหลดเวอร์ชันล่าสุด" หรือ "บันทึกทับ" ไม่เขียนทับเงียบ ๆ
- **Drag & Drop:** ทุกกฎ (ห้ามวาง toggle ในลูกตัวเอง, ไม่เกิน 3 ชั้น) ตัดสินจาก `canMoveBlock` ที่เดียว ใช้ทั้งแสดงสีเขียว/แดงระหว่างลากและตรวจซ้ำก่อนเรียก API
- **ลบ + เลิกทำ:** ซ่อน block ไว้ 5 วินาทีก่อนลบจริง
- **XSS:** ทุกข้อความแสดงเป็นข้อความธรรมดา ไม่มี `dangerouslySetInnerHTML`
- **สิทธิ์:** รวมที่ `src/lib/permissions.ts` (Viewer เห็นโหมดอ่านอย่างเดียว ไม่มีเครื่องมือแก้ไข)

## Assumptions
- Backend เป็นระบบจำลอง (MSW + localStorage) ข้อมูลอยู่ในเบราว์เซอร์ของแต่ละคน รีเฟรชแล้วไม่หาย ล้างข้อมูลได้ด้วย `localStorage.clear()` ใน Console
- Token เป็น base64 ธรรมดาและรหัสผ่านเก็บเป็นข้อความธรรมดาใน localStorage เพราะเป็นเพียงระบบจำลอง ห้ามใช้แบบนี้กับระบบจริง
- แชร์ Page ด้วยการกรอกอีเมลของผู้ใช้ที่ Active แล้ว (API รายชื่อผู้ใช้ใช้ได้เฉพาะ Super Admin)
- รูปภาพจำกัด 1 MB เพราะเก็บเป็น data URL ใน localStorage
- Slug ของ Page สร้างจากชื่อ (เฉพาะ a-z, 0-9) ชื่อภาษาไทยล้วนจะได้ slug เช่น `page`, `page-2`
- ทดสอบ error ได้ด้วย `localStorage.setItem('block_pages_sim_error', '0.5')` (สุ่มให้ API ล้มเหลว 50%) ลบด้วย `removeItem`
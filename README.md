# Evaluation Web

เว็บไซต์ศูนย์ข้อมูลงานวัดผลและประเมินผล วิทยาลัยพณิชยการเชตุพน
https://watpolccc.github.io/evaluation-web/

## โครงสร้าง

| โฟลเดอร์ | หน้าที่ |
|---|---|
| `index.html` + `home/` | หน้าแรก ข่าว (`#news`) ทะเบียนเอกสาร (`#documents`) สถิติ (`#stats`) |
| `dashboard/` | หน้าภาพรวมข้อมูลเว็บ **ปิดใช้งานชั่วคราว** ไม่มีลิงก์จากหน้าเว็บ และไม่ต้องอัปโหลด |
| `shared/theme.css` | design tokens (สี ฟอนต์ ระยะ เงา) และคอมโพเนนต์กลาง **ไฟล์เดียวที่กำหนดสีและฟอนต์ได้** |
| `shared/*.js` | ดึงข้อมูลจาก API, header/footer, ไอคอนและภาพปก |
| `assets/img/` | ภาพพื้นหลังหน้าแรก และตราวิทยาลัย |
| `data-sync/` + `.github/workflows/` | GitHub Actions ดึงข้อมูลจาก Apps Script มาเก็บใน `data/site-data.json` ทุก 15 นาที |
| `code.gs` | Google Apps Script: `doGet` ส่งข้อมูล (มี cache 5 นาที) |

ฟีเจอร์ห้าม import ข้ามกัน ให้ใช้ผ่าน `shared/` เท่านั้น และไฟล์ CSS ของฟีเจอร์ใช้ได้เฉพาะตัวแปรจาก `theme.css` (มีเทสต์ตรวจ)

## การอัปโหลดขึ้น GitHub Pages

อัปโหลด: `index.html`, `home/`, `shared/`, `assets/img/`, `data/`, `data-sync/sync-data.mjs`, `.github/workflows/sync-data.yml`
ไม่ต้องอัปโหลด: `dashboard/`, `tests/`, `*.test.js`, `package.json`, `code.gs`, `README.md`
ถ้าใน GitHub มีโฟลเดอร์ `dashboard/` หรือ `contact/` อยู่ ให้ลบออก

หลังแก้ CSS/JS ให้เปลี่ยนเลข `?v=` ใน `index.html` ทุกจุด (รวมใน `<script type="importmap">`) ให้เป็นเลขเดียวกัน เทสต์จะตรวจให้

## สำเนาข้อมูลอัตโนมัติ (GitHub Actions)

`.github/workflows/sync-data.yml` สั่งให้ GitHub ดึงข้อมูลจาก Apps Script ทุก 15 นาที แล้วบันทึกเป็น `data/site-data.json`
หน้าเว็บโหลดไฟล์นี้ก่อน (เร็วกว่า Apps Script มาก) ถ้าไม่มีไฟล์หรือไฟล์ไม่ได้อัปเดตเกิน 26 ชั่วโมง จะกลับไปโหลดจาก Apps Script เอง
ข้อมูลที่แก้ใน Sheet จะขึ้นเว็บภายในประมาณ 15–30 นาที (GitHub อาจรันช้ากว่ากำหนดบ้าง)

ตรวจ: แท็บ **Actions** ใน GitHub ต้องเห็น "Sync data from Google Sheet" เป็นเครื่องหมายถูกสีเขียว
ถ้าต้องการให้ข้อมูลขึ้นทันที: Actions > Sync data from Google Sheet > **Run workflow**

## การอัปเดต Apps Script (`code.gs`)

1. เปิดโปรเจกต์ Apps Script แล้ววางเนื้อหา `code.gs` ทับทั้งไฟล์ บันทึก
2. Deploy > Manage deployments > แก้ไข (ไอคอนดินสอ) > Version: **New version** > Deploy
3. URL เดิมใช้ต่อได้ ไม่ต้องแก้ในเว็บ

## การใส่รูปภาพ

เว็บจะสร้างภาพปกจากหน้าแรกของไฟล์ Google Drive ให้อัตโนมัติ (ไฟล์ต้องแชร์แบบ **"ทุกคนที่มีลิงก์"**)
หากต้องการกำหนดรูปเอง ให้เพิ่มคอลัมน์ต่อไปนี้ใน Google Sheet:

| ชีต | คอลัมน์ | ความหมาย |
|---|---|---|
| `News` | `imageUrl` | ภาพปกข่าว (ลิงก์ Drive หรือ URL รูป) เว้นว่าง = ใช้หน้าแรกของไฟล์ใน `link` หรือตราวิทยาลัย |
| `Documents` | `thumbnail` | ภาพปกเอกสาร เว้นว่าง = ใช้หน้าแรกของไฟล์ใน `link1` |
| `Stats` | `imageUrl` | ภาพปกรายงานสถิติ |

## การตรวจสอบ

```
npm test
```

ตรวจ: การแปลงข้อมูลและวันที่ไทย, router, ตัวเลขใน dashboard, ไม่มี `onclick` ใน HTML, ทุก `data-target` ชี้หน้าที่มีจริง,
CSS ของฟีเจอร์ไม่มีสี/ฟอนต์นอก `theme.css`, ไฟล์ที่อ้างถึงมีอยู่จริง, หน้าเว็บไม่มีลิงก์ไป `dashboard/` หรือ `contact/`

ตรวจด้วยมือ: เปิดหน้าแรก เมนูต้องมี 4 รายการ (หน้าแรก ข่าว เอกสาร สถิติ) และกดไปได้ทุกหน้า

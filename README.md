# مارجرجس غيط العنب — حضور خدمة الأطفال
# St. George - Gheit El Enab — Kids Service Attendance

موقع تسجيل حضور أطفال الخدمة، شغال كـ PWA على GitHub Pages، والبيانات على Google Sheet خاصة عن طريق Google Apps Script.

A kids-service attendance app: a React PWA hosted on GitHub Pages, backed by a private Google Sheet through a Google Apps Script web app.

---

## التشغيل عندك (Setup)

### 1. السيرفر (Google Apps Script)

السيرفر كوده في `apps-script/Code.gs` وبيشتغل على Google Apps Script — مش على GitHub Pages.

1. اعمل Google Sheet جديدة (فاضية، الجداول بتتعمل لوحدها أول تشغيل).
2. من Extensions → Apps Script، الصق محتوى `apps-script/Code.gs` في ملف `Code.gs`.
3. عدّل السطر اللي فيه `SHEET_ID` لو اختلف (الكود بيفتح الشيت بالـ ID).
4. Deploy → New deployment → نوعه Web app:
   - Execute as: **Me**
   - Who has access: **Anyone** (المصادقة جوه التطبيق نفسه، مش Google)
5. خد رابط الـ `/exec` بتاع النشر.

The backend runtime is Google Apps Script (`apps-script/Code.gs`) on top of a private Google Sheet; GitHub Pages only hosts the static frontend. Create a blank Sheet, paste the code in Apps Script, deploy as a web app (Execute as: Me, Access: Anyone — auth is handled inside the app), and copy the `/exec` URL.

### 2. الواجهة (Frontend)

المصدر في `src/`. الكود بيتبني بأمر واحد:

```bash
npm install
npm run build
```

قبل البناء، حط رابط الـ `/exec` في أول `src/App.tsx`:

```ts
const API_URL = 'https://script.google.com/macros/s/…/exec';
```

Set your web-app `/exec` URL as `API_URL` at the top of `src/App.tsx`, then `npm install && npm run build`. The command emits `bundle.js` + `bundle.css` next to `index.html`; commit and GitHub Pages serves them.

### 3. النشر (Publish)

ارفع الملفات دي على جذر الريبو (GitHub Pages من branch `main`):

- `index.html`
- `bundle.js` و `bundle.css` (ناتج البناء)
- `manifest.webmanifest` و `sw.js` و الأيقونات

## الحسابات (Accounts)

- أول دخول: حساب `admin` بباسورد افتراضي `admin` — الموقع هيجبرك تغيّرها فورًا. **غيّرها قبل أي استخدام حقيقي.**
- كل حساب جديد بيتعمل بباسورد مؤقت بيظهر مرة واحدة ولازم يتغيّر عند أول دخول، وصلاحيته بتنتهي بعد ٧ أيام.
- «تذكرني على الجهاز ده» بتحفظ الدخول سنة على نفس الجهاز؛ تسجيل الخروج أو تغيير الباسورد أو تعطيل الحساب بيلغي الجلسة فورًا.

The seeded `admin`/`admin` login forces a password change on first use — change it before any real use. New accounts get one-time temporary passwords (7-day expiry, must change on first login). "Remember me" keeps a device signed in for 1 year; logout, password change, or account disable revokes sessions immediately.

## الخصوصية (Privacy)

- مفيش بيانات أطفال في الريبو ده — كل البيانات في Google Sheet الخاصة بيك.
- الباسوردات متخزنة هاش (SHA-256) في الشيت، والجلسات في Apps Script Properties.
- كل حركة بتتسجل في سجل عمليات جوه الشيت.

No child records live in this repository; all data stays in your private Google Sheet. Passwords are stored as SHA-256 hashes and every action is audit-logged in the sheet.

## بنية المشروع (Layout)

```
index.html            صفحة التطبيق (PWA shell)
bundle.js/bundle.css  ناتج البناء — built output
src/                  مصدر الواجهة (React + TypeScript) — frontend source
apps-script/Code.gs   كود السيرفر — Apps Script backend
sw.js                 service worker للعمل أوفلاين — offline support
```

# ملفات موقع Yousef Store

الملفات دي هي نسخة الاستاتيك من موقعك (صفحة الألعاب + صفحة التعديل)، جاهزة ترفعها على GitHub Pages من غير أي build ولا سيرفر.

## الملفات

| الملف | إيه ده |
| --- | --- |
| `index.html` | صفحة الألعاب اللي الزباين بيشوفوها (بحث + تصنيفات + اختيار أكتر من لعبة وإرسال الطلب على واتساب) |
| `admin.html` | صفحة التعديل / لوحة التحكم: إضافة لعبة، تعديل، حذف، ترتيب، رفع صورة، اختيارات واتساب |
| `assets/config.js` | **مهم:** مكان `SUPABASE_URL` و`SUPABASE_KEY` وأرقام الواتساب |
| `assets/style.css` | ستايل الموقع الأصلي زي ما هو |
| `assets/site-extra.css` | إضافات صغيرة (إخفاء العناصر المخفية + ستايل خانات الترتيب) |
| `assets/store.js` | الكود المشترك: الاتصال بـ Supabase وقراءة الألعاب وحل مسار الصورة |
| `assets/app.js` | كود صفحة الألعاب |
| `assets/admin.js` | كود صفحة التعديل |
| `assets/games-data.js` | قائمة الألعاب الأصلية (صور بديلة للألعاب القديمة + زر "استيراد الألعاب الحالية") |
| `assets/supabase.js` | مكتبة Supabase محفوظة معاك، مش محتاجة إنترنت من CDN |
| `assets/img/` | صور الألعاب (189 صورة، 512×512) |
| `assets/logo.png` | اللوجو اللي في شاشة الدخول |
| `assets/favicon.svg` | أيقونة التاب |

مفيش أي خطوة build. كل المسارات نسبية، فالموقع بيشتغل سواء على `username.github.io/repo/` أو على دومين خاص.

## بيانات الاتصال بـ Supabase

كلها في ملف واحد: `assets/config.js`

```js
window.YOUSEF_CONFIG = {
  SUPABASE_URL: "https://gxpwemtafortpwaxhhsy.supabase.co",
  SUPABASE_KEY: "sb_publishable_...",
  IMAGE_BUCKET: "game-images",
  WHATSAPP: { "ميدو": "201026797229", "يوسف": "201555371568" }
};
```

- القيم اللي فوق هي نفس مشروع Supabase اللي الموقع الحالي شغال عليه، فمش محتاج تغيّر حاجة عشان تشتغل.
- لو عملت مشروع Supabase جديد، غيّر `SUPABASE_URL` و`SUPABASE_KEY` بس، وخلي عندك:
  - جدول اسمه `games` بالأعمدة دي: `id` (رقم), `name`, `image`, `platform`, `category`, `whatsapp_options` (من نوع `jsonb` جواه `[{"label":"يوسف","whatsapp":"https://wa.me/..."}]`), `sort_order`, `is_featured`, `is_visible`, `created_at`.
  - Bucket في Storage اسمه `game-images` ومخلي **Public** (عشان صور الألعاب تظهر).
- المفتاح اللي في `config.js` هو المفتاح العام (Publishable/anon) وطبيعي يبان في المتصفح. **عمرك ما تحط هنا الـ service_role key.**

## خطوات النشر على GitHub Pages

1. اعمل Repository جديد على GitHub (خليه Public).
2. ارفع **محتويات** الفولدر ده جوه الـ repo في الـ root، يعني `index.html` يبقى في أول الـ repo مش جوه فولدر.
3. من الـ repo: `Settings` → `Pages`.
4. تحت `Build and deployment` اختار `Source: Deploy from a branch`، وبعدين `Branch: main` و`Folder: / (root)` واضغط `Save`.
5. استنى دقيقة تقريبًا، واللينك هيبقى:
   - صفحة الألعاب: `https://USERNAME.github.io/REPO/`
   - صفحة التعديل: `https://USERNAME.github.io/REPO/admin.html`
6. لو عندك دومين خاص، ضيفه من نفس صفحة `Pages` في خانة `Custom domain`.

نصايح سريعة:

- الرفع من المتصفح أسهل طريقة: `Add file` → `Upload files` واسحب الفولدرات. لو الملفات كتير، استخدم GitHub Desktop أو `git`.
- حجم الفولدر حوالي 22 ميجا، وده مقبول جدًا على GitHub Pages.
- متغيّرش اسم `index.html`.

## صفحة التعديل (admin.html)

- الدخول بنفس إيميل وباسورد لوحة التحكم اللي بتستخدمها دلوقتي (Supabase Auth). لو الباسورد مش فاكره، اعمله Reset من Supabase: `Authentication` → `Users`.
- الإضافة والتعديل والحذف والترتيب ورفع الصور كلها بتكلم Supabase مباشرة، يعني محتاجة إنترنت بس، مفيش سيرفر.
- الصفحة نفسها مفتوحة باللينك لأي حد يعرفه، بس محدش يقدر يعدل حاجة من غير تسجيل الدخول.
- زر "استيراد الألعاب الحالية" بيضيف بس الألعاب الناقصة من القائمة الأصلية، مش بيمسح حاجة.

## ملاحظات

- صور الألعاب اتحولت من PNG لـ JPEG بجودة 92 وبنفس المقاس 512×512 عشان حجم الفولدر يبقى خفيف. لو عايز ملفات PNG الأصلية قول وأنا أبعتها.
- سكربت الإعلانات (Monetag) وGoogle Analytics اللي في الموقع القديم مش موجودين هنا (مسيبين مكانهم تعليق في `<head>` بتاع `index.html`) — شيل التعليق لو عايز ترجعهم.
- صفحة التعديل هنا اسمها `admin.html` بدل `/admin`، لأن GitHub Pages مش بيعمل rewrites للمسارات.

# ASAROLL METAL KEY — کلید هوشمند فلزات و مقاطع صنعتی آسارول

> Materials Intelligence for Engineering — از شناسایی متریال تا محاسبات مهندسی

برنامه وب پیش‌رونده (PWA) آفلاین برای شناسایی و مقایسه متریال، معادل‌یابی، بانک مقاطع با نقشه پارامتریک و مدل سه‌بعدی، و محاسبات وزن، قیمت، برش و مهندسی. مستقل از هر سرویس خارجی؛ همه داده‌های شخصی فقط روی دستگاه کاربر (IndexedDB) ذخیره می‌شود.

## اجرا

```bash
cd metal-key-src
npm install
npm run dev        # توسعه
npm test           # تست‌های موتور محاسبات (vitest)
npm run build      # خروجی در ../metal-key
npm run preview    # سرو خروجی روی http://localhost:4173
npm run build:single  # یک فایل HTML مستقل در dist-single/index.html (بدون سرور)
```

تست‌های رابط کاربری (نیازمند `npm run preview` در حال اجرا و Playwright):

```bash
node tests/ui/e2e.cjs
node tests/ui/viewports.cjs
```

## ساختار

| مسیر | محتوا |
|---|---|
| `src/engine/` | موتورهای محاسباتی مستقل از UI (وزن، خواص مقطع، مقطع ترکیبی، قیمت، برش، واحد، جستجو، شیمی) |
| `src/data/` | بانک داده نسخه‌دار: متریال‌ها، معادل‌ها، پروفیل‌ها، منابع، خانواده‌ها |
| `src/store/` | تنظیمات (zustand) و پایگاه داده محلی (Dexie/IndexedDB) |
| `src/ui/`, `src/three/` | اجزای رابط، نقشه SVG پارامتریک، نمایشگر سه‌بعدی |
| `src/pages/` | ۳۰ صفحه / ماژول |
| `tests/` | تست واحد موتور + اسکریپت‌های Playwright |
| `../metal-key/` | خروجی ساخته‌شده (استاتیک، قابل میزبانی روی GitHub Pages یا هر وب‌سرور) |

## اسناد

- [PROJECT_PLAN.md](PROJECT_PLAN.md) — معماری و فازها
- [TASKS.md](TASKS.md) — فهرست کارها و وضعیت
- [CHANGELOG.md](CHANGELOG.md)
- [DATA_SOURCES.md](DATA_SOURCES.md) — منبع و وضعیت هر داده
- [ENGINEERING_VALIDATION.md](ENGINEERING_VALIDATION.md) — روش‌ها و اعتبارسنجی محاسبات
- [docs/INSTALL.md](docs/INSTALL.md) — نصب روی iPhone / Android / Windows، پشتیبان و به‌روزرسانی
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md) — گزارش تست
- [docs/INCOMPLETE.md](docs/INCOMPLETE.md) — قابلیت‌های ناقص یا پیاده‌نشده

## هشدار مهم

همه حدود شیمیایی و مکانیکی از روی دانش عمومی رونویسی شده و تا تطبیق با متن رسمی استاندارد، وضعیت «تأییدنشده» دارند. این برنامه جایگزین متن استاندارد، گواهی متریال، WPS یا محاسبه طراحی مهندس مسئول نیست.

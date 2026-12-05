# Ustoz va instruktorlar anketasi

Faqat Savod O'quv Markazi ustozlari va Avto Akbar avtoinstruktorlari uchun alohida forma (3 qadam). Javoblar xodimlar anketasi bilan bir xil Google Sheet'ga, lekin alohida varaqlarga tushadi: Ustoz — "Ustozlar", Avtoinstruktor — "Instruktorlar". Papka to'liq mustaqil.

## Fayllar
- `index.html` — sahifa.
- `ustoz.css` — uslublar va brend ranglari (Savod — yashil, Avto Akbar — ko'k).
- `ustoz.js` — forma mantig'i; boshida `BRANCHES` (filiallar) ro'yxati.
- `config.js` — sozlama: `window.XODIM_CONFIG = { endpoint: "..." }`. Xodim anketasidagi bilan bir xil Web app URL bo'lishi kerak.
- `logos/` — `savod.svg`, `avtoakbar.svg`.

Server kodi: `../xodim/apps-script/Xodimlar.gs` (bitta fayl, bitta Web app). Forma `form=ustoz` yuboradi, skript uni "Ustozlar"/"Instruktorlar" varag'iga yo'naltiradi; kompaniya serverda rolidan aniqlanadi (Ustoz — Savod O'quv Markazi, Avtoinstruktor — Avto Akbar). Kod yangilangach: Deploy > Manage deployments > Edit > New version.

## Qadamlar
1. Asosiy ma'lumotlar: F.I.Sh, telefon, "Kimsiz?" (Ustoz / Avtoinstruktor), filial. Tanlangan rolga qarab sahifa rangi o'zgaradi.
2. Ustoz yoki instruktor ma'lumotlari (rolga qarab alohida savollar).
3. Tekshirish va rozilik, yuborish.

## Havolalar
- `?k=savod` — Ustoz oldindan tanlanadi.
- `?k=avtoakbar` — Avtoinstruktor oldindan tanlanadi.

Qoralama brauzerda saqlanadi (`ustoz-anketa-v1`), yuborilmay qolgan so'rovlar `ustoz-outbox-v1` da. Bir xil telefon qayta yuborilsa, varaqdagi qator yangilanadi.

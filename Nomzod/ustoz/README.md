# Ustoz va instruktorlar anketasi

Faqat Savod O'quv Markazi ustozlari va Avto Akbar avtoinstruktorlari uchun to'liq xodim anketasi + rol savollari (6 qadam); ustoz/instruktor umumiy xodimlar anketasini alohida to'ldirmaydi. Javoblar bir xil Google Sheet'ga tushadi: umumiy qism "Xodimlar" ga (Bo'lim — "O'quv bo'limi", Lavozim — roli), rolga xos qism "Ustozlar" / "Instruktorlar" ga. Papka to'liq mustaqil.

## Fayllar
- `index.html` — sahifa.
- `ustoz.css` — uslublar va brend ranglari (Savod — yashil, Avto Akbar — ko'k).
- `ustoz.js` — forma mantig'i; boshida `BRANCHES` (filiallar) ro'yxati.
- `config.js` — sozlama: `window.XODIM_CONFIG = { endpoint: "..." }`. Xodim anketasidagi bilan bir xil Web app URL bo'lishi kerak.
- `logos/` — `savod.svg`, `avtoakbar.svg`.

Server kodi: `../xodim/apps-script/Xodimlar.gs` (bitta fayl, bitta Web app). Forma `form=ustoz` yuboradi, skript avval "Xodimlar" ga, so'ng "Ustozlar"/"Instruktorlar" ga yozadi; bo'lim, lavozim va kompaniya serverda rolidan aniqlanadi (Ustoz — Savod O'quv Markazi, Avtoinstruktor — Avto Akbar). Kod yangilangach: Deploy > Manage deployments > Edit > New version.

## Qadamlar
1. Shaxsiy ma'lumotlar (F.I.Sh, jinsi, tug'ilgan sana, telefon, Telegram).
2. Yashash joyi va oila.
3. Ish joyi: "Kimsiz?" (Ustoz / Avtoinstruktor; rolga qarab sahifa rangi o'zgaradi), filial, Bo'lim (o'zgartirib bo'lmaydi — "O'quv bo'limi"), ishga kirgan sana.
4. Ustoz yoki instruktor ma'lumotlari (rolga qarab alohida savollar).
5. Ish grafigi (kunlar, vaqt, tushlik).
6. Tekshirish va rozilik, yuborish.

## Havolalar
- `?k=savod` — Ustoz oldindan tanlanadi.
- `?k=avtoakbar` — Avtoinstruktor oldindan tanlanadi.

Qoralama brauzerda saqlanadi (`ustoz-anketa-v2`), yuborilmay qolgan so'rovlar `ustoz-outbox-v1` da. Bir xil telefon qayta yuborilsa, varaqdagi qator yangilanadi.

## Filiallar
`ustoz.js` ichida ichki `BRANCHES` ro'yxati bor. `config.js` dagi `orgEndpoint` to'ldirilgan bo'lsa, forma filiallarni HR Group «Tashkiliy tuzilma > Filiallar» ro'yxatidan oladi (Ustoz — Savod, Avtoinstruktor — Avto Akbar bo'yicha; 3 soniya kutadi, 10 daqiqa brauzerda keshlanadi). Javob kelmasa — jimgina ichki ro'yxat.

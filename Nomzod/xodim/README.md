# Xodimlar anketasi

Savod O'quv Markazi va Avto Akbar xodimlari ma'lumotlarini yig'ish uchun 4 qadamli forma. Javoblar Google Sheet'ga tushadi (Google Apps Script orqali). Papka to'liq mustaqil: boshqa saytga yoki hisobga bog'liq emas.

## Fayllar
- `index.html` — sahifa (4 qadam: shaxsiy ma'lumotlar; yashash joyi va oila; ish joyi; ish grafigi va tushlik).
- `xodim.css` — uslublar va brend ranglari (Savod — yashil, Avto Akbar — ko'k).
- `xodim.js` — forma mantig'i; boshida `BRANCHES` (filiallar) va `DISTRICTS` (tumanlar) ro'yxatlari.
- `config.js` — sozlama: `window.XODIM_CONFIG = { endpoint: "" }`.
- `logos/` — `savod.svg`, `avtoakbar.svg` (oq logotiplar).
- `apps-script/Xodimlar.gs` — Google Sheet uchun server kodi.

## Google Sheet'ga ulash
1. Yangi Google Sheet yarating (masalan, "Xodimlar bazasi").
2. Extensions > Apps Script ni oching, `apps-script/Xodimlar.gs` mazmunini qo'ying va saqlang.
3. `setup` funksiyasini bir marta Run qiling (ruxsat bering). "Xodimlar" varag'i sarlavhalar va Holat ro'yxati bilan tayyor bo'ladi. Keyin jadvalda "HR baza" > "Jadvalni sozlash" menyusi ham paydo bo'ladi.
4. (Ixtiyoriy, Telegram xabari uchun) Project Settings > Script Properties: `TELEGRAM_TOKEN` va `CHAT_ID`.
5. Deploy > New deployment > Web app. Execute as: Me; Who has access: **Anyone**.
6. Olingan URL ni `config.js` dagi `endpoint` ga yozing: `window.XODIM_CONFIG = { endpoint: "https://script.google.com/macros/s/.../exec" };`
7. Kod o'zgarsa, qayta deploy qiling (Manage deployments > Edit > New version).

`endpoint` bo'sh bo'lsa, forma "Forma hali ulanmagan" xabarini ko'rsatadi va hech narsa yubormaydi. Bir xil telefon raqami qayta yuborilsa, jadvaldagi qator yangilanadi (Holat: "Yangilandi"). 

## Anketa maydonlari
1. Shaxsiy ma'lumotlar: F.I.Sh, jinsi, tug'ilgan sana, telefon, Telegram.
2. Yashash joyi va oila: yashash tumani (Toshkent tumanlari yoki "Toshkent viloyati" / "Boshqa viloyat" + tuman/shahar nomi), oilaviy holati (Oilali / Oilasiz), farzandlar (Bor/Yo'q; Bor bo'lsa 1–15 soni), talabalik (Ha/Yo'q; Ha bo'lsa o'qish joyi, kursi — 1–5 yoki Magistratura, ta'lim shakli — Kunduzgi / Kechki / Sirtqi / Masofaviy).
3. Ish joyi: kompaniya (bir yoki ikkala), filial, bo'lim, lavozim, ishga kirgan sana.
4. Ish grafigi: ish kunlari, ish vaqti (yoki smenali), tushlik vaqti; so'ng ma'lumotlarni tekshirish va rozilik.

Qoralama brauzerda saqlanadi (`xodim-anketa-v3`).

## Jadval ustunlari
№, Yuborilgan sana, F.I.Sh, Jinsi, Tug'ilgan sana, Telefon, Telegram, **Yashash tumani, Oilaviy holati, Farzandlar soni, Talaba**, Kompaniya, Filial, Bo'lim, Lavozim, Ishga kirgan sana, Ish kunlari, Ish vaqti, Tushlik vaqti, Grafik izohi, Holat, HR izohi.

Agar jadval eski ustunlar bilan yaratilgan bo'lsa: "Telegram" dan keyin 4 ta yangi ustun (Yashash tumani, Oilaviy holati, Farzandlar soni, Talaba) qo'shing va `setup` ni qayta ishga tushiring (Holat endi 21-, HR izohi 22-ustun).

## Filiallarni tahrirlash
`xodim.js` faylining boshidagi `BRANCHES` massivini o'zgartiring (har bir filial — alohida qator). Oxirgi element "Boshqa (o'zim yozaman)" — uni oxirida qoldiring. Jadvalda filial nomi shu yerdagi matn bilan tushadi.

**Umumiy filiallar ro'yxati (HR Group).** `config.js` dagi `orgEndpoint` to'ldirilgan bo'lsa, forma filiallarni HR Group «Tashkiliy tuzilma > Filiallar» ro'yxatidan oladi (tanlangan kompaniya bo'yicha, ikkalasi tanlansa birlashma; 3 soniya kutadi, 10 daqiqa brauzerda keshlanadi). Javob kelmasa yoki xato bo'lsa — jimgina quyidagi ichki `BRANCHES` ro'yxati ishlatiladi. Tarkibi o'zgargan bo'lsa ham eski qiymatli qoralama qayta tanlanishi mumkin.

## Kompaniyaga maxsus havola
Har bir bo'lim boshlig'i o'z havolasini ulashishi mumkin; kompaniya oldindan tanlanadi va sahifa shu brend ranglariga o'tadi:
- `index.html?k=savod` — Savod O'quv Markazi
- `index.html?k=avtoakbar` — Avto Akbar

## Boshqa joyda joylashtirish
Bu oddiy statik sayt: papkani (`xodim`) istalgan statik hosting'ga nusxalang (GitHub Pages, Cloudflare Pages, Netlify, oddiy hosting va h.k.). Server yoki build kerak emas, barcha yo'llar nisbiy. Faqat Onest shrifti Google Fonts'dan yuklanadi (internet kerak). Sahifa qidiruv tizimlaridan yopilgan (`noindex`). Joylashtirgandan keyin `config.js` dagi `endpoint` to'ldirilganini tekshiring.

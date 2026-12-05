# Vakansiya so'rovi

Savod O'quv Markazi va Avto Akbar filial rahbarlari HR bo'limiga yangi xodim so'rovini yuboradigan 5 qadamli forma (Siz haqingizda, Vakansiya, Talablar, Muddat, Tekshirish). So'rovlar Google Sheet'ga tushadi (Google Apps Script orqali). Papka to'liq mustaqil: boshqa saytga yoki hisobga bog'liq emas.

Havolalar (sahifa qidiruvdan yopiq, menyuga qo'shilmagan):
- https://nmzd.uz/sorov/ — kompaniya formada tanlanadi
- https://nmzd.uz/sorov/?k=savod — Savod O'quv Markazi (oldindan tanlanadi, Savod ranglari)
- https://nmzd.uz/sorov/?k=avtoakbar — Avto Akbar (oldindan tanlanadi, Avto Akbar ranglari)

## Fayllar
- `index.html` — sahifa (5 qadam).
- `sorov.css` — uslublar va brend ranglari (Savod — yashil, Avto Akbar — ko'k, kompaniya tanlanmaguncha neytral).
- `sorov.js` — forma mantig'i; boshida `BR` (zaxira filiallar) va `DEFAULT_CONFIG` (zaxira lavozimlar).
- `config.js` — sozlama: `window.SOROV_CONFIG = { endpoint: "" }`.
- `logos/` — `savod.svg`, `avtoakbar.svg` (oq logotiplar).
- `apps-script/VakansiyaSorovi.gs` — Google Sheet uchun server kodi.

## Google Sheet'ga ulash
1. "HR Group — Vakansiya so'rovlari" jadvalini oching (yo'q bo'lsa, yangi Google Sheet yarating).
2. Extensions > Apps Script ni oching, `apps-script/VakansiyaSorovi.gs` mazmunini qo'ying va saqlang.
3. `setup` funksiyasini bir marta Run qiling (ruxsat bering). "So'rovlar" (Holat ro'yxati, ranglar, "Qolgan kun") va "Sozlamalar" varaqlari tayyor bo'ladi.
4. Deploy > New deployment > Web app. Execute as: Me; Who has access: **Anyone**.
5. Olingan URL ni `config.js` dagi `endpoint` ga yozing: `window.SOROV_CONFIG = { endpoint: "https://script.google.com/macros/s/.../exec" };`
6. (Ixtiyoriy, Telegram xabari uchun) Project Settings > Script Properties: `TG_BOT_TOKEN` va `TG_CHAT_ID`; tekshirish uchun `testTelegram` ni Run qiling.
7. Kod o'zgarsa, qayta deploy qiling: Manage deployments > Edit > New version (URL o'zgarmaydi).

`endpoint` bo'sh bo'lsa, forma ichki ro'yxatlar bilan ochiladi, lekin hech narsa yubormaydi va "endpoint sozlanmagan" xabarini ko'rsatadi.

## Filial va lavozimlarni tahrirlash
HR ro'yxatlarni jadvaldagi "Sozlamalar" varag'ida o'zgartiradi — forma ularni avtomatik oladi, kodni o'zgartirish shart emas. Har bir filial va lavozim alohida qatorda; kompaniya ID (`savod`, `avtoakbar`) o'zgarmasin. Lavozimlar formada tanlash tugmalari sifatida chiqadi, oxirida har doim "Boshqa — qo'lda yozaman" bo'ladi.

**Umumiy filiallar ro'yxati (HR Group).** `config.js` dagi `orgEndpoint` to'ldirilgan bo'lsa, forma filiallarni HR Group «Tashkiliy tuzilma > Filiallar» ro'yxatidan oladi (tanlangan kompaniya bo'yicha; ustuvorlik: HR Group > «Sozlamalar» varag'i > ichki ro'yxat; 3 soniya kutadi, 10 daqiqa brauzerda keshlanadi). Javob kelmasa yoki xato bo'lsa — jimgina «Sozlamalar» varag'idagi yoki ichki ro'yxat. Tarkibi o'zgargan bo'lsa ham eski qiymatli qoralama qayta tanlanishi mumkin.

## Boshqa joyda joylashtirish
Bu oddiy statik sayt: papkani (`sorov`) istalgan statik hosting'ga nusxalang (GitHub Pages, Cloudflare Pages, Netlify, oddiy hosting va h.k.). Server yoki build kerak emas, barcha yo'llar nisbiy. Faqat Onest shrifti Google Fonts'dan yuklanadi (internet kerak). Joylashtirgandan keyin `config.js` dagi `endpoint` to'ldirilganini tekshiring. Topshirishda Google Sheet egaligini ham kompaniya hisobiga o'tkazing (Share > Owner).

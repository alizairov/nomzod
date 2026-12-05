# eNPS so'rovnomasi (Xodimlar so'rovnomasi)

Savod O'quv Markazi va Avto Akbar xodimlari uchun ANONIM so'rovnoma: eNPS (0–10), 24 ta fikr (Likert), muammolar va takliflar. 6 qadam: Siz haqingizda, Asosiy savol, Ish va rahbar, Muhit va o'sish, Muammolar, Tekshirish. Javoblar Google Sheet'ga tushadi (Google Apps Script orqali), "Hisobot" varag'i natijani formulalar bilan o'zi hisoblaydi. Papka to'liq mustaqil: boshqa saytga yoki hisobga bog'liq emas.

Havolalar (sahifa qidiruvdan yopiq, menyuga qo'shilmagan):
- https://nmzd.uz/enps/ — kompaniya formada tanlanadi
- https://nmzd.uz/enps/?k=savod — Savod O'quv Markazi (oldindan tanlanadi, Savod ranglari)
- https://nmzd.uz/enps/?k=avtoakbar — Avto Akbar (oldindan tanlanadi, Avto Akbar ranglari)

## Fayllar
- `index.html` — sahifa (6 qadam).
- `enps.css` — uslublar va brend ranglari (Savod — yashil, Avto Akbar — ko'k, kompaniya tanlanmaguncha neytral); 0–10 shkala va Likert qatorlari shu yerda.
- `enps.js` — forma mantig'i; boshida `BR` (zaxira filiallar), `DEFAULT_CONFIG` (zaxira yo'nalishlar) va `LIKERT` (bayonotlar ro'yxati).
- `config.js` — sozlama: `window.ENPS_CONFIG = { endpoint: "", period: "2026-Q4" };`
- `logos/` — `savod.svg`, `avtoakbar.svg` (oq logotiplar).
- `apps-script/EnpsSorovnoma.gs` — Google Sheet uchun server kodi.

## Google Sheet'ga ulash
Javoblar xodimlar bazasi jadvaliga tushadi: "Savod & Avto Akbar — Xodimlar bazasi" (ID skriptda `SPREADSHEET_ID` da yozilgan). Jadvalda alohida bitta "eNPS" varag'i yaratiladi (hisobot va sozlamalar varaqlari kerak bo'lsa — `setupHisobot` ni Run qiling); mavjud "Xodimlar", "Instruktorlar", "Ustozlar" varaqlariga tegilmaydi.

1. script.google.com > **New project** (ALOHIDA loyiha — jadvalning o'z Apps Script'iga qo'shmang, u yerda Xodimlar.gs bor va ikkala doPost to'qnashadi). Nomi: "HR Group - eNPS".
2. `apps-script/EnpsSorovnoma.gs` mazmunini qo'ying va saqlang. Jadval egasi akkauntida oching.
3. `setup` funksiyasini bir marta Run qiling (ruxsat bering). "eNPS" varag'i tayyor bo'ladi. `setup` ni qayta ishga tushirish ma'lumotni o'chirmaydi: faqat yetishmagani qo'shiladi, "eNPS hisobot" esa qayta yoziladi.
4. Deploy > New deployment > Web app. Execute as: Me; Who has access: **Anyone**.
5. Olingan URL ni `config.js` dagi `endpoint` ga yozing: `window.ENPS_CONFIG = { endpoint: "https://script.google.com/macros/s/.../exec", period: "2026-Q4" };`
6. (Ixtiyoriy, Telegram xabari uchun) Project Settings > Script Properties: `TG_BOT_TOKEN` va `TG_CHAT_ID`; tekshirish uchun `testTelegram` ni Run qiling. Xabar faqat "Yangi javob: Savod o'quv markazi, eNPS 8" ko'rinishida bo'ladi, javob matnlari yuborilmaydi.
7. Kod o'zgarsa, qayta deploy qiling: Manage deployments > Edit > New version (URL o'zgarmaydi).

`endpoint` bo'sh bo'lsa, forma ichki ro'yxatlar bilan ochiladi, lekin hech narsa yubormaydi va "endpoint sozlanmagan" xabarini ko'rsatadi.

## Hisobot varag'i
"Hisobot" formulalar bilan ishlaydi, qo'lda hisoblash shart emas. Tepada B1 da davr tanlanadi (standart: "Sozlamalar" dagi Faol davr). Bloklar: 1) kompaniya bo'yicha eNPS (Promoter/Passiv/Detractor %, Xizmat NPS, 1 yildan keyin qolish, faol qidiruv); 2) har bir bayonot bo'yicha o'rtacha ball va rozilik ulushi (qizil < 3.0, sariq 3.0–3.7, yashil >= 3.8); 3) filial bo'yicha eNPS; 4) "xalaqit beradi" variantlari soni. eNPS = Promoter% − Detractor% (−100 dan +100 gacha; 0 dan yuqori — yaxshi, +30 dan yuqori — juda yaxshi).

## Yangi davr (chorak) boshlash
Har chorakda takrorlanadi: jadvaldagi "Sozlamalar" > B1 ("Faol davr") ni o'zgartiring, masalan `2027-Q1`. Forma yangi davrga o'zi o'tadi (server qiymati `config.js` dagidan ustun), Hisobot ham shu davrni ko'rsatadi, eski davrlarni B1 dan tanlab ko'rish mumkin. Kodga tegish shart emas. Bir qurilmadan o'sha davrda yuborilgan bo'lsa, forma yumshoq ogohlantirish ko'rsatadi (bloklamaydi).

## Filial va yo'nalishlarni tahrirlash
"Sozlamalar" varag'ida o'zgartiring — forma ularni avtomatik oladi. Har bir filial va yo'nalish alohida qatorda; kompaniya ID (`savod`, `avtoakbar`) o'zgarmasin. "Aytmaslikni afzal ko'raman" filiallar oxiriga o'zi qo'shiladi. Filial qo'shsangiz, "Hisobot" dagi filiallar jadvali uchun `setup` ni qayta ishga tushiring.

**Umumiy filiallar ro'yxati (HR Group).** `config.js` dagi `orgEndpoint` to'ldirilgan bo'lsa, forma filiallarni HR Group «Tashkiliy tuzilma > Filiallar» ro'yxatidan oladi (tanlangan kompaniya bo'yicha; ustuvorlik: HR Group > «Sozlamalar» varag'i > ichki ro'yxat; 3 soniya kutadi, 10 daqiqa brauzerda keshlanadi). Javob kelmasa yoki xato bo'lsa — jimgina «Sozlamalar» varag'idagi yoki ichki ro'yxat. Tarkibi o'zgargan bo'lsa ham eski qiymatli qoralama qayta tanlanishi mumkin.

## Anonimlik qoidalari
- Ism, telefon, email, lavozim nomi so'ralmaydi; IP, user-agent, qurilma ma'lumoti yuborilmaydi va saqlanmaydi.
- Vaqt aniq soat bilan emas, faqat sana (yyyy-mm-dd) sifatida saqlanadi (sanani server o'zi qo'yadi).
- Javob ID si tasodifiy (masalan `E-7K3Q9`), ketma-ket raqam emas, va foydalanuvchiga ko'rsatilmaydi.
- 5 kishidan kam guruh (kompaniya, filial, bayonot) natijasi Hisobotda "<5 javob" deb yashirinadi. Natijani jamoaga ko'rsatganda ham shu qoidaga amal qiling, filial + yo'nalish + staj kabi kesimlarni yig'ib, bitta kishini aniqlab bo'ladigan jadval tuzmang.
- "eNPS" varag'i xodimlar bazasi jadvalida turadi — jadvalga kirish huquqi borlarning hammasi uni ko'radi. Kirishni faqat HR rahbari bilan cheklang (Share ro'yxati); kerak bo'lsa varaqni Protect range bilan himoyalang. Google Sheets o'zgarishlar tarixida tahrir vaqti ko'rinishi mumkin, shuning uchun jadvalni qo'lda tahrirlamang.
- Brauzerda (localStorage) qoralama 3 kun saqlanadi va yuborilgach o'chadi; yuborilgandan keyin faqat `enps_done_<davr>` belgisi qoladi (javoblar emas).
- Adolatsizlik (haqorat, bosim) haqidagi javoblar anonim bo'lgani uchun HR yozuvchi bilan bog'lana olmaydi; forma buni foydalanuvchiga aytadi.

## Boshqa joyda joylashtirish
Bu oddiy statik sayt: papkani (`enps`) istalgan statik hosting'ga nusxalang (GitHub Pages, Cloudflare Pages, Netlify, oddiy hosting va h.k.). Server yoki build kerak emas, barcha yo'llar nisbiy. Faqat Onest shrifti Google Fonts'dan yuklanadi (internet kerak). Joylashtirgandan keyin `config.js` dagi `endpoint` to'ldirilganini tekshiring.

## Topshirish
Google Sheet egaligini kompaniya hisobiga o'tkazing (Share > Owner), Apps Script loyihasi ham shu jadvalga bog'langan bo'lib qoladi. Topshirishda: jadval havolasi, deploy qilingan web app URL, "Faol davr" ni yangilash tartibi va anonimlik qoidalari haqida HR ga tushuntiring.

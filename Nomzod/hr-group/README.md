# HR Group — Savod · Avto Akbar HR platformasi

## Bu nima
Savod O'quv Markazi va Avto Akbar HR bo'limi uchun yagona ish platformasi: nomzodlar kanbani, vakansiya so'rovlari, HR vazifalari, xodimlar ro'yxati va ikkita dashboard (PDF eksport bilan). Oddiy HTML/CSS/JS (build yo'q) + Google Apps Script backend. Ma'lumotlar Google Sheets'da turadi.

Sahifa: `https://nmzd.uz/hr-group/` (qidiruv tizimlaridan yashirilgan, `noindex`).

## Papka tuzilmasi
```
hr-group/
  index.html        asosiy sahifa
  app.css           uslublar (Onest shrifti, Savod #047A3A, Avto Akbar #216BF4)
  config.js         endpoint (Apps Script web app URL)
  logos/            ikkala logotip
  js/               util, api, mock (demo), store (ombor va sinxronlash), charts, app, overview, kanban, vacancies, work, dashboard, settings
  apps-script/HRGroup.gs   backend (bitta mustaqil Apps Script loyihasi)
  README.md
```
Butun papkani istalgan statik hostingga ko'chirish yetarli (+ `HRGroup.gs` deploy).

## Ulash (qadamma-qadam)
1. https://script.google.com da **Yangi loyiha** yarating (nom: «HR Group»).
2. `apps-script/HRGroup.gs` mazmunini `Code.gs` ga qo'ying, saqlang.
3. Funksiyalar ro'yxatidan **setup** ni tanlab **Run** bosing, ruxsat bering (Sheets va Drive). Bu:
   - «HR Group — Platforma» jadvalini yaratadi (Foydalanuvchilar, Nomzodlar, Nomzod tarixi, Vazifalar, Xodim holatlari, Vakansiya tarixi, Jurnal);
   - Script Properties'ga `PLATFORMA_SHEET_ID` yozadi (`XODIMLAR_SHEET_ID` va `SOROV_SHEET_ID` hozirgi qiymatlar bilan to'ldiriladi);
   - 3 ta foydalanuvchi yaratadi: `ali` (admin), `hr`, `rekruter`.
4. **Execution log** da chiqqan login/parollarni **darhol saqlab oling** (parol keyin ko'rsatilmaydi). setup qayta ishga tushsa, takroriy foydalanuvchi yaratmaydi. Parolni muharrirdan almashtirish: `setPassword('hr', 'YangiParol123')`.
5. **Deploy > New deployment > Web app**: *Execute as: Me*, *Who has access: Anyone*. Chiqqan `.../exec` URL ni nusxalang.
6. `config.js` ga yozing: `window.HRG_CONFIG = { endpoint: "https://script.google.com/macros/s/.../exec" };`
7. Sahifani oching, `ali` bilan kiring.

Yangilash: kodni o'zgartirib, **Deploy > Manage deployments > Edit (qalam) > Version: New version > Deploy**. URL o'zgarmaydi.

Eslatma: skript egasi (Execute as Me) Xodimlar va So'rovlar jadvallariga kirish huquqiga ega bo'lishi kerak.

## Rollar
| Imkoniyat | admin | hr | rekruter |
|---|---|---|---|
| Kanban, nomzodlar, vakansiyalar (holat, mas'ul, izoh) | + | + | + |
| Rekruting statistikasi | + | + | + |
| Vazifalar | hammasi | hammasi | faqat o'ziga biriktirilgan yoki o'zi yaratgan |
| Xodimlar ro'yxati va holati, Xodimlar statistikasi | + | + | yo'q (serverda ham taqiqlangan) |
| Nomzodni o'chirish | + | + | yo'q (arxivlash mumkin) |
| Foydalanuvchilar, jurnal, Sozlamalar | + | yo'q | yo'q |

Barcha ruxsatlar serverda tekshiriladi, interfeysda esa mos tugmalar yashiriladi.

## Xavfsizlik va ma'lumot
- Parollar tuzlangan SHA-256 bilan saqlanadi, ochiq holda hech qachon yozilmaydi.
- Kirishdan keyin tasodifiy token beriladi (CacheService, **6 soat** — Google cache chegarasi). 5 ta xato urinishdan keyin 15 daqiqa bloklanadi.
- Har bir yozish amali «Jurnal» varag'iga yoziladi.
- **Xodimlar** jadvaliga hech qachon yozilmaydi. **So'rovlar** jadvaliga faqat `Holat`, `Mas'ul HR`, `HR izohi` ustunlari yoziladi (ustunlar sarlavha matni bo'yicha topiladi, tartib o'zgarmaydi).
- Xodimning ish holati (Faol/Ta'tilda/Dekretda/Ishdan ketgan) «Xodim holatlari» varag'ida, telefon bo'yicha saqlanadi.
- Foydalanuvchi kiritgan matn sahifaga xavfsiz (textContent) chiqariladi.

## Tezlik
Platforma tez ishlashi uchun bir nechta kesh qatlami bor. Bilib qo'yish kerak bo'lgan narsalar:
- **Bitta so'rov bilan yuklash.** Kirgandan keyin brauzer `sync` amali orqali hamma ma'lumotni (nomzodlar, vakansiyalar, vazifalar, xodimlar) bir martada oladi. Bo'limlar orasida o'tish endi so'rovsiz, bir zumda.
- **Tezkor ochilish.** Oxirgi yuklangan ma'lumot brauzerning `localStorage`'ida saqlanadi (faqat shu foydalanuvchi uchun, chiqishda va sessiya tugaganda o'chiriladi). Sahifa qayta ochilganda avval shu nusxa ko'rinadi, fonda yangisi yuklanadi. Umumiy kompyuterda ishlaganda albatta «Chiqish» tugmasini bosing.
- **Fonda yangilanish.** Oyna qayta faollashganda (oxirgi yangilanishdan 60 soniya o'tgan bo'lsa) va ochiq turganda har 3 daqiqada ma'lumot o'zi yangilanadi. Yuqori paneldagi yozuv («Yangilanmoqda…» / «Yangilandi 14:32») holatni ko'rsatadi.
- **Saqlash amallari kutdirmaydi.** Kartani sudrash, holat/mas'ul o'zgartirish, vazifa yoki nomzodni saqlash ekranda darhol ko'rinadi, server bilan almashinuv fonda ketadi. Xato bo'lsa o'zgarish qaytariladi va xabar chiqadi.
- **Server keshi (Apps Script).** Platforma jadvallari (nomzodlar, vazifalar, tarix, foydalanuvchilar…) 6 soatgacha keshda turadi va har bir yozuvda avtomatik yangilanadi. **Tashqi jadvallar (So'rovlar, Xodimlar, Sozlamalar) keshi 2 daqiqa**: forma orqali yangi so'rov yoki xodim anketasi tushsa, platformada **2 daqiqagacha kechikib** ko'rinishi mumkin.
- **«Yangilash» tugmasi** (yuqori panelda) keshni chetlab o'tib, hamma ma'lumotni jadvallardan qayta o'qiydi. Jadvalni to'g'ridan-to'g'ri qo'lda tahrirlagan bo'lsangiz ham shu tugmani bosing.
- Foydalanuvchini o'chirish yoki rolini o'zgartirish (Sozlamalar sahifasida) darhol kuchga kiradi. Foydalanuvchilar jadvalini qo'lda tahrirlasangiz, sessiya kamida 15 daqiqada bir marta jadval bilan solishtiriladi.
- Kod yangilanganda (Deploy > Manage deployments > New version) kesh kalitlari o'zgarmagani uchun alohida tozalash shart emas. Muammo bo'lsa «Yangilash» tugmasi yetarli.

## Demo rejimi
`/hr-group/?demo=1` — brauzer ichidagi soxta backend (60 xodim, 8 so'rov, 35 nomzod, 10 vazifa). Rolni tanlab kirasiz, parol shart emas. Hech narsa saqlanmaydi, sahifa yangilansa ma'lumotlar tiklanadi. Demo Apps Script kechikishini taqlid qiladi (har bir so'rov ~1,5 soniya; `&lat=100` bilan o'zgartiriladi), shuning uchun tezkor (optimistik) ishlash ko'rinib turadi. `endpoint` bo'sh bo'lsa, oddiy sahifa «Tizim hali ulanmagan» deb ko'rsatadi.

## PDF eksport
Dashboard sahifalarida «PDF yuklab olish» (A4, ikkala logotip, filtrlar, sana, kim eksport qilgani; diagramma kartalari sahifa chegarasida kesilmaydi). html2pdf.js cdnjs'dan bosilganda yuklanadi; yuklanmasa, brauzerning chop etish oynasi ochiladi (PDF sifatida saqlash mumkin).

## Topshirish (handover) ro'yxati
1. 3 ta jadvalning (Xodimlar, So'rovlar, HR Group — Platforma) egaligini kompaniya Google hisobiga o'tkazing yoki nusxa oling.
2. Yangi hisobda yangi Apps Script loyihasi yarating, `HRGroup.gs` ni qo'ying, Script Properties'da 3 ta jadval ID'sini (`XODIMLAR_SHEET_ID`, `SOROV_SHEET_ID`, `PLATFORMA_SHEET_ID`) yangilang. Anketa va so'rov formalarining skriptlarida ham jadval ID'si bo'lsa, yangilang.
3. Yangi hisob ostida qayta deploy qiling (Execute as Me, Anyone), yangi URL oling.
4. `config.js` dagi `endpoint` ni yangilang.
5. `hr-group/` papkasini kompaniya hostingiga ko'chiring.
6. **Barcha parollarni almashtiring** (Sozlamalar > Parolni tiklash), keraksiz foydalanuvchilarni o'chiring, `ali` o'rniga kompaniya administratorini qo'shing.
7. `nmzd.uz/hr-group/` dan yangi manzilga yo'naltirish (redirect) qo'ying, so'ng eski nusxani o'chiring.
8. Eski Apps Script deploy'ini arxivlang (Manage deployments).

## Ma'lum cheklovlar
- Token muddati 6 soat (CacheService maksimumi).
- Katta jadvallarda (minglab qator) har so'rov butun varaqni o'qiydi; hozirgi hajm uchun yetarli.
- «Yopish muddati» faqat platforma orqali yopilgan so'rovlar uchun hisoblanadi (Vakansiya tarixi).

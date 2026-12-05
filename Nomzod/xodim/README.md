# Xodimlar anketasi

Savod O'quv Markazi va Avto Akbar xodimlari ma'lumotlarini yig'ish uchun 4 qadamli forma (ustoz va avtoinstruktorlar uchun 5 qadam). Javoblar Google Sheet'ga tushadi (Google Apps Script orqali). Papka to'liq mustaqil: boshqa saytga yoki hisobga bog'liq emas.

## Fayllar
- `index.html` — sahifa (qadamlar: shaxsiy ma'lumotlar; yashash joyi va oila; ish joyi; faqat ustoz/avtoinstruktor uchun rol qadami; ish grafigi va tushlik).
- `xodim.css` — uslublar va brend ranglari (Savod — yashil, Avto Akbar — ko'k).
- `xodim.js` — forma mantig'i; boshida `BRANCHES` (filiallar) va `DISTRICTS` (tumanlar) ro'yxatlari.
- `config.js` — sozlama: `window.XODIM_CONFIG = { endpoint: "" }`.
- `logos/` — `savod.svg`, `avtoakbar.svg` (oq logotiplar).
- `apps-script/Xodimlar.gs` — Google Sheet uchun server kodi.

## Google Sheet'ga ulash
1. Yangi Google Sheet yarating (masalan, "Xodimlar bazasi").
2. Extensions > Apps Script ni oching, `apps-script/Xodimlar.gs` mazmunini qo'ying va saqlang.
3. `setup` funksiyasini bir marta Run qiling (ruxsat bering). "Xodimlar", "Ustozlar" va "Instruktorlar" varaqlari sarlavhalar (va Holat ro'yxati) bilan tayyor bo'ladi. Qayta Run qilish xavfsiz, ma'lumot o'chmaydi. Eski "Xodimlar" varag'ida "Lavozim turi" ustuni bo'lmasa, `setup` uni "Lavozim" dan keyin qo'shadi va mavjud qatorlar joyida qoladi (kodni yangilagach `setup` ni bir marta Run qiling va qayta deploy qiling). Keyin jadvalda "HR baza" > "Jadvalni sozlash" menyusi ham paydo bo'ladi.
4. (Ixtiyoriy, Telegram xabari uchun) Project Settings > Script Properties: `TELEGRAM_TOKEN` va `CHAT_ID`.
5. Deploy > New deployment > Web app. Execute as: Me; Who has access: **Anyone**.
6. Olingan URL ni `config.js` dagi `endpoint` ga yozing: `window.XODIM_CONFIG = { endpoint: "https://script.google.com/macros/s/.../exec" };`
7. Kod o'zgarsa, qayta deploy qiling (Manage deployments > Edit > New version).

`endpoint` bo'sh bo'lsa, forma "Forma hali ulanmagan" xabarini ko'rsatadi va hech narsa yubormaydi. Bir xil telefon raqami qayta yuborilsa, jadvaldagi qator yangilanadi (Holat: "Yangilandi"). 

## Anketa maydonlari
1. Shaxsiy ma'lumotlar: F.I.Sh, jinsi, tug'ilgan sana, telefon, Telegram.
2. Yashash joyi va oila: yashash tumani (Toshkent tumanlari yoki "Toshkent viloyati" / "Boshqa viloyat" + tuman/shahar nomi), oilaviy holati (Oilali / Oilasiz), farzandlar (Bor/Yo'q; Bor bo'lsa 1–15 soni), talabalik (Ha/Yo'q; Ha bo'lsa o'qish joyi, kursi — 1–5 yoki Magistratura, ta'lim shakli — Kunduzgi / Kechki / Sirtqi / Masofaviy).
3. Ish joyi: kompaniya (bir yoki ikkala), filial, bo'lim, lavozim, **lavozim turi** (Ustoz (o'qituvchi) / Avtoinstruktor / Boshqa), ishga kirgan sana.
4. Rol qadami (faqat lavozim turi Ustoz yoki Avtoinstruktor bo'lsa, Ish joyidan keyin, Ish grafigidan oldin): "Ustoz ma'lumotlari" (fanlar, ma'lumoti, o'qigan joyi, tugatgan yili; pedagogik tajriba, sertifikatlar, metodika treningi; yosh toifalari, darajalar, guruhlar soni, haftalik soat, dars formati, bandlik turi, boshqa joyda dars berish) yoki "Instruktor ma'lumotlari" (o'qitadigan toifalar, guvohnoma toifalari, haydovchilik staji, instruktorlik tajribasi, guvohnoma/sertifikat, nima o'qitadi, o'qitish tili, o'quv mashinasi). Hujjat raqamlari so'ralmaydi. Boshqa uchun bu qadam yo'q, jami 4 qadam; ustoz/avtoinstruktor uchun jami 5 qadam.
5. Ish grafigi: ish kunlari, ish vaqti (yoki smenali), tushlik vaqti; so'ng ma'lumotlarni tekshirish va rozilik.

Qoralama brauzerda saqlanadi (`xodim-anketa-v4`).

## Varaqlar
- **Xodimlar** — asosiy baza. Ustunlar "Lavozim" dan keyin "Lavozim turi" qo'shilgan (Holat — 22-ustun, HR izohi — 23-ustun).
- **Ustozlar** — lavozim turi "Ustoz" bo'lganlar: F.I.Sh, telefon, kompaniya, filial, fanlar, ma'lumoti, o'qigan joyi va mutaxassisligi, tugatgan yili, pedagogik tajriba, sertifikatlar, metodika treningi, yosh toifalari, darajalar, guruhlar soni, haftalik soat, dars formati, bandlik turi, boshqa joyda dars beradimi.
- **Instruktorlar** — lavozim turi "Avtoinstruktor" bo'lganlar: F.I.Sh, telefon, kompaniya, filial, o'qitadigan toifalar, guvohnoma toifalari, haydovchilik staji, instruktorlik tajribasi, guvohnoma/sertifikat, nima o'qitadi, o'qitish tili, o'quv mashinasi.

Ikkala rol varag'i ham `setup` bilan yoki mos anketa birinchi kelganda avtomatik yaratiladi. Telefon bo'yicha takror yuborilsa, o'sha varaqdagi qator yangilanadi. Lavozim turi keyin "Boshqa" ga o'zgarsa, rol varaqlaridagi eski qatorlar o'chirilmaydi. Server rol maydonlarini ham tekshiradi (majburiylari, ruxsat etilgan qiymatlar, son oraliqlari).

## Yuboriladigan parametrlar (rol uchun)
`roleType` (Ustoz / Avtoinstruktor / Boshqa) har doim yuboriladi. Faqat tanlangan rolning to'plami yuboriladi:
- Ustoz: `t_subjects`, `t_education`, `t_studyPlace`, `t_gradYear`, `t_experience`, `t_certs`, `t_methodTraining`, `t_ageGroups`, `t_levels`, `t_groups`, `t_weeklyHours`, `t_format`, `t_employment`, `t_otherJob`.
- Avtoinstruktor: `i_teachCats`, `i_licenseCats`, `i_driveExp`, `i_instrExp`, `i_cert`, `i_teaches`, `i_langs`, `i_car`.
Ko'p tanlovli maydonlar vergul bilan ajratilgan ro'yxat ko'rinishida; "Boshqa" tanlansa, uning o'rniga foydalanuvchi yozgan matn yuboriladi.

## Jadval ustunlari
№, Yuborilgan sana, F.I.Sh, Jinsi, Tug'ilgan sana, Telefon, Telegram, **Yashash tumani, Oilaviy holati, Farzandlar soni, Talaba**, Kompaniya, Filial, Bo'lim, Lavozim, Ishga kirgan sana, Ish kunlari, Ish vaqti, Tushlik vaqti, Grafik izohi, Holat, HR izohi.

Agar jadval eski ustunlar bilan yaratilgan bo'lsa: "Telegram" dan keyin 4 ta yangi ustun (Yashash tumani, Oilaviy holati, Farzandlar soni, Talaba) qo'shing va `setup` ni qayta ishga tushiring (Holat endi 21-, HR izohi 22-ustun).

## Filiallarni tahrirlash
`xodim.js` faylining boshidagi `BRANCHES` massivini o'zgartiring (har bir filial — alohida qator). Oxirgi element "Boshqa (o'zim yozaman)" — uni oxirida qoldiring. Jadvalda filial nomi shu yerdagi matn bilan tushadi.

## Kompaniyaga maxsus havola
Har bir bo'lim boshlig'i o'z havolasini ulashishi mumkin; kompaniya oldindan tanlanadi va sahifa shu brend ranglariga o'tadi:
- `index.html?k=savod` — Savod O'quv Markazi
- `index.html?k=avtoakbar` — Avto Akbar

## Boshqa joyda joylashtirish
Bu oddiy statik sayt: papkani (`xodim`) istalgan statik hosting'ga nusxalang (GitHub Pages, Cloudflare Pages, Netlify, oddiy hosting va h.k.). Server yoki build kerak emas, barcha yo'llar nisbiy. Faqat Onest shrifti Google Fonts'dan yuklanadi (internet kerak). Sahifa qidiruv tizimlaridan yopilgan (`noindex`). Joylashtirgandan keyin `config.js` dagi `endpoint` to'ldirilganini tekshiring.

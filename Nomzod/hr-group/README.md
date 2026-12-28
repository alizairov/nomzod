# HR Group — Savod · Avto Akbar HR platformasi

## Bu nima
Savod O'quv Markazi va Avto Akbar HR bo'limi uchun yagona ish platformasi: nomzodlar kanbani, vakansiya so'rovlari, HR vazifalari, xodimlar ro'yxati, yangi xodimlar uchun Onboarding moduli va ikkita dashboard (PDF eksport bilan). Oddiy HTML/CSS/JS (build yo'q) + Google Apps Script backend. Ma'lumotlar Google Sheets'da turadi.

Sahifa: `https://nmzd.uz/hr-group/` (qidiruv tizimlaridan yashirilgan, `noindex`).

## Papka tuzilmasi
```
hr-group/
  index.html        asosiy sahifa
  app.css           uslublar (Onest shrifti, Savod #047A3A, Avto Akbar #216BF4)
  config.js         endpoint (Apps Script web app URL)
  logos/            ikkala logotip
  js/               util, api, ob-seed + loyiha-seed + mock (demo), store (ombor va sinxronlash), charts, app, overview, ai, nomzod (oyna), suhbat, kanban, vacancies, work, dashboard, enps, rahbar, onboarding, shartnoma, settings
  xodim/            xodimning ochiq sahifasi (Onboarding): index.html, xodim.js, xodim.css
  apps-script/HRGroup.gs   backend (bitta mustaqil Apps Script loyihasi)
  apps-script/make-ob-seed.js   js/ob-seed.js ni HRGroup.gs dagi boshlang'ich ma'lumotdan qayta yaratadi (faqat dasturchi uchun)
  apps-script/make-loyiha-seed.js   js/loyiha-seed.js ni HRGroup.gs dagi loyihaSeedData_() dan qayta yaratadi (faqat dasturchi uchun)
  apps-script/make-org-seed.js   js/org-seed.js ni HRGroup.gs dagi orgSeedData_() dan qayta yaratadi (faqat dasturchi uchun)
  apps-script/loyiha-seed.json   Shartnoma ishlari manba ro'yxati (HRGroup.gs dagi loyihaSeedData_() shundan olingan)
  README.md
```
Butun papkani istalgan statik hostingga ko'chirish yetarli (+ `HRGroup.gs` deploy).

## Ulash (qadamma-qadam)
1. https://script.google.com da **Yangi loyiha** yarating (nom: «HR Group»).
2. `apps-script/HRGroup.gs` mazmunini `Code.gs` ga qo'ying, saqlang.
3. Funksiyalar ro'yxatidan **setup** ni tanlab **Run** bosing, ruxsat bering (Sheets va Drive). Bu:
   - «HR Group — Platforma» jadvalini yaratadi (Foydalanuvchilar, Nomzodlar, Nomzod tarixi, Vazifalar, Xodim holatlari, Vakansiya tarixi, Jurnal va 6 ta Onboarding varag'i, shablonlar va testlar bilan);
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
| AI analiz: o'z Claude'ini ulash va nomzodni tahlil qildirish (`kanban.ai`) | + | + | + |
| Vakansiya so'rovini o'chirish (`vak.delete`; nusxasi «O'chirilgan so'rovlar» varag'ida qoladi) | + | yo'q | yo'q |
| Onboarding (rejalar, shablonlar, testlar) | + | + | yo'q (serverda ham taqiqlangan) |
| Onboardingni o'chirish | + | yo'q | yo'q |
| Foydalanuvchilar, jurnal, Sozlamalar | + | yo'q | yo'q |

Barcha ruxsatlar serverda tekshiriladi, interfeysda esa mos tugmalar yashiriladi. Yuqoridagi jadval **standart** ruxsatlar; ularni administrator **Huquqlar** sahifasida o'zgartira oladi (quyida).

## Nomzod oynasi va suhbatni baholash
Kanbanda (yoki vakansiya panelida) nomzod bosilsa, ekran o'rtasida oyna ochiladi (telefonda to'liq ekran; Escape yoki fonni bosish yopadi). Sarlavhada F.I.Sh, ID, kompaniya, filial, lavozim, bosqich, AI bali, suhbat bali va aloqa tugmalari; ostida bo'limlar (klaviaturada ←/→):
- **Asosiy** — bosqichga o'tkazish, nomzod formasi, rezyume yuklash; pastda Saqlash, Arxivga olish, O'chirish.
- **AI analiz** — holat qatori va to'liq ochiq hisobot (suhbat savollarisiz).
- **Suhbat** — savollar bo'yicha baholash. Boshlang'ich savollar oxirgi AI hisobotdan olinadi; har bandga 1–5 baho (qayta bosilsa bekor) va izoh, o'z savolini qo'shish mumkin (eng ko'pi 40). Ball = baholangan bandlar o'rtachasi / 5 × 100. Yakunda xulosa (tavsiya / o'ylab ko'rish / tavsiya etilmaydi) va umumiy izoh. Saqlangach bandlar baholashda qotadi; hisobot yangilansa «AI savollarini yangilash» chiqadi. Har foydalanuvchi o'z baholashini yuritadi, boshqalarniki faqat o'qiladi; sarlavha va kanban kartasidagi («S 80») ball — hamma baholovchilar o'rtachasi. Saqlanmagan baholash sahifa yangilanguncha yodda turadi.
- **Tarix** — izohlar va tarix (saqlangan baholash ham yoziladi).

**Jadval:** «Nomzod suhbatlari» (`id, nomzod_id, login, ism, yaratilgan, yangilangan, bandlar (JSON), xulosa, izoh, ball`), birinchi murojaatda o'zi yaratiladi (qo'lda funksiya ishga tushirish shart emas; `HRGroup.gs` ning yangi versiyasi deploy qilinsa kifoya). **Amallar:** `candint.list` (`kanban.view`), `candint.save` (`kanban.edit`; kompaniyaga biriktirilgan hisob yozolmaydi); `sync` javobida yengil `candint` ro'yxati. Nomzod o'chirilsa, baholashlari ham o'chadi.

## Huquqlar (profillar va ruxsatlar)
Administrator uchun **Tizim > Huquqlar** sahifasi (Sozlamalardan ham ochiladi): ustunlar — profillar (Administrator, HR mutaxassisi, Rekruter va o'zingiz qo'shganlar), qatorlar — ruxsatlar (bo'limlar bo'yicha guruhlangan). Katakchani belgilab **Saqlash** bosiladi.
- **Administrator** ustuni doim to'liq va qulflangan. **Tizim** qatorlari (Sozlamalar, Jurnal, Huquqlar) faqat administrator uchun.
- «Tahrirlash», «o'chirish», «hammasini ko'rish», «eksport» ruxsati tegishli «ko'rish»ni ham o'z ichiga oladi (belgilasangiz «ko'rish» o'zi belgilanadi; «ko'rish»ni olib tashlasangiz bog'liqlari ham olinadi). Server ham shu qoidani majburan qo'llaydi.
- **+ Profil qo'shish** — yangi profil (masalan «Rahbar»); faqat «Bosh sahifa» belgilangan holda boshlanadi. Profil nomini o'zgartirish mumkin (o'rnatilgan HR/Rekruter nomi ham). Qo'shilgan profilni o'chirish uchun unda faol foydalanuvchi bo'lmasligi kerak; o'rnatilgan profillar o'chirilmaydi. Qo'shilgan profillar Sozlamalardagi «Rol» ro'yxatida paydo bo'ladi.
- **Standartga qaytarish** — HR va Rekruter boshlang'ich ruxsat/nomlariga qaytadi; qo'shilgan profillarda faqat «Bosh sahifa» qoladi.
- Sozlama «Huquqlar» varag'ida saqlanadi (profil, nomi, ruxsatlar, ...). Varaq **birinchi murojaatda o'zi yaratiladi** (qo'lda sozlash shart emas); bo'sh bo'lsa standart ruxsatlar ishlaydi. Varaqni qo'lda tahrirlamang: kesh (6 soat) eskirgan bo'lishi mumkin, tahrirni Huquqlar sahifasidan qiling.
- Server ruxsatni **har so'rovda** joriy sozlamadan oladi, shuning uchun o'zgarish saqlangach darhol amal qiladi; foydalanuvchining menyusi esa keyingi yangilanishda (≈1–3 daqiqa yoki «Yangilash») o'zgaradi.
- Vazifalar: «Barcha xodimlarning vazifalarini ko'rish» (`task.all`) bo'lmasa, foydalanuvchi faqat o'ziga biriktirilgan yoki o'zi yaratgan vazifalarni ko'radi va tahrirlaydi.
- Eslatma: «Xodimlar statistikasi» (`stat.emp`) diagrammalari xodimlar ma'lumotidan hisoblanadi, shuning uchun bu ruxsat serverdan xodimlar ma'lumotini ham olishga imkon beradi; shaxsiy ma'lumotlarni ko'rsatmaslik uchun `stat.emp`ni faqat ishonchli profillarga bering. Xuddi shunday «Rekruting statistikasi» nomzodlar va vakansiyalar ma'lumotini olishga imkon beradi.
- Demo (`?demo=1`): hamma amallar brauzer ichida ishlaydi; qo'shgan profil va foydalanuvchilar bilan kirish ekranidan kirib sinab ko'rish mumkin (sahifa yangilansa demo ma'lumot qayta boshlanadi).

## Xavfsizlik va ma'lumot
- Parollar tuzlangan SHA-256 bilan saqlanadi, ochiq holda hech qachon yozilmaydi.
- Kirishdan keyin tasodifiy token beriladi (CacheService, **6 soat** — Google cache chegarasi). 5 ta xato urinishdan keyin 15 daqiqa bloklanadi.
- Har bir yozish amali «Jurnal» varag'iga yoziladi.
- **Xodimlar** jadvaliga hech qachon yozilmaydi. **So'rovlar** jadvaliga faqat `Holat`, `Mas'ul HR`, `HR izohi` ustunlari yoziladi (ustunlar sarlavha matni bo'yicha topiladi, tartib o'zgarmaydi).
- Xodimning ish holati (Faol/Ta'tilda/Dekretda/Ishdan ketgan) «Xodim holatlari» varag'ida, telefon bo'yicha saqlanadi.
- Foydalanuvchi kiritgan matn sahifaga xavfsiz (textContent) chiqariladi.

## Onboarding moduli
Yangi xodimning moslashuv va sinov muddatini boshqaradi: **Avto Akbar** (Sotuv menejeri, Filial menejeri, Instruktor) va **Savod** (Arab tili, Hamshiralik o'qituvchisi, Administrator) uchun tayyor shablonlar bor. Menyu: **HR ish muhiti > Onboarding** (faqat admin va hr).

**Jonli loyihada bir marta ishga tushiring.** Mavjud jadvalga yangi varaqlar qo'shiladi, hech narsa o'chmaydi yoki o'zgarmaydi:
1. `HRGroup.gs` ning yangi kodini Apps Script'ga qo'ying, saqlang.
2. Funksiyalar ro'yxatidan **setupOnboarding** ni tanlab **Run** bosing. U 6 ta varaq yaratadi (quyida) va shablonlar bilan testlarni, faqat ular bo'sh bo'lsa, to'ldiradi (qayta ishga tushirish xavfsiz). Yangi o'rnatishda buni `setup()` o'zi qiladi.
3. **Deploy > Manage deployments > Edit (qalam) > Version: New version > Deploy.** URL o'zgarmaydi.
4. `hr-group/` papkasini (yangi `xodim/` papkasi bilan) hostingga yuklang. Sahifada «Yangilash» tugmasini bosing.

**Yangi varaqlar** («HR Group — Platforma» jadvalida):
| Varaq | Mazmuni |
|---|---|
| Onboarding shablonlar | `id, kompaniya, lavozim, nomi, sinov_kun, faol, yaratilgan` |
| Onboarding shablon vazifalar | `id, shablon_id, bosqich (0–4), tartib, nomi, tavsif, masul (HR/Rahbar/Mentor/Xodim), kun, yopilish (belgi/test/mentor), material_url, test_id` |
| Onboarding rejalar | `id, nomzod_id, ism, telefon, kompaniya, lavozim, shablon_id, mentor, boshlanish, sinov_tugash, holat (Jarayonda/Yakunlandi/Uzaytirildi/Xayrlashildi), token, qaror_izoh, yaratgan, yaratilgan` |
| Onboarding topshiriqlar | har bir reja uchun shablondan nusxa: `…, muddat (boshlanish + kun), holat (Kutilmoqda/Bajarildi), bajarildi_sana, kim, ball, urinish, izoh` |
| Onboarding testlar | `id, nomi, otish_bali (%), vaqt_daqiqa, max_urinish, savollar (JSON: [{q, options, correct}])` |
| Onboarding fikrlar | `id, reja_id, turi (mentor/baholash/sorovnoma), muallif, sana, ball (1–5), matn` |

Bosqichlar: 0 «Ishga kelishdan oldin», 1 «Birinchi kun», 2 «Birinchi hafta», 3 «Mustaqil ish», 4 «Sinov yakuni».

**Ish tartibi**
- **Boshlash:** Onboarding sahifasida «Yangi onboarding» yoki kanbanda nomzodni «Ishga qabul qilindi» ga o'tkazgach chiqadigan «Onboarding boshlansinmi?» oynasi (admin/hr). Reja shablon vazifalaridan nusxa oladi; muddat = boshlanish + `kun`; sinov tugashi = boshlanish + shablon `sinov_kun`.
- **Reja:** ro'yxatda progress, kechikkan vazifalar, kun X / sinov muddati. Reja ichida vazifalarni belgilash, fikr/baho qo'shish, yakuniy qaror (Yakunlandi = sinovdan o'tdi / Uzaytirildi / Xayrlashildi). Onboardingni faqat admin o'chiradi.
- **Shablonlar va testlar:** sahifadagi «Shablonlar» va «Testlar» tugmalari. Shablonni o'zgartirish faqat yangi onboardinglarga ta'sir qiladi. Shablon bo'yicha reja bor bo'lsa o'chirib bo'lmaydi (faolsizlantiring); shablon vazifasida ishlatilgan testni o'chirib bo'lmaydi.

**Xodim sahifasi va havola (login yo'q).** Har bir rejaning o'z tasodifiy tokeni bor (32 ta hex belgi). Havola: `…/hr-group/xodim/?t=TOKEN` (qidiruv tizimlaridan yashirilgan). Tokenni bilgan kishi **faqat shu rejani** ko'radi.
- Havolani reja ichidagi «Nusxalash» bilan olib xodimga yuboring. «Havolani yangilash» eski havolani darhol o'chiradi. Holat **Xayrlashildi** bo'lsa, havola ishlamaydi.
- Xodim: o'z topshiriqlarini ko'radi, «Bajardim» bilan faqat o'zining oddiy (belgi) topshiriqlarini yopadi; test topshiradi; 7-kundan keyin so'rovnoma yuboradi. Mentor/rahbar/HR topshiriqlarini faqat HR belgilaydi.
- **Test serverda tekshiriladi:** savollar to'g'ri javobsiz yuboriladi; boshlanish vaqti serverda saqlanadi, vaqt chegarasi (+60 soniya imtiyoz) va urinishlar soni serverda tekshiriladi; xodimga faqat ball va o'tdi/o'tmadi qaytadi. Urinish topshirilganda hisoblanadi; boshlangan test sahifa yopilsa ham vaqt davom etadi. Jadvalda eng yaxshi ball saqlanadi. O'tish balidan keyin topshiriq avtomatik «Bajarildi» bo'ladi.
- Ochiq amallar cheklangan: havola uchun daqiqasiga 60 so'rov, noma'lum havolalarga urinishlar jami 10 daqiqada 300 tagacha (CacheService). Ochiq amallar Jurnal'ga `login` bo'sh holda yoziladi.

Demo rejimida (`?demo=1`) 3 ta namunaviy onboarding bor. Xodim sahifasini demo ko'rish: `/hr-group/xodim/?t=demo` (yoki `t=demo-instruktor`, `t=demo-arabtili`), tarmoqsiz. Demo ma'lumot `js/ob-seed.js` da; u `HRGroup.gs` dagi `obSeedData_()` dan `node apps-script/make-ob-seed.js` bilan yaratiladi. Onboarding 2.0 demo: Avto Akbar `?t=demo`; Savod call centre `?t=demo-savod`, Savod administrator `?t=demo-savod-admin` (parol: 123456).

## Onboarding 2.0

Yangi xodim uchun kunlik reja, nazorat testlari va HR kuzatuvi. Eski onboarding (shablon + topshiriqlar + havola tokeni) ishlashda davom etadi: kunlik reja bo'lmagan rejalar `xodim/eski.js` orqali eski sahifada ochiladi.

**Jadvallar** (`setupOnboarding2()` yaratadi): `obkont` (kontent), `obkun` (kunlik reja), `obnaz` (nazorat sozlamalari; `kun=0` + `shablon_id='kompaniya:avto|savod'` qatori — qo'ng'iroq chek-listi), `obprog` (xodim progressi), `obnat` (nazorat natijalari). `obplan` ga ustunlar qo'shildi: bolim, filial, parol_hash, salt, bosqich, texnik_ochiq, oxirgi_kirish.

**Amallar.** Xodim (ommaviy, token bilan): `obLogin, obLogout, obMe, obOrientDone, obTaskTick, obKontSeen, obDayTestStart/Submit, obNazTestStart/Submit`. HR: `obMove, obSetPassword, obNazOpen, obNazGrade, obTexnikOpen` (ob.edit); `obNote, obAudioUpload, obAiAnalyze` (ob.edit yoki ob.izoh); `obKont*, obKun*, obNaz*` Save/Delete (ob.baza).

**Xavfsizlik.** Parol hash+salt serverda qoladi; nazorat savollarining to'g'ri javoblari va tanlangan savollar brauzerga yuborilmaydi; kirish: telefon + 6 xonali parol, sessiya tokeni `obs_…`; qabul qilingan xodim faqat o'qiydi, rad etilganning kirishi yopiladi.

**Deploy tartibi.** 1) HRGroup.gs ni yangilab, yangi versiya deploy qiling. 2) Editorda `setupOnboarding2()` ni bir marta ishga tushiring (idempotent: jadvallar, boshlang'ich kontent, testlar, kunlar). 3) `authorizeOnboarding2()` ni ishga tushirib, Drive/UrlFetch ruxsatlarini bering. 4) Script Properties: `GEMINI_API_KEY` (AI tahlil uchun), ixtiyoriy `GEMINI_MODEL`, `OB_AUDIO_FOLDER_ID`. 5) Frontend (`?v=27`) ni joylang. 6) **Savod:** editorda `ob3UpdateSavod()` ni bir marta ishga tushiring — Savod call centre (TP-0007, shablon yo'q bo'lsa yaratiladi) va administrator (TP-0006) kontenti, kunlari, testlari va nazorat sozlamalarini yozadi (upsert: HR tahrirlagan kontentga tegilmaydi; qayta ishga tushirish xavfsiz). `setupOnboarding2()` ham Savod seed'ini faqat yo'q id lar bo'yicha qo'shadi. Kontent `shablon_id` bo'yicha ajratiladi: bo'sh — kompaniyaning hamma shablonlari, TP-0007 — faqat call centre, TP-0006 — faqat administrator.

**Yozma javobli vazifalar, belgilar navbati, «Orqaga».** Kunlik reja vazifasida `javob: true` bo'lsa (Onboarding bazasi > Kunlik reja > «Yozma javob»), xodim belgi o'rniga matn (kamida 10 belgi) yozib «Javobni saqlash» ni bosadi; matn `obprog.qoshimcha` da `{"javob":"…"}` ko'rinishida saqlanadi va HR uchun xodim kartasi > Progress da vazifa ostida ko'rinadi. Xodim sahifasida belgilar darrov o'zgaradi va serverga ketma-ket (navbat bilan) yuboriladi; «Kun testini boshlash» navbat bo'shaguncha kutadi, xato bo'lsa faqat o'sha belgi qaytariladi. Material yoki bo'lim kun sahifasidan ochilsa, «Orqaga» tugmasi shu kunga qaytaradi («N-kunga qaytish»); sahifa yangilansa oddiy xatti-harakatga qaytadi. «Orientation» bo'limi foydalanuvchiga «Kirish qismi» deb ko'rsatiladi (ichki kalit o'zgarmagan).

**Cheklovlar.** Kun testlarida to'g'ri javob ko'rsatiladi (bank bilan bir xil test nazoratda ishlatilsa, bank oshkor bo'lishi mumkin). Zapis fayllari shaxsiy Drive papkasida: havolani faqat skript egasi/papkaga ruxsatli akkaunt ochadi. Bitrix banki va ayrim kontent matnlari "HR to'ldiradi" deb belgilangan.

## Shartnoma ishlari moduli
Admin va HR uchun («HR ish muhiti» → **Shartnoma ishlari**). Shartnoma 1-ilovasidagi kelishilgan ishlar ro'yxati: 4 bosqich + butun muddat (M) bandlari, jami 55 ta ish. Har bir ish uchun: «Bajarildi, qachonki» (DoD) mezoni va isbot. Belgi qo'yilganda holat `bajarildi`, sana va bajargan login saqlanadi.
- Umumiy va bosqichlar bo'yicha progress; «Loyiha boshlangan sana» kiritilsa, bosqichlarning kalendar sanalari chiqadi va bosqich muddati o'tgan, lekin bajarilmagan ishlarda qizil «Muddati o'tgan» belgisi paydo bo'ladi.
- Tahrirlash (panel): raqam, bosqich, guruh, ish, DoD, isbot, isbot havolasi, holat (Yangi / Jarayonda / Bajarildi), mas'ul, izoh; «Ish qo'shish» va o'chirish (tasdiq bilan).
- Filtr: Hammasi / Bajarilmagan / Bajarildi + qidiruv. «PDF yuklab olish» joriy filtr bo'yicha A4 hujjat yaratadi (har bosqich uchun jadval; qatorlar sahifa chegarasida bo'linmaydi). Kompaniya filtri bu bo'limga ta'sir qilmaydi.
- Amallar: `loyihaSave`, `loyihaToggle`, `loyihaDelete`, `loyihaSettings` (faqat admin/hr). Varaqlar: «Shartnoma ishlari», «Loyiha sozlamalari». Ro'yxat `sync` javobiga faqat admin/hr uchun qo'shiladi (`loyiha`, `loyihaSet`).
- **Mavjud o'rnatishda: `HRGroup.gs` ni yangilab, bir marta `setupLoyiha()` ni ishga tushiring** (muharrirda funksiyani tanlab **Run**), keyin **Deploy → Manage deployments → Edit → New version**. U ikkala varaqni yaratadi va ishlar ro'yxatini, faqat varaq bo'sh bo'lsa, yozadi (qayta ishga tushirish xavfsiz). Yangi o'rnatishda `setup()` buni o'zi qiladi.
- Demo (`?demo=1`): to'liq ishlaydi (boshlang'ich ma'lumot `js/loyiha-seed.js`; ro'yxat o'zgarsa `node apps-script/make-loyiha-seed.js`). Bosqich nomlari va kun oraliqlari hozircha kodda (seed), sahifadan tahrirlanmaydi.

## Tashkiliy tuzilma moduli
Menyu: **HR ish muhiti > Tashkiliy tuzilma** (`org.view`). 6 ta ichki bo'lim: **Org sxema** (daraxt, rangli bo'limlar, band/shtat/bo'sh, yig'ish-yoyish, kattalashtirish va sudrab surish, PNG/PDF; «Tahrirlash rejimi»da kartani boshqa kartaga sudrab bo'ysunuvchi qilish, «+» quyi lavozim, «×» o'chirish), **Bo'limlar** (ichma-ich), **Lavozimlar** (qidiruv, bo'lim/filial/«faqat bo'sh» filtri, to'liq karta formasi), **Yo'riqnomalar** (versiyalar, matn yoki fayl, tasdiqlash, rasmiy A4/PDF), **Shtat jadvali** (KPI, bo'limlar bo'yicha jami, CSV va PDF), **Filiallar**.
- **Varaqlar** («HR Group — Platforma»; birinchi murojaatda o'zi yaratiladi): `Filiallar` (id, kompaniya*, nomi, manzil, faol, tartib, **kompaniyalar, turi, muqobil_nomlar, izoh**; eski `kompaniya` ustuni saqlanadi, lekin endi o'qilmaydi), `Bo'limlar` (id, kompaniya, nomi, ota_id, rahbar_lavozim_id, rang, tartib, izoh, **yonalish**), `Lavozimlar` (id, kompaniya, bolim_id, nomi, bosh_lavozim_id, shtat, toifa, grade, maosh_min, maosh_max, filial_ids, talablar, vazifalar, kpi, ish_tartibi, onboarding_shablon_id, tartib, x, y, faol), `Yo'riqnomalar` (id, lavozim_id, versiya, turi, havola, matn, holat, tasdiqlagan, tasdiq_sana, yaratgan, yaratilgan). Kompaniya kaliti boshqa modullardagidek `avto` | `savod`.
- **Bir vaqtda bitta kompaniya:** modul sarlavhasidagi «Savod» / «Avto Akbar» tugmalari bilan almashtiriladi. Umumiy filtr «Hammasi» bo'lsa — oxirgi tanlangan kompaniya (brauzerda eslab qolinadi), u ham yo'q bo'lsa Avto Akbar. Sxema, Bo'limlar, Lavozimlar, Yo'riqnomalar va Shtat faqat shu kompaniyani ko'rsatadi; **Filiallar** esa umumiy ro'yxat bo'lib, kompaniya almashtirgichiga bog'liq emas.
- **Umumiy (ikkala kompaniyaga xizmat qiladigan) bo'lim va lavozimlar:** `kompaniya` ustuni vergul bilan ro'yxat bo'lishi mumkin (`savod,avto`); bitta qiymat avvalgidek ishlaydi (orqaga mos, yangi ustun yo'q). Yaratishda «Ikkala kompaniya (umumiy)» tanlanadi, keyin o'zgartirib bo'lmaydi. `bosh_lavozim_id` (lavozim) va `ota_id` (bo'lim) ham vergulli ro'yxat: har kompaniya uchun bittadan boshliq — masalan, umumiy «HR menejeri» Savodda «Direktor»ga, Avto Akbarda boshqa «Direktor»ga bo'ysunadi; «Rekruter» → «HR menejeri» (umumiy → umumiy, bitta id). Serverda: aylana tekshiruvi har kompaniya zanjirida; lavozimning bo'limi lavozimning barcha kompaniyalarini qamrashi kerak; nom takrorlanishi — kompaniyalar kesishsa; filial/onboarding shabloni — lavozim kompaniyalaridan birida bo'lsa bo'ladi. Javobda: `kompaniya` = kalit yoki `umumiy`, `kompaniyalar`, `umumiy`, `bosh_map` / `ota_map` ({savod, avto}). Har kompaniya sxemasi/ro'yxati/shtatida umumiy elementlar «Umumiy» belgisi bilan chiqadi; band umumiy lavozimda xodim bir marta sanaladi; Rahbar kabinetida umumiy lavozim har kompaniya blokida to'liq shtat bilan, «jami»da bir marta hisoblanadi. Sxemada sudrab ko'chirish `kompaniya` yuboradi: umumiy lavozimda faqat shu kompaniyadagi boshliq almashadi. Boshlang'ich tuzilmada HR bo'limi (HR menejeri, Rekruter) umumiy.
- **Yo'nalish (`yonalish`):** bo'limda majburiy tanlov — `rahbariyat` | `front` | `back`. Sxema tepada Rahbariyat qatori va ostida yonma-yon «Front-office» / «Back-office» zonalari (har birida shtat / band / bo'sh jami). Bo'limlar yo'nalish bo'yicha guruhlanadi; Shtat — yo'nalish, so'ng bo'lim bo'yicha (oraliq jamilar bilan); Lavozimlar'da yo'nalish filtri bor. Lavozim yo'nalishni bo'limidan oladi. Migratsiya (nom bo'yicha): «Rahbariyat» — rahbariyat; «Sotuv bo'limi», «O'quv bo'limi», «Filiallar boshqaruvi» — front; qolgani — back. Qo'lda tanlangan qiymat hech qachon o'zgartirilmaydi.
- **Filiallar — umumiy tahrirlanadigan ro'yxat:** maydonlar: id, nomi, kompaniyalar (savod / avto — bir yoki ikkalasi), turi (`filial` | `bosh_ofis` | `avtodrom` | `boshqa`), manzil, muqobil_nomlar, faol, tartib, izoh. Jadval + tahrirlash paneli, tezkor kompaniya katakchalari, qidiruv, filtr (Hammasi / Faqat Savod / Faqat Avto Akbar / Ikkalasida / Faolsiz), ▲▼ tartib (`orgReorderFilial`) va ishlatilish soni (lavozim, xodim, nomzod, vakansiya so'rovi). O'chirish faqat birorta lavozim ishlatmasa mumkin, aks holda «Faolsizlantirish» taklif qilinadi. Nom o'zgartirilsa, eski nom serverda avtomatik `muqobil_nomlar`ga qo'shiladi. Kompaniyalar bo'sh bo'lmasligi, nom (resolver bo'yicha) yagonaligi va `turi` serverda tekshiriladi. Ro'yxatning kompaniyaga tegishliligi taxminiy bo'lgani uchun ogohlantirish chiqadi — tekshirib bo'lgach **«Tekshirildi»** (`orgFilialCheck`, `org.edit`) bosiladi (bayroq: `org_filial_tekshirildi`).
- **Resolver (yagona qoida):** `HRG.filial.resolve` (brauzer, `js/filial.js`) va `orgFilialResolve_` (server) bir xil ishlaydi: kichik harf, ' belgilari bir xil, ortiqcha bo'shliqlar olinadi, «filiali» so'zi e'tiborga olinmaydi; filial nomi yoki istalgan muqobil nomi bilan **to'liq** mos kelsa topiladi (nom muqobildan ustun). Topilsa — asosiy nom ko'rsatiladi, topilmasa — kiritilgan matn o'zgarishsiz. Nomzod, vakansiya, xodim va eNPS chiqishlari, filtrlar, dashboardlar va org «band» hisobi shu resolver orqali ishlaydi. Nomzod formasida filial — kompaniyaning faol filiallari ro'yxati + «Boshqa» (qo'lda), saqlanadigan qiymat — filial NOMI.
- **Filial modeli:** `filial_ids` — vergul bilan ajratilgan bir nechta filial ID (bitta filial menejeri bir nechta filialni boshqarishi mumkin). Bo'sh = «barcha filiallar / markaziy».
- **Band (egallangan) o'rin:** serverda Xodimlar jadvalidan (faqat o'qiladi) kompaniya + lavozim nomi (katta-kichik harf va bo'shliqsiz solishtirish) bo'yicha hisoblanadi; «Ishdan ketgan» hisobga olinmaydi. Filial bo'yicha band — xodimning «Filial» matni resolver orqali filialga moslanadi (mos kelmasa bu filialga hisoblanmaydi; kerak bo'lsa filialga muqobil nom qo'shing). bo'sh = max(0, shtat − band); band > shtat bo'lsa «ortiqcha». Tuzilmada topilmagan lavozimlar Shtat jadvali ostida ko'rsatiladi. Lavozim nomi kompaniya ichida takrorlanmaydi.
- **Ruxsatlar** (yangi guruh «Tashkiliy tuzilma»): `org.view` ko'rish; `org.edit` bo'lim/lavozim/filial va sxemani tahrirlash; `org.doc` yo'riqnomalarni yaratish/tasdiqlash/o'chirish; `org.salary` grade va maosh. edit/doc/salary «ko'rish»ni o'z ichiga oladi. Standart: admin hammasi; HR hammasi; Rekruter faqat `org.view`. `org.salary`siz foydalanuvchiga grade/maosh serverdan umuman yuborilmaydi va saqlashda e'tiborga olinmaydi.
- **Amallar:** `orgSaveFilial`, `orgDeleteFilial`, `orgReorderFilial`, `orgFilialCheck`, `orgSaveBolim`, `orgDeleteBolim` (lavozimi yoki quyi bo'limi bo'lsa rad etadi), `orgSaveLavozim`, `orgDeleteLavozim` (bo'ysunuvchi lavozim bo'lsa rad etadi; yo'riqnomalari bilan o'chadi), `orgMove` (aylana serverda tekshiriladi), `orgSaveYoriqnoma`, `orgApproveYoriqnoma` (oldingi tasdiqlangan versiya «arxiv»ga o'tadi), `orgDeleteYoriqnoma` (faqat qoralama). `sync` javobiga `org` faqat `org.view` bilan qo'shiladi. Yo'riqnomalar server javobini kutib yoziladi (versiya serverda beriladi), qolgan yozuvlar optimistik.
- **Ochiq amal `orgPublic`** (login yo'q): faqat faol bo'lim, lavozim va filial nomlari (maosh/ID yo'q); keshi 10 daqiqa, daqiqasiga jami 120 so'rov. `kompaniya` berilsa bitta kompaniya (`filiallar`, `bolimlar`, `lavozimlar`), aks holda `{kompaniyalar:{savod,avto}, filiallar:[{nomi, turi, kompaniyalar}]}` — har bir kompaniyada ham `filiallar:[{nomi, turi, kompaniyalar}]` bor. Eski maydonlar o'zgarmagan.
- **«Vakansiya ochish»:** vakansiyalar platformada yaratilmaydi (ular so'rov formasidan keladi), shuning uchun tayyor vakansiya matni (nom, kompaniya, bo'lim, filial, talablar, vazifalar) nusxalanadi va so'rov formasi `../sorov/?k=...` yangi oynada ochiladi (forma hozircha faqat `k` parametrini qo'llab-quvvatlaydi).
- **Tashqi formalar:** `sorov`, `xodim`, `ustoz`, `enps` — har birining `config.js` dagi `orgEndpoint` (HR Group endpointi) bo'yicha `orgPublic` chaqiriladi: filiallar ro'yxati shu yerdan (kompaniya bo'yicha; xodimda ikkala kompaniya tanlansa birlashma), sorovda lavozim chiplari ham. «Boshqa» va «Aytmaslikni afzal ko'raman» variantlari saqlanadi. 3 soniyada javob bo'lmasa yoki xato bo'lsa — jimgina eski ichki ro'yxat; natija brauzerda 10 daqiqa keshlanadi.
- **Mavjud o'rnatishda bir marta:** `HRGroup.gs` ni yangilab, muharrirda **`setupOrg2`** (yoki `setupOrg`, u oxirida `setupOrg2` ni ham chaqiradi) ni **Run** qiling. `setupOrg2` (qayta ishga tushirish xavfsiz) yangi ustunlarni oxiriga qo'shadi, eski `kompaniya`ni `kompaniyalar`ga o'tkazadi, 6 ta soxta boshlang'ich filialni (FL-0001..0006) FAQAT id va nomi o'zgarmagan va manzil bo'sh bo'lsa o'chiradi va lavozimlar `filial_ids`idan olib tashlaydi, haqiqiy 23 filialni (resolver bo'yicha mavjudlarini o'tkazib) qo'shadi, bo'limlar `yonalish`ini to'ldiradi va jurnalga hisobot yozadi. `setupOrg` bundan tashqari (varaqlarni yaratadi, taxminiy boshlang'ich tuzilmani — Avto Akbar va Savod — faqat varaqlar bo'sh bo'lsa yozadi, saqlangan HR/Rekruter profillariga `org.*` ruxsatlarini qo'shadi; qayta ishga tushirish xavfsiz). So'ng **Deploy > Manage deployments > Edit > New version**. Yangi o'rnatishda `setup()` buni o'zi qiladi. Boshlang'ich tuzilma «Rahbariyat» bo'limi izohida «Taxminiy — tekshiring» deb belgilangan; tekshirib bo'lgach shu izohni o'chiring (sahifadagi ogohlantirish yo'qoladi).
- Demo (`?demo=1`): to'liq ishlaydi (`js/org-seed.js`, haqiqiy 23 filial nomi bilan; demo nomzod/xodim filiallarining ba'zilari kichik harf yoki «filiali»siz yozilgan — resolver ishlashi ko'rinadi; `node apps-script/make-org-seed.js`); band demo xodimlardan hisoblanadi.

## Nomlarni standartlash va filial limitlari
Xodim anketada lavozim, bo'lim va filialni o'zi yozadi (xato, boshqa alifbo, qisqartma). Platforma ularni tuzilmadagi **standart nom**ga moslaydi; asl matn o'zgarmaydi.
- **Yagona nom kaliti:** `HRG.nameKey` (brauzer, `js/filial.js`) = `orgNameKey_` (server): kichik harf, kirill → lotin, apostroflar va diakritiklar olinadi, harf-raqamdan boshqa belgilar tashlanadi, bo'shliqsiz birlashtiriladi (`O'quv bo'limi` = `Oquv bolimi` = `Ўқув бўлими`). Filial kaliti qo'shimcha ravishda «filial» / «filiali» so'zlarini tashlaydi.
- **Muqobil nomlar:** lavozim va bo'limda ham (`muqobil_nomlar` ustuni, formada «Muqobil nomlar» maydoni, har qatorda bittadan; filialdagi kabi). Nom o'zgarsa, eski nom avtomatik muqobilga qo'shiladi. Kompaniya ichida bir kalit ikki yozuvga tegishli bo'lishi mumkin emas.
- **Resolver ustuvorligi:** faol asosiy nom, faol muqobil nom, nofaol asosiy, nofaol muqobil; birinchi yozuv ustun. Umumiy (`savod,avto`) yozuv ikkala kompaniyada ishlaydi. `empOut_` (xodimlar ro'yxati) endi standart `lavozim` / `bolim` / `filial` nomini qaytaradi va qo'shimcha `*_asl` (anketadagi matn), `*_id`, `*_ok` (moslashdimi); `e.bolim` / `e.lavozim` ustiga qurilgan dashboard, Rahbar va eNPS o'zgarishsiz ishlaydi. `orgBand_` ham shu resolver bo'yicha sanaydi.
- **Xodimlar sahifasi:** «Nomlarni standartlash» tugmasi (`org.edit`, belgida moslanmaganlar soni): anketadagi har bir moslanmagan matn uchun standart yozuvni tanlash (`orgMapName`) — matn yozuvning muqobil nomiga qo'shiladi (xuddi shu matn boshqa yozuvdan olib tashlanadi, «Ajratish» bilan bog'lanish uziladi). Xodim yozuvi ochilganda «Anketada yozilgan» qutisi, ro'yxatda «Moslash» filtri va ⚠ belgisi bor; CSVda 3 ta qo'shimcha ustun (asl matnlar).
- **Filial shtati (limit):** yangi varaq «Filial shtat» (`kompaniya, filial_id, lavozim_id, limit, yangilangan, yangilagan`); `lavozim_id` bo'sh = filialning umumiy limiti. Amal `orgSetFilLimit` (`org.edit`; limit bo'sh = limit o'chadi, aks holda 0..999). Fakt Xodimlar jadvalidan kompaniya va filial bo'yicha hisoblanadi (`aOrgAll_` javobida `filshtat` va `filfakt`).
- **Shtat jadvali > «Filiallar bo'yicha»:** har filial uchun fakt va limit, holat (limitdan oshgan / to'lgan / bo'sh o'rin), qatorni ochsangiz lavozimlar kesimi va limitni shu yerda tahrirlash; «Boshqa/moslanmagan» lavozimli xodimlar alohida; KPI, CSV va PDF. Lavozim jadvalida «filiallar limiti: Σ» eslatmasi.
- **Bir marta:** `HRGroup.gs`ni yangilab, muharrirda **`setupNomlar`** ni Run qiling (qayta ishga tushirish xavfsiz: yangi ustun/varaqni qo'shadi va `nomlarSeedData_()` dagi muqobil nomlarni qo'shadi; id topilmasa yoki nom mos kelmasa — o'tkazib yuborib, jurnalga ogohlantirish yozadi). So'ng **Deploy > Manage deployments > Edit > New version**.
- Demo (`?demo=1`): xodimlarda ataylab noto'g'ri yozilgan nomlar va bir nechta moslanmaganlari bor, filial limitlari namunasi qo'shilgan.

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
Dashboard sahifalarida (va «Shartnoma ishlari»da) «PDF yuklab olish» (A4, ikkala logotip, filtrlar, sana, kim eksport qilgani; diagramma kartalari sahifa chegarasida kesilmaydi). html2pdf.js cdnjs'dan bosilganda yuklanadi; yuklanmasa, brauzerning chop etish oynasi ochiladi (PDF sifatida saqlash mumkin).

## AI analiz (Claude)

**Standart yo'l — ulashsiz:** «Claude'da analiz qilish» tugmasi so'rovni jadvalga yozadi va `https://claude.ai/new?q=<qisqa so'rov>` ni yangi oynada ochadi; foydalanuvchi o'z Claude'ida faqat yuboradi (Enter). Qisqa so'rov Claude'ni AI jadvalidagi «Ko'rsatma» varag'iga yo'naltiradi (to'liq ish tartibi; `setupAi()` har ishga tushganda yangilaydi — `aiVazifa_()` o'zgarsa `setupAi()` ni qayta ishga tushiring). Yagona shart: foydalanuvchi Claude'ida Google Sheets va Google Drive ulangan. Quyidagi «Claude vazifasi (routine) ulash» endi ixtiyoriy **avtomatik rejim** (analiz oynasi → «Avtomatik rejim (ixtiyoriy)»).
Nomzod kartasidagi **«Ma'lumotlar asosida analiz»** tugmasi bosgan foydalanuvchining **o'z** Claude vazifasini (routine, API trigger) ishga tushiradi. Claude ma'lumotni alohida Google Sheets jadvalidan o'qiydi, hisobotni o'sha jadvalga yozadi, platforma uni kartada chizadi. Doskada nishon: `AI 78` (≥70 yashil, ≥50 sariq, past bo'lsa qizil) yoki `AI …` (kutilmoqda).

**Qanday ishlaydi**
1. Tugma > rezyume (PDF/DOCX matni brauzerda olinadi, fayl Drive'ga yuklanadi; yoki oldingi matn; yoki rezyumesiz).
2. Server «Analizlar» varag'iga yangi qator yozadi (paket: nomzod, izohlar, vakansiya so'rovi, lavozim pasporti va yo'riqnomasi; telefon va Telegram maydonlari kirmaydi, lekin rezyume matni va izohlar o'zgartirilmasdan ketadi).
3. Foydalanuvchi ulangan bo'lsa vazifa ishga tushadi (`analiz_id: A-0001 | qator: 2`). Ulanmagan yoki xato bo'lsa «So'rovni nusxalash» bilan qo'lda yuboriladi.
4. Claude J:M kataklariga hisobotni yozadi. Panel ochiq bo'lsa har 20 soniyada tekshiradi; aks holda keyingi sinxronlashda xabar chiqadi.

**Bir marta o'rnatish** (deploydan keyin): muharrirda `setupAi` ni Run qiling (qayta ishga tushirish xavfsiz). U «HR Group — AI analiz» jadvalini va «HR Group — Rezyumelar» papkasini umumiy bilim papkasi ichida yaratadi, saqlangan HR/Rekruter profillariga `kanban.ai` qo'shadi va ikkala havolani jurnalga chiqaradi. Keyin Web app'ni yangi versiya bilan qayta deploy qiling.

**Muhim: ruxsatlar.** Har foydalanuvchining Claude'i ulangan Google akkaunti AI jadvaliga **tahrirlash**, bilim papkasiga esa kamida **o'qish** huquqiga ega bo'lishi kerak. Jadval va rezyumelar bilim papkasida turadi: papkaga kirgan har kim ularni ko'radi, shuning uchun papkaga faqat HR jamoasini qo'shing.

| Script Property | Mazmuni |
|---|---|
| `AI_SHEET_ID` | AI jadvali (setupAi yozadi). Platforma jadvalidan alohida: unda parol xeshlari yo'q |
| `AI_CV_FOLDER_ID` | Rezyumelar papkasi (setupAi yozadi; o'chirilsa qayta yaratiladi) |
| `AI_BILIM_FOLDER_ID` | Ixtiyoriy: kompaniya hujjatlari papkasi (standart qiymat HRGroup.gs da) |
| `AIFIRE_<login>` | Foydalanuvchining `{url, token, at}` ulanishi. Platformadan yoziladi, hech qachon qaytarilmaydi |

**«Analizlar» varag'i ustunlari** (tartibni o'zgartirmang, qatorlarni o'chirmang va saralamang: Claude qator raqami bilan yozadi):
`A id, B nomzod_id, C kompaniya, D soragan, E soralgan, F paket, G cv_holat, H cv_matn, I run_url, J hisobot_json, K ball, L xulosa, M hisobot_vaqt`. Har so'rov yangi qator; nomzod uchun oxirgisi amalda, yangisi tayyor bo'lguncha eski hisobot ko'rinib turadi.

**Ruxsat:** `kanban.ai` (standart: admin, HR, Rekruter). Hisobotni `kanban.view` borlar ko'radi. Kompaniyaga biriktirilgan hisob faqat ko'radi.

**Har foydalanuvchi o'z Claude'ini ulaydi** (yuqori paneldagi «Claude'ni ulash»):
1. claude.ai'da Google Sheets va Google Drive konnektorlarini ulang.
2. Yangi vazifa (routine) oching, ko'rsatma sifatida «Ko'rsatmani nusxalash» bergan matnni qo'ying.
3. Vazifaga API trigger qo'shing; berilgan `…/fire` manzili va `sk-ant-…` kalitni platformaga kiriting.

**Kod:** backend `apps-script/HRGroup.gs` («AI analiz» bo'limi), frontend `js/ai.js`, `js/ai-report.js`, `js/cv-text.js`, `vendor/` (pdf.js). Vazifa matni `aiVazifa_()` da; u `Nomzod/assets/analiz/tayyorla.py` ni GitHub `main` dan oladi.

## Topshirish (handover) ro'yxati
1. 3 ta jadvalning (Xodimlar, So'rovlar, HR Group — Platforma) egaligini kompaniya Google hisobiga o'tkazing yoki nusxa oling.
2. Yangi hisobda yangi Apps Script loyihasi yarating, `HRGroup.gs` ni qo'ying, Script Properties'da 3 ta jadval ID'sini (`XODIMLAR_SHEET_ID`, `SOROV_SHEET_ID`, `PLATFORMA_SHEET_ID`) yangilang. Anketa va so'rov formalarining skriptlarida ham jadval ID'si bo'lsa, yangilang.
3. Yangi hisob ostida qayta deploy qiling (Execute as Me, Anyone), yangi URL oling.
4. `config.js` dagi `endpoint` ni yangilang.
5. `hr-group/` papkasini kompaniya hostingiga ko'chiring.
6. **Barcha parollarni almashtiring** (Sozlamalar > Parolni tiklash), keraksiz foydalanuvchilarni o'chiring, `ali` o'rniga kompaniya administratorini qo'shing.
7. `nmzd.uz/hr-group/` dan yangi manzilga yo'naltirish (redirect) qo'ying, so'ng eski nusxani o'chiring.
8. Eski Apps Script deploy'ini arxivlang (Manage deployments).
9. AI analiz: yangi hisobda `setupAi` ni ishga tushiring (yoki AI jadvali va rezyume papkasini ko'chirib, `AI_SHEET_ID`, `AI_CV_FOLDER_ID`, `AI_BILIM_FOLDER_ID` ni yozing), `AI_BILIM_FOLDER_ID` ni kompaniya papkasiga almashtiring, eski `AIFIRE_*` property'larini o'chiring (har foydalanuvchi qayta ulaydi), `AI_RAW` manzilini tekshiring.

## Ma'lum cheklovlar
- Token muddati 6 soat (CacheService maksimumi). Bu faqat HR kirish sessiyasiga tegishli; xodim havolasi (onboarding tokeni) jadvalda turadi va yangilanmaguncha yoki holat «Xayrlashildi» bo'lmaguncha ishlaydi.
- Onboarding: test vaqt hisobi CacheService'da (maks. 6 soat); xodim havolasida IP bo'yicha cheklov yo'q (Apps Script IP bermaydi), cheklov havola tokeni bo'yicha.
- Katta jadvallarda (minglab qator) har so'rov butun varaqni o'qiydi; hozirgi hajm uchun yetarli.
- «Yopish muddati» faqat platforma orqali yopilgan so'rovlar uchun hisoblanadi (Vakansiya tarixi).

## eNPS dashboard (xodimlar fikri)
Dashboard > «eNPS (xodimlar fikri)» (`stat.enps`, standart: admin va HR). Manba — Xodimlar jadvalidagi «eNPS» varag'i (nomzod.uz/enps/ formasi yozadi); jadval faqat o'qiladi. Anonimlik serverda (`aEnps_` / `enpsBuild_`): brauzerga ID va Sana yuborilmaydi, ochiq matnlar qatorlardan ajratilib aralashtiriladi, (davr+kompaniya+filial) < 5 bo'lsa filial «Boshqa filiallar (<5)» bilan almashtiriladi. Kesh 2 daqiqa, «Yangilash» uni chetlab o'tadi. Frontend: `js/enps.js`. HRGroup.gs o'zgargani uchun Apps Script'ni yangi versiya bilan qayta deploy qiling.

## Rahbar kabineti (Founder / CEO)
Kompaniya rahbariyati uchun alohida kabinet: asosan **xulosalar** va statistika. Tahrirlash, kanban, vazifalar, xodimlarning shaxsiy ma'lumotlari va Sozlamalar ularga ochilmaydi.
- **Rollar** (o'rnatilgan profillar, o'chirib bo'lmaydi; ruxsatlarini Huquqlar sahifasida o'zgartirish mumkin): **Ta'sischi (Founder)** — ikkala kompaniya, **Bosh direktor (CEO)** — bitta kompaniyaga biriktirilgan. Standart ruxsatlari: `rahbar` (Rahbar kabineti), `stat.emp`, `stat.rek`, `stat.enps`, `pdf` («Standartga qaytarish» ularni tiklaydi). Mavjud o'rnatishda bu profillar birinchi murojaatda o'zi paydo bo'ladi, saqlangan Huquqlar sozlamasi o'zgarmaydi.
- **Hisob yaratish**: Sozlamalar > **Foydalanuvchi qo'shish** > Rol: *Ta'sischi (Founder)* yoki *Bosh direktor (CEO)*; Bosh direktor uchun **Kompaniya** (Savod yoki Avto Akbar) majburiy. Tizim yaratilgan parolni **faqat bir marta** ko'rsatadi — nusxa olib, egasiga xavfsiz yo'l bilan yuboring. Rol/kompaniyani keyin ham jadvaldan o'zgartirish mumkin. Foydalanuvchilar varag'iga `kompaniya` ustuni birinchi murojaatda o'zi qo'shiladi (qo'lda tegmang).
- **Kompaniya doirasi (scoping)**: foydalanuvchida `kompaniya` bo'lsa, server boshqa kompaniya ma'lumotini umuman yubormaydi: nomzodlar va ularning tarixi, vakansiyalar, xodimlar (ikkala kompaniyada ishlovchilar ikkalasiga ko'rinadi), eNPS qatorlari va izohlari, onboarding rejalari/shablonlari, tashkiliy tuzilma, bootstrap ro'yxatlari. Bunday hisob **faqat ko'ra oladi** (yozuvchi amallar serverda taqiqlangan) va «Shartnoma ishlari» unga yuborilmaydi. Interfeysda kompaniya filtri o'rniga qulflangan nishon ko'rinadi.
- **Rahbar kabineti** (`rahbar.get`, faqat yig'indilar): Xodimlar (faol soni, qabul/ketgan, qo'nimsizlik 3 va 12 oy, filiallar, shtat to'ldirilganligi), Rekruting (ochiq/muddati o'tgan vakansiyalar, voronka, shu oy qabul), Onboarding, eNPS (anonimlik qoidalari saqlanadi) va avtomatik **Xulosalar** (chegaralar HRGroup.gs dagi `RK_T` izohida). Ta'sischi «Hammasi» tanlaganda Savod / Avto Akbar / Jami taqqoslash jadvali va «HR bo'limi qurilishi» (Shartnoma ishlari bajarilishi, faqat sonlar) ko'rinadi; Bosh direktorda bu yo'q. PDF yuklab olish (`pdf` ruxsati bilan).
- **Qayta deploy**: `HRGroup.gs` o'zgargani uchun Apps Script'da yangi versiya (Deploy > Manage deployments > Version: New version) kerak; qo'shimcha setup funksiyasi shart emas.

## Onboarding: 15 kunlik reja (2026-12-16)
HRGroup.gs dagi `ob4Avto_` va `ob4Savod_` kunlik rejani tuzadi (Avto Akbar 19, Savod call centre 16, Savod administrator 20 kun-modul). Jonli jadvalga muharrirdan bir marta `ob4YangiReja` yozadi: eski seed kunlari va kunlik testlar o'chadi, HR tahrir qilgan materiallarga tegilmaydi, qayta ishga tushirish xavfsiz. Seed o'zgarsa, `node apps-script/make-ob2-seed.js` ni ishga tushiring.

## Onboarding: yakuniy nazorat 26-kun, 60/90-kun uchrashuvlari, so'rovnomalar
- Yakuniy nazorat 30-kundan 25–26-kunga ko'chdi (sinov baribir 30-kunda tugaydi). Ichki kalitlar o'zgarmagan (`kun30`, `kun=30`); ko'rinadigan nom `nazLabel`/`obKunLabel_` orqali beriladi. Kechikish: 26-kundan keyin.
- 6-bosqich "Sinovdan keyin": 60 va 90-kun uchrashuvlari (HR + bo'lim rahbari). Sinov tugamaguncha progress va kechikishga hisoblanmaydi; "Yakunlandi" rejalarda ko'rinadi. "Qabul qilindi" kartasida 3 kun qolganda ogohlantirish chiqadi.
- So'rovnomalar (8-kun va yakuniy): `obEmployeeSurvey` (`davr`, `javoblar`), `obMe.sorovnoma`. Anonim emas. Yakuniysi 25-kundan ochiladi, qabuldan keyin 45-kungacha topshiriladi.
- Boshlanishdan oldingi vazifalar: shablon vazifasida kun -30..365 (masalan -3 = "3 kun oldin").
- Joylash: `HRGroup.gs` ni deploy qiling, so'ng muharrirdan `ob5Qoshimcha()` ni BIR MARTA ishga tushiring (qayta ishga tushirsa ham zarar yo'q; HR tahrirlagan matnlarga tegmaydi, mavjud rejalarni o'zgartirmaydi). Frontend: `?v=27`. `js/ob-seed.js` o'zgarmagan, `js/ob2-seed.js` `make-ob2-seed.js` bilan qayta yaratilgan.

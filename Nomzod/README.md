# Nomzod — nmzd.uz

Bir sahifali statik sayt (HTML/CSS/JS, build kerak emas).

## Fayllar
- `index.html` — sahifa
- `assets/style.css`, `assets/main.js` — dizayn va skript
- `assets/config.js` — forma sozlamasi (`formEndpoint`)
- `assets/fonts/` — shriftlar; `assets/logo*.svg`, `favicon.*`, `og.png` — brend
- `apps-script/Code.gs` — arizalarni Google Sheet'ga yozuvchi skript

## Formani ulash
1. Yangi Google Sheet oching: Extensions > Apps Script.
2. `apps-script/Code.gs` mazmunini qo'ying va saqlang.
3. (Ixtiyoriy, Telegram uchun) Project Settings > Script Properties: `TELEGRAM_TOKEN` va `CHAT_ID`.
4. Deploy > New deployment > Web app. Execute as: Me; Who has access: **Anyone**.
5. Olingan URL ni `assets/config.js` dagi `formEndpoint` ga yozing.
6. Kod o'zgarsa, qayta deploy qiling (New version).

`formEndpoint` bo'sh bo'lsa, forma demo rejimida ishlaydi (hech narsa yuborilmaydi).

## Xodimlar anketasi (/xodim/)
Savod va Avto Akbar xodimlari bazasi uchun alohida sahifa: https://nmzd.uz/xodim/ (saytning menyusiga qo'shilmagan, qidiruvdan yopiq). Fayllar: `xodim/index.html`, `assets/xodim.css`, `assets/xodim.js`, `apps-script/Xodimlar.gs`. Filiallar ro'yxati `assets/xodim.js` boshidagi `BRANCHES` massivida.
1. Yangi Google Sheet yarating: Extensions > Apps Script.
2. `apps-script/Xodimlar.gs` mazmunini qo'ying va saqlang (skript jadvalga bog'langan, ID kerak emas).
3. `setup` funksiyasini bir marta Run qiling (ruxsat bering): "Xodimlar" varag'i sarlavhalar va Holat ro'yxati bilan tayyor bo'ladi. Keyin jadvalda "HR baza" > "Jadvalni sozlash" menyusi ham bor.
4. (Ixtiyoriy, Telegram uchun) Script Properties: `TELEGRAM_TOKEN` va `CHAT_ID`.
5. Deploy > New deployment > Web app. Execute as: Me; Who has access: **Anyone**.
6. Olingan URL ni `assets/config.js` dagi `xodimEndpoint` ga yozing.
7. Kod o'zgarsa, qayta deploy qiling (New version).

`xodimEndpoint` bo'sh bo'lsa, forma "Forma hali ulanmagan" xabarini ko'rsatadi va hech narsa yubormaydi. Bir xil telefon qayta yuborilsa, jadvaldagi qator yangilanadi (Holat: "Yangilandi").

## Vakansiya so'rovi (/sorov/)
Filial rahbarlari HRga yangi xodim so'rovini yuboradigan forma: https://nmzd.uz/sorov/ (menyuga qo'shilmagan, qidiruvdan yopiq). Fayllar: `sorov/index.html` (o'zi to'liq: CSS va JS ichida), `apps-script/VakansiyaSorovi.gs`. Baza: Google Sheet "HR Group — Vakansiya so'rovlari".
1. Jadvalni oching: Extensions > Apps Script.
2. `apps-script/VakansiyaSorovi.gs` mazmunini qo'ying va saqlang.
3. `setup` funksiyasini bir marta Run qiling (ruxsat bering): "So'rovlar" (Holat ro'yxati, ranglar, "Qolgan kun") va "Sozlamalar" varaqlari tayyor bo'ladi.
4. Deploy > New deployment > Web app. Execute as: Me; Who has access: **Anyone**.
5. Olingan URL ni `assets/config.js` dagi `sorovEndpoint` ga yozing.
6. (Ixtiyoriy, Telegram) Script Properties: `TG_BOT_TOKEN` va `TG_CHAT_ID`; tekshirish uchun `testTelegram` ni Run qiling.
7. Kod o'zgarsa: Manage deployments > Edit > New version (URL o'zgarmaydi).

Filiallar va lavozimlar ro'yxatini HR "Sozlamalar" varag'ida o'zgartiradi — forma ularni avtomatik oladi (kodni o'zgartirish shart emas). `sorovEndpoint` bo'sh bo'lsa, forma ichki ro'yxat bilan ochiladi, lekin yubormaydi.

## nmzd.uz ni ulash (GitHub Pages)
1. Repozitoriy Settings > Pages da branch'ni tanlang.
2. Domen provayderida: `nmzd.uz` uchun A yozuvlar (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) yoki `www` uchun CNAME `<username>.github.io`.
3. Pages sozlamasida Custom domain: `nmzd.uz` ni kiriting (CNAME fayli shunda avtomatik yaratiladi). Hozircha CNAME fayli qo'shilmagan.
4. Aloqa: Telegram — https://t.me/ali_zairov, Instagram — https://www.instagram.com/nomzod.agency (index.html footer qismida).

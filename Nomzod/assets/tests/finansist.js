/* Finansist vakansiyasi — onlayn anketa (1-saralash). HR anketasi bilan bir xil format.
   Faqat matnlar. Qaysi gap teskari baholanishi va sifatlarga bo'linishi bu yerda YO'Q (kalit serverda, D1 bazada).
   Matn eski lotin alifbosida yoziladi; yangi alifboga brauzerda alphabet.js o'giradi. */
window.VACANCY_TEST = {
  id: "finansist",
  title: "Finansist",

  /* 1-qadam: talablar bo'yicha Ha/Yo'q savollar. */
  yn: [
    { id: "y1", text: "Finansist yoki moliya menejeri sifatida kamida 3 yil ishlaganmisiz?" },
    { id: "y2", text: "Savdo, distribyutsiya yoki import kompaniyasida moliya bo'yicha ishlaganmisiz?" },
    { id: "y3", text: "1C'da hisobotdagi raqam qaysi hujjatdan kelib chiqqanini mustaqil topa olasizmi?" },
    { id: "y4", text: "Boshqaruv hisobini noldan qurgan yoki qayta tartiblashda qatnashganmisiz?" },
    { id: "y5", text: "P&L, balans va pul oqimi hisobotlarini mustaqil tuzganmisiz?" },
    { id: "y6", text: "Tannarx, debitorlik qarzi va valyuta operatsiyalari hisobini yuritganmisiz?" },
    { id: "y7", text: "Excel yoki Google jadvallarda formulalar va svod jadvallar bilan erkin ishlaysizmi?" },
    { id: "y8", text: "Bir nechta yuridik shaxs hisobini birga yuritganmisiz?" },
    { id: "y9", text: "800–1 500 $ oralig'idagi maosh sizga mos keladimi?" },
    { id: "y10", text: "Toshkentda, ofisda, to'liq stavkada ishlay olasizmi?" }
  ],

  /* 2-qadam: shaxsiyat testi. Har bir gap 1–5 shkalada baholanadi. */
  test: {
    title: "Shaxsiyat testi",
    note: "Har bir gap sizga qanchalik mos kelishini belgilang. To'g'ri yoki noto'g'ri javob yo'q — o'ylab o'tirmay, birinchi xayolingizga kelganini tanlang.",
    scale: [["1", "Umuman mos emas"], ["2", "Mos emas"], ["3", "Qisman"], ["4", "Mos"], ["5", "Juda mos"]],
    lo: "Mos emas",
    hi: "Juda mos",
    items: [
      ["t1",  "Hisobotni topshirishdan oldin raqamlarni boshqa manba bilan yana bir marta solishtiraman."],
      ["t2",  "Rahbar qoidaga zid to'lovni so'rasa ham, sababini tushuntirib, to'lovni to'xtatib turaman."],
      ["t3",  "Dasturdan chiqqan hisobotni qayta tekshirishga odatda hojat yo'q deb hisoblayman."],
      ["t4",  "Moliyani bilmaydigan odamga hisobotni sodda tilda tushuntirib bera olaman."],
      ["t5",  "Bir nechta shoshilinch ish birdan kelsa, qaysi biridan boshlashni bilmay qolaman."],
      ["t6",  "O'zim qilgan xatoni hech kim sezmagan bo'lsa ham, rahbariyatga aytaman."],
      ["t7",  "Kichik farq chiqsa, vaqt ketkazmay, uni \"boshqa xarajatlar\"ga yozib qo'ya qolaman."],
      ["t8",  "Foyda kutilganidan ko'p chiqsa ham, sababini topmagunimcha bu raqamga ishonmayman."],
      ["t9",  "Hamkasbim bilan munosabat buzilmasin deb, ba'zan qoidadan chetga chiqilganiga indamayman."],
      ["t10", "Oy yopilishiga tayyorgarlikni oxirgi kunlarga qoldirmay, oy davomida qilib boraman."],
      ["t11", "Kimgadir o'rgatib o'tirgandan ko'ra, ishni o'zim qilib qo'yganim osonroq."],
      ["t12", "Natija yomon bo'lsa, hisobotda uni biroz yumshatib ko'rsatish jamoa uchun foydali bo'lishi mumkin."],
      ["t13", "Topgan xatoni tuzatibgina qolmay, u nega paydo bo'lganini ham aniqlayman."],
      ["t14", "Muddati o'tgan qarzni eslatish menga noqulay, shuning uchun bu suhbatni keyinga suraman."],
      ["t15", "Bir xil turdagi ko'p hujjatni tekshirganda ham, oxirigacha diqqatimni saqlay olaman."],
      ["t16", "Yaqin hamkasbim so'rasa ham, boshqalarning oyligi haqidagi ma'lumotni aytmayman."],
      ["t17", "Bo'limlardan kerakli hujjatni muddat kelishini kutmay, oldindan so'rab olaman."],
      ["t18", "Yangi qoida kiritishdan oldin, u bo'limlar ishiga qanday ta'sir qilishini ular bilan gaplashib olaman."]
    ]
  },

  /* 3-qadam: bitta savol. */
  question: {
    title: "Bitta savol",
    text: "Sotuv bo'limi rahbari doimiy mijozga yana qarzga tovar berishni so'rayapti. Mijozning limiti tugagan va muddati o'tgan qarzi bor. Bo'lim rahbari \"mijozni yo'qotamiz\" deyapti. Nima qilasiz va nima uchun?",
    hint: "3–5 jumlada, o'z so'zlaringiz bilan yozing.",
    minSentences: 3
  }
};

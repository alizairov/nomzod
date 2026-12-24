/* Finansist vakansiyasi — onlayn anketa (1-saralash). HR anketasi bilan bir xil format.
   Faqat matnlar. Qaysi gap teskari baholanishi va sifatlarga bo'linishi bu yerda YO'Q (kalit serverda, D1 bazada).
   Matn eski lotin alifbosida yoziladi; yangi alifboga brauzerda alphabet.js o'giradi. */
window.VACANCY_TEST = {
  id: "finansist",
  title: "Finansist",

  /* 1-qadam: talablar bo'yicha Ha/Yo'q savollar. */
  yn: [
    { id: "y1", text: "Finansist yoki moliya menejeri sifatida necha yil ishlagansiz?",
      opts: [["1", "1 yil"], ["2", "2 yil"], ["3", "3 yil"], ["3+", "3+ yil"]], ok: ["3", "3+"] },
    { id: "y3", text: "1C'da mustaqil ishlay olasizmi?" },
    { id: "y5", text: "P&L, balans va pul oqimi hisobotlarini o'zingiz tuzganmisiz?" },
    { id: "y11", wide: true, text: "Boshqaruv hisobi bilan qanday ishlagansiz?",
      opts: [["qurgan", "Noldan qurganman"], ["tartib", "Qayta tartiblaganman"], ["yuritgan", "Tayyor tizimda yuritganman"], ["ishlamagan", "Ishlamaganman"]], ok: ["qurgan", "tartib", "yuritgan"] },
    { id: "y12", wide: true, text: "Mijoz tovarni dekabrda oldi, pulini yanvarda to'laydi. Hisoblash (nachisleniye) usulida bu tushum P&L'da qaysi oyda ko'rinadi?",
      opts: [["dek", "Dekabrda"], ["yan", "Yanvarda"], ["ikki", "Ikkala oyda, teng bo'linib"], ["bilmayman", "Bilmayman"]] },
    { id: "y13", wide: true, text: "Qancha maosh kutyapsiz?",
      opts: [["past", "1 000 $ gacha"], ["mos", "1 000–1 500 $"], ["yuqori", "1 500 $ dan yuqori"]], ok: ["past", "mos"] },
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
      ["t5",  "Bir nechta shoshilinch ish birdan kelsa, qaysi biridan boshlashni bilmay qolaman."],
      ["t6",  "O'zim qilgan xatoni hech kim sezmagan bo'lsa ham, rahbariyatga aytaman."],
      ["t7",  "Kichik farq chiqsa, vaqt ketkazmay, uni \"boshqa xarajatlar\"ga yozib qo'ya qolaman."],
      ["t8",  "Foyda kutilganidan ko'p chiqsa ham, sababini topmagunimcha bu raqamga ishonmayman."],
      ["t9",  "Hamkasbim bilan munosabat buzilmasin deb, ba'zan qoidadan chetga chiqilganiga indamayman."],
      ["t10", "Oy yopilishiga tayyorgarlikni oxirgi kunlarga qoldirmay, oy davomida qilib boraman."],
      ["t12", "Natija yomon bo'lsa, hisobotda uni biroz yumshatib ko'rsatish jamoa uchun foydali bo'lishi mumkin."]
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

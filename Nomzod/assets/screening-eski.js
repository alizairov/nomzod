/* Eski shablon savollar. Suhbatda ISHLATILMAYDI: faqat 2026-yil noyabrdagi saralash suhbatlarining javoblarini kartada o'qish uchun. */
window.NOMZOD_SCREENING_ESKI = {
  common: [
    {
      id: "tanishuv",
      title: "Tanishuv va motivatsiya",
      questions: [
        { id: "q1", type: "single", text: "Hozir nima bilan band?",
          options: [
            { id: "ishlayapti", text: "Ishlayapti" },
            { id: "izlayapti", text: "Ishlamayapti, ish izlayapti" },
            { id: "oqiyapti", text: "O'qiyapti" },
            { id: "boshqa", text: "Boshqa" }
          ] },
        { id: "q2", type: "multi", text: "Oldingi ishdan ketish sababi",
          options: [
            { id: "maosh", text: "Maosh" },
            { id: "osish", text: "O'sish imkoni yo'q" },
            { id: "sharoit", text: "Grafik, masofa, sharoit" },
            { id: "qisqartirish", text: "Kompaniya yopildi / qisqartirish" },
            { id: "kelishmovchilik", text: "Rahbar yoki jamoa bilan kelishmovchilik", tone: "warn" },
            { id: "boshatilgan", text: "Ishdan bo'shatilgan", tone: "warn" },
            { id: "noaniq", text: "Javob noaniq", tone: "warn" }
          ] },
        { id: "q3", type: "single", text: "Nega aynan shu yo'nalish? (motivatsiya)", hint: "Anketadagi javobi bilan solishtiring",
          options: [
            { id: "aniq", text: "Aniq va o'ylangan", tone: "good" },
            { id: "umumiy", text: "Umumiy, yuzaki" },
            { id: "pul", text: "Faqat maosh uchun", tone: "warn" },
            { id: "yoq", text: "Javob bera olmadi", tone: "bad" }
          ] },
        { id: "q4", type: "single", text: "Ishdagi eng katta yutug'i",
          options: [
            { id: "raqam", text: "Aniq natija / raqam bilan", tone: "good" },
            { id: "umumiy", text: "Misol bor, lekin umumiy" },
            { id: "yoq", text: "Misol keltira olmadi", tone: "bad" }
          ] },
        { id: "q5", type: "single", text: "Xatosi va undan olgan saboq",
          options: [
            { id: "tanoldi", text: "Xatoni tan oldi, saboqni aytdi", tone: "good" },
            { id: "noaniq", text: "Tan oldi, lekin saboq noaniq" },
            { id: "ayblash", text: "Aybni boshqalarga to'nkadi", tone: "bad" },
            { id: "eslamadi", text: "Xato eslay olmadi", tone: "warn" }
          ] }
      ]
    },
    {
      id: "shartlar",
      title: "Shartlar",
      questions: [
        { id: "s1", type: "single", text: "Kutilayotgan maosh", notePlaceholder: "Summa, masalan: 8 mln",
          options: [
            { id: "mos", text: "Budjetga mos", tone: "good" },
            { id: "yuqoriroq", text: "Biroz yuqori", tone: "warn" },
            { id: "juda", text: "Juda yuqori", tone: "bad" },
            { id: "aytmadi", text: "Aytmadi" }
          ] },
        { id: "s2", type: "single", text: "Qachondan boshlay oladi?",
          options: [
            { id: "darhol", text: "Darhol", tone: "good" },
            { id: "2hafta", text: "1–2 hafta ichida" },
            { id: "1oy", text: "1 oy ichida" },
            { id: "kech", text: "1 oydan keyin", tone: "warn" }
          ] },
        { id: "s3", type: "multi", text: "Grafik va manzil bo'yicha cheklovlar",
          options: [
            { id: "yoq", text: "Cheklov yo'q", tone: "good" },
            { id: "grafik", text: "Grafik bo'yicha", tone: "warn" },
            { id: "manzil", text: "Manzil uzoq", tone: "warn" },
            { id: "boshqaish", text: "Boshqa ish bilan birga", tone: "warn" },
            { id: "oqish", text: "O'qish bilan birga" }
          ] },
        { id: "s4", type: "single", text: "Boshqa takliflar yoki suhbatlar",
          options: [
            { id: "yoq", text: "Yo'q" },
            { id: "jarayonda", text: "Bor, jarayonda" },
            { id: "offer", text: "Taklif olgan — tez qaror kerak", tone: "warn" }
          ] }
      ]
    }
  ],
  byVacancy: {
    hr: {
      id: "kasb",
      title: "HR bo'yicha",
      questions: [
        { id: "h1", type: "multi", text: "O'zi yuritgan HR jarayonlari",
          options: [
            { id: "rekruting", text: "Rekruting" },
            { id: "adaptatsiya", text: "Adaptatsiya" },
            { id: "baholash", text: "Baholash / KPI" },
            { id: "motivatsiya", text: "Motivatsiya va kompensatsiya" },
            { id: "hujjatlar", text: "Kadrlar hujjatlari" },
            { id: "madaniyat", text: "Korporativ madaniyat" },
            { id: "oqitish", text: "O'qitish" },
            { id: "strategiya", text: "HR strategiya" },
            { id: "noldan", text: "Tizimni noldan qurgan", tone: "good" }
          ] },
        { id: "h2", type: "single", text: "Rahbariyat bilan fikri mos kelmagan kadrlar qarori", hint: "Anketadagi 'Bitta savol' javobini chuqurlashtiring",
          options: [
            { id: "dalil", text: "Dalil bilan pozitsiyasini aytdi, qarorni hurmat qildi", tone: "good" },
            { id: "rozi", text: "Darhol rozi bo'ldi, fikr aytmadi", tone: "warn" },
            { id: "konflikt", text: "Qattiq qarshilik, konflikt", tone: "warn" },
            { id: "yoq", text: "Misol keltira olmadi" }
          ] },
        { id: "h3", type: "single", text: "Xayrlashish suhbatini qanday o'tkazadi?",
          options: [
            { id: "tizimli", text: "Tizimli: tayyorgarlik, sabab, hurmat, hujjatlar", tone: "good" },
            { id: "asosiy", text: "Asosiy qadamlarni biladi" },
            { id: "yuzaki", text: "Tasavvuri yuzaki", tone: "bad" }
          ] },
        { id: "h4", type: "multi", text: "HR samaradorligini qanday o'lchaydi?",
          options: [
            { id: "turnover", text: "Xodimlar almashinuvi" },
            { id: "muddat", text: "Vakansiya yopilish muddati" },
            { id: "sinov", text: "Sinov muddatidan o'tganlar" },
            { id: "qoniqish", text: "Xodimlar qoniqishi (eNPS)" },
            { id: "xarajat", text: "HR xarajatlari" },
            { id: "yoq", text: "Ko'rsatkich ayta olmadi", tone: "bad" }
          ] },
        { id: "h5", type: "single", text: "Maxfiy ma'lumot bilan bog'liq vaziyat",
          options: [
            { id: "togri", text: "Maxfiylikni saqladi, to'g'ri yo'l tutdi", tone: "good" },
            { id: "noaniq", text: "Javob noaniq" },
            { id: "xavf", text: "Maxfiylikka beparvo munosabat", tone: "bad" },
            { id: "yoq", text: "Bunday holat bo'lmagan" }
          ] }
      ]
    }
  }
};

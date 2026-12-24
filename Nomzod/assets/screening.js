/* Kabinet — saralash suhbati: baholash mezonlari va qarorlar.
   Savollar bu yerda yo'q: ular har nomzod uchun AI analizdan keladi (report.savollar, kabinet.js scrBlocks).
   Matn eski lotin alifbosida; kabinet.js yangi alifboga o'giradi. */
window.NOMZOD_SCREENING = {
  version: 3,

  /* Baholash mezonlari (1–5). "for" bo'lsa — faqat shu vakansiyada. */
  criteria: [
    { id: "nutq", text: "Muloqot va nutq" },
    { id: "motiv", text: "Motivatsiya va qiziqish" },
    { id: "tajriba", text: "Tajriba mosligi" },
    { id: "madaniyat", text: "Jamoaga va madaniyatga moslik" },
    { id: "kasbiy", for: "hr", text: "Kasbiy bilim (HR)" },
    { id: "moliya", for: "finansist", text: "Kasbiy bilim (moliya, 1C)" },
    { id: "ishontirish", for: "sotuv", text: "Ishontirish va sotuv qobiliyati" },
    { id: "organish", for: "amaliyot", text: "O'rganishga tayyorlik va tezlik" }
  ],

  /* Yakuniy qaror */
  verdicts: [
    { id: "otdi", text: "Keyingi bosqichga", tone: "good", moveTo: "suhbat" },
    { id: "zaxira", text: "Zaxiraga", tone: "warn", moveTo: "zaxira" },
    { id: "rad", text: "Rad etish", tone: "bad", moveTo: "rad" }
  ]
};

/* HR Group — ruxsatlar katalogi (faqat DEMO rejimi uchun: js/mock.js). Haqiqiy tizimda katalog serverdan keladi (HRGroup.gs: PERM_GROUPS).
   Ikkala joy bir xil bo'lishi kerak: o'zgartirsangiz, HRGroup.gs bilan birga yangilang. */
(function () {
  'use strict';
  var HRG = window.HRG;
  var GROUPS = [
  { key: 'umumiy', label: 'Umumiy', icon: 'home', items: [
    { key: 'bosh', label: 'Bosh sahifa', desc: "Statistik ko'rsatkichlar va diqqat talab qiladigan ishlar" },
    { key: 'rahbar', label: 'Rahbar kabineti', desc: "Ikkala/bitta kompaniya bo'yicha xulosalar va asosiy ko'rsatkichlar" }] },
  { key: 'rekruting', label: 'Rekruting', icon: 'kanban', items: [
    { key: 'kanban.view', label: "Kanban — ko'rish", desc: "Nomzodlar doskasi va nomzod kartalarini ochish" },
    { key: 'kanban.edit', label: "Kanban — nomzod qo'shish/tahrirlash/ko'chirish", desc: "Nomzod qo'shish, tahrirlash, bosqichga o'tkazish, izoh va arxivlash" },
    { key: 'kanban.delete', label: "Nomzodni o'chirish", desc: "Nomzodni butunlay o'chirish (qaytarib bo'lmaydi)" },
    { key: 'kanban.ai', label: "AI analiz (Claude)", desc: "Nomzodni o'z Claude'i orqali tahlil qildirish va Claude'ni ulash" },
    { key: 'vak.view', label: "Vakansiyalar — ko'rish", desc: "Filiallardan kelgan vakansiya so'rovlari" },
    { key: 'vak.edit', label: "Vakansiya holatini o'zgartirish", desc: "Holat, mas'ul HR va HR izohini o'zgartirish" },
    { key: 'vak.delete', label: "Vakansiya so'rovini o'chirish", desc: "So'rov ro'yxatdan olinadi, nusxasi «O'chirilgan so'rovlar» varag'ida qoladi" }] },
  { key: 'vazifalar', label: 'Vazifalar', icon: 'check', items: [
    { key: 'task.view', label: "Vazifalar — ko'rish", desc: "O'zi mas'ul yoki o'zi yaratgan vazifalar" },
    { key: 'task.all', label: "Barcha xodimlarning vazifalarini ko'rish", desc: "Boshqalarning vazifalari ham ko'rinadi va tahrirlanadi" },
    { key: 'task.edit', label: 'Vazifa yaratish/tahrirlash', desc: "Yaratish, tahrirlash, ko'chirish va o'chirish" }] },
  { key: 'xodimlar', label: 'Xodimlar', icon: 'users', items: [
    { key: 'emp.view', label: "Xodimlar ro'yxati va shaxsiy ma'lumotlar", desc: "Telefon, tug'ilgan sana va boshqa anketa ma'lumotlari" },
    { key: 'emp.edit', label: "Xodim holatini o'zgartirish", desc: "Ish holati, ketgan sana, sabab va HR izohi" },
    { key: 'emp.export', label: 'CSV eksport', desc: "Xodimlar ro'yxatini CSV faylga yuklab olish" }] },
  { key: 'onboarding', label: 'Onboarding', icon: 'flag', items: [
    { key: 'ob.view', label: "Onboarding — ko'rish", desc: "Yangi xodimlarning moslashuv rejalari va natijalari" },
    { key: 'ob.edit', label: 'Onboarding rejalar/shablonlar/testlarni tahrirlash', desc: "Reja boshlash, topshiriq belgilash, fikr, qaror, shablon va testlar" },
    { key: 'ob.delete', label: "Onboarding rejasini o'chirish", desc: "Rejani topshiriqlari va fikrlari bilan o'chirish" },
    { key: 'ob.izoh', label: 'Onboarding — kuzatish va izoh yozish', desc: "Izoh, qo'ng'iroq zapisi va AI tahlili (kompaniyaga biriktirilgan hisob ham o'z kompaniyasida)" },
    { key: 'ob.baza', label: 'Onboarding bazasini tahrirlash', desc: "Kontent (produktlar, skriptlar), kunlik reja, nazorat sozlamalari va qo'ng'iroq chek-listi" }] },
  { key: 'shartnoma', label: 'Shartnoma ishlari', icon: 'clipcheck', items: [
    { key: 'ly.view', label: "Shartnoma ishlari — ko'rish", desc: "Kelishilgan ishlar ro'yxati va bajarilish holati" },
    { key: 'ly.edit', label: 'Belgilash va tahrirlash', desc: "Bajarildi belgisi, ish qo'shish, tahrirlash va o'chirish" }] },
  { key: 'tuzilma', label: 'Tashkiliy tuzilma', icon: 'org', items: [
    { key: 'org.view', label: "Tashkiliy tuzilma — ko'rish", desc: "Org sxema, bo'limlar, lavozimlar, shtat jadvali va yo'riqnomalar (maoshsiz)" },
    { key: 'org.edit', label: "Tuzilmani tahrirlash", desc: "Bo'lim, lavozim va filial qo'shish, tahrirlash, o'chirish, sxemada ko'chirish" },
    { key: 'org.doc', label: "Yo'riqnomalarni yuritish", desc: "Lavozim yo'riqnomasini yaratish, tasdiqlash va o'chirish" },
    { key: 'org.salary', label: "Daraja (grade) va maoshni ko'rish/tahrirlash", desc: "Lavozimning grade va maosh oralig'i (boshqalarga serverdan yuborilmaydi)" }] },
  { key: 'dashboard', label: 'Dashboard', icon: 'chart', items: [
    { key: 'stat.emp', label: 'Xodimlar statistikasi', desc: "Xodimlar bo'yicha diagrammalar" },
    { key: 'stat.rek', label: 'Rekruting statistikasi', desc: "Vakansiya va nomzodlar bo'yicha diagrammalar" },
    { key: 'stat.enps', label: 'eNPS dashboard', desc: "Xodimlar so'rovnomasi natijalari" },
    { key: 'pdf', label: 'PDF yuklab olish', desc: "Statistika va shartnoma ishlarini PDF qilib yuklash" }] },
  { key: 'tizim', label: 'Tizim', icon: 'gear', admin: true, items: [
    { key: 'sys.settings', label: 'Sozlamalar va foydalanuvchilar', desc: "Foydalanuvchi qo'shish, rol berish, parolni tiklash" },
    { key: 'sys.journal', label: 'Jurnal', desc: "Tizimdagi barcha amallar tarixi" },
    { key: 'sys.huquq', label: 'Huquqlar', desc: "Profillar va ruxsatlarni boshqarish" }] }
];
// Bog'liqlik: kalit -> u talab qiladigan "ko'rish" kaliti
  var DEPS = {
  'kanban.edit': 'kanban.view', 'kanban.delete': 'kanban.view', 'kanban.ai': 'kanban.view', 'vak.edit': 'vak.view', 'vak.delete': 'vak.view',
  'task.all': 'task.view', 'task.edit': 'task.view', 'emp.edit': 'emp.view', 'emp.export': 'emp.view',
  'ob.edit': 'ob.view', 'ob.delete': 'ob.view', 'ob.izoh': 'ob.view', 'ob.baza': 'ob.view', 'ly.edit': 'ly.view',
  'org.edit': 'org.view', 'org.doc': 'org.view', 'org.salary': 'org.view'
};
// Standart ruxsatlar = huquqlar moduli kiritilishidan oldingi rollar xatti-harakati bilan bir xil
  var DEFAULTS = {
  hr: ['bosh', 'kanban.view', 'kanban.edit', 'kanban.delete', 'kanban.ai', 'vak.view', 'vak.edit', 'task.view', 'task.all', 'task.edit', 'emp.view', 'emp.edit', 'emp.export',
    'ob.view', 'ob.edit', 'ob.baza', 'ob.izoh', 'ly.view', 'ly.edit', 'org.view', 'org.edit', 'org.doc', 'org.salary', 'stat.emp', 'stat.rek', 'stat.enps', 'pdf'],
  rekruter: ['bosh', 'kanban.view', 'kanban.edit', 'kanban.ai', 'vak.view', 'vak.edit', 'task.view', 'task.edit', 'org.view', 'stat.rek', 'pdf'],
  founder: ['rahbar', 'stat.emp', 'stat.rek', 'stat.enps', 'pdf'],
  ceo: ['rahbar', 'stat.emp', 'stat.rek', 'stat.enps', 'pdf']
};
  HRG.PERMS = { groups: GROUPS, deps: DEPS, defaults: DEFAULTS, labels: { admin: 'Administrator', hr: 'HR mutaxassisi', rekruter: 'Rekruter', founder: "Ta'sischi (Founder)", ceo: 'Bosh direktor (CEO)' } };
})();

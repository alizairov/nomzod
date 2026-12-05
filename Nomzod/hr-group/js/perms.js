/* HR Group — ruxsatlar katalogi (faqat DEMO rejimi uchun: js/mock.js). Haqiqiy tizimda katalog serverdan keladi (HRGroup.gs: PERM_GROUPS).
   Ikkala joy bir xil bo'lishi kerak: o'zgartirsangiz, HRGroup.gs bilan birga yangilang. */
(function () {
  'use strict';
  var HRG = window.HRG;
  var GROUPS = [
  { key: 'umumiy', label: 'Umumiy', icon: 'home', items: [
    { key: 'bosh', label: 'Bosh sahifa', desc: "Statistik ko'rsatkichlar va diqqat talab qiladigan ishlar" }] },
  { key: 'rekruting', label: 'Rekruting', icon: 'kanban', items: [
    { key: 'kanban.view', label: "Kanban — ko'rish", desc: "Nomzodlar doskasi va nomzod kartalarini ochish" },
    { key: 'kanban.edit', label: "Kanban — nomzod qo'shish/tahrirlash/ko'chirish", desc: "Nomzod qo'shish, tahrirlash, bosqichga o'tkazish, izoh va arxivlash" },
    { key: 'kanban.delete', label: "Nomzodni o'chirish", desc: "Nomzodni butunlay o'chirish (qaytarib bo'lmaydi)" },
    { key: 'vak.view', label: "Vakansiyalar — ko'rish", desc: "Filiallardan kelgan vakansiya so'rovlari" },
    { key: 'vak.edit', label: "Vakansiya holatini o'zgartirish", desc: "Holat, mas'ul HR va HR izohini o'zgartirish" }] },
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
    { key: 'ob.delete', label: "Onboarding rejasini o'chirish", desc: "Rejani topshiriqlari va fikrlari bilan o'chirish" }] },
  { key: 'shartnoma', label: 'Shartnoma ishlari', icon: 'clipcheck', items: [
    { key: 'ly.view', label: "Shartnoma ishlari — ko'rish", desc: "Kelishilgan ishlar ro'yxati va bajarilish holati" },
    { key: 'ly.edit', label: 'Belgilash va tahrirlash', desc: "Bajarildi belgisi, ish qo'shish, tahrirlash va o'chirish" }] },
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
  'kanban.edit': 'kanban.view', 'kanban.delete': 'kanban.view', 'vak.edit': 'vak.view',
  'task.all': 'task.view', 'task.edit': 'task.view', 'emp.edit': 'emp.view', 'emp.export': 'emp.view',
  'ob.edit': 'ob.view', 'ob.delete': 'ob.view', 'ly.edit': 'ly.view'
};
// Standart ruxsatlar = huquqlar moduli kiritilishidan oldingi rollar xatti-harakati bilan bir xil
  var DEFAULTS = {
  hr: ['bosh', 'kanban.view', 'kanban.edit', 'kanban.delete', 'vak.view', 'vak.edit', 'task.view', 'task.all', 'task.edit', 'emp.view', 'emp.edit', 'emp.export',
    'ob.view', 'ob.edit', 'ly.view', 'ly.edit', 'stat.emp', 'stat.rek', 'stat.enps', 'pdf'],
  rekruter: ['bosh', 'kanban.view', 'kanban.edit', 'vak.view', 'vak.edit', 'task.view', 'task.edit', 'stat.rek', 'pdf']
};
  HRG.PERMS = { groups: GROUPS, deps: DEPS, defaults: DEFAULTS, labels: { admin: 'Administrator', hr: 'HR mutaxassisi', rekruter: 'Rekruter' } };
})();

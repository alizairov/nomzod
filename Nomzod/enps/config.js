/* eNPS so'rovnomasi sozlamalari. endpoint — Google Apps Script web app URL (apps-script/EnpsSorovnoma.gs deploy qilingandan keyin chiqadi), masalan "https://script.google.com/macros/s/.../exec". Bo'sh bo'lsa, forma ichki ro'yxatlar bilan ochiladi, lekin hech narsa yubormaydi.
   period — so'rov davri (to'lqini), masalan "2026-Q4". Jadvaldagi "Sozlamalar" varag'ida "Faol davr" to'ldirilgan bo'lsa, o'sha qiymat ustun turadi. */
window.ENPS_CONFIG = { endpoint: "https://script.google.com/macros/s/AKfycbxXUNOIBwtTu7beAuq1PmcSIO6uDwrRnHJbIoBaxGGDmsXotv2Lmudx3jNqKQAlqWKklQ/exec", period: "2026-Q4",
  // HR Group Apps Script web app URL (hr-group/config.js dagi endpoint bilan bir xil): filiallar ro'yxati «Tashkiliy tuzilma > Filiallar»dan olinadi. Bo'sh bo'lsa yoki xato bo'lsa, o'z ro'yxati ishlatiladi.
  orgEndpoint: "https://script.google.com/macros/s/AKfycbyRmg5TbpU_oumspSjqDiFPR1SIjm6tZFmphc1XfB1PbjcHZOoq_LJGo7tc-hnnIbOv/exec" };

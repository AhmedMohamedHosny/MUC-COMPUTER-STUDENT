/**
 * MUC Student Portal — Faculty of Computers & Artificial Intelligence (CSAI)
 * Production Configuration (Same-Origin Gateway)
 */
export const CONFIG = {
  apiBaseUrl: "",
  faculty: {
    nameAr: "كلية الحاسبات والذكاء الاصطناعي",
    nameEn: "Faculty of Computers & Artificial Intelligence",
    shortCode: "CSAI",
    defaultDepartment: "البرنامج العام — حاسبات وذكاء اصطناعي"
  },
  geofence: {
    enabled: true,
    lat: 29.8437400,
    lng: 31.3613829,
    radiusMeters: 450
  },
  semester: {
    name: "الفصل الدراسي الأول 2026/2027"
  },
  attendance: {
    pinRefreshIntervalMs: 10000,
    pulseRefreshIntervalMs: 2500,
    lateThresholdMinutes: 15
  }
};

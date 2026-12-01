// Peta & Jaringan Jalan Skala Besar PuncakPintar 3D
// Mengacu 1:1 pada jaringan Google Maps koridor Tol Jagorawi/Bocimi -> Gadog -> Megamendung -> Cisarua -> Taman Safari -> Puncak Pass
// Orientasi Peta: Utara (-Z), Selatan (+Z), Barat (-X), Timur (+X)

export function getTerrainHeight(x, z) {
  // Medan datar di area Tol Jagorawi & Ciawi (x <= -12), menanjak mulus ke Cisarua -> Puncak Pass
  const t = Math.max(0, Math.min(1, (x + 13) / 42));
  const puncakSlope = t * t * (3 - 2 * t) * 4.1;

  // Bukit Pelangi & Gunung Geulis (Bypass Utara)
  const dxBP = x - (-5.2);
  const dzBP = z - (-2.5);
  const bukitPelangi = 0.95 * Math.exp(-(dxBP * dxBP + dzBP * dzBP) / 18.0);

  // Lereng Pegunungan Puncak Pass Selatan & Utara
  const dxGP = x - 24.5;
  const dzGP = z - 14.5;
  const gunungSelatan = 2.2 * Math.exp(-(dxGP * dxGP + dzGP * dzGP) / 42.0);

  const dxUtara = x - 21.0;
  const dzUtara = z - (-9.0);
  const bukitUtara = 1.9 * Math.exp(-(dxUtara * dxUtara + dzUtara * dzUtara) / 36.0);

  return Number((puncakSlope + bukitPelangi + gunungSelatan + bukitUtara).toFixed(3));
}

export const CORRIDORS = [
  {
    id: 1,
    code: 'COR-CISARUA',
    name: 'Jl. Raya Puncak (Gadog – Cisarua – Puncak Pass)',
    route: 'Simpang Gadog → Vimala/Cikopo → Pasir Angin → Megamendung/Cimory → Cilember → Grand Ussu → Pasar Cisarua → RS Paru → Gunung Mas → Puncak Pass',
    priorityLabel: 'Prioritas 1 (Utama)',
    is_priority: true,
    base_capacity_per_min: 55,
    risk_rain_factor: 1.35,
    baseTravelMin: 42,
    characteristic: 'Arteri utama lebar dari Simpang Gadog menuju Cisarua hingga Puncak Pass; rawan antrean merging Gadog, Cikopo, Cilember, Simpang Hankam, Pasar Cisarua & Pertigaan Safari.',
    points: [
      [-12.5, 0.05, 4.6], // 0. Simpang Gadog (Exit 47) & Masjid Agung Harakatul Jannah
      [-8.8, 0.18, 4.8],  // 1. Vimala Hills / Simpang Jl. Cikopo Sel.
      [-5.5, 0.35, 3.8],  // 2. Tikungan Pasir Angin & Jembatan Sungai
      [-2.2, 0.58, 4.2],  // 3. MiniMania / Simpang Megamendung (Temu Bukit Pelangi)
      [1.2, 0.85, 4.4],   // 4. Cimory Dairyland Riverside & Jl. Cijulang
      [3.0, 1.05, 5.2],   // 5. Tikungan Sungai Cilember & Enchanting Valley
      [4.5, 1.2, 5.0],    // 6. RM Pagi Sore / Jl. Adhijaksa
      [6.0, 1.32, 4.2],   // 7. Simpang 4 Grand Ussu (Jl. Alt Cisarua & Jl. Hankam)
      [9.5, 1.55, 3.0],   // 8. Royal Safari Garden & Pasar Cisarua + Jl. Siliwangi
      [14.8, 2.05, 4.0],  // 9. Pertigaan Taman Safari (RS Paru & The Rizen)
      [20.0, 2.55, 4.6],  // 10. The Jayakarta / KFC Tugu Puncak (Jl. Gandamanah)
      [24.5, 3.05, 5.2],  // 11. Rest Area Gunung Mas & Riung Gunung
      [28.6, 3.65, 6.2],  // 12. Kelokan Hairpin Puncak Pass
      [28.2, 3.95, 9.2],  // 13. Tanjakan Puncak Pass
      [31.5, 4.25, 10.8], // 14. Puncak Pass Bogor–Cianjur
    ],
    landmarks: [
      { name: 'Simpang Gadog & Harakatul Jannah', pos: [-12.5, 1.6, 4.6], isGadog: true },
      { name: 'Pasir Angin', pos: [-5.5, 1.6, 3.3] },
      { name: 'Megamendung / Cimory', pos: [1.2, 1.9, 4.4] },
      { name: 'Simpang Grand Ussu / Hankam', pos: [6.0, 2.4, 4.2] },
      { name: 'Pasar Cisarua', pos: [9.5, 2.7, 3.0] },
      { name: 'Pertigaan Taman Safari', pos: [14.8, 3.1, 4.0] },
      { name: 'Gunung Mas & Puncak Pass', pos: [26.5, 4.4, 6.2] },
    ],
  },
  {
    id: 2,
    code: 'COR-JAGORAWI',
    name: 'Tol Jagorawi – Tol Bocimi (Katulampa – Gadog – Ciawi)',
    route: 'Exit Sentul Selatan → Exit 42 Katulampa → Rest Area 45A / GT Ciawi → Exit 47 Simpang Gadog → Exit 48 Ciawi / Bocimi',
    priorityLabel: 'Akses Tol Utama',
    is_priority: false,
    is_toll: true,
    base_capacity_per_min: 85,
    risk_rain_factor: 1.1,
    baseTravelMin: 20,
    characteristic: 'Ruas bebas hambatan Tol Jagorawi hingga Tol Bocimi yang menyempit di Exit 47 Simpang Gadog.',
    points: [
      [-18.2, 0.0, -17.5], // Arah Jakarta / Sentul Utara
      [-17.8, 0.0, -10.5], // Exit Sentul Selatan
      [-17.5, 0.0, -4.5],  // Exit 42 Bogor Selatan / Katulampa
      [-16.2, 0.0, 1.2],   // Rest Area KM 45A & Gerbang Tol Ciawi
      [-12.5, 0.05, 4.6],  // Exit 47 Simpang Gadog
      [-13.5, 0.0, 11.5],  // Exit 48 Ciawi / Lanjut Tol Bocimi (Sukabumi)
    ],
    landmarks: [
      { name: 'Exit Sentul Selatan', pos: [-17.8, 1.2, -10.5] },
      { name: 'Exit 42 Katulampa', pos: [-17.5, 1.2, -4.5] },
      { name: 'GT Ciawi / KM 45A', pos: [-16.2, 1.5, 1.2] },
      { name: 'Tol Bocimi (Exit 48)', pos: [-13.5, 1.2, 11.0] },
    ],
  },
  {
    id: 3,
    code: 'COR-SENTUL',
    name: 'Bypass Utara: Sentul – Gunung Geulis – Bukit Pelangi',
    route: 'Exit Sentul / Katulampa → Gunung Geulis → Bukit Pelangi → Simpang Megamendung',
    priorityLabel: 'Bypass Utara',
    is_priority: false,
    base_capacity_per_min: 38,
    risk_rain_factor: 1.5,
    baseTravelMin: 32,
    characteristic: 'Koridor alternatif utara melewati Gunung Geulis & Bukit Pelangi untuk mem-bypass GT Ciawi dan Simpang Gadog.',
    points: [
      [-17.8, 0.0, -10.5], // Exit Sentul Selatan
      [-11.5, 0.55, -7.2], // Gunung Geulis / Lembur
      [-5.2, 1.25, -2.5],  // Bukit Pelangi (Rainbow Hills)
      [-2.2, 0.58, 4.2],   // Tembus Simpang Megamendung
    ],
    landmarks: [
      { name: 'Gunung Geulis', pos: [-11.5, 1.6, -7.2] },
      { name: 'Bukit Pelangi', pos: [-5.2, 2.2, -2.5] },
    ],
  },
  {
    id: 4,
    code: 'COR-CIAWI',
    name: 'Jl. Raya Tajur – Cibadak – Gadog (Arteri Bogor)',
    route: 'Tajur / Boxies → Simpang Ciawi / Jl. Raya Cibadak → Masjid Harakatul Jannah / Gadog',
    priorityLabel: 'Arteri Pengumpan',
    is_priority: false,
    base_capacity_per_min: 52,
    risk_rain_factor: 1.2,
    baseTravelMin: 18,
    characteristic: 'Arus arteri lebar dari Kota Bogor / Tajur & Jl. Raya Cibadak yang bertemu di Simpang Gadog.',
    points: [
      [-23.0, 0.0, 5.5],  // Tajur / Boxies 123
      [-17.5, 0.02, 5.4], // Simpang Ciawi / Cibadak
      [-12.5, 0.05, 4.6], // Simpang Gadog / Harakatul Jannah
    ],
    landmarks: [
      { name: 'Jl. Raya Tajur / Ciawi', pos: [-20.5, 1.1, 5.5] },
    ],
  },
  {
    id: 5,
    code: 'COR-SAFARI',
    name: 'Jl. Taman Safari (Kapten Harun Kabir)',
    route: 'Pertigaan RS Paru → Hotel Seruni / Jl. Surya Kencana → The Lake House / Simpang HeHa → Taman Safari Indonesia',
    priorityLabel: 'Koridor Wisata Safari',
    is_priority: false,
    base_capacity_per_min: 42,
    risk_rain_factor: 1.3,
    baseTravelMin: 14,
    characteristic: 'Jalan kolektor lebar 3,3 km menuju Taman Safari Indonesia melewati Seruni, The Lake House & Simpang HeHa Waterfall.',
    points: [
      [14.8, 2.05, 4.0],  // Pertigaan Taman Safari (RS Paru & The Rizen)
      [15.3, 2.25, 6.3],  // Barracks Cafe & Jl. Surya Kencana / Seruni
      [15.2, 2.45, 8.9],  // The Lake House & Simpang HeHa Waterfall
      [16.0, 2.75, 11.8], // Gerbang Taman Safari Indonesia & Safari Resort
    ],
    landmarks: [
      { name: 'Jl. Taman Safari', pos: [15.4, 3.0, 6.8] },
      { name: 'Taman Safari Indonesia', pos: [16.0, 3.6, 11.8] },
    ],
  },
  {
    id: 6,
    code: 'COR-CIKOPO',
    name: 'Bypass Selatan: Jl. Cikopo Sel. – Cidokom – Alt Cisarua',
    route: 'Masjid Harakatul Jannah → Vimala Hills / Jl. Cikopo Sel. → Cidokom → Jl. Lembah Nyiur → Jl. Alt Cisarua (Grand Ussu)',
    priorityLabel: 'Bypass Selatan',
    is_priority: false,
    base_capacity_per_min: 40,
    risk_rain_factor: 1.35,
    baseTravelMin: 26,
    characteristic: 'Koridor kolektor selatan yang menghubungkan Gadog ke Grand Ussu lewat Jl. Cikopo Selatan & Jl. Alternatif Cisarua (lewati macet Megamendung & Cilember).',
    points: [
      [-12.5, 0.05, 4.6], // Simpang Harakatul Jannah / Gadog
      [-9.0, 0.22, 8.2],  // Vimala Hills & Pullman Ciawi
      [-2.2, 0.6, 9.2],   // Cikopo Selatan / Cidokom
      [3.2, 1.1, 8.2],    // Jl. Lembah Nyiur
      [6.0, 1.32, 4.2],   // Tembus Simpang 4 Grand Ussu / Jl. Alt Cisarua
    ],
    landmarks: [
      { name: 'Jl. Cikopo Selatan', pos: [-5.5, 1.2, 9.0] },
      { name: 'Jl. Alternatif Cisarua', pos: [3.5, 1.8, 7.6] },
    ],
  },
  {
    id: 7,
    code: 'COR-HANKAM',
    name: 'Lingkar Utara: Jl. Adhijaksa – Cilember – Jl. Hankam',
    route: 'RM Pagi Sore (Jl. Adhijaksa) → Jogjogan → Curug Cilember (Jl. Ptp) → Jl. Hankam (Grand Ussu)',
    priorityLabel: 'Lingkar Cilember',
    is_priority: false,
    base_capacity_per_min: 36,
    risk_rain_factor: 1.4,
    baseTravelMin: 16,
    characteristic: 'Lingkar kolektor utara Cisarua yang memutar melewati Jogjogan & Curug Cilember untuk menghindari kepadatan sekitar Grand Ussu.',
    points: [
      [4.5, 1.2, 5.0],   // RM Pagi Sore / Jl. Adhijaksa
      [4.2, 1.4, 1.4],   // Jogjogan / Masjid Al-Hidayah
      [8.0, 1.65, 0.2],  // Curug Cilember / Jl. Ptp
      [6.0, 1.32, 4.2],  // Simpang Jl. Hankam / Grand Ussu
    ],
    landmarks: [
      { name: 'Jl. Hankam / Cilember', pos: [6.8, 2.1, 0.6] },
    ],
  },
];

// Jaringan Jalan Penghubung Besar & Pertigaan Kritis Google Maps
export const SIDE_JUNCTIONS = [
  {
    id: 'katulampa-pelangi',
    name: 'Koneksi Exit 42 Katulampa – Gunung Geulis',
    shortName: 'Exit 42 → Gn. Geulis',
    points: [
      [-17.5, -4.5],
      [-11.5, -7.2],
    ],
    width: 0.72,
    severity: 'Sedang',
    cause: 'Jalur pengumpan dari Exit 42 Tol Jagorawi (Bogor Selatan) menuju koridor Bukit Pelangi.',
  },
  {
    id: 'pasir-angin-link',
    name: 'Penghubung Bukit Pelangi – Pasir Angin Pas',
    shortName: 'Bukit Pelangi ↔ Pasir Angin',
    points: [
      [-5.2, -2.5],
      [-5.5, 3.3],
    ],
    width: 0.74,
    severity: 'Tinggi',
    cause: 'Turunan curam & tikungan tajam Pasir Angin yang menyambungkan Bukit Pelangi ke jembatan Jl. Raya Puncak.',
  },
  {
    id: 'cijulang-kopo',
    name: 'Penghubung Jl. Cijulang – Jl. Kopo ↔ Cikopo Sel.',
    shortName: 'Jl. Cijulang / Kopo ↔ Cikopo',
    points: [
      [1.2, 4.4],
      [-0.5, 6.8],
      [-2.2, 9.2],
    ],
    width: 0.66,
    severity: 'Sedang',
    cause: 'Jalan penghubung tengah antara Cimory/MiniMania dengan koridor Jl. Cikopo Selatan.',
  },
  {
    id: 'hankam-usssu',
    name: 'Simpang 4 Grand Ussu (Jl. Alt Cisarua ↔ Jl. Hankam)',
    shortName: 'Simpang 4 Grand Ussu',
    points: [
      [6.0, 4.2],
      [7.8, 2.4],
    ],
    width: 0.72,
    severity: 'Sangat Tinggi',
    cause: 'Pertemuan arus Bypass Selatan (Alt Cisarua), Lingkar Utara (Jl. Hankam) & angkot di depan Grand Ussu.',
  },
  {
    id: 'pasar-siliwangi-citra',
    name: 'Pasar Cisarua – Jl. Siliwangi & Jl. Citra',
    shortName: 'Ps. Cisarua / Jl. Siliwangi',
    points: [
      [9.5, 3.0],
      [11.4, 0.8],
      [14.2, 1.4],
    ],
    width: 0.72,
    severity: 'Sangat Tinggi',
    cause: 'Pasar tumpah Cisarua, angkot biru ngetem, akses Royal Safari Garden & Jl. Siliwangi – Jl. Citra.',
  },
  {
    id: 'citeko-loop',
    name: 'Koridor Jl. Citeko (Pasar Cisarua ↔ Jl. Taman Safari)',
    shortName: 'Jl. Citeko ↔ Safari',
    points: [
      [9.5, 3.0],
      [10.2, 7.6],
      [14.8, 8.6],
    ],
    width: 0.7,
    severity: 'Tinggi',
    cause: 'Jalur lebar selatan Pasar Cisarua melewati Citeko Hills menuju HeHa Waterfall & Jl. Taman Safari.',
  },
  {
    id: 'gandamanah-sukamaju',
    name: 'Jl. Gandamanah & Sukamaju 1 (Jayakarta ↔ Timur Safari)',
    shortName: 'Jl. Gandamanah ↔ Safari',
    points: [
      [20.0, 4.6],
      [18.8, 8.4],
      [16.0, 11.8],
    ],
    width: 0.68,
    severity: 'Sedang',
    cause: 'Jalan kolektor timur dari The Jayakarta / KFC Tugu Puncak menuju area kebun teh & Taman Safari.',
  },
  {
    id: 'neglasari-puncakpass',
    name: 'Pintas Utara Jl. Kp. Neglasari (Gunung Mas ↔ Puncak Pass)',
    shortName: 'Jl. Kp. Neglasari',
    points: [
      [24.5, 5.2],
      [26.2, 2.2],
      [29.8, 9.8],
    ],
    width: 0.66,
    severity: 'Sedang',
    cause: 'Jalur alternatif lereng utara Gunung Mas menuju Puncak Pass & akses Telaga Saat.',
  },
];

// Titik penyebab macet nyata Google Maps dari Simpang Gadog -> Taman Safari -> Puncak Pass
export const BOTTLENECKS = [
  {
    id: 'gadog',
    title: 'Simpang Gadog & Masjid Harakatul Jannah',
    pos: [-12.5, 0.2, 4.6],
    causeBusy: 'Merging Tol Jagorawi + Arteri Ciawi menyempit + gate buka-tutup One-Way.',
    causeClear: 'Arus keluar Tol Jagorawi di Simpang Gadog terpantau lancar.',
  },
  {
    id: 'cimory-cilember',
    title: 'Cimory Riverside – Tikungan Cilember',
    pos: [2.2, 0.95, 5.4],
    causeBusy: 'Antrean parkir Cimory Dairyland + tikungan S jembatan Cilember & akses Enchanting Valley.',
    causeClear: 'Lintasan Cimory & jembatan Cilember mengalir lancar.',
  },
  {
    id: 'hankam-pasar',
    title: 'Simpang Grand Ussu – Pasar Cisarua (Terparah)',
    pos: [7.8, 1.45, 3.6],
    causeBusy: 'Simpang 4 Alt Cisarua/Jl. Hankam + aktivitas Pasar Cisarua, angkot biru ngetem & Jl. Siliwangi.',
    causeClear: 'Simpang Grand Ussu & Pasar Cisarua relatif lancar tanpa antrean panjang.',
  },
  {
    id: 'pertigaan-safari',
    title: 'Pertigaan Taman Safari (RS Paru / The Rizen)',
    pos: [14.8, 2.05, 4.0],
    causeBusy: 'Kendaraan belok kanan masuk Jl. Taman Safari (3,3 km) memotong arus turun Puncak Pass.',
    causeClear: 'Belokan menuju Jl. Taman Safari terpantau lancar.',
  },
];

export const ONE_WAY_SCHEDULES = [
  { id: 1, corridor_id: 1, day_type: 'Normal', start_hour: 0, end_hour: 7, direction: 'TWO_WAY', label: 'Dua Arah Normal', notes: 'Arus dini hari & pagi dari Tol Jagorawi lengang di kedua arah.' },
  { id: 2, corridor_id: 1, day_type: 'Akhir Pekan', start_hour: 7, end_hour: 12, direction: 'UP', label: 'One-Way NAIK (ke Puncak)', notes: 'Prioritas arus naik dari Tol Jagorawi menuju Cisarua/Puncak.' },
  { id: 3, corridor_id: 1, day_type: 'Akhir Pekan', start_hour: 12, end_hour: 13, direction: 'TRANSITION', label: 'Persiapan Buka-Tutup', notes: 'Petugas mensterilkan jalur di Simpang Gadog.' },
  { id: 4, corridor_id: 1, day_type: 'Akhir Pekan', start_hour: 13, end_hour: 17, direction: 'DOWN', label: 'One-Way TURUN (ke Jagorawi)', notes: 'Jalur naik dari GT Ciawi ditutup; prioritas arus turun ke Jakarta.' },
  { id: 5, corridor_id: 1, day_type: 'Normal', start_hour: 17, end_hour: 24, direction: 'TWO_WAY', label: 'Dua Arah Normal (Malam)', notes: 'Arus sore/malam kembali dua arah dan berangsur lancar.' },
];

export const WEATHER_FORECASTS = {
  0: { condition: 'Sejuk Berembun', tempC: 18, rain_probability: 10, fog_warning: false, isRainHeavy: false },
  1: { condition: 'Sejuk Berembun', tempC: 18, rain_probability: 10, fog_warning: false, isRainHeavy: false },
  2: { condition: 'Sejuk Berembun', tempC: 18, rain_probability: 10, fog_warning: false, isRainHeavy: false },
  3: { condition: 'Sejuk Berembun', tempC: 18, rain_probability: 10, fog_warning: false, isRainHeavy: false },
  4: { condition: 'Sejuk Berembun', tempC: 18, rain_probability: 10, fog_warning: false, isRainHeavy: false },
  5: { condition: 'Cerah Berembun', tempC: 19, rain_probability: 10, fog_warning: false, isRainHeavy: false },
  6: { condition: 'Cerah Berawan', tempC: 20, rain_probability: 10, fog_warning: false, isRainHeavy: false },
  7: { condition: 'Cerah Berawan', tempC: 22, rain_probability: 15, fog_warning: false, isRainHeavy: false },
  8: { condition: 'Cerah', tempC: 24, rain_probability: 15, fog_warning: false, isRainHeavy: false },
  9: { condition: 'Berawan', tempC: 25, rain_probability: 25, fog_warning: false, isRainHeavy: false },
  10: { condition: 'Berawan Tebal', tempC: 24, rain_probability: 35, fog_warning: false, isRainHeavy: false },
  11: { condition: 'Hujan Ringan', tempC: 22, rain_probability: 60, fog_warning: false, isRainHeavy: false },
  12: { condition: 'Hujan Ringan', tempC: 22, rain_probability: 65, fog_warning: true, isRainHeavy: false },
  13: { condition: 'Hujan Lebat', tempC: 20, rain_probability: 85, fog_warning: true, isRainHeavy: true },
  14: { condition: 'Hujan Lebat + Kabut', tempC: 19, rain_probability: 90, fog_warning: true, isRainHeavy: true },
  15: { condition: 'Hujan Sedang + Kabut', tempC: 20, rain_probability: 75, fog_warning: true, isRainHeavy: true },
  16: { condition: 'Gerimis Berkabut', tempC: 20, rain_probability: 50, fog_warning: true, isRainHeavy: false },
  17: { condition: 'Berawan Sejuk', tempC: 21, rain_probability: 30, fog_warning: false, isRainHeavy: false },
  18: { condition: 'Sejuk Berkabut Tipis', tempC: 19, rain_probability: 20, fog_warning: false, isRainHeavy: false },
  19: { condition: 'Sejuk Malam Cerah', tempC: 19, rain_probability: 15, fog_warning: false, isRainHeavy: false },
  20: { condition: 'Sejuk Malam', tempC: 19, rain_probability: 10, fog_warning: false, isRainHeavy: false },
  21: { condition: 'Sejuk Malam', tempC: 18, rain_probability: 10, fog_warning: false, isRainHeavy: false },
  22: { condition: 'Sejuk Malam', tempC: 18, rain_probability: 10, fog_warning: false, isRainHeavy: false },
  23: { condition: 'Sejuk Malam', tempC: 18, rain_probability: 10, fog_warning: false, isRainHeavy: false },
};

export function getTrafficSnapshot(corridorId, hour, options = {}) {
  const { isWeekend = true, minuteFraction = 0, liveWeather = null } = options;
  const weather = liveWeather || WEATHER_FORECASTS[hour] || WEATHER_FORECASTS[10];
  const schedule = getOneWayForHour(hour, isWeekend);

  const profiles = {
    1: {
      5: [24, 'Lancar', 5, 'Langsung lancar'],
      6: [38, 'Lancar', 10, 'Langsung lancar'],
      7: [58, 'Padat', 22, '08.15 WIB (arus one-way naik stabil)'],
      8: [74, 'Padat', 35, '11.30 WIB'],
      9: [92, 'Macet', 55, '14.30 WIB (pasca arus turun dibuka)'],
      10: [98, 'Macet', 68, '14.30 WIB (antrean Simpang Gadog & Pasar Cisarua terurai)'],
      11: [86, 'Macet', 50, '14.30 WIB'],
      12: [76, 'Padat', 40, '14.30 WIB (transisi buka-tutup selesai)'],
      13: [88, 'Macet', 58, '16.15 WIB (setelah puncak arus turun)'],
      14: [94, 'Macet', 62, '16.30 WIB (volume turun mulai melandai)'],
      15: [79, 'Padat', 38, '16.45 WIB'],
      16: [64, 'Padat', 25, '17.30 WIB'],
      17: [44, 'Lancar', 12, 'Sudah mulai lancar'],
      18: [32, 'Lancar', 8, 'Sudah lancar'],
    },
    2: {
      5: [26, 'Lancar', 2, 'Lancar'],
      6: [42, 'Lancar', 5, 'Lancar'],
      7: [64, 'Padat', 14, '08.30 WIB'],
      8: [80, 'Padat', 22, '11.00 WIB'],
      9: [94, 'Macet', 32, '13.30 WIB (ekor antrean GT Ciawi)'],
      10: [96, 'Macet', 36, '14.00 WIB (ekor antrean Simpang Gadog)'],
      11: [84, 'Padat', 24, '14.00 WIB'],
      12: [72, 'Padat', 18, '14.15 WIB'],
      13: [68, 'Padat', 16, '15.00 WIB'],
      14: [70, 'Padat', 18, '16.00 WIB'],
      15: [60, 'Padat', 14, '16.30 WIB'],
      16: [52, 'Lancar', 8, 'Lancar'],
      17: [44, 'Lancar', 5, 'Lancar'],
      18: [34, 'Lancar', 4, 'Lancar'],
    },
    3: {
      5: [12, 'Lancar', 0, 'Lancar'],
      6: [16, 'Lancar', 0, 'Lancar'],
      7: [24, 'Lancar', 5, 'Lancar'],
      8: [30, 'Lancar', 8, 'Lancar'],
      9: [38, 'Padat', 14, '11.00 WIB'],
      10: [44, 'Padat', 18, '11.30 WIB'],
      11: [36, 'Padat', 12, '12.30 WIB'],
      12: [32, 'Lancar', 8, 'Lancar'],
      13: [42, 'Padat', 18, '15.30 WIB (waspada hujan & kabut)'],
      14: [48, 'Macet', 26, '16.00 WIB (hujan lebat + penyempitan)'],
      15: [40, 'Padat', 16, '16.30 WIB'],
      16: [30, 'Lancar', 10, 'Lancar'],
      17: [22, 'Lancar', 5, 'Lancar'],
      18: [16, 'Lancar', 0, 'Lancar'],
    },
    4: {
      5: [18, 'Lancar', 2, 'Lancar'],
      6: [28, 'Lancar', 5, 'Lancar'],
      7: [46, 'Padat', 12, '09.00 WIB'],
      8: [62, 'Padat', 18, '10.30 WIB'],
      9: [74, 'Padat', 22, '11.30 WIB'],
      10: [78, 'Macet', 26, '12.30 WIB'],
      11: [68, 'Padat', 18, '13.00 WIB'],
      12: [62, 'Padat', 15, '14.00 WIB'],
      13: [58, 'Padat', 14, '14.30 WIB'],
      14: [60, 'Padat', 15, '15.30 WIB'],
      15: [64, 'Padat', 16, '16.30 WIB'],
      16: [70, 'Padat', 20, '17.30 WIB'],
      17: [54, 'Lancar', 10, 'Lancar'],
      18: [38, 'Lancar', 6, 'Lancar'],
    },
    5: {
      5: [10, 'Lancar', 0, 'Lancar'],
      6: [16, 'Lancar', 2, 'Lancar'],
      7: [28, 'Lancar', 4, 'Lancar'],
      8: [40, 'Padat', 10, '10.30 WIB'],
      9: [54, 'Macet', 18, '13.00 WIB (antrean gerbang Safari)'],
      10: [58, 'Macet', 22, '13.30 WIB (ekor antrean RS Paru)'],
      11: [50, 'Macet', 16, '14.00 WIB'],
      12: [42, 'Padat', 12, '14.30 WIB'],
      13: [44, 'Padat', 12, '15.30 WIB'],
      14: [48, 'Macet', 16, '16.30 WIB (arus keluar Safari)'],
      15: [46, 'Padat', 14, '17.00 WIB'],
      16: [36, 'Padat', 10, '17.30 WIB'],
      17: [24, 'Lancar', 4, 'Lancar'],
      18: [16, 'Lancar', 2, 'Lancar'],
    },
    6: {
      5: [12, 'Lancar', 0, 'Lancar'],
      6: [18, 'Lancar', 2, 'Lancar'],
      7: [26, 'Lancar', 6, 'Lancar'],
      8: [34, 'Padat', 10, '11.00 WIB'],
      9: [40, 'Padat', 14, '12.00 WIB'],
      10: [44, 'Padat', 16, '13.00 WIB'],
      11: [38, 'Padat', 12, '13.30 WIB'],
      12: [32, 'Lancar', 8, 'Lancar'],
      13: [36, 'Padat', 12, '15.00 WIB'],
      14: [42, 'Padat', 15, '16.00 WIB'],
      15: [34, 'Lancar', 8, 'Lancar'],
      16: [28, 'Lancar', 5, 'Lancar'],
      17: [20, 'Lancar', 2, 'Lancar'],
      18: [14, 'Lancar', 0, 'Lancar'],
    },
    7: {
      5: [10, 'Lancar', 0, 'Lancar'],
      6: [14, 'Lancar', 0, 'Lancar'],
      7: [20, 'Lancar', 4, 'Lancar'],
      8: [28, 'Lancar', 6, 'Lancar'],
      9: [34, 'Padat', 10, '11.30 WIB'],
      10: [38, 'Padat', 12, '12.30 WIB'],
      11: [32, 'Padat', 9, '13.00 WIB'],
      12: [28, 'Lancar', 6, 'Lancar'],
      13: [30, 'Lancar', 6, 'Lancar'],
      14: [34, 'Padat', 10, '15.30 WIB'],
      15: [28, 'Lancar', 6, 'Lancar'],
      16: [22, 'Lancar', 4, 'Lancar'],
      17: [16, 'Lancar', 0, 'Lancar'],
      18: [12, 'Lancar', 0, 'Lancar'],
    },
  };

  const defaultEvening = [28, 'Lancar', 4, 'Sedang lancar'];
  const nightMap = {
    0: [12, 'Lancar', 0, 'Lancar'],
    1: [10, 'Lancar', 0, 'Lancar'],
    2: [10, 'Lancar', 0, 'Lancar'],
    3: [12, 'Lancar', 0, 'Lancar'],
    4: [18, 'Lancar', 2, 'Lancar'],
    19: [28, 'Lancar', 4, 'Sedang lancar'],
    20: [24, 'Lancar', 2, 'Lancar'],
    21: [20, 'Lancar', 0, 'Lancar'],
    22: [16, 'Lancar', 0, 'Lancar'],
    23: [14, 'Lancar', 0, 'Lancar'],
  };

  const getEntry = (h) => profiles[corridorId]?.[h] || nightMap[h] || defaultEvening;
  const entry = getEntry(hour);
  const nextEntry = getEntry((hour + 1) % 24);
  const lerpFrac = Math.max(0, Math.min(1, minuteFraction));

  const baseCount = Math.round(entry[0] + (nextEntry[0] - entry[0]) * lerpFrac);
  const baseDelay = Math.round(entry[2] + (nextEntry[2] - entry[2]) * lerpFrac);

  const weekdayFactor = isWeekend ? 1.0 : 0.68;
  const vehicleCount = Math.max(6, Math.round(baseCount * weekdayFactor));
  const delayMin = Math.max(0, Math.round(baseDelay * weekdayFactor));

  const corridor = CORRIDORS.find((c) => c.id === corridorId);
  const capacity = corridor?.base_capacity_per_min || 55;
  const ratio = vehicleCount / capacity;
  const densityLevel =
    ratio >= 1.25 || (!isWeekend ? false : entry[1] === 'Macet' && lerpFrac < 0.5)
      ? 'Macet'
      : ratio >= 0.85
        ? 'Padat'
        : 'Lancar';

  const clearAt =
    densityLevel === 'Lancar'
      ? 'Sedang lancar'
      : isWeekend
        ? entry[3]
        : 'Lancar normal (Hari Kerja)';

  const rainPenalty = weather.isRainHeavy ? Math.round(delayMin * 0.2) : 0;

  return {
    corridor_id: corridorId,
    vehicle_count_per_min: vehicleCount,
    density_level: densityLevel,
    estimated_delay_min: delayMin + rainPenalty,
    total_travel_min: (corridor?.baseTravelMin || 35) + delayMin + rainPenalty,
    estimated_clear_at: clearAt,
    source_type: corridorId <= 2 ? 'YOLOv8 + ByteTrack (Simulasi)' : 'Pola Jaringan Cisarua',
    one_way_direction: schedule.direction,
  };
}

export function getOneWayForHour(hour, isWeekend = true) {
  if (!isWeekend) {
    return {
      id: 0,
      corridor_id: 1,
      day_type: 'Hari Kerja',
      start_hour: 0,
      end_hour: 24,
      direction: 'TWO_WAY',
      label: 'Dua Arah Normal (Hari Kerja)',
      notes: 'Pada hari kerja normal (Senin–Jumat), skema One-Way akhir pekan tidak diberlakukan kecuali situasi insidental.',
    };
  }
  return (
    ONE_WAY_SCHEDULES.find((s) => hour >= s.start_hour && hour < s.end_hour) ||
    ONE_WAY_SCHEDULES[0]
  );
}

// Destinasi Cisarua–Puncak dengan pos3D mengikuti peta skala besar Google Maps
export const DESTINATIONS = [
  {
    id: 1,
    corridor_id: 5,
    name: 'Taman Safari Indonesia',
    category: 'Wisata Keluarga',
    crowd_level: 'Ramai',
    kid_friendly: true,
    price_tier: 'Rp195k–255k',
    weather_safe_rain: true,
    is_partner: false,
    partner_promo: null,
    pos3D: [16.0, 2.75, 12.6],
    desc: 'Tujuan akhir Jl. Kapten Harun Kabir (3,3 km dari Pertigaan RS Paru); antrean gerbang masuk sering mengular.',
  },
  {
    id: 2,
    corridor_id: 1,
    name: 'Cimory Dairyland Riverside',
    category: 'Kuliner & Edukasi',
    crowd_level: 'Sedang',
    kid_friendly: true,
    price_tier: 'Rp35k–85k',
    weather_safe_rain: true,
    is_partner: true,
    partner_promo: 'Diskon 15% Paket Keluarga & Parkir Prioritas via PuncakPintar',
    pos3D: [1.2, 0.85, 6.8],
    desc: 'Area makan tepi sungai sebelum tikungan Cilember & Cimory Forest Walk.',
  },
  {
    id: 3,
    corridor_id: 6,
    name: 'Kopi Daong / Vimala Hills',
    category: 'Kafe Singgah',
    crowd_level: 'Sedang',
    kid_friendly: true,
    price_tier: 'Rp35k–75k',
    weather_safe_rain: true,
    is_partner: true,
    partner_promo: 'Gratis Pisang Goreng + Kopi Susu saat tunggu jadwal One-Way',
    pos3D: [-8.6, 0.25, 10.6],
    desc: 'Area singgah strategis di koridor Jl. Cikopo Selatan dekat Simpang Gadog.',
  },
  {
    id: 4,
    corridor_id: 1,
    name: 'Agrowisata Gunung Mas',
    category: 'Kebun Teh & Alam',
    crowd_level: 'Lega',
    kid_friendly: true,
    price_tier: 'Rp20k–60k',
    weather_safe_rain: false,
    is_partner: false,
    partner_promo: null,
    pos3D: [24.2, 3.05, 2.3],
    desc: 'Hamparan kebun teh luas sebelum tanjakan hairpin Puncak Pass.',
  },
  {
    id: 5,
    corridor_id: 1,
    name: 'Taman Wisata Matahari',
    category: 'Taman Rekreasi',
    crowd_level: 'Ramai',
    kid_friendly: true,
    price_tier: 'Rp60k–100k',
    weather_safe_rain: false,
    is_partner: false,
    partner_promo: null,
    pos3D: [2.8, 1.0, 4.9],
    desc: 'Wahana air dan permainan anak di koridor Cisarua bawah.',
  },
  {
    id: 6,
    corridor_id: 1,
    name: 'Nicole’s River Park / MiniMania',
    category: 'Wisata Foto & Anak',
    crowd_level: 'Sedang',
    kid_friendly: true,
    price_tier: 'Rp45k–90k',
    weather_safe_rain: true,
    is_partner: true,
    partner_promo: 'Voucher Minuman Hangat untuk Pemegang QR PuncakPintar',
    pos3D: [-2.2, 0.65, 6.6],
    desc: 'Mini zoo & spot tematik di Simpang Megamendung.',
  },
  {
    id: 7,
    corridor_id: 3,
    name: 'Pasar Ah Poong Sentul',
    category: 'Kuliner Keluarga',
    crowd_level: 'Lega',
    kid_friendly: true,
    price_tier: 'Rp40k–95k',
    weather_safe_rain: true,
    is_partner: true,
    partner_promo: 'Cashback 10% Tenant Kuliner untuk Transit Exit Sentul Selatan',
    pos3D: [-15.2, 0.1, -9.5],
    desc: 'Tempat singgah strategis tepat setelah Exit Tol Sentul Selatan.',
  },
  {
    id: 8,
    corridor_id: 3,
    name: 'Edensor Hills / Gunung Geulis',
    category: 'Kafe & Penginapan',
    crowd_level: 'Sepi',
    kid_friendly: true,
    price_tier: 'Rp55k–140k',
    weather_safe_rain: true,
    is_partner: true,
    partner_promo: 'Late Check-in Promo + Teh Hangat Gratis saat Hujan',
    pos3D: [-8.0, 0.85, -4.5],
    desc: 'Pemandangan bukit ala Eropa di Bypass Utara Bukit Pelangi.',
  },
  {
    id: 9,
    corridor_id: 1,
    name: 'Bavarian Haus Bratwurst',
    category: 'Restoran Keluarga',
    crowd_level: 'Sedang',
    kid_friendly: true,
    price_tier: 'Rp75k–160k',
    weather_safe_rain: true,
    is_partner: false,
    partner_promo: null,
    pos3D: [4.0, 1.15, 2.0],
    desc: 'Restoran indoor hangat dengan area bermain anak sebelum Pasar Cisarua.',
  },
  {
    id: 10,
    corridor_id: 1,
    name: 'Telaga Saat Puncak',
    category: 'Danau & Alam',
    crowd_level: 'Sepi',
    kid_friendly: false,
    price_tier: 'Rp25k–50k',
    weather_safe_rain: false,
    is_partner: false,
    partner_promo: null,
    pos3D: [27.0, 3.6, 3.0],
    desc: 'Titik nol Sungai Ciliwung dekat jalur pintas Jl. Kp. Neglasari.',
  },
  {
    id: 11,
    corridor_id: 5,
    name: 'HeHa Waterfall',
    category: 'Wisata Alam Modern',
    crowd_level: 'Sedang',
    kid_friendly: true,
    price_tier: 'Rp30k–65k',
    weather_safe_rain: false,
    is_partner: false,
    partner_promo: null,
    pos3D: [11.4, 2.4, 9.2],
    desc: 'Berada di simpang barat Jl. Taman Safari (dekat The Lake House & Citeko).',
  },
  {
    id: 12,
    corridor_id: 1,
    name: 'Breeze & Pine Café Cisarua',
    category: 'Kafe Singgah',
    crowd_level: 'Sepi',
    kid_friendly: true,
    price_tier: 'Rp30k–70k',
    weather_safe_rain: true,
    is_partner: true,
    partner_promo: 'Paket Tunggu One-Way: Kopi + Snack Rp45rb',
    pos3D: [14.0, 1.9, 1.8],
    desc: 'Kafe tenang di utara RS Paru Cisarua.',
  },
  {
    id: 13,
    corridor_id: 3,
    name: 'Villa Aman D’sini',
    category: 'Villa & Resto',
    crowd_level: 'Sepi',
    kid_friendly: true,
    price_tier: 'Rp65k–150k',
    weather_safe_rain: true,
    is_partner: true,
    partner_promo: 'Diskon 20% Day-Use Villa untuk Keluarga',
    pos3D: [-6.0, 1.0, -3.5],
    desc: 'Alternatif transit nyaman di koridor Sentul–Bukit Pelangi.',
  },
  {
    id: 14,
    corridor_id: 1,
    name: 'Dairyland Farm Theme Park',
    category: 'Wisata Anak',
    crowd_level: 'Ramai',
    kid_friendly: true,
    price_tier: 'Rp40k–85k',
    weather_safe_rain: false,
    is_partner: false,
    partner_promo: null,
    pos3D: [-1.0, 0.7, 2.2],
    desc: 'Peternakan mini interaktif favorit anak-anak di Megamendung.',
  },
  {
    id: 15,
    corridor_id: 1,
    name: 'Resto Rindu Alam Puncak',
    category: 'Kuliner Legendaris',
    crowd_level: 'Sedang',
    kid_friendly: true,
    price_tier: 'Rp50k–120k',
    weather_safe_rain: true,
    is_partner: false,
    partner_promo: null,
    pos3D: [29.2, 4.2, 8.2],
    desc: 'Pemandangan lembah Puncak Pass di ujung tanjakan hairpin.',
  },
  {
    id: 17,
    corridor_id: 1,
    name: 'The Ranch Cisarua',
    category: 'Wisata Keluarga',
    crowd_level: 'Sedang',
    kid_friendly: true,
    price_tier: 'Rp30k–75k',
    weather_safe_rain: false,
    is_partner: false,
    partner_promo: null,
    pos3D: [10.4, 1.65, 1.0],
    desc: 'Berkuda santai dan taman bunga ramah anak di sisi utara Pasar Cisarua.',
  },
  {
    id: 18,
    corridor_id: 3,
    name: 'Puncak Mustika Manik',
    category: 'Alam & Kopi',
    crowd_level: 'Sepi',
    kid_friendly: false,
    price_tier: 'Rp25k–55k',
    weather_safe_rain: true,
    is_partner: false,
    partner_promo: null,
    pos3D: [-3.5, 1.0, 0.2],
    desc: 'Spot kabut tenang di Bukit Pelangi.',
  },
  {
    id: 20,
    corridor_id: 1,
    name: 'Royal Safari Garden',
    category: 'Resort & Edukasi',
    crowd_level: 'Sedang',
    kid_friendly: true,
    price_tier: 'Rp75k–150k',
    weather_safe_rain: true,
    is_partner: true,
    partner_promo: 'Paket Makan Siang + Animal Show Hemat 15%',
    pos3D: [9.5, 1.55, 1.5],
    desc: 'Area edukasi satwa & kuliner keluarga tepat di utara Pasar Cisarua.',
  },
];

export const QUICK_SCENARIOS = [
  {
    id: 'family-saturday',
    label: 'Keluarga + Anak Kecil Sabtu Ini',
    prompt: 'Saya mau berangkat Sabtu pagi dari Tol Jagorawi sama keluarga dan 2 anak kecil. Jam berapa paling aman berangkat biar nggak kena macet parah?',
    targetHour: 6,
  },
  {
    id: 'avoid-oneway',
    label: 'Berangkat Siang Anti One-Way',
    prompt: 'Kalau baru masuk Tol Jagorawi jam 13.00 siang, masih bisa tembus lewat GT Ciawi atau harus keluar Exit Sentul ke Bukit Pelangi?',
    targetHour: 13,
  },
  {
    id: 'quiet-cool',
    label: 'Cari Tempat Sejuk & Sepi',
    prompt: 'Lagi pengen ngopi dan santai di tempat yang sejuk, sepi, dan aman kalau sore hujan di Cisarua.',
    targetHour: 15,
  },
];

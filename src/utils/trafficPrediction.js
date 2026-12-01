// Engine Deteksi Kondisi Segmen Cisarua-Puncak, Kapasitas Jalan & Prediksi Simulasi Macet

export const CISARUA_SEGMENTS = [
  {
    id: 'gadog',
    name: 'GT Ciawi – Simpang Gadog',
    uStart: 0.0,
    uEnd: 0.30,
    capacityPerMin: 58,
  },
  {
    id: 'pasarcisarua',
    name: 'Megamendung – Pasar Cisarua',
    uStart: 0.30,
    uEnd: 0.72,
    capacityPerMin: 50, // Titik tersempit karena aktivitas pasar & angkot
  },
  {
    id: 'puncakpass',
    name: 'Taman Safari – Puncak Pass',
    uStart: 0.72,
    uEnd: 1.0,
    capacityPerMin: 60,
  },
];

export const PADAT_THRESHOLD_PER_MIN = 46;
export const MACET_THRESHOLD_PER_MIN = 68;
export const MAX_SAFE_CAPACITY_PER_MIN = 50; // Kapasitas bottleneck Pasar Cisarua

export function densityFromCount(vehiclePerMin, capacity = 55) {
  const ratio = vehiclePerMin / capacity;
  if (ratio >= 1.25) return 'Macet';
  if (ratio >= 0.85) return 'Padat';
  return 'Lancar';
}

// Pola volume kendaraan masuk per menit berdasarkan jam WIB (00..23)
const HOURLY_BASE = {
  0: [12, 10, 8],
  1: [10, 8, 6],
  2: [10, 8, 6],
  3: [12, 10, 8],
  4: [18, 14, 10],
  5: [24, 20, 16],
  6: [38, 30, 22],
  7: [58, 48, 34],
  8: [76, 68, 46],
  9: [92, 88, 60],
  10: [98, 96, 70],
  11: [86, 88, 68],
  12: [74, 80, 64],
  13: [88, 86, 62],
  14: [94, 90, 66],
  15: [76, 74, 52],
  16: [62, 60, 42],
  17: [44, 46, 34],
  18: [36, 38, 28],
  19: [28, 30, 22],
  20: [24, 25, 18],
  21: [20, 20, 15],
  22: [16, 16, 12],
  23: [14, 12, 10],
};

// Hitung kondisi 3 segmen Cisarua secara independen
export function getCisaruaSegmentSnapshots(hour, surgeOffset = 0, options = {}) {
  const { isWeekend = true } = options;
  const curr = HOURLY_BASE[hour] || [28, 30, 22];
  const weekdayFactor = isWeekend ? 1.0 : 0.68;

  const counts = [
    Math.max(6, Math.round(curr[0] * weekdayFactor + surgeOffset)),
    Math.max(6, Math.round(curr[1] * weekdayFactor + surgeOffset * 0.95)),
    Math.max(6, Math.round(curr[2] * weekdayFactor + surgeOffset * 0.7)),
  ];

  return CISARUA_SEGMENTS.map((seg, idx) => {
    const count = counts[idx];
    const density = densityFromCount(count, seg.capacityPerMin);
    return {
      ...seg,
      vehicleCountPerMin: count,
      density_level: density,
    };
  });
}

// Hitung tren pertumbuhan kendaraan per menit dari jam sekarang -> jam berikutnya (+ simulasi lonjakan)
export function getVehicleGrowthRatePerMin(hour, isSurgeTest = false, options = {}) {
  if (isSurgeTest) return 4.5; // Laju lonjakan cepat untuk demo simulasi

  const nextHour = (hour + 1) % 24;
  const nowSegs = getCisaruaSegmentSnapshots(hour, 0, options);
  const nextSegs = getCisaruaSegmentSnapshots(nextHour, 0, options);
  const diffPerHour = nextSegs[1].vehicleCountPerMin - nowSegs[1].vehicleCountPerMin;
  return Number((diffPerHour / 12).toFixed(2));
}

function formatSimHour(hourFloat) {
  const normalized = ((Math.round(hourFloat * 60) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(normalized / 60)).padStart(2, '0');
  const mm = String(normalized % 60).padStart(2, '0');
  return `${hh}.${mm} WIB`;
}

// Cari jam ke berapa kemacetan mulai dan berakhir pada profil 24 jam simulasi
export function getSimulationWindowSummary(selectedHour, isWeekend = true) {
  let nextMacetHour = null;
  let clearHour = null;

  for (let offset = 1; offset <= 12; offset++) {
    const h = (selectedHour + offset) % 24;
    const segs = getCisaruaSegmentSnapshots(h, 0, { isWeekend });
    const gadogCount = segs[0].vehicleCountPerMin;
    const isCongested = segs.some((s) => s.density_level === 'Macet');

    if (nextMacetHour === null && isCongested) {
      nextMacetHour = h;
    }
    if (clearHour === null && gadogCount < 55 && segs.every((s) => s.density_level === 'Lancar')) {
      clearHour = h;
    }
  }

  return {
    nextMacetLabel: nextMacetHour !== null ? `${String(nextMacetHour).padStart(2, '0')}.00 WIB` : 'Tidak macet hari ini',
    clearLabel: clearHour !== null ? `${String(clearHour).padStart(2, '0')}.00 WIB` : '17.00 WIB',
  };
}

// Formula Lengkap Simulasi: Kapasitas, Jam Mulai/Berakhir Macet, Alasan, Pencegahan & Solusi
export function predictTimeToCongestion({
  currentCountPerMin,
  growthRatePerMin,
  selectedHour = 10,
  isWeekend = true,
  weather = null,
}) {
  const remainingBeforePadat = Math.max(0, PADAT_THRESHOLD_PER_MIN - currentCountPerMin);
  const remainingBeforeMacet = Math.max(0, MACET_THRESHOLD_PER_MIN - currentCountPerMin);
  const excessOverMacet = Math.max(0, currentCountPerMin - MACET_THRESHOLD_PER_MIN);
  const windowSummary = getSimulationWindowSummary(selectedHour, isWeekend);

  const isMorningRecovery = selectedHour >= 17 || selectedHour <= 5;
  const isRainy = Boolean(weather?.isRainHeavy || (weather?.rain_probability ?? 0) >= 60);

  // 1. SUDAH MACET
  if (currentCountPerMin >= MACET_THRESHOLD_PER_MIN) {
    const clearInMin = Math.max(25, Math.round((currentCountPerMin - 48) * 2.2));
    const estimatedEndClock =
      selectedHour >= 9 && selectedHour <= 12
        ? '14.30 WIB (saat antrean Gadog & Pasar Cisarua terurai)'
        : selectedHour >= 13 && selectedHour <= 16
          ? '17.00 WIB (saat arus kembali 2 arah normal)'
          : formatSimHour(selectedHour + clearInMin / 60);

    const jamReasons = [
      `Volume masuk (${currentCountPerMin} kend/mnt) melampaui kapasitas bottleneck Pasar Cisarua (${MAX_SAFE_CAPACITY_PER_MIN} kend/mnt).`,
      'Pertemuan Tol Jagorawi & Arteri Ciawi di Simpang Gadog (depan Harakatul Jannah) + pertigaan Vimala/Cikopo & tikungan Pasir Angin/Gg. Bengkel.',
      'Simpang 4 Jl. Hankam/Gg. Yulias, Pasar Cisarua (angkot ngetem & Jl. Siliwangi), serta belokan Pertigaan Taman Safari (RS Paru → Jl. Kapten Harun Kabir).',
    ];
    if (isRainy) {
      jamReasons.push('Hujan/kabut Cisarua menurunkan kecepatan rata-rata ±20% di tanjakan.');
    }

    return {
      status: 'MACET',
      headline: `Sedang Macet (${currentCountPerMin} kend/mnt)`,
      etaLabel: `Berakhir sekitar ${estimatedEndClock}`,
      minutesToMacet: 0,
      capacityPerMin: MAX_SAFE_CAPACITY_PER_MIN,
      jamThresholdPerMin: MACET_THRESHOLD_PER_MIN,
      remainingBeforeMacet: 0,
      excessOverCapacity: excessOverMacet,
      macetStartLabel: `${String(selectedHour).padStart(2, '0')}.00 WIB (Sedang berlangsung)`,
      macetEndLabel: estimatedEndClock,
      whySmooth: null,
      jamReasons,
      preventionSteps: [
        'Tahan arus masuk dari Tol Jagorawi sejak GT Ciawi sebelum melewati 50 kend/mnt.',
        'Alihkan kendaraan lebih awal ke Bypass Utara (Bukit Pelangi) atau Bypass Selatan (Cikopo Sel.).',
      ],
      recoverySolutions: [
        'Bypass Utara: Exit Sentul / Katulampa → Gunung Geulis → Bukit Pelangi → Megamendung.',
        'Bypass Selatan: Harakatul Jannah → Jl. Cikopo Sel. → Cidokom → Jl. Alt Cisarua (Grand Ussu).',
        'Lingkar Cilember: Jl. Adhijaksa → Jogjogan → Curug Cilember → Jl. Hankam.',
      ],
      detail: `Arus melewati ambang macet (+${excessOverMacet} kend/mnt di atas batas 68). Berakhir ${estimatedEndClock}.`,
    };
  }

  // 2. KONDISI PADAT & MENUJU MACET (PERINGATAN DINI / BISA DICEGAH)
  if (currentCountPerMin >= PADAT_THRESHOLD_PER_MIN) {
    const minsToMacet =
      growthRatePerMin > 0.25
        ? Math.max(4, Math.round(remainingBeforeMacet / growthRatePerMin))
        : 25;
    const predictedStart =
      growthRatePerMin > 0.25
        ? formatSimHour(selectedHour + minsToMacet / 60)
        : windowSummary.nextMacetLabel;

    return {
      status: growthRatePerMin > 0.25 ? 'PADAT_NAIK' : 'PADAT_STABIL',
      headline:
        growthRatePerMin > 0.25
          ? `Padat & Diprediksi Macet (+${growthRatePerMin.toFixed(1)}/mnt)`
          : `Padat Terkendali (${currentCountPerMin} kend/mnt)`,
      etaLabel:
        growthRatePerMin > 0.25
          ? `Diprediksi MACET pukul ${predictedStart} (±${minsToMacet} mnt lagi) • Sisa kuota +${remainingBeforeMacet} kend/mnt`
          : `Mendekati batas kapasitas • Berpotensi normal di ${windowSummary.clearLabel}`,
      minutesToMacet: minsToMacet,
      capacityPerMin: MAX_SAFE_CAPACITY_PER_MIN,
      jamThresholdPerMin: MACET_THRESHOLD_PER_MIN,
      remainingBeforeMacet,
      excessOverCapacity: 0,
      macetStartLabel: predictedStart,
      macetEndLabel: selectedHour < 14 ? '14.30 WIB' : '17.00 WIB',
      whySmooth: null,
      jamReasons: [
        `Arus sudah menyentuh ${currentCountPerMin} kend/mnt (sisa ${remainingBeforeMacet} kend/mnt sebelum ambang macet ${MACET_THRESHOLD_PER_MIN}/mnt).`,
        'Antrean mulai terbentuk di bottleneck Simpang Gadog & Pasar Cisarua.',
      ],
      preventionSteps: [
        `Cegah sebelum mencapai ${MACET_THRESHOLD_PER_MIN} kend/mnt dengan mengalihkan 30% arus ke Exit Sentul → Bukit Pelangi.`,
        'Aktifkan One-Way Naik prioritas atau meterisasi antrean GT Ciawi sebelum ekor memanjang.',
        'Arahkan pengunjung singgah lebih awal di area Cipayung/Megamendung agar tidak menumpuk di Pasar Cisarua.',
      ],
      recoverySolutions: [
        'Gunakan jalur alternatif Sentul–Bukit Pelangi bila estimasi delay naik >15 menit.',
      ],
      detail: `Sisa ruang aman sebelum macet total tinggal ${remainingBeforeMacet} kend/mnt.`,
    };
  }

  // 3. KONDISI LANCAR (BISA NAIK MENUJU PADAT ATAU AMAN)
  const isRising = growthRatePerMin > 0.25;
  const minsToPadat = isRising ? Math.max(3, Math.round(remainingBeforePadat / growthRatePerMin)) : null;
  const minsToMacet = isRising ? Math.max(6, Math.round(remainingBeforeMacet / growthRatePerMin)) : null;
  const predictedStart = isRising
    ? formatSimHour(selectedHour + minsToMacet / 60)
    : windowSummary.nextMacetLabel;

  const whySmooth = isMorningRecovery
    ? `Volume kendaraan sudah turun ke ${currentCountPerMin} kend/mnt (di bawah kapasitas ${MAX_SAFE_CAPACITY_PER_MIN} kend/mnt), antrean wisata sore telah terkuras menuju Tol Jagorawi, dan jalur kembali Dua Arah Normal.`
    : `Volume masuk (${currentCountPerMin} kend/mnt) masih jauh di bawah kapasitas bottleneck Pasar Cisarua (${MAX_SAFE_CAPACITY_PER_MIN} kend/mnt). Masih ada ruang +${remainingBeforeMacet} kend/mnt sebelum macet mengunci.`;

  return {
    status: isRising ? 'LANCAR_NAIK' : 'LANCAR_AMAN',
    headline: isRising
      ? `Lancar, Arus Mulai Naik (+${growthRatePerMin.toFixed(1)}/mnt)`
      : `Lancar Stabil (${currentCountPerMin} kend/mnt)`,
    etaLabel: isRising
      ? `Sisa kuota +${remainingBeforeMacet} kend/mnt • Prediksi macet mulai ${predictedStart}`
      : `Aman • Kapasitas terpakai ${Math.round((currentCountPerMin / MAX_SAFE_CAPACITY_PER_MIN) * 100)}% dari batas jalan`,
    minutesToMacet: minsToMacet,
    capacityPerMin: MAX_SAFE_CAPACITY_PER_MIN,
    jamThresholdPerMin: MACET_THRESHOLD_PER_MIN,
    remainingBeforeMacet,
    excessOverCapacity: 0,
    macetStartLabel: isRising ? predictedStart : windowSummary.nextMacetLabel,
    macetEndLabel: 'Saat ini sudah lancar',
    whySmooth,
    jamReasons: [],
    preventionSteps: isRising
      ? [
          `Berangkat sekarang sebelum arus mencapai ${MACET_THRESHOLD_PER_MIN} kend/mnt (diperkirakan ${predictedStart}).`,
          'Siapkan pengalihan dini ke Alt Sentul jika volume CCTV melewati 46 kend/mnt.',
        ]
      : [
          'Pertahankan distribusi parkir wisata dan jadwal Dua Arah normal agar arus tetap di bawah 46 kend/mnt.',
        ],
    recoverySolutions: [],
    detail: whySmooth,
  };
}

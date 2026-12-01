import { DESTINATIONS, getOneWayForHour, getTrafficSnapshot, WEATHER_FORECASTS } from '../data/puncakData';
import { getWibTimeParts } from './wibTime';

// Simulasi LLM Travel Decision Agent berbahasa Indonesia
// Menggabungkan data CV, One-Way Schedule, Weather BMKG, dan 20 Destinasi Puncak
export function generateTravelDecision(promptText, currentHour = 10) {
  const q = promptText.toLowerCase();

  // Tentukan konteks skenario dari prompt
  const isFamily = q.includes('keluarga') || q.includes('anak') || q.includes('sabtu');
  const isAfternoon = q.includes('siang') || q.includes('13') || q.includes('14') || q.includes('one-way') || q.includes('oneway') || q.includes('buka');
  const isQuiet = q.includes('sepi') || q.includes('sejuk') || q.includes('kopi') || q.includes('tenang') || q.includes('santai') || q.includes('hujan');
  const isHoliday = q.includes('natal') || q.includes('libur') || q.includes('macet');

  let recommendedHour = currentHour;
  let bestDeparture = '06.00 – 06.30 WIB';
  let safeReturn = '16.30 WIB (saat arus turun dibuka penuh)';
  let recommendedCorridor = 'COR-CISARUA (Ciawi → Gadog → Cisarua)';
  let alternativeRoute = 'Sentul Selatan → Bukit Pelangi → Megamendung';
  let riskScore = 'Rendah (22/100)';
  let summary = '';
  let pickedDestinations = [];

  if (isAfternoon) {
    recommendedHour = 13;
    bestDeparture = '13.15 WIB via Alternatif Sentul (atau tunggu 17.00 WIB via Gadog)';
    safeReturn = '19.30 WIB (Dua Arah Normal)';
    recommendedCorridor = 'COR-SENTUL (Sentul Selatan → Bukit Pelangi → Megamendung)';
    alternativeRoute = 'COR-JONGGOL (Citeureup → Jonggol → Cariu) jika tujuan Puncak Pass/Cipanas';
    riskScore = 'Sedang-Tinggi (64/100) — Waspada Hujan Lebat & Kabut Bukit Pelangi';
    summary =
      'Pukul 13.00–16.30 WIB jalur utama Simpang Gadog ditutup untuk One-Way TURUN ke arah Jakarta. Jangan masuk gerbang tol Ciawi! Gunakan koridor Sentul–Bukit Pelangi (hemat ±35 menit) atau transit di kafe mitra hingga arus dua arah normal.';
    pickedDestinations = DESTINATIONS.filter((d) => [8, 7, 3].includes(d.id));
  } else if (isQuiet) {
    recommendedHour = 15;
    bestDeparture = '15.30 WIB (menjelang selesainya one-way turun) atau 05.45 WIB';
    safeReturn = '18.30 WIB (lalu lintas melandai)';
    recommendedCorridor = 'COR-SENTUL → Megamendung / Cisarua Bawah';
    alternativeRoute = 'COR-CISARUA pasca 16.30 WIB';
    riskScore = 'Sedang (48/100) — Gerimis & Kabut Tipis 20°C';
    summary =
      'Untuk suasana tenang tanpa kerumunan wisata massal, pilih spot hutan pinus dan kafe indoor-hangat di Megamendung atau koridor Bukit Pelangi yang relatif sepi dan aman saat hujan.';
    pickedDestinations = DESTINATIONS.filter((d) => [12, 8, 3].includes(d.id));
  } else if (isFamily || isHoliday) {
    recommendedHour = 6;
    bestDeparture = '05.45 – 06.30 WIB (sebelum One-Way Naik & antrean CV Gadog memuncak)';
    safeReturn = '14.30 – 15.30 WIB (ikuti arus One-Way Turun)';
    recommendedCorridor = 'COR-CISARUA (Tol Jagorawi → Ciawi → Gadog → Cisarua)';
    alternativeRoute = 'COR-SENTUL jika berangkat lewat pukul 08.30 WIB';
    riskScore = 'Rendah (18/100) — Cerah Berawan 20–22°C';
    summary =
      'Berangkat sebelum 06.30 WIB menghindari lonjakan volume kendaraan di Simpang Gadog (diprediksi >85 kendaraan/menit mulai 08.30 WIB). Destinasi dipilih yang ramah anak & tetap nyaman jika siang turun hujan.';
    pickedDestinations = DESTINATIONS.filter((d) => [2, 1, 6].includes(d.id));
  } else {
    // Default dinamis mengikuti jam slider saat ini
    const snap = getTrafficSnapshot(1, currentHour);
    const weather = WEATHER_FORECASTS[currentHour] || WEATHER_FORECASTS[10];
    const isCongested = snap.density_level === 'Macet';

    bestDeparture = isCongested ? 'Tunda hingga 16.45 WIB atau gunakan COR-SENTUL' : `${String(currentHour).padStart(2, '0')}.00 WIB (Kondisi ${snap.density_level})`;
    safeReturn = currentHour < 13 ? '14.30 WIB (One-Way Turun)' : '18.00 WIB (Dua Arah Normal)';
    recommendedCorridor = isCongested ? 'COR-SENTUL (Alternatif Bukit Pelangi)' : 'COR-CISARUA (Jalur Utama)';
    alternativeRoute = 'COR-JONGGOL untuk tujuan Puncak Pass / Cipanas';
    riskScore = weather.isRainHeavy ? 'Tinggi (72/100) — Hujan Lebat & Kabut' : 'Sedang (38/100)';
    summary = `Analisis pukul ${String(currentHour).padStart(2, '0')}.00 WIB: CV Gadog mencatat ${snap.vehicle_count_per_min} kendaraan/menit (${snap.density_level}). Perkiraan mulai lancar: ${snap.estimated_clear_at}.`;
    pickedDestinations = DESTINATIONS.filter((d) => [2, 3, 20].includes(d.id));
  }

  const oneWay = getOneWayForHour(recommendedHour);
  const weather = WEATHER_FORECASTS[recommendedHour] || WEATHER_FORECASTS[10];
  const gadogSnap = getTrafficSnapshot(1, recommendedHour);

  return {
    id: Date.now(),
    role: 'assistant',
    timestamp: `${getWibTimeParts().shortTime} WIB`,
    recommendedHour,
    summary,
    decision: {
      bestDeparture,
      safeReturn,
      oneWayRule: `${oneWay.label} (${oneWay.notes})`,
      recommendedCorridor,
      alternativeRoute,
      riskScore,
      weatherText: `${weather.condition}, ${weather.tempC}°C (Peluang hujan ${weather.rain_probability}%)`,
      estimatedClearAt: gadogSnap.estimated_clear_at,
    },
    destinations: pickedDestinations,
  };
}

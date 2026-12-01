// Sistem Pengendali APILL / Lampu Lalu Lintas Terkoordinasi (Merah - Kuning - Hijau)
// Setiap simpang utama memiliki 2 fase tegak lurus:
// - Fase 'main': Koridor Arteri Puncak / Tol utama
// - Fase 'cross': Jalan simpang / Bypass / Masuk Taman Safari

export const TRAFFIC_SIGNALS = [
  {
    id: 'sig-gadog',
    name: 'APILL Simpang Gadog',
    shortName: 'Gadog',
    pos: [-28.0, 2.0],
    mainCorridors: [1],
    crossCorridors: [2, 4, 6],
    greenMainSec: 9.5,
    greenCrossSec: 6.5,
    yellowSec: 2.0,
    allRedSec: 0.8,
    offsetSec: 0,
    stopDistMin: 3.8,
    stopDistMax: 7.4,
    poles: [
      { offset: [-3.4, -3.4], rotY: 0.2, group: 'main' },
      { offset: [3.4, 3.6], rotY: Math.PI + 0.1, group: 'cross' },
    ],
  },
  {
    id: 'sig-megamendung',
    name: 'APILL Megamendung',
    shortName: 'Megamendung',
    pos: [-4.0, 1.5],
    mainCorridors: [1],
    crossCorridors: [3],
    greenMainSec: 10.0,
    greenCrossSec: 6.0,
    yellowSec: 2.0,
    allRedSec: 0.8,
    offsetSec: 4.5,
    stopDistMin: 3.6,
    stopDistMax: 7.0,
    poles: [
      { offset: [-3.2, -3.0], rotY: 0.0, group: 'main' },
      { offset: [2.8, -3.4], rotY: Math.PI * 0.65, group: 'cross' },
    ],
  },
  {
    id: 'sig-grand-ussu',
    name: 'APILL Grand Ussu',
    shortName: 'Grand Ussu',
    pos: [18.5, 2.0],
    mainCorridors: [1],
    crossCorridors: [6, 7],
    greenMainSec: 8.5,
    greenCrossSec: 7.5,
    yellowSec: 2.0,
    allRedSec: 0.8,
    offsetSec: 8.0,
    stopDistMin: 3.8,
    stopDistMax: 7.4,
    poles: [
      { offset: [-3.5, 3.2], rotY: 0.05, group: 'main' },
      { offset: [3.4, -3.2], rotY: Math.PI * 0.75, group: 'cross' },
    ],
  },
  {
    id: 'sig-pasar-cisarua',
    name: 'APILL Pasar Cisarua',
    shortName: 'Ps. Cisarua',
    pos: [26.5, 0.0],
    mainCorridors: [1],
    crossCorridors: [],
    greenMainSec: 8.5,
    greenCrossSec: 6.5,
    yellowSec: 2.0,
    allRedSec: 0.8,
    offsetSec: 12.5,
    stopDistMin: 3.6,
    stopDistMax: 7.2,
    poles: [
      { offset: [-3.4, -3.2], rotY: 0.0, group: 'main' },
      { offset: [3.4, 3.2], rotY: Math.PI, group: 'cross' },
    ],
  },
  {
    id: 'sig-safari',
    name: 'APILL Pertigaan Safari',
    shortName: 'Safari',
    pos: [36.5, 2.0],
    mainCorridors: [1],
    crossCorridors: [5],
    greenMainSec: 9.0,
    greenCrossSec: 7.0,
    yellowSec: 2.0,
    allRedSec: 0.8,
    offsetSec: 2.5,
    stopDistMin: 3.8,
    stopDistMax: 7.2,
    poles: [
      { offset: [-3.5, -3.2], rotY: 0.0, group: 'main' },
      { offset: [3.2, 3.6], rotY: -Math.PI * 0.5, group: 'cross' },
    ],
  },
];

// Hitung fase aktif (mainColor, crossColor, sisaDetik) pada waktu t simulasi
export function getSignalState(sig, elapsedSec, simStage = 'auto', isMacet = false) {
  // Saat 'cause_jam' atau macet berat, durasi hijau utama lebih ketat agar antrean merah memicu kepadatan realistis
  const mainGreen = simStage === 'cause_jam' || isMacet ? Math.max(5.5, sig.greenMainSec - 3.0) : simStage === 'solution' ? sig.greenMainSec + 3.5 : sig.greenMainSec;
  const crossGreen = simStage === 'cause_jam' || isMacet ? sig.greenCrossSec + 2.0 : sig.greenCrossSec;
  const y = sig.yellowSec;
  const ar = sig.allRedSec;

  const p1End = mainGreen;
  const p2End = p1End + y;
  const p3End = p2End + ar;
  const p4End = p3End + crossGreen;
  const p5End = p4End + y;
  const cycle = p5End + ar;

  const t = ((elapsedSec + sig.offsetSec) % cycle + cycle) % cycle;

  if (t < p1End) {
    return { main: 'green', cross: 'red', remaining: Math.ceil(p1End - t), activePhase: 'main' };
  }
  if (t < p2End) {
    return { main: 'yellow', cross: 'red', remaining: Math.ceil(p2End - t), activePhase: 'main' };
  }
  if (t < p3End) {
    return { main: 'red', cross: 'red', remaining: Math.ceil(p3End - t), activePhase: 'clear' };
  }
  if (t < p4End) {
    return { main: 'red', cross: 'green', remaining: Math.ceil(p4End - t), activePhase: 'cross' };
  }
  if (t < p5End) {
    return { main: 'red', cross: 'yellow', remaining: Math.ceil(p5End - t), activePhase: 'cross' };
  }
  return { main: 'red', cross: 'red', remaining: Math.ceil(cycle - t), activePhase: 'clear' };
}

// Periksa apakah kendaraan sedang mendekati garis berhenti lampu merah pada suatu simpang
export function checkVehicleTrafficSignal(ag, elapsedSec, simStage, isMacet) {
  for (let i = 0; i < TRAFFIC_SIGNALS.length; i++) {
    const sig = TRAFFIC_SIGNALS[i];
    const isMain = sig.mainCorridors.includes(ag.corridorId);
    const isCross = sig.crossCorridors.includes(ag.corridorId);
    if (!isMain && !isCross) continue;

    const dx = sig.pos[0] - ag.worldPos.x;
    const dz = sig.pos[1] - ag.worldPos.z;
    const dist = Math.hypot(dx, dz);

    // Cek jarak zona pendekatan sebelum masuk garis berhenti simpang
    if (dist < sig.stopDistMin || dist > sig.stopDistMax) continue;

    // Pastikan kendaraan benar-benar bergerak MENUJU pusat simpang (dot > 0.45), bukan sudah melewatinya
    const dot = (dx / dist) * ag.fwdX + (dz / dist) * ag.fwdZ;
    if (dot < 0.45) continue;

    const state = getSignalState(sig, elapsedSec, simStage, isMacet);
    const light = isMain ? state.main : state.cross;

    if (light === 'red' || (light === 'yellow' && dist > sig.stopDistMin + 1.0)) {
      return {
        mustStop: true,
        signalName: sig.name,
        light,
        dist,
        remaining: state.remaining,
      };
    }
  }
  return null;
}

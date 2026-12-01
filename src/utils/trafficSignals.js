import * as THREE from 'three';
import { CORRIDORS, getTerrainHeight } from '../data/puncakData';
import { getCorridorDim } from './roadNetwork';

// Sistem Pengendali APILL / Lampu Lalu Lintas Terkoordinasi (Merah - Kuning - Hijau)
// Ditempatkan hanya pada 3 simpul persimpangan kritis yang benar-benar membutuhkan pengaturan arus:
// 1. Simpang Gadog (pertemuan Tol Jagorawi, Tajur/Ciawi, Cikopo & Arteri Puncak)
// 2. Simpang 4 Grand Ussu (pertemuan Arteri Puncak, Alt Cisarua & Jl. Hankam)
// 3. Pertigaan Taman Safari (pertemuan Arteri Puncak & Jl. Taman Safari)

export const TRAFFIC_SIGNALS = [
  {
    id: 'sig-gadog',
    name: 'APILL Simpang Gadog',
    shortName: 'Gadog',
    pos: [-28.0, 2.0],
    mainCorridors: [1],
    crossCorridors: [2, 4, 6],
    greenMainSec: 12.0,
    greenCrossSec: 8.0,
    yellowSec: 2.0,
    allRedSec: 1.0,
    offsetSec: 0,
    stopDistMin: 4.0,
    stopDistMax: 7.5,
    approaches: [
      { corridorId: 1, dir: -1, group: 'main', stopDist: 4.8 },
      { corridorId: 2, dir: 1, group: 'cross', stopDist: 5.0 },
      { corridorId: 4, dir: 1, group: 'cross', stopDist: 4.8 },
    ],
  },
  {
    id: 'sig-grand-ussu',
    name: 'APILL Grand Ussu',
    shortName: 'Grand Ussu',
    pos: [18.5, 2.0],
    mainCorridors: [1],
    crossCorridors: [6, 7],
    greenMainSec: 13.0,
    greenCrossSec: 7.0,
    yellowSec: 2.0,
    allRedSec: 1.0,
    offsetSec: 8.0,
    stopDistMin: 4.0,
    stopDistMax: 7.4,
    approaches: [
      { corridorId: 1, dir: 1, group: 'main', stopDist: 4.6 },
      { corridorId: 1, dir: -1, group: 'main', stopDist: 4.1 },
      { corridorId: 6, dir: 1, group: 'cross', stopDist: 4.5 },
      { corridorId: 7, dir: 1, group: 'cross', stopDist: 6.2 },
    ],
  },
  {
    id: 'sig-safari',
    name: 'APILL Pertigaan Safari',
    shortName: 'Safari',
    pos: [36.5, 2.0],
    mainCorridors: [1],
    crossCorridors: [5],
    greenMainSec: 14.0,
    greenCrossSec: 6.0,
    yellowSec: 2.0,
    allRedSec: 1.0,
    offsetSec: 15.0,
    stopDistMin: 4.0,
    stopDistMax: 7.4,
    approaches: [
      { corridorId: 1, dir: 1, group: 'main', stopDist: 4.6 },
      { corridorId: 1, dir: -1, group: 'main', stopDist: 4.6 },
      { corridorId: 5, dir: -1, group: 'cross', stopDist: 4.4 },
    ],
  },
];

let cachedSignalLayouts = null;

// Hitung posisi tiang APILL, sudut rotY, panjang lengan, dan garis berhenti tepat mengikuti kurva jalan
export function getSignalLayouts() {
  if (cachedSignalLayouts) return cachedSignalLayouts;

  const corridorMap = {};
  CORRIDORS.forEach((c) => {
    const curve = new THREE.CatmullRomCurve3(
      c.points.map((p) => new THREE.Vector3(...p)),
      false,
      'centripetal',
      0.5
    );
    corridorMap[c.id] = {
      curve,
      length: curve.getLength(),
      dim: getCorridorDim(c),
    };
  });

  const poles = [];
  const stopLines = [];

  TRAFFIC_SIGNALS.forEach((sig) => {
    const [ix, iz] = sig.pos;

    sig.approaches.forEach((app, idx) => {
      const info = corridorMap[app.corridorId];
      if (!info) return;

      const { curve, length, dim } = info;
      let bestU = 0;
      let bestDist = Infinity;
      const steps = 240;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const p = curve.getPointAt(u);
        const d = Math.hypot(p.x - ix, p.z - iz);
        if (d < bestDist) {
          bestDist = d;
          bestU = u;
        }
      }

      const sInt = bestU * length;
      const sStop = sInt - app.dir * app.stopDist;
      const uStop = Math.max(0.015, Math.min(0.985, sStop / length));

      const center = curve.getPointAt(uStop);
      const baseTan = curve.getTangentAt(uStop).normalize();
      const fwdXRaw = baseTan.x * app.dir;
      const fwdZRaw = baseTan.z * app.dir;
      const flen = Math.hypot(fwdXRaw, fwdZRaw) || 1;
      const fx = fwdXRaw / flen;
      const fz = fwdZRaw / flen;

      // Vektor kanan searah lajur kendaraan (fwd x up)
      const rx = -fz;
      const rz = fx;

      // rotY membuat +X (lengan tiang) mengarah ke kiri (masuk ke atas jalan) & -Z (lensa) menghadap kendaraan datang
      const rotY = Math.atan2(fx, fz);

      const laneCenterOffset = dim.halfW * 0.5;
      const stopW = dim.halfW * 0.9;
      const stopX = center.x + rx * laneCenterOffset;
      const stopZ = center.z + rz * laneCenterOffset;

      stopLines.push({
        key: `${sig.id}-sl-${idx}`,
        x: stopX,
        z: stopZ,
        y: getTerrainHeight(stopX, stopZ) + dim.markY + 0.004,
        rotY,
        w: stopW,
      });

      const curbOffset = dim.halfW + dim.curbW + 0.16;
      const poleX = center.x + rx * curbOffset;
      const poleZ = center.z + rz * curbOffset;
      const poleY = getTerrainHeight(poleX, poleZ) + 0.145;
      const armReach = Math.max(1.05, curbOffset - laneCenterOffset);

      poles.push({
        key: `${sig.id}-pole-${idx}`,
        sigId: sig.id,
        group: app.group,
        pos: [poleX, poleY, poleZ],
        rotY,
        armReach,
      });
    });
  });

  cachedSignalLayouts = { poles, stopLines };
  return cachedSignalLayouts;
}

// Hitung fase aktif (mainColor, crossColor, sisaDetik) pada waktu t simulasi
export function getSignalState(sig, elapsedSec, simStage = 'auto', isMacet = false) {
  // Saat 'cause_jam' atau macet berat, durasi hijau utama lebih ketat & fase simpang diperpanjang agar antrean terasa realistis
  const mainGreen = simStage === 'cause_jam' || isMacet ? Math.max(6.0, sig.greenMainSec - 2.5) : simStage === 'solution' ? sig.greenMainSec + 3.0 : sig.greenMainSec;
  const crossGreen = simStage === 'cause_jam' || isMacet ? sig.greenCrossSec + 1.5 : sig.greenCrossSec;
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

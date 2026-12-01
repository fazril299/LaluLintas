import * as THREE from 'three';
import { CORRIDORS, SIDE_JUNCTIONS, getTerrainHeight } from '../data/puncakData';

// Standar proporsi jalan raya skala besar & lapang mengisi peta
export const ROAD_DIMENSIONS = {
  trunk: { halfW: 2.35, curbW: 0.36, roadY: 0.146, curbY: 0.186, markY: 0.162 },
  toll: { halfW: 2.25, curbW: 0.34, roadY: 0.148, curbY: 0.188, markY: 0.164 },
  collector: { halfW: 1.55, curbW: 0.26, roadY: 0.142, curbY: 0.18, markY: 0.158 },
  junction: { halfW: 1.02, curbW: 0.2, roadY: 0.138, curbY: 0.174, markY: 0.154 },
};

export function getCorridorDim(corridor) {
  if (corridor?.is_priority) return ROAD_DIMENSIONS.trunk;
  if (corridor?.is_toll) return ROAD_DIMENSIONS.toll;
  return ROAD_DIMENSIONS.collector;
}

export const RIVER_PATHS = [
  [
    [-14.5, -26.0],
    [-12.0, -2.0],
    [-9.0, 30.0],
  ],
  [
    [3.5, -24.0],
    [6.5, 3.2],
    [9.5, 30.0],
  ],
];

let cachedRoadMeta = null;
let cachedRiverSamples = null;

export function getRiverSamples() {
  if (cachedRiverSamples) return cachedRiverSamples;
  const pts = [];
  RIVER_PATHS.forEach((coords) => {
    const curve = new THREE.CatmullRomCurve3(
      coords.map(([x, z]) => new THREE.Vector3(x, getTerrainHeight(x, z), z)),
      false,
      'centripetal',
      0.5
    );
    for (let i = 0; i <= 56; i++) {
      const p = curve.getPointAt(i / 56);
      pts.push({ x: p.x, z: p.z, hw: 0.55 });
    }
  });
  cachedRiverSamples = pts;
  return cachedRiverSamples;
}

// Bangun metadata kurva & sampel poligon tiap koridor + jalan cabang untuk deteksi persimpangan & penataan tanah
export function getAllRoadMeta() {
  if (cachedRoadMeta) return cachedRoadMeta;
  const metaList = [];

  CORRIDORS.forEach((c) => {
    const dim = getCorridorDim(c);
    const curve = new THREE.CatmullRomCurve3(
      c.points.map((p) => new THREE.Vector3(...p)),
      false,
      'centripetal',
      0.5
    );
    const pts = [];
    const steps = c.id === 1 ? 180 : 100;
    for (let i = 0; i <= steps; i++) {
      const p = curve.getPointAt(i / steps);
      pts.push({ x: p.x, z: p.z, y: getTerrainHeight(p.x, p.z) });
    }
    metaList.push({
      key: `cor-${c.id}`,
      id: c.id,
      kind: 'corridor',
      halfW: dim.halfW,
      curbW: dim.curbW,
      totalW: dim.halfW + dim.curbW,
      priority: c.is_priority ? 3 : c.is_toll ? 2 : 1,
      pts,
    });
  });

  SIDE_JUNCTIONS.forEach((j, idx) => {
    const hw = j.width || ROAD_DIMENSIONS.junction.halfW;
    const curbW = ROAD_DIMENSIONS.junction.curbW;
    const rawPts = j.points.map(([x, z]) => new THREE.Vector3(x, getTerrainHeight(x, z), z));
    const curve = new THREE.CatmullRomCurve3(
      rawPts.length === 2 ? [rawPts[0], rawPts[0].clone().lerp(rawPts[1], 0.5), rawPts[1]] : rawPts,
      false,
      'centripetal',
      0.5
    );
    const pts = [];
    for (let i = 0; i <= 42; i++) {
      const p = curve.getPointAt(i / 42);
      pts.push({ x: p.x, z: p.z, y: getTerrainHeight(p.x, p.z) });
    }
    metaList.push({
      key: `sj-${j.id}`,
      id: 100 + idx,
      kind: 'junction',
      halfW: hw,
      curbW,
      totalW: hw + curbW,
      priority: 0,
      pts,
    });
  });

  cachedRoadMeta = metaList;
  return cachedRoadMeta;
}

export function getAllRoadSamples() {
  const metaList = getAllRoadMeta();
  const flat = [];
  for (let i = 0; i < metaList.length; i++) {
    const m = metaList[i];
    for (let j = 0; j < m.pts.length; j++) {
      flat.push({
        x: m.pts[j].x,
        z: m.pts[j].z,
        y: m.pts[j].y,
        hw: m.totalW,
        asphaltHw: m.halfW,
        priority: m.priority,
      });
    }
  }
  return flat;
}

export function isNearAnyRoadXZ(x, z, extraRadius = 0.25) {
  const metaList = getAllRoadMeta();
  for (let i = 0; i < metaList.length; i++) {
    const m = metaList[i];
    const limit = m.totalW + extraRadius;
    for (let j = 0; j < m.pts.length; j++) {
      const p = m.pts[j];
      if (Math.hypot(x - p.x, z - p.z) < limit) {
        return true;
      }
    }
  }
  return false;
}

// Mengecek apakah suatu titik tepi trotoar/marka berada di dalam permukaan aspal jalan LAIN (untuk memotong trotoar otomatis di mulut simpang)
export function isPointInsideOtherRoadAsphalt(x, z, ownKey, extraMargin = 0.04) {
  const metaList = getAllRoadMeta();
  for (let i = 0; i < metaList.length; i++) {
    const m = metaList[i];
    if (m.key === ownKey) continue;
    const limit = m.halfW + extraMargin;
    for (let j = 0; j < m.pts.length; j++) {
      const p = m.pts[j];
      if (Math.hypot(x - p.x, z - p.z) < limit) {
        return true;
      }
    }
  }
  return false;
}

// Mengecek apakah titik marka berada di dalam permukaan aspal jalan LAIN yang berprioritas >= (untuk memutus garis putus di mulut simpang)
export function isCoveredByHigherPriorityRoad(x, z, ownKey, ownPriority) {
  const metaList = getAllRoadMeta();
  for (let i = 0; i < metaList.length; i++) {
    const m = metaList[i];
    if (m.key === ownKey) continue;
    if (m.priority < ownPriority) continue;
    // Jika prioritas sama (sama-sama kolektor atau junction), biarkan prioritas id lebih kecil menang
    if (m.priority === ownPriority && m.id > Number(ownKey.replace(/\D/g, '') || 999)) continue;
    const limit = m.halfW - 0.18;
    for (let j = 0; j < m.pts.length; j++) {
      const p = m.pts[j];
      if (Math.hypot(x - p.x, z - p.z) < limit) {
        return true;
      }
    }
  }
  return false;
}

export function isNearRiverXZ(x, z, extraRadius = 0.35) {
  const rivers = getRiverSamples();
  for (let i = 0; i < rivers.length; i++) {
    if (Math.hypot(x - rivers[i].x, z - rivers[i].z) < rivers[i].hw + extraRadius) {
      return true;
    }
  }
  return false;
}

// Titik persimpangan & putaran untuk plaza bundar aspal halus + penghapusan garis tengah di dalam simpang
export const INTERSECTION_HUBS = [
  { x: -24.5, z: -17.0, r: 1.72, kind: 'interchange' }, // Exit Sentul Selatan
  { x: -23.5, z: -9.0, r: 1.66, kind: 'exit' },         // Exit 42 Katulampa
  { x: -22.5, z: -2.5, r: 1.66, kind: 'tollgate' },     // GT Ciawi / KM 45A
  { x: -23.0, z: 2.8, r: 1.28, kind: 'junction' },      // Simpang Ciawi
  { x: -17.5, z: 1.5, r: 1.92, kind: 'major' },         // Simpang Gadog (Pusat Pertemuan)
  { x: -16.0, z: -13.5, r: 1.32, kind: 'junction' },    // Gunung Geulis
  { x: -12.5, z: 2.0, r: 1.62, kind: 'junction' },      // Vimala / Simpang Cikopo
  { x: -7.5, z: 0.5, r: 1.60, kind: 'junction' },       // Pasir Angin Link
  { x: -7.5, z: -8.5, r: 1.35, kind: 'junction' },      // Bukit Pelangi
  { x: -2.5, z: 1.2, r: 1.72, kind: 'major' },          // Simpang Megamendung
  { x: -2.5, z: 13.0, r: 1.28, kind: 'junction' },      // Cikopo Sel / Cijulang
  { x: 2.5, z: 1.8, r: 1.62, kind: 'junction' },        // Cimory / Jl. Cijulang
  { x: 8.2, z: 2.8, r: 1.66, kind: 'junction' },        // RM Pagi Sore / Adhijaksa
  { x: 11.0, z: 1.5, r: 1.88, kind: 'major' },          // Simpang 4 Grand Ussu
  { x: 15.5, z: -5.0, r: 1.25, kind: 'junction' },      // Jl. Hankam Atas
  { x: 16.0, z: 0.0, r: 1.72, kind: 'major' },          // Pasar Cisarua
  { x: 22.5, z: 1.5, r: 1.72, kind: 'major' },          // Pertigaan Taman Safari
  { x: 22.8, z: 12.2, r: 1.32, kind: 'junction' },      // Simpang HeHa / Citeko
  { x: 24.0, z: 18.2, r: 1.42, kind: 'terminal' },      // Gerbang Taman Safari
  { x: 29.0, z: 2.5, r: 1.62, kind: 'junction' },       // Jayakarta / Gandamanah
  { x: 35.0, z: 3.8, r: 1.62, kind: 'junction' },       // Gunung Mas
];

export function isInsideIntersectionHub(x, z, radiusScale = 0.85) {
  for (let i = 0; i < INTERSECTION_HUBS.length; i++) {
    const h = INTERSECTION_HUBS[i];
    if (Math.hypot(x - h.x, z - h.z) < h.r * radiusScale) {
      return true;
    }
  }
  return false;
}

// Meratakan tanah tepat di bawah badan jalan & mengukir palung sungai agar bebas glitch & jembatan terlihat jelas
export function getGradedTerrainHeight(x, z) {
  const baseY = getTerrainHeight(x, z);
  const rivers = getRiverSamples();
  let minRiverDist = 99;
  for (let i = 0; i < rivers.length; i++) {
    const d = Math.hypot(x - rivers[i].x, z - rivers[i].z);
    if (d < minRiverDist) minRiverDist = d;
  }

  const metaList = getAllRoadMeta();
  let minRoadDist = 99;
  let weightSum = 0;
  let weightedY = 0;
  let maxBlend = 0;

  for (let i = 0; i < metaList.length; i++) {
    const m = metaList[i];
    const outer = m.totalW + 1.2;
    const inner = m.halfW + 0.05;
    for (let j = 0; j < m.pts.length; j += 2) {
      const p = m.pts[j];
      const dist = Math.hypot(x - p.x, z - p.z);
      if (dist < minRoadDist) minRoadDist = dist;
      if (dist < outer) {
        let t = 1;
        if (dist > inner) {
          const u = (dist - inner) / (outer - inner);
          t = 1 - u * u * (3 - 2 * u);
        }
        const w = (m.priority + 1) * t;
        weightSum += w;
        weightedY += p.y * w;
        if (t > maxBlend) maxBlend = t;
      }
    }
  }

  let y = baseY;
  if (minRiverDist < 1.15 && minRoadDist > 1.35) {
    // Ukir palung sungai dangkal yang rapi di luar area aspal jalan
    const u = Math.max(0, Math.min(1, (minRiverDist - 0.25) / 0.9));
    const depth = (1 - u * u * (3 - 2 * u)) * 0.28;
    y -= depth;
  } else if (weightSum > 0) {
    const targetRoadY = weightedY / weightSum;
    // Turunkan terrain sedikit (-0.07) di bawah pelat jalan agar tepi aspal & trotoar duduk kokoh tanpa clipping
    y = baseY * (1 - maxBlend) + (targetRoadY - 0.07) * maxBlend;
  }

  return y;
}

import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import { CORRIDORS, getTerrainHeight, SIDE_JUNCTIONS } from '../data/puncakData';
import { CisaruaLandmarks3D } from './CisaruaLandmarks3D';

const STATUS_COLORS = {
  Lancar: '#10b981',
  Padat: '#f59e0b',
  Macet: '#ef4444',
};

// Shared geometries & materials untuk optimasi WebGL (kurangi draw-call & memori hingga ~80%)
const SHARED_GEO = {
  polePost: new THREE.CylinderGeometry(0.028, 0.036, 1.12, 6),
  poleArm: new THREE.BoxGeometry(0.26, 0.028, 0.028),
  poleTrafo: new THREE.BoxGeometry(0.085, 0.12, 0.085),
  lampPost: new THREE.CylinderGeometry(0.018, 0.024, 0.88, 6),
  lampArm: new THREE.BoxGeometry(0.22, 0.024, 0.026),
  lampBulb: new THREE.BoxGeometry(0.075, 0.022, 0.05),
  coneBase: new THREE.BoxGeometry(0.11, 0.026, 0.11),
  coneBody: new THREE.ConeGeometry(0.046, 0.15, 7),
  treeTrunk: new THREE.CylinderGeometry(0.048, 0.066, 0.48, 6),
  treePineLow: new THREE.ConeGeometry(0.26, 0.48, 6),
  treePineTop: new THREE.ConeGeometry(0.18, 0.38, 6),
  treeRound: new THREE.DodecahedronGeometry(0.26, 0),
  housePlinth: new THREE.BoxGeometry(0.84, 0.34, 0.66),
  houseWall: new THREE.BoxGeometry(0.76, 0.46, 0.58),
  houseRoof: new THREE.ConeGeometry(0.57, 0.27, 4),
  houseDoor: new THREE.BoxGeometry(0.14, 0.24, 0.015),
  houseWin: new THREE.BoxGeometry(0.12, 0.12, 0.015),
  rukoPlinth: new THREE.BoxGeometry(0.88, 0.34, 0.7),
  rukoWall: new THREE.BoxGeometry(0.8, 0.7, 0.6),
  rukoRoof: new THREE.BoxGeometry(0.86, 0.08, 0.66),
  rukoAwning: new THREE.BoxGeometry(0.76, 0.04, 0.24),
  rukoWin: new THREE.BoxGeometry(0.54, 0.16, 0.015),
};

const SHARED_MAT = {
  poleGray: new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.75 }),
  poleDark: new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.6 }),
  trafo: new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.6 }),
  lampPole: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55 }),
  lampGlow: new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 1.0 }),
  coneBase: new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 }),
  coneOrange: new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.45 }),
  trunk: new THREE.MeshStandardMaterial({ color: '#7c5338', roughness: 0.9 }),
  pineLow: new THREE.MeshStandardMaterial({ color: '#2f7a5b', roughness: 0.85, flatShading: true }),
  pineTop: new THREE.MeshStandardMaterial({ color: '#3d9970', roughness: 0.85, flatShading: true }),
  roundLeaf: new THREE.MeshStandardMaterial({ color: '#5ca876', roughness: 0.85, flatShading: true }),
  plinth: new THREE.MeshStandardMaterial({ color: '#d4cab8', roughness: 0.95 }),
  wallWarm: new THREE.MeshStandardMaterial({ color: '#fffaf2', roughness: 0.65 }),
  rukoWall: new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.58 }),
  door: new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.75 }),
  winDark: new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.25 }),
  roofTerracotta: new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.7, flatShading: true }),
  roofTeal: new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.65, flatShading: true }),
  roofAmber: new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.7, flatShading: true }),
  roofSlate: new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.65, flatShading: true }),
};

const ROOF_MAT_MAP = {
  '#c2410c': SHARED_MAT.roofTerracotta,
  '#0f766e': SHARED_MAT.roofTeal,
  '#b45309': SHARED_MAT.roofAmber,
  '#475569': SHARED_MAT.roofSlate,
};

// Area objek wisata + gerbang + simpang utama agar rumah/pohon generik tidak menumpuk
const TOURISM_FOOTPRINTS = [
  [-16.2, 1.2, 3.0],  // GT Ciawi / KM 45A
  [-9.2, 0.5, 3.0],   // Masjid Harakatul Jannah (Simpang Gadog)
  [-8.4, 11.8, 2.8],  // Kopi Daong / Vimala Hills
  [-2.8, 7.2, 2.4],   // Nicole's & MiniMania
  [2.2, 1.6, 2.8],    // Cimory Dairyland Riverside
  [6.0, 4.2, 2.4],    // Simpang 4 Grand Ussu / Hankam
  [10.8, -2.6, 2.6],  // The Ranch & Royal Safari Garden
  [15.4, 6.2, 2.4],   // Jl. Taman Safari
  [11.4, 9.8, 2.8],   // HeHa Waterfall
  [15.8, 15.6, 3.8],  // Taman Safari Indonesia
  [23.2, 8.4, 3.4],   // Gunung Mas
];

function isInsideTourismFootprint(x, z) {
  return TOURISM_FOOTPRINTS.some(([tx, tz, r]) => Math.hypot(x - tx, z - tz) < r);
}

// Sampel seluruh koridor, cabang jalan & sungai agar rumah, ruko, tiang, dan pohon TIDAK PERNAH menumpuk di atas aspal
let cachedRoadSamples = null;
function getAllRoadSamples() {
  if (cachedRoadSamples) return cachedRoadSamples;
  const samples = [];

  CORRIDORS.forEach((c) => {
    const hw = c.is_priority ? 1.88 : c.is_toll ? 1.74 : 1.28;
    const curve = new THREE.CatmullRomCurve3(
      c.points.map((p) => new THREE.Vector3(...p)),
      false,
      'centripetal',
      0.5
    );
    const steps = c.id === 1 ? 140 : 70;
    for (let i = 0; i <= steps; i++) {
      const pt = curve.getPointAt(i / steps);
      samples.push([pt.x, pt.z, hw]);
    }
  });

  SIDE_JUNCTIONS.forEach((j) => {
    const pts = j.points.map(([x, z]) => new THREE.Vector3(x, getTerrainHeight(x, z), z));
    const curve = new THREE.CatmullRomCurve3(
      pts.length === 2 ? [pts[0], pts[0].clone().lerp(pts[1], 0.5), pts[1]] : pts,
      false,
      'centripetal',
      0.5
    );
    for (let i = 0; i <= 30; i++) {
      const pt = curve.getPointAt(i / 30);
      samples.push([pt.x, pt.z, j.width + 0.25]);
    }
  });

  // Sampel sungai agar bangunan/pohon tidak berdiri di tengah aliran sungai
  [
    [[-5.8, -5.0], [-4.9, 3.3], [-3.8, 12.5]],
    [[2.0, -3.5], [2.8, 6.2], [3.6, 13.5]],
  ].forEach((coords) => {
    const curve = new THREE.CatmullRomCurve3(coords.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    for (let i = 0; i <= 24; i++) {
      const pt = curve.getPointAt(i / 24);
      samples.push([pt.x, pt.z, 0.7]);
    }
  });

  cachedRoadSamples = samples;
  return samples;
}

function isNearAnyRoad(x, z, extraRadius = 0.65) {
  const samples = getAllRoadSamples();
  for (let i = 0; i < samples.length; i++) {
    const [rx, rz, hw] = samples[i];
    if (Math.hypot(x - rx, z - rz) < hw + extraRadius) {
      return true;
    }
  }
  return false;
}

// Hitung tinggi maksimum permukaan across lebar penuh jalan agar pita aspal & marka tidak pernah tertembus bukit terrain
function sampleRoadCrossMaxY(point, side, halfWidth) {
  let maxY = getTerrainHeight(point.x, point.z);
  const factors = [-1, -0.5, 0.5, 1];
  for (let k = 0; k < factors.length; k++) {
    const off = factors[k] * halfWidth;
    const y = getTerrainHeight(point.x + side.x * off, point.z + side.z * off);
    if (y > maxY) maxY = y;
  }
  return maxY;
}

// Membangun geometri pita jalan mulus yang selalu berada di atas puncak segitiga terrain (bebas pecah/z-fighting)
function createRoadRibbonGeometry(
  curve,
  halfWidth = 0.62,
  segments = 160,
  yOffset = 0.12,
  segmentSnapshots = null,
  overrideColorHex = null,
  sampleWidth = null
) {
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0);
  const tmpColor = new THREE.Color();
  const effectiveSampleW = sampleWidth ?? halfWidth;

  const getColorForU = (u) => {
    if (overrideColorHex) return tmpColor.set(overrideColorHex);
    if (segmentSnapshots && segmentSnapshots.length > 0) {
      const seg =
        segmentSnapshots.find((s) => u >= s.uStart && u <= s.uEnd) ||
        segmentSnapshots[segmentSnapshots.length - 1];
      return tmpColor.set(STATUS_COLORS[seg.density_level] || '#10b981');
    }
    return tmpColor.set('#ffffff');
  };

  let prevLeft = null;
  let prevRight = null;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const left = point.clone().addScaledVector(side, -halfWidth);
    const right = point.clone().addScaledVector(side, halfWidth);

    // Cegah lipatan pita (bowtie fold) pada tikungan dalam yang tajam
    if (prevLeft) {
      const fwdXZ = new THREE.Vector2(tangent.x, tangent.z).normalize();
      const dLx = left.x - prevLeft.x;
      const dLz = left.z - prevLeft.z;
      if (dLx * fwdXZ.x + dLz * fwdXZ.y < 0.002) {
        left.x = prevLeft.x;
        left.z = prevLeft.z;
      }
      const dRx = right.x - prevRight.x;
      const dRz = right.z - prevRight.z;
      if (dRx * fwdXZ.x + dRz * fwdXZ.y < 0.002) {
        right.x = prevRight.x;
        right.z = prevRight.z;
      }
    }
    prevLeft = left;
    prevRight = right;

    // Gunakan tinggi maksimum lokal 5-titik melintang agar permukaan jalan datar & bebas z-fighting
    const maxY = sampleRoadCrossMaxY(point, side, effectiveSampleW);
    const y = maxY + yOffset;

    positions.push(left.x, y, left.z);
    positions.push(right.x, y, right.z);

    uvs.push(0, t * 26);
    uvs.push(1, t * 26);

    const c = getColorForU(t);
    colors.push(c.r, c.g, c.b, c.r, c.g, c.b);

    if (i < segments) {
      const a = i * 2;
      const b = i * 2 + 1;
      const cIdx = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, b, cIdx, b, d, cIdx);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function AsphaltRoad3D({
  corridor,
  curve,
  snapshot,
  isSelected,
  onSelect,
  showLabels = false,
  isAlternativeHighlighted = false,
  segmentSnapshots = null,
}) {
  const [hovered, setHovered] = useState(false);

  const halfW = corridor.is_priority ? 1.58 : corridor.is_toll ? 1.48 : 1.05;
  const curbExtra = corridor.is_priority ? 0.28 : corridor.is_toll ? 0.22 : 0.18;
  const totalHalfW = halfW + curbExtra;
  const isTrunk = corridor.is_priority || corridor.is_toll;
  const roadSegments = corridor.id === 1 ? 240 : 140;
  // Semua bahu/curb berada DI BAWAH semua aspal jalan (agar bahu tidak memotong simpang)
  const curbY = isTrunk ? 0.098 : 0.082;
  const roadY = isTrunk ? 0.164 : 0.144;
  const markY = isTrunk ? 0.178 : 0.156;

  const statusColor = isAlternativeHighlighted
    ? '#06b6d4'
    : STATUS_COLORS[snapshot.density_level] || '#10b981';

  const roadGeo = useMemo(
    () => createRoadRibbonGeometry(curve, halfW, roadSegments, roadY, null, null, totalHalfW),
    [curve, halfW, roadSegments, roadY, totalHalfW]
  );
  const segKey = segmentSnapshots ? segmentSnapshots.map((s) => s.density_level).join('-') : statusColor;
  const curbGeo = useMemo(
    () =>
      createRoadRibbonGeometry(
        curve,
        totalHalfW,
        roadSegments,
        curbY,
        corridor.id === 1 && !isAlternativeHighlighted ? segmentSnapshots : null,
        corridor.id === 1 && !isAlternativeHighlighted ? null : statusColor,
        totalHalfW
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [curve, totalHalfW, roadSegments, curbY, segKey, isAlternativeHighlighted, statusColor, corridor.id]
  );

  // Median beton pembatas khusus untuk Tol Jagorawi
  const tollMedianGeo = useMemo(
    () => (corridor.is_toll ? createRoadRibbonGeometry(curve, 0.09, 96, markY + 0.02, null, null, totalHalfW) : null),
    [curve, corridor.is_toll, markY, totalHalfW]
  );

  const centerLinePoints = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    const pts = [];
    for (let i = 0; i <= roadSegments; i++) {
      const t = i / roadSegments;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(tan, up).normalize();
      const maxY = sampleRoadCrossMaxY(p, side, totalHalfW);
      pts.push([p.x, maxY + markY, p.z]);
    }
    return pts;
  }, [curve, roadSegments, totalHalfW, markY]);

  const edgeLines = useMemo(() => {
    if (!corridor.is_priority && !corridor.is_toll) return null;
    const up = new THREE.Vector3(0, 1, 0);
    const leftPts = [];
    const rightPts = [];
    const steps = 140;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      const side = new THREE.Vector3().crossVectors(tan, up).normalize();
      const maxY = sampleRoadCrossMaxY(pt, side, totalHalfW);
      const l = pt.clone().addScaledVector(side, -(halfW - 0.1));
      const r = pt.clone().addScaledVector(side, halfW - 0.1);
      leftPts.push([l.x, maxY + markY, l.z]);
      rightPts.push([r.x, maxY + markY, r.z]);
    }
    return { leftPts, rightPts };
  }, [curve, corridor.is_priority, corridor.is_toll, halfW, totalHalfW, markY]);

  const roadsideData = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    const poles = [];
    const buildings = [];
    const trees = [];
    const wireLeft = [];
    const wireRight = [];

    if (corridor.id === 1 || corridor.id === 2 || corridor.id === 3) {
      const poleSteps = corridor.id === 1 ? 16 : corridor.id === 2 ? 10 : 7;
      for (let i = 1; i < poleSteps; i++) {
        const u = i / poleSteps;
        const pt = curve.getPointAt(u);
        const tan = curve.getTangentAt(u).normalize();
        const side = new THREE.Vector3().crossVectors(tan, up).normalize();
        const rotY = Math.atan2(tan.x, tan.z);

        const isEven = i % 2 === 0;
        const poleSide = isEven ? 1 : -1;
        const polePt = pt.clone().addScaledVector(side, poleSide * (halfW + 0.34));
        const lampPt = pt.clone().addScaledVector(side, -poleSide * (halfW + 0.28));

        const py = getTerrainHeight(polePt.x, polePt.z);
        const ly = getTerrainHeight(lampPt.x, lampPt.z);

        // Hanya pasang tiang/lampu jika tidak berdiri di atas persimpangan jalan lain
        if (!isNearAnyRoad(polePt.x, polePt.z, -0.15) && !isNearAnyRoad(lampPt.x, lampPt.z, -0.15)) {
          poles.push({
            pole: [polePt.x, py, polePt.z],
            lamp: [lampPt.x, ly, lampPt.z],
            rotY,
            inwardSign: poleSide,
            hasTrafo: !corridor.is_toll && i % 4 === 0,
          });

          if (corridor.id === 1) {
            if (isEven) wireRight.push([polePt.x, py + 1.02, polePt.z]);
            else wireLeft.push([polePt.x, py + 1.02, polePt.z]);
          }
        }
      }
    }

    if (corridor.id === 1 || corridor.id === 3 || corridor.id === 4 || corridor.id === 6 || corridor.id === 7) {
      const slotCount = corridor.id === 1 ? 30 : 10;
      const roofColors = ['#c2410c', '#0f766e', '#b45309', '#475569'];

      for (let i = 1; i < slotCount; i++) {
        const u = i / slotCount;
        if (
          corridor.id === 1 &&
          (u < 0.08 || Math.abs(u - 0.28) < 0.045 || Math.abs(u - 0.48) < 0.075)
        ) {
          continue;
        }

        const pt = curve.getPointAt(u);
        const tan = curve.getTangentAt(u).normalize();
        const side = new THREE.Vector3().crossVectors(tan, up).normalize();
        const roadAngle = Math.atan2(tan.x, tan.z);

        [-1, 1].forEach((sideSign, sIdx) => {
          const seed = i * 7 + sIdx * 13 + corridor.id * 3;
          if (seed % 3 === 0) {
            const treeDist = halfW + 1.15 + (seed % 3) * 0.35;
            const tp = pt.clone().addScaledVector(side, sideSign * treeDist);
            if (!isInsideTourismFootprint(tp.x, tp.z) && !isNearAnyRoad(tp.x, tp.z, 0.35)) {
              trees.push({
                pos: [tp.x, getTerrainHeight(tp.x, tp.z), tp.z],
                scale: 1.02 + (seed % 4) * 0.12,
                variant: corridor.id === 1 && u > 0.35 ? 'pine' : 'round',
              });
            }
          } else {
            const bDist = halfW + 1.55 + (seed % 2) * 0.32;
            const bp = pt.clone().addScaledVector(side, sideSign * bDist);
            if (!isInsideTourismFootprint(bp.x, bp.z) && !isNearAnyRoad(bp.x, bp.z, 0.72)) {
              const faceRoadRot = roadAngle + (sideSign > 0 ? -Math.PI / 2 : Math.PI / 2);
              const isRuko = corridor.id === 1 && u < 0.65 && seed % 2 === 0;
              buildings.push({
                pos: [bp.x, getTerrainHeight(bp.x, bp.z), bp.z],
                rotY: faceRoadRot,
                isRuko,
                roofColor: roofColors[seed % roofColors.length],
                scale: 1.08 + (seed % 3) * 0.1,
              });

              if (seed % 2 === 1) {
                const tp = pt.clone().addScaledVector(side, sideSign * (bDist + 1.2));
                if (!isInsideTourismFootprint(tp.x, tp.z) && !isNearAnyRoad(tp.x, tp.z, 0.35)) {
                  trees.push({
                    pos: [tp.x, getTerrainHeight(tp.x, tp.z), tp.z],
                    scale: 0.96 + (seed % 3) * 0.12,
                    variant: corridor.id === 1 && u > 0.3 ? 'pine' : 'round',
                  });
                }
              }
            }
          }
        });
      }
    }

    return { poles, buildings, trees, wireLeft, wireRight };
  }, [curve, corridor.id, corridor.is_toll, halfW]);

  const specialNodes = useMemo(() => {
    if (corridor.id !== 1) return null;
    const up = new THREE.Vector3(0, 1, 0);

    const gPt = curve.getPointAt(0.02);
    const gTan = curve.getTangentAt(0.02).normalize();
    const gSide = new THREE.Vector3().crossVectors(gTan, up).normalize();
    const gBuilding = gPt.clone().addScaledVector(gSide, halfW + 1.55); // Sisi selatan agar Masjid Harakatul Jannah di sisi utara
    const gCone = gPt.clone().addScaledVector(gSide, -(halfW + 0.05));

    const pPt = curve.getPointAt(0.48);
    const pTan = curve.getTangentAt(0.48).normalize();
    const pSide = new THREE.Vector3().crossVectors(pTan, up).normalize();
    const pRot = Math.atan2(pTan.x, pTan.z);

    const pNorth = pPt.clone().addScaledVector(pSide, -(halfW + 1.35));
    const pSouth = pPt.clone().addScaledVector(pSide, halfW + 1.25);
    const pCone = pPt.clone().addScaledVector(pSide, halfW + 0.05);

    return {
      gadogPos: [gBuilding.x, getTerrainHeight(gBuilding.x, gBuilding.z), gBuilding.z],
      gadogRot: Math.atan2(gTan.x, gTan.z) + Math.PI / 2,
      gadogGatePt: [gCone.x, getTerrainHeight(gCone.x, gCone.z), gCone.z],
      pasarNorth: [pNorth.x, getTerrainHeight(pNorth.x, pNorth.z), pNorth.z],
      pasarSouth: [pSouth.x, getTerrainHeight(pSouth.x, pSouth.z), pSouth.z],
      pasarConeBase: [pCone.x, getTerrainHeight(pCone.x, pCone.z), pCone.z],
      pasarRot: pRot,
    };
  }, [curve, corridor.id, halfW]);

  return (
    <group>
      {/* Bahu Jalan Status Lalu Lintas per-Segmen Google Maps */}
      <mesh
        geometry={curbGeo}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect(corridor);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
        userData={{ skipCartoonInk: true }}
      >
        <meshStandardMaterial
          vertexColors
          color="#ffffff"
          emissive={isAlternativeHighlighted ? '#06b6d4' : '#1d2432'}
          emissiveIntensity={isAlternativeHighlighted ? 0.65 : hovered || isSelected ? 0.45 : 0.15}
          roughness={0.45}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Permukaan Aspal */}
      <mesh
        geometry={roadGeo}
        receiveShadow
        userData={{ skipCartoonInk: true }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(corridor);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <meshToonMaterial
          color={corridor.is_priority ? '#283142' : '#333d52'}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>

      {/* Median Beton untuk Tol Jagorawi atau Garis Marka Tengah untuk Jalan Lain */}
      {tollMedianGeo ? (
        <mesh geometry={tollMedianGeo} receiveShadow userData={{ skipCartoonInk: true }}>
          <meshToonMaterial color="#cbd5e1" />
        </mesh>
      ) : (
        <Line
          points={centerLinePoints}
          color={corridor.is_priority ? '#facc15' : '#f8fafc'}
          lineWidth={corridor.is_priority ? 2.2 : 1.4}
          dashed={!corridor.is_priority}
          dashSize={0.35}
          gapSize={0.24}
        />
      )}

      {edgeLines && (
        <>
          <Line points={edgeLines.leftPts} color="#f8fafc" lineWidth={1.4} />
          <Line points={edgeLines.rightPts} color="#f8fafc" lineWidth={1.4} />
        </>
      )}

      {/* Tiang Listrik & PJU menggunakan Shared Geometry/Material */}
      {roadsideData.poles.map((item, idx) => (
        <group key={`pole-${idx}`}>
          <UtilityPole3D position={item.pole} rotationY={item.rotY} hasTrafo={item.hasTrafo} />
          <StreetLamp3D position={item.lamp} rotationY={item.rotY} inwardSign={item.inwardSign} />
        </group>
      ))}

      {roadsideData.wireLeft.length >= 2 && (
        <Line points={roadsideData.wireLeft} color="#64748b" lineWidth={0.85} transparent opacity={0.55} />
      )}
      {roadsideData.wireRight.length >= 2 && (
        <Line points={roadsideData.wireRight} color="#64748b" lineWidth={0.85} transparent opacity={0.55} />
      )}

      {roadsideData.buildings.map((b, idx) =>
        b.isRuko ? (
          <RukoShop3D
            key={`b-${idx}`}
            position={b.pos}
            rotationY={b.rotY}
            accentColor={b.roofColor}
            scale={b.scale}
          />
        ) : (
          <BogorHouse3D
            key={`b-${idx}`}
            position={b.pos}
            rotationY={b.rotY}
            roofColor={b.roofColor}
            scale={b.scale}
          />
        )
      )}

      {roadsideData.trees.map((t, idx) => (
        <DioramaTree key={`t-${idx}`} position={t.pos} scale={t.scale} variant={t.variant} />
      ))}

      {specialNodes && (
        <>
          <GadogCommandBuilding
            position={specialNodes.gadogPos}
            rotationY={specialNodes.gadogRot}
            gatePt={specialNodes.gadogGatePt}
          />
          <PasarCisaruaCluster
            northPos={specialNodes.pasarNorth}
            southPos={specialNodes.pasarSouth}
            conePos={specialNodes.pasarConeBase}
            rotationY={specialNodes.pasarRot}
          />
        </>
      )}

      {showLabels &&
        corridor.landmarks.map((lm) => (
          <Html
            key={lm.name}
            position={[lm.pos[0], getTerrainHeight(lm.pos[0], lm.pos[2]) + 1.25, lm.pos[2]]}
            center
            distanceFactor={20}
            zIndexRange={[10, 0]}
          >
            <div className="pointer-events-none whitespace-nowrap rounded-full border border-[#d6cbb8] bg-[#fffcf7]/95 px-2.5 py-0.5 text-[10px] font-semibold text-[#18213d] shadow-xs backdrop-blur-md">
              {lm.name}
            </div>
          </Html>
        ))}
    </group>
  );
}

function UtilityPole3D({ position, rotationY = 0, hasTrafo = false }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh geometry={SHARED_GEO.polePost} material={SHARED_MAT.poleGray} position={[0, 0.48, 0]} />
      <mesh geometry={SHARED_GEO.poleArm} material={SHARED_MAT.poleDark} position={[0, 1.0, 0]} />
      {hasTrafo && (
        <mesh geometry={SHARED_GEO.poleTrafo} material={SHARED_MAT.trafo} position={[0.07, 0.84, 0]} />
      )}
    </group>
  );
}

function StreetLamp3D({ position, rotationY = 0, inwardSign = 1 }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh geometry={SHARED_GEO.lampPost} material={SHARED_MAT.lampPole} position={[0, 0.36, 0]} />
      <mesh
        geometry={SHARED_GEO.lampArm}
        material={SHARED_MAT.lampPole}
        position={[inwardSign * 0.1, 0.8, 0]}
      />
      <mesh
        geometry={SHARED_GEO.lampBulb}
        material={SHARED_MAT.lampGlow}
        position={[inwardSign * 0.18, 0.78, 0]}
      />
    </group>
  );
}

function TrafficCone({ position }) {
  return (
    <group position={position}>
      <mesh geometry={SHARED_GEO.coneBase} material={SHARED_MAT.coneBase} position={[0, 0.015, 0]} />
      <mesh geometry={SHARED_GEO.coneBody} material={SHARED_MAT.coneOrange} position={[0, 0.095, 0]} />
    </group>
  );
}

function DioramaTree({ position, scale = 1, variant = 'round' }) {
  return (
    <group position={position} scale={scale}>
      <mesh geometry={SHARED_GEO.treeTrunk} material={SHARED_MAT.trunk} position={[0, 0.12, 0]} />
      {variant === 'pine' ? (
        <>
          <mesh
            geometry={SHARED_GEO.treePineLow}
            material={SHARED_MAT.pineLow}
            position={[0, 0.48, 0]}
            castShadow
          />
          <mesh
            geometry={SHARED_GEO.treePineTop}
            material={SHARED_MAT.pineTop}
            position={[0, 0.72, 0]}
            castShadow
          />
        </>
      ) : (
        <mesh
          geometry={SHARED_GEO.treeRound}
          material={SHARED_MAT.roundLeaf}
          position={[0, 0.48, 0]}
          castShadow
        />
      )}
    </group>
  );
}

function BogorHouse3D({ position, rotationY = 0, roofColor = '#c2410c', scale = 1 }) {
  const roofMat = ROOF_MAT_MAP[roofColor] || SHARED_MAT.roofTerracotta;
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh geometry={SHARED_GEO.housePlinth} material={SHARED_MAT.plinth} position={[0, -0.1, 0]} receiveShadow />
      <mesh
        geometry={SHARED_GEO.houseWall}
        material={SHARED_MAT.wallWarm}
        position={[0, 0.24, 0]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={SHARED_GEO.houseRoof}
        material={roofMat}
        position={[0, 0.56, 0]}
        rotation={[0, Math.PI / 4, 0]}
        castShadow
      />
      <mesh geometry={SHARED_GEO.houseDoor} material={SHARED_MAT.door} position={[0, 0.15, 0.295]} />
      <mesh geometry={SHARED_GEO.houseWin} material={SHARED_MAT.winDark} position={[-0.21, 0.26, 0.295]} />
      <mesh geometry={SHARED_GEO.houseWin} material={SHARED_MAT.winDark} position={[0.21, 0.26, 0.295]} />
    </group>
  );
}

function RukoShop3D({ position, rotationY = 0, accentColor = '#0f766e', scale = 1 }) {
  const accentMat = ROOF_MAT_MAP[accentColor] || SHARED_MAT.roofTeal;
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh geometry={SHARED_GEO.rukoPlinth} material={SHARED_MAT.plinth} position={[0, -0.1, 0]} receiveShadow />
      <mesh
        geometry={SHARED_GEO.rukoWall}
        material={SHARED_MAT.rukoWall}
        position={[0, 0.36, 0]}
        castShadow
        receiveShadow
      />
      <mesh geometry={SHARED_GEO.rukoRoof} material={accentMat} position={[0, 0.74, 0]} castShadow />
      <mesh
        geometry={SHARED_GEO.rukoAwning}
        material={accentMat}
        position={[0, 0.28, 0.38]}
        rotation={[0.25, 0, 0]}
      />
      <mesh geometry={SHARED_GEO.rukoWin} material={SHARED_MAT.winDark} position={[0, 0.5, 0.305]} />
    </group>
  );
}

function PasarCisaruaCluster({ northPos, southPos, conePos, rotationY }) {
  return (
    <group>
      <group position={northPos} rotation={[0, rotationY + Math.PI / 2, 0]} scale={1.18}>
        <mesh position={[0, -0.12, 0]} receiveShadow>
          <boxGeometry args={[1.45, 0.36, 0.8]} />
          <meshStandardMaterial color="#d2c8b6" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.35, 0.72, 0.68]} />
          <meshStandardMaterial color="#fff7ed" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.76, 0]} castShadow>
          <boxGeometry args={[1.42, 0.09, 0.74]} />
          <meshStandardMaterial color="#0f766e" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.3, 0.44]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[1.3, 0.045, 0.3]} />
          <meshStandardMaterial color="#ea580c" roughness={0.5} />
        </mesh>
      </group>

      <group position={southPos} rotation={[0, rotationY - Math.PI / 2, 0]} scale={1.12}>
        {[-0.5, 0.2, 0.9].map((ox, i) => (
          <group key={i} position={[ox, 0, 0]}>
            <mesh position={[0, -0.06, 0]} receiveShadow>
              <boxGeometry args={[0.56, 0.22, 0.42]} />
              <meshStandardMaterial color="#d2c8b6" roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.14, 0]} castShadow>
              <boxGeometry args={[0.52, 0.28, 0.38]} />
              <meshStandardMaterial color="#fef3c7" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.32, 0]}>
              <boxGeometry args={[0.58, 0.055, 0.44]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#2563eb' : '#ea580c'} roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>

      <group position={conePos} rotation={[0, rotationY, 0]}>
        <TrafficCone position={[0, 0.04, -0.5]} />
        <TrafficCone position={[0, 0.04, 0.0]} />
        <TrafficCone position={[0, 0.04, 0.5]} />
      </group>
    </group>
  );
}

function GadogCommandBuilding({ position, rotationY, gatePt }) {
  return (
    <group>
      <group position={position} rotation={[0, rotationY, 0]} scale={1.18}>
        <mesh position={[0, -0.12, 0]} receiveShadow>
          <boxGeometry args={[1.55, 0.32, 1.1]} />
          <meshStandardMaterial color="#e5dccb" roughness={0.85} />
        </mesh>
        <mesh position={[-0.12, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.86, 0.82, 0.62]} />
          <meshStandardMaterial color="#fffaf2" roughness={0.5} />
        </mesh>
        {[0.25, 0.48, 0.7].map((y, idx) => (
          <mesh key={idx} position={[-0.12, y, 0]}>
            <boxGeometry args={[0.88, 0.085, 0.64]} />
            <meshStandardMaterial color="#24304a" roughness={0.25} />
          </mesh>
        ))}
        <mesh position={[0.44, 0.54, 0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.98, 0.5]} />
          <meshStandardMaterial color="#ea580c" roughness={0.4} />
        </mesh>
        <mesh position={[0.52, 0.38, -0.38]}>
          <cylinderGeometry args={[0.028, 0.032, 0.76, 8]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0.52, 0.76, -0.32]} rotation={[0.3, 0, 0]}>
          <boxGeometry args={[0.11, 0.08, 0.18]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>

      <group position={gatePt}>
        <TrafficCone position={[0.0, 0.04, -0.35]} />
        <TrafficCone position={[0.0, 0.04, 0.35]} />
      </group>
    </group>
  );
}

function CiawiTollGate() {
  const gy = getTerrainHeight(-16.2, 1.2);
  return (
    <group position={[-16.2, gy, 1.2]} rotation={[0, Math.PI / 2 - 0.25, 0]}>
      <mesh position={[0, 0.65, -1.62]} castShadow>
        <boxGeometry args={[0.24, 1.45, 0.24]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[0, 0.65, 1.62]} castShadow>
        <boxGeometry args={[0.24, 1.45, 0.24]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[0, 1.38, 0]} castShadow>
        <boxGeometry args={[0.62, 0.3, 3.65]} />
        <meshStandardMaterial color="#1d4ed8" roughness={0.35} />
      </mesh>
    </group>
  );
}

// Jaringan Jalan Penghubung Besar Google Maps (lapisan tepat di bawah kolektor agar bebas z-fighting)
function SideJunctions3D() {
  const junctionGeos = useMemo(() => {
    return SIDE_JUNCTIONS.map((j) => {
      const pts = j.points.map(([x, z]) => new THREE.Vector3(x, getTerrainHeight(x, z), z));
      const curve = new THREE.CatmullRomCurve3(
        pts.length === 2 ? [pts[0], pts[0].clone().lerp(pts[1], 0.5), pts[1]] : pts,
        false,
        'centripetal',
        0.5
      );
      const totalW = j.width + 0.12;
      const roadGeo = createRoadRibbonGeometry(curve, j.width, 64, 0.124, null, null, totalW);
      const curbColor =
        j.severity === 'Sangat Tinggi' ? '#ef4444' : j.severity === 'Tinggi' ? '#f59e0b' : '#94a3b8';
      const curbGeo = createRoadRibbonGeometry(curve, totalW, 64, 0.068, null, curbColor, totalW);
      const linePts = [];
      const up = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i <= 48; i++) {
        const t = i / 48;
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(t).normalize();
        const side = new THREE.Vector3().crossVectors(tan, up).normalize();
        const maxY = sampleRoadCrossMaxY(p, side, totalW);
        linePts.push([p.x, maxY + 0.136, p.z]);
      }
      return { id: j.id, roadGeo, curbGeo, linePts };
    });
  }, []);

  return (
    <group>
      {junctionGeos.map((jg) => (
        <group key={jg.id}>
          <mesh geometry={jg.curbGeo} receiveShadow userData={{ skipCartoonInk: true }}>
            <meshBasicMaterial vertexColors polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
          </mesh>
          <mesh geometry={jg.roadGeo} receiveShadow userData={{ skipCartoonInk: true }}>
            <meshToonMaterial color="#364154" polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
          </mesh>
          <Line points={jg.linePts} color="#f8fafc" lineWidth={1.2} dashed dashSize={0.28} gapSize={0.22} />
        </group>
      ))}
    </group>
  );
}

// Aliran Sungai Pasir Angin & Sungai Cilember (berada di bawah jembatan jalan raya)
function CisaruaRivers3D() {
  const rivers = useMemo(() => {
    const specs = [
      [
        [-5.8, -5.0],
        [-4.9, 3.3],
        [-3.8, 12.5],
      ],
      [
        [2.0, -3.5],
        [2.8, 6.2],
        [3.6, 13.5],
      ],
    ];
    return specs.map((coords, idx) => {
      const pts = coords.map(([x, z]) => new THREE.Vector3(x, getTerrainHeight(x, z), z));
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
      return { idx, geo: createRoadRibbonGeometry(curve, 0.42, 48, 0.032, null, '#38bdf8') };
    });
  }, []);

  return (
    <group>
      {rivers.map((r) => (
        <mesh key={r.idx} geometry={r.geo} receiveShadow userData={{ skipCartoonInk: true }}>
          <meshToonMaterial color="#38bdf8" />
        </mesh>
      ))}
    </group>
  );
}

export function DioramaScenery3D({ onSelectDest }) {
  const { terrainGeo, gridTexture } = useMemo(() => {
    const width = 164;
    const depth = 128;
    const segX = 164;
    const segZ = 128;

    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const lowColor = new THREE.Color('#f6eddd');
    const midColor = new THREE.Color('#dce9cc');
    const highColor = new THREE.Color('#a4d49c');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      if (y < 1.2) {
        tmp.copy(lowColor).lerp(midColor, Math.min(1, y / 1.2));
      } else {
        tmp.copy(midColor).lerp(highColor, Math.min(1, (y - 1.2) / 2.6));
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    // Tekstur grid kertas teknis isometrik ala ilustrasi kartun
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#dfd2bc';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(82, 64);
    tex.anisotropy = 4;

    return { terrainGeo: geo, gridTexture: tex };
  }, []);

  return (
    <group>
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial vertexColors map={gridTexture} roughness={0.96} metalness={0.0} />
      </mesh>
      <CisaruaRivers3D />
      <SideJunctions3D />
      <CiawiTollGate />
      <CisaruaLandmarks3D onSelectDest={onSelectDest} />
    </group>
  );
}

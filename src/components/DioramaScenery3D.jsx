import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import { CORRIDORS, getTerrainHeight, SIDE_JUNCTIONS } from '../data/puncakData';
import {
  getCorridorDim,
  getGradedTerrainHeight,
  isCoveredByHigherPriorityRoad,
  isNearAnyRoadXZ,
  isNearRiverXZ,
  isPointInsideOtherRoadAsphalt,
  RIVER_PATHS,
  ROAD_DIMENSIONS,
} from '../utils/roadNetwork';
import { CisaruaLandmarks3D } from './CisaruaLandmarks3D';

const STATUS_COLORS = {
  Lancar: '#10b981',
  Padat: '#f59e0b',
  Macet: '#ef4444',
};

const GAME_ASPHALT_COLOR = '#3b475a';
const CURB_TOP_COLOR = '#ebe4d6';
const CURB_WALL_COLOR = '#cfc6b4';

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
  [-35.5, -4.0, 4.2],  // GT Ciawi / KM 45A
  [-22.0, -3.5, 4.0],  // Masjid Harakatul Jannah
  [-23.5, 22.0, 4.0],  // Kopi Daong / Vimala Hills
  [-7.0, 8.2, 3.6],    // Nicole's & MiniMania
  [4.5, -4.8, 4.0],    // Cimory Dairyland Riverside
  [18.5, 2.0, 3.8],    // Simpang 4 Grand Ussu
  [29.5, -12.0, 3.8],  // The Ranch
  [30.0, 22.8, 4.0],   // HeHa Waterfall
  [40.0, 36.5, 5.0],   // Taman Safari Indonesia
  [53.0, 13.5, 4.6],   // Gunung Mas
];

function isInsideTourismFootprint(x, z) {
  return TOURISM_FOOTPRINTS.some(([tx, tz, r]) => Math.hypot(x - tx, z - tz) < r);
}

function isNearAnyRoad(x, z, extraRadius = 0.65) {
  return isNearAnyRoadXZ(x, z, extraRadius) || isNearRiverXZ(x, z, 0.35);
}

// Bangun pita aspal mulus sejajar kurva dengan tutup ujung bundar & anti-lipatan (bowtie)
function createAsphaltRibbonGeometry(curve, halfWidth = 0.8, segments = 140, yOffset = 0.14, withEndCaps = true) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0);

  let prevLeft = null;
  let prevRight = null;
  let firstFrame = null;
  let lastFrame = null;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const left = point.clone().addScaledVector(side, -halfWidth);
    const right = point.clone().addScaledVector(side, halfWidth);

    if (prevLeft) {
      const fwdXZ = new THREE.Vector2(tangent.x, tangent.z).normalize();
      if ((left.x - prevLeft.x) * fwdXZ.x + (left.z - prevLeft.z) * fwdXZ.y < 0.002) {
        left.x = prevLeft.x;
        left.z = prevLeft.z;
      }
      if ((right.x - prevRight.x) * fwdXZ.x + (right.z - prevRight.z) * fwdXZ.y < 0.002) {
        right.x = prevRight.x;
        right.z = prevRight.z;
      }
    }
    prevLeft = left;
    prevRight = right;

    const y = getTerrainHeight(point.x, point.z) + yOffset;
    if (i === 0) firstFrame = { center: new THREE.Vector3(point.x, y, point.z), tan: tangent.clone(), side: side.clone() };
    if (i === segments) lastFrame = { center: new THREE.Vector3(point.x, y, point.z), tan: tangent.clone(), side: side.clone() };

    positions.push(left.x, y, left.z);
    positions.push(right.x, y, right.z);
    uvs.push(0, t * 24, 1, t * 24);

    if (i < segments) {
      const a = i * 2;
      const b = i * 2 + 1;
      const cIdx = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, b, cIdx, b, d, cIdx);
    }
  }

  // Tutup ujung setengah lingkaran agar ujung jalan raya terlihat rapih seperti aset game
  const addCap = (frame, dirSign) => {
    if (!frame) return;
    const steps = 8;
    const cIdx = positions.length / 3;
    positions.push(frame.center.x, frame.center.y, frame.center.z);
    uvs.push(0.5, 0);
    for (let s = 0; s <= steps; s++) {
      const angle = (s / steps) * Math.PI;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const px = frame.center.x + frame.side.x * cosA * halfWidth + frame.tan.x * dirSign * sinA * halfWidth;
      const pz = frame.center.z + frame.side.z * cosA * halfWidth + frame.tan.z * dirSign * sinA * halfWidth;
      positions.push(px, frame.center.y, pz);
      uvs.push(0.5 + 0.5 * cosA, 0.5 * sinA);
      if (s > 0) {
        const cur = cIdx + 1 + s;
        const prev = cIdx + s;
        if (dirSign < 0) indices.push(cIdx, prev, cur);
        else indices.push(cIdx, cur, prev);
      }
    }
  };

  if (withEndCaps) {
    addCap(firstFrame, -1);
    addCap(lastFrame, 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Bangun trotoar beton 3D + trim status tipis + garis ink kartun + marka putus yang otomatis berhenti di mulut simpang
function buildGameRoadDetails(
  curve,
  roadKey,
  dim,
  segments,
  segmentSnapshots = null,
  statusColorHex = '#10b981',
  includeMarkings = true,
  includeEdgeLines = false
) {
  const up = new THREE.Vector3(0, 1, 0);
  const tmpColor = new THREE.Color();
  const { halfW, curbW, roadY, curbY, markY } = dim;
  const totalW = halfW + curbW;
  const trimW = Math.min(curbW * 0.48, 0.1);
  const skirtBottomOffset = roadY - 0.16;

  const getColorForU = (u) => {
    if (segmentSnapshots && segmentSnapshots.length > 0) {
      const seg =
        segmentSnapshots.find((s) => u >= s.uStart && u <= s.uEnd) ||
        segmentSnapshots[segmentSnapshots.length - 1];
      return tmpColor.set(STATUS_COLORS[seg.density_level] || '#10b981');
    }
    return tmpColor.set(statusColorHex);
  };

  const samples = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const baseY = getTerrainHeight(p.x, p.z);
    samples.push({ t, p, tan, side, baseY });
  }

  // Geometri trotoar beton (top + dinding samping luar agar solid seperti balok 3D)
  const curbPos = [];
  const curbColors = [];
  const curbIdx = [];

  // Geometri garis status ramping di tepi dalam trotoar
  const trimPos = [];
  const trimColors = [];
  const trimIdx = [];

  const outerInkChunks = [];
  const innerInkChunks = [];
  const topCol = new THREE.Color(CURB_TOP_COLOR);
  const wallCol = new THREE.Color(CURB_WALL_COLOR);

  const pushQuad = (posArr, colArr, idxArr, p0, p1, p2, p3, cTop, cBot = cTop) => {
    const start = posArr.length / 3;
    posArr.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
    colArr.push(
      cTop.r, cTop.g, cTop.b,
      cTop.r, cTop.g, cTop.b,
      cBot.r, cBot.g, cBot.b,
      cBot.r, cBot.g, cBot.b
    );
    idxArr.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
  };

  [-1, 1].forEach((sideSign) => {
    let curOuterInk = [];
    let curInnerInk = [];

    for (let i = 0; i < segments; i++) {
      const sA = samples[i];
      const sB = samples[i + 1];
      const midPtX = (sA.p.x + sB.p.x) * 0.5 + (sA.side.x + sB.side.x) * 0.5 * sideSign * (halfW + curbW * 0.45);
      const midPtZ = (sA.p.z + sB.p.z) * 0.5 + (sA.side.z + sB.side.z) * 0.5 * sideSign * (halfW + curbW * 0.45);

      const blocked = isPointInsideOtherRoadAsphalt(midPtX, midPtZ, roadKey, 0.12);
      if (blocked) {
        if (curOuterInk.length >= 2) outerInkChunks.push(curOuterInk);
        if (curInnerInk.length >= 2) innerInkChunks.push(curInnerInk);
        curOuterInk = [];
        curInnerInk = [];
        continue;
      }

      const inA = new THREE.Vector3(
        sA.p.x + sA.side.x * sideSign * halfW,
        sA.baseY + curbY,
        sA.p.z + sA.side.z * sideSign * halfW
      );
      const outA = new THREE.Vector3(
        sA.p.x + sA.side.x * sideSign * totalW,
        sA.baseY + curbY,
        sA.p.z + sA.side.z * sideSign * totalW
      );
      const inB = new THREE.Vector3(
        sB.p.x + sB.side.x * sideSign * halfW,
        sB.baseY + curbY,
        sB.p.z + sB.side.z * sideSign * halfW
      );
      const outB = new THREE.Vector3(
        sB.p.x + sB.side.x * sideSign * totalW,
        sB.baseY + curbY,
        sB.p.z + sB.side.z * sideSign * totalW
      );

      // Atas trotoar
      if (sideSign > 0) pushQuad(curbPos, curbColors, curbIdx, inA, inB, outA, outB, topCol, topCol);
      else pushQuad(curbPos, curbColors, curbIdx, outA, outB, inA, inB, topCol, topCol);

      // Dinding luar trotoar turun ke tanggul terrain (tidak mengambang)
      const wallBotA = new THREE.Vector3(outA.x, sA.baseY + skirtBottomOffset, outA.z);
      const wallBotB = new THREE.Vector3(outB.x, sB.baseY + skirtBottomOffset, outB.z);
      if (sideSign > 0) pushQuad(curbPos, curbColors, curbIdx, outA, outB, wallBotA, wallBotB, topCol, wallCol);
      else pushQuad(curbPos, curbColors, curbIdx, wallBotA, wallBotB, outA, outB, wallCol, topCol);

      // Trim status tipis di tepi dalam trotoar
      const tInA = new THREE.Vector3(
        sA.p.x + sA.side.x * sideSign * (halfW + 0.01),
        sA.baseY + curbY + 0.005,
        sA.p.z + sA.side.z * sideSign * (halfW + 0.01)
      );
      const tOutA = new THREE.Vector3(
        sA.p.x + sA.side.x * sideSign * (halfW + trimW),
        sA.baseY + curbY + 0.005,
        sA.p.z + sA.side.z * sideSign * (halfW + trimW)
      );
      const tInB = new THREE.Vector3(
        sB.p.x + sB.side.x * sideSign * (halfW + 0.01),
        sB.baseY + curbY + 0.005,
        sB.p.z + sB.side.z * sideSign * (halfW + 0.01)
      );
      const tOutB = new THREE.Vector3(
        sB.p.x + sB.side.x * sideSign * (halfW + trimW),
        sB.baseY + curbY + 0.005,
        sB.p.z + sB.side.z * sideSign * (halfW + trimW)
      );
      const stColA = getColorForU(sA.t).clone();
      const stColB = getColorForU(sB.t).clone();
      if (sideSign > 0) pushQuad(trimPos, trimColors, trimIdx, tInA, tInB, tOutA, tOutB, stColA, stColB);
      else pushQuad(trimPos, trimColors, trimIdx, tOutA, tOutB, tInA, tInB, stColA, stColB);

      if (curOuterInk.length === 0) curOuterInk.push([outA.x, outA.y + 0.008, outA.z]);
      curOuterInk.push([outB.x, outB.y + 0.008, outB.z]);

      if (curInnerInk.length === 0) curInnerInk.push([inA.x, inA.y + 0.008, inA.z]);
      curInnerInk.push([inB.x, inB.y + 0.008, inB.z]);
    }
    if (curOuterInk.length >= 2) outerInkChunks.push(curOuterInk);
    if (curInnerInk.length >= 2) innerInkChunks.push(curInnerInk);
  });

  const curbGeo = new THREE.BufferGeometry();
  curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
  curbGeo.setAttribute('color', new THREE.Float32BufferAttribute(curbColors, 3));
  curbGeo.setIndex(curbIdx);
  curbGeo.computeVertexNormals();

  const trimGeo = new THREE.BufferGeometry();
  trimGeo.setAttribute('position', new THREE.Float32BufferAttribute(trimPos, 3));
  trimGeo.setAttribute('color', new THREE.Float32BufferAttribute(trimColors, 3));
  trimGeo.setIndex(trimIdx);
  trimGeo.computeVertexNormals();

  return { curbGeo, trimGeo, outerInkChunks, innerInkChunks };
}

// Bangun corak garis putus-putus atau solid 3D nyata di atas permukaan aspal (selalu tajam dari dekat hingga jauh)
function createLaneStripesGeometry(
  curve,
  roadKey,
  ownPriority,
  laneOffsets = [0],
  markY = 0.16,
  halfStripeW = 0.1,
  dashLen = 1.25,
  gapLen = 0.85
) {
  const pos = [];
  const idx = [];
  const up = new THREE.Vector3(0, 1, 0);
  const length = curve.getLength();
  const stepDist = 0.42;
  const totalSteps = Math.max(24, Math.floor(length / stepDist));
  const cycle = dashLen + gapLen;

  laneOffsets.forEach((laneOff) => {
    for (let i = 0; i < totalSteps; i++) {
      const distMid = ((i + 0.5) / totalSteps) * length;
      if (gapLen > 0 && distMid % cycle > dashLen) continue;

      const tA = i / totalSteps;
      const tB = (i + 1) / totalSteps;
      const pA = curve.getPointAt(tA);
      const pB = curve.getPointAt(tB);
      const tanA = curve.getTangentAt(tA).normalize();
      const sideA = new THREE.Vector3().crossVectors(tanA, up).normalize();
      const tanB = curve.getTangentAt(tB).normalize();
      const sideB = new THREE.Vector3().crossVectors(tanB, up).normalize();

      const midX = (pA.x + pB.x) * 0.5 + sideA.x * laneOff;
      const midZ = (pA.z + pB.z) * 0.5 + sideA.z * laneOff;
      if (isCoveredByHigherPriorityRoad(midX, midZ, roadKey, ownPriority)) continue;

      const yA = getTerrainHeight(pA.x, pA.z) + markY;
      const yB = getTerrainHeight(pB.x, pB.z) + markY;

      const start = pos.length / 3;
      const lAx = pA.x + sideA.x * (laneOff - halfStripeW);
      const lAz = pA.z + sideA.z * (laneOff - halfStripeW);
      const rAx = pA.x + sideA.x * (laneOff + halfStripeW);
      const rAz = pA.z + sideA.z * (laneOff + halfStripeW);

      const lBx = pB.x + sideB.x * (laneOff - halfStripeW);
      const lBz = pB.z + sideB.z * (laneOff - halfStripeW);
      const rBx = pB.x + sideB.x * (laneOff + halfStripeW);
      const rBz = pB.z + sideB.z * (laneOff + halfStripeW);

      pos.push(lAx, yA, lAz, rAx, yA, rAz, lBx, yB, lBz, rBx, yB, rBz);
      idx.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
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

  const dim = getCorridorDim(corridor);
  const { halfW, roadY, markY } = dim;
  const roadSegments = corridor.id === 1 ? 220 : 120;
  const roadPriority = corridor.is_priority ? 3 : corridor.is_toll ? 2 : 1;

  const statusColor = isAlternativeHighlighted
    ? '#06b6d4'
    : STATUS_COLORS[snapshot.density_level] || '#10b981';

  // Tanpa withEndCaps agar tidak menimbulkan bundaran/cembungan di tepi persimpangan
  const roadGeo = useMemo(
    () => createAsphaltRibbonGeometry(curve, halfW, roadSegments, roadY, false),
    [curve, halfW, roadSegments, roadY]
  );

  const segKey = segmentSnapshots ? segmentSnapshots.map((s) => s.density_level).join('-') : statusColor;
  const roadDetails = useMemo(
    () =>
      buildGameRoadDetails(
        curve,
        `cor-${corridor.id}`,
        dim,
        roadSegments,
        corridor.id === 1 && !isAlternativeHighlighted ? segmentSnapshots : null,
        statusColor,
        false,
        false
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [curve, corridor.id, roadSegments, segKey, isAlternativeHighlighted, statusColor]
  );

  // Corak garis putus-putus tengah & garis lajur 3D nyata di atas aspal
  const dashedStripesGeo = useMemo(() => {
    if (corridor.is_toll) {
      return createLaneStripesGeometry(curve, `cor-${corridor.id}`, roadPriority, [-0.96, 0.96], markY, 0.1, 1.3, 0.85);
    }
    if (corridor.is_priority) {
      return createLaneStripesGeometry(curve, `cor-${corridor.id}`, roadPriority, [0], markY, 0.125, 1.45, 0.85);
    }
    return createLaneStripesGeometry(curve, `cor-${corridor.id}`, roadPriority, [0], markY, 0.1, 1.2, 0.8);
  }, [curve, corridor.id, corridor.is_toll, corridor.is_priority, roadPriority, markY]);

  const solidEdgesGeo = useMemo(
    () =>
      createLaneStripesGeometry(
        curve,
        `cor-${corridor.id}`,
        roadPriority,
        [-(halfW - 0.18), halfW - 0.18],
        markY,
        0.06,
        2.0,
        0
      ),
    [curve, corridor.id, roadPriority, halfW, markY]
  );

  // Median beton 3D untuk Tol Jagorawi
  const tollMedianGeo = useMemo(
    () => (corridor.is_toll ? createAsphaltRibbonGeometry(curve, 0.11, 96, markY + 0.045, false) : null),
    [curve, corridor.is_toll, markY]
  );

  const roadsideData = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    const poles = [];
    const buildings = [];
    const trees = [];
    const wireLeft = [];
    const wireRight = [];

    if (corridor.id === 1 || corridor.id === 2 || corridor.id === 3) {
      const poleSteps = corridor.id === 1 ? 22 : corridor.id === 2 ? 12 : 9;
      for (let i = 1; i < poleSteps; i++) {
        const u = i / poleSteps;
        const pt = curve.getPointAt(u);
        const tan = curve.getTangentAt(u).normalize();
        const side = new THREE.Vector3().crossVectors(tan, up).normalize();
        const rotY = Math.atan2(tan.x, tan.z);

        const isEven = i % 2 === 0;
        const poleSide = isEven ? 1 : -1;
        const offsetDist = halfW + dim.curbW * 0.78;
        const polePt = pt.clone().addScaledVector(side, poleSide * offsetDist);
        const lampPt = pt.clone().addScaledVector(side, -poleSide * offsetDist);

        const py = getTerrainHeight(polePt.x, polePt.z) + dim.curbY * 0.9;
        const ly = getTerrainHeight(lampPt.x, lampPt.z) + dim.curbY * 0.9;
        const ownKey = `cor-${corridor.id}`;

        // Pasang tiang rapi di trotoar dan jangan pernah di dalam mulut persimpangan / sungai
        const poleBlocked =
          isPointInsideOtherRoadAsphalt(polePt.x, polePt.z, ownKey, 0.4) ||
          isNearRiverXZ(polePt.x, polePt.z, 0.25);
        const lampBlocked =
          isPointInsideOtherRoadAsphalt(lampPt.x, lampPt.z, ownKey, 0.4) ||
          isNearRiverXZ(lampPt.x, lampPt.z, 0.25);

        if (!poleBlocked && !lampBlocked) {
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
      const slotCount = corridor.id === 1 ? 42 : 16;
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
            const treeDist = halfW + dim.curbW + 0.9 + (seed % 3) * 0.35;
            const tp = pt.clone().addScaledVector(side, sideSign * treeDist);
            if (!isInsideTourismFootprint(tp.x, tp.z) && !isNearAnyRoad(tp.x, tp.z, 0.35)) {
              trees.push({
                pos: [tp.x, getTerrainHeight(tp.x, tp.z), tp.z],
                scale: 1.02 + (seed % 4) * 0.12,
                variant: corridor.id === 1 && u > 0.35 ? 'pine' : 'round',
              });
            }
          } else {
            const bDist = halfW + dim.curbW + 1.25 + (seed % 2) * 0.32;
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

    const pPt = curve.getPointAt(0.455);
    const pTan = curve.getTangentAt(0.455).normalize();
    const pSide = new THREE.Vector3().crossVectors(pTan, up).normalize();
    const pRot = Math.atan2(pTan.x, pTan.z);

    const pNorth = pPt.clone().addScaledVector(pSide, -(halfW + 1.15));
    const pSouth = pPt.clone().addScaledVector(pSide, halfW + 1.05);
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
      {/* Permukaan Aspal Game Matte Slate */}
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
        <meshToonMaterial color={hovered || isSelected ? '#45546a' : GAME_ASPHALT_COLOR} />
      </mesh>

      {/* Trotoar Beton 3D & Dinding Bahu yang berhenti rapih di mulut simpang */}
      <mesh geometry={roadDetails.curbGeo} receiveShadow castShadow userData={{ skipCartoonInk: true }}>
        <meshToonMaterial vertexColors color="#ffffff" />
      </mesh>

      {/* Strip Indikator Status Kepadatan Ramping di Bibir Trotoar */}
      <mesh
        geometry={roadDetails.trimGeo}
        userData={{ skipCartoonInk: true }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(corridor);
        }}
      >
        <meshStandardMaterial
          vertexColors
          color="#ffffff"
          emissive={isAlternativeHighlighted ? '#06b6d4' : '#0f172a'}
          emissiveIntensity={isAlternativeHighlighted ? 0.55 : hovered || isSelected ? 0.35 : 0.1}
          roughness={0.4}
        />
      </mesh>

      {/* Garis Outline Ink Kartun di Tepi Trotoar */}
      {roadDetails.outerInkChunks.map((pts, idx) => (
        <Line key={`oi-${idx}`} points={pts} color="#1d2432" lineWidth={1.6} />
      ))}
      {roadDetails.innerInkChunks.map((pts, idx) => (
        <Line key={`ii-${idx}`} points={pts} color="#1d2432" lineWidth={1.0} transparent opacity={0.65} />
      ))}

      {/* Median Beton Tol + Corak Garis Putus-Putus 3D di Semua Jalan */}
      {tollMedianGeo && (
        <mesh geometry={tollMedianGeo} castShadow receiveShadow userData={{ skipCartoonInk: true }}>
          <meshToonMaterial color="#e5ded0" />
        </mesh>
      )}
      <mesh geometry={dashedStripesGeo} userData={{ skipCartoonInk: true }}>
        <meshBasicMaterial color={corridor.is_priority ? '#facc15' : '#f8fafc'} />
      </mesh>
      <mesh geometry={solidEdgesGeo} userData={{ skipCartoonInk: true }}>
        <meshBasicMaterial color="#f8fafc" transparent opacity={0.85} />
      </mesh>

      {/* Tiang Listrik & PJU menggunakan Shared Geometry/Material */}
      {roadsideData.poles.map((item, idx) => (
        <group key={`pole-${idx}`}>
          <UtilityPole3D position={item.pole} rotationY={item.rotY} hasTrafo={item.hasTrafo} />
          <StreetLamp3D position={item.lamp} rotationY={item.rotY} inwardSign={item.inwardSign} />
        </group>
      ))}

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
  const gy = getTerrainHeight(-35.5, -4.0) + 0.148;
  return (
    <group position={[-35.5, gy, -4.0]} rotation={[0, 2.27, 0]}>
      <mesh position={[0, 0.78, -2.35]} castShadow>
        <boxGeometry args={[0.28, 1.56, 0.28]} />
        <meshStandardMaterial color="#e7e0d2" />
      </mesh>
      <mesh position={[0, 0.78, 2.35]} castShadow>
        <boxGeometry args={[0.28, 1.56, 0.28]} />
        <meshStandardMaterial color="#e7e0d2" />
      </mesh>
      <mesh position={[0, 1.54, 0]} castShadow>
        <boxGeometry args={[0.72, 0.36, 5.1]} />
        <meshStandardMaterial color="#1d4ed8" roughness={0.35} />
      </mesh>
    </group>
  );
}

// Gerbang Portal Jalan Raya di Ujung Peta + Jembatan Sungai Batu + Zebra Crosswalk
function HighwayPortalsAndBridges3D() {
  const portals = [
    { x: -38.5, z: -26.0, rotY: 0.123, width: 4.8, color: '#15803d' },
    { x: -31.0, z: 20.5, rotY: -0.195, width: 4.8, color: '#15803d' },
    { x: -46.0, z: 6.0, rotY: 1.777, width: 3.5, color: '#0369a1' },
    { x: 71.5, z: 19.0, rotY: 0.999, width: 5.0, color: '#0f766e' },
  ];

  const bridges = [
    { x: -13.36, z: 0.76, rotY: 1.841, span: 3.0, halfW: 2.45 },   // Jembatan Pasir Angin
    { x: 3.75, z: 2.36, rotY: 1.402, span: 3.0, halfW: 2.45 },      // Jembatan Sungai Cilember
    { x: -18.48, z: 16.99, rotY: 1.06, span: 2.4, halfW: 1.66 },    // Jembatan Bypass Cikopo Barat
    { x: 8.99, z: 17.01, rotY: 2.096, span: 2.4, halfW: 1.66 },     // Jembatan Bypass Cikopo Timur
  ];

  const crosswalks = [
    { x: -21.61, z: 3.02, rotY: 1.513 },
    { x: 0.54, z: 1.95, rotY: 1.472 },
    { x: 18.18, z: 2.12, rotY: 1.942 },
    { x: 27.59, z: 0.03, rotY: 1.493 },
  ];

  return (
    <group>
      {/* Portal Gerbang Jalan Batas Peta */}
      {portals.map((p, idx) => {
        const y = getTerrainHeight(p.x, p.z) + 0.145;
        return (
          <group key={`portal-${idx}`} position={[p.x, y, p.z]} rotation={[0, p.rotY, 0]}>
            <mesh position={[-p.width * 0.5, 0.72, 0]} castShadow>
              <boxGeometry args={[0.28, 1.44, 0.28]} />
              <meshStandardMaterial color="#ece5d5" roughness={0.6} />
            </mesh>
            <mesh position={[p.width * 0.5, 0.72, 0]} castShadow>
              <boxGeometry args={[0.28, 1.44, 0.28]} />
              <meshStandardMaterial color="#ece5d5" roughness={0.6} />
            </mesh>
            <mesh position={[0, 1.44, 0]} castShadow>
              <boxGeometry args={[p.width + 0.52, 0.36, 0.38]} />
              <meshStandardMaterial color={p.color} roughness={0.45} />
            </mesh>
          </group>
        );
      })}

      {/* Dinding Pengaman Jembatan Sungai */}
      {bridges.map((b, idx) => {
        const y = getTerrainHeight(b.x, b.z) + 0.165;
        return (
          <group key={`bridge-${idx}`} position={[b.x, y, b.z]} rotation={[0, b.rotY, 0]}>
            {[-b.halfW, b.halfW].map((sx, si) => (
              <group key={si} position={[sx, 0, 0]}>
                <mesh position={[0, 0.09, 0]} castShadow>
                  <boxGeometry args={[0.22, 0.32, b.span]} />
                  <meshStandardMaterial color="#ebe4d6" roughness={0.65} />
                </mesh>
                <mesh position={[0, 0.27, 0]}>
                  <boxGeometry args={[0.26, 0.08, b.span + 0.12]} />
                  <meshStandardMaterial color="#64748b" roughness={0.5} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}

      {/* Zebra Crosswalk Penyeberangan Jalan */}
      {crosswalks.map((cw, idx) => {
        const y = getTerrainHeight(cw.x, cw.z) + 0.163;
        return (
          <group key={`cw-${idx}`} position={[cw.x, y, cw.z]} rotation={[0, cw.rotY, 0]}>
            {[-1.56, -1.04, -0.52, 0, 0.52, 1.04, 1.56].map((ox, si) => (
              <mesh key={si} position={[ox, 0, 0]} userData={{ skipCartoonInk: true }}>
                <boxGeometry args={[0.26, 0.012, 1.05]} />
                <meshBasicMaterial color="#f8fafc" />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

// Jaringan Jalan Penghubung Bergaya Game 3D dengan Trotoar & Corak Garis Putus-Putus Konsisten
function SideJunctions3D() {
  const junctionGeos = useMemo(() => {
    const dim = ROAD_DIMENSIONS.junction;
    return SIDE_JUNCTIONS.map((j) => {
      const roadDim = { ...dim, halfW: j.width || dim.halfW };
      const pts = j.points.map(([x, z]) => new THREE.Vector3(x, getTerrainHeight(x, z), z));
      const curve = new THREE.CatmullRomCurve3(
        pts.length === 2 ? [pts[0], pts[0].clone().lerp(pts[1], 0.5), pts[1]] : pts,
        false,
        'centripetal',
        0.5
      );
      const roadGeo = createAsphaltRibbonGeometry(curve, roadDim.halfW, 56, roadDim.roadY, false);
      const curbColor =
        j.severity === 'Sangat Tinggi' ? '#ef4444' : j.severity === 'Tinggi' ? '#f59e0b' : '#64748b';
      const details = buildGameRoadDetails(
        curve,
        `sj-${j.id}`,
        roadDim,
        56,
        null,
        curbColor,
        false,
        false
      );
      const dashedGeo = createLaneStripesGeometry(
        curve,
        `sj-${j.id}`,
        0,
        [0],
        roadDim.markY,
        0.09,
        1.05,
        0.75
      );
      return { id: j.id, roadGeo, details, dashedGeo };
    });
  }, []);

  return (
    <group>
      {junctionGeos.map((jg) => (
        <group key={jg.id}>
          <mesh geometry={jg.roadGeo} receiveShadow userData={{ skipCartoonInk: true }}>
            <meshToonMaterial color={GAME_ASPHALT_COLOR} />
          </mesh>
          <mesh geometry={jg.details.curbGeo} receiveShadow castShadow userData={{ skipCartoonInk: true }}>
            <meshToonMaterial vertexColors color="#ffffff" />
          </mesh>
          <mesh geometry={jg.details.trimGeo} userData={{ skipCartoonInk: true }}>
            <meshBasicMaterial vertexColors />
          </mesh>
          {jg.details.outerInkChunks.map((pts, idx) => (
            <Line key={`joi-${idx}`} points={pts} color="#1d2432" lineWidth={1.3} />
          ))}
          <mesh geometry={jg.dashedGeo} userData={{ skipCartoonInk: true }}>
            <meshBasicMaterial color="#f8fafc" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// Aliran Sungai Pasir Angin & Sungai Cilember di palung terukir di bawah jembatan
function CisaruaRivers3D() {
  const rivers = useMemo(() => {
    return RIVER_PATHS.map((coords, idx) => {
      const pts = coords.map(([x, z]) => new THREE.Vector3(x, getTerrainHeight(x, z), z));
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
      return {
        idx,
        bedGeo: createAsphaltRibbonGeometry(curve, 0.56, 48, -0.18, true),
        waterGeo: createAsphaltRibbonGeometry(curve, 0.40, 48, -0.10, true),
      };
    });
  }, []);

  return (
    <group>
      {rivers.map((r) => (
        <group key={r.idx}>
          <mesh geometry={r.bedGeo} receiveShadow userData={{ skipCartoonInk: true }}>
            <meshToonMaterial color="#d9cdb8" />
          </mesh>
          <mesh geometry={r.waterGeo} receiveShadow userData={{ skipCartoonInk: true }}>
            <meshToonMaterial color="#38bdf8" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function DioramaScenery3D({ onSelectDest }) {
  const offsetX = 12;
  const offsetZ = 2;
  const { terrainGeo, gridTexture } = useMemo(() => {
    const width = 166;
    const depth = 110;
    const segX = 180;
    const segZ = 120;

    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const lowColor = new THREE.Color('#f6eddd');
    const midColor = new THREE.Color('#dce9cc');
    const highColor = new THREE.Color('#a4d49c');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + offsetX;
      const wz = pos.getZ(i) + offsetZ;
      const y = getGradedTerrainHeight(wx, wz);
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
    tex.repeat.set(83, 55);
    tex.anisotropy = 4;

    return { terrainGeo: geo, gridTexture: tex };
  }, []);

  return (
    <group>
      <mesh geometry={terrainGeo} position={[offsetX, 0, offsetZ]} receiveShadow>
        <meshStandardMaterial vertexColors map={gridTexture} roughness={0.96} metalness={0.0} />
      </mesh>
      <CisaruaRivers3D />
      <SideJunctions3D />
      <HighwayPortalsAndBridges3D />
      <CiawiTollGate />
      <CisaruaLandmarks3D onSelectDest={onSelectDest} />
    </group>
  );
}

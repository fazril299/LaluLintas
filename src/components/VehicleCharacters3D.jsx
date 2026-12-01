import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CORRIDORS, getTerrainHeight } from '../data/puncakData';
import { checkVehicleTrafficSignal } from '../utils/trafficSignals';
import { computeTourismParkingWorldZones } from './CisaruaLandmarks3D';

const CAR_PALETTE = [
  '#f8fafc', // Pearl White
  '#ea580c', // Terracotta
  '#0ea5e9', // Sky Blue
  '#14b8a6', // Teal
  '#f59e0b', // Amber
  '#cbd5e1', // Silver
  '#ef4444', // Signal Red
  '#6366f1', // Indigo
];

const VARIANT_LABELS = {
  mpv: 'MPV Keluarga',
  sedan: 'Sedan Kompak',
  angkot: 'Angkot Bogor',
  bus: 'Bus Wisata Puncak',
  truck: 'Truk Logistik',
  patwal: 'Patwal Polres Bogor',
};

// Shared geometries & materials agar 84+ mobil berjalan super mulus
const WHEEL_TIRE_GEO = new THREE.CylinderGeometry(0.052, 0.052, 0.038, 8);
const WHEEL_RIM_GEO = new THREE.CylinderGeometry(0.028, 0.028, 0.042, 6);
const WHEEL_TIRE_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
const WHEEL_RIM_MAT = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.35, metalness: 0.45 });
const GLASS_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.15, metalness: 0.4 });
const HEADLIGHT_MAT = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 1.0 });
const SHADOW_MAT = new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.2 });

const _geoCache = {};
function getCarGeo(key, w, h, d) {
  if (!_geoCache[key]) _geoCache[key] = new THREE.BoxGeometry(w, h, d);
  return _geoCache[key];
}

const _matCache = {};
function getBodyMat(colorHex) {
  if (!_matCache[colorHex]) _matCache[colorHex] = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.38, metalness: 0.06 });
  return _matCache[colorHex];
}

// Karakter Mobil 3D bergaya miniatur Bogor-Puncak
export function CharacterCar3D({
  variant = 'mpv',
  bodyColor = '#f8fafc',
  isBraking = false,
  isSelected = false,
  brakeMatRef,
  onClick,
}) {
  const isBus = variant === 'bus';
  const isPatwal = variant === 'patwal';
  const isAngkot = variant === 'angkot';
  const isTruck = variant === 'truck';
  const isMpv = variant === 'mpv';

  const length = isBus ? 0.86 : isTruck ? 0.72 : isMpv ? 0.56 : isAngkot ? 0.5 : 0.48;
  const width = isBus ? 0.31 : isTruck ? 0.29 : 0.26;
  const bodyH = isBus ? 0.24 : isTruck ? 0.14 : isAngkot ? 0.15 : isMpv ? 0.13 : 0.11;
  const cabinH = isBus ? 0.13 : isTruck ? 0.16 : isAngkot ? 0.13 : isMpv ? 0.12 : 0.095;
  const cabinLen = isBus ? length * 0.92 : isAngkot ? length * 0.85 : isMpv ? length * 0.66 : length * 0.55;
  const wheelZ = length * 0.32;
  const wheelX = width * 0.52;

  const actualBodyColor = isPatwal
    ? '#ffffff'
    : isAngkot
      ? '#06b6d4'
      : isTruck
        ? '#f59e0b'
        : bodyColor;

  const bodyMat = getBodyMat(actualBodyColor);

  return (
    <group
      scale={1.42}
      onClick={onClick}
      onPointerOver={(e) => {
        if (onClick) {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        if (onClick) document.body.style.cursor = 'auto';
      }}
    >
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[length * 0.65, length * 0.78, 20]} />
          <meshBasicMaterial color="#0ea5e9" side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Bayangan kontak halus */}
      <mesh
        geometry={getCarGeo(`sh-${variant}`, width * 1.25, 0.005, length * 1.1)}
        material={SHADOW_MAT}
        position={[0, 0.014, 0]}
        userData={{ skipCartoonInk: true }}
      />

      {/* Bodi Bawah */}
      <mesh
        geometry={getCarGeo(`body-${variant}`, width, bodyH, length)}
        material={bodyMat}
        position={[0, 0.065 + bodyH / 2, 0]}
      />

      {(isBus || isPatwal || isAngkot) && (
        <mesh
          geometry={getCarGeo(`stripe-${variant}`, width + 0.008, 0.036, length * 0.96)}
          material={getBodyMat(isPatwal ? '#1d4ed8' : isAngkot ? '#16a34a' : '#0f766e')}
          position={[0, 0.09, 0]}
        />
      )}

      {isTruck ? (
        <group>
          <mesh
            geometry={getCarGeo('trk-box', width * 0.96, 0.24, length * 0.62)}
            material={getBodyMat('#e2e8f0')}
            position={[0, 0.065 + bodyH + 0.12, -length * 0.16]}
          />
          <mesh
            geometry={getCarGeo('trk-cab', width * 0.9, 0.16, length * 0.32)}
            material={getBodyMat('#f59e0b')}
            position={[0, 0.065 + bodyH + 0.08, length * 0.26]}
          />
          <mesh
            geometry={getCarGeo('trk-win', width * 0.92, 0.1, length * 0.26)}
            material={GLASS_MAT}
            position={[0, 0.065 + bodyH + 0.09, length * 0.28]}
          />
        </group>
      ) : (
        <>
          <mesh
            geometry={getCarGeo(`cab-${variant}`, width * 0.88, cabinH, cabinLen)}
            material={bodyMat}
            position={[0, 0.065 + bodyH + cabinH / 2 - 0.01, isBus || isAngkot ? 0 : -0.02]}
          />
          <mesh
            geometry={getCarGeo(`win-${variant}`, width * 0.91, cabinH * 0.68, cabinLen * 0.84)}
            material={GLASS_MAT}
            position={[0, 0.065 + bodyH + cabinH / 2 - 0.01, isBus || isAngkot ? 0 : -0.02]}
          />
        </>
      )}

      {isMpv && (
        <mesh
          geometry={getCarGeo('mpv-rack', width * 0.58, 0.032, length * 0.34)}
          material={getBodyMat('#334155')}
          position={[0, 0.065 + bodyH + cabinH + 0.014, -0.04]}
        />
      )}

      {isPatwal && (
        <group position={[0, 0.065 + bodyH + cabinH + 0.02, 0]}>
          <mesh position={[-0.045, 0, 0]}>
            <boxGeometry args={[0.06, 0.03, 0.04]} />
            <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={1.2} />
          </mesh>
          <mesh position={[0.045, 0, 0]}>
            <boxGeometry args={[0.06, 0.03, 0.04]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.2} />
          </mesh>
        </group>
      )}

      {/* Lampu Depan (+Z) */}
      <mesh geometry={getCarGeo('hl', 0.052, 0.03, 0.012)} material={HEADLIGHT_MAT} position={[-width * 0.32, 0.1, length / 2 + 0.005]} />
      <mesh geometry={getCarGeo('hl', 0.052, 0.03, 0.012)} material={HEADLIGHT_MAT} position={[width * 0.32, 0.1, length / 2 + 0.005]} />

      {/* Lampu Rem Belakang (-Z) menyala terang saat mengerem / macet / lampu merah */}
      <mesh geometry={getCarGeo('bl', width * 0.72, 0.034, 0.014)} position={[0, 0.1, -length / 2 - 0.006]}>
        <meshStandardMaterial
          ref={brakeMatRef}
          color="#ef4444"
          emissive="#ef4444"
          emissiveIntensity={isBraking ? 2.5 : 0.25}
        />
      </mesh>

      {/* 4 Roda + Velg */}
      {[
        [-wheelX, 0.052, wheelZ],
        [wheelX, 0.052, wheelZ],
        [-wheelX, 0.052, -wheelZ],
        [wheelX, 0.052, -wheelZ],
      ].map(([wx, wy, wz], idx) => (
        <group key={idx} position={[wx, wy, wz]}>
          <mesh geometry={WHEEL_TIRE_GEO} material={WHEEL_TIRE_MAT} rotation={[0, 0, Math.PI / 2]} />
          <mesh geometry={WHEEL_RIM_GEO} material={WHEEL_RIM_MAT} rotation={[0, 0, Math.PI / 2]} />
        </group>
      ))}
    </group>
  );
}

const _up = new THREE.Vector3(0, 1, 0);
const _pos = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _baseTan = new THREE.Vector3();
const _baseSide = new THREE.Vector3();
const _exitPos = new THREE.Vector3();
const _exitAhead = new THREE.Vector3();
const _spawnPos = new THREE.Vector3();
const _spawnAhead = new THREE.Vector3();
const _scratchFwd = { x: 1, z: 0 };

function computeRoadPoseInto(curve, u, laneOffset, dir, outPos, outAhead, outForwardXZ, yOffset = 0.162) {
  const clampedU = Math.max(0.001, Math.min(0.999, u));
  curve.getPointAt(clampedU, _pos);
  curve.getTangentAt(clampedU, _baseTan).normalize();
  _tan.copy(_baseTan);
  if (dir < 0) _tan.negate();

  _baseSide.crossVectors(_baseTan, _up).normalize();
  outPos.copy(_pos).addScaledVector(_baseSide, laneOffset);
  const roadBaseY = getTerrainHeight(_pos.x, _pos.z);
  outPos.y = roadBaseY + yOffset;

  outAhead.copy(outPos).addScaledVector(_tan, 0.5);
  outAhead.y = getTerrainHeight(outAhead.x, outAhead.z) + yOffset;

  const flen = Math.hypot(_tan.x, _tan.z) || 1;
  outForwardXZ.x = _tan.x / flen;
  outForwardXZ.z = _tan.z / flen;
}

// Generator 84 Kendaraan AI Lintas 7 Koridor & Multi-Lajur (mampu membentuk antrean macet panjang & patuh APILL)
function buildTrafficFleetBlueprint() {
  const fleet = [];
  const pushBatch = (corridorId, count, variants, goalUp, goalDown, zoneUp = null, zoneDown = null) => {
    for (let k = 0; k < count; k++) {
      const isUp = k % 3 !== 2; // 2/3 arus naik/masuk Puncak, 1/3 arus turun/keluar
      const laneSign = isUp ? 1 : -1;
      const laneTrack = k % 2; // 0 = lajur dalam cepat, 1 = lajur luar lambat
      const variant = variants[(k + corridorId) % variants.length];
      const u = Number((0.04 + ((k + 0.5) / count) * 0.90).toFixed(3));
      const useParking = k % 3 === 0;
      fleet.push({
        corridorId,
        variant,
        laneSign,
        laneTrack,
        u,
        goal: isUp ? goalUp : goalDown,
        zoneId: useParking ? (isUp ? zoneUp : zoneDown) : null,
      });
    }
  };

  // Total 84 Kendaraan tersebar merata dari awal agar lancar/padat/macet terlihat nyata!
  pushBatch(1, 34, ['mpv', 'sedan', 'angkot', 'bus', 'truck', 'patwal'], 'Wisata Puncak Pass', 'Turun arah Tol Jagorawi', 'gunungmas', 'cimory');
  pushBatch(2, 16, ['mpv', 'bus', 'sedan', 'truck', 'mpv'], 'Masuk Simpang Gadog', 'Tol Jagorawi Jakarta');
  pushBatch(3, 8, ['mpv', 'sedan', 'mpv', 'sedan'], 'Bypass Bukit Pelangi → Megamendung', 'Sentul Selatan');
  pushBatch(4, 6, ['angkot', 'mpv', 'sedan'], 'Arteri Tajur → Gadog', 'Kota Bogor / Tajur');
  pushBatch(5, 8, ['mpv', 'bus', 'sedan'], 'Taman Safari Indonesia', 'Keluar Pertigaan Safari', 'safari', 'heha');
  pushBatch(6, 7, ['mpv', 'sedan', 'angkot'], 'Bypass Cikopo → Grand Ussu', 'Cikopo Sel. → Gadog', 'kopidaong', null);
  pushBatch(7, 5, ['sedan', 'angkot', 'mpv'], 'Lingkar Cilember → Grand Ussu', 'Jl. Hankam Selatan');

  return fleet;
}

export function GlobalTrafficSimulation({
  snapshotsByCorridor,
  selectedVehicleId,
  onSelectVehicle,
  simStage = 'auto', // 'auto' | 'normal' | 'cause_jam' | 'solution'
  onTelemetryUpdate,
}) {
  const curvesById = useMemo(() => {
    const map = {};
    CORRIDORS.forEach((c) => {
      const curve = new THREE.CatmullRomCurve3(c.points.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5);
      map[c.id] = { curve, length: curve.getLength() };
    });
    return map;
  }, []);

  const parkingZonesRef = useRef(null);
  if (!parkingZonesRef.current) {
    parkingZonesRef.current = computeTourismParkingWorldZones();
  }

  const agentsRef = useRef(null);
  if (!agentsRef.current) {
    const blueprint = buildTrafficFleetBlueprint();

    agentsRef.current = blueprint.map((b, i) => {
      const rawLen = b.variant === 'bus' ? 0.86 : b.variant === 'truck' ? 0.72 : b.variant === 'mpv' ? 0.56 : 0.5;
      const halfWorldLen = (rawLen * 1.42) / 2;
      const cInfo = curvesById[b.corridorId];
      const laneW =
        b.corridorId === 1
          ? b.laneTrack === 0
            ? 0.76
            : 1.56
          : b.corridorId === 2
            ? b.laneTrack === 0
              ? 0.68
              : 1.50
            : 0.72;
      const initPos = new THREE.Vector3();
      const initAhead = new THREE.Vector3();
      const fwd = { x: 1, z: 0 };
      const yOff = b.corridorId === 2 ? 0.168 : b.corridorId === 1 ? 0.165 : 0.16;
      computeRoadPoseInto(cInfo.curve, b.u, b.laneSign * laneW, b.laneSign > 0 ? 1 : -1, initPos, initAhead, fwd, yOff);

      return {
        uid: `ai-${i + 1}`,
        label: `Kendaraan #${String(i + 1).padStart(2, '0')}`,
        corridorId: b.corridorId,
        variant: b.variant,
        variantLabel: VARIANT_LABELS[b.variant],
        color: CAR_PALETTE[(i * 3 + b.corridorId) % CAR_PALETTE.length],
        laneSign: b.laneSign,
        laneTrack: b.laneTrack,
        u: b.u,
        speedWorld: 1.8,
        halfWorldLen,
        goal: b.goal,
        goalZoneId: b.zoneId,
        state: 'cruising',
        parkProgress: 0,
        parkTimer: 0,
        ngetemTimer: 0,
        ngetemCooldown: 4 + (i % 7) * 2.5,
        cooldownAfterPark: (i % 4) * 3,
        slotIndex: -1,
        worldPos: initPos.clone(),
        aheadPos: initAhead.clone(),
        fwdX: fwd.x,
        fwdZ: fwd.z,
        startPos: new THREE.Vector3(),
        startAhead: new THREE.Vector3(),
        isBraking: false,
        safeGapM: 6.0,
        yieldReason: 'Melaju normal menjaga jarak aman',
      };
    });
  }

  const groupRefs = useRef([]);
  const brakeMatRefs = useRef([]);
  const telemetryTimerRef = useRef(0);
  const prevStageRef = useRef(simStage);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.045);
    const t = state.clock.getElapsedTime();
    const agents = agentsRef.current;
    const zones = parkingZonesRef.current;
    const cisaruaSnap = snapshotsByCorridor[1];
    const oneWayDir = cisaruaSnap.one_way_direction;

    if (prevStageRef.current !== simStage) {
      prevStageRef.current = simStage;
      if (simStage === 'solution') {
        agents.forEach((ag, idx) => {
          if (ag.corridorId === 2 && ag.laneSign > 0 && ag.u < 0.55 && ag.state === 'cruising') {
            ag.corridorId = idx % 2 === 0 ? 3 : 6;
            ag.u = 0.08 + (idx % 6) * 0.05;
            ag.goal = idx % 2 === 0 ? 'Bypass Utara Bukit Pelangi (Solusi)' : 'Bypass Selatan Cikopo (Solusi)';
          }
          if (ag.corridorId === 1 && ag.laneSign > 0 && ag.u > 0.3 && ag.u < 0.45 && idx % 2 === 0 && ag.state === 'cruising') {
            ag.corridorId = 7;
            ag.u = 0.08;
            ag.goal = 'Lingkar Cilember Utara (Solusi)';
          }
          if (ag.goalZoneId) ag.cooldownAfterPark = 0;
          if (ag.variant === 'angkot') ag.ngetemTimer = 0;
        });
      } else if (simStage === 'cause_jam') {
        agents.forEach((ag) => {
          if ((ag.corridorId === 3 || ag.corridorId === 6 || ag.corridorId === 7) && ag.goal.includes('(Solusi)')) {
            ag.corridorId = 2;
            ag.u = 0.32;
            ag.goal = 'Masuk Simpang Gadog';
          }
          if (ag.corridorId === 1 && ag.variant === 'angkot') ag.ngetemCooldown = 0;
        });
      }
    }

    const isCisaruaMacet =
      simStage === 'cause_jam'
        ? true
        : simStage === 'normal'
          ? false
          : cisaruaSnap.density_level === 'Macet';

    const getDir = (ag) => {
      if (ag.corridorId === 1) {
        if (oneWayDir === 'UP') return 1;
        if (oneWayDir === 'DOWN') return -1;
      }
      return ag.laneSign > 0 ? 1 : -1;
    };

    const getLaneOffset = (ag) => {
      if (ag.corridorId === 1) {
        return ag.laneSign * (ag.laneTrack === 0 ? 0.76 : 1.56);
      }
      if (ag.corridorId === 2) {
        return ag.laneSign * (ag.laneTrack === 0 ? 0.68 : 1.50);
      }
      return ag.laneSign * 0.72;
    };

    // Jumlah kendaraan aktif skala penuh (prioritas fungsi kompleks & realistis!)
    const activeLimit =
      simStage === 'cause_jam' || isCisaruaMacet
        ? agents.length // Seluruh 84 kendaraan memenuhi jalan saat Macet!
        : simStage === 'solution' || cisaruaSnap.density_level === 'Padat'
          ? 64
          : 44;

    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i];
      const ref = groupRefs.current[i];

      if (i >= activeLimit) {
        if (ref) ref.visible = false;
        continue;
      }

      if (ag.cooldownAfterPark > 0) ag.cooldownAfterPark = Math.max(0, ag.cooldownAfterPark - dt);
      if (ag.ngetemCooldown > 0) ag.ngetemCooldown = Math.max(0, ag.ngetemCooldown - dt);

      const snap = snapshotsByCorridor[ag.corridorId];
      const isMacet =
        simStage === 'cause_jam'
          ? ag.corridorId <= 2 || ag.corridorId === 4
          : simStage === 'normal'
            ? false
            : simStage === 'solution'
              ? false
              : snap.density_level === 'Macet';
      const isPadat =
        simStage === 'solution'
          ? ag.corridorId === 1
          : simStage === 'normal'
            ? false
            : snap.density_level === 'Padat';

      const baseSpeed = isMacet ? 1.05 : isPadat ? 2.15 : 3.2;
      const cInfo = curvesById[ag.corridorId];
      const dir = getDir(ag);
      const laneOffset = getLaneOffset(ag);
      const roadHeightOffset = ag.corridorId === 2 ? 0.168 : ag.corridorId === 1 ? 0.165 : 0.16;

      // A. Masuk Area Parkir
      if (ag.state === 'turning_in' && ag.goalZoneId) {
        const zone = zones[ag.goalZoneId];
        const slot = zone.slotList[ag.slotIndex];
        ag.parkProgress = Math.min(1, ag.parkProgress + dt * 0.75);
        if (ref && slot) {
          ref.visible = true;
          ag.worldPos.lerpVectors(ag.startPos, slot.slotPos, ag.parkProgress);
          ag.aheadPos.lerpVectors(ag.startAhead, slot.facePos, ag.parkProgress);
          ref.position.copy(ag.worldPos);
          ref.lookAt(ag.aheadPos);
        }
        ag.isBraking = true;
        ag.speedWorld = 0.5;
        ag.yieldReason = `Belok masuk parkiran ${zone.name}`;
        if (ag.parkProgress >= 1) {
          ag.state = 'parked';
          ag.parkTimer = isCisaruaMacet ? 9.0 : 5.5;
          ag.speedWorld = 0;
        }
        continue;
      }

      // B. Terparkir
      if (ag.state === 'parked' && ag.goalZoneId) {
        const zone = zones[ag.goalZoneId];
        const slot = zone.slotList[ag.slotIndex];
        if (ref && slot) {
          ref.visible = true;
          ag.worldPos.copy(slot.slotPos);
          ag.aheadPos.copy(slot.facePos);
          ref.position.copy(ag.worldPos);
          ref.lookAt(ag.aheadPos);
        }
        ag.isBraking = false;
        ag.speedWorld = 0;
        ag.yieldReason = `Parkir di ${zone.name} (mengurangi beban jalan)`;
        ag.parkTimer -= dt;
        if (ag.parkTimer <= 0) {
          ag.state = 'exiting';
          ag.parkProgress = 0;
        }
        continue;
      }

      // C. Keluar Parkir
      if (ag.state === 'exiting' && ag.goalZoneId) {
        const zone = zones[ag.goalZoneId];
        const slot = zone.slotList[ag.slotIndex];
        const exitU = Math.min(0.96, zone.entryU + 0.015);
        computeRoadPoseInto(cInfo.curve, exitU, laneOffset, dir, _exitPos, _exitAhead, _scratchFwd, roadHeightOffset);

        const blocked = agents.some((other, oi) => {
          if (oi >= activeLimit || oi === i || other.state === 'parked' || other.state === 'waiting_respawn') {
            return false;
          }
          return Math.hypot(other.worldPos.x - _exitPos.x, other.worldPos.z - _exitPos.z) < 2.2;
        });

        if (blocked && ag.parkProgress === 0) {
          ag.isBraking = true;
          ag.speedWorld = 0;
          ag.yieldReason = `Menunggu celah jalan keluar ${zone.name}`;
          if (ref && slot) {
            ref.visible = true;
            ref.position.copy(slot.slotPos);
            ref.lookAt(slot.facePos);
          }
        } else {
          ag.parkProgress = Math.min(1, ag.parkProgress + dt * 0.8);
          if (ref && slot) {
            ref.visible = true;
            ag.worldPos.lerpVectors(slot.slotPos, _exitPos, ag.parkProgress);
            ag.aheadPos.lerpVectors(slot.facePos, _exitAhead, ag.parkProgress);
            ref.position.copy(ag.worldPos);
            ref.lookAt(ag.aheadPos);
          }
          ag.isBraking = false;
          ag.speedWorld = 1.0;
          ag.yieldReason = `Keluar parkir ${zone.name}`;
          if (ag.parkProgress >= 1) {
            if (slot) slot.occupiedBy = null;
            ag.slotIndex = -1;
            ag.u = exitU;
            ag.state = 'cruising';
            ag.cooldownAfterPark = 14.0;
          }
        }
        continue;
      }

      // D. Menunggu Masuk Ulang
      if (ag.state === 'waiting_respawn') {
        if (ref) ref.visible = false;
        const spawnU = dir > 0 ? 0.02 : 0.98;
        computeRoadPoseInto(cInfo.curve, spawnU, laneOffset, dir, _spawnPos, _spawnAhead, _scratchFwd, roadHeightOffset);

        const entryClear = !agents.some((other, oi) => {
          if (oi >= activeLimit || oi === i || other.state === 'waiting_respawn' || other.state === 'parked') {
            return false;
          }
          return Math.hypot(other.worldPos.x - _spawnPos.x, other.worldPos.z - _spawnPos.z) < 2.3;
        });

        if (entryClear) {
          ag.u = spawnU;
          ag.worldPos.copy(_spawnPos);
          ag.aheadPos.copy(_spawnAhead);
          ag.fwdX = _scratchFwd.x;
          ag.fwdZ = _scratchFwd.z;
          ag.speedWorld = baseSpeed * 0.6;
          ag.state = 'cruising';
        }
        continue;
      }

      // E. Status 'cruising' — Otak AI + Lampu Merah APILL + Antrean Bumper-to-Bumper
      if (ref) ref.visible = true;

      let targetSpeed = baseSpeed;
      let reason = 'Melaju lancar sesuai rambu APILL';
      let forceBraking = false;

      // 1) Patuhi Lampu Merah / Kuning di 3 Simpang APILL
      const sigStop = checkVehicleTrafficSignal(ag, t, simStage, isCisaruaMacet);
      if (sigStop?.mustStop) {
        if (sigStop.dist < 4.9) {
          targetSpeed = 0;
          ag.speedWorld *= 0.45;
        } else {
          targetSpeed = Math.min(targetSpeed, ((sigStop.dist - 4.4) / 2.6) * baseSpeed * 0.5);
        }
        forceBraking = true;
        reason = `Berhenti Lampu ${sigStop.light === 'red' ? 'Merah' : 'Kuning'} (${sigStop.signalName} • ${sigStop.remaining}d)`;
      }

      // 2) Angkot ngetem di Pasar Cisarua
      if (
        simStage !== 'solution' &&
        simStage !== 'normal' &&
        ag.corridorId === 1 &&
        ag.variant === 'angkot' &&
        Math.abs(ag.u - 0.50) < 0.04 &&
        ag.ngetemTimer <= 0 &&
        ag.ngetemCooldown <= 0
      ) {
        ag.ngetemTimer = simStage === 'cause_jam' || isMacet ? 4.8 : 2.2;
        ag.ngetemCooldown = simStage === 'cause_jam' ? 11.0 : 19.0;
      }
      if (ag.ngetemTimer > 0) {
        ag.ngetemTimer -= dt;
        targetSpeed = 0;
        forceBraking = true;
        reason = 'Angkot ngetem menurunkan penumpang di Pasar Cisarua';
      }

      // 3) Penyempitan Simpang Gadog, GT Ciawi, & Pasar Cisarua saat jam macet
      if (ag.corridorId === 1 && (isMacet || isPadat)) {
        if (ag.u < 0.07) {
          targetSpeed = Math.min(targetSpeed, isMacet ? 0.35 : 1.15);
          if (!forceBraking) reason = 'Merayap di penyempitan Simpang Gadog';
        } else if (Math.abs(ag.u - 0.50) < 0.07) {
          targetSpeed = Math.min(targetSpeed, isMacet ? 0.32 : 1.1);
          if (!forceBraking) reason = 'Antrean kepadatan Pasar Cisarua';
        }
      }

      if ((ag.corridorId === 2 || ag.corridorId === 4) && dir > 0 && ag.u > 0.80) {
        if (isCisaruaMacet || oneWayDir === 'DOWN') {
          targetSpeed = Math.min(targetSpeed, 0.25);
          forceBraking = true;
          reason = oneWayDir === 'DOWN'
            ? 'Menahan arus: One-Way Turun di Simpang Gadog'
            : 'Antrean panjang mengular sebelum Simpang Gadog';
        }
      }

      // 4) Deteksi Kendaraan di Depan (Car-Following & Persimpangan) agar terbentuk antrean macet nyata!
      let minForwardDist = 99;
      let blockingCar = null;
      for (let j = 0; j < activeLimit; j++) {
        if (j === i) continue;
        const other = agents[j];
        if (other.state === 'parked' || other.state === 'waiting_respawn') continue;

        const dx = other.worldPos.x - ag.worldPos.x;
        const dz = other.worldPos.z - ag.worldPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 4.6) continue;

        const forwardProj = dx * ag.fwdX + dz * ag.fwdZ;
        const lateralDist = Math.abs(-ag.fwdZ * dx + ag.fwdX * dz);
        const minCenterDist = ag.halfWorldLen + other.halfWorldLen + 0.55;

        if (forwardProj > 0.05 && lateralDist < 0.68) {
          const bumperGap = dist - (ag.halfWorldLen + other.halfWorldLen);
          if (bumperGap < minForwardDist) {
            minForwardDist = bumperGap;
            blockingCar = other;
          }
          if (dist <= minCenterDist) {
            targetSpeed = 0;
            ag.speedWorld = 0;
            forceBraking = true;
            reason = `Terhenti di antrean di belakang ${other.variantLabel}`;
          }
        }
      }

      if (blockingCar && minForwardDist < 2.4 && targetSpeed > 0) {
        const factor = Math.max(0, (minForwardDist - 0.55) / 1.85);
        targetSpeed = Math.min(targetSpeed, blockingCar.speedWorld * 0.92 + baseSpeed * 0.16 * factor);
        if (minForwardDist < 1.6) {
          forceBraking = true;
          reason = `Antre rapat (${Math.max(0.4, minForwardDist * 3.0).toFixed(1)}m) di belakang ${blockingCar.variantLabel}`;
        }
      }

      ag.speedWorld += (targetSpeed - ag.speedWorld) * Math.min(1, dt * 5.2);
      if (ag.speedWorld < 0.03) ag.speedWorld = 0;

      ag.isBraking = forceBraking || ag.speedWorld < 0.22;
      if (brakeMatRefs.current[i]) {
        brakeMatRefs.current[i].emissiveIntensity = ag.isBraking ? 2.6 : 0.25;
      }
      ag.safeGapM = Math.max(1.0, Number((Math.min(minForwardDist, 8) * 3.0).toFixed(1)));
      ag.yieldReason = reason;

      ag.u += (dir * ag.speedWorld * dt) / cInfo.length;

      if (ag.u >= 0.99 || ag.u <= 0.01) {
        ag.state = 'waiting_respawn';
        ag.speedWorld = 0;
        if (ref) ref.visible = false;
        continue;
      }

      // Berbelok ke parkir wisata
      const allowParkingEntry = simStage !== 'cause_jam';
      if (
        allowParkingEntry &&
        ag.goalZoneId &&
        zones[ag.goalZoneId] &&
        zones[ag.goalZoneId].corridorIdx + 1 === ag.corridorId &&
        ag.cooldownAfterPark <= 0 &&
        Math.abs(ag.u - zones[ag.goalZoneId].entryU) < (simStage === 'solution' ? 0.032 : 0.018)
      ) {
        const zone = zones[ag.goalZoneId];
        const freeIdx = zone.slotList.findIndex((s) => s.occupiedBy === null);
        if (freeIdx !== -1) {
          zone.slotList[freeIdx].occupiedBy = ag.uid;
          ag.slotIndex = freeIdx;
          ag.state = 'turning_in';
          ag.parkProgress = 0;
          ag.startPos.copy(ag.worldPos);
          ag.startAhead.copy(ag.aheadPos);
          continue;
        }
      }

      const fwd = { x: ag.fwdX, z: ag.fwdZ };
      computeRoadPoseInto(cInfo.curve, ag.u, laneOffset, dir, ag.worldPos, ag.aheadPos, fwd, roadHeightOffset);
      ag.fwdX = fwd.x;
      ag.fwdZ = fwd.z;

      if (ref) {
        ref.position.copy(ag.worldPos);
        if (ag.speedWorld > 0.15) {
          ref.position.y += Math.abs(Math.sin(t * 7 + i)) * 0.004;
        }
        ref.lookAt(ag.aheadPos);
      }
    }

    // Kirim telemetri real-time 84 kendaraan ke UI
    if (onTelemetryUpdate) {
      telemetryTimerRef.current += dt;
      if (telemetryTimerRef.current >= 0.45) {
        telemetryTimerRef.current = 0;
        let cruising = 0;
        let queuing = 0;
        let parked = 0;
        let bypassing = 0;
        for (let i = 0; i < activeLimit; i++) {
          const ag = agents[i];
          if (ag.state === 'parked' || ag.state === 'turning_in') {
            parked++;
          } else if (ag.state === 'cruising') {
            if (ag.corridorId === 3 || ag.corridorId === 6 || ag.corridorId === 7) bypassing++;
            if (ag.isBraking || ag.speedWorld < 0.45) queuing++;
            else cruising++;
          }
        }
        onTelemetryUpdate({ cruising, queuing, parked, bypassing });
      }
    }
  });

  const agents = agentsRef.current;

  return (
    <group>
      {agents.map((ag, i) => (
        <group
          key={ag.uid}
          ref={(el) => {
            groupRefs.current[i] = el;
          }}
        >
          <CharacterCar3D
            variant={ag.variant}
            bodyColor={ag.color}
            isBraking={ag.isBraking}
            isSelected={selectedVehicleId === ag.uid}
            brakeMatRef={(el) => {
              brakeMatRefs.current[i] = el;
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (onSelectVehicle) {
                onSelectVehicle({
                  uid: ag.uid,
                  label: ag.label,
                  variantLabel: ag.variantLabel,
                  goal: ag.goal,
                  stateLabel: ag.yieldReason,
                  speedKmh: Math.round(ag.speedWorld * 24),
                  safeGapM: ag.safeGapM,
                });
              }
            }}
          />
        </group>
      ))}
    </group>
  );
}

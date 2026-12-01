import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CORRIDORS, getTerrainHeight } from '../data/puncakData';
import { computeTourismParkingWorldZones } from './CisaruaLandmarks3D';

const CAR_PALETTE = [
  '#f8fafc', // Pearl White
  '#ea580c', // Terracotta
  '#0ea5e9', // Sky Blue
  '#14b8a6', // Teal
  '#f59e0b', // Amber
  '#cbd5e1', // Silver
];

const VARIANT_LABELS = {
  mpv: 'MPV Keluarga',
  sedan: 'Sedan Kompak',
  angkot: 'Angkot Bogor',
  bus: 'Bus Wisata Puncak',
  truck: 'Truk Logistik',
  patwal: 'Patwal Polres Bogor',
};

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
  const wheelZ = length * 0.32;
  const wheelX = width * 0.52;

  const actualBodyColor = isPatwal
    ? '#ffffff'
    : isAngkot
      ? '#06b6d4'
      : isTruck
        ? '#f59e0b'
        : bodyColor;

  return (
    <group
      scale={1.36}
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
          <ringGeometry args={[length * 0.65, length * 0.78, 24]} />
          <meshBasicMaterial color="#0ea5e9" side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Bayangan kontak halus */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <planeGeometry args={[width * 1.25, length * 1.12]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.22} />
      </mesh>

      {/* Bodi Bawah */}
      <mesh position={[0, 0.065 + bodyH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, bodyH, length]} />
        <meshStandardMaterial color={actualBodyColor} roughness={0.35} metalness={0.08} />
      </mesh>

      {(isBus || isPatwal || isAngkot) && (
        <mesh position={[0, 0.09, 0]} castShadow>
          <boxGeometry args={[width + 0.008, 0.036, length * 0.96]} />
          <meshStandardMaterial
            color={isPatwal ? '#1d4ed8' : isAngkot ? '#16a34a' : '#0f766e'}
            roughness={0.4}
          />
        </mesh>
      )}

      {isTruck ? (
        <group>
          <mesh position={[0, 0.065 + bodyH + 0.12, -length * 0.16]} castShadow receiveShadow>
            <boxGeometry args={[width * 0.96, 0.24, length * 0.62]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.065 + bodyH + 0.08, length * 0.26]} castShadow receiveShadow>
            <boxGeometry args={[width * 0.9, 0.16, length * 0.32]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.065 + bodyH + 0.09, length * 0.28]}>
            <boxGeometry args={[width * 0.92, 0.1, length * 0.26]} />
            <meshStandardMaterial color="#1e293b" roughness={0.15} metalness={0.35} />
          </mesh>
        </group>
      ) : (
        <>
          <mesh
            position={[0, 0.065 + bodyH + cabinH / 2 - 0.01, isBus || isAngkot ? 0 : -0.02]}
            castShadow
            receiveShadow
          >
            <boxGeometry
              args={[
                width * 0.88,
                cabinH,
                isBus ? length * 0.92 : isAngkot ? length * 0.85 : isMpv ? length * 0.66 : length * 0.55,
              ]}
            />
            <meshStandardMaterial color={actualBodyColor} roughness={0.35} metalness={0.05} />
          </mesh>

          <mesh position={[0, 0.065 + bodyH + cabinH / 2 - 0.01, isBus || isAngkot ? 0 : -0.02]}>
            <boxGeometry
              args={[
                width * 0.91,
                cabinH * 0.68,
                (isBus ? length * 0.92 : isAngkot ? length * 0.85 : isMpv ? length * 0.66 : length * 0.55) * 0.84,
              ]}
            />
            <meshStandardMaterial color="#1e293b" roughness={0.15} metalness={0.4} />
          </mesh>
        </>
      )}

      {isMpv && (
        <mesh position={[0, 0.065 + bodyH + cabinH + 0.014, -0.04]} castShadow>
          <boxGeometry args={[width * 0.58, 0.032, length * 0.34]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
      )}
      {isAngkot && (
        <mesh position={[0, 0.065 + bodyH + cabinH + 0.016, length * 0.24]} castShadow>
          <boxGeometry args={[width * 0.42, 0.03, 0.06]} />
          <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={0.8} />
        </mesh>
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
      <mesh position={[-width * 0.32, 0.1, length / 2 + 0.005]}>
        <boxGeometry args={[0.052, 0.03, 0.012]} />
        <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={1.1} />
      </mesh>
      <mesh position={[width * 0.32, 0.1, length / 2 + 0.005]}>
        <boxGeometry args={[0.052, 0.03, 0.012]} />
        <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={1.1} />
      </mesh>

      {/* Lampu Rem Belakang (-Z) */}
      <mesh position={[-width * 0.32, 0.1, -length / 2 - 0.005]}>
        <boxGeometry args={[0.055, 0.03, 0.012]} />
        <meshStandardMaterial
          ref={brakeMatRef}
          color="#ef4444"
          emissive="#ef4444"
          emissiveIntensity={isBraking ? 2.2 : 0.4}
        />
      </mesh>
      <mesh position={[width * 0.32, 0.1, -length / 2 - 0.005]}>
        <boxGeometry args={[0.055, 0.03, 0.012]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#ef4444"
          emissiveIntensity={isBraking ? 2.2 : 0.4}
        />
      </mesh>

      {/* 4 Roda + Velg (Shared Geometry & Material) */}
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

// Shared wheel geometries/materials untuk optimasi render mobil 3D
const WHEEL_TIRE_GEO = new THREE.CylinderGeometry(0.052, 0.052, 0.038, 10);
const WHEEL_RIM_GEO = new THREE.CylinderGeometry(0.028, 0.028, 0.042, 8);
const WHEEL_TIRE_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
const WHEEL_RIM_MAT = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.35, metalness: 0.45 });
const GLASS_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.15, metalness: 0.4 });
const HEADLIGHT_MAT = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 1.0 });

function computeRoadPoseInto(curve, u, laneOffset, dir, outPos, outAhead, outForwardXZ, yOffset = 0.16) {
  const clampedU = Math.max(0.001, Math.min(0.999, u));
  curve.getPointAt(clampedU, _pos);
  curve.getTangentAt(clampedU, _baseTan).normalize();
  _tan.copy(_baseTan);
  if (dir < 0) _tan.negate();

  _baseSide.crossVectors(_baseTan, _up).normalize();
  outPos.copy(_pos).addScaledVector(_baseSide, laneOffset);
  const roadBaseY = Math.max(getTerrainHeight(_pos.x, _pos.z), getTerrainHeight(outPos.x, outPos.z));
  outPos.y = roadBaseY + yOffset;

  outAhead.copy(outPos).addScaledVector(_tan, 0.5);
  outAhead.y = Math.max(roadBaseY, getTerrainHeight(outAhead.x, outAhead.z)) + yOffset;

  const flen = Math.hypot(_tan.x, _tan.z) || 1;
  outForwardXZ.x = _tan.x / flen;
  outForwardXZ.z = _tan.z / flen;
}

// Simulasi Lalu Lintas AI Global (Ringan: maks 22 mobil total agar mulus di laptop & HP,
// dengan deteksi tabrakan lintas koridor & antrean alami tanpa menumpuk/tembus)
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

  // Batas normal kendaraan: 11 di Cisarua, 5 di Tol Jagorawi, 3 di Sentul, 3 di Ciawi (Total 22 mobil)
  const agentsRef = useRef(null);
  if (!agentsRef.current) {
    const blueprint = [
      // 9 Kendaraan di Jalur Utama Cisarua (COR-CISARUA, id=1)
      { corridorId: 1, variant: 'patwal', laneSign: 1, u: 0.06, goal: 'Pengawalan Simpang Gadog', zoneId: null },
      { corridorId: 1, variant: 'mpv', laneSign: 1, u: 0.18, goal: 'Pasir Angin / Megamendung', zoneId: null },
      { corridorId: 1, variant: 'angkot', laneSign: 1, u: 0.36, goal: 'Simpang Grand Ussu – Pasar Cisarua', zoneId: null },
      { corridorId: 1, variant: 'bus', laneSign: 1, u: 0.50, goal: 'Puncak Pass', zoneId: null },
      { corridorId: 1, variant: 'mpv', laneSign: 1, u: 0.72, goal: 'Gunung Mas Tea Park', zoneId: 'gunungmas' },
      { corridorId: 1, variant: 'sedan', laneSign: -1, u: 0.84, goal: 'Arah Tol Jagorawi', zoneId: null },
      { corridorId: 1, variant: 'angkot', laneSign: -1, u: 0.52, goal: 'Pasar Cisarua / Ciawi', zoneId: null },
      { corridorId: 1, variant: 'mpv', laneSign: -1, u: 0.34, goal: 'Cimory Dairyland', zoneId: 'cimory' },
      { corridorId: 1, variant: 'truck', laneSign: -1, u: 0.18, goal: 'Distribusi Bogor', zoneId: null },

      // 4 Kendaraan di Tol Jagorawi / Bocimi (COR-JAGORAWI, id=2)
      { corridorId: 2, variant: 'mpv', laneSign: 1, u: 0.16, goal: 'Puncak via GT Ciawi', zoneId: null },
      { corridorId: 2, variant: 'bus', laneSign: 1, u: 0.42, goal: 'Cisarua via GT Ciawi', zoneId: null },
      { corridorId: 2, variant: 'sedan', laneSign: 1, u: 0.68, goal: 'Tol Bocimi (Exit 48 Ciawi)', zoneId: null },
      { corridorId: 2, variant: 'truck', laneSign: -1, u: 0.48, goal: 'Jakarta via Jagorawi', zoneId: null },

      // 3 Kendaraan di Bypass Utara Bukit Pelangi (COR-SENTUL, id=3)
      { corridorId: 3, variant: 'mpv', laneSign: 1, u: 0.20, goal: 'Bypass Utara Megamendung', zoneId: null },
      { corridorId: 3, variant: 'sedan', laneSign: 1, u: 0.58, goal: 'Bukit Pelangi', zoneId: null },
      { corridorId: 3, variant: 'mpv', laneSign: -1, u: 0.44, goal: 'Exit Sentul / Katulampa', zoneId: null },

      // 2 Kendaraan di Arteri Tajur / Ciawi (COR-CIAWI, id=4)
      { corridorId: 4, variant: 'angkot', laneSign: 1, u: 0.28, goal: 'Simpang Gadog', zoneId: null },
      { corridorId: 4, variant: 'mpv', laneSign: -1, u: 0.52, goal: 'Tajur / Kota Bogor', zoneId: null },

      // 3 Kendaraan di Jl. Taman Safari (COR-SAFARI, id=5)
      { corridorId: 5, variant: 'mpv', laneSign: 1, u: 0.16, goal: 'Taman Safari Indonesia', zoneId: 'safari' },
      { corridorId: 5, variant: 'bus', laneSign: 1, u: 0.48, goal: 'Gerbang Taman Safari', zoneId: 'safari' },
      { corridorId: 5, variant: 'sedan', laneSign: -1, u: 0.65, goal: 'Keluar HeHa / Safari', zoneId: 'heha' },

      // 3 Kendaraan di Bypass Selatan Cikopo – Alt Cisarua (COR-CIKOPO, id=6)
      { corridorId: 6, variant: 'mpv', laneSign: 1, u: 0.20, goal: 'Kopi Daong / Vimala', zoneId: 'kopidaong' },
      { corridorId: 6, variant: 'sedan', laneSign: 1, u: 0.62, goal: 'Bypass Alt Cisarua → Grand Ussu', zoneId: null },
      { corridorId: 6, variant: 'mpv', laneSign: -1, u: 0.48, goal: 'Jl. Cikopo Sel. → Gadog', zoneId: null },

      // 2 Kendaraan di Lingkar Utara Hankam – Cilember (COR-HANKAM, id=7)
      { corridorId: 7, variant: 'sedan', laneSign: 1, u: 0.28, goal: 'Lingkar Curug Cilember', zoneId: null },
      { corridorId: 7, variant: 'angkot', laneSign: -1, u: 0.60, goal: 'Jl. Hankam → Grand Ussu', zoneId: null },
    ];

    agentsRef.current = blueprint.map((b, i) => {
      const rawLen = b.variant === 'bus' ? 0.86 : b.variant === 'truck' ? 0.72 : b.variant === 'mpv' ? 0.56 : 0.5;
      const halfWorldLen = (rawLen * 1.36) / 2;
      const cInfo = curvesById[b.corridorId];
      const laneW = b.corridorId <= 2 ? 0.72 : 0.46;
      const initPos = new THREE.Vector3();
      const initAhead = new THREE.Vector3();
      const fwd = { x: 1, z: 0 };
      computeRoadPoseInto(cInfo.curve, b.u, b.laneSign * laneW, b.laneSign > 0 ? 1 : -1, initPos, initAhead, fwd);

      return {
        uid: `ai-${i + 1}`,
        label: `Mobil AI #${String(i + 1).padStart(2, '0')}`,
        corridorId: b.corridorId,
        variant: b.variant,
        variantLabel: VARIANT_LABELS[b.variant],
        color: CAR_PALETTE[(i * 3 + b.corridorId) % CAR_PALETTE.length],
        laneSign: b.laneSign,
        u: b.u,
        speedWorld: 1.4,
        halfWorldLen,
        goal: b.goal,
        goalZoneId: b.zoneId,
        state: 'cruising', // 'cruising' | 'turning_in' | 'parked' | 'exiting' | 'waiting_respawn'
        parkProgress: 0,
        parkTimer: 0,
        ngetemTimer: 0,
        ngetemCooldown: 5 + i * 2,
        cooldownAfterPark: 0,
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

    // Saat user menekan tombol "3. Solusi PuncakPintar", alihkan beberapa mobil Jagorawi ke Bukit Pelangi
    // dan dorong mobil wisata masuk ke parkiran / Tempat Singgah Cerdas agar jalan Cisarua cepat terurai
    if (prevStageRef.current !== simStage) {
      prevStageRef.current = simStage;
      if (simStage === 'solution') {
        agents.forEach((ag, idx) => {
          if (ag.corridorId === 2 && ag.laneSign > 0 && ag.u < 0.45 && ag.state === 'cruising') {
            // Alihkan dari Tol Jagorawi ke Bypass Utara (Sentul–Bukit Pelangi) atau Bypass Selatan (Cikopo–Alt Cisarua)
            ag.corridorId = idx % 2 === 0 ? 3 : 6;
            ag.u = 0.08;
            ag.goal = idx % 2 === 0 ? 'Bypass Utara Bukit Pelangi (Solusi AI)' : 'Bypass Selatan Cikopo (Solusi AI)';
          }
          if (ag.corridorId === 1 && ag.laneSign > 0 && Math.abs(ag.u - 0.38) < 0.1 && ag.state === 'cruising') {
            ag.corridorId = 7; // Arahkan sebagian ke Lingkar Cilember Utara
            ag.u = 0.06;
            ag.goal = 'Bypass Lingkar Cilember (Solusi AI)';
          }
          if (ag.goalZoneId) {
            ag.cooldownAfterPark = 0; // Siap masuk parkir wisata segera
          }
          if (ag.variant === 'angkot') {
            ag.ngetemTimer = 0; // Angkot langsung jalan agar Pasar Cisarua terurai
          }
        });
      } else if (simStage === 'cause_jam') {
        agents.forEach((ag) => {
          if ((ag.corridorId === 3 || ag.corridorId === 6 || ag.corridorId === 7) && ag.goal.includes('Solusi AI')) {
            ag.corridorId = 2;
            ag.u = 0.35;
            ag.goal = 'Cisarua via GT Ciawi';
          }
          if (ag.corridorId === 1 && ag.variant === 'angkot') {
            ag.ngetemCooldown = 0;
          }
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
      const w = ag.corridorId <= 2 ? 0.72 : 0.46;
      return ag.laneSign * w;
    };

    // Hitung batas aktif sesuai mode simulasi / kepadatan agar laptop & HP tetap ringan
    const activeLimit =
      simStage === 'cause_jam' || isCisaruaMacet
        ? agents.length
        : simStage === 'solution' || cisaruaSnap.density_level === 'Padat'
          ? 22
          : 18;

    // Step 1: Update posisi & AI state tiap kendaraan (dengan sensor jarak global lintas koridor)
    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i];
      const ref = groupRefs.current[i];

      // Sembunyikan mobil di atas batas spek saat kondisi Lancar/Padat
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
      const desiredSpeed = isMacet ? 0.68 : isPadat ? 1.55 : 2.4;
      const cInfo = curvesById[ag.corridorId];
      const dir = getDir(ag);
      const laneOffset = getLaneOffset(ag);

      // A. Masuk Area Parkir Tempat Wisata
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
        ag.yieldReason = `Berbelok masuk parkiran ${zone.name}`;
        if (ag.parkProgress >= 1) {
          ag.state = 'parked';
          ag.parkTimer = isCisaruaMacet ? 9.0 : 5.5;
          ag.speedWorld = 0;
        }
        continue;
      }

      // B. Sedang Terparkir Rapi di Petak Wisata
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
        ag.yieldReason = `Terparkir di ${zone.name} (mengurangi beban jalan)`;
        ag.parkTimer -= dt;
        if (ag.parkTimer <= 0) {
          ag.state = 'exiting';
          ag.parkProgress = 0;
        }
        continue;
      }

      // C. Keluar Parkir Wisata (Cek seluruh mobil di dunia agar tidak menabrak saat keluar)
      if (ag.state === 'exiting' && ag.goalZoneId) {
        const zone = zones[ag.goalZoneId];
        const slot = zone.slotList[ag.slotIndex];
        const exitU = Math.min(0.96, zone.entryU + 0.015);
        const roadHeightOffset = ag.corridorId <= 2 ? 0.172 : 0.15;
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
          ag.yieldReason = `Menunggu jalan kosong sebelum keluar ${zone.name}`;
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
          ag.speedWorld = 0.8;
          ag.yieldReason = `Keluar parkir ${zone.name} bergabung ke jalur`;
          if (ag.parkProgress >= 1) {
            if (slot) slot.occupiedBy = null;
            ag.slotIndex = -1;
            ag.u = exitU;
            ag.state = 'cruising';
            ag.cooldownAfterPark = 16.0;
          }
        }
        continue;
      }

      // D. Menunggu Masuk Ulang (hanya spawn jika ujung jalan benar-benar kosong!)
      if (ag.state === 'waiting_respawn') {
        if (ref) ref.visible = false;
        const spawnU = dir > 0 ? 0.02 : 0.98;
        computeRoadPoseInto(cInfo.curve, spawnU, laneOffset, dir, _spawnPos, _spawnAhead, _scratchFwd);

        const entryClear = !agents.some((other, oi) => {
          if (oi >= activeLimit || oi === i || other.state === 'waiting_respawn' || other.state === 'parked') {
            return false;
          }
          return Math.hypot(other.worldPos.x - _spawnPos.x, other.worldPos.z - _spawnPos.z) < 2.4;
        });

        if (entryClear) {
          ag.u = spawnU;
          ag.worldPos.copy(_spawnPos);
          ag.aheadPos.copy(_spawnAhead);
          ag.fwdX = _scratchFwd.x;
          ag.fwdZ = _scratchFwd.z;
          ag.speedWorld = desiredSpeed * 0.6;
          ag.state = 'cruising';
        }
        continue;
      }

      // E. Status 'cruising' — Otak AI Pengendara + Global Collision Avoidance
      if (ref) ref.visible = true;

      let targetSpeed = desiredSpeed;
      let reason = 'Melaju normal menjaga jarak aman';
      let forceBraking = false;

      // 1) Angkot ngetem alami di Pasar Cisarua (lebih sering saat simStage === 'cause_jam')
      if (
        simStage !== 'solution' &&
        simStage !== 'normal' &&
        ag.corridorId === 1 &&
        ag.variant === 'angkot' &&
        Math.abs(ag.u - 0.54) < 0.04 &&
        ag.ngetemTimer <= 0 &&
        ag.ngetemCooldown <= 0
      ) {
        ag.ngetemTimer = simStage === 'cause_jam' || isMacet ? 4.5 : 2.2;
        ag.ngetemCooldown = simStage === 'cause_jam' ? 12.0 : 20.0;
      }
      if (ag.ngetemTimer > 0) {
        ag.ngetemTimer -= dt;
        targetSpeed = 0;
        forceBraking = true;
        reason = 'Angkot berhenti menaik-turunkan penumpang di Pasar Cisarua';
      }

      // 2) Perlambatan alami di Bottleneck Simpang Gadog & Pasar Cisarua
      if (ag.corridorId === 1 && (isMacet || isPadat)) {
        if (ag.u < 0.09) {
          targetSpeed = Math.min(targetSpeed, isMacet ? 0.3 : 1.05);
          reason = 'Merayap di penyempitan Simpang Gadog';
        } else if (Math.abs(ag.u - 0.54) < 0.09) {
          targetSpeed = Math.min(targetSpeed, isMacet ? 0.28 : 1.0);
          reason = 'Antrean kepadatan Pasar Cisarua';
        }
      }

      // 3) Mobil dari Tol Jagorawi & Jl. Ciawi mengantre sebelum masuk Simpang Gadog
      if ((ag.corridorId === 2 || ag.corridorId === 4) && dir > 0 && ag.u > 0.84) {
        if (isCisaruaMacet || oneWayDir === 'DOWN') {
          targetSpeed = Math.min(targetSpeed, 0.22);
          forceBraking = true;
          reason = oneWayDir === 'DOWN'
            ? 'Menunggu Gate One-Way Turun di Simpang Gadog'
            : 'Mengantre masuk Simpang Gadog menuju Cisarua';
        }
      }

      // 4) SENSOR TABRAKAN GLOBAL LINTAS KORIDOR (Tidak bisa menabrak/tembus mobil lain!)
      let minForwardDist = 99;
      let blockingCar = null;
      for (let j = 0; j < activeLimit; j++) {
        if (j === i) continue;
        const other = agents[j];
        if (other.state === 'parked' || other.state === 'waiting_respawn') continue;

        const dx = other.worldPos.x - ag.worldPos.x;
        const dz = other.worldPos.z - ag.worldPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 4.2) continue;

        const forwardProj = dx * ag.fwdX + dz * ag.fwdZ;
        const lateralDist = Math.abs(-ag.fwdZ * dx + ag.fwdX * dz);
        const minCenterDist = ag.halfWorldLen + other.halfWorldLen + 0.55;

        // Deteksi mobil di depan dalam koridor/persimpangan yang sama
        if (forwardProj > -0.1 && lateralDist < 0.62) {
          const bumperGap = dist - (ag.halfWorldLen + other.halfWorldLen);
          if (bumperGap < minForwardDist) {
            minForwardDist = bumperGap;
            blockingCar = other;
          }
          if (dist <= minCenterDist) {
            targetSpeed = 0;
            ag.speedWorld = 0;
            forceBraking = true;
            reason = `Berhenti menjaga jarak aman di belakang ${other.variantLabel}`;
          }
        }
      }

      if (blockingCar && minForwardDist < 2.2 && targetSpeed > 0) {
        const factor = Math.max(0, (minForwardDist - 0.55) / 1.65);
        targetSpeed = Math.min(targetSpeed, blockingCar.speedWorld * 0.9 + desiredSpeed * 0.2 * factor);
        if (minForwardDist < 1.55) {
          forceBraking = true;
          reason = `Menjaga jarak aman (${Math.max(0.5, minForwardDist * 3.2).toFixed(1)}m) di belakang ${blockingCar.variantLabel}`;
        }
      }

      ag.speedWorld += (targetSpeed - ag.speedWorld) * Math.min(1, dt * 4.5);
      if (ag.speedWorld < 0.02) ag.speedWorld = 0;

      ag.isBraking = forceBraking || ag.speedWorld < 0.2;
      if (brakeMatRefs.current[i]) {
        brakeMatRefs.current[i].emissiveIntensity = ag.isBraking ? 2.4 : 0.35;
      }
      ag.safeGapM = Math.max(1.2, Number((Math.min(minForwardDist, 8) * 3.2).toFixed(1)));
      ag.yieldReason = reason;

      // Gerakkan posisi sepanjang kurva
      ag.u += (dir * ag.speedWorld * dt) / cInfo.length;

      // Jika sampai ujung jalan, tunggu respawn di area yang bersih
      if (ag.u >= 0.99 || ag.u <= 0.01) {
        ag.state = 'waiting_respawn';
        ag.speedWorld = 0;
        if (ref) ref.visible = false;
        continue;
      }

      // Cek apakah waktunya berbelok ke area parkir tempat wisata tujuan
      // Saat 'cause_jam', tahan sementara agar antrean di jalan utama terlihat; saat 'solution', parkir sangat aktif!
      const allowParkingEntry = simStage !== 'cause_jam';
      if (
        allowParkingEntry &&
        ag.goalZoneId &&
        zones[ag.goalZoneId] &&
        zones[ag.goalZoneId].corridorIdx + 1 === ag.corridorId &&
        ag.cooldownAfterPark <= 0 &&
        Math.abs(ag.u - zones[ag.goalZoneId].entryU) < (simStage === 'solution' ? 0.03 : 0.018)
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
      const roadHeightOffset = ag.corridorId <= 2 ? 0.172 : 0.15;
      computeRoadPoseInto(cInfo.curve, ag.u, laneOffset, dir, ag.worldPos, ag.aheadPos, fwd, roadHeightOffset);
      ag.fwdX = fwd.x;
      ag.fwdZ = fwd.z;

      if (ref) {
        ref.position.copy(ag.worldPos);
        if (ag.speedWorld > 0.1) {
          ref.position.y += Math.abs(Math.sin(t * 7 + i)) * 0.004;
        }
        ref.lookAt(ag.aheadPos);
      }
    }

    // Step 2: Kirim telemetri AI real-time ke UI tiap ~450ms (ringan, tidak membebani render)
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
            if (ag.isBraking || ag.speedWorld < 0.4) queuing++;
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

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CORRIDORS, DESTINATIONS, getTerrainHeight } from '../data/puncakData';

export const TOURISM_PARKING_ZONES = [
  { id: 'kopidaong', corridorIdx: 5, destId: 3, name: 'Kopi Daong / Vimala', entryU: 0.25, sideSign: 1, dist: 3.45, slots: 4 },
  { id: 'cimory', corridorIdx: 0, destId: 2, name: 'Cimory Dairyland', entryU: 0.30, sideSign: -1, dist: 3.85, slots: 5 },
  { id: 'heha', corridorIdx: 4, destId: 11, name: 'HeHa Waterfall', entryU: 0.62, sideSign: 1, dist: 3.45, slots: 4 },
  { id: 'safari', corridorIdx: 4, destId: 1, name: 'Taman Safari', entryU: 0.94, sideSign: 0, dist: 2.85, slots: 6, isEndTerminal: true },
  { id: 'gunungmas', corridorIdx: 0, destId: 4, name: 'Gunung Mas', entryU: 0.78, sideSign: 1, dist: 3.85, slots: 5 },
];

// Menghitung posisi dunia 3D tepat di samping jalan Cisarua & Jl. Taman Safari untuk tiap area parkir wisata
export function computeTourismParkingWorldZones() {
  const curves = CORRIDORS.map((c) => new THREE.CatmullRomCurve3(c.points.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5));
  const up = new THREE.Vector3(0, 1, 0);
  const zones = {};

  TOURISM_PARKING_ZONES.forEach((zone) => {
    const curve = curves[zone.corridorIdx] || curves[0];
    const pt = curve.getPointAt(zone.entryU);
    const tan = curve.getTangentAt(zone.entryU).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const center = zone.isEndTerminal
      ? pt.clone().addScaledVector(tan, zone.dist)
      : pt.clone().addScaledVector(side, zone.sideSign * zone.dist);
    const ptY = getTerrainHeight(pt.x, pt.z);
    const roadY = ptY;
    const roadAngle = Math.atan2(tan.x, tan.z);

    // Driveway penghubung dari tepi jalan raya lebar ke tengah parkiran wisata
    const roadEdge = zone.corridorIdx === 0 ? 2.35 : 1.55;
    const driveMid = zone.isEndTerminal
      ? pt.clone().addScaledVector(tan, zone.dist * 0.5)
      : pt.clone().addScaledVector(side, zone.sideSign * ((roadEdge + zone.dist) / 2));
    driveMid.y = ptY;

    const slots = [];
    const slotSpacing = 0.56;
    for (let s = 0; s < zone.slots; s++) {
      const alongOffset = (s - (zone.slots - 1) / 2) * slotSpacing;
      const slotPos = zone.isEndTerminal
        ? center.clone().addScaledVector(side, alongOffset)
        : center.clone().addScaledVector(tan, alongOffset);
      slotPos.y = ptY + 0.145;
      const facePos = zone.isEndTerminal
        ? slotPos.clone().addScaledVector(tan, 0.6)
        : slotPos.clone().addScaledVector(side, zone.sideSign * 0.6);
      facePos.y = slotPos.y;
      slots.push({ slotPos, facePos, occupiedBy: null });
    }

    zones[zone.id] = {
      ...zone,
      center: [center.x, roadY, center.z],
      driveMid: [driveMid.x, driveMid.y, driveMid.z],
      driveLen: zone.isEndTerminal ? 2.0 : zone.dist - roadEdge + 0.15,
      roadAngle,
      width: zone.slots * slotSpacing + 0.45,
      slotList: slots,
    };
  });

  return zones;
}

// Pelataran Parkir 3D Sejajar Jalan + Driveway Masuk/Keluar + Garis Petak Putih
function ConnectedParkingLot3D({ zone }) {
  const depth = 1.25;
  const baySpacing = (zone.width - 0.35) / zone.slots;
  const rotY = zone.isEndTerminal ? zone.roadAngle + Math.PI / 2 : zone.roadAngle;
  const gateLocalX = zone.isEndTerminal ? -depth / 2 - 0.05 : zone.sideSign > 0 ? -depth / 2 - 0.05 : depth / 2 + 0.05;

  return (
    <group>
      {/* Jalan Akses Masuk-Keluar menghubungkan Jalan Raya ke Parkiran Wisata */}
      <group position={zone.driveMid} rotation={[0, rotY, 0]}>
        <mesh position={[0, 0.075, 0]} receiveShadow>
          <boxGeometry args={[zone.driveLen, 0.09, zone.isEndTerminal ? 2.55 : 0.72]} />
          <meshStandardMaterial color="#3b475a" roughness={0.85} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
        </mesh>
      </group>

      {/* Pelataran Parkir Utama */}
      <group position={zone.center} rotation={[0, rotY, 0]}>
        <mesh position={[0, -0.02, 0]} receiveShadow>
          <boxGeometry args={[depth + 0.25, 0.24, zone.width + 0.25]} />
          <meshStandardMaterial color="#d2c8b6" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.11, 0]} receiveShadow>
          <boxGeometry args={[depth, 0.05, zone.width]} />
          <meshStandardMaterial color="#334155" roughness={0.85} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
        </mesh>

        {/* Garis petak parkir putih */}
        {Array.from({ length: zone.slots + 1 }, (_, i) => {
          const lz = -zone.width / 2 + 0.175 + i * baySpacing;
          return (
            <mesh key={i} position={[0, 0.14, lz]}>
              <boxGeometry args={[depth * 0.72, 0.012, 0.04]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
          );
        })}

        {/* Palang Pintu Parkir Otomatis */}
        <group position={[gateLocalX, 0.135, -zone.width / 2 + 0.2]}>
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[0.1, 0.28, 0.1]} />
            <meshStandardMaterial color="#f97316" />
          </mesh>
          <mesh position={[0, 0.24, 0.24]} castShadow>
            <boxGeometry args={[0.035, 0.035, 0.48]} />
            <meshStandardMaterial color="#ef4444" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

// Satwa 3D Taman Safari: Jerapah, Gajah, dan Zebra
function SafariAnimals3D() {
  const giraffeHeadRef = useRef();
  const elephantTrunkRef = useRef();

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (giraffeHeadRef.current) {
      giraffeHeadRef.current.rotation.x = Math.sin(t * 1.4) * 0.15;
    }
    if (elephantTrunkRef.current) {
      elephantTrunkRef.current.rotation.x = -0.3 + Math.sin(t * 2.0) * 0.22;
    }
  });

  return (
    <group>
      {/* Jerapah 3D */}
      <group position={[-1.15, 0.12, 0.85]} rotation={[0, 0.6, 0]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <boxGeometry args={[0.2, 0.18, 0.36]} />
          <meshStandardMaterial color="#fbbf24" roughness={0.7} />
        </mesh>
        {[
          [-0.06, 0.12, 0.11],
          [0.06, 0.12, 0.11],
          [-0.06, 0.12, -0.11],
          [0.06, 0.12, -0.11],
        ].map((p, idx) => (
          <mesh key={idx} position={p} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 0.26, 6]} />
            <meshStandardMaterial color="#f59e0b" />
          </mesh>
        ))}
        <group ref={giraffeHeadRef} position={[0, 0.36, 0.12]}>
          <mesh position={[0, 0.26, 0.04]} rotation={[0.2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.048, 0.52, 7]} />
            <meshStandardMaterial color="#fbbf24" />
          </mesh>
          <mesh position={[0, 0.52, 0.12]} castShadow>
            <boxGeometry args={[0.09, 0.08, 0.16]} />
            <meshStandardMaterial color="#d97706" />
          </mesh>
        </group>
      </group>

      {/* Gajah Sumatera 3D */}
      <group position={[1.05, 0.12, 0.82]} rotation={[0, -0.7, 0]}>
        <mesh position={[0, 0.26, 0]} castShadow>
          <boxGeometry args={[0.32, 0.28, 0.45]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.85} />
        </mesh>
        {[
          [-0.1, 0.1, 0.14],
          [0.1, 0.1, 0.14],
          [-0.1, 0.1, -0.14],
          [0.1, 0.1, -0.14],
        ].map((p, idx) => (
          <mesh key={idx} position={p} castShadow>
            <cylinderGeometry args={[0.048, 0.052, 0.22, 7]} />
            <meshStandardMaterial color="#64748b" />
          </mesh>
        ))}
        <mesh position={[0, 0.32, 0.24]} castShadow>
          <sphereGeometry args={[0.15, 10, 10]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.85} />
        </mesh>
        <mesh position={[-0.16, 0.34, 0.2]} rotation={[0, 0.4, 0]} castShadow>
          <boxGeometry args={[0.04, 0.2, 0.15]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
        <mesh position={[0.16, 0.34, 0.2]} rotation={[0, -0.4, 0]} castShadow>
          <boxGeometry args={[0.04, 0.2, 0.15]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
        <group ref={elephantTrunkRef} position={[0, 0.27, 0.36]}>
          <mesh position={[0, -0.12, 0.03]} castShadow>
            <cylinderGeometry args={[0.028, 0.04, 0.26, 7]} />
            <meshStandardMaterial color="#94a3b8" />
          </mesh>
        </group>
        <mesh position={[-0.06, 0.23, 0.36]} rotation={[0.9, 0, 0]}>
          <coneGeometry args={[0.02, 0.14, 6]} />
          <meshStandardMaterial color="#fefce8" />
        </mesh>
        <mesh position={[0.06, 0.23, 0.36]} rotation={[0.9, 0, 0]}>
          <coneGeometry args={[0.02, 0.14, 6]} />
          <meshStandardMaterial color="#fefce8" />
        </mesh>
      </group>

      {/* Zebra 3D */}
      <group position={[0.0, 0.12, 1.1]} rotation={[0, 0.3, 0]}>
        <mesh position={[0, 0.19, 0]} castShadow>
          <boxGeometry args={[0.15, 0.14, 0.28]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.2, 0.02]}>
          <boxGeometry args={[0.155, 0.145, 0.06]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 0.27, 0.12]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[0.075, 0.15, 0.075]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      </group>
    </group>
  );
}

// 1. Taman Safari Indonesia — Gerbang Gading Ikonik + Savana Satwa + Istana Panda (di ujung Jl. Taman Safari)
function TamanSafari3D({ onSelect }) {
  const x = 40.0;
  const z = 36.5;
  const y = getTerrainHeight(x, z);
  const dest = DESTINATIONS.find((d) => d.id === 1);

  return (
    <group
      position={[x, y, z]}
      rotation={[0, 0.2, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (dest) onSelect(dest);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Lahan Savana Taman Safari */}
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <boxGeometry args={[4.2, 0.32, 2.7]} />
        <meshStandardMaterial color="#c9d8b6" roughness={0.95} />
      </mesh>

      {/* Gerbang Utama Ikonik Taman Safari Indonesia (Tiang Kayu + Gading Gajah Raksasa) */}
      <group position={[-1.4, 0.08, -0.95]}>
        <mesh position={[-0.65, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.19, 1.1, 8]} />
          <meshStandardMaterial color="#78350f" roughness={0.8} />
        </mesh>
        <mesh position={[0.65, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.19, 1.1, 8]} />
          <meshStandardMaterial color="#78350f" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.12, 0]} castShadow>
          <boxGeometry args={[1.75, 0.24, 0.34]} />
          <meshStandardMaterial color="#92400e" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.14, -0.18]}>
          <boxGeometry args={[1.25, 0.16, 0.04]} />
          <meshStandardMaterial color="#15803d" roughness={0.5} />
        </mesh>
        <mesh position={[-0.45, 0.92, -0.22]} rotation={[0.2, 0, 0.45]} castShadow>
          <coneGeometry args={[0.075, 0.62, 8]} />
          <meshStandardMaterial color="#fefce8" roughness={0.35} />
        </mesh>
        <mesh position={[0.45, 0.92, -0.22]} rotation={[0.2, 0, -0.45]} castShadow>
          <coneGeometry args={[0.075, 0.62, 8]} />
          <meshStandardMaterial color="#fefce8" roughness={0.35} />
        </mesh>
      </group>

      {/* Pondok Jerami Savana */}
      <group position={[-1.25, 0.08, 0.2]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.46, 0.5, 0.52, 12]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.7, 0]} castShadow>
          <coneGeometry args={[0.62, 0.42, 12]} />
          <meshStandardMaterial color="#b45309" roughness={0.85} flatShading />
        </mesh>
      </group>

      {/* Istana Panda */}
      <group position={[1.35, 0.08, -0.1]}>
        <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 0.48, 0.68]} />
          <meshStandardMaterial color="#fff7ed" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.72, 0.34, 4]} />
          <meshStandardMaterial color="#dc2626" roughness={0.6} flatShading />
        </mesh>
      </group>

      {/* Kolam Air Satwa */}
      <mesh position={[0.3, 0.1, 0.72]} receiveShadow>
        <cylinderGeometry args={[0.45, 0.45, 0.04, 14]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.2} />
      </mesh>

      <SafariAnimals3D />
    </group>
  );
}

// 2. Cimory Dairyland Riverside
function CimoryWindmillBarn3D({ onSelect }) {
  const bladesRef = useRef();
  const x = 4.5;
  const z = -4.8;
  const y = getTerrainHeight(x, z);
  const dest = DESTINATIONS.find((d) => d.id === 2);

  useFrame((_, delta) => {
    if (bladesRef.current) {
      bladesRef.current.rotation.z += delta * 0.95;
    }
  });

  return (
    <group
      position={[x, y, z]}
      rotation={[0, 0.18, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (dest) onSelect(dest);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <boxGeometry args={[2.7, 0.28, 1.85]} />
        <meshStandardMaterial color="#e5dec9" roughness={0.95} />
      </mesh>

      <mesh position={[0, 0.09, -0.58]} receiveShadow>
        <boxGeometry args={[2.55, 0.04, 0.28]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.2} metalness={0.15} />
      </mesh>

      <group position={[-0.68, 0.08, 0.22]}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.24, 0.36, 1.1, 8]} />
          <meshStandardMaterial color="#fffaf2" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.22, 0]} castShadow>
          <coneGeometry args={[0.3, 0.34, 8]} />
          <meshStandardMaterial color="#dc2626" roughness={0.5} />
        </mesh>
        <group ref={bladesRef} position={[0, 0.95, 0.28]}>
          {[0, Math.PI / 2].map((rot, idx) => (
            <mesh key={idx} rotation={[0, 0, rot]} castShadow>
              <boxGeometry args={[0.08, 1.05, 0.025]} />
              <meshStandardMaterial color="#fef3c7" roughness={0.5} />
            </mesh>
          ))}
        </group>
      </group>

      <group position={[0.58, 0.08, 0.22]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 0.56, 0.78]} />
          <meshStandardMaterial color="#ef4444" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.68, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.76, 0.38, 4]} />
          <meshStandardMaterial color="#fffcf7" roughness={0.5} flatShading />
        </mesh>
      </group>
    </group>
  );
}

// 3. HeHa Waterfall Cisarua (cabang barat Jl. Taman Safari)
function HehaWaterfall3D({ onSelect }) {
  const waterRef = useRef();
  const x = 30.0;
  const z = 22.8;
  const y = getTerrainHeight(x, z);
  const dest = DESTINATIONS.find((d) => d.id === 11);

  useFrame((state) => {
    if (waterRef.current) {
      waterRef.current.material.emissiveIntensity = 0.25 + Math.sin(state.clock.getElapsedTime() * 4) * 0.12;
    }
  });

  return (
    <group
      position={[x, y, z]}
      rotation={[0, -0.25, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (dest) onSelect(dest);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[2.5, 0.28, 1.85]} />
        <meshStandardMaterial color="#d5d0c5" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.65, 0.35]} castShadow receiveShadow>
        <boxGeometry args={[1.85, 1.3, 0.68]} />
        <meshStandardMaterial color="#64748b" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[-0.45, 0.9, 0.25]} castShadow>
        <dodecahedronGeometry args={[0.45, 0]} />
        <meshStandardMaterial color="#475569" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.45, 0.85, 0.25]} castShadow>
        <dodecahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial color="#475569" roughness={0.9} flatShading />
      </mesh>
      <mesh ref={waterRef} position={[0, 0.64, -0.02]}>
        <boxGeometry args={[0.92, 1.24, 0.08]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.3} roughness={0.15} />
      </mesh>
      <mesh position={[0, 0.09, -0.28]} receiveShadow>
        <boxGeometry args={[1.5, 0.04, 0.46]} />
        <meshStandardMaterial color="#0284c7" roughness={0.15} metalness={0.2} />
      </mesh>
    </group>
  );
}

// 4. Agrowisata Kebun Teh Gunung Mas
function GunungMasTeaPark3D({ onSelect }) {
  const x = 53.0;
  const z = 13.5;
  const y = getTerrainHeight(x, z);
  const dest = DESTINATIONS.find((d) => d.id === 4);

  return (
    <group
      position={[x, y, z]}
      rotation={[0, -0.22, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (dest) onSelect(dest);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {[
        { w: 3.4, d: 2.0, h: 0.24, py: 0.05, c: '#4ade80' },
        { w: 2.6, d: 1.5, h: 0.24, py: 0.26, c: '#22c55e' },
        { w: 1.8, d: 1.0, h: 0.24, py: 0.46, c: '#16a34a' },
      ].map((t, i) => (
        <mesh key={i} position={[0, t.py, -0.1 * i]} castShadow receiveShadow>
          <boxGeometry args={[t.w, t.h, t.d]} />
          <meshStandardMaterial color={t.c} roughness={0.88} />
        </mesh>
      ))}
      <group position={[0, 0.58, -0.2]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.42, 0.44, 6]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.55, 0]} castShadow>
          <coneGeometry args={[0.55, 0.34, 6]} />
          <meshStandardMaterial color="#78350f" roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

// 5. Nicole's River Park
function NicolesCastle3D({ onSelect }) {
  const x = -7.0;
  const z = 8.2;
  const y = getTerrainHeight(x, z);
  const dest = DESTINATIONS.find((d) => d.id === 6);

  return (
    <group
      position={[x, y, z]}
      rotation={[0, 0.15, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (dest) onSelect(dest);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[1.65, 0.24, 1.15]} />
        <meshStandardMaterial color="#e5dec9" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.3, 0.52, 0.72]} />
        <meshStandardMaterial color="#fff1f2" roughness={0.55} />
      </mesh>
      {[-0.62, 0.62].map((tx, idx) => (
        <group key={idx} position={[tx, 0.06, 0]}>
          <mesh position={[0, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.22, 0.84, 10]} />
            <meshStandardMaterial color="#ffe4e6" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.98, 0]} castShadow>
            <coneGeometry args={[0.26, 0.38, 10]} />
            <meshStandardMaterial color="#6366f1" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// 6. The Ranch Cisarua
function TheRanchPaddock3D({ onSelect }) {
  const x = 29.5;
  const z = -12.0;
  const y = getTerrainHeight(x, z);
  const dest = DESTINATIONS.find((d) => d.id === 17);

  return (
    <group
      position={[x, y, z]}
      rotation={[0, 0.1, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (dest) onSelect(dest);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[2.2, 0.24, 1.7]} />
        <meshStandardMaterial color="#bef264" roughness={0.95} />
      </mesh>
      <mesh position={[-0.45, 0.28, -0.25]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.48, 0.65]} />
        <meshStandardMaterial color="#fffbeb" roughness={0.6} />
      </mesh>
      <mesh position={[-0.45, 0.62, -0.25]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.66, 0.3, 4]} />
        <meshStandardMaterial color="#b45309" roughness={0.7} flatShading />
      </mesh>
      <mesh position={[0.55, 0.1, 0.25]} receiveShadow>
        <boxGeometry args={[0.72, 0.06, 0.72]} />
        <meshStandardMaterial color="#f43f5e" roughness={0.8} />
      </mesh>
      <mesh position={[0.55, 0.1, -0.45]} receiveShadow>
        <boxGeometry args={[0.72, 0.06, 0.42]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.8} />
      </mesh>
    </group>
  );
}

// 7. Kopi Daong / Vimala Pine Cafe (di koridor Jl. Cikopo Selatan)
function KopiDaongPineCafe3D({ onSelect }) {
  const x = -23.5;
  const z = 22.0;
  const y = getTerrainHeight(x, z);
  const dest = DESTINATIONS.find((d) => d.id === 3);

  return (
    <group
      position={[x, y, z]}
      rotation={[0, 0.22, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (dest) onSelect(dest);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[1.9, 0.24, 1.35]} />
        <meshStandardMaterial color="#d6cfc2" roughness={0.95} />
      </mesh>
      <mesh position={[-0.35, 0.38, 0.08]} castShadow receiveShadow>
        <coneGeometry args={[0.56, 0.68, 4]} />
        <meshStandardMaterial color="#78350f" roughness={0.75} flatShading />
      </mesh>
      <mesh position={[0.45, 0.14, 0.08]} castShadow>
        <boxGeometry args={[0.9, 0.1, 0.56]} />
        <meshStandardMaterial color="#92400e" roughness={0.8} />
      </mesh>
      <mesh position={[0.45, 0.42, -0.18]}>
        <boxGeometry args={[0.76, 0.04, 0.04]} />
        <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

// 8. Masjid Agung Harakatul Jannah + JPO Simpang Gadog (Landmark awal Street View Google Maps)
function MasjidHarakatulJannah3D() {
  const x = -22.0;
  const z = -3.5;
  const y = getTerrainHeight(x, z);

  return (
    <group position={[x, y, z]} rotation={[0, -0.1, 0]}>
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[2.1, 0.24, 1.5]} />
        <meshStandardMaterial color="#e5dec9" roughness={0.9} />
      </mesh>
      {/* Badan Masjid Putih */}
      <mesh position={[-0.2, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.15, 0.62, 0.95]} />
        <meshStandardMaterial color="#fffcf7" roughness={0.5} />
      </mesh>
      {/* Kubah Putih-Emas */}
      <mesh position={[-0.2, 0.78, 0]} castShadow>
        <sphereGeometry args={[0.38, 12, 10]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.35} />
      </mesh>
      <mesh position={[-0.2, 1.18, 0]}>
        <coneGeometry args={[0.06, 0.18, 6]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>
      {/* Menara Jam Ikonik */}
      <mesh position={[0.62, 0.68, 0.12]} castShadow>
        <boxGeometry args={[0.26, 1.25, 0.26]} />
        <meshStandardMaterial color="#fffaf0" roughness={0.5} />
      </mesh>
      <mesh position={[0.62, 1.38, 0.12]} castShadow>
        <coneGeometry args={[0.18, 0.28, 6]} />
        <meshStandardMaterial color="#0284c7" />
      </mesh>
      {/* Jembatan Penyeberangan Orang (JPO) melintasi Jl. Raya Gadog lebar */}
      <group position={[-0.95, 0, 2.3]}>
        <mesh position={[0, 0.62, -1.6]} castShadow>
          <boxGeometry args={[0.14, 1.24, 0.14]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        <mesh position={[0, 0.62, 1.6]} castShadow>
          <boxGeometry args={[0.14, 1.24, 0.14]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        <mesh position={[0, 1.24, 0]} castShadow>
          <boxGeometry args={[0.3, 0.14, 3.45]} />
          <meshStandardMaterial color="#0d9488" />
        </mesh>
      </group>
    </group>
  );
}

export function CisaruaLandmarks3D({ onSelectDest }) {
  const parkingZones = useMemo(() => Object.values(computeTourismParkingWorldZones()), []);

  return (
    <group>
      {parkingZones.map((zone) => (
        <ConnectedParkingLot3D key={zone.id} zone={zone} />
      ))}
      <MasjidHarakatulJannah3D />
      <KopiDaongPineCafe3D onSelect={onSelectDest} />
      <NicolesCastle3D onSelect={onSelectDest} />
      <CimoryWindmillBarn3D onSelect={onSelectDest} />
      <TheRanchPaddock3D onSelect={onSelectDest} />
      <HehaWaterfall3D onSelect={onSelectDest} />
      <TamanSafari3D onSelect={onSelectDest} />
      <GunungMasTeaPark3D onSelect={onSelectDest} />
    </group>
  );
}

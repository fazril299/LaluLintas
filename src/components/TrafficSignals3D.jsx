import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from '../data/puncakData';
import { getSignalState, TRAFFIC_SIGNALS } from '../utils/trafficSignals';

const POLE_GEO = new THREE.CylinderGeometry(0.06, 0.08, 2.45, 8);
const ARM_GEO = new THREE.BoxGeometry(2.2, 0.095, 0.095);
const HEAD_BOX_GEO = new THREE.BoxGeometry(0.36, 0.92, 0.28);
const LENS_GEO = new THREE.CylinderGeometry(0.105, 0.105, 0.31, 12);
const BASE_PAD_GEO = new THREE.BoxGeometry(0.42, 0.16, 0.42);

const POLE_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 });
const HEAD_BOX_MAT = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45 });
const BASE_PAD_MAT = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.8 });

const LIGHT_IDLE_COL = new THREE.Color('#273244');
const RED_ON_COL = new THREE.Color('#ef4444');
const YELLOW_ON_COL = new THREE.Color('#facc15');
const GREEN_ON_COL = new THREE.Color('#22c55e');

// Garis berhenti (Stop-Line) putih tegas di atas aspal sebelum persimpangan APILL
const STOP_LINES = [
  { x: -33.0, z: 2.8, rotY: 1.55, w: 4.3 },    // Gadog dari Barat / Tajur
  { x: -23.5, z: 2.6, rotY: 1.5, w: 4.3 },     // Gadog dari Cisarua turun
  { x: -31.8, z: -1.5, rotY: 0.72, w: 4.1 },   // GT Ciawi menuju Gadog
  { x: -8.6, z: 1.0, rotY: 1.72, w: 4.3 },     // Megamendung Barat
  { x: -8.0, z: -4.2, rotY: 0.65, w: 2.8 },    // Bukit Pelangi menuju Megamendung
  { x: 14.0, z: 3.8, rotY: 1.35, w: 4.3 },     // Grand Ussu Barat
  { x: 14.2, z: 9.8, rotY: 0.58, w: 2.8 },     // Cikopo menuju Grand Ussu
  { x: 22.0, z: 0.9, rotY: 1.45, w: 4.3 },     // Pasar Cisarua Barat
  { x: 31.2, z: 0.8, rotY: 1.72, w: 4.3 },     // Pasar Cisarua Timur
  { x: 32.0, z: 1.2, rotY: 1.72, w: 4.3 },     // Pertigaan Safari Barat
  { x: 37.2, z: 7.2, rotY: 0.12, w: 2.8 },     // Jl. Taman Safari keluar ke Arteri
];

export function TrafficSignals3D({ simStage = 'auto', isMacet = false, onSignalsUpdate }) {
  const hudTimerRef = useRef(0);

  const signalHeads = useMemo(() => {
    const items = [];
    TRAFFIC_SIGNALS.forEach((sig) => {
      sig.poles.forEach((pole, pIdx) => {
        const px = sig.pos[0] + pole.offset[0];
        const pz = sig.pos[1] + pole.offset[1];
        const py = getTerrainHeight(px, pz) + 0.15;
        items.push({
          key: `${sig.id}-${pIdx}`,
          sigId: sig.id,
          group: pole.group,
          pos: [px, py, pz],
          rotY: pole.rotY,
          redMat: new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.2 }),
          yellowMat: new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#facc15', emissiveIntensity: 0.2 }),
          greenMat: new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 0.2 }),
        });
      });
    });
    return items;
  }, []);

  useFrame((state, delta) => {
    const elapsed = state.clock.getElapsedTime();
    const statuses = {};

    for (let i = 0; i < TRAFFIC_SIGNALS.length; i++) {
      const sig = TRAFFIC_SIGNALS[i];
      statuses[sig.id] = getSignalState(sig, elapsed, simStage, isMacet);
    }

    for (let i = 0; i < signalHeads.length; i++) {
      const head = signalHeads[i];
      const st = statuses[head.sigId];
      const activeColor = head.group === 'main' ? st.main : st.cross;

      const rOn = activeColor === 'red';
      head.redMat.color.copy(rOn ? RED_ON_COL : LIGHT_IDLE_COL);
      head.redMat.emissive.copy(rOn ? RED_ON_COL : LIGHT_IDLE_COL);
      head.redMat.emissiveIntensity = rOn ? 2.6 : 0.05;

      const yOn = activeColor === 'yellow';
      head.yellowMat.color.copy(yOn ? YELLOW_ON_COL : LIGHT_IDLE_COL);
      head.yellowMat.emissive.copy(yOn ? YELLOW_ON_COL : LIGHT_IDLE_COL);
      head.yellowMat.emissiveIntensity = yOn ? 2.6 : 0.05;

      const gOn = activeColor === 'green';
      head.greenMat.color.copy(gOn ? GREEN_ON_COL : LIGHT_IDLE_COL);
      head.greenMat.emissive.copy(gOn ? GREEN_ON_COL : LIGHT_IDLE_COL);
      head.greenMat.emissiveIntensity = gOn ? 2.6 : 0.05;
    }

    if (onSignalsUpdate) {
      hudTimerRef.current += delta;
      if (hudTimerRef.current >= 0.45) {
        hudTimerRef.current = 0;
        onSignalsUpdate(
          TRAFFIC_SIGNALS.map((s) => ({
            id: s.id,
            shortName: s.shortName,
            ...statuses[s.id],
          }))
        );
      }
    }
  });

  return (
    <group>
      {/* Garis berhenti putih tegas di jalan sebelum simpang bersinyal */}
      {STOP_LINES.map((sl, idx) => {
        const y = getTerrainHeight(sl.x, sl.z) + 0.163;
        return (
          <mesh key={`sl-${idx}`} position={[sl.x, y, sl.z]} rotation={[0, sl.rotY, 0]} userData={{ skipCartoonInk: true }}>
            <boxGeometry args={[sl.w, 0.014, 0.28]} />
            <meshBasicMaterial color="#f8fafc" />
          </mesh>
        );
      })}

      {/* Tiang APILL 3D terlihat dari segala sudut */}
      {signalHeads.map((head) => (
        <group key={head.key} position={head.pos} rotation={[0, head.rotY, 0]}>
          <mesh geometry={BASE_PAD_GEO} material={BASE_PAD_MAT} position={[0, 0.08, 0]} />
          <mesh geometry={POLE_GEO} material={POLE_MAT} position={[0, 1.22, 0]} castShadow />
          <mesh geometry={ARM_GEO} material={POLE_MAT} position={[1.0, 2.35, 0]} castShadow />

          <group position={[1.65, 2.05, 0]}>
            <mesh geometry={HEAD_BOX_GEO} material={HEAD_BOX_MAT} castShadow />
            <mesh geometry={LENS_GEO} material={head.redMat} position={[0, 0.27, 0]} rotation={[Math.PI / 2, 0, 0]} />
            <mesh geometry={LENS_GEO} material={head.yellowMat} position={[0, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]} />
            <mesh geometry={LENS_GEO} material={head.greenMat} position={[0, -0.27, 0]} rotation={[Math.PI / 2, 0, 0]} />
          </group>
        </group>
      ))}
    </group>
  );
}

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSignalLayouts, getSignalState, TRAFFIC_SIGNALS } from '../utils/trafficSignals';

const POLE_GEO = new THREE.CylinderGeometry(0.04, 0.055, 1.54, 8);
const ARM_GEO = new THREE.BoxGeometry(1.0, 0.06, 0.06);
const HEAD_BOX_GEO = new THREE.BoxGeometry(0.24, 0.58, 0.18);
const LENS_GEO = new THREE.CylinderGeometry(0.064, 0.064, 0.05, 12);
const VISOR_GEO = new THREE.BoxGeometry(0.17, 0.025, 0.08);
const BASE_PAD_GEO = new THREE.BoxGeometry(0.26, 0.1, 0.26);

const POLE_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 });
const HEAD_BOX_MAT = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45 });
const BASE_PAD_MAT = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.8 });

const LIGHT_IDLE_COL = new THREE.Color('#273244');
const RED_ON_COL = new THREE.Color('#ef4444');
const YELLOW_ON_COL = new THREE.Color('#facc15');
const GREEN_ON_COL = new THREE.Color('#22c55e');

export function TrafficSignals3D({ simStage = 'auto', isMacet = false, onSignalsUpdate }) {
  const hudTimerRef = useRef(0);

  const { signalHeads, stopLines } = useMemo(() => {
    const layout = getSignalLayouts();
    const heads = layout.poles.map((pole) => ({
      ...pole,
      redMat: new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.2 }),
      yellowMat: new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#facc15', emissiveIntensity: 0.2 }),
      greenMat: new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 0.2 }),
    }));
    return { signalHeads: heads, stopLines: layout.stopLines };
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
      {/* Garis berhenti putih tegas di lajur kendaraan sebelum simpang bersinyal */}
      {stopLines.map((sl) => (
        <mesh key={sl.key} position={[sl.x, sl.y, sl.z]} rotation={[0, sl.rotY, 0]} userData={{ skipCartoonInk: true }}>
          <boxGeometry args={[sl.w, 0.014, 0.28]} />
          <meshBasicMaterial color="#f8fafc" />
        </mesh>
      ))}

      {/* Tiang APILL 3D tegak di tepi trotoar & menghadap arus kendaraan datang */}
      {signalHeads.map((head) => (
        <group key={head.key} position={head.pos} rotation={[0, head.rotY, 0]}>
          <mesh geometry={BASE_PAD_GEO} material={BASE_PAD_MAT} position={[0, 0.05, 0]} />
          <mesh geometry={POLE_GEO} material={POLE_MAT} position={[0, 0.77, 0]} castShadow />
          <mesh
            geometry={ARM_GEO}
            material={POLE_MAT}
            position={[head.armReach * 0.54, 1.5, 0]}
            scale={[head.armReach + 0.16, 1, 1]}
            castShadow
          />

          <group position={[head.armReach, 1.26, 0]}>
            <mesh geometry={HEAD_BOX_GEO} material={HEAD_BOX_MAT} castShadow />
            {[
              { y: 0.17, mat: head.redMat },
              { y: 0.0, mat: head.yellowMat },
              { y: -0.17, mat: head.greenMat },
            ].map((lens, idx) => (
              <group key={idx} position={[0, lens.y, 0]}>
                <mesh geometry={LENS_GEO} material={lens.mat} position={[0, 0, -0.085]} rotation={[Math.PI / 2, 0, 0]} />
                <mesh geometry={VISOR_GEO} material={HEAD_BOX_MAT} position={[0, 0.065, -0.115]} />
              </group>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}

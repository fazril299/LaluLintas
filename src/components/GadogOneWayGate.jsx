import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CORRIDORS,
  GADOG_ONE_WAY_GATE_CONFIG,
  getOneWayGateState,
  getTerrainHeight,
} from '../data/puncakData';
import { getCorridorDim } from '../utils/roadNetwork';

const {
  corridorId: GATE_CORRIDOR_ID,
  curveU: GATE_CURVE_U,
  sideSign: GATE_SIDE_SIGN,
  curbMargin: GATE_CURB_MARGIN,
  armLength: ARM_LENGTH,
  armThick: ARM_THICK,
  stripes: STRIPES,
  postHeight: POST_H,
  openAngle: OPEN_ANGLE,
  closedAngle: CLOSED_ANGLE,
} = GADOG_ONE_WAY_GATE_CONFIG;

/**
 * Palang Gerbang One-Way Simpang Gadog:
 * - Tiang engsel berdiri di bahu/trotoar koridor (mengikuti kurva jalan)
 * - Hanya pivot engsel yang berotasi halus lewat THREE.MathUtils.damp
 * - Tanpa castShadow atau animasi scale pada palang agar bebas artefak bayangan
 */
export default function GadogOneWayGate({ oneWay, position, rotationY, open }) {
  const gateState = getOneWayGateState(oneWay);
  const isOpen = typeof open === 'boolean' ? open : gateState.open;

  const autoPlacement = useMemo(() => {
    const corridor = CORRIDORS.find((c) => c.id === GATE_CORRIDOR_ID);
    if (!corridor) {
      return { position: [-27.2, getTerrainHeight(-27.2, 4.8), 4.8], rotationY: Math.PI / 2 };
    }

    const curve = new THREE.CatmullRomCurve3(
      corridor.points.map((p) => new THREE.Vector3(...p)),
      false,
      'centripetal',
      0.5
    );
    const pt = curve.getPointAt(GATE_CURVE_U);
    const tan = curve.getTangentAt(GATE_CURVE_U).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();

    const dim = getCorridorDim(corridor);
    const curbOffset = dim.halfW + dim.curbW + GATE_CURB_MARGIN;
    const gx = pt.x + side.x * GATE_SIDE_SIGN * curbOffset;
    const gz = pt.z + side.z * GATE_SIDE_SIGN * curbOffset;
    const gy = getTerrainHeight(gx, gz) + dim.roadY;

    // Arahkan +X palang menuju ke dalam badan jalan (-side * sideSign)
    const inwardX = -side.x * GATE_SIDE_SIGN;
    const inwardZ = -side.z * GATE_SIDE_SIGN;
    const rotY = Math.atan2(-inwardZ, inwardX);

    return { position: [gx, gy, gz], rotationY: rotY };
  }, []);

  const finalPos = position || autoPlacement.position;
  const finalRotY = typeof rotationY === 'number' ? rotationY : autoPlacement.rotationY;

  const pivotRef = useRef();
  const angleRef = useRef(isOpen ? OPEN_ANGLE : CLOSED_ANGLE);

  const stripes = useMemo(() => {
    const segLen = ARM_LENGTH / STRIPES;
    return Array.from({ length: STRIPES }, (_, i) => ({
      x: segLen * i + segLen / 2,
      len: segLen,
      color: i % 2 === 0 ? '#e8e8e8' : '#d92b1f',
    }));
  }, []);

  useFrame((_, delta) => {
    if (!pivotRef.current) return;
    const dt = Math.min(delta, 0.05);
    const target = isOpen ? OPEN_ANGLE : CLOSED_ANGLE;
    angleRef.current = THREE.MathUtils.damp(angleRef.current, target, 4, dt);
    pivotRef.current.rotation.z = angleRef.current;
  });

  return (
    <group position={finalPos} rotation={[0, finalRotY, 0]}>
      {/* Tiang engsel di bahu/trotoar jalan */}
      <mesh position={[0, POST_H / 2, 0]}>
        <boxGeometry args={[0.14, POST_H, 0.14]} />
        <meshStandardMaterial color="#ff5a14" />
      </mesh>

      {/* Kotak engsel & lampu indikator status One-Way */}
      <mesh position={[0, POST_H, 0]}>
        <boxGeometry args={[0.18, 0.1, 0.18]} />
        <meshStandardMaterial color="#222222" />
      </mesh>
      <mesh position={[0, POST_H + 0.08, 0]}>
        <sphereGeometry args={[0.055, 10, 10]} />
        <meshStandardMaterial
          color={gateState.statusColor}
          emissive={gateState.statusColor}
          emissiveIntensity={1.6}
        />
      </mesh>

      {/* PIVOT: titik putar tepat di engsel, palang memanjang ke +X melintasi lajur */}
      <group ref={pivotRef} position={[0, POST_H, 0]}>
        {stripes.map((s, i) => (
          <mesh key={i} position={[s.x, 0, 0]} userData={{ skipCartoonInk: true }}>
            <boxGeometry args={[s.len, ARM_THICK, ARM_THICK]} />
            <meshStandardMaterial color={s.color} />
          </mesh>
        ))}

        {/* Penyeimbang di sisi belakang engsel */}
        <mesh position={[-0.12, 0, 0]}>
          <boxGeometry args={[0.24, ARM_THICK * 1.4, ARM_THICK * 1.4]} />
          <meshStandardMaterial color="#222222" />
        </mesh>
      </group>
    </group>
  );
}

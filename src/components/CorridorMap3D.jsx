import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  Navigation,
  Coffee,
  X,
  CloudRain,
  MapPin,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Eye,
  Tag,
  Car,
  ParkingSquare,
  RotateCcw,
  Camera,
  TreePine,
} from 'lucide-react';
import {
  CORRIDORS,
  DESTINATIONS,
  getOneWayForHour,
  getTerrainHeight,
} from '../data/puncakData';
import {
  getVehicleGrowthRatePerMin,
  predictTimeToCongestion,
} from '../utils/trafficPrediction';
import { CartoonSceneStyler } from '../utils/toonStyle';
import { AsphaltRoad3D, DioramaScenery3D } from './DioramaScenery3D';
import { GlobalTrafficSimulation } from './VehicleCharacters3D';
import { TrafficSignals3D } from './TrafficSignals3D';
import CartoonInspectorPanel from './CartoonInspectorPanel';
import ScenarioStrip from './ScenarioStrip';

const CAMERA_PRESETS = [
  { id: 'overview', label: 'Semua', pos: [11.0, 72.0, 82.0], target: [12.0, 1.5, 2.5] },
  { id: 'gadog', label: 'Gadog', pos: [-25.0, 14.5, 22.0], target: [-28.0, 0.4, 2.0] },
  { id: 'cikopo', label: 'Cikopo', pos: [-5.0, 16.5, 36.0], target: [-4.0, 0.7, 17.5] },
  { id: 'cisarua', label: 'Ps. Cisarua', pos: [24.0, 14.5, 19.0], target: [24.0, 1.6, 1.5] },
  { id: 'safari', label: 'Safari', pos: [38.0, 18.0, 41.0], target: [37.5, 2.6, 22.0] },
  { id: 'sentul', label: 'Pelangi', pos: [-13.0, 18.0, 4.0], target: [-13.0, 1.0, -14.5] },
];

const SPEED_MS_MAP = {
  1: 1100,
  2: 550,
  4: 280,
};

function CameraRig({ preset, controlsRef }) {
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(...preset.pos));
  const desiredTarget = useRef(new THREE.Vector3(...preset.target));
  const transitioning = useRef(false);

  useEffect(() => {
    desiredPos.current.set(...preset.pos);
    desiredTarget.current.set(...preset.target);
    transitioning.current = true;
  }, [preset]);

  useFrame((_, delta) => {
    if (!transitioning.current || !controlsRef.current) return;
    const step = 1 - Math.exp(-delta * 5);
    camera.position.lerp(desiredPos.current, step);
    controlsRef.current.target.lerp(desiredTarget.current, step);
    controlsRef.current.update();

    if (camera.position.distanceTo(desiredPos.current) < 0.08) {
      transitioning.current = false;
    }
  });

  return null;
}

function CorridorRoad({
  corridor,
  snapshot,
  isSelected,
  onSelect,
  showLabels,
  isAlternativeHighlighted,
  segmentSnapshots,
}) {
  const curve = useMemo(() => {
    const vectors = corridor.points.map((p) => new THREE.Vector3(...p));
    return new THREE.CatmullRomCurve3(vectors, false, 'centripetal', 0.5);
  }, [corridor.points]);

  return (
    <AsphaltRoad3D
      corridor={corridor}
      curve={curve}
      snapshot={snapshot}
      isSelected={isSelected}
      onSelect={onSelect}
      showLabels={false}
      isAlternativeHighlighted={isAlternativeHighlighted}
      segmentSnapshots={segmentSnapshots}
    />
  );
}

// Gerbang One-Way 3D bergaya kartunis di Simpang Gadog
function GadogOneWayGate({ oneWay }) {
  const gateRef = useRef();

  useFrame((state) => {
    if (!gateRef.current) return;
    const t = state.clock.getElapsedTime();
    gateRef.current.position.y = 1.65 + Math.sin(t * 2.5) * 0.06;
  });

  const gateColor =
    oneWay.direction === 'UP'
      ? '#10b981'
      : oneWay.direction === 'DOWN'
        ? '#ef4444'
        : '#f59e0b';

  const gadogGroundY = getTerrainHeight(-28.0, 2.0);

  return (
    <group position={[-28.0, gadogGroundY, 2.0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[2.45, 2.8, 36]} />
        <meshBasicMaterial color={gateColor} side={THREE.DoubleSide} transparent opacity={0.9} />
      </mesh>
      <group ref={gateRef}>
        <mesh castShadow>
          <octahedronGeometry args={[0.2, 0]} />
          <meshToonMaterial color={gateColor} />
        </mesh>
      </group>
    </group>
  );
}

// Callout Ilustrasi Teknis Kartunis dengan garis putus-putus & hotspot toska
function CartoonCallouts3D({
  segmentSnapshots,
  showCallouts,
  activePresetId,
  onSelectCorridor,
  cisaruaCorridor,
  sentulCorridor,
  safariCorridor,
  cikopoCorridor,
  hankamCorridor,
}) {
  const gadogSeg = segmentSnapshots[0] || { vehicleCountPerMin: 38, density_level: 'Lancar' };
  const pasarSeg = segmentSnapshots[1] || { vehicleCountPerMin: 30, density_level: 'Lancar' };

  const allCallouts = [
    {
      id: 'gadog',
      presets: ['overview', 'gadog'],
      anchor: [-28.0, getTerrainHeight(-28.0, 2.0) + 0.16, 2.0],
      cardPos: [-29.5, getTerrainHeight(-28.0, 2.0) + 4.0, -6.0],
      title: 'SIMPANG GADOG',
      desc: `${gadogSeg.vehicleCountPerMin}/mnt (${gadogSeg.density_level}) • Exit 47.`,
      icon: 'camera',
      onClick: () => onSelectCorridor(cisaruaCorridor),
    },
    {
      id: 'sentul',
      presets: ['overview', 'sentul'],
      anchor: [-12.0, getTerrainHeight(-12.0, -13.5) + 0.16, -13.5],
      cardPos: [-11.5, getTerrainHeight(-12.0, -13.5) + 3.8, -20.0],
      title: 'BYPASS PELANGI',
      desc: 'Sentul → Megamendung.',
      icon: 'nav',
      onClick: () => onSelectCorridor(sentulCorridor),
    },
    {
      id: 'cikopo',
      presets: ['overview', 'cikopo'],
      anchor: [-4.0, getTerrainHeight(-4.0, 20.0) + 0.16, 20.0],
      cardPos: [-6.5, getTerrainHeight(-4.0, 20.0) + 3.6, 15.0],
      title: 'BYPASS CIKOPO',
      desc: 'Cikopo Sel. → Alt Cisarua.',
      icon: 'nav',
      onClick: () => onSelectCorridor(cikopoCorridor || cisaruaCorridor),
    },
    {
      id: 'hankam-pasar',
      presets: ['overview', 'cisarua'],
      anchor: [26.5, getTerrainHeight(26.5, 0.0) + 0.16, 0.0],
      cardPos: [25.0, getTerrainHeight(26.5, 0.0) + 4.2, -7.5],
      title: 'PASAR CISARUA',
      desc: `Arus ${pasarSeg.vehicleCountPerMin}/mnt (${pasarSeg.density_level}).`,
      icon: 'alert',
      onClick: () => onSelectCorridor(hankamCorridor || cisaruaCorridor),
    },
    {
      id: 'safari',
      presets: ['overview', 'safari'],
      anchor: [37.0, getTerrainHeight(37.0, 19.0) + 0.16, 19.0],
      cardPos: [44.5, getTerrainHeight(37.0, 19.0) + 3.8, 15.5],
      title: 'JL. TAMAN SAFARI',
      desc: 'RS Paru → HeHa & Safari.',
      icon: 'tree',
      onClick: () => onSelectCorridor(safariCorridor || cisaruaCorridor),
    },
  ];

  return (
    <group visible={showCallouts}>
      {allCallouts.map((c) => {
        const isVisible = showCallouts && c.presets.includes(activePresetId);
        return (
          <group key={c.id} visible={isVisible}>
            {/* Hotspot cincin toska di permukaan peta */}
            <mesh position={c.anchor} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.16, 0.25, 24]} />
              <meshBasicMaterial color="#0d9488" side={THREE.DoubleSide} />
            </mesh>

            {/* Garis putus-putus penghubung */}
            <Line
              points={[c.anchor, c.cardPos]}
              color="#475569"
              lineWidth={1.3}
              dashed
              dashSize={0.14}
              gapSize={0.1}
            />

            {/* Callout Card Kartunis (dipertahankan tetap terpasang agar tidak memicu removeChild saat zoom) */}
            <Html position={c.cardPos} center zIndexRange={[12, 0]}>
              <button
                type="button"
                onClick={c.onClick}
                className={`w-[142px] cursor-pointer items-start gap-1.5 rounded-xl border border-[#d6c9b2] bg-[#fffcf7]/96 p-1.5 text-left shadow-[0_6px_16px_rgba(29,36,50,0.1)] backdrop-blur-md transition hover:-translate-y-0.5 hover:border-[#0d9488] ${
                  isVisible ? 'flex' : 'hidden pointer-events-none'
                }`}
              >
                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#e3d8c4] bg-[#f7f0e2] text-[#1d2432]">
                  {c.icon === 'camera' ? (
                    <Camera className="h-3 w-3" />
                  ) : c.icon === 'alert' ? (
                    <AlertTriangle className="h-3 w-3 text-rose-600" />
                  ) : c.icon === 'nav' ? (
                    <Navigation className="h-3 w-3 text-[#0d9488]" />
                  ) : (
                    <TreePine className="h-3 w-3 text-emerald-700" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-display text-[9px] font-extrabold uppercase tracking-wider text-[#1d2432]">
                    {c.title}
                  </div>
                  <p className="mt-0.5 text-[9px] leading-tight text-slate-600">{c.desc}</p>
                </div>
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

// Partikel Hujan 3D
function RainParticles({ active }) {
  const pointsRef = useRef();
  const count = 320;

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = -2.0 + Math.random() * 26.0;
      arr[i * 3 + 1] = Math.random() * 8.0;
      arr[i * 3 + 2] = -1.0 + Math.random() * 9.5;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!active || !pointsRef.current) return;
    const pos = pointsRef.current.geometry.attributes.position.array;
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] -= delta * 6.5;
      if (pos[i * 3 + 1] < 0.2) pos[i * 3 + 1] = 6.5;
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  if (!active) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#0284c7" size={0.08} transparent opacity={0.65} />
    </points>
  );
}

export default function CorridorMap3D({
  selectedHour,
  onChangeHour,
  simIsWeekend = true,
  onToggleSimWeekend,
  highlightedDestinations,
  activeDest,
  onSelectDest,
  weather,
  segmentSnapshots,
  snapshotsByCorridor,
  isSurgeActive,
  onToggleSurge,
  onResetSurge,
  showCallouts,
  onToggleCallouts,
  isPlaying,
  onTogglePlay,
  resetSignal,
}) {
  const [selectedCorridor, setSelectedCorridor] = useState(null);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [simSpeed, setSimSpeed] = useState(2);
  const [altRouteMode, setAltRouteMode] = useState('none');
  const [simStage, setSimStage] = useState('auto');
  const [telemetry, setTelemetry] = useState({ cruising: 28, queuing: 10, parked: 6, bypassing: 8 });
  const [signalsState, setSignalsState] = useState([]);
  const [activePreset, setActivePreset] = useState(CAMERA_PRESETS[0]);
  const controlsRef = useRef();

  // Reset kamera jika tombol Home di rail kiri diklik
  useEffect(() => {
    if (resetSignal > 0) {
      setActivePreset({ ...CAMERA_PRESETS[0] });
    }
  }, [resetSignal]);

  // Auto-play time slider dipercepat (1x / 2x / 4x)
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = SPEED_MS_MAP[simSpeed] || 550;
    const timer = setInterval(() => {
      onChangeHour((prev) => (prev >= 23 ? 0 : prev + 1));
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, simSpeed, onChangeHour]);

  const oneWay = getOneWayForHour(selectedHour, simIsWeekend);

  const congestionPrediction = useMemo(() => {
    const gadogCount = segmentSnapshots[0]?.vehicleCountPerMin || 28;
    const growth = getVehicleGrowthRatePerMin(selectedHour, isSurgeActive, {
      isWeekend: simIsWeekend,
    });
    return predictTimeToCongestion({
      currentCountPerMin: gadogCount,
      growthRatePerMin: growth,
      selectedHour,
      isWeekend: simIsWeekend,
      weather,
    });
  }, [segmentSnapshots, selectedHour, isSurgeActive, simIsWeekend, weather]);

  const cisaruaCorridor = CORRIDORS[0];
  const sentulCorridor = CORRIDORS[2];
  const safariCorridor = CORRIDORS[4];
  const cikopoCorridor = CORRIDORS[5];
  const hankamCorridor = CORRIDORS[6];
  const activeCorridorSnapshot = selectedCorridor ? snapshotsByCorridor[selectedCorridor.id] : null;
  const sentulSnapshot = snapshotsByCorridor[3];
  const cikopoSnapshot = snapshotsByCorridor[6];
  const hankamSnapshot = snapshotsByCorridor[7];
  const partnerCafe = DESTINATIONS.find((d) => d.id === 3);

  const toggleAlternativeRoute = (mode) => {
    const next = altRouteMode === mode ? 'none' : mode;
    setAltRouteMode(next);
    if (next === 'sentul') {
      const p = CAMERA_PRESETS.find((x) => x.id === 'sentul') || CAMERA_PRESETS[0];
      setActivePreset({ ...p });
    } else if (next === 'cikopo') {
      const p = CAMERA_PRESETS.find((x) => x.id === 'cikopo') || CAMERA_PRESETS[0];
      setActivePreset({ ...p });
    } else if (next === 'hankam') {
      const p = CAMERA_PRESETS.find((x) => x.id === 'hankam') || CAMERA_PRESETS[0];
      setActivePreset({ ...p });
    } else if (next === 'all') {
      setSimStage('solution');
      setActivePreset({ ...CAMERA_PRESETS[0] });
    }
  };

  const handleSelectScenarioCard = (sc) => {
    if (isPlaying) onTogglePlay(false);
    onResetSurge();
    setSimStage(sc.stage);
    setAltRouteMode(sc.altSentul ? 'all' : 'none');
    onChangeHour(sc.hour);
    const preset = CAMERA_PRESETS.find((p) => p.id === sc.presetId) || CAMERA_PRESETS[0];
    setActivePreset({ ...preset });
  };

  return (
    <div className="flex h-full w-full flex-col gap-2.5 px-3 pb-3 pt-1 lg:px-4">
      {/* AREA TENGAH: KIRI (Peta 3D Kartunis) + KANAN (Panel Tab & Uji Parameter) */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
        {/* KIRI: Canvas 3D Kartunis + Floating Callout + Bottom-Center Toolbar */}
        <section className="relative min-h-[340px] flex-1 overflow-hidden rounded-2xl border border-[#d6c9b2] bg-[#f6eddd]">
          <Canvas
            shadows
            camera={{ position: CAMERA_PRESETS[0].pos, fov: 38 }}
            dpr={[1, 1.5]}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
            onPointerMissed={() => {
              setSelectedCorridor(null);
              setSelectedVehicle(null);
            }}
          >
            <color attach="background" args={[weather.fog_warning ? '#ede4d3' : '#f6eddd']} />
            {weather.fog_warning && <fogExp2 attach="fog" args={['#ede4d3', 0.008]} />}

            {/* Pencahayaan flat-stepped untuk gaya kartun Toon */}
            <ambientLight intensity={0.95} color="#fffaf0" />
            <hemisphereLight args={['#ffffff', '#e6dac4', 0.55]} />
            <directionalLight
              position={[28, 56, 26]}
              intensity={1.15}
              color="#fff6e6"
              castShadow
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
              shadow-camera-near={2}
              shadow-camera-far={180}
              shadow-camera-left={-70}
              shadow-camera-right={85}
              shadow-camera-top={60}
              shadow-camera-bottom={-55}
              shadow-bias={-0.0006}
            />

            {/* Styler Otomatis Cel-Shaded Toon + Garis Tinta Hitam */}
            <CartoonSceneStyler
              depsKey={`${selectedHour}-${simIsWeekend}-${altRouteMode}-${isSurgeActive}`}
            />

            <CameraRig preset={activePreset} controlsRef={controlsRef} />
            <DioramaScenery3D onSelectDest={onSelectDest} />

            {CORRIDORS.map((corridor) => {
              const isHighlighted =
                (altRouteMode === 'all' && [3, 6, 7].includes(corridor.id)) ||
                (altRouteMode === 'sentul' && corridor.id === 3) ||
                (altRouteMode === 'cikopo' && corridor.id === 6) ||
                (altRouteMode === 'hankam' && corridor.id === 7);
              return (
                <CorridorRoad
                  key={corridor.id}
                  corridor={corridor}
                  snapshot={snapshotsByCorridor[corridor.id]}
                  isSelected={selectedCorridor?.id === corridor.id}
                  onSelect={(c) => setSelectedCorridor(c)}
                  showLabels={false}
                  isAlternativeHighlighted={isHighlighted}
                  segmentSnapshots={corridor.id === 1 ? segmentSnapshots : null}
                />
              );
            })}

            <GlobalTrafficSimulation
              snapshotsByCorridor={snapshotsByCorridor}
              selectedVehicleId={selectedVehicle?.uid}
              onSelectVehicle={(v) => setSelectedVehicle(v)}
              simStage={simStage}
              onTelemetryUpdate={setTelemetry}
            />

            <TrafficSignals3D
              simStage={simStage}
              isMacet={simStage === 'cause_jam' || snapshotsByCorridor[1]?.density_level === 'Macet'}
              onSignalsUpdate={setSignalsState}
            />

            <GadogOneWayGate oneWay={oneWay} />
            <CartoonCallouts3D
              segmentSnapshots={segmentSnapshots}
              showCallouts={showCallouts}
              activePresetId={activePreset.id}
              onSelectCorridor={(c) => setSelectedCorridor(c)}
              cisaruaCorridor={cisaruaCorridor}
              sentulCorridor={sentulCorridor}
              safariCorridor={safariCorridor}
              cikopoCorridor={cikopoCorridor}
              hankamCorridor={hankamCorridor}
            />
            <RainParticles active={weather.rain_probability >= 60} />

            {/* Pin Destinasi */}
            {highlightedDestinations.map((dest) => {
              const y = getTerrainHeight(dest.pos3D[0], dest.pos3D[2]);
              const isAct = activeDest?.id === dest.id;
              return (
                <group
                  key={dest.id}
                  position={[dest.pos3D[0], y + 0.55, dest.pos3D[2]]}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectDest(dest);
                  }}
                >
                  <mesh>
                    <sphereGeometry args={[isAct ? 0.18 : 0.13, 12, 12]} />
                    <meshToonMaterial color={isAct ? '#ea580c' : '#0d9488'} />
                  </mesh>
                </group>
              );
            })}

            <OrbitControls
              ref={controlsRef}
              enablePan
              enableZoom
              minDistance={5.5}
              maxDistance={140}
              maxPolarAngle={Math.PI / 2.25}
            />
          </Canvas>

          {/* Top-Left Telemetry Strip Inside 3D Canvas */}
          <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-[#d6c9b2] bg-[#fffcf7]/94 px-3 py-1.5 text-[11px] shadow-xs backdrop-blur-md">
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                <Car className="h-3.5 w-3.5" />
                Melaju <span className="font-mono-num">{telemetry.cruising}</span>
              </span>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                Antre <span className="font-mono-num">{telemetry.queuing}</span>
              </span>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                <ParkingSquare className="h-3.5 w-3.5 text-amber-600" />
                Parkir <span className="font-mono-num">{telemetry.parked}</span>
              </span>
            </div>

            {signalsState.length > 0 && (
              <div
                className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-[#d6c9b2] bg-[#fffcf7]/94 px-2.5 py-1.5 text-[10px] font-bold text-[#1d2432] shadow-xs backdrop-blur-md"
                title="Status lampu lalu lintas (APILL) fase utama"
              >
                <span className="text-[9px] uppercase tracking-wider text-slate-500">APILL</span>
                <div className="flex items-center gap-1.5">
                  {signalsState.map((sig) => (
                    <span key={sig.id} className="inline-flex items-center gap-1 font-mono-num">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          sig.main === 'red'
                            ? 'bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.75)]'
                            : sig.main === 'yellow'
                              ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]'
                              : 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]'
                        }`}
                      />
                      <span className="hidden xl:inline text-slate-700">{sig.shortName}</span>
                      <span className="text-[9px] text-slate-400">{sig.remaining}s</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {weather.rain_probability >= 50 && (
              <div className="inline-flex items-center gap-1 rounded-xl border border-sky-300 bg-[#fffcf7]/95 px-2.5 py-1.5 text-[11px] font-bold text-sky-800 shadow-xs">
                <CloudRain className="h-3.5 w-3.5 text-sky-600" />
                Hujan 3D
              </div>
            )}
          </div>

          {/* Popup Detail Koridor jika Jalan/Callout Diklik */}
          <AnimatePresence>
            {selectedCorridor && activeCorridorSnapshot && (
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                className="absolute right-3 top-3 z-20 w-[300px] max-w-[calc(100%-1.5rem)] rounded-xl border border-[#d6c9b2] bg-[#fffcf7]/96 p-3 shadow-lg backdrop-blur-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                        activeCorridorSnapshot.density_level === 'Macet'
                          ? 'border-rose-200 bg-rose-50 text-rose-700'
                          : activeCorridorSnapshot.density_level === 'Padat'
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : 'border-teal-200 bg-teal-50 text-teal-800'
                      }`}
                    >
                      {activeCorridorSnapshot.density_level} (+{activeCorridorSnapshot.estimated_delay_min} mnt)
                    </span>
                    <h3 className="mt-1 font-display text-xs font-extrabold uppercase text-[#1d2432]">
                      {selectedCorridor.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCorridor(null)}
                    className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-600">{selectedCorridor.characteristic}</p>
                <div className="mt-2 rounded-lg border border-[#e3d8c4] bg-[#f7f0e2] px-2.5 py-1.5 text-[11px]">
                  <span className="font-bold text-[#1d2432]">Perkiraan Lancar:</span>{' '}
                  {activeCorridorSnapshot.estimated_clear_at}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Popup Detail Destinasi */}
          <AnimatePresence>
            {activeDest && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="absolute bottom-16 left-3 z-20 max-w-xs rounded-xl border border-[#d6c9b2] bg-[#fffcf7]/96 p-3 shadow-md backdrop-blur-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#ea580c]" />
                    <span className="font-display text-xs font-extrabold text-[#1d2432]">{activeDest.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectDest(null)}
                    className="cursor-pointer rounded p-0.5 text-slate-400 hover:bg-slate-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-slate-600">{activeDest.desc}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Popup Otak AI Kendaraan */}
          <AnimatePresence>
            {selectedVehicle && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="absolute bottom-16 right-3 z-20 w-64 rounded-xl border border-[#d6c9b2] bg-[#fffcf7]/96 p-3 shadow-md backdrop-blur-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[9.5px] font-bold text-[#0f766e]">
                      OTAK KENDARAAN 3D
                    </span>
                    <h4 className="mt-1 text-xs font-bold text-[#1d2432]">
                      {selectedVehicle.label} • {selectedVehicle.variantLabel}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedVehicle(null)}
                    className="cursor-pointer rounded p-0.5 text-slate-400 hover:bg-slate-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-slate-600">
                  <strong>Tujuan:</strong> {selectedVehicle.goal}
                </p>
                <p className="font-mono-num text-[10px] text-slate-500">
                  Laju: {selectedVehicle.speedKmh} km/j • {selectedVehicle.stateLabel}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Floating Bottom-Center Viewport Toolbar Pill (ala Learn Arduino) */}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-center gap-2">
            <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-xl border border-[#d6c9b2] bg-[#fffcf7]/96 px-2 py-1 shadow-[0_8px_24px_rgba(29,36,50,0.1)] backdrop-blur-md">
              <Eye className="ml-1 mr-0.5 h-3.5 w-3.5 text-slate-400" />
              {CAMERA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePreset({ ...p })}
                  className={`cursor-pointer rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                    activePreset.id === p.id
                      ? 'bg-[#1d2432] text-white'
                      : 'text-slate-600 hover:bg-[#f2e8d6]'
                  }`}
                >
                  {p.label}
                </button>
              ))}

              <span className="mx-0.5 h-4 w-px bg-[#e0d4be]" />

              <button
                type="button"
                onClick={() => onToggleCallouts()}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                  showCallouts
                    ? 'bg-[#d8f1ee] text-[#0f766e]'
                    : 'text-slate-600 hover:bg-[#f2e8d6]'
                }`}
                title="Tampilkan / sembunyikan callout garis putus-putus"
              >
                <Tag className="h-3 w-3" />
                Callout
              </button>

              <button
                type="button"
                onClick={() => toggleAlternativeRoute('all')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                  altRouteMode !== 'none'
                    ? 'bg-[#0d9488] text-white'
                    : 'text-slate-600 hover:bg-[#f2e8d6]'
                }`}
                title="Sorot 3 jalur bypass alternatif (Utara, Selatan, Cilember)"
              >
                <Navigation className="h-3 w-3" />
                3 Bypass
              </button>

              <button
                type="button"
                onClick={() => setActivePreset({ ...CAMERA_PRESETS[0] })}
                className="cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-[#f2e8d6] hover:text-[#1d2432]"
                title="Reset kamera"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <span className="mx-0.5 hidden h-4 w-px bg-[#e0d4be] sm:inline-block" />

              <div className="hidden items-center gap-1.5 px-1 sm:flex">
                <span className="text-[10px] font-bold text-slate-500">Jam WIB:</span>
                <span className="font-mono-num text-[10px] font-bold text-slate-400">00</span>
                <input
                  type="range"
                  min={0}
                  max={23}
                  step={1}
                  aria-label="Pilih jam simulasi WIB"
                  value={selectedHour}
                  onChange={(e) => {
                    if (isPlaying) onTogglePlay(false);
                    setSimStage('auto');
                    onResetSurge();
                    onChangeHour(Number(e.target.value));
                  }}
                  className="time-slider w-20 md:w-28"
                />
                <span className="font-mono-num text-[10px] font-bold text-slate-400">23</span>
              </div>
            </div>

            <div className="pointer-events-auto hidden items-center gap-1 rounded-xl border border-[#d6c9b2] bg-[#fffcf7]/96 px-2.5 py-1.5 text-[10.5px] font-bold text-[#1d2432] shadow-xs md:inline-flex">
              {oneWay.direction === 'UP' ? (
                <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600" />
              ) : oneWay.direction === 'DOWN' ? (
                <ArrowDownLeft className="h-3.5 w-3.5 text-rose-600" />
              ) : (
                <ArrowLeftRight className="h-3.5 w-3.5 text-amber-600" />
              )}
              <span>{oneWay.label}</span>
            </div>
          </div>
        </section>

        {/* KANAN: Tabbed Inspector Panel + Uji Parameter Arus */}
        <div className="h-[340px] w-full shrink-0 lg:h-full lg:w-[350px]">
          <CartoonInspectorPanel
            selectedHour={selectedHour}
            gadogCount={segmentSnapshots[0]?.vehicleCountPerMin || 28}
            prediction={congestionPrediction}
            segmentSnapshots={segmentSnapshots}
            sentulTravelMin={sentulSnapshot.total_travel_min}
            cikopoTravelMin={cikopoSnapshot.total_travel_min}
            hankamTravelMin={hankamSnapshot.total_travel_min}
            altRouteMode={altRouteMode}
            onSelectBypass={(mode) => toggleAlternativeRoute(mode)}
            partnerCafe={partnerCafe}
            isPlaying={isPlaying}
            onTogglePlay={() => onTogglePlay((p) => !p)}
            simSpeed={simSpeed}
            onCycleSpeed={() => setSimSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}
            simIsWeekend={simIsWeekend}
            onToggleWeekend={onToggleSimWeekend}
            isSurgeActive={isSurgeActive}
            onToggleSurge={onToggleSurge}
            onResetSurge={onResetSurge}
            oneWay={oneWay}
          />
        </div>
      </div>

      {/* BAWAH: Strip Skenario Simulasi Horizontal Kartunis */}
      <ScenarioStrip
        selectedHour={selectedHour}
        altRouteMode={altRouteMode}
        onSelectScenario={handleSelectScenarioCard}
      />
    </div>
  );
}

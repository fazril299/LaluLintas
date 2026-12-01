import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Compass,
  RotateCcw,
  Play,
  Pause,
  Flame,
  Sparkles,
  Tag,
  CloudRain,
  Sun,
  Cloud,
  Activity,
} from 'lucide-react';
import { CORRIDORS, getTrafficSnapshot, WEATHER_FORECASTS } from './data/puncakData';
import { getCisaruaSegmentSnapshots } from './utils/trafficPrediction';

const SimulationPage = lazy(() => import('./pages/SimulationPage'));

export default function App() {
  const [simHour, setSimHour] = useState(6);
  const [simIsWeekend, setSimIsWeekend] = useState(true);
  const [isSurgeActive, setIsSurgeActive] = useState(false);
  const [surgeOffset, setSurgeOffset] = useState(0);
  const [showAiDrawer, setShowAiDrawer] = useState(false);
  const [showCallouts, setShowCallouts] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  // Simulasi lonjakan kendaraan dipercepat (+6 kend/mnt setiap 450ms)
  useEffect(() => {
    if (!isSurgeActive) return;
    const timer = setInterval(() => {
      setSurgeOffset((prev) => Math.min(62, prev + 6));
    }, 450);
    return () => clearInterval(timer);
  }, [isSurgeActive]);

  const simWeather = WEATHER_FORECASTS[simHour] || WEATHER_FORECASTS[10];

  const simSegmentSnapshots = useMemo(
    () =>
      getCisaruaSegmentSnapshots(simHour, surgeOffset, {
        isWeekend: simIsWeekend,
      }),
    [simHour, surgeOffset, simIsWeekend]
  );

  const simCorridorSnapshots = useMemo(() => {
    const map = {};
    CORRIDORS.forEach((c) => {
      const base = getTrafficSnapshot(c.id, simHour, {
        isWeekend: simIsWeekend,
        liveWeather: simWeather,
      });
      if (c.id === 1) {
        const worstSeg = simSegmentSnapshots.some((s) => s.density_level === 'Macet')
          ? 'Macet'
          : simSegmentSnapshots.some((s) => s.density_level === 'Padat')
            ? 'Padat'
            : 'Lancar';
        map[c.id] = {
          ...base,
          density_level: worstSeg,
          vehicle_count_per_min: simSegmentSnapshots[0]?.vehicleCountPerMin || base.vehicle_count_per_min,
        };
      } else {
        map[c.id] = base;
      }
    });
    return map;
  }, [simHour, simIsWeekend, simWeather, surgeOffset, simSegmentSnapshots]);

  const gadogSnapshot = simCorridorSnapshots[1];
  const gadogCount = gadogSnapshot.vehicle_count_per_min;
  const progressPct = Math.min(100, Math.round((gadogCount / 68) * 100));

  const statusTone =
    gadogSnapshot.density_level === 'Macet'
      ? 'text-rose-700'
      : gadogSnapshot.density_level === 'Padat'
        ? 'text-amber-800'
        : 'text-[#0f766e]';

  return (
    <div className="comic-blueprint-bg flex h-screen w-screen overflow-hidden text-[#1d2432]">
      {/* LEFT VERTICAL ICON RAIL (ala Learn Arduino) */}
      <aside className="flex w-12 shrink-0 flex-col items-center justify-between border-r border-[#dfd3be] bg-[#f6eddd]/90 py-3">
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setIsSurgeActive(false);
              setSurgeOffset(0);
              setSimHour(6);
              setResetSignal((n) => n + 1);
            }}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#d6c9b2] bg-white text-slate-600 shadow-xs transition hover:border-[#1d2432] hover:text-[#1d2432]"
            title="Reset Simulasi ke Awal (06.00 WIB)"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border shadow-xs transition ${
              isPlaying
                ? 'border-[#0d9488] bg-[#0d9488] text-white'
                : 'border-[#d6c9b2] bg-[#fffcf7] text-[#1d2432] hover:border-[#0d9488]'
            }`}
            title={isPlaying ? 'Jeda simulasi dipercepat' : 'Putar simulasi dipercepat'}
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isSurgeActive) setSurgeOffset((s) => Math.max(10, s));
              setIsSurgeActive((prev) => !prev);
            }}
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border shadow-xs transition ${
              isSurgeActive
                ? 'border-rose-500 bg-rose-600 text-white'
                : 'border-[#d6c9b2] bg-[#fffcf7] text-[#1d2432] hover:border-amber-500'
            }`}
            title="Uji Lonjakan Cepat menuju Macet"
          >
            <Flame className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowAiDrawer((v) => !v)}
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border shadow-xs transition ${
              showAiDrawer
                ? 'border-[#1d2432] bg-[#1d2432] text-white'
                : 'border-[#d6c9b2] bg-[#fffcf7] text-[#1d2432] hover:border-[#ea580c]'
            }`}
            title="Buka Asisten AI Skenario"
          >
            <Sparkles className="h-4 w-4 text-[#ea580c]" />
          </button>

          <button
            type="button"
            onClick={() => setShowCallouts((v) => !v)}
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border shadow-xs transition ${
              showCallouts
                ? 'border-[#0d9488] bg-[#d8f1ee] text-[#0f766e]'
                : 'border-[#d6c9b2] bg-[#fffcf7] text-slate-500'
            }`}
            title="Toggle Callout 3D Garis Putus-putus"
          >
            <Tag className="h-4 w-4" />
          </button>
        </div>

        <div className="hidden select-none flex-col items-center gap-1 pb-2 text-[9px] font-bold tracking-widest text-slate-400 sm:flex">
          <span style={{ writingMode: 'vertical-rl' }} className="rotate-180 uppercase">
            CISARUA 3D
          </span>
        </div>
      </aside>

      {/* MAIN SHELL */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* TOP HEADER (Gaya BELAJAR ARDUINO) */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 px-4 py-2.5 lg:px-5">
          {/* Top-Left Brand Title */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#1d2432] bg-[#1d2432] text-white shadow-xs">
              <Compass className="h-5 w-5 text-[#2dd4bf]" strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="font-display text-lg font-extrabold uppercase tracking-[0.14em] text-[#1d2432] sm:text-xl">
                PUNCAKPINTAR
              </h1>
              <p className="font-mono-num text-[9.5px] font-semibold uppercase tracking-[0.26em] text-slate-500">
                JELAJAHI · SIMULASI · SOLUSI
              </p>
            </div>
          </div>

          {/* Top-Right Telemetry & Status Box */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-3 rounded-xl border border-[#d6c9b2] bg-[#fffcf7]/96 px-3.5 py-1.5 shadow-[0_6px_18px_rgba(29,36,50,0.06)]">
              <Activity className={`h-4 w-4 shrink-0 ${statusTone}`} />
              <div>
                <div className="flex items-center justify-between gap-3 text-[10px] font-extrabold uppercase tracking-wider text-[#1d2432]">
                  <span>ARUS GADOG</span>
                  <span className={`font-mono-num ${statusTone}`}>
                    {gadogCount}/68 ({gadogSnapshot.density_level})
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-full bg-[#e6dac4]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      gadogSnapshot.density_level === 'Macet'
                        ? 'bg-rose-500'
                        : gadogSnapshot.density_level === 'Padat'
                          ? 'bg-amber-500'
                          : 'bg-[#0d9488]'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <span className="h-7 w-px bg-[#e3d8c4]" />

              <div className="text-right font-mono-num">
                <div className="text-[10.5px] font-bold text-[#1d2432]">
                  {simIsWeekend ? 'AKHIR PEKAN' : 'HARI KERJA'}
                </div>
                <div className="text-[11px] font-extrabold text-[#0f766e]">
                  {String(simHour).padStart(2, '0')}.00 WIB
                </div>
              </div>
            </div>

            <div className="hidden items-center gap-1.5 rounded-xl border border-[#d6c9b2] bg-[#fffcf7]/96 px-3 py-2 text-[11px] font-bold text-[#1d2432] shadow-xs md:inline-flex">
              {simWeather.rain_probability >= 50 ? (
                <CloudRain className="h-3.5 w-3.5 text-sky-600" />
              ) : simWeather.rain_probability >= 25 ? (
                <Cloud className="h-3.5 w-3.5 text-slate-500" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-amber-500" />
              )}
              <span>{simWeather.condition}</span>
              <span className="font-mono-num text-slate-500">{simWeather.tempC}°C</span>
            </div>
          </div>
        </header>

        {/* WORKSPACE */}
        <main className="min-h-0 flex-1">
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center">
                <div className="rounded-xl border border-[#d6c9b2] bg-[#fffcf7] px-5 py-3 text-xs font-bold text-[#1d2432] shadow-sm">
                  MEMUAT SIMULASI KARTUNIS...
                </div>
              </div>
            }
          >
            <SimulationPage
              simHour={simHour}
              onChangeSimHour={setSimHour}
              simIsWeekend={simIsWeekend}
              onToggleSimWeekend={() => setSimIsWeekend((w) => !w)}
              weather={simWeather}
              segmentSnapshots={simSegmentSnapshots}
              snapshotsByCorridor={simCorridorSnapshots}
              isSurgeActive={isSurgeActive}
              onToggleSurge={() => {
                if (!isSurgeActive) setSurgeOffset((s) => Math.max(10, s));
                setIsSurgeActive((prev) => !prev);
              }}
              onResetSurge={() => {
                setIsSurgeActive(false);
                setSurgeOffset(0);
              }}
              showAiDrawer={showAiDrawer}
              onCloseAiDrawer={() => setShowAiDrawer(false)}
              showCallouts={showCallouts}
              onToggleCallouts={() => setShowCallouts((v) => !v)}
              isPlaying={isPlaying}
              onTogglePlay={setIsPlaying}
              resetSignal={resetSignal}
            />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

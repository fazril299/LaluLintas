import React, { useState } from 'react';
import {
  Play,
  Pause,
  Flame,
  RotateCcw,
  Gauge,
  Clock,
  ShieldCheck,
  Navigation,
  Coffee,
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  FastForward,
  Calendar,
} from 'lucide-react';
import { SIDE_JUNCTIONS } from '../data/puncakData';

const TABS = [
  { id: 'ringkasan', label: 'RINGKASAN' },
  { id: 'penyebab', label: 'PENYEBAB' },
  { id: 'cegah', label: 'CEGAH' },
  { id: 'solusi', label: 'SOLUSI' },
];

export default function CartoonInspectorPanel({
  selectedHour,
  gadogCount,
  prediction,
  segmentSnapshots,
  sentulTravelMin,
  cikopoTravelMin,
  hankamTravelMin,
  altRouteMode,
  onSelectBypass,
  partnerCafe,
  isPlaying,
  onTogglePlay,
  simSpeed,
  onCycleSpeed,
  simIsWeekend,
  onToggleWeekend,
  isSurgeActive,
  onToggleSurge,
  onResetSurge,
  oneWay,
}) {
  const [activeTab, setActiveTab] = useState('ringkasan');

  const isMacet = prediction.status === 'MACET';
  const isPadat = prediction.status === 'PADAT_NAIK' || prediction.status === 'PADAT_STABIL';
  const barPercent = Math.min(100, Math.round((gadogCount / prediction.jamThresholdPerMin) * 100));

  return (
    <aside className="pointer-events-auto flex h-full w-full flex-col gap-2.5">
      {/* TOP CARD: Tabbed Inspector (RINGKASAN | PENYEBAB | CEGAH | SOLUSI) */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#d6c9b2] bg-[#fffcf7]/96 shadow-[0_10px_28px_rgba(29,36,50,0.08)] backdrop-blur-md">
        {/* Underline Tabs */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#e5dac6] px-3 pt-1">
          <div className="flex items-center gap-3.5 overflow-x-auto">
            {TABS.map((tab) => {
              const isAct = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative shrink-0 cursor-pointer py-2 text-[10.5px] font-bold tracking-wider transition ${
                    isAct ? 'text-[#1d2432]' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  {tab.label}
                  {isAct && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-[#1d2432]" />
                  )}
                </button>
              );
            })}
          </div>
          <span className="font-mono-num text-[10px] font-bold text-slate-400">
            {String(selectedHour).padStart(2, '0')}.00 WIB
          </span>
        </div>

        {/* Tab Body dengan scrollbar terlihat rapi */}
        <div
          className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3 text-[#1d2432]"
          style={{ scrollbarGutter: 'stable' }}
        >
          {activeTab === 'ringkasan' && (
            <>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#1d2432]">
                  KONDISI JALUR CISARUA
                </h2>
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono-num text-[10px] font-bold ${
                    isMacet
                      ? 'border-rose-300 bg-rose-50 text-rose-700'
                      : isPadat
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : 'border-teal-300 bg-teal-50 text-teal-800'
                  }`}
                >
                  {isMacet ? 'MACET' : isPadat ? 'PADAT' : 'LANCAR'}
                </span>
              </div>

              <p className="text-[11.5px] leading-snug text-slate-600">
                {prediction.whySmooth ? prediction.whySmooth : prediction.detail}
              </p>

              {/* Capacity Meter */}
              <div className="rounded-lg border border-[#e3d8c4] bg-[#f7f0e2] p-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    <Gauge className="h-3.5 w-3.5 text-[#0d9488]" />
                    Beban Jalan (Ambang Macet {prediction.jamThresholdPerMin})
                  </span>
                  <span className="font-mono-num">
                    {gadogCount} / {prediction.jamThresholdPerMin}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#e3d8c4]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isMacet ? 'bg-rose-500' : isPadat ? 'bg-amber-500' : 'bg-[#0d9488]'
                    }`}
                    style={{ width: `${barPercent}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                  <span>Batas aman: ≤{prediction.capacityPerMin} kend/mnt</span>
                  <span className="font-semibold text-[#1d2432]">
                    {isMacet
                      ? `Over +${prediction.excessOverCapacity} kend/mnt`
                      : `Sisa +${prediction.remainingBeforeMacet} sebelum macet`}
                  </span>
                </div>
              </div>

              {/* Kapan Macet & Kapan Berakhir (Bahasa Manusiawi) */}
              <div className="grid grid-cols-2 gap-1.5">
                <div className="rounded-lg border border-[#e3d8c4] bg-white p-2">
                  <div className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                    <Clock className="h-3 w-3 text-[#ea580c]" />
                    Mulai Macet
                  </div>
                  <p className="mt-0.5 text-[11px] font-bold text-[#1d2432] leading-snug">
                    {prediction.macetStartLabel}
                  </p>
                </div>
                <div className="rounded-lg border border-[#e3d8c4] bg-white p-2">
                  <div className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    Selesai / Terurai
                  </div>
                  <p className="mt-0.5 text-[11px] font-bold text-emerald-700 leading-snug">
                    {prediction.macetEndLabel}
                  </p>
                </div>
              </div>

              {/* 3 Segmen Utama */}
              <div className="grid grid-cols-3 gap-1.5">
                {segmentSnapshots.map((seg) => {
                  const dot =
                    seg.density_level === 'Macet'
                      ? 'bg-rose-500'
                      : seg.density_level === 'Padat'
                        ? 'bg-amber-500'
                        : 'bg-[#0d9488]';
                  const name =
                    seg.id === 'gadog'
                      ? 'GADOG'
                      : seg.id === 'pasarcisarua'
                        ? 'PS. CISARUA'
                        : 'PUNCAK PASS';
                  return (
                    <div
                      key={seg.id}
                      className="rounded-lg border border-[#e3d8c4] bg-[#faf4e8] px-2 py-1.5 text-center"
                    >
                      <div className="flex items-center justify-center gap-1 text-[9px] font-extrabold tracking-wide">
                        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                        {name}
                      </div>
                      <p className="mt-0.5 font-mono-num text-[10px] font-semibold text-slate-600">
                        {seg.vehicleCountPerMin} kend/mnt
                      </p>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'penyebab' && (
            <div className="space-y-2">
              <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#1d2432]">
                {prediction.whySmooth ? 'KENAPA ARUS BISA LANCAR?' : 'ALASAN TERJADINYA MACET'}
              </h2>
              {prediction.whySmooth ? (
                <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-2.5 text-[11.5px] leading-relaxed text-teal-950">
                  {prediction.whySmooth}
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {prediction.jamReasons.map((reason, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 rounded-lg border border-rose-200/80 bg-rose-50/60 p-2 text-[11px] leading-snug text-rose-950"
                    >
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div>
                <div className="mb-1.5 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#1d2432]">
                  <span className="inline-flex items-center gap-1">
                    <GitBranch className="h-3.5 w-3.5 text-[#0d9488]" />
                    Pertigaan & Penghubung Rawan Macet
                  </span>
                  <span className="text-[9.5px] font-semibold text-slate-400">Scroll ↓</span>
                </div>
                <div className="space-y-1.5">
                  {SIDE_JUNCTIONS.map((j) => {
                    const sevBadge =
                      j.severity === 'Sangat Tinggi'
                        ? 'bg-rose-100 text-rose-800 border-rose-200'
                        : j.severity === 'Tinggi'
                          ? 'bg-amber-100 text-amber-900 border-amber-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200';
                    return (
                      <div
                        key={j.id}
                        className="rounded-lg border border-[#e3d8c4] bg-[#faf4e8] p-2 text-[10.5px]"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-bold text-[#1d2432]">{j.shortName}</span>
                          <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-bold ${sevBadge}`}>
                            {j.severity}
                          </span>
                        </div>
                        <p className="mt-0.5 leading-snug text-slate-600">{j.cause}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'cegah' && (
            <div className="space-y-2">
              <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#1d2432]">
                CARA CEGAH SEBELUM MACET
              </h2>
              <p className="text-[11px] text-slate-600">
                Saat arus diprediksi naik mendekati <strong>68 kend/mnt</strong>, lakukan pencegahan berikut:
              </p>
              <ul className="space-y-1.5">
                {prediction.preventionSteps.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg border border-amber-200/90 bg-amber-50/60 p-2 text-[11px] leading-snug text-amber-950"
                  >
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
              <div className="rounded-lg border border-[#e3d8c4] bg-[#f7f0e2] p-2 text-[10.5px] text-slate-600">
                <strong>Aturan One-Way:</strong> {oneWay.label} — {oneWay.notes}
              </div>
            </div>
          )}

          {activeTab === 'solusi' && (
            <div className="space-y-2">
              <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#1d2432]">
                SOLUSI PENANGANAN (3 JALUR BYPASS)
              </h2>

              <div className="space-y-1">
                {[
                  { id: 'sentul', label: 'Bypass Utara: Sentul – Bukit Pelangi', min: sentulTravelMin },
                  { id: 'cikopo', label: 'Bypass Selatan: Cikopo Sel. – Alt Cisarua', min: cikopoTravelMin },
                  { id: 'hankam', label: 'Lingkar Utara: Adhijaksa – Cilember – Hankam', min: hankamTravelMin },
                  { id: 'all', label: 'Aktifkan Semua 3 Bypass Sekaligus', min: null },
                ].map((opt) => {
                  const isAct = altRouteMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectBypass(opt.id)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[10.5px] font-bold transition ${
                        isAct
                          ? 'border-[#0d9488] bg-[#0d9488] text-white'
                          : 'border-[#d6c9b2] bg-[#faf4e8] text-[#1d2432] hover:border-[#0d9488]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Navigation className="h-3 w-3 shrink-0" />
                        {opt.label}
                      </span>
                      {opt.min !== null && (
                        <span className="shrink-0 font-mono-num text-[10px]">{opt.min} mnt</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {partnerCafe && (
                <div className="rounded-lg border border-[#e3d8c4] bg-[#f7f0e2] p-2 text-[10.5px] text-[#1d2432]">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Coffee className="h-3.5 w-3.5 text-[#ea580c]" />
                    Tempat Singgah: {partnerCafe.name}
                  </div>
                  <p className="mt-0.5 text-slate-600">
                    Tunda perjalanan hingga {prediction.macetEndLabel}. {partnerCafe.partner_promo}.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM CARD: KONTROL SIMULASI CEPAT (Jelas, Interaktif, Tanpa Kode Teknis) */}
      <div className="shrink-0 overflow-hidden rounded-xl border border-[#d6c9b2] bg-[#fffcf7]/96 shadow-[0_10px_28px_rgba(29,36,50,0.08)] backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-[#e5dac6] px-3 py-2">
          <span className="font-display text-[11px] font-extrabold uppercase tracking-wider text-[#1d2432]">
            KONTROL SIMULASI
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={isSurgeActive ? onResetSurge : onToggleSurge}
              title={isSurgeActive ? 'Matikan & reset lonjakan arus' : 'Simulasi lonjakan +6 kend/mnt otomatis menuju macet'}
              className={`flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[10.5px] font-bold transition ${
                isSurgeActive
                  ? 'border-rose-500 bg-rose-600 text-white'
                  : 'border-[#d6c9b2] bg-white text-[#1d2432] hover:bg-amber-50'
              }`}
            >
              {isSurgeActive ? <RotateCcw className="h-3 w-3" /> : <Flame className="h-3 w-3 text-[#ea580c]" />}
              {isSurgeActive ? 'Reset Lonjakan' : 'Uji Lonjakan'}
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className="flex h-7 cursor-pointer items-center gap-1 rounded-lg bg-[#1d2432] px-2.5 text-[10.5px] font-bold text-white transition hover:bg-[#0d9488]"
            >
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
            </button>
          </div>
        </div>

        {/* Clean Human-Readable Controls */}
        <div className="space-y-2 bg-[#f7f0e2] px-3 py-2.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
              <FastForward className="h-3.5 w-3.5 text-[#0d9488]" />
              Kecepatan Simulasi
            </span>
            <button
              type="button"
              onClick={onCycleSpeed}
              className="cursor-pointer rounded-lg border border-[#d6c9b2] bg-white px-2.5 py-1 font-mono-num text-[10.5px] font-bold text-[#1d2432] shadow-2xs transition hover:border-[#0d9488]"
            >
              {simSpeed}x Dipercepat
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
              <Calendar className="h-3.5 w-3.5 text-[#0d9488]" />
              Tipe Hari
            </span>
            <div className="inline-flex rounded-lg border border-[#d6c9b2] bg-white p-0.5">
              <button
                type="button"
                onClick={() => {
                  if (!simIsWeekend) onToggleWeekend();
                }}
                className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                  simIsWeekend ? 'bg-[#1d2432] text-white' : 'text-slate-500 hover:text-[#1d2432]'
                }`}
              >
                Akhir Pekan
              </button>
              <button
                type="button"
                onClick={() => {
                  if (simIsWeekend) onToggleWeekend();
                }}
                className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                  !simIsWeekend ? 'bg-[#1d2432] text-white' : 'text-slate-500 hover:text-[#1d2432]'
                }`}
              >
                Hari Kerja
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

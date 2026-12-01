import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Navigation,
  Coffee,
  ChevronDown,
  ChevronUp,
  Gauge,
} from 'lucide-react';

export default function SimulationInsightCard({
  selectedHour,
  gadogCount,
  prediction,
  sentulTravelMin,
  altRouteMode,
  onToggleAltSentul,
  partnerCafe,
}) {
  const [collapsed, setCollapsed] = useState(false);

  const isMacet = prediction.status === 'MACET';
  const isPadat = prediction.status === 'PADAT_NAIK' || prediction.status === 'PADAT_STABIL';
  const isRising = prediction.status === 'LANCAR_NAIK';

  const headerTone = isMacet
    ? 'border-rose-200 bg-rose-50/90 text-rose-800'
    : isPadat || isRising
      ? 'border-amber-200 bg-amber-50/90 text-amber-900'
      : 'border-emerald-200 bg-emerald-50/90 text-emerald-800';

  const barPercent = Math.min(100, Math.round((gadogCount / prediction.jamThresholdPerMin) * 100));
  const barColor = isMacet ? 'bg-rose-500' : isPadat ? 'bg-amber-500' : 'bg-emerald-500';

  return (
    <div className="pointer-events-auto w-[340px] max-w-[calc(100vw-2rem)] rounded-3xl border border-[#e3d9c8] bg-[#fffcf7]/95 p-3.5 shadow-[0_14px_36px_rgba(24,33,61,0.1)] backdrop-blur-xl">
      {/* Header Status */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${headerTone}`}>
            {isMacet ? (
              <AlertTriangle className="h-3 w-3" />
            ) : isPadat || isRising ? (
              <Clock className="h-3 w-3" />
            ) : (
              <CheckCircle2 className="h-3 w-3" />
            )}
            {isMacet ? 'Macet Terjadi' : isPadat ? 'Padat / Kritis' : isRising ? 'Lancar (Menuju Padat)' : 'Lancar Stabil'}
          </span>
          <span className="font-mono-num text-[11px] font-bold text-slate-500">
            {String(selectedHour).padStart(2, '0')}.00 WIB
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="cursor-pointer rounded-full p-1 text-slate-500 hover:bg-[#f2ece1]"
          title={collapsed ? 'Tampilkan detail analisis' : 'Perkecil panel analisis'}
        >
          {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>
      </div>

      {!collapsed && (
        <div className="mt-2.5 max-h-[54vh] space-y-2.5 overflow-y-auto pr-0.5">
          {/* 1. Kapasitas Masuk vs Ambang Macet */}
          <div className="rounded-2xl border border-[#ece4d5] bg-[#f8f4ec] p-2.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#18213d]">
              <span className="inline-flex items-center gap-1">
                <Gauge className="h-3.5 w-3.5 text-[#ea580c]" />
                Kapasitas Jalan
              </span>
              <span className="font-mono-num">
                {gadogCount} / {prediction.jamThresholdPerMin} kend/mnt
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#e6decb]">
              <div className={`h-full rounded-full transition-all duration-300 ${barColor}`} style={{ width: `${barPercent}%` }} />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-600">
              <span>Batas aman: ≤{prediction.capacityPerMin} kend/mnt</span>
              <span className="font-semibold">
                {isMacet
                  ? `Lebih +${prediction.excessOverCapacity}/mnt`
                  : `Sisa +${prediction.remainingBeforeMacet}/mnt`}
              </span>
            </div>
          </div>

          {/* 2. Jam Mulai & Berakhir Macet */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-2xl border border-[#ece4d5] bg-white p-2">
              <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Mulai Macet</p>
              <p className="mt-0.5 text-[11px] font-bold text-[#18213d] leading-snug">
                {prediction.macetStartLabel}
              </p>
            </div>
            <div className="rounded-2xl border border-[#ece4d5] bg-white p-2">
              <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Berakhir / Lancar</p>
              <p className="mt-0.5 text-[11px] font-bold text-emerald-700 leading-snug">
                {prediction.macetEndLabel}
              </p>
            </div>
          </div>

          {/* 3. Kenapa Bisa Lancar ATAU Alasan Macet */}
          {prediction.whySmooth ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/75 p-2.5">
              <p className="text-[11px] font-bold text-emerald-900">Kenapa Bisa Lancar?</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-800">{prediction.whySmooth}</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/75 p-2.5">
              <p className="text-[11px] font-bold text-rose-900">Alasan Terjadi Macet:</p>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-[10.5px] leading-snug text-rose-800">
                {prediction.jamReasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {/* 4. Cara Mencegah Jika Diprediksi Bakal Macet */}
          {prediction.preventionSteps?.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/75 p-2.5">
              <div className="flex items-center gap-1 text-[11px] font-bold text-amber-900">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-700" />
                {isMacet ? 'Pencegahan Dini (Agar Tidak Terulang):' : 'Cara Cegah Sebelum Macet:'}
              </div>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-[10.5px] leading-snug text-amber-900">
                {prediction.preventionSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>
          )}

          {/* 5. Solusi Jika Sudah Terjadi Macet */}
          {(isMacet || isPadat) && (
            <div className="space-y-1.5 rounded-2xl border border-cyan-200 bg-cyan-50/70 p-2.5">
              <p className="text-[11px] font-bold text-cyan-950">Solusi Penanganan Sekarang:</p>
              <button
                type="button"
                onClick={onToggleAltSentul}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-[11px] font-bold transition ${
                  altRouteMode === 'sentul'
                    ? 'border-cyan-600 bg-cyan-600 text-white'
                    : 'border-cyan-200 bg-white text-cyan-900 hover:bg-cyan-100/70'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Navigation className="h-3.5 w-3.5" />
                  Bypass Alt Sentul–Bukit Pelangi
                </span>
                <span className="font-mono-num text-[10px]">{sentulTravelMin} mnt</span>
              </button>

              {partnerCafe && (
                <div className="rounded-xl border border-amber-200/80 bg-white/90 px-2.5 py-2 text-[10.5px] text-amber-900">
                  <div className="flex items-center gap-1 font-bold">
                    <Coffee className="h-3 w-3 text-amber-600" />
                    Singgah Cerdas: {partnerCafe.name}
                  </div>
                  <p className="mt-0.5 opacity-90">
                    Tunda perjalanan hingga {prediction.macetEndLabel}. {partnerCafe.partner_promo}.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

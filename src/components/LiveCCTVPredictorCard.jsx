import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Activity,
  Flame,
  RotateCcw,
} from 'lucide-react';

export default function LiveCCTVPredictorCard({
  segmentSnapshots,
  prediction,
  isSurgeActive,
  onToggleSurge,
  onResetSurge,
  dataSourceLabel,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const canvasRef = useRef(null);

  const gadogSeg = segmentSnapshots[0] || { vehicleCountPerMin: 28, density_level: 'Lancar' };

  const badgeColors =
    gadogSeg.density_level === 'Macet'
      ? { pill: 'bg-rose-50 text-rose-700 border-rose-200', box: '#f43f5e' }
      : gadogSeg.density_level === 'Padat'
        ? { pill: 'bg-amber-50 text-amber-800 border-amber-200', box: '#f59e0b' }
        : { pill: 'bg-emerald-50 text-emerald-700 border-emerald-200', box: '#10b981' };

  // Animasi feed CCTV AI YOLOv8 + ByteTrack di Simpang Gadog
  useEffect(() => {
    if (collapsed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const vCount =
      gadogSeg.density_level === 'Macet' ? 12 : gadogSeg.density_level === 'Padat' ? 7 : 4;
    const speedBase =
      gadogSeg.density_level === 'Macet' ? 0.3 : gadogSeg.density_level === 'Padat' ? 0.85 : 1.75;

    const cars = Array.from({ length: vCount }, (_, i) => ({
      id: 201 + i * 2,
      lane: i % 2,
      progress: i / vCount,
      type: i % 5 === 0 ? 'Bus' : i % 3 === 0 ? 'Angkot' : 'Car',
    }));

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, w, h);

      // Perspektif jalan raya Simpang Gadog
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(w * 0.34, 0);
      ctx.lineTo(w * 0.66, 0);
      ctx.lineTo(w * 0.92, h);
      ctx.lineTo(w * 0.08, h);
      ctx.closePath();
      ctx.fill();

      // Marka jalan
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 0);
      ctx.lineTo(w * 0.5, h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Virtual Counting Line
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.16, h * 0.62);
      ctx.lineTo(w * 0.84, h * 0.62);
      ctx.stroke();

      cars.forEach((v) => {
        v.progress += 0.0024 * speedBase;
        if (v.progress > 1) v.progress = 0;

        const y = v.progress * h;
        const scale = 0.45 + v.progress * 0.72;
        const x = w * 0.5 + (v.lane === 0 ? -1 : 1) * (16 + v.progress * 44);
        const bw = (v.type === 'Bus' ? 28 : 20) * scale;
        const bh = (v.type === 'Bus' ? 18 : 13) * scale;

        ctx.fillStyle = '#334155';
        ctx.fillRect(x - bw / 2 + 2, y - bh / 2 + 2, bw - 4, bh - 4);

        ctx.strokeStyle = badgeColors.box;
        ctx.lineWidth = 1.3;
        ctx.strokeRect(x - bw / 2, y - bh / 2, bw, bh);

        if (scale > 0.7) {
          ctx.fillStyle = badgeColors.box;
          ctx.fillRect(x - bw / 2, y - bh / 2 - 9, bw + 12, 9);
          ctx.fillStyle = '#ffffff';
          ctx.font = '600 7.5px "JetBrains Mono", monospace';
          ctx.fillText(`#${v.id}`, x - bw / 2 + 2, y - bh / 2 - 1.5);
        }
      });

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [collapsed, gadogSeg.density_level, badgeColors.box]);

  const statusTone =
    prediction.status === 'MACET'
      ? 'border-rose-200 bg-rose-50/90 text-rose-900'
      : prediction.status === 'PADAT_NAIK' || prediction.status === 'LANCAR_NAIK'
        ? 'border-amber-200 bg-amber-50/90 text-amber-900'
        : 'border-emerald-200 bg-emerald-50/90 text-emerald-900';

  return (
    <div className="pointer-events-auto w-[310px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#e3d9c8] bg-[#fffcf7]/94 p-3 shadow-[0_12px_32px_rgba(24,33,61,0.1)] backdrop-blur-xl">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#18213d] text-white">
            <Camera className="h-3.5 w-3.5 text-[#fb923c]" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#18213d]">Simulasi CCTV & Prediksi</p>
            <p className="text-[9.5px] text-slate-500">{dataSourceLabel}</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <span className={`rounded-full border px-2 py-0.5 font-mono-num text-[10px] font-bold ${badgeColors.pill}`}>
            {gadogSeg.vehicleCountPerMin}/mnt
          </span>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="cursor-pointer rounded-full p-1 text-slate-500 hover:bg-[#f2ece1]"
            title={collapsed ? 'Perluas CCTV Simulasi' : 'Perkecil CCTV Simulasi'}
          >
            {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="mt-2.5 space-y-2.5">
          {/* Mini CCTV Feed */}
          <div className="relative overflow-hidden rounded-xl border border-[#e3d9c8] bg-slate-100">
            <canvas ref={canvasRef} width={286} height={68} className="block h-[66px] w-full object-cover" />
            <div className="absolute bottom-1 right-1.5 flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-semibold text-slate-700 backdrop-blur-sm">
              <Activity className="h-2.5 w-2.5 text-emerald-600" />
              Simulasi Hitung Mobil
            </div>
          </div>

          {/* 3 Segmen Koridor */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                3 Segmen Rute Cisarua
              </span>
              <span className="text-[10px] font-semibold text-slate-500">Batas Aman: 50/mnt</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {segmentSnapshots.map((seg) => {
                const dot =
                  seg.density_level === 'Macet'
                    ? 'bg-rose-500'
                    : seg.density_level === 'Padat'
                      ? 'bg-amber-500'
                      : 'bg-emerald-500';
                const shortName =
                  seg.id === 'gadog'
                    ? 'Gadog'
                    : seg.id === 'pasarcisarua'
                      ? 'Ps. Cisarua'
                      : 'Puncak Pass';
                return (
                  <div
                    key={seg.id}
                    className="rounded-xl border border-[#ece4d5] bg-[#f8f4ec] px-2 py-1 text-center"
                  >
                    <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-[#18213d]">
                      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                      {shortName}
                    </div>
                    <p className="text-[9.5px] font-medium text-slate-500">
                      {seg.density_level} ({seg.vehicleCountPerMin})
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Prediksi Cepat */}
          <div className={`rounded-xl border p-2 ${statusTone}`}>
            <div className="flex items-center gap-1 text-[10.5px] font-bold">
              <TrendingUp className="h-3.5 w-3.5 shrink-0" />
              {prediction.headline}
            </div>
            <p className="mt-0.5 text-[10.5px] font-semibold leading-snug">{prediction.etaLabel}</p>
          </div>

          {/* Tombol Uji Lonjakan Cepat (Simulasi Menuju Macet) */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleSurge}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-[10.5px] font-bold transition ${
                isSurgeActive
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'border border-[#d6cbb8] bg-white text-[#18213d] hover:bg-amber-50'
              }`}
            >
              <Flame className="h-3 w-3" />
              {isSurgeActive ? 'Lonjakan Cepat Aktif (+6/dtk)' : 'Uji Lonjakan Cepat (+Macet)'}
            </button>
            {isSurgeActive && (
              <button
                type="button"
                onClick={onResetSurge}
                className="cursor-pointer rounded-xl border border-[#d6cbb8] bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                title="Reset arus awal"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

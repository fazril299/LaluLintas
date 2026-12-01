import React, { useEffect, useRef } from 'react';
import { Camera, Activity } from 'lucide-react';

export default function CVMonitorCard({ snapshot, selectedHour }) {
  const canvasRef = useRef(null);

  const densityColor =
    snapshot.density_level === 'Macet'
      ? { badge: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500', box: '#f43f5e' }
      : snapshot.density_level === 'Padat'
        ? { badge: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', box: '#f59e0b' }
        : { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', box: '#10b981' };

  // Simulasi visual YOLOv8 + ByteTrack bounding box di atas sampel jalan Simpang Gadog
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const count = snapshot.density_level === 'Macet' ? 12 : snapshot.density_level === 'Padat' ? 8 : 4;
    const speedBase = snapshot.density_level === 'Macet' ? 0.35 : snapshot.density_level === 'Padat' ? 0.85 : 1.7;

    const vehicles = Array.from({ length: count }, (_, i) => ({
      id: 101 + i * 3,
      lane: i % 2,
      progress: (i / count) + Math.random() * 0.05,
      type: i % 5 === 0 ? 'Bus' : i % 3 === 0 ? 'MPV' : 'Car',
      conf: (0.87 + (i % 9) * 0.01).toFixed(2),
    }));

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Latar belakang CCTV siang/sore bergaya clean slate
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, w, h);

      // Perspektif jalan Simpang Gadog
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(w * 0.34, 0);
      ctx.lineTo(w * 0.66, 0);
      ctx.lineTo(w * 0.92, h);
      ctx.lineTo(w * 0.08, h);
      ctx.closePath();
      ctx.fill();

      // Garis marka tengah
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 0);
      ctx.lineTo(w * 0.5, h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Garis Virtual Counting Gate ByteTrack
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.16, h * 0.62);
      ctx.lineTo(w * 0.84, h * 0.62);
      ctx.stroke();

      ctx.fillStyle = '#0284c7';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillText('COUNTING LINE • GADOG GATE', w * 0.18, h * 0.58);

      // Update & gambar kendaraan + bounding box YOLO
      vehicles.forEach((v) => {
        v.progress += 0.0022 * speedBase;
        if (v.progress > 1) v.progress = 0;

        const y = v.progress * h;
        const scale = 0.45 + v.progress * 0.75;
        const laneOffset = v.lane === 0 ? -1 : 1;
        const x = w * 0.5 + laneOffset * (18 + v.progress * 56);

        const bw = (v.type === 'Bus' ? 30 : 22) * scale;
        const bh = (v.type === 'Bus' ? 20 : 15) * scale;

        // Siluet kendaraan
        ctx.fillStyle = '#334155';
        ctx.fillRect(x - bw / 2 + 2, y - bh / 2 + 2, bw - 4, bh - 4);

        // Bounding box YOLO
        ctx.strokeStyle = densityColor.box;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x - bw / 2, y - bh / 2, bw, bh);

        // Label tracking ID
        if (scale > 0.65) {
          ctx.fillStyle = densityColor.box;
          ctx.fillRect(x - bw / 2, y - bh / 2 - 10, bw + 14, 10);
          ctx.fillStyle = '#ffffff';
          ctx.font = '600 8px "JetBrains Mono", monospace';
          ctx.fillText(`#${v.id} ${v.type}`, x - bw / 2 + 2, y - bh / 2 - 2);
        }
      });

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [snapshot.density_level, densityColor.box]);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Camera className="h-3.5 w-3.5" strokeWidth={2} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900">
              CV Gadog Monitor <span className="font-normal text-slate-400">• YOLOv8</span>
            </p>
            <p className="text-[10px] text-slate-500">
              Simulasi Sampel Video Ciawi–Gadog ({String(selectedHour).padStart(2, '0')}.00 WIB)
            </p>
          </div>
        </div>

        <span className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${densityColor.badge}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${densityColor.dot} animate-pulse`} />
          <span className="font-mono-num">{snapshot.vehicle_count_per_min}</span>/mnt • {snapshot.density_level}
        </span>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
        <canvas ref={canvasRef} width={380} height={106} className="block h-[96px] w-full object-cover" />
        <div className="absolute bottom-1.5 right-2 flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-medium text-slate-700 backdrop-blur-md border border-slate-200/60">
          <Activity className="h-3 w-3 text-emerald-600" />
          ByteTrack Active
        </div>
      </div>
    </div>
  );
}

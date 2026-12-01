import React from 'react';

export const SIMULATION_SCENARIOS = [
  {
    id: 'pagi',
    number: '01',
    title: 'PAGI LANCAR',
    hour: 6,
    stage: 'normal',
    altSentul: false,
    presetId: 'overview',
  },
  {
    id: 'naik',
    number: '02',
    title: 'ARUS MENINGKAT',
    hour: 8,
    stage: 'auto',
    altSentul: false,
    presetId: 'gadog',
  },
  {
    id: 'macet',
    number: '03',
    title: 'MACET PUNCAK',
    hour: 10,
    stage: 'cause_jam',
    altSentul: false,
    presetId: 'cisarua',
  },
  {
    id: 'solusi',
    number: '04',
    title: '3 JALUR BYPASS',
    hour: 15,
    stage: 'solution',
    altSentul: true,
    presetId: 'overview',
  },
  {
    id: 'terurai',
    number: '05',
    title: 'SORE TERURAI',
    hour: 17,
    stage: 'auto',
    altSentul: false,
    presetId: 'overview',
  },
];

// Mini ilustrasi SVG kartunis bergaya technical-comic untuk tiap kartu skenario
function ScenarioThumb({ id }) {
  if (id === 'pagi') {
    return (
      <svg viewBox="0 0 48 48" className="h-10 w-10 shrink-0">
        <rect x="4" y="28" width="40" height="10" rx="3" fill="#10b981" stroke="#1d2432" strokeWidth="2" />
        <rect x="11" y="18" width="22" height="11" rx="3" fill="#fffcf7" stroke="#1d2432" strokeWidth="2" />
        <rect x="15" y="13" width="13" height="6" rx="2" fill="#93c5fd" stroke="#1d2432" strokeWidth="1.8" />
        <circle cx="16" cy="30" r="3" fill="#1d2432" />
        <circle cx="28" cy="30" r="3" fill="#1d2432" />
        <circle cx="38" cy="11" r="4" fill="#fbbf24" stroke="#1d2432" strokeWidth="1.8" />
      </svg>
    );
  }
  if (id === 'naik') {
    return (
      <svg viewBox="0 0 48 48" className="h-10 w-10 shrink-0">
        <rect x="4" y="30" width="40" height="8" rx="3" fill="#f59e0b" stroke="#1d2432" strokeWidth="2" />
        <rect x="7" y="21" width="15" height="9" rx="2.5" fill="#fb923c" stroke="#1d2432" strokeWidth="1.8" />
        <rect x="25" y="21" width="15" height="9" rx="2.5" fill="#fef08a" stroke="#1d2432" strokeWidth="1.8" />
        <path d="M12 15 L24 8 L36 15" fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'macet') {
    return (
      <svg viewBox="0 0 48 48" className="h-10 w-10 shrink-0">
        <rect x="4" y="30" width="40" height="9" rx="3" fill="#ef4444" stroke="#1d2432" strokeWidth="2" />
        <rect x="6" y="20" width="16" height="10" rx="2" fill="#f87171" stroke="#1d2432" strokeWidth="1.8" />
        <rect x="24" y="18" width="18" height="12" rx="2" fill="#fbbf24" stroke="#1d2432" strokeWidth="1.8" />
        <circle cx="24" cy="10" r="5" fill="#ef4444" stroke="#1d2432" strokeWidth="1.8" />
        <path d="M24 7.5 V10.5 M24 12.5 V13" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'solusi') {
    return (
      <svg viewBox="0 0 48 48" className="h-10 w-10 shrink-0">
        <path d="M8 36 C12 20, 26 26, 38 12" fill="none" stroke="#06b6d4" strokeWidth="5" strokeLinecap="round" />
        <path d="M8 36 C12 20, 26 26, 38 12" fill="none" stroke="#1d2432" strokeWidth="1.5" strokeDasharray="3 3" />
        <polygon points="39,10 31,11 36,18" fill="#0d9488" stroke="#1d2432" strokeWidth="1.5" />
        <polygon points="8,30 16,18 24,30" fill="#86efac" stroke="#1d2432" strokeWidth="1.8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className="h-10 w-10 shrink-0">
      <polygon points="6,35 19,16 32,35" fill="#86efac" stroke="#1d2432" strokeWidth="2" />
      <polygon points="22,35 33,20 43,35" fill="#4ade80" stroke="#1d2432" strokeWidth="2" />
      <rect x="4" y="34" width="40" height="6" rx="2" fill="#10b981" stroke="#1d2432" strokeWidth="2" />
    </svg>
  );
}

export default function ScenarioStrip({ selectedHour, altRouteMode, onSelectScenario }) {
  const activeId =
    altRouteMode !== 'none'
      ? 'solusi'
      : selectedHour <= 6
        ? 'pagi'
        : selectedHour <= 8
          ? 'naik'
          : selectedHour <= 15
            ? 'macet'
            : 'terurai';

  return (
    <div className="pointer-events-auto">
      <div className="mb-1 flex items-center justify-between px-1">
        <span className="font-display text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#1d2432]">
          SKENARIO SIMULASI
        </span>
        <span className="font-mono-num text-[10px] font-semibold text-slate-500">
          KLIK UNTUK LOMPAT SKENARIO • {String(selectedHour).padStart(2, '0')}.00 WIB
        </span>
      </div>

      <div className="flex items-stretch gap-2 overflow-x-auto pb-0.5">
        {SIMULATION_SCENARIOS.map((sc) => {
          const isActive = sc.id === activeId;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectScenario(sc)}
              className={`group flex min-w-[144px] flex-1 cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left transition ${
                isActive
                  ? 'border-2 border-[#0d9488] bg-[#fffcf7] shadow-[0_6px_18px_rgba(13,148,136,0.16)]'
                  : 'border-[#d6c9b2] bg-[#fffcf7]/92 hover:border-[#1d2432] hover:bg-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <ScenarioThumb id={sc.id} />
                <div>
                  <div className="font-mono-num text-[9.5px] font-bold text-[#0d9488]">
                    {sc.number} · {String(sc.hour).padStart(2, '0')}.00 WIB
                  </div>
                  <div className="font-display text-[11px] font-extrabold tracking-wide text-[#1d2432]">
                    {sc.title}
                  </div>
                </div>
              </div>
              <span
                className={`h-2 w-2 shrink-0 rounded-full transition ${
                  isActive ? 'bg-[#0d9488]' : 'bg-[#e3d8c4] group-hover:bg-[#1d2432]'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  Sparkles,
  Clock,
  ArrowUpDown,
  Route,
  CloudRain,
  MapPin,
  Baby,
  Tag,
  ArrowRight,
  Compass,
  X,
} from 'lucide-react';
import { QUICK_SCENARIOS } from '../data/puncakData';
import CVMonitorCard from './CVMonitorCard';

export default function AIAssistantPanel({
  messages,
  onSendMessage,
  onSelectScenario,
  onApplyHour,
  onFocusDestination,
  gadogSnapshot,
  selectedHour,
  onClose,
}) {
  const [input, setInput] = useState('');
  const chatEndRef = useRef(null);
  const prevLenRef = useRef(messages.length);

  useEffect(() => {
    if (messages.length > prevLenRef.current) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevLenRef.current = messages.length;
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setInput('');
  };

  return (
    <aside className="flex h-full flex-col border-r border-[#e6decb] bg-[#faf7f2]">
      {/* Quick Scenario Chips */}
      <div className="border-b border-[#e6decb] bg-[#fffcf7]/90 px-4 py-3 backdrop-blur-md">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            Skenario Cepat Demo
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-full border border-[#d6c9b2] bg-white p-1 text-slate-500 transition hover:bg-slate-100 hover:text-[#1d2432]"
              title="Tutup Asisten AI"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectScenario(sc)}
              className="cursor-pointer rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition-all hover:border-emerald-300 hover:bg-emerald-50/70 hover:text-emerald-800 active:scale-[0.98]"
            >
              {sc.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages Area */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className={msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
            >
              {msg.role === 'user' ? (
                <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-slate-900 px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm">
                  {msg.text}
                </div>
              ) : (
                <div className="w-full space-y-3 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-[0_8px_30px_rgba(15,23,42,0.05)]">
                  {/* AI Header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                        <Compass className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-xs font-semibold text-slate-900">
                        PuncakPintar Decision Agent
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onApplyHour(msg.recommendedHour)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-emerald-100 hover:text-emerald-800"
                    >
                      Lihat Pukul {String(msg.recommendedHour).padStart(2, '0')}.00 di 3D
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>

                  {/* Summary */}
                  <p className="text-[13px] leading-relaxed text-slate-600">{msg.summary}</p>

                  {/* Structured Decision Grid */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-2.5">
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-emerald-600" />
                        Jam Berangkat & Pulang
                      </div>
                      <p className="text-xs font-semibold text-slate-900">{msg.decision.bestDeparture}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">Pulang aman: {msg.decision.safeReturn}</p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-2.5">
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                        <ArrowUpDown className="h-3.5 w-3.5 text-amber-600" />
                        Aturan One-Way
                      </div>
                      <p className="text-xs font-semibold text-slate-900">{msg.decision.oneWayRule}</p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-2.5">
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                        <Route className="h-3.5 w-3.5 text-sky-600" />
                        Rute & Alternatif
                      </div>
                      <p className="text-xs font-semibold text-slate-900">{msg.decision.recommendedCorridor}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">Alt: {msg.decision.alternativeRoute}</p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-2.5">
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                        <CloudRain className="h-3.5 w-3.5 text-indigo-600" />
                        BMKG & Skor Risiko
                      </div>
                      <p className="text-xs font-semibold text-slate-900">{msg.decision.weatherText}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">Risiko: {msg.decision.riskScore}</p>
                    </div>
                  </div>

                  {/* 3 Recommended Destinations */}
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      3 Destinasi Pilihan AI (Klik untuk lihat di Peta 3D)
                    </p>
                    <div className="space-y-2">
                      {msg.destinations.map((dest) => (
                        <button
                          key={dest.id}
                          type="button"
                          onClick={() => onFocusDestination(dest)}
                          className="group flex w-full cursor-pointer items-start justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white p-2.5 text-left transition-all hover:border-emerald-300 hover:shadow-[0_6px_20px_rgba(16,185,129,0.08)]"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              <span className="truncate text-xs font-semibold text-slate-900 group-hover:text-emerald-800">
                                {dest.name}
                              </span>
                              {dest.kid_friendly && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-700">
                                  <Baby className="h-2.5 w-2.5" /> Ramah Anak
                                </span>
                              )}
                              {dest.is_partner && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800 border border-amber-200/70">
                                  <Tag className="h-2.5 w-2.5" /> Mitra Singgah
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-slate-500">{dest.desc}</p>
                            {dest.partner_promo && (
                              <p className="mt-1 text-[10px] font-medium text-amber-700">
                                Promo: {dest.partner_promo}
                              </p>
                            )}
                          </div>
                          <div className="shrink-0 text-right">
                            <span className="block text-[11px] font-semibold text-slate-700">{dest.price_tier}</span>
                            <span className="text-[10px] text-slate-400">Keramaian: {dest.crowd_level}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={chatEndRef} />
      </div>

      {/* Mini CV Monitor + Chat Input */}
      <div className="space-y-3 border-t border-[#e6decb] bg-[#fffcf7]/95 p-3.5 backdrop-blur-md">
        <CVMonitorCard snapshot={gadogSnapshot} selectedHour={selectedHour} />

        <form onSubmit={handleSubmit} className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tanya rute, jam aman berangkat, atau destinasi Puncak..."
            className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-4 pr-12 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Kirim pertanyaan"
            className="absolute right-1.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-900 text-white transition hover:bg-emerald-600 active:scale-95"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </aside>
  );
}

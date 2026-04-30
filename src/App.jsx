import { useState, useEffect, useRef } from "react";
import { Heart, Plus, Trash2, Cloud, CloudOff } from "lucide-react";
import { api } from "./api";

const STORAGE_KEY = "bp-entries";

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveEntries(entries) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function getNowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function getCategory(sys, dia) {
  if (sys >= 180 || dia >= 110) return { label: "Grad 3",   color: "text-rose-700",    bg: "bg-rose-50",    dot: "bg-rose-500"    };
  if (sys >= 160 || dia >= 100) return { label: "Grad 2",   color: "text-orange-700",  bg: "bg-orange-50",  dot: "bg-orange-500"  };
  if (sys >= 140 || dia >= 90)  return { label: "Grad 1",   color: "text-amber-700",   bg: "bg-amber-50",   dot: "bg-amber-500"   };
  if (sys >= 135 || dia >= 85)  return { label: "Förhöjt",  color: "text-yellow-700",  bg: "bg-yellow-50",  dot: "bg-yellow-500"  };
  if (sys >= 120 || dia >= 80)  return { label: "Normalt",  color: "text-emerald-700", bg: "bg-emerald-50", dot: "bg-emerald-500" };
  return                               { label: "Optimalt", color: "text-emerald-800", bg: "bg-emerald-50", dot: "bg-emerald-600" };
}

function formatDateLabel(key) {
  const today    = new Date();
  const todayKey = today.toISOString().slice(0, 10);
  const yestKey  = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (key === todayKey) return "Idag";
  if (key === yestKey)  return "Igår";
  const months = ["januari","februari","mars","april","maj","juni","juli","augusti","september","oktober","november","december"];
  const [, mo, da] = key.split("-");
  return `${parseInt(da)} ${months[parseInt(mo) - 1]}`;
}

function formatTime(iso) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function dateKey(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const inputCls = "mt-1.5 w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-lg text-xl font-display tabular-nums focus:outline-none focus:border-emerald-700 focus:bg-white transition-colors";
const labelCls = "text-[11px] uppercase tracking-[0.18em] text-stone-500 font-medium";

// Sync states: "synced" | "syncing" | "offline"
const API_ENABLED = Boolean(import.meta.env.VITE_API_URL);

export default function App() {
  const [entries,   setEntries]   = useState(loadEntries);
  const [syncState, setSyncState] = useState(API_ENABLED ? "syncing" : "offline");
  const [time,      setTime]      = useState(getNowTime);
  const [pulse,     setPulse]     = useState("");
  const [systolic,  setSystolic]  = useState("");
  const [diastolic, setDiastolic] = useState("");
  const sysRef = useRef(null);

  // Initial sync: load from API on mount, API is source of truth
  useEffect(() => {
    if (!API_ENABLED) return;
    api.list()
      .then((apiEntries) => {
        setEntries(apiEntries);
        saveEntries(apiEntries);
        setSyncState("synced");
      })
      .catch(() => setSyncState("offline"));
  }, []);

  function persist(next) {
    setEntries(next);
    saveEntries(next);
  }

  function handleSave() {
    if (!systolic || !diastolic) return;

    const now = new Date();
    const [hh, mm] = time.split(":");
    now.setHours(parseInt(hh) || 0, parseInt(mm) || 0, 0, 0);

    const entry = {
      id:        Date.now().toString(),
      datetime:  now.toISOString(),
      pulse:     pulse ? parseInt(pulse) : null,
      systolic:  parseInt(systolic),
      diastolic: parseInt(diastolic),
    };

    const next = [entry, ...entries];
    persist(next);
    setTime(getNowTime());
    setPulse("");
    setSystolic("");
    setDiastolic("");
    sysRef.current?.focus();

    if (API_ENABLED) {
      setSyncState("syncing");
      api.create(entry)
        .then(() => setSyncState("synced"))
        .catch(() => setSyncState("offline"));
    }
  }

  function handleDelete(id) {
    const next = entries.filter((e) => e.id !== id);
    persist(next);

    if (API_ENABLED) {
      setSyncState("syncing");
      api.remove(id)
        .then(() => setSyncState("synced"))
        .catch(() => setSyncState("offline"));
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") handleSave();
  }

  // 7-dagars medelvärde
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recent   = entries.filter((e) => new Date(e.datetime) >= sevenDaysAgo);
  const avgSys   = recent.length ? Math.round(recent.reduce((a, e) => a + e.systolic,  0) / recent.length) : null;
  const avgDia   = recent.length ? Math.round(recent.reduce((a, e) => a + e.diastolic, 0) / recent.length) : null;
  const pulses   = recent.filter((e) => e.pulse);
  const avgPulse = pulses.length  ? Math.round(pulses.reduce((a, e) => a + e.pulse, 0)    / pulses.length)  : null;
  const avgCat   = avgSys && avgDia ? getCategory(avgSys, avgDia) : null;

  // Gruppera per datum
  const grouped = entries.reduce((acc, e) => {
    const k = dateKey(e.datetime);
    if (!acc[k]) acc[k] = [];
    acc[k].push(e);
    return acc;
  }, {});

  const SyncIcon = syncState === "offline" ? CloudOff : Cloud;
  const syncColor = syncState === "synced" ? "text-emerald-600" : syncState === "syncing" ? "text-stone-400 animate-pulse" : "text-rose-400";
  const syncTitle = syncState === "synced" ? "Synkad med molnet" : syncState === "syncing" ? "Synkar…" : "Offline — data sparas lokalt";

  return (
    <div className="min-h-screen bg-stone-50 text-slate-900 font-body">
      <div className="max-w-2xl mx-auto px-5 py-10">

        {/* Rubrik */}
        <header className="mb-10">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-stone-500">
              <span className="w-8 h-px bg-stone-400" />
              <span>Hemmätning · Sittande · Vilad</span>
            </div>
            {API_ENABLED && (
              <SyncIcon size={15} className={syncColor} title={syncTitle} />
            )}
          </div>
          <h1 className="font-display text-5xl sm:text-6xl font-medium tracking-tight leading-none text-slate-900">
            Blodtrycks<span className="text-emerald-800">journal</span>
          </h1>
          <p className="mt-4 text-stone-600 text-sm leading-relaxed max-w-md">
            Mät morgon och kväll. Två gånger med en minuts mellanrum. Samma arm, fötterna i golvet.
          </p>
        </header>

        {/* Formulär */}
        <section className="bg-white rounded-2xl border border-stone-200 p-6 mb-8 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <h2 className="font-display text-2xl mb-5 text-slate-900">Ny mätning</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Tid</label>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Puls</label>
              <input type="number" inputMode="numeric" placeholder="68" value={pulse}
                onChange={(e) => setPulse(e.target.value)} onKeyDown={handleKeyDown} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Övertryck</label>
              <input ref={sysRef} type="number" inputMode="numeric" placeholder="143" value={systolic}
                onChange={(e) => setSystolic(e.target.value)} onKeyDown={handleKeyDown} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Undertryck</label>
              <input type="number" inputMode="numeric" placeholder="85" value={diastolic}
                onChange={(e) => setDiastolic(e.target.value)} onKeyDown={handleKeyDown} className={inputCls} />
            </div>
          </div>
          <button onClick={handleSave} disabled={!systolic || !diastolic}
            className="mt-5 w-full bg-slate-900 text-stone-50 py-3.5 rounded-lg font-medium hover:bg-slate-800 active:bg-slate-950 transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm tracking-wide">
            <Plus size={16} strokeWidth={2.5} />
            Spara mätning
          </button>
        </section>

        {/* 7-dagars medelvärde */}
        {avgSys && (
          <section className="bg-emerald-900 text-stone-50 rounded-2xl p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <div className="text-[11px] uppercase tracking-[0.22em] text-emerald-200">7-dagars medelvärde</div>
              {avgCat && (
                <div className="text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-800/60 text-emerald-100">
                  {avgCat.label}
                </div>
              )}
            </div>
            <div className="flex items-baseline gap-6 font-display flex-wrap">
              <div>
                <div className="text-5xl font-medium tabular-nums leading-none">
                  {avgSys}<span className="text-2xl text-emerald-300">/{avgDia}</span>
                </div>
                <div className="text-[10px] uppercase tracking-wider text-emerald-300 mt-2 font-body">mmHg</div>
              </div>
              {avgPulse && (
                <div className="border-l border-emerald-800 pl-6">
                  <div className="text-3xl font-medium tabular-nums leading-none">{avgPulse}</div>
                  <div className="text-[10px] uppercase tracking-wider text-emerald-300 mt-2 font-body">puls</div>
                </div>
              )}
              <div className="border-l border-emerald-800 pl-6">
                <div className="text-3xl font-medium tabular-nums leading-none">{recent.length}</div>
                <div className="text-[10px] uppercase tracking-wider text-emerald-300 mt-2 font-body">mätningar</div>
              </div>
            </div>
            <div className="mt-5 pt-4 border-t border-emerald-800/60 text-[11px] text-emerald-200 leading-relaxed">
              Vid hemmätning räknas medelvärde ≥ 135/85 mmHg som hypertoni.
            </div>
          </section>
        )}

        {/* Logg */}
        <section>
          <div className="flex items-end justify-between mb-4">
            <h2 className="font-display text-2xl text-slate-900">Logg</h2>
            {entries.length > 0 && (
              <span className="text-xs text-stone-500 tabular-nums">
                {entries.length} {entries.length === 1 ? "mätning" : "mätningar"} totalt
              </span>
            )}
          </div>

          {entries.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-12 text-center">
              <Heart size={28} className="mx-auto text-stone-300 mb-3" strokeWidth={1.5} />
              <p className="text-stone-500 text-sm">Inga mätningar ännu. Lägg till din första ovan.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(grouped)
                .sort((a, b) => b[0].localeCompare(a[0]))
                .map(([date, dayEntries]) => (
                  <div key={date}>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="text-[11px] uppercase tracking-[0.22em] text-stone-500 font-medium">
                        {formatDateLabel(date)}
                      </div>
                      <div className="flex-1 h-px bg-stone-200" />
                    </div>
                    <div className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100 overflow-hidden">
                      {dayEntries
                        .sort((a, b) => new Date(b.datetime) - new Date(a.datetime))
                        .map((entry) => {
                          const cat = getCategory(entry.systolic, entry.diastolic);
                          return (
                            <div key={entry.id}
                              className="px-4 py-3.5 flex items-center gap-3 sm:gap-4 group hover:bg-stone-50/50 transition-colors">
                              <div className={`w-1.5 h-1.5 rounded-full ${cat.dot} shrink-0`} />
                              <div className="font-display text-base text-stone-500 w-12 tabular-nums shrink-0">
                                {formatTime(entry.datetime)}
                              </div>
                              <div className="flex-1 flex items-baseline gap-3 min-w-0">
                                <div className="font-display text-2xl font-medium tabular-nums">
                                  {entry.systolic}
                                  <span className="text-stone-300 font-normal">/</span>
                                  {entry.diastolic}
                                </div>
                                {entry.pulse && (
                                  <div className="text-stone-500 text-xs tabular-nums flex items-center gap-1">
                                    <Heart size={11} strokeWidth={2} />
                                    {entry.pulse}
                                  </div>
                                )}
                              </div>
                              <div className={`text-[10px] uppercase tracking-wider px-2 py-1 rounded-full ${cat.bg} ${cat.color} font-medium shrink-0 hidden sm:block`}>
                                {cat.label}
                              </div>
                              <button onClick={() => handleDelete(entry.id)}
                                className="text-stone-300 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100 sm:focus:opacity-100 shrink-0"
                                aria-label="Ta bort">
                                <Trash2 size={15} />
                              </button>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>

        {/* Sidfot */}
        <footer className="mt-12 pt-6 border-t border-stone-200 text-xs text-stone-500 leading-relaxed space-y-2">
          <p>
            <span className="font-medium text-slate-700">Tips.</span> Räkna medelvärdet av en hel
            veckas mätningar — det säger mycket mer än enskilda värden. Första dagen brukar
            uteslutas eftersom man ofta är spänd då.
          </p>
          <p>
            Data sparas lokalt och synkroniseras med Cloudflare D1.
          </p>
        </footer>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase";
import { getSportMeta, getModalityLabel } from "../shared/sportsCatalog";

export default function RaquetaApp({ initialSlug, onBackToPortal }) {
  const [torneo, setTorneo] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!initialSlug) return;
    const unsub = onSnapshot(doc(db, "tournaments", initialSlug), (snap) => {
      if (snap.exists()) {
        setTorneo({ slug: snap.id, ...snap.data() });
      }
      setCargando(false);
    });
    return () => unsub();
  }, [initialSlug]);

  const meta = getSportMeta("raqueta");

  if (cargando) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center p-6">
        <p className="text-sm font-bold animate-pulse">Cargando módulo de Pádel / Tenis...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90 px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToPortal}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition"
          >
            ← Volver al Portal
          </button>
          <span className={`px-3 py-1 rounded-full border text-xs font-black ${meta.colorBadge}`}>
            🎾 Módulo Independiente · Pádel / Tenis
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-10 space-y-6">
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
            Torneo Activo · ?torneo={initialSlug}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            {torneo?.identidad?.nombreTorneo || initialSlug}
          </h1>
          <p className="text-sm text-slate-400">
            Disciplina: <strong className="text-white">Pádel / Tenis</strong> · Modalidad:{" "}
            <strong className="text-emerald-400">
              {getModalityLabel("raqueta", torneo?.configuracionDeportiva?.modalidad || torneo?.configuracionDeportiva?.modalidadFutbol)}
            </strong>
          </p>
          <p className="text-xs text-slate-400 pt-2">
            Este campeonato opera en su módulo independiente de Pádel / Tenis, completamente aislado de los torneos de otras disciplinas.
          </p>
        </div>
      </main>
    </div>
  );
}
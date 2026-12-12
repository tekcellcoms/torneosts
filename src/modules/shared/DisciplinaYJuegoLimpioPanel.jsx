import React, { useMemo, useState } from "react";
import { ShieldAlert, Plus, Trash2, CheckCircle2, Award } from "lucide-react";

const TIPOS_POR_DEPORTE = {
  futbol: [
    { id: "amarilla", label: "Tarjeta Amarilla", pts: 1, color: "text-amber-300 bg-amber-500/15" },
    { id: "azul", label: "Tarjeta Azul", pts: 2, color: "text-cyan-300 bg-cyan-500/15" },
    { id: "roja", label: "Tarjeta Roja", pts: 3, color: "text-red-300 bg-red-500/15" }
  ],
  baloncesto: [
    { id: "tecnica", label: "Falta Técnica (T)", pts: 2, color: "text-amber-300 bg-amber-500/15" },
    { id: "antideportiva", label: "Falta Antideportiva (U)", pts: 3, color: "text-orange-300 bg-orange-500/15" },
    { id: "descalificante", label: "Falta Descalificante (D)", pts: 5, color: "text-red-300 bg-red-500/15" }
  ],
  voleibol: [
    { id: "amarilla", label: "Advertencia (Amarilla)", pts: 1, color: "text-amber-300 bg-amber-500/15" },
    { id: "roja", label: "Castigo (Roja)", pts: 2, color: "text-red-300 bg-red-500/15" },
    { id: "expulsion", label: "Expulsión / Descalificación", pts: 4, color: "text-rose-300 bg-rose-500/15" }
  ],
  raqueta: [
    { id: "warning", label: "Code Violation (Warning)", pts: 1, color: "text-amber-300 bg-amber-500/15" },
    { id: "point_penalty", label: "Point Penalty", pts: 2, color: "text-orange-300 bg-orange-500/15" },
    { id: "default", label: "Game / Match Default", pts: 5, color: "text-red-300 bg-red-500/15" }
  ]
};

export default function DisciplinaYJuegoLimpioPanel({ torneo, isAdmin = false, guardarTorneo }) {
  const deporte = String(torneo?.deporte || torneo?.identidad?.deporte || "futbol").toLowerCase();
  const tipos = TIPOS_POR_DEPORTE[deporte] || TIPOS_POR_DEPORTE.futbol;
  const etqEntidad = deporte === "raqueta" ? "Jugador / Pareja" : "Equipo";

  const equipos = torneo?.equipos || [];
  const sanciones = Array.isArray(torneo?.sancionesDisciplinarias) ? torneo.sancionesDisciplinarias : [];

  const [form, setForm] = useState({
    equipoId: "",
    jugadorNombre: "",
    tipo: tipos[0].id,
    fechasSuspension: 0,
    motivo: ""
  });

  const tablaFairPlay = useMemo(() => {
    return equipos
      .map((eq) => {
        const delEq = sanciones.filter((s) => s.equipoId === eq.id);
        const puntosCastigo = delEq.reduce((acc, s) => {
          const def = tipos.find((t) => t.id === s.tipo);
          return acc + (def ? def.pts : 1);
        }, 0);
        const activas = delEq.filter((s) => s.estado !== "cumplida" && Number(s.fechasSuspension || 0) > 0).length;
        return { eq, totalFaltas: delEq.length, puntosCastigo, activas };
      })
      .sort((a, b) => a.puntosCastigo - b.puntosCastigo || a.totalFaltas - b.totalFaltas);
  }, [equipos, sanciones, tipos]);

  if (!torneo) return null;

  const equipoForm = equipos.find((e) => e.id === form.equipoId);

  const registrarSancion = (e) => {
    e.preventDefault();
    if (!form.equipoId || !form.jugadorNombre.trim()) return;
    const nueva = {
      id: `san_${Date.now()}`,
      equipoId: form.equipoId,
      jugadorNombre: form.jugadorNombre.trim(),
      tipo: form.tipo,
      fechasSuspension: Number(form.fechasSuspension || 0),
      motivo: form.motivo.trim(),
      estado: "activa",
      fecha: new Date().toISOString().split("T")[0]
    };
    guardarTorneo({
      ...torneo,
      sancionesDisciplinarias: [nueva, ...sanciones]
    });
    setForm({ equipoId: form.equipoId, jugadorNombre: "", tipo: tipos[0].id, fechasSuspension: 0, motivo: "" });
  };

  const toggleCumplida = (id) => {
    guardarTorneo({
      ...torneo,
      sancionesDisciplinarias: sanciones.map((s) =>
        s.id === id ? { ...s, estado: s.estado === "cumplida" ? "activa" : "cumplida" } : s
      )
    });
  };

  return (
    <div className="space-y-6 text-xs">
      {/* 1. REGISTRAR SANCIÓN (SOLO ADMIN) */}
      {isAdmin && (
        <form onSubmit={registrarSancion} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <h3 className="text-xs font-black uppercase text-amber-400 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Registrar Reporte Disciplinario / Sanción
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            <select
              required
              value={form.equipoId}
              onChange={(e) => setForm({ ...form, equipoId: e.target.value, jugadorNombre: "" })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              <option value="">Seleccionar {etqEntidad} *</option>
              {equipos.map((eq) => (
                <option key={eq.id} value={eq.id}>{eq.nombre}</option>
              ))}
            </select>

            {(equipoForm?.jugadores || []).length > 0 ? (
              <select
                required
                value={form.jugadorNombre}
                onChange={(e) => setForm({ ...form, jugadorNombre: e.target.value })}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              >
                <option value="">Seleccionar Jugador *</option>
                {(equipoForm.jugadores || []).map((j) => (
                  <option key={j.id || j.nombre} value={j.nombre}>{j.nombre}</option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                placeholder="Nombre del Jugador *"
                value={form.jugadorNombre}
                onChange={(e) => setForm({ ...form, jugadorNombre: e.target.value })}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            )}

            <select
              value={form.tipo}
              onChange={(e) => setForm({ ...form, tipo: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              {tipos.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>

            <input
              type="number"
              min={0}
              max={20}
              placeholder="Fechas suspensión"
              value={form.fechasSuspension}
              onChange={(e) => setForm({ ...form, fechasSuspension: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />

            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black"
            >
              + Registrar
            </button>
          </div>
          <input
            type="text"
            placeholder="Motivo o detalle del informe arbitral (opcional)"
            value={form.motivo}
            onChange={(e) => setForm({ ...form, motivo: e.target.value })}
            className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
        </form>
      )}

      {/* 2. LISTADO DE SANCIONES + TABLA JUEGO LIMPIO */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" /> Boletín Disciplinario y Sancionados ({sanciones.length})
          </h3>
          {sanciones.length === 0 ? (
            <p className="text-slate-500 py-6 text-center">
              Excelente comportamiento deportivo: no hay sanciones registradas en este campeonato.
            </p>
          ) : (
            <div className="space-y-2">
              {sanciones.map((s) => {
                const eq = equipos.find((x) => x.id === s.equipoId);
                const def = tipos.find((t) => t.id === s.tipo) || tipos[0];
                const cumplida = s.estado === "cumplida";
                return (
                  <div
                    key={s.id}
                    className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                      cumplida ? "bg-slate-950/50 border-slate-800 opacity-65" : "bg-slate-950 border-slate-800"
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-white">{s.jugadorNombre}</span>
                        <span className="text-slate-400">({eq?.nombre || "Equipo"})</span>
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${def.color}`}>
                          {def.label}
                        </span>
                        {Number(s.fechasSuspension || 0) > 0 && (
                          <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-black text-[10px]">
                            {s.fechasSuspension} fecha(s)
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {s.fecha}{s.motivo ? ` · ${s.motivo}` : ""}
                      </p>
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleCumplida(s.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 ${
                            cumplida ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" /> {cumplida ? "Cumplida" : "Marcar Cumplida"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            guardarTorneo({
                              ...torneo,
                              sancionesDisciplinarias: sanciones.filter((x) => x.id !== s.id)
                            })
                          }
                          className="p-1.5 rounded-lg bg-red-500/15 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-400" /> Ranking Juego Limpio
          </h3>
          <div className="space-y-2">
            {tablaFairPlay.map((row, idx) => (
              <div
                key={row.eq.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono font-black text-emerald-400 w-5">{idx + 1}.</span>
                  <span className="font-bold text-white truncate">{row.eq.nombre}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-300 shrink-0">
                  {row.puntosCastigo} pts ({row.totalFaltas})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
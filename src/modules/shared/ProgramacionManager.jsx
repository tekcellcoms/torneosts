import React, { useEffect, useMemo, useState } from "react";
import { Calendar, Sparkles, GitBranch, Check, X, Plus, Trash2 } from "lucide-react";
import {
  contarPartidosEquipoEnFecha,
  generarSugerenciasRoundRobin,
  calcularLlavesEliminatorias
} from "./schedulingEngine";

export function ModalEditarFechaHora({
  partido,
  torneo,
  teamMap = {},
  onClose,
  onGuardar
}) {
  const [form, setForm] = useState(() => ({
    fecha: partido?.fecha || "",
    hora: partido?.hora || "",
    cancha: partido?.cancha || ""
  }));

  useEffect(() => {
    if (partido) {
      setForm({
        fecha: partido.fecha || "",
        hora: partido.hora || "",
        cancha: partido.cancha || ""
      });
    }
  }, [partido]);

  if (!partido) return null;

  const pjL = contarPartidosEquipoEnFecha(torneo?.partidos, [], partido.localId, form.fecha, partido.id, false);
  const pjV = contarPartidosEquipoEnFecha(torneo?.partidos, [], partido.visitanteId, form.fecha, partido.id, false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (pjL >= 2 || pjV >= 2) {
      const eqMax = pjL >= 2 ? teamMap[partido.localId]?.nombre : teamMap[partido.visitanteId]?.nombre;
      if (!confirm(`⚠ "${eqMax}" ya tiene 2 o más partidos el ${form.fecha}. ¿Guardar de todos modos?`)) {
        return;
      }
    }
    onGuardar({
      ...partido,
      fecha: form.fecha,
      hora: form.hora,
      cancha: form.cancha
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-4 text-xs"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black uppercase text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-cyan-400" /> Editar Fecha y Hora
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center font-bold text-white">
          {teamMap[partido.localId]?.nombre || "Local"} <span className="text-slate-500 mx-1">VS</span>{" "}
          {teamMap[partido.visitanteId]?.nombre || "Visitante"}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-400 mb-1">Fecha</label>
            <input
              type="date"
              required
              value={form.fecha}
              onChange={(e) => setForm({ ...form, fecha: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Hora</label>
            <input
              type="time"
              required
              value={form.hora}
              onChange={(e) => setForm({ ...form, hora: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-slate-400 mb-1">Escenario / Cancha</label>
            <input
              type="text"
              value={form.cancha}
              onChange={(e) => setForm({ ...form, cancha: e.target.value })}
              placeholder="Cancha Principal"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
        </div>

        {(pjL > 0 || pjV > 0) && (
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
            <strong>⚠ Doble jornada ({form.fecha}): </strong>
            {pjL > 0 && <span>{teamMap[partido.localId]?.nombre} ya tiene {pjL} partido(s). </span>}
            {pjV > 0 && <span>{teamMap[partido.visitanteId]?.nombre} ya tiene {pjV} partido(s). </span>}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
          >
            Guardar Cambios
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ProgramacionManager({
  torneo,
  tablasPorGrupo = {},
  teamMap = {},
  isAdmin = false,
  guardarTorneo,
  matchFactory,
  scoreKeys = ["golesLocal", "golesVisitante"],
  sportLabel = "Partido",
  venuePlaceholder = "Cancha / Coliseo",
  accent = "emerald",
  extraHeaderActions = null
}) {
  const [nuevo, setNuevo] = useState({
    fecha: new Date().toISOString().split("T")[0],
    hora: "19:30",
    cancha: torneo?.sedes?.[0]?.nombre || "Cancha Principal",
    localId: "",
    visitanteId: ""
  });
  const [fechasSugeridas, setFechasSugeridas] = useState([]);
  const [showLlaves, setShowLlaves] = useState(false);
  const [cfgLlaves, setCfgLlaves] = useState({
    origen: "tablas",
    faseNombre: "Cuartos de Final",
    modalidad: "partido_unico",
    cuposPorGrupo: 4,
    tipoCruce: "cruzado_extremos"
  });
  const [previewLlaves, setPreviewLlaves] = useState([]);

  const accentText = accent === "amber" ? "text-amber-400" : "text-emerald-400";
  const accentBtn =
    accent === "amber"
      ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
      : "bg-emerald-500 hover:bg-emerald-400 text-slate-950";

  const bloquesSugeridos = useMemo(() => {
    const vistos = [];
    fechasSugeridas.forEach((s) => {
      const b = s.bloqueSugerido || "Programación Sugerida";
      if (!vistos.includes(b)) vistos.push(b);
    });
    return vistos;
  }, [fechasSugeridas]);

  if (!isAdmin || !torneo) return null;

  const cntL = contarPartidosEquipoEnFecha(torneo.partidos, fechasSugeridas, nuevo.localId, nuevo.fecha, null, true);
  const cntV = contarPartidosEquipoEnFecha(torneo.partidos, fechasSugeridas, nuevo.visitanteId, nuevo.fecha, null, true);

  const handleAgregarManual = (e) => {
    e.preventDefault();
    if (!nuevo.localId || !nuevo.visitanteId || nuevo.localId === nuevo.visitanteId) {
      alert("Selecciona dos equipos diferentes.");
      return;
    }
    const ofL = contarPartidosEquipoEnFecha(torneo.partidos, [], nuevo.localId, nuevo.fecha, null, false);
    const ofV = contarPartidosEquipoEnFecha(torneo.partidos, [], nuevo.visitanteId, nuevo.fecha, null, false);
    if (ofL >= 2 || ofV >= 2) {
      const eqMax = ofL >= 2 ? teamMap[nuevo.localId]?.nombre : teamMap[nuevo.visitanteId]?.nombre;
      if (!confirm(`⚠ "${eqMax}" ya tiene 2 o más partidos programados el ${nuevo.fecha}. ¿Deseas agregar un partido adicional ese mismo día?`)) {
        return;
      }
    }

    const eqL = teamMap[nuevo.localId];
    const base = {
      id: `p_${Date.now()}`,
      jornada: "",
      grupo: eqL?.grupo || "General",
      fecha: nuevo.fecha,
      hora: nuevo.hora,
      cancha: nuevo.cancha || "Cancha Principal",
      localId: nuevo.localId,
      visitanteId: nuevo.visitanteId,
      estado: "pendiente"
    };
    const creado = matchFactory ? matchFactory(base) : base;
    guardarTorneo({ ...torneo, partidos: [creado, ...(torneo.partidos || [])] });
    setNuevo((prev) => ({ ...prev, localId: "", visitanteId: "" }));
  };

  const handleSugerirRoundRobin = () => {
    const { error, sugeridos } = generarSugerenciasRoundRobin({
      torneo,
      matchFactory,
      prefixId: "sug"
    });
    if (error) {
      alert(error);
      return;
    }
    setFechasSugeridas(sugeridos);
  };

  const handleCalcularLlaves = () => {
    const pares = calcularLlavesEliminatorias({
      torneo,
      tablasPorGrupo,
      origen: cfgLlaves.origen,
      cuposPorGrupo: Number(cfgLlaves.cuposPorGrupo || 4),
      tipoCruce: cfgLlaves.tipoCruce,
      scoreKeys
    });
    if (pares.length === 0) {
      alert("No se encontraron suficientes equipos clasificados para calcular llaves.");
      return;
    }
    setPreviewLlaves(pares);
  };

  const handleEnviarLlavesASugeridas = () => {
    if (previewLlaves.length === 0) return;
    const sedeDef = torneo.sedes?.[0]?.nombre || "Cancha Principal";
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + 2);
    const fechaIda = baseDate.toISOString().split("T")[0];
    baseDate.setDate(baseDate.getDate() + 7);
    const fechaVuelta = baseDate.toISOString().split("T")[0];

    const nuevosSug = [];
    previewLlaves.forEach((par, idx) => {
      if (!par.localId || !par.visitanteId || par.localId === par.visitanteId) return;
      const esIdaVuelta = cfgLlaves.modalidad === "ida_vuelta";
      const baseIda = {
        id: `sug_llave_${Date.now()}_${idx}_ida`,
        bloqueSugerido: `${cfgLlaves.faseNombre}${esIdaVuelta ? " (Ida)" : ""}`,
        jornada: `${cfgLlaves.faseNombre}${esIdaVuelta ? " (Ida)" : ""}`,
        ronda: cfgLlaves.faseNombre,
        grupo: "Eliminatoria",
        fecha: fechaIda,
        hora: `${String(19 + Math.floor(idx / 2)).padStart(2, "0")}:${idx % 2 === 0 ? "00" : "50"}`,
        cancha: sedeDef,
        localId: par.localId,
        visitanteId: par.visitanteId,
        estado: "pendiente"
      };
      nuevosSug.push(matchFactory ? matchFactory(baseIda) : baseIda);

      if (esIdaVuelta) {
        const baseVuelta = {
          id: `sug_llave_${Date.now()}_${idx}_vuelta`,
          bloqueSugerido: `${cfgLlaves.faseNombre} (Vuelta)`,
          jornada: `${cfgLlaves.faseNombre} (Vuelta)`,
          ronda: cfgLlaves.faseNombre,
          grupo: "Eliminatoria",
          fecha: fechaVuelta,
          hora: `${String(19 + Math.floor(idx / 2)).padStart(2, "0")}:${idx % 2 === 0 ? "00" : "50"}`,
          cancha: sedeDef,
          localId: par.visitanteId,
          visitanteId: par.localId,
          estado: "pendiente"
        };
        nuevosSug.push(matchFactory ? matchFactory(baseVuelta) : baseVuelta);
      }
    });

    setFechasSugeridas((prev) => [...nuevosSug, ...prev]);
    setShowLlaves(false);
    setPreviewLlaves([]);
  };

  const limpiarSugParaOficial = (sug) => {
    const { bloqueSugerido, ...oficial } = sug;
    return { ...oficial, id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
  };

  const aprobarUno = (sug) => {
    guardarTorneo({ ...torneo, partidos: [limpiarSugParaOficial(sug), ...(torneo.partidos || [])] });
    setFechasSugeridas((prev) => prev.filter((x) => x.id !== sug.id));
  };

  const aprobarBloque = (bloque) => {
    const delBloque = fechasSugeridas.filter((s) => (s.bloqueSugerido || "Programación Sugerida") === bloque);
    const nuevos = delBloque.map(limpiarSugParaOficial);
    guardarTorneo({ ...torneo, partidos: [...nuevos, ...(torneo.partidos || [])] });
    setFechasSugeridas((prev) => prev.filter((s) => (s.bloqueSugerido || "Programación Sugerida") !== bloque));
  };

  const aprobarTodos = () => {
    const nuevos = fechasSugeridas.map(limpiarSugParaOficial);
    guardarTorneo({ ...torneo, partidos: [...nuevos, ...(torneo.partidos || [])] });
    setFechasSugeridas([]);
  };

  return (
    <div className="space-y-4">
      {/* 1. GENERADOR PROGRAMABLE DE LLAVES */}
      <div className="rounded-2xl bg-slate-900 border border-cyan-500/30 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-black uppercase text-cyan-300 flex items-center gap-1.5">
              <GitBranch className="w-4 h-4" /> Generador Programable de Llaves y Próxima Fase
            </h3>
            <p className="text-[11px] text-slate-400">
              Arma cruces desde Tablas o Ganadores previos (Partido Único o Ida y Vuelta) y envíalos a Programaciones Sugeridas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowLlaves((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-black"
          >
            {showLlaves ? "Cerrar Generador" : "Configurar y Generar Llaves"}
          </button>
        </div>

        {showLlaves && (
          <div className="pt-3 border-t border-slate-800 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <select
                value={cfgLlaves.origen}
                onChange={(e) => setCfgLlaves({ ...cfgLlaves, origen: e.target.value })}
                className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              >
                <option value="tablas">Desde Tablas de Posiciones</option>
                <option value="ganadores">Desde Ganadores de Ronda Previa</option>
              </select>
              <input
                type="text"
                value={cfgLlaves.faseNombre}
                onChange={(e) => setCfgLlaves({ ...cfgLlaves, faseNombre: e.target.value })}
                placeholder="Nombre fase (ej. Cuartos)"
                className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
              <select
                value={cfgLlaves.modalidad}
                onChange={(e) => setCfgLlaves({ ...cfgLlaves, modalidad: e.target.value })}
                className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              >
                <option value="partido_unico">Partido Único</option>
                <option value="ida_vuelta">Llaves Ida y Vuelta</option>
              </select>
              <select
                value={cfgLlaves.tipoCruce}
                onChange={(e) => setCfgLlaves({ ...cfgLlaves, tipoCruce: e.target.value })}
                className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              >
                <option value="cruzado_extremos">Extremos (1° vs Últ.)</option>
                <option value="alternado">Alternado (1° vs 3°)</option>
                <option value="secuencial">Secuencial (1° vs 2°)</option>
              </select>
              <input
                type="number"
                min={1}
                value={cfgLlaves.cuposPorGrupo}
                onChange={(e) => setCfgLlaves({ ...cfgLlaves, cuposPorGrupo: e.target.value })}
                placeholder="Cupos/grupo"
                className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCalcularLlaves}
                className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black"
              >
                Previsualizar Cruces
              </button>
              {previewLlaves.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPreviewLlaves((prev) => [...prev, { localId: "", visitanteId: "" }])}
                  className="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar Llave Manual
                </button>
              )}
            </div>

            {previewLlaves.length > 0 && (
              <div className="space-y-2 pt-2">
                {previewLlaves.map((par, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] font-black text-cyan-400 w-14">Llave {idx + 1}</span>
                    <select
                      value={par.localId}
                      onChange={(e) =>
                        setPreviewLlaves((prev) => prev.map((x, i) => (i === idx ? { ...x, localId: e.target.value } : x)))
                      }
                      className="flex-1 min-w-[140px] px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    >
                      <option value="">Equipo Local...</option>
                      {(torneo.equipos || []).map((eq) => (
                        <option key={eq.id} value={eq.id}>{eq.nombre}</option>
                      ))}
                    </select>
                    <span className="text-slate-500 font-black">VS</span>
                    <select
                      value={par.visitanteId}
                      onChange={(e) =>
                        setPreviewLlaves((prev) => prev.map((x, i) => (i === idx ? { ...x, visitanteId: e.target.value } : x)))
                      }
                      className="flex-1 min-w-[140px] px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    >
                      <option value="">Equipo Visitante...</option>
                      {(torneo.equipos || []).map((eq) => (
                        <option key={eq.id} value={eq.id}>{eq.nombre}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setPreviewLlaves((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded-lg bg-red-500/10 text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleEnviarLlavesASugeridas}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
                >
                  Enviar {previewLlaves.length} Llave(s) a Programaciones Sugeridas →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. FORMULARIO + PROGRAMAR PARTIDO MANUAL (SIN CAMPO FECHA 1, FECHA 2) */}
      <form
        onSubmit={handleAgregarManual}
        className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className={`text-xs font-black uppercase ${accentText}`}>+ Programar {sportLabel}</h3>
          <div className="flex flex-wrap items-center gap-2">
            {extraHeaderActions}
            <button
              type="button"
              onClick={handleSugerirRoundRobin}
              className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-black inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" /> Sugerir Fechas Faltantes (1/día)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="date"
            value={nuevo.fecha}
            onChange={(e) => setNuevo({ ...nuevo, fecha: e.target.value })}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
          />
          <input
            type="time"
            value={nuevo.hora}
            onChange={(e) => setNuevo({ ...nuevo, hora: e.target.value })}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
          />
          <input
            type="text"
            placeholder={venuePlaceholder}
            value={nuevo.cancha}
            onChange={(e) => setNuevo({ ...nuevo, cancha: e.target.value })}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <select
            value={nuevo.localId}
            onChange={(e) => setNuevo({ ...nuevo, localId: e.target.value })}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
          >
            <option value="">Equipo Local...</option>
            {(torneo.equipos || []).map((eq) => (
              <option key={eq.id} value={eq.id}>{eq.nombre}</option>
            ))}
          </select>
          <select
            value={nuevo.visitanteId}
            onChange={(e) => setNuevo({ ...nuevo, visitanteId: e.target.value })}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
          >
            <option value="">Equipo Visitante...</option>
            {(torneo.equipos || []).map((eq) => (
              <option key={eq.id} value={eq.id}>{eq.nombre}</option>
            ))}
          </select>
          <button type="submit" className={`py-2 rounded-xl font-black text-xs transition ${accentBtn}`}>
            Agregar Encuentro
          </button>
        </div>

        {(cntL > 0 || cntV > 0) && (
          <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-200">
            <span className="font-black text-cyan-300">ℹ Doble jornada manual ({nuevo.fecha}): </span>
            {cntL > 0 && <span>{teamMap[nuevo.localId]?.nombre} ya tiene {cntL} partido(s) ese día. </span>}
            {cntV > 0 && <span>{teamMap[nuevo.visitanteId]?.nombre} ya tiene {cntV} partido(s) ese día. </span>}
            <span className="text-slate-300">Puedes programarlo manualmente si corresponde a su 2° encuentro del día.</span>
          </div>
        )}
      </form>

      {/* 3. PROGRAMACIONES SUGERIDAS */}
      {fechasSugeridas.length > 0 && (
        <div className="rounded-2xl bg-slate-900 border border-amber-500/40 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-black uppercase text-amber-400">
              Programaciones Sugeridas (Ajusta día/hora y aprueba)
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={aprobarTodos}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> Aprobar Todo ({fechasSugeridas.length})
              </button>
              <button
                type="button"
                onClick={() => setFechasSugeridas([])}
                className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
              >
                Descartar
              </button>
            </div>
          </div>

          {bloquesSugeridos.map((bloque) => (
            <div key={bloque} className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                <span className="text-xs font-black text-white">{bloque}</span>
                <button
                  type="button"
                  onClick={() => aprobarBloque(bloque)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[11px] font-black"
                >
                  ✓ Aprobar Bloque
                </button>
              </div>

              {fechasSugeridas
                .filter((s) => (s.bloqueSugerido || "Programación Sugerida") === bloque)
                .map((sug) => {
                  const dL = contarPartidosEquipoEnFecha(torneo.partidos, fechasSugeridas, sug.localId, sug.fecha, sug.id, true);
                  const dV = contarPartidosEquipoEnFecha(torneo.partidos, fechasSugeridas, sug.visitanteId, sug.fecha, sug.id, true);
                  const maxDup = Math.max(dL, dV);

                  return (
                    <div
                      key={sug.id}
                      className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 py-1.5 text-xs border-b border-slate-800/60 last:border-0"
                    >
                      <div className="font-bold text-slate-200">
                        {teamMap[sug.localId]?.nombre || "Local"} vs {teamMap[sug.visitanteId]?.nombre || "Visitante"}{" "}
                        <span className="text-slate-400">({sug.grupo})</span>
                        {maxDup === 1 && (
                          <span className="ml-2 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                            ⚠ 2° partido mismo día
                          </span>
                        )}
                        {maxDup >= 2 && (
                          <span className="ml-2 px-2 py-0.5 rounded bg-red-500/20 text-red-300 text-[10px] font-bold">
                            ⛔ {maxDup + 1}° partido mismo día
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="date"
                          value={sug.fecha}
                          onChange={(e) =>
                            setFechasSugeridas((prev) => prev.map((x) => (x.id === sug.id ? { ...x, fecha: e.target.value } : x)))
                          }
                          className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white"
                        />
                        <input
                          type="time"
                          value={sug.hora}
                          onChange={(e) =>
                            setFechasSugeridas((prev) => prev.map((x) => (x.id === sug.id ? { ...x, hora: e.target.value } : x)))
                          }
                          className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white"
                        />
                        <input
                          type="text"
                          value={sug.cancha}
                          onChange={(e) =>
                            setFechasSugeridas((prev) => prev.map((x) => (x.id === sug.id ? { ...x, cancha: e.target.value } : x)))
                          }
                          className="w-32 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white"
                        />
                        <button
                          type="button"
                          onClick={() => aprobarUno(sug)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold"
                        >
                          ✓ Aprobar
                        </button>
                        <button
                          type="button"
                          onClick={() => setFechasSugeridas((prev) => prev.filter((x) => x.id !== sug.id))}
                          className="px-2 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 font-bold"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
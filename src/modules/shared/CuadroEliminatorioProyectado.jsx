import React, { useMemo, useState } from "react";
import { Trophy, Settings, Save, X, Plus, Trash2, RotateCcw, Zap } from "lucide-react";

export default function CuadroEliminatorioProyectado({
  torneo,
  tablasPorGrupo = {},
  scoreKeys = ["golesLocal", "golesVisitante"],
  isAdmin = false,
  onGuardarCrucesProyectados = null,
  onGenerarPartidosEliminatorios = null
}) {
  const [editandoCruces, setEditandoCruces] = useState(false);
  const [borradorCruces, setBorradorCruces] = useState({});

  const teamMap = useMemo(() => {
    const map = {};
    (torneo?.equipos || []).forEach((e) => {
      map[e.id] = e;
    });
    return map;
  }, [torneo]);

  if (!torneo) return null;

  const [keyLocal, keyVisitante] = scoreKeys;
  const leerMarcador = (p, lado) => {
    if (!p) return null;
    const primaryKey = lado === "local" ? keyLocal : keyVisitante;
    const fallbacks =
      lado === "local"
        ? [primaryKey, "golesLocal", "puntosLocal", "setsLocal"]
        : [primaryKey, "golesVisitante", "puntosVisitante", "setsVisitante"];
    for (const k of fallbacks) {
      if (p[k] !== null && p[k] !== undefined && p[k] !== "") return p[k];
    }
    return null;
  };

  const partidosAll = torneo.partidos || [];
  const partidosElim = partidosAll.filter((p) => {
    const r = (p.ronda || p.jornada || "").toLowerCase();
    const g = (p.grupo || "").toLowerCase();
    return (
      g === "eliminatoria" ||
      g === "llaves" ||
      r.includes("octavos") ||
      r.includes("cuartos") ||
      r.includes("semifinal") ||
      r.includes("final") ||
      r.includes("eliminaci") ||
      r.includes("repechaje") ||
      r.includes("llave") ||
      r.includes("ronda") ||
      r.includes("cruzado")
    );
  });

  const partidosRegulares = partidosAll.filter((p) => !partidosElim.includes(p));
  const faseRegularTerminada =
    partidosRegulares.length > 0 &&
    partidosRegulares.every((p) => p.estado === "jugado");

  const obtenerGanador = (p) => {
    if (!p) return null;
    const ml = leerMarcador(p, "local");
    const mv = leerMarcador(p, "visitante");
    if (ml === null || mv === null) return null;
    if (Number(ml) > Number(mv)) return teamMap[p.localId] || null;
    if (Number(mv) > Number(ml)) return teamMap[p.visitanteId] || null;
    if (p.ganadorPenaltisId) return teamMap[p.ganadorPenaltisId] || null;
    return null;
  };

  const hayPartidosReales = partidosElim.length > 0;
  const fasesCfg = Array.isArray(torneo.configuracionDeportiva?.fasesConfig)
    ? torneo.configuracionDeportiva.fasesConfig
    : [];
  const fase1Cfg = fasesCfg[0];
  const gruposKeys = Object.keys(tablasPorGrupo || {});
  const numGrupos = gruposKeys.length;
  const totalEquiposTabla = gruposKeys.reduce(
    (acc, g) => acc + (tablasPorGrupo[g] || []).length,
    0
  );

  const esLigaSinFinal =
    ["liga_todos_contra_todos", "liga_partidos_aleatorios"].includes(
      torneo.configuracionDeportiva?.fasesTorneo
    ) &&
    !fasesCfg.some((f) =>
      ["eliminacion_directa", "llaves_ida_vuelta", "repechaje"].includes(f.tipo)
    );

  if (!hayPartidosReales && (esLigaSinFinal || totalEquiposTabla < 2)) {
    return null;
  }

  // Mapa de posiciones -> equipo real (solo se aplica cuando faseRegularTerminada === true)
  const cupoPorGrupo = Number(
    fase1Cfg?.clasificados ??
      (numGrupos === 1 ? Math.min(8, totalEquiposTabla) : 4)
  );
  const equipoPorEtiquetaPosicion = {};
  const opcionesFaseInicial = [];

  gruposKeys.forEach((g) => {
    const listaG = tablasPorGrupo[g] || [];
    const lim = Math.min(cupoPorGrupo, listaG.length);
    for (let i = 0; i < lim; i++) {
      const etiq = g === "General" ? `#${i + 1} General` : `${i + 1}° Grupo ${g}`;
      opcionesFaseInicial.push(etiq);
      if (listaG[i]) equipoPorEtiquetaPosicion[etiq] = listaG[i];
    }
  });
  opcionesFaseInicial.push("Cupo Repechaje / Sorteo", "Avanza Directo (Bye)", "Por definir");

  const crucesGuardados = torneo.configuracionDeportiva?.crucesProyectados || {};

  // Resuelve una etiqueta tipo "Ganador Llave 3" contra los partidos de la columna previa
  const resolverGanadorDesdeEtiqueta = (etiqueta, prevPartidos = []) => {
    if (!etiqueta) return null;
    const match = String(etiqueta).match(/(?:Llave|Semifinal)\s+(\d+)/i);
    if (!match) return null;
    const idx = Number(match[1]) - 1;
    if (idx < 0 || idx >= prevPartidos.length) return null;
    return obtenerGanador(prevPartidos[idx]);
  };

  const columnas = [];

  if (hayPartidosReales) {
    const ordenRondas = [];
    const mapaRondas = {};
    partidosElim.forEach((p) => {
      const nombreBase = (p.ronda || p.jornada || "Eliminatoria")
        .replace(/\s*\((Ida|Vuelta)\)\s*/gi, "")
        .trim();
      if (!mapaRondas[nombreBase]) {
        mapaRondas[nombreBase] = [];
        ordenRondas.push(nombreBase);
      }
      mapaRondas[nombreBase].push(p);
    });

    ordenRondas.forEach((nombreRonda) => {
      const esFinal =
        nombreRonda.toLowerCase().includes("final") &&
        !nombreRonda.toLowerCase().includes("semi");
      columnas.push({
        titulo: esFinal ? `🏆 ${nombreRonda}` : nombreRonda,
        partidos: mapaRondas[nombreRonda],
        esFinal,
        esReal: true
      });
    });

    // Proyectar rondas faltantes hasta la Gran Final respetando crucesGuardados
    let ultimaCol = columnas[columnas.length - 1];
    while (ultimaCol && !ultimaCol.esFinal && ultimaCol.partidos.length > 1) {
      const colIdx = columnas.length;
      const prevPartidos = ultimaCol.partidos;
      const customCol = Array.isArray(crucesGuardados[colIdx]) && crucesGuardados[colIdx].length > 0
        ? crucesGuardados[colIdx]
        : null;

      let sigPartidos = [];
      if (customCol) {
        sigPartidos = customCol.map((c, i) => {
          const ganA = resolverGanadorDesdeEtiqueta(c.local, prevPartidos);
          const ganB = resolverGanadorDesdeEtiqueta(c.visitante, prevPartidos);
          return {
            id: `auto_proj_${colIdx}_${i}`,
            localId: ganA?.id || "",
            visitanteId: ganB?.id || "",
            placeholderLocal: c.local || `Ganador Llave ${i * 2 + 1}`,
            placeholderVisitante: c.visitante || `Ganador Llave ${i * 2 + 2}`
          };
        });
      } else {
        const cantSig = Math.ceil(prevPartidos.length / 2);
        for (let i = 0; i < cantSig; i++) {
          const etiqA = `Ganador Llave ${i * 2 + 1}`;
          const etiqB = i * 2 + 1 < prevPartidos.length ? `Ganador Llave ${i * 2 + 2}` : "Cupo Repechaje / Sorteo";
          const ganA = resolverGanadorDesdeEtiqueta(etiqA, prevPartidos);
          const ganB = resolverGanadorDesdeEtiqueta(etiqB, prevPartidos);
          sigPartidos.push({
            id: `auto_proj_${colIdx}_${i}`,
            localId: ganA?.id || "",
            visitanteId: ganB?.id || "",
            placeholderLocal: etiqA,
            placeholderVisitante: etiqB
          });
        }
      }

      const esSigFinal = sigPartidos.length === 1;
      const tituloSig = esSigFinal
        ? "🏆 Gran Final"
        : sigPartidos.length === 2
          ? "Semifinales"
          : sigPartidos.length === 4
            ? "Cuartos de Final"
            : `Ronda (${sigPartidos.length} Llaves)`;

      ultimaCol = { titulo: tituloSig, partidos: sigPartidos, esFinal: esSigFinal, esReal: false };
      columnas.push(ultimaCol);
    }
  } else {
    // PROYECCIÓN COMPLETA POR UBICACIONES CON SOPORTE DE CRUCES PERSONALIZADOS EN CADA FASE
    const customCol0 = Array.isArray(crucesGuardados[0]) && crucesGuardados[0].length > 0
      ? crucesGuardados[0]
      : null;

    const llavesIniciales = [];
    if (customCol0) {
      customCol0.forEach((c, i) => {
        const eqA = faseRegularTerminada ? equipoPorEtiquetaPosicion[c.local] : null;
        const eqB = faseRegularTerminada ? equipoPorEtiquetaPosicion[c.visitante] : null;
        llavesIniciales.push({
          id: `proj_r1_${i}`,
          localId: eqA?.id || "",
          visitanteId: eqB?.id || "",
          placeholderLocal: c.local || "Por definir",
          placeholderVisitante: c.visitante || "Por definir"
        });
      });
    } else if (numGrupos === 2) {
      const gA = gruposKeys[0];
      const gB = gruposKeys[1];
      const listaA = tablasPorGrupo[gA] || [];
      const listaB = tablasPorGrupo[gB] || [];
      const cupoReal = Math.min(cupoPorGrupo, Math.max(listaA.length, listaB.length));

      for (let i = 0; i < cupoReal; i++) {
        const posA = i + 1;
        const posB = cupoReal - i;
        const eqA = listaA[i];
        const eqB = listaB[cupoReal - 1 - i];
        const etiqA = `${posA}° Grupo ${gA}`;
        const etiqB = `${posB}° Grupo ${gB}`;

        llavesIniciales.push({
          id: `proj_r1_${i}`,
          localId: faseRegularTerminada && eqA ? eqA.id : "",
          visitanteId: faseRegularTerminada && eqB ? eqB.id : "",
          placeholderLocal: etiqA,
          placeholderVisitante: etiqB
        });
      }
    } else {
      const seeds = [];
      gruposKeys.forEach((g) => {
        const listaG = tablasPorGrupo[g] || [];
        const lim = Math.min(cupoPorGrupo, listaG.length);
        for (let i = 0; i < lim; i++) {
          seeds.push({
            eq: listaG[i],
            etiqueta: g === "General" ? `#${i + 1} General` : `${i + 1}° Grupo ${g}`
          });
        }
      });
      const totalS = seeds.length;
      const mitad = Math.ceil(totalS / 2);
      for (let i = 0; i < mitad; i++) {
        const sA = seeds[i];
        const sB = seeds[totalS - 1 - i];
        const distinto = sB && sB !== sA;
        llavesIniciales.push({
          id: `proj_r1_${i}`,
          localId: faseRegularTerminada && sA?.eq ? sA.eq.id : "",
          visitanteId: faseRegularTerminada && distinto && sB?.eq ? sB.eq.id : "",
          placeholderLocal: sA?.etiqueta || "Por definir",
          placeholderVisitante: distinto ? sB.etiqueta : "Avanza Directo (Bye)"
        });
      }
    }

    if (llavesIniciales.length > 0) {
      const fasesElimCfg = fasesCfg.slice(1);
      const cantR1 = llavesIniciales.length;
      const tituloR1 =
        fasesElimCfg[0]?.nombre ||
        (cantR1 === 1
          ? "🏆 Gran Final"
          : cantR1 === 2
            ? "Semifinales"
            : cantR1 === 4
              ? "Cuartos de Final"
              : cantR1 === 8
                ? "Octavos de Final"
                : `Primera Ronda (${cantR1} Llaves)`);

      columnas.push({
        titulo: tituloR1,
        partidos: llavesIniciales,
        esFinal: cantR1 === 1,
        esReal: false
      });

      let prevCount = cantR1;
      let rondaIdx = 1;
      while (prevCount > 1 && rondaIdx < 6) {
        const customCol = Array.isArray(crucesGuardados[rondaIdx]) && crucesGuardados[rondaIdx].length > 0
          ? crucesGuardados[rondaIdx]
          : null;

        const sigCount = customCol ? customCol.length : Math.ceil(prevCount / 2);
        const esFinal = sigCount === 1;
        const partidosSig = [];

        if (customCol) {
          customCol.forEach((c, i) => {
            partidosSig.push({
              id: `proj_r${rondaIdx + 1}_${i}`,
              localId: "",
              visitanteId: "",
              placeholderLocal: c.local || "Por definir",
              placeholderVisitante: c.visitante || "Por definir"
            });
          });
        } else {
          for (let i = 0; i < sigCount; i++) {
            const idxA = i * 2 + 1;
            const idxB = i * 2 + 2;
            partidosSig.push({
              id: `proj_r${rondaIdx + 1}_${i}`,
              localId: "",
              visitanteId: "",
              placeholderLocal: esFinal ? "Ganador Semifinal 1" : `Ganador Llave ${idxA}`,
              placeholderVisitante: esFinal
                ? "Ganador Semifinal 2"
                : idxB <= prevCount
                  ? `Ganador Llave ${idxB}`
                  : "Cupo Repechaje / Sorteo"
            });
          }
        }

        const tituloSig =
          fasesElimCfg[rondaIdx]?.nombre ||
          (esFinal
            ? "🏆 Gran Final"
            : sigCount === 2
              ? "Semifinales"
              : sigCount === 4
                ? "Cuartos de Final"
                : `Ronda ${rondaIdx + 1} (${sigCount} Llaves)`);

        columnas.push({
          titulo: esFinal && !tituloSig.includes("🏆") ? `🏆 ${tituloSig}` : tituloSig,
          partidos: partidosSig,
          esFinal,
          esReal: false
        });
        prevCount = sigCount;
        rondaIdx += 1;
      }
    }
  }

  if (columnas.length === 0) return null;

  const abrirEditorCruces = () => {
    const inicial = {};
    columnas.forEach((col, cIdx) => {
      if (!col.esReal) {
        inicial[cIdx] = col.partidos.map((p) => ({
          local: p.placeholderLocal || "Por definir",
          visitante: p.placeholderVisitante || "Por definir"
        }));
      }
    });
    setBorradorCruces(inicial);
    setEditandoCruces(true);
  };

  const obtenerOpcionesParaColumna = (colIdx) => {
    if (colIdx === 0) return opcionesFaseInicial;
    const prevLista = editandoCruces && borradorCruces[colIdx - 1]
      ? borradorCruces[colIdx - 1]
      : columnas[colIdx - 1]?.partidos || [];
    const prevEsSemi = prevLista.length === 2;
    const opts = prevLista.map((_, i) =>
      prevEsSemi ? `Ganador Semifinal ${i + 1}` : `Ganador Llave ${i + 1}`
    );
    opts.push(
      "Cupo Repechaje / Sorteo",
      "Ganador Partido Extra (Tapazo)",
      "Mejor Perdedor",
      "Avanza Directo (Bye)",
      "Por definir"
    );
    return opts;
  };

  const aplicarPresetColumna = (colIdx, modo) => {
    const prevLista = borradorCruces[colIdx - 1] || columnas[colIdx - 1]?.partidos || [];
    const n = prevLista.length;
    if (colIdx === 0 || n < 2) return;
    const pref = n === 2 ? "Ganador Semifinal" : "Ganador Llave";
    const nuevos = [];
    const pares = Math.ceil(n / 2);

    if (modo === "extremos") {
      for (let i = 0; i < pares; i++) {
        const bIdx = n - i;
        nuevos.push({
          local: `${pref} ${i + 1}`,
          visitante: i + 1 < bIdx ? `${pref} ${bIdx}` : "Cupo Repechaje / Sorteo"
        });
      }
    } else if (modo === "alternado") {
      const mitad = Math.ceil(n / 2);
      for (let i = 0; i < mitad; i++) {
        const bIdx = i + 1 + mitad;
        nuevos.push({
          local: `${pref} ${i + 1}`,
          visitante: bIdx <= n ? `${pref} ${bIdx}` : "Cupo Repechaje / Sorteo"
        });
      }
    } else {
      for (let i = 0; i < pares; i++) {
        const bIdx = i * 2 + 2;
        nuevos.push({
          local: `${pref} ${i * 2 + 1}`,
          visitante: bIdx <= n ? `${pref} ${bIdx}` : "Cupo Repechaje / Sorteo"
        });
      }
    }
    setBorradorCruces((prev) => ({ ...prev, [colIdx]: nuevos }));
  };

  const guardarEdicionCruces = () => {
    if (onGuardarCrucesProyectados) {
      onGuardarCrucesProyectados(borradorCruces);
    }
    setEditandoCruces(false);
  };

  const restablecerCrucesDefecto = () => {
    if (!confirm("¿Restablecer todos los cruces proyectados al orden automático por defecto?")) return;
    if (onGuardarCrucesProyectados) {
      onGuardarCrucesProyectados({});
    }
    setEditandoCruces(false);
  };

  const siguienteRondaGenerable = useMemo(() => {
    if (!isAdmin || !onGenerarPartidosEliminatorios || editandoCruces) return null;

    if (!hayPartidosReales) {
      const col0 = columnas[0];
      if (!col0 || col0.esReal) return null;
      const validos = (col0.partidos || []).filter((p) => p.localId && p.visitanteId && p.localId !== p.visitanteId);
      if (validos.length === 0) return null;
      const tituloLimpio = (col0.titulo || "Fase Final").replace(/^[^\wÁÉÍÓÚÑáéíóúñ]+/, "").trim();
      return {
        tituloRonda: tituloLimpio,
        cruces: validos.map((p, idx) => ({
          llaveNum: idx + 1,
          localId: p.localId,
          visitanteId: p.visitanteId
        }))
      };
    }

    // Si ya hay partidos reales, revisar si la última ronda real ya tiene ganadores definidos y falta la siguiente ronda
    let lastRealIdx = -1;
    columnas.forEach((c, i) => {
      if (c.esReal) lastRealIdx = i;
    });
    if (lastRealIdx === -1) return null;
    const colReal = columnas[lastRealIdx];
    const colSig = columnas[lastRealIdx + 1];
    if (!colSig || colSig.esReal) return null;

    const validosSig = (colSig.partidos || []).filter((p) => p.localId && p.visitanteId && p.localId !== p.visitanteId);
    if (validosSig.length === 0) return null;

    const tituloSigLimpio = (colSig.titulo || "Siguiente Ronda").replace(/^[^\wÁÉÍÓÚÑáéíóúñ]+/, "").trim();
    return {
      tituloRonda: tituloSigLimpio,
      cruces: validosSig.map((p, idx) => ({
        llaveNum: idx + 1,
        localId: p.localId,
        visitanteId: p.visitanteId
      }))
    };
  }, [isAdmin, onGenerarPartidosEliminatorios, editandoCruces, hayPartidosReales, columnas]);

  const handleGenerarLlavesEnProgramacion = () => {
    if (!siguienteRondaGenerable || !onGenerarPartidosEliminatorios) return;
    const { tituloRonda, cruces } = siguienteRondaGenerable;
    const fTorneo = String(torneo?.configuracionDeportiva?.fasesTorneo || "");
    const esIdaVuelta =
      fTorneo.includes("ida_vuelta") ||
      fasesCfg.some((f) => f.tipo === "llaves_ida_vuelta" && (f.nombre || "").toLowerCase() === tituloRonda.toLowerCase());

    const totalPartidosCrear = esIdaVuelta ? cruces.length * 2 : cruces.length;
    const resumen = cruces
      .map((c) => `- Llave ${c.llaveNum}: ${teamMap[c.localId]?.nombre || "Local"} vs ${teamMap[c.visitanteId]?.nombre || "Visitante"}`)
      .join("\n");

    const ok = window.confirm(
      `GENERAR ${tituloRonda.toUpperCase()} EN PROGRAMACION\n\n` +
      `Se crearan ${totalPartidosCrear} partido(s)${esIdaVuelta ? " (Ida y Vuelta)" : " (Partido Unico)"}:\n\n` +
      `${resumen}\n\nConfirmas crear estas llaves ahora en Fechas y Resultados?`
    );
    if (!ok) return;

    const sedeDefecto = torneo?.sedes?.[0]?.nombre || "Cancha Principal";
    const nuevosPartidos = [];
    const baseTs = Date.now();

    cruces.forEach((c, idx) => {
      if (esIdaVuelta) {
        nuevosPartidos.push({
          id: `elim_${baseTs}_${idx}_ida`,
          grupo: "Eliminatoria",
          ronda: `${tituloRonda} (Ida)`,
          jornada: `${tituloRonda} - Ida`,
          localId: c.localId,
          visitanteId: c.visitanteId,
          fecha: "",
          hora: "",
          sede: sedeDefecto,
          estado: "pendiente"
        });
        nuevosPartidos.push({
          id: `elim_${baseTs}_${idx}_vta`,
          grupo: "Eliminatoria",
          ronda: `${tituloRonda} (Vuelta)`,
          jornada: `${tituloRonda} - Vuelta`,
          localId: c.visitanteId,
          visitanteId: c.localId,
          fecha: "",
          hora: "",
          sede: sedeDefecto,
          estado: "pendiente"
        });
      } else {
        nuevosPartidos.push({
          id: `elim_${baseTs}_${idx}`,
          grupo: "Eliminatoria",
          ronda: tituloRonda,
          jornada: tituloRonda,
          localId: c.localId,
          visitanteId: c.visitanteId,
          fecha: "",
          hora: "",
          sede: sedeDefecto,
          estado: "pendiente"
        });
      }
    });

    onGenerarPartidosEliminatorios(nuevosPartidos, tituloRonda);
  };

  const partidoFinal = columnas[columnas.length - 1]?.partidos?.[0];
  const campeon = obtenerGanador(partidoFinal);

  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black uppercase text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" /> Cuadro del Torneo · Proyección hasta la Final
          </h3>
          <p className="text-xs text-slate-400">
            {editandoCruces
              ? "Modo edición activo: elige libremente qué llave o posición enfrenta a cuál en cada fase y guarda para actualizar la vista general."
              : hayPartidosReales
                ? "Sincronizado en tiempo real con las llaves y marcadores oficiales."
                : faseRegularTerminada
                  ? "Fase regular completada: los equipos clasificados ocupan automáticamente sus ubicaciones."
                  : "Proyección por ubicaciones (1° Grupo A, 2° Grupo B...). Los nombres se asignarán automáticamente al definirse cada fase."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {campeon && !editandoCruces && (
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-black">
              🏆 CAMPEÓN: {campeon.nombre}
            </div>
          )}

          {siguienteRondaGenerable && (
            <button
              type="button"
              onClick={handleGenerarLlavesEnProgramacion}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow transition"
            >
              <Zap className="w-3.5 h-3.5" /> Generar {siguienteRondaGenerable.tituloRonda} ({siguienteRondaGenerable.cruces.length} llaves)
            </button>
          )}

          {isAdmin && onGuardarCrucesProyectados && !editandoCruces && (
            <button
              type="button"
              onClick={abrirEditorCruces}
              className="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-black inline-flex items-center gap-1.5 transition"
            >
              <Settings className="w-3.5 h-3.5" /> Editar Cruces de Llaves
            </button>
          )}

          {editandoCruces && (
            <>
              <button
                type="button"
                onClick={restablecerCrucesDefecto}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restablecer
              </button>
              <button
                type="button"
                onClick={() => setEditandoCruces(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Cancelar
              </button>
              <button
                type="button"
                onClick={guardarEdicionCruces}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow"
              >
                <Save className="w-3.5 h-3.5" /> Guardar Diseño de Cruces
              </button>
            </>
          )}
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div
          className="min-w-[680px] grid gap-4"
          style={{ gridTemplateColumns: `repeat(${columnas.length}, minmax(225px, 1fr))` }}
        >
          {columnas.map((col, colIdx) => {
            const listaEditable = editandoCruces && !col.esReal ? borradorCruces[colIdx] || [] : null;
            const opcionesCol = listaEditable ? obtenerOpcionesParaColumna(colIdx) : [];

            return (
              <div key={colIdx} className="flex flex-col justify-around space-y-3">
                <div className="space-y-1.5">
                  <div
                    className={`text-center py-1.5 px-2 rounded-lg text-[11px] font-black uppercase ${
                      col.esFinal
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                        : "bg-slate-950 text-cyan-300 border border-slate-800"
                    }`}
                  >
                    {col.titulo}
                  </div>

                  {listaEditable && colIdx > 0 && (
                    <div className="flex flex-wrap justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => aplicarPresetColumna(colIdx, "extremos")}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-cyan-300"
                      >
                        1 vs Últ.
                      </button>
                      <button
                        type="button"
                        onClick={() => aplicarPresetColumna(colIdx, "alternado")}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-emerald-300"
                      >
                        1 vs 3
                      </button>
                      <button
                        type="button"
                        onClick={() => aplicarPresetColumna(colIdx, "secuencial")}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-300"
                      >
                        1 vs 2
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex-1 flex flex-col justify-around gap-3">
                  {listaEditable ? (
                    <>
                      {listaEditable.map((cruce, pIdx) => {
                        const optsLocal = opcionesCol.includes(cruce.local)
                          ? opcionesCol
                          : [cruce.local, ...opcionesCol];
                        const optsVis = opcionesCol.includes(cruce.visitante)
                          ? opcionesCol
                          : [cruce.visitante, ...opcionesCol];

                        return (
                          <div
                            key={`edit_${colIdx}_${pIdx}`}
                            className={`rounded-xl bg-slate-950 border p-2.5 space-y-2 shadow-sm ${
                              col.esFinal ? "border-amber-500/50" : "border-cyan-500/40"
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px] font-bold text-cyan-400 px-1">
                              <span>{col.esFinal ? "Final" : `Llave ${pIdx + 1}`}</span>
                              {listaEditable.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBorradorCruces((prev) => ({
                                      ...prev,
                                      [colIdx]: prev[colIdx].filter((_, i) => i !== pIdx)
                                    }))
                                  }
                                  className="text-red-400 hover:text-red-300"
                                  title="Quitar llave"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>

                            <select
                              value={cruce.local}
                              onChange={(e) =>
                                setBorradorCruces((prev) => ({
                                  ...prev,
                                  [colIdx]: prev[colIdx].map((x, i) =>
                                    i === pIdx ? { ...x, local: e.target.value } : x
                                  )
                                }))
                              }
                              className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-semibold"
                            >
                              {optsLocal.map((op) => (
                                <option key={op} value={op}>
                                  {op}
                                </option>
                              ))}
                            </select>

                            <div className="text-center text-[10px] font-black text-slate-500">VS</div>

                            <select
                              value={cruce.visitante}
                              onChange={(e) =>
                                setBorradorCruces((prev) => ({
                                  ...prev,
                                  [colIdx]: prev[colIdx].map((x, i) =>
                                    i === pIdx ? { ...x, visitante: e.target.value } : x
                                  )
                                }))
                              }
                              className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-semibold"
                            >
                              {optsVis.map((op) => (
                                <option key={op} value={op}>
                                  {op}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() =>
                          setBorradorCruces((prev) => ({
                            ...prev,
                            [colIdx]: [
                              ...(prev[colIdx] || []),
                              { local: opcionesCol[0] || "Por definir", visitante: "Cupo Repechaje / Sorteo" }
                            ]
                          }))
                        }
                        className="w-full py-1.5 rounded-xl border border-dashed border-slate-700 hover:border-cyan-500/50 text-[11px] font-bold text-slate-400 hover:text-cyan-300 inline-flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Agregar Llave
                      </button>
                    </>
                  ) : (
                    col.partidos.map((p, pIdx) => {
                      const eqL = p.localId ? teamMap[p.localId] : null;
                      const eqV = p.visitanteId ? teamMap[p.visitanteId] : null;
                      const ml = leerMarcador(p, "local");
                      const mv = leerMarcador(p, "visitante");
                      const ganador = obtenerGanador(p);
                      const jugado = ml !== null && mv !== null;
                      const ganoL = jugado && ganador && eqL && ganador.id === eqL.id;
                      const ganoV = jugado && ganador && eqV && ganador.id === eqV.id;

                      return (
                        <div
                          key={p.id}
                          className={`rounded-xl bg-slate-950 border p-2.5 space-y-1.5 shadow-sm ${
                            col.esFinal ? "border-amber-500/40" : "border-slate-800"
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 px-1">
                            <span>{col.esFinal ? "Final" : `Llave ${pIdx + 1}`}</span>
                            {p.jornada && <span className="truncate max-w-[120px]">{p.jornada}</span>}
                          </div>

                          <div
                            className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs ${
                              ganoL
                                ? "bg-emerald-500/15 text-emerald-300 font-black"
                                : eqL
                                  ? "text-white font-bold"
                                  : "text-cyan-300/90 font-semibold italic"
                            }`}
                          >
                            <span className="truncate">
                              {eqL ? eqL.nombre : p.placeholderLocal || "Por definir"}
                            </span>
                            <span className="font-mono font-black shrink-0">{jugado ? ml : "-"}</span>
                          </div>

                          <div
                            className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs ${
                              ganoV
                                ? "bg-emerald-500/15 text-emerald-300 font-black"
                                : eqV
                                  ? "text-white font-bold"
                                  : "text-cyan-300/90 font-semibold italic"
                            }`}
                          >
                            <span className="truncate">
                              {eqV ? eqV.nombre : p.placeholderVisitante || "Por definir"}
                            </span>
                            <span className="font-mono font-black shrink-0">{jugado ? mv : "-"}</span>
                          </div>

                          {jugado && Number(ml) === Number(mv) && ganador && (
                            <div className="text-[10px] text-center text-amber-300 font-bold pt-0.5">
                              Avanza: {ganador.nombre}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
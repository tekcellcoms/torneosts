import React, { useMemo } from "react";
import { Trophy } from "lucide-react";

export default function CuadroEliminatorioProyectado({
  torneo,
  tablasPorGrupo = {},
  scoreKeys = ["golesLocal", "golesVisitante"]
}) {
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
        esFinal
      });
    });

    // Proyectar automáticamente las rondas faltantes hasta la Gran Final
    let ultimaCol = columnas[columnas.length - 1];
    while (ultimaCol && !ultimaCol.esFinal && ultimaCol.partidos.length > 1) {
      const prevPartidos = ultimaCol.partidos;
      const sigPartidos = [];
      const cantSig = Math.ceil(prevPartidos.length / 2);

      for (let i = 0; i < cantSig; i++) {
        const pA = prevPartidos[i * 2];
        const pB = prevPartidos[i * 2 + 1];
        const ganA = obtenerGanador(pA);
        const ganB = obtenerGanador(pB);
        sigPartidos.push({
          id: `auto_proj_${columnas.length}_${i}`,
          localId: ganA?.id || "",
          visitanteId: ganB?.id || "",
          placeholderLocal: ganA?.nombre || `Ganador Llave ${i * 2 + 1}`,
          placeholderVisitante: pB
            ? ganB?.nombre || `Ganador Llave ${i * 2 + 2}`
            : "Avanza Directo / Repechaje"
        });
      }

      const esSigFinal = sigPartidos.length === 1;
      const tituloSig = esSigFinal
        ? "🏆 Gran Final"
        : sigPartidos.length === 2
          ? "Semifinales"
          : sigPartidos.length === 4
            ? "Cuartos de Final"
            : `Ronda (${sigPartidos.length} Llaves)`;

      ultimaCol = { titulo: tituloSig, partidos: sigPartidos, esFinal: esSigFinal };
      columnas.push(ultimaCol);
    }
  } else {
    // PROYECCIÓN POR UBICACIONES (1° Grupo A, 2° Grupo B...) HASTA QUE CADA FASE SE DEFINA
    const cupoPorGrupo = Number(
      fase1Cfg?.clasificados ??
        (numGrupos === 1 ? Math.min(8, totalEquiposTabla) : 4)
    );

    const llavesIniciales = [];
    if (numGrupos === 2) {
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
        esFinal: cantR1 === 1
      });

      let prevCount = cantR1;
      let rondaIdx = 1;
      while (prevCount > 1) {
        const sigCount = Math.ceil(prevCount / 2);
        const esFinal = sigCount === 1;
        const partidosSig = [];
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
          esFinal
        });
        prevCount = sigCount;
        rondaIdx += 1;
      }
    }
  }

  if (columnas.length === 0) return null;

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
            {hayPartidosReales
              ? "Sincronizado en tiempo real con las llaves y marcadores oficiales."
              : faseRegularTerminada
                ? "Fase regular completada: los equipos clasificados ocupan automáticamente sus ubicaciones."
                : "Proyección por ubicaciones (1° Grupo A, 2° Grupo B...). Los nombres se asignarán automáticamente al definirse cada fase."}
          </p>
        </div>
        {campeon && (
          <div className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-black">
            🏆 CAMPEÓN: {campeon.nombre}
          </div>
        )}
      </div>

      <div className="overflow-x-auto pb-2">
        <div
          className="min-w-[680px] grid gap-4"
          style={{ gridTemplateColumns: `repeat(${columnas.length}, minmax(215px, 1fr))` }}
        >
          {columnas.map((col, colIdx) => (
            <div key={colIdx} className="flex flex-col justify-around space-y-3">
              <div
                className={`text-center py-1.5 px-2 rounded-lg text-[11px] font-black uppercase ${
                  col.esFinal
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                    : "bg-slate-950 text-cyan-300 border border-slate-800"
                }`}
              >
                {col.titulo}
              </div>

              <div className="flex-1 flex flex-col justify-around gap-3">
                {col.partidos.map((p, pIdx) => {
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
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
// Motor compartido de programación y llaves para todos los deportes (Fútbol, Baloncesto, Voleibol, Raqueta)

export function contarPartidosEquipoEnFecha(
  partidosOficiales = [],
  partidosSugeridos = [],
  eqId,
  fechaStr,
  excluirId = null,
  incluirSugeridos = true
) {
  if (!eqId || !fechaStr) return 0;
  const enOficiales = (partidosOficiales || []).filter(
    (p) => p.id !== excluirId && p.fecha === fechaStr && (p.localId === eqId || p.visitanteId === eqId)
  ).length;
  if (!incluirSugeridos) return enOficiales;
  const enSugeridos = (partidosSugeridos || []).filter(
    (s) => s.id !== excluirId && s.fecha === fechaStr && (s.localId === eqId || s.visitanteId === eqId)
  ).length;
  return enOficiales + enSugeridos;
}

export function ordenarPartidosDescendente(partidos = []) {
  return [...(partidos || [])].sort((a, b) => {
    const aPend = a.estado !== "jugado";
    const bPend = b.estado !== "jugado";
    if (aPend && !bPend) return -1;
    if (!aPend && bPend) return 1;
    const fechaA = `${a.fecha || "0000-00-00"} ${a.hora || "00:00"}`;
    const fechaB = `${b.fecha || "0000-00-00"} ${b.hora || "00:00"}`;
    return fechaB.localeCompare(fechaA);
  });
}

export function formatearEncabezadoPartido(p) {
  if (!p) return "";
  const partes = [];
  const fechaHora = [p.fecha, p.hora].filter(Boolean).join(" ");
  if (fechaHora) partes.push(fechaHora);
  if (p.grupo) partes.push(`Grupo ${p.grupo}`);
  if (p.cancha) partes.push(p.cancha);
  const jLimpia = (p.jornada || "").trim();
  if (jLimpia && !/^fecha\s+\d+$/i.test(jLimpia) && !/^jornada\s+\d+$/i.test(jLimpia)) {
    partes.push(jLimpia);
  }
  return partes.join(" · ");
}

export function generarSugerenciasRoundRobin({ torneo, matchFactory, prefixId = "sug" }) {
  const partidosAll = torneo?.partidos || [];
  const equiposAll = torneo?.equipos || [];
  if (equiposAll.length < 2) {
    return { error: "Inscribe al menos 2 equipos para generar programación sugerida.", sugeridos: [] };
  }

  const esLigaAleatoria =
    torneo?.configuracionDeportiva?.fasesTorneo === "liga_partidos_aleatorios" ||
    (equiposAll.length > 20 && Number(torneo?.configuracionDeportiva?.numeroGrupos ?? 2) === 1);
  const metaPartidosLiga = Number(torneo?.configuracionDeportiva?.partidosPorEquipoLiga ?? 10);

  const paresExistentes = new Set();
  const conteoPartidosEquipo = {};
  const historialHorasEquipo = {};
  const partidosPorEquipoDia = {};

  const marcarEquipoEnDia = (fechaStr, eqId) => {
    if (!fechaStr || !eqId) return;
    if (!partidosPorEquipoDia[fechaStr]) partidosPorEquipoDia[fechaStr] = {};
    partidosPorEquipoDia[fechaStr][eqId] = (partidosPorEquipoDia[fechaStr][eqId] || 0) + 1;
  };

  equiposAll.forEach((eq) => {
    conteoPartidosEquipo[eq.id] = 0;
    historialHorasEquipo[eq.id] = {};
  });

  partidosAll.forEach((p) => {
    const key = [p.localId, p.visitanteId].sort().join("_");
    paresExistentes.add(key);
    if (conteoPartidosEquipo[p.localId] !== undefined) conteoPartidosEquipo[p.localId] += 1;
    if (conteoPartidosEquipo[p.visitanteId] !== undefined) conteoPartidosEquipo[p.visitanteId] += 1;
    if (p.fecha) {
      marcarEquipoEnDia(p.fecha, p.localId);
      marcarEquipoEnDia(p.fecha, p.visitanteId);
    }
    if (p.hora) {
      if (historialHorasEquipo[p.localId]) {
        historialHorasEquipo[p.localId][p.hora] = (historialHorasEquipo[p.localId][p.hora] || 0) + 1;
      }
      if (historialHorasEquipo[p.visitanteId]) {
        historialHorasEquipo[p.visitanteId][p.hora] = (historialHorasEquipo[p.visitanteId][p.hora] || 0) + 1;
      }
    }
  });

  const faltantes = [];

  if (esLigaAleatoria) {
    const candidatos = [...equiposAll];
    let progreso = true;
    let rondaCont = 1;
    while (progreso) {
      progreso = false;
      candidatos.sort((a, b) => (conteoPartidosEquipo[a.id] || 0) - (conteoPartidosEquipo[b.id] || 0));
      const usadosRonda = new Set();
      for (let i = 0; i < candidatos.length; i++) {
        const a = candidatos[i];
        if (usadosRonda.has(a.id) || (conteoPartidosEquipo[a.id] || 0) >= metaPartidosLiga) continue;
        const posiblesRivales = candidatos
          .filter((b) => {
            if (b.id === a.id || usadosRonda.has(b.id)) return false;
            if ((conteoPartidosEquipo[b.id] || 0) >= metaPartidosLiga) return false;
            return !paresExistentes.has([a.id, b.id].sort().join("_"));
          })
          .sort(() => Math.random() - 0.5);

        if (posiblesRivales.length > 0) {
          const b = posiblesRivales[0];
          paresExistentes.add([a.id, b.id].sort().join("_"));
          usadosRonda.add(a.id);
          usadosRonda.add(b.id);
          conteoPartidosEquipo[a.id] += 1;
          conteoPartidosEquipo[b.id] += 1;
          faltantes.push({ grupo: "General", localId: a.id, visitanteId: b.id, rondaNum: rondaCont });
          progreso = true;
        }
      }
      rondaCont += 1;
    }
  } else {
    // Round-Robin (método del círculo) por grupo
    const gruposMap = {};
    equiposAll.forEach((eq) => {
      const g = eq.grupo || "General";
      if (!gruposMap[g]) gruposMap[g] = [];
      gruposMap[g].push(eq);
    });

    Object.entries(gruposMap).forEach(([g, lista]) => {
      const rotacion = [...lista];
      if (rotacion.length % 2 !== 0) rotacion.push(null);
      const n = rotacion.length;
      const totalRondas = n - 1;
      const mitad = n / 2;

      for (let r = 0; r < totalRondas; r++) {
        for (let i = 0; i < mitad; i++) {
          const a = rotacion[i];
          const b = rotacion[n - 1 - i];
          if (a && b) {
            const key = [a.id, b.id].sort().join("_");
            if (!paresExistentes.has(key)) {
              faltantes.push({ grupo: g, localId: a.id, visitanteId: b.id, rondaNum: r + 1 });
              paresExistentes.add(key);
            }
          }
        }
        const ultimo = rotacion.pop();
        rotacion.splice(1, 0, ultimo);
      }
    });

    faltantes.sort((a, b) => (a.rondaNum || 1) - (b.rondaNum || 1));
  }

  if (faltantes.length === 0) {
    return { error: "No hay cruces pendientes por sugerir con la configuración actual.", sugeridos: [] };
  }

  const obtenerTurnosPorDiaSemana = (dow) => {
    if (dow === 6) return ["17:00", "17:50", "18:40", "19:30", "20:20", "21:10", "22:00"];
    if (dow === 0) return ["09:00", "09:50", "10:40", "11:30", "12:20", "13:10", "14:00", "14:50", "15:40", "16:30", "17:20"];
    return ["19:00", "19:50", "20:40", "21:30"];
  };

  const diasCalendario = [];
  let cursor = new Date();
  cursor.setDate(cursor.getDate() + 1);
  while (diasCalendario.length < 90) {
    const dow = cursor.getDay();
    if (dow !== 1) {
      diasCalendario.push({
        fechaStr: cursor.toISOString().split("T")[0],
        turnosLibres: [...obtenerTurnosPorDiaSemana(dow)]
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  const sedeDef = torneo?.sedes?.[0]?.nombre || "Cancha Principal";
  const pendientes = [...faltantes];
  const sugeridos = [];
  let diaIdx = 0;

  while (pendientes.length > 0 && diaIdx < diasCalendario.length) {
    const diaActual = diasCalendario[diaIdx];

    while (diaActual.turnosLibres.length > 0 && pendientes.length > 0) {
      // Regla estricta automática: máximo 1 partido por día por equipo
      const idxDisp = pendientes.findIndex((m) => {
        const pjL = partidosPorEquipoDia[diaActual.fechaStr]?.[m.localId] || 0;
        const pjV = partidosPorEquipoDia[diaActual.fechaStr]?.[m.visitanteId] || 0;
        return pjL === 0 && pjV === 0;
      });

      if (idxDisp === -1) break;

      const partido = pendientes.splice(idxDisp, 1)[0];

      let mejorTurnoIdx = 0;
      let menorRep = Infinity;
      diaActual.turnosLibres.forEach((hCand, idxT) => {
        const rep =
          (historialHorasEquipo[partido.localId]?.[hCand] || 0) +
          (historialHorasEquipo[partido.visitanteId]?.[hCand] || 0);
        if (rep < menorRep) {
          menorRep = rep;
          mejorTurnoIdx = idxT;
        }
      });

      const horaAsignada = diaActual.turnosLibres.splice(mejorTurnoIdx, 1)[0];
      marcarEquipoEnDia(diaActual.fechaStr, partido.localId);
      marcarEquipoEnDia(diaActual.fechaStr, partido.visitanteId);

      if (historialHorasEquipo[partido.localId]) {
        historialHorasEquipo[partido.localId][horaAsignada] = (historialHorasEquipo[partido.localId][horaAsignada] || 0) + 1;
      }
      if (historialHorasEquipo[partido.visitanteId]) {
        historialHorasEquipo[partido.visitanteId][horaAsignada] = (historialHorasEquipo[partido.visitanteId][horaAsignada] || 0) + 1;
      }

      const base = {
        id: `${prefixId}_${Date.now()}_${sugeridos.length}`,
        bloqueSugerido: `Ronda ${partido.rondaNum || 1} (Sugerida)`,
        jornada: "",
        grupo: partido.grupo,
        fecha: diaActual.fechaStr,
        hora: horaAsignada,
        cancha: sedeDef,
        localId: partido.localId,
        visitanteId: partido.visitanteId,
        estado: "pendiente"
      };

      sugeridos.push(matchFactory ? matchFactory(base) : base);
    }

    diaIdx += 1;
  }

  return { error: null, sugeridos };
}

export function calcularLlavesEliminatorias({
  torneo,
  tablasPorGrupo = {},
  origen = "tablas",
  cuposPorGrupo = 4,
  tipoCruce = "cruzado_extremos",
  scoreKeys = ["golesLocal", "golesVisitante"]
}) {
  const equipos = torneo?.equipos || [];
  const teamMap = {};
  equipos.forEach((e) => {
    teamMap[e.id] = e;
  });

  const [kL, kV] = scoreKeys;
  const leerScore = (p, lado) => {
    const keys = lado === "local" ? [kL, "golesLocal", "puntosLocal", "setsLocal"] : [kV, "golesVisitante", "puntosVisitante", "setsVisitante"];
    for (const k of keys) {
      if (p[k] !== null && p[k] !== undefined && p[k] !== "") return Number(p[k]);
    }
    return null;
  };

  let clasificados = [];

  if (origen === "ganadores") {
    const jugadosElim = (torneo?.partidos || []).filter((p) => {
      const r = (p.jornada || p.ronda || "").toLowerCase();
      return (
        p.estado === "jugado" &&
        (p.grupo === "Eliminatoria" ||
          r.includes("octavos") ||
          r.includes("cuartos") ||
          r.includes("semifinal") ||
          r.includes("llave") ||
          r.includes("cruce"))
      );
    });
    const vistos = new Set();
    jugadosElim.forEach((p) => {
      const ml = leerScore(p, "local");
      const mv = leerScore(p, "visitante");
      let ganId = null;
      if (ml !== null && mv !== null) {
        if (ml > mv) ganId = p.localId;
        else if (mv > ml) ganId = p.visitanteId;
        else if (p.ganadorPenaltisId) ganId = p.ganadorPenaltisId;
      }
      if (ganId && !vistos.has(ganId) && teamMap[ganId]) {
        vistos.add(ganId);
        clasificados.push(teamMap[ganId]);
      }
    });
  } else {
    const gruposKeys = Object.keys(tablasPorGrupo || {});
    if (gruposKeys.length === 2 && tipoCruce === "cruzado_extremos") {
      const listaA = (tablasPorGrupo[gruposKeys[0]] || []).slice(0, cuposPorGrupo);
      const listaB = (tablasPorGrupo[gruposKeys[1]] || []).slice(0, cuposPorGrupo);
      const n = Math.min(listaA.length, listaB.length);
      const pares = [];
      for (let i = 0; i < n; i++) {
        pares.push({ localId: listaA[i].id, visitanteId: listaB[n - 1 - i].id });
      }
      return pares;
    }

    gruposKeys.forEach((g) => {
      const topG = (tablasPorGrupo[g] || []).slice(0, cuposPorGrupo);
      topG.forEach((eq) => clasificados.push(eq));
    });
  }

  if (clasificados.length < 2) return [];

  const pares = [];
  const n = clasificados.length;
  if (tipoCruce === "secuencial") {
    for (let i = 0; i < n; i += 2) {
      if (clasificados[i + 1]) {
        pares.push({ localId: clasificados[i].id, visitanteId: clasificados[i + 1].id });
      }
    }
  } else if (tipoCruce === "alternado") {
    const mitad = Math.floor(n / 2);
    for (let i = 0; i < mitad; i++) {
      pares.push({ localId: clasificados[i].id, visitanteId: clasificados[i + mitad].id });
    }
  } else {
    const mitad = Math.floor(n / 2);
    for (let i = 0; i < mitad; i++) {
      pares.push({ localId: clasificados[i].id, visitanteId: clasificados[n - 1 - i].id });
    }
  }
  return pares;
}
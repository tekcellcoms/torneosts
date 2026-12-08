import React, { useMemo, useState } from "react";
import {
  ShieldCheck,
  QrCode,
  AlertTriangle,
  Award,
  Download,
  MessageCircle,
  CheckCircle2,
  Ban,
  Flame
} from "lucide-react";

export const EPS_COLOMBIA = {
  contributivo: [
    "Nueva EPS (Contributivo)",
    "EPS Sura",
    "EPS Sanitas",
    "Salud Total EPS",
    "Compensar EPS",
    "Famisanar EPS",
    "Servicio Occidental de Salud (S.O.S. EPS)",
    "Aliansalud EPS",
    "Salud Mía EPS",
    "Comfenalco Valle EPS"
  ],
  subsidiado: [
    "Nueva EPS (Subsidiado)",
    "Coosalud EPS",
    "Mutual Ser EPS",
    "Asmet Salud EPS",
    "Emssanar EPS",
    "Capital Salud EPS",
    "Savia Salud EPS",
    "Cajacopi Atlántico EPS",
    "Capresoca EPS",
    "Comfachocó EPS",
    "Comfaoriente EPS",
    "Anas Wayuu EPSI",
    "Dusakawi EPSI",
    "Mallamas EPSI",
    "Pijaos Salud EPSI"
  ],
  especiales: [
    "Magisterio (FOMAG)",
    "Fuerzas Militares / Policía Nacional (Sanidad)",
    "Ecopetrol (Salud)",
    "Universidades Públicas (Salud)"
  ]
};

export function validarJugadorColombia(jugador, torneo, equipoDestinoId) {
  const nombreLimpio = (jugador.nombre || "").trim().replace(/\s+/g, " ");
  if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]{4,}$/.test(nombreLimpio) || nombreLimpio.split(" ").length < 2) {
    return {
      valido: false,
      error: "El nombre completo debe contener solo letras e incluir al menos nombre y apellido."
    };
  }

  const tipoDoc = jugador.tipoDocumento || "CC";
  const docLimpio = (jugador.documento || "").replace(/\D/g, "");
  if (["CC", "TI"].includes(tipoDoc)) {
    if (docLimpio.length < 6 || docLimpio.length > 10 || /^(\d)\1+$/.test(docLimpio) || docLimpio === "123456") {
      return {
        valido: false,
        error: `Número de ${tipoDoc} inválido. Debe tener entre 6 y 10 dígitos numéricos reales.`
      };
    }
  } else {
    if (docLimpio.length < 6 || docLimpio.length > 12) {
      return {
        valido: false,
        error: `Número de ${tipoDoc} inválido. Debe tener entre 6 y 12 dígitos.`
      };
    }
  }

  const celLimpio = (jugador.celular || "").replace(/\D/g, "");
  if (!/^3\d{9}$/.test(celLimpio)) {
    return {
      valido: false,
      error: "El celular debe ser un número móvil válido en Colombia (10 dígitos iniciando por 3)."
    };
  }

  if (!jugador.eps || !jugador.eps.trim()) {
    return {
      valido: false,
      error: "Debes seleccionar una EPS activa en Colombia (Contributivo, Subsidiado o Régimen Especial)."
    };
  }

  // Validación anti-duplicidad intra-torneo (no bloquea otros campeonatos)
  const equiposTorneo = torneo?.equipos || [];
  for (const eq of equiposTorneo) {
    const duplicado = (eq.jugadores || []).find(
      (j) => (j.documento || "").replace(/\D/g, "") === docLimpio
    );
    if (duplicado) {
      const esMismoEquipo = eq.id === equipoDestinoId;
      return {
        valido: false,
        error: esMismoEquipo
          ? `El documento ${docLimpio} ya está inscrito en este mismo equipo (${duplicado.nombre}).`
          : `⛔ Bloqueo por duplicidad: El jugador con documento ${docLimpio} (${duplicado.nombre}) ya está inscrito en el equipo "${eq.nombre}" dentro de este campeonato.`
      };
    }
  }

  return {
    valido: true,
    datosNormalizados: {
      ...jugador,
      nombre: nombreLimpio,
      tipoDocumento: tipoDoc,
      documento: docLimpio,
      celular: celLimpio
    }
  };
}

export function calcularDisciplinaYEstadisticas(torneo) {
  const reglasDisc = {
    amarillasParaSuspension: 3,
    fechasPorAmarillas: 1,
    azulesParaSuspension: 2,
    fechasPorAzules: 1,
    fechasPorRoja: 1,
    maxDerrotasW: 2,
    puntosAmarilla: 1,
    puntosAzul: 2,
    puntosRoja: 3,
    puntosW: 5,
    ...(torneo?.reglasDisciplina || {})
  };

  const equipos = torneo?.equipos || [];
  const partidos = torneo?.partidos || [];

  const statsJugadores = {};
  const fairPlayEquipos = {};

  equipos.forEach((eq) => {
    fairPlayEquipos[eq.id] = {
      equipoId: eq.id,
      nombre: eq.nombre,
      grupo: eq.grupo || "General",
      amarillas: 0,
      azules: 0,
      rojas: 0,
      derrotasW: 0,
      puntosNegativos: 0,
      eliminadoPorW: false
    };
    (eq.jugadores || []).forEach((j) => {
      statsJugadores[j.id] = {
        jugadorId: j.id,
        nombre: j.nombre,
        dorsal: j.dorsal || "",
        equipoId: eq.id,
        equipoNombre: eq.nombre,
        goles: 0,
        amarillas: 0,
        azules: 0,
        rojas: 0,
        fechasSuspensionPendientes: 0,
        motivoSuspension: ""
      };
    });
  });

  // Procesar eventos en partidos jugados ordenados cronológicamente
  const jugadosOrdenados = [...partidos]
    .filter((p) => p.estado === "jugado")
    .sort((a, b) => `${a.fecha || ""} ${a.hora || ""}`.localeCompare(`${b.fecha || ""} ${b.hora || ""}`));

  jugadosOrdenados.forEach((p) => {
    // Descontar 1 fecha de suspensión a jugadores previamente sancionados de los equipos que jugaron esta fecha
    Object.values(statsJugadores).forEach((st) => {
      if ((st.equipoId === p.localId || st.equipoId === p.visitanteId) && st.fechasSuspensionPendientes > 0) {
        st.fechasSuspensionPendientes = Math.max(0, st.fechasSuspensionPendientes - 1);
      }
    });

    // Derrotas por W
    if (p.ganadorPorWId) {
      const perdedorId = p.ganadorPorWId === p.localId ? p.visitanteId : p.localId;
      if (fairPlayEquipos[perdedorId]) {
        fairPlayEquipos[perdedorId].derrotasW += 1;
        fairPlayEquipos[perdedorId].puntosNegativos += Number(reglasDisc.puntosW || 5);
        if (fairPlayEquipos[perdedorId].derrotasW >= Number(reglasDisc.maxDerrotasW || 2)) {
          fairPlayEquipos[perdedorId].eliminadoPorW = true;
        }
      }
    }

    // Eventos individuales (goles y tarjetas)
    (p.eventos || []).forEach((ev) => {
      const st = statsJugadores[ev.jugadorId];
      const eqFp = fairPlayEquipos[ev.equipoId];
      if (ev.tipo === "gol" && st) {
        st.goles += 1;
      }
      if (ev.tipo === "amarilla") {
        if (eqFp) {
          eqFp.amarillas += 1;
          eqFp.puntosNegativos += Number(reglasDisc.puntosAmarilla || 1);
        }
        if (st) {
          st.amarillas += 1;
          const limA = Number(reglasDisc.amarillasParaSuspension || 0);
          if (limA > 0 && st.amarillas % limA === 0) {
            st.fechasSuspensionPendientes += Number(reglasDisc.fechasPorAmarillas || 1);
            st.motivoSuspension = `Acumulación de ${st.amarillas} amarillas`;
          }
        }
      }
      if (ev.tipo === "azul" && torneo?.configuracionDeportiva?.modalidadFutbol !== "futbol_11") {
        if (eqFp) {
          eqFp.azules += 1;
          eqFp.puntosNegativos += Number(reglasDisc.puntosAzul || 2);
        }
        if (st) {
          st.azules += 1;
          const limAz = Number(reglasDisc.azulesParaSuspension || 0);
          if (limAz > 0 && st.azules % limAz === 0) {
            st.fechasSuspensionPendientes += Number(reglasDisc.fechasPorAzules || 1);
            st.motivoSuspension = `Acumulación de ${st.azules} tarjetas azules`;
          }
        }
      }
      if (ev.tipo === "roja") {
        if (eqFp) {
          eqFp.rojas += 1;
          eqFp.puntosNegativos += Number(reglasDisc.puntosRoja || 3);
        }
        if (st) {
          st.rojas += 1;
          st.fechasSuspensionPendientes += Number(reglasDisc.fechasPorRoja || 1);
          st.motivoSuspension = "Tarjeta Roja Directa / Expulsión";
        }
      }
    });
  });

  // Sanciones administrativas manuales cargadas por el organizador
  (torneo?.sancionesManuales || []).forEach((sm) => {
    if (sm.jugadorId && statsJugadores[sm.jugadorId] && Number(sm.fechasRestantes) > 0) {
      statsJugadores[sm.jugadorId].fechasSuspensionPendientes += Number(sm.fechasRestantes);
      statsJugadores[sm.jugadorId].motivoSuspension = sm.motivo || "Resolución Disciplinaria";
    }
    if (sm.equipoId && fairPlayEquipos[sm.equipoId]) {
      fairPlayEquipos[sm.equipoId].puntosNegativos += Number(sm.puntosCastigo || 0);
    }
  });

  const tablaFairPlay = Object.values(fairPlayEquipos).sort(
    (a, b) => a.puntosNegativos - b.puntosNegativos || a.rojas - b.rojas || a.amarillas - b.amarillas
  );

  const suspendidosActivos = Object.values(statsJugadores).filter((s) => s.fechasSuspensionPendientes > 0);
  const tablaGoleadores = Object.values(statsJugadores)
    .filter((s) => s.goles > 0)
    .sort((a, b) => b.goles - a.goles);

  // Cálculo de Valla Menos Vencida por equipo
  const vallaMap = {};
  equipos.forEach((eq) => {
    vallaMap[eq.id] = {
      equipoId: eq.id,
      equipoNombre: eq.nombre,
      pj: 0,
      gc: 0
    };
  });
  jugadosOrdenados.forEach((p) => {
    const gl = Number(p.golesLocal || 0);
    const gv = Number(p.golesVisitante || 0);
    if (vallaMap[p.localId]) {
      vallaMap[p.localId].pj += 1;
      vallaMap[p.localId].gc += gv;
    }
    if (vallaMap[p.visitanteId]) {
      vallaMap[p.visitanteId].pj += 1;
      vallaMap[p.visitanteId].gc += gl;
    }
  });
  const tablaVallaMenosVencida = Object.values(vallaMap)
    .filter((v) => v.pj > 0)
    .sort((a, b) => {
      const promA = a.gc / a.pj;
      const promB = b.gc / b.pj;
      return promA - promB || a.gc - b.gc || b.pj - a.pj;
    });

  return {
    reglasDisc,
    statsJugadores,
    tablaFairPlay,
    suspendidosActivos,
    tablaGoleadores,
    tablaVallaMenosVencida
  };
}

export function generarPlacaTablaCanvas(torneo, grupo, filas = []) {
  const lista = Array.isArray(filas) ? filas : [];
  const tituloTorneo = String(torneo?.identidad?.nombreTorneo || torneo?.titulo || torneo?.nombre || "CAMPEONATO OFICIAL").trim();
  const subtituloSede = String(torneo?.sedes?.[0]?.nombre || torneo?.identidad?.eslogan || torneo?.subtitulo || torneo?.cancha || "").trim();
  const usaPenales = Boolean(
    torneo?.reglasJuego?.penaltisEnEmpate || torneo?.reglasJuego?.empatePenales ||
    torneo?.reglasJuego?.definicionPenales ||
    lista.some((f) => Number(f.pgp || f.penalesGanados || 0) > 0 || Number(f.ppp || f.penalesPerdidos || 0) > 0)
  );

  const rowHeight = 52;
  const headerArea = subtituloSede ? 275 : 250;
  const footerArea = 110;
  const width = 1080;
  const height = Math.max(720, headerArea + (lista.length + 1) * rowHeight + footerArea);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // 1. Fondo degradado deportivo oscuro
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#060b19");
  bgGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Barra superior esmeralda
  ctx.fillStyle = "#10b981";
  ctx.fillRect(0, 0, width, 14);

  // Función auxiliar para envolver texto en máximo 2 líneas sin cortarse
  const dibujarTituloMultilinea = (texto, x, y, maxWidth, lineHeight) => {
    const palabras = String(texto).toUpperCase().split(" ");
    let linea = "";
    const lineas = [];
    for (let n = 0; n < palabras.length; n++) {
      const prueba = linea + palabras[n] + " ";
      if (ctx.measureText(prueba).width > maxWidth && n > 0) {
        lineas.push(linea.trim());
        linea = palabras[n] + " ";
      } else {
        linea = prueba;
      }
    }
    lineas.push(linea.trim());
    const finalLineas = lineas.slice(0, 2);
    finalLineas.forEach((l, idx) => {
      ctx.fillText(l, x, y + idx * lineHeight);
    });
    return finalLineas.length;
  };

  // 2. Título real del campeonato + Sede/Lema opcional
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 36px system-ui, -apple-system, Segoe UI, sans-serif";
  const numLineasTitulo = dibujarTituloMultilinea(tituloTorneo, 56, 72, width - 112, 42);

  let cursorY = numLineasTitulo > 1 ? 156 : 118;
  if (subtituloSede) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 18px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText(subtituloSede.slice(0, 75), 56, cursorY);
    cursorY += 32;
  }

  ctx.fillStyle = "#34d399";
  ctx.font = "800 22px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(`TABLA DE POSICIONES · GRUPO ${String(grupo || "A").toUpperCase()}`, 56, cursorY);

  // 3. Cabecera de tabla (con PGP y PPP dinámicos si el torneo maneja penales en empates)
  const tableTop = cursorY + 30;
  const tableX = 48;
  const tableW = width - 96;

  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.roundRect(tableX, tableTop, tableW, rowHeight, 10);
  ctx.fill();

  const cols = usaPenales
    ? [
        { label: "#", x: 72, align: "center" },
        { label: "EQUIPO", x: 106, align: "left" },
        { label: "PJ", x: 455, align: "center" },
        { label: "PG", x: 508, align: "center" },
        { label: "PE", x: 561, align: "center" },
        { label: "PGP", x: 616, align: "center" },
        { label: "PPP", x: 672, align: "center" },
        { label: "PP", x: 726, align: "center" },
        { label: "GF", x: 780, align: "center" },
        { label: "GC", x: 834, align: "center" },
        { label: "DG", x: 894, align: "center" },
        { label: "PTS", x: 968, align: "center" }
      ]
    : [
        { label: "#", x: 74, align: "center" },
        { label: "EQUIPO", x: 112, align: "left" },
        { label: "PJ", x: 525, align: "center" },
        { label: "PG", x: 585, align: "center" },
        { label: "PE", x: 645, align: "center" },
        { label: "PP", x: 705, align: "center" },
        { label: "GF", x: 765, align: "center" },
        { label: "GC", x: 825, align: "center" },
        { label: "DG", x: 890, align: "center" },
        { label: "PTS", x: 968, align: "center" }
      ];

  ctx.fillStyle = "#94a3b8";
  ctx.font = "800 16px system-ui, -apple-system, Segoe UI, sans-serif";
  cols.forEach((c) => {
    ctx.textAlign = c.align;
    ctx.fillText(c.label, c.x, tableTop + 32);
  });

  // 4. Filas de cada equipo
  const maxAnchoNombre = usaPenales ? 315 : 375;
  lista.forEach((eq, idx) => {
    const y = tableTop + (idx + 1) * rowHeight + 8;
    ctx.fillStyle = idx % 2 === 0 ? "rgba(15, 23, 42, 0.9)" : "rgba(30, 41, 59, 0.55)";
    ctx.beginPath();
    ctx.roundRect(tableX, y, tableW, rowHeight - 6, 8);
    ctx.fill();

    // Posición
    ctx.textAlign = "center";
    ctx.fillStyle = idx < 2 ? "#34d399" : "#cbd5e1";
    ctx.font = "900 19px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText(String(idx + 1), usaPenales ? 72 : 74, y + 30);

    // Nombre del equipo
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 18px system-ui, -apple-system, Segoe UI, sans-serif";
    let nombreEq = String(eq.nombre || "Equipo");
    while (ctx.measureText(nombreEq).width > maxAnchoNombre && nombreEq.length > 4) {
      nombreEq = nombreEq.slice(0, -1);
    }
    if (nombreEq !== String(eq.nombre || "Equipo")) nombreEq += "…";
    ctx.fillText(nombreEq, usaPenales ? 106 : 112, y + 30);

    // Estadísticas
    const pj = Number(eq.pj ?? 0);
    const pg = Number(eq.pg ?? 0);
    const pe = Number(eq.pe ?? 0);
    const pgp = Number(eq.pgp ?? eq.penalesGanados ?? 0);
    const ppp = Number(eq.ppp ?? eq.penalesPerdidos ?? 0);
    const pp = Number(eq.pp ?? 0);
    const gf = Number(eq.gf ?? 0);
    const gc = Number(eq.gc ?? 0);
    const dg = Number(eq.dg ?? gf - gc);
    const pts = Number(eq.pts ?? 0);

    ctx.textAlign = "center";
    ctx.font = "600 17px monospace";
    ctx.fillStyle = "#e2e8f0";

    if (usaPenales) {
      ctx.fillText(String(pj), 455, y + 30);
      ctx.fillText(String(pg), 508, y + 30);
      ctx.fillText(String(pe), 561, y + 30);
      ctx.fillStyle = "#67e8f9";
      ctx.fillText(String(pgp), 616, y + 30);
      ctx.fillStyle = "#fca5a5";
      ctx.fillText(String(ppp), 672, y + 30);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(String(pp), 726, y + 30);
      ctx.fillText(String(gf), 780, y + 30);
      ctx.fillText(String(gc), 834, y + 30);
      ctx.fillStyle = dg > 0 ? "#38bdf8" : dg < 0 ? "#f87171" : "#94a3b8";
      ctx.fillText(dg > 0 ? `+${dg}` : String(dg), 894, y + 30);
    } else {
      ctx.fillText(String(pj), 525, y + 30);
      ctx.fillText(String(pg), 585, y + 30);
      ctx.fillText(String(pe), 645, y + 30);
      ctx.fillText(String(pp), 705, y + 30);
      ctx.fillText(String(gf), 765, y + 30);
      ctx.fillText(String(gc), 825, y + 30);
      ctx.fillStyle = dg > 0 ? "#38bdf8" : dg < 0 ? "#f87171" : "#94a3b8";
      ctx.fillText(dg > 0 ? `+${dg}` : String(dg), 890, y + 30);
    }

    ctx.fillStyle = "#34d399";
    ctx.font = "900 21px monospace";
    ctx.fillText(String(pts), 968, y + 30);
  });

  // 5. Pie de marca + leyenda de penales si aplica
  const footY = height - 68;
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(30, 41, 59, 0.7)";
  ctx.beginPath();
  ctx.roundRect(tableX, footY, tableW, 44, 10);
  ctx.fill();

  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 15px system-ui, -apple-system, Segoe UI, sans-serif";
  const textoPie = usaPenales
    ? "PGP: Penales Ganados · PPP: Penales Perdidos  |  torneo.live · Tekcellcom Solutions"
    : "Resultados en vivo en torneo.live · Tekcellcom Solutions";
  ctx.fillText(textoPie, tableX + 20, footY + 28);

  // Descargar PNG con el nombre real del campeonato
  const link = document.createElement("a");
  const slugTorneo = tituloTorneo.replace(/[\\/:*?"<>|]/g, "").trim();
  link.download = `Tabla_${grupo}_${slugTorneo}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export function CarneDigitalModal({ torneo, slug, jugador, equipo, suspendidoInfo, onClose }) {
  if (!jugador || !equipo) return null;
  const verifyUrl = `${window.location.origin}/?torneo=${slug}&carne=${jugador.id}`;
  const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(verifyUrl)}`;
  const estaSuspendido = Boolean(suspendidoInfo && suspendidoInfo.fechasSuspensionPendientes > 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-sm w-full rounded-3xl bg-slate-900 border-2 border-emerald-500/50 overflow-hidden shadow-2xl">
        <div className="bg-gradient-to-r from-emerald-600 to-cyan-600 px-5 py-4 text-slate-950 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider block">Carné Oficial Digital</span>
            <h4 className="font-black text-sm leading-tight">{torneo?.identidad?.nombreTorneo}</h4>
          </div>
          <QrCode className="w-6 h-6" />
        </div>

        <div className="p-5 text-center space-y-4">
          <div className="inline-block px-3 py-1 rounded-full bg-slate-800 text-cyan-300 text-xs font-black uppercase">
            {equipo.nombre} · Dorsal #{jugador.dorsal || "S/N"}
          </div>

          <div>
            <h3 className="text-xl font-black text-white">{jugador.nombre}</h3>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              {jugador.tipoDocumento || "CC"}: {jugador.documento} · EPS: {jugador.eps}
            </p>
          </div>

          <div className="mx-auto w-48 h-48 rounded-2xl bg-white p-2.5 shadow-lg flex items-center justify-center">
            <img src={qrImgUrl} alt="QR Carné" className="w-full h-full object-contain" />
          </div>

          {estaSuspendido ? (
            <div className="p-3 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-black flex items-center justify-center gap-2">
              <Ban className="w-5 h-5 shrink-0" />
              <span>
                INHABILITADO ({suspendidoInfo.fechasSuspensionPendientes} fecha(s) de sanción)
              </span>
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-black flex items-center justify-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>HABILITADO PARA JUGAR EN CANCHA</span>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `🪪 *Carné Digital Oficial - ${torneo?.identidad?.nombreTorneo}*\nJugador: *${jugador.nombre}*\nEquipo: *${equipo.nombre}*\nVerificar en cancha: ${verifyUrl}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" /> Compartir QR
            </a>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export const generarPlacaJornadaCanvas = (torneo, partidosLista = [], teamMap = {}, tituloSeccion = "PRÓXIMA JORNADA / RESULTADOS") => {
  const lista = (partidosLista || []).slice(0, 12);
  const patrocinadores = (torneo?.identidad?.patrocinadores || []).filter((p) => p.nombre);
  const rowHeight = 68;
  const headerHeight = 220;
  const footerHeight = patrocinadores.length > 0 ? 150 : 95;
  const width = 1080;
  const height = Math.max(640, headerHeight + Math.max(lista.length, 1) * rowHeight + footerHeight);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#020617");
  grad.addColorStop(0.5, "#0f172a");
  grad.addColorStop(1, "#022c22");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#10b981";
  ctx.fillRect(0, 0, width, 12);

  ctx.fillStyle = "#34d399";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("TORNEOSTS · PLACA GRÁFICA PRO", 56, 58);

  const nombreTorneo = (torneo?.identidad?.nombreTorneo || "TORNEO OFICIAL").toUpperCase();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 38px sans-serif";
  ctx.fillText(nombreTorneo.slice(0, 42), 56, 108);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(tituloSeccion.toUpperCase(), 56, 152);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "18px sans-serif";
  const sede = torneo?.identidad?.sede || "torneo.live";
  ctx.fillText(`Sede: ${sede}  ·  Actualizado en vivo`, 56, 184);

  if (lista.length === 0) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("No hay partidos disponibles en esta vista para graficar.", 56, headerHeight + 50);
  } else {
    lista.forEach((p, idx) => {
      const y = headerHeight + idx * rowHeight;
      ctx.fillStyle = idx % 2 === 0 ? "rgba(15, 23, 42, 0.88)" : "rgba(30, 41, 59, 0.65)";
      ctx.fillRect(48, y, width - 96, rowHeight - 8);

      const nomL = (teamMap[p.localId]?.nombre || "Por definir").slice(0, 20);
      const nomV = (teamMap[p.visitanteId]?.nombre || "Por definir").slice(0, 20);
      const jugado = p.estado === "jugado";
      const centro = jugado ? `${p.golesLocal ?? 0}  -  ${p.golesVisitante ?? 0}` : (p.hora || "VS");

      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(nomL, width / 2 - 88, y + 38);

      ctx.fillStyle = jugado ? "#10b981" : "#f59e0b";
      ctx.fillRect(width / 2 - 72, y + 10, 144, 40);
      ctx.fillStyle = "#020617";
      ctx.font = "900 21px monospace";
      ctx.textAlign = "center";
      ctx.fillText(centro, width / 2, y + 37);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(nomV, width / 2 + 88, y + 38);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "14px sans-serif";
      ctx.textAlign = "right";
      const meta = `${p.fecha || ""} ${p.cancha ? "· " + p.cancha : ""}`.trim();
      if (meta) ctx.fillText(meta.slice(0, 28), width - 64, y + 37);
    });
  }

  ctx.textAlign = "left";
  const footerY = height - footerHeight + 24;
  if (patrocinadores.length > 0) {
    ctx.fillStyle = "#34d399";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("PATROCINADORES OFICIALES:", 56, footerY);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 20px sans-serif";
    const nombresPat = patrocinadores.map((p) => p.nombre).join("   •   ");
    ctx.fillText(nombresPat.slice(0, 78), 56, footerY + 34);
  }

  ctx.fillStyle = "#64748b";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText(`Resultados y tablas en vivo: https://torneo.live/?torneo=${torneo?.id || ""}`, 56, height - 30);

  const link = document.createElement("a");
  link.download = `placa-jornada-${torneo?.id || "torneo"}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
};
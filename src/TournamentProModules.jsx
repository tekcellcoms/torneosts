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

export async function generarPlacaTablaCanvas(torneo, grupo, filas = [], slugActivo = "") {
  const lista = Array.isArray(filas) ? filas : [];
  const cfg = torneo?.identidad?.placaConfig || {};
  const patrocinadores = (torneo?.identidad?.patrocinadores || []).filter((p) => p.nombre || p.logoUrl);

  const temas = {
    oscuro: { bg1: "#020617", bg2: "#0f172a", bg3: "#022c22", acento: "#10b981", sub: "#38bdf8", texto: "#ffffff", card: "rgba(15, 23, 42, 0.90)" },
    esmeralda: { bg1: "#022c22", bg2: "#064e3b", bg3: "#020617", acento: "#34d399", sub: "#a7f3d0", texto: "#ffffff", card: "rgba(6, 78, 59, 0.58)" },
    azul: { bg1: "#0c192c", bg2: "#172554", bg3: "#020617", acento: "#38bdf8", sub: "#93c5fd", texto: "#ffffff", card: "rgba(30, 58, 138, 0.48)" },
    rojo: { bg1: "#1f070c", bg2: "#450a0a", bg3: "#09090b", acento: "#f43f5e", sub: "#fda4af", texto: "#ffffff", card: "rgba(69, 10, 10, 0.58)" }
  };
  const basePal = temas[cfg.tema] || temas.oscuro;
  const pal = {
    bg1: cfg.usarColoresLibres && cfg.colorFondo ? cfg.colorFondo : basePal.bg1,
    bg2: cfg.usarColoresLibres && cfg.colorFondo ? cfg.colorFondo : basePal.bg2,
    bg3: cfg.usarColoresLibres && cfg.colorFondo ? "#020617" : basePal.bg3,
    acento: cfg.usarColoresLibres && cfg.colorAcento ? cfg.colorAcento : basePal.acento,
    sub: cfg.usarColoresLibres && cfg.colorAcento ? cfg.colorAcento : basePal.sub,
    texto: cfg.usarColoresLibres && cfg.colorTexto ? cfg.colorTexto : basePal.texto,
    card: basePal.card
  };

  const fuentes = {
    sans: "system-ui, -apple-system, Segoe UI, sans-serif",
    impact: "Impact, Arial Black, sans-serif",
    serif: "Georgia, Times New Roman, serif",
    mono: "Consolas, monospace"
  };
  const fontFam = fuentes[cfg.fuente] || fuentes.sans;
  const mayus = cfg.soloMayusculas !== false;
  const fmtTexto = (t) => (mayus ? String(t || "").toUpperCase() : String(t || ""));
  const tamTitulo = Number(cfg.tamanoTitulo) || 40;

  const cargarImg = (url) =>
    new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });

  const [imgFondo, imgLogo] = await Promise.all([
    cargarImg(cfg.fondoUrl),
    cfg.mostrarLogo !== false ? cargarImg(torneo?.identidad?.logoUrl) : Promise.resolve(null)
  ]);

  const usaPenales = Boolean(
    torneo?.reglasJuego?.penaltisEnEmpate ||
    torneo?.reglasJuego?.empatePenales ||
    torneo?.reglasJuego?.definicionPenales ||
    lista.some((f) => Number(f.pgp || f.penalesGanados || 0) > 0 || Number(f.ppp || f.penalesPerdidos || 0) > 0)
  );
  const cuposClasif = Number(
    torneo?.configuracionDeportiva?.fasesConfig?.[0]?.clasificados ??
    (grupo === "General" ? 8 : 4)
  );

  const posLogo = cfg.posicionLogo || "izquierda";
  const headerH = posLogo === "centro" && imgLogo ? 310 : 245;
  const rowHeight = 52;
  const mostrarPub = cfg.mostrarEspaciosPublicidad !== false;
  const cantPub = Math.min(4, Math.max(2, Number(cfg.cantidadPublicidad) || 3));
  const footerH = mostrarPub ? 255 : 108;
  const width = 1080;
  const contenidoH = headerH + (Math.max(1, lista.length) + 1) * rowHeight + 36 + footerH;
  const minH = cfg.formato === "historia" ? 1920 : cfg.formato === "post" ? 1350 : 760;
  const height = Math.max(minH, contenidoH);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // 1. Fondo y foto opcional con opacidad configurada
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, pal.bg1);
  grad.addColorStop(0.55, pal.bg2);
  grad.addColorStop(1, pal.bg3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (imgFondo) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, Math.max(0.08, (Number(cfg.fondoOpacidad) || 25) / 100));
    const scale = Math.max(width / imgFondo.width, height / imgFondo.height);
    const dw = imgFondo.width * scale;
    const dh = imgFondo.height * scale;
    ctx.drawImage(imgFondo, (width - dw) / 2, (height - dh) / 2, dw, dh);
    ctx.restore();
  }

  // Barra superior de acento
  ctx.fillStyle = pal.acento;
  ctx.fillRect(0, 0, width, 14);

  // 2. Cabecera y Logo (izquierda / centro / derecha)
  const dibujarLogo = (lx, ly, size) => {
    if (!imgLogo) return;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(lx, ly, size, size, 20);
    ctx.clip();
    ctx.drawImage(imgLogo, lx, ly, size, size);
    ctx.restore();
    ctx.strokeStyle = pal.acento;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(lx, ly, size, size, 20);
    ctx.stroke();
  };

  const nombreTorneo = fmtTexto(torneo?.identidad?.nombreTorneo || torneo?.titulo || torneo?.nombre || "TORNEO OFICIAL");
  const tituloGrupo = fmtTexto(
    grupo === "General" ? "TABLA DE POSICIONES GENERAL" : `TABLA DE POSICIONES · GRUPO ${String(grupo || "A").toUpperCase()}`
  );
  const subtituloFinal = String(cfg.subtitulo || `Sede: ${torneo?.identidad?.sede || "torneo.live"} · Actualizado en vivo`);

  if (posLogo === "centro") {
    if (imgLogo) dibujarLogo(width / 2 - 52, 34, 104);
    const baseY = imgLogo ? 172 : 68;
    ctx.textAlign = "center";
    ctx.fillStyle = pal.acento;
    ctx.font = `800 18px ${fontFam}`;
    ctx.fillText("TORNEOSTS · PLACA GRÁFICA PRO", width / 2, baseY);
    ctx.fillStyle = pal.texto;
    ctx.font = `900 ${tamTitulo}px ${fontFam}`;
    ctx.fillText(nombreTorneo.slice(0, 34), width / 2, baseY + 46);
    ctx.fillStyle = pal.sub;
    ctx.font = `800 23px ${fontFam}`;
    ctx.fillText(tituloGrupo.slice(0, 44), width / 2, baseY + 84);
    ctx.fillStyle = "#94a3b8";
    ctx.font = `600 17px ${fontFam}`;
    ctx.fillText(subtituloFinal.slice(0, 68), width / 2, baseY + 114);
  } else {
    const logoDer = posLogo === "derecha";
    if (imgLogo) dibujarLogo(logoDer ? width - 168 : 56, 48, 112);
    const tx = !logoDer && imgLogo ? 190 : 56;
    ctx.textAlign = "left";
    ctx.fillStyle = pal.acento;
    ctx.font = `800 19px ${fontFam}`;
    ctx.fillText("TORNEOSTS · PLACA GRÁFICA PRO", tx, 64);
    ctx.fillStyle = pal.texto;
    ctx.font = `900 ${tamTitulo}px ${fontFam}`;
    ctx.fillText(nombreTorneo.slice(0, 30), tx, 114);
    ctx.fillStyle = pal.sub;
    ctx.font = `800 24px ${fontFam}`;
    ctx.fillText(tituloGrupo.slice(0, 42), tx, 154);
    ctx.fillStyle = "#94a3b8";
    ctx.font = `600 18px ${fontFam}`;
    ctx.fillText(subtituloFinal.slice(0, 62), tx, 188);
  }

  const truncar = (txt, maxW) => {
    let s = String(txt || "");
    while (ctx.measureText(s).width > maxW && s.length > 3) s = s.slice(0, -1);
    return s !== String(txt || "") ? s + "…" : s;
  };

  // 3. Cabecera de tabla
  const tableTop = headerH + (height > contenidoH ? Math.min(70, (height - contenidoH) / 3) : 0);
  const tableX = 48;
  const tableW = width - 96;

  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.beginPath();
  ctx.roundRect(tableX, tableTop, tableW, rowHeight, 12);
  ctx.fill();
  ctx.strokeStyle = pal.acento;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const deportePlaca = String(torneo?.deporte || torneo?.identidad?.deporte || "futbol").toLowerCase();
  const etqPlaca =
    deportePlaca === "baloncesto"
      ? { equipo: "EQUIPO", f: "PF", c: "PC", d: "DP" }
      : deportePlaca === "voleibol"
      ? { equipo: "EQUIPO", f: "SF", c: "SC", d: "DS" }
      : deportePlaca === "raqueta"
      ? { equipo: "JUGADOR / PAREJA", f: "SG", c: "SP", d: "DS" }
      : { equipo: "EQUIPO", f: "GF", c: "GC", d: "DG" };

  const cols = usaPenales
    ? [
        { label: "#", x: 74, align: "center" },
        { label: etqPlaca.equipo, x: 108, align: "left" },
        { label: "PJ", x: 455, align: "center" },
        { label: "PG", x: 508, align: "center" },
        { label: "PE", x: 561, align: "center" },
        { label: "PGP", x: 616, align: "center" },
        { label: "PPP", x: 672, align: "center" },
        { label: "PP", x: 726, align: "center" },
        { label: etqPlaca.f, x: 780, align: "center" },
        { label: etqPlaca.c, x: 834, align: "center" },
        { label: etqPlaca.d, x: 894, align: "center" },
        { label: "PTS", x: 968, align: "center" }
      ]
    : [
        { label: "#", x: 76, align: "center" },
        { label: etqPlaca.equipo, x: 114, align: "left" },
        { label: "PJ", x: 525, align: "center" },
        { label: "PG", x: 585, align: "center" },
        { label: "PE", x: 645, align: "center" },
        { label: "PP", x: 705, align: "center" },
        { label: etqPlaca.f, x: 765, align: "center" },
        { label: etqPlaca.c, x: 825, align: "center" },
        { label: etqPlaca.d, x: 890, align: "center" },
        { label: "PTS", x: 968, align: "center" }
      ];

  ctx.fillStyle = pal.sub;
  ctx.font = `800 16px ${fontFam}`;
  cols.forEach((c) => {
    ctx.textAlign = c.align;
    ctx.fillText(c.label, c.x, tableTop + 32);
  });

  // 4. Filas de clasificación
  const maxAnchoNombre = usaPenales ? 315 : 375;
  lista.forEach((eq, idx) => {
    const y = tableTop + (idx + 1) * rowHeight + 8;
    const clasifica = idx < cuposClasif;

    ctx.fillStyle = idx % 2 === 0 ? pal.card : "rgba(30, 41, 59, 0.58)";
    ctx.beginPath();
    ctx.roundRect(tableX, y, tableW, rowHeight - 6, 10);
    ctx.fill();

    if (clasifica) {
      ctx.fillStyle = pal.acento;
      ctx.beginPath();
      ctx.roundRect(tableX, y + 6, 6, rowHeight - 18, 3);
      ctx.fill();
    }

    ctx.textAlign = "center";
    ctx.fillStyle = clasifica ? pal.acento : "#cbd5e1";
    ctx.font = `900 19px ${fontFam}`;
    ctx.fillText(String(idx + 1), usaPenales ? 74 : 76, y + 30);

    ctx.textAlign = "left";
    ctx.fillStyle = pal.texto;
    ctx.font = `700 18px ${fontFam}`;
    ctx.fillText(truncar(eq.nombre || "Equipo", maxAnchoNombre), usaPenales ? 108 : 114, y + 30);

    const pj = Number(eq.pj ?? 0);
    const pg = Number(eq.pg ?? 0);
    const pe = Number(eq.pe ?? 0);
    const pgp = Number(eq.pgp ?? eq.penalesGanados ?? 0);
    const ppp = Number(eq.ppp ?? eq.penalesPerdidos ?? 0);
    const pp = Number(eq.pp ?? 0);
    const gf = Number(eq.gf ?? eq.pf ?? eq.sf ?? eq.sg ?? 0);
    const gc = Number(eq.gc ?? eq.pc ?? eq.sc ?? eq.sp ?? 0);
    const dg = Number(eq.dg ?? eq.dp ?? eq.ds ?? gf - gc);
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

    ctx.fillStyle = pal.acento;
    ctx.font = "900 21px monospace";
    ctx.fillText(String(pts), 968, y + 30);
  });

  // 5. Zona de Espacios Publicitarios (2, 3 o 4 recuadros sincronizados con el Estudio)
  if (mostrarPub) {
    const pubY = height - footerH + 26;
    ctx.textAlign = "left";
    ctx.fillStyle = pal.acento;
    ctx.font = `800 16px ${fontFam}`;
    ctx.fillText("PATROCINADORES OFICIALES  ·  ESPACIOS PUBLICITARIOS", 56, pubY);

    const totalW = width - 96;
    const boxGap = 18;
    const boxW = (totalW - boxGap * (cantPub - 1)) / cantPub;
    const boxH = 104;
    const textoPauta = String(cfg.textoPauta || "Paute su marca aquí");

    for (let s = 0; s < cantPub; s++) {
      const bx = 48 + s * (boxW + boxGap);
      const by = pubY + 18;
      const pat = patrocinadores[s];

      ctx.fillStyle = "rgba(15, 23, 42, 0.80)";
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 14);
      ctx.fill();

      ctx.save();
      if (!pat) ctx.setLineDash([8, 6]);
      ctx.strokeStyle = pat ? pal.acento : "rgba(148, 163, 184, 0.42)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      if (pat) {
        const imgPat = await cargarImg(pat.logoUrl);
        if (imgPat && boxW >= 240) {
          ctx.drawImage(imgPat, bx + 14, by + 18, 66, 66);
          ctx.textAlign = "left";
          ctx.fillStyle = pal.texto;
          ctx.font = `800 18px ${fontFam}`;
          ctx.fillText(truncar(pat.nombre || "Patrocinador", boxW - 100), bx + 90, by + 58);
        } else if (imgPat) {
          ctx.drawImage(imgPat, bx + boxW / 2 - 28, by + 10, 56, 56);
          ctx.textAlign = "center";
          ctx.fillStyle = pal.texto;
          ctx.font = `800 14px ${fontFam}`;
          ctx.fillText(truncar(pat.nombre || "Patrocinador", boxW - 20), bx + boxW / 2, by + 88);
        } else {
          ctx.textAlign = "center";
          ctx.fillStyle = pal.texto;
          ctx.font = `800 18px ${fontFam}`;
          ctx.fillText(truncar(pat.nombre, boxW - 24), bx + boxW / 2, by + 58);
        }
      } else {
        ctx.textAlign = "center";
        ctx.fillStyle = "#94a3b8";
        ctx.font = `800 15px ${fontFam}`;
        ctx.fillText(`ESPACIO ${s + 1}`, bx + boxW / 2, by + 46);
        ctx.fillStyle = pal.sub;
        ctx.font = `600 13px ${fontFam}`;
        ctx.fillText(truncar(textoPauta, boxW - 24), bx + boxW / 2, by + 72);
      }
    }
  }

  // 6. Pie de marca con enlace real y leyenda de penales si aplica
  const urlSlug = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("torneo") : "";
  const slugFinal = slugActivo || torneo?.slug || torneo?.id || urlSlug || "";

  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.font = `700 16px ${fontFam}`;
  const leyendaPen = usaPenales ? "PGP: Penales Ganados · PPP: Penales Perdidos  |  " : "";
  ctx.fillText(`${leyendaPen}En vivo: https://torneo.live/?torneo=${slugFinal}`, 56, height - 30);

  const link = document.createElement("a");
  const slugArchivo = String(slugFinal || nombreTorneo).replace(/[\\/:*?"<>|]/g, "").trim();
  link.download = `placa-tabla-${String(grupo || "general").toLowerCase()}-${slugArchivo}.png`;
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

export const renderizarPlacaJornadaDataUrl = async (
  torneo,
  partidosLista = [],
  teamMap = {},
  tituloSeccion = "PRÓXIMA JORNADA / RESULTADOS",
  slugActivo = ""
) => {
  const cfg = torneo?.identidad?.placaConfig || {};
  const maxPartidos = cfg.formato === "historia" ? 12 : cfg.formato === "post" ? 8 : 10;
  const lista = (partidosLista || []).slice(0, maxPartidos);
  const patrocinadores = (torneo?.identidad?.patrocinadores || []).filter((p) => p.nombre || p.logoUrl);

  const temas = {
    oscuro: { bg1: "#020617", bg2: "#0f172a", bg3: "#022c22", acento: "#10b981", sub: "#38bdf8", texto: "#ffffff", card: "rgba(15, 23, 42, 0.90)" },
    esmeralda: { bg1: "#022c22", bg2: "#064e3b", bg3: "#020617", acento: "#34d399", sub: "#a7f3d0", texto: "#ffffff", card: "rgba(6, 78, 59, 0.58)" },
    azul: { bg1: "#0c192c", bg2: "#172554", bg3: "#020617", acento: "#38bdf8", sub: "#93c5fd", texto: "#ffffff", card: "rgba(30, 58, 138, 0.48)" },
    rojo: { bg1: "#1f070c", bg2: "#450a0a", bg3: "#09090b", acento: "#f43f5e", sub: "#fda4af", texto: "#ffffff", card: "rgba(69, 10, 10, 0.58)" }
  };
  const basePal = temas[cfg.tema] || temas.oscuro;
  const pal = {
    bg1: cfg.usarColoresLibres && cfg.colorFondo ? cfg.colorFondo : basePal.bg1,
    bg2: cfg.usarColoresLibres && cfg.colorFondo ? cfg.colorFondo : basePal.bg2,
    bg3: cfg.usarColoresLibres && cfg.colorFondo ? "#020617" : basePal.bg3,
    acento: cfg.usarColoresLibres && cfg.colorAcento ? cfg.colorAcento : basePal.acento,
    sub: cfg.usarColoresLibres && cfg.colorAcento ? cfg.colorAcento : basePal.sub,
    texto: cfg.usarColoresLibres && cfg.colorTexto ? cfg.colorTexto : basePal.texto,
    card: basePal.card
  };

  const fuentes = {
    sans: "system-ui, -apple-system, Segoe UI, sans-serif",
    impact: "Impact, Arial Black, sans-serif",
    serif: "Georgia, Times New Roman, serif",
    mono: "Consolas, monospace"
  };
  const fontFam = fuentes[cfg.fuente] || fuentes.sans;
  const mayus = cfg.soloMayusculas !== false;
  const fmtTexto = (t) => (mayus ? String(t || "").toUpperCase() : String(t || ""));
  const tamTitulo = Number(cfg.tamanoTitulo) || 40;

  const cargarImg = (url) =>
    new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });

  const [imgFondo, imgLogo] = await Promise.all([
    cargarImg(cfg.fondoUrl),
    cfg.mostrarLogo !== false ? cargarImg(torneo?.identidad?.logoUrl) : Promise.resolve(null)
  ]);

  const mostrarEscudos = cfg.mostrarEscudos !== false;
  const escudosMap = {};
  if (mostrarEscudos) {
    const idsUnicos = Array.from(new Set(lista.flatMap((p) => [p.localId, p.visitanteId]).filter(Boolean)));
    await Promise.all(
      idsUnicos.map(async (id) => {
        const eq = teamMap[id];
        const url = eq?.escudo || eq?.escudoUrl || eq?.logoUrl || "";
        if (url) escudosMap[id] = await cargarImg(url);
      })
    );
  }

  const posLogo = cfg.posicionLogo || "izquierda";
  const headerH = posLogo === "centro" && imgLogo ? 310 : 245;
  const cardH = 104;
  const cardGap = 14;
  const mostrarPub = cfg.mostrarEspaciosPublicidad !== false;
  const cantPub = Math.min(4, Math.max(2, Number(cfg.cantidadPublicidad) || 3));
  const footerH = mostrarPub ? 238 : 96;
  const width = 1080;
  const contenidoH = headerH + Math.max(1, lista.length) * (cardH + cardGap) + footerH;
  const minH = cfg.formato === "historia" ? 1920 : cfg.formato === "post" ? 1350 : 760;
  const height = Math.max(minH, contenidoH);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // 1. Fondo y textura opcional
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, pal.bg1);
  grad.addColorStop(0.55, pal.bg2);
  grad.addColorStop(1, pal.bg3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (imgFondo) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, Math.max(0.08, (Number(cfg.fondoOpacidad) || 25) / 100));
    const scale = Math.max(width / imgFondo.width, height / imgFondo.height);
    const dw = imgFondo.width * scale;
    const dh = imgFondo.height * scale;
    ctx.drawImage(imgFondo, (width - dw) / 2, (height - dh) / 2, dw, dh);
    ctx.restore();
  }

  // Barra superior
  ctx.fillStyle = pal.acento;
  ctx.fillRect(0, 0, width, 14);

  // 2. Cabecera y Logo (izquierda / centro / derecha)
  const dibujarLogo = (lx, ly, size) => {
    if (!imgLogo) return;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(lx, ly, size, size, 20);
    ctx.clip();
    ctx.drawImage(imgLogo, lx, ly, size, size);
    ctx.restore();
    ctx.strokeStyle = pal.acento;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(lx, ly, size, size, 20);
    ctx.stroke();
  };

  const nombreTorneo = fmtTexto(torneo?.identidad?.nombreTorneo || "TORNEO OFICIAL");
  const tituloFinal = fmtTexto(cfg.titulo || tituloSeccion || "PRÓXIMA JORNADA / RESULTADOS");
  const subtituloFinal = String(cfg.subtitulo || `Sede: ${torneo?.identidad?.sede || "torneo.live"} · Actualizado en vivo`);

  if (posLogo === "centro") {
    if (imgLogo) dibujarLogo(width / 2 - 52, 34, 104);
    const baseY = imgLogo ? 172 : 68;
    ctx.textAlign = "center";
    ctx.fillStyle = pal.acento;
    ctx.font = `800 18px ${fontFam}`;
    ctx.fillText("TORNEOSTS · PLACA GRÁFICA PRO", width / 2, baseY);
    ctx.fillStyle = pal.texto;
    ctx.font = `900 ${tamTitulo}px ${fontFam}`;
    ctx.fillText(nombreTorneo.slice(0, 34), width / 2, baseY + 46);
    ctx.fillStyle = pal.sub;
    ctx.font = `800 23px ${fontFam}`;
    ctx.fillText(tituloFinal.slice(0, 44), width / 2, baseY + 84);
    ctx.fillStyle = "#94a3b8";
    ctx.font = `600 17px ${fontFam}`;
    ctx.fillText(subtituloFinal.slice(0, 68), width / 2, baseY + 114);
  } else {
    const logoDer = posLogo === "derecha";
    if (imgLogo) dibujarLogo(logoDer ? width - 168 : 56, 48, 112);
    const tx = !logoDer && imgLogo ? 190 : 56;
    ctx.textAlign = "left";
    ctx.fillStyle = pal.acento;
    ctx.font = `800 19px ${fontFam}`;
    ctx.fillText("TORNEOSTS · PLACA GRÁFICA PRO", tx, 64);
    ctx.fillStyle = pal.texto;
    ctx.font = `900 ${tamTitulo}px ${fontFam}`;
    ctx.fillText(nombreTorneo.slice(0, 30), tx, 114);
    ctx.fillStyle = pal.sub;
    ctx.font = `800 24px ${fontFam}`;
    ctx.fillText(tituloFinal.slice(0, 40), tx, 154);
    ctx.fillStyle = "#94a3b8";
    ctx.font = `600 18px ${fontFam}`;
    ctx.fillText(subtituloFinal.slice(0, 62), tx, 188);
  }

  const truncar = (txt, maxW) => {
    let s = String(txt || "");
    while (ctx.measureText(s).width > maxW && s.length > 3) s = s.slice(0, -1);
    return s !== String(txt || "") ? s + "…" : s;
  };

  // 3. Tarjetas de partidos ordenadas
  const startY = headerH + (height > contenidoH ? Math.min(80, (height - contenidoH) / 3) : 0);
  if (lista.length === 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#94a3b8";
    ctx.font = `700 24px ${fontFam}`;
    ctx.fillText("No hay partidos disponibles en esta vista para graficar.", width / 2, startY + 60);
  } else {
    lista.forEach((p, idx) => {
      const y = startY + idx * (cardH + cardGap);
      ctx.fillStyle = pal.card;
      ctx.beginPath();
      ctx.roundRect(48, y, width - 96, cardH, 16);
      ctx.fill();

      ctx.strokeStyle = "rgba(148, 163, 184, 0.24)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = pal.acento;
      ctx.font = `700 15px ${fontFam}`;
      const metaIzq = [p.jornada, p.fecha, p.hora].filter(Boolean).join("  ·  ");
      ctx.fillText(metaIzq.slice(0, 50), 72, y + 28);

      ctx.textAlign = "right";
      ctx.fillStyle = "#94a3b8";
      ctx.font = `600 15px ${fontFam}`;
      const metaDer = p.cancha ? `📍 ${p.cancha}` : "";
      if (metaDer) ctx.fillText(metaDer.slice(0, 38), width - 72, y + 28);

      ctx.fillStyle = "rgba(148, 163, 184, 0.14)";
      ctx.fillRect(72, y + 38, width - 144, 1);

      const jugado = p.estado === "jugado";
      const scoreL = p.golesLocal ?? p.puntosLocal ?? p.setsLocal ?? 0;
    const scoreV = p.golesVisitante ?? p.puntosVisitante ?? p.setsVisitante ?? 0;
    const centro = jugado ? `${scoreL}  -  ${scoreV}` : "VS";
      const eqL = teamMap[p.localId];
      const eqV = teamMap[p.visitanteId];
      const maxAnchoEq = mostrarEscudos ? 305 : 355;

      // Escudo Local
      if (mostrarEscudos) {
        const imgL = escudosMap[p.localId];
        if (imgL) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(width / 2 - 108, y + 70, 18, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(imgL, width / 2 - 126, y + 52, 36, 36);
          ctx.restore();
        } else {
          ctx.fillStyle = eqL?.color || pal.acento;
          ctx.beginPath();
          ctx.arc(width / 2 - 108, y + 70, 12, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.font = `800 22px ${fontFam}`;
      ctx.fillStyle = pal.texto;
      ctx.textAlign = "right";
      ctx.fillText(truncar(eqL?.nombre || "Por definir", maxAnchoEq), width / 2 - (mostrarEscudos ? 136 : 92), y + 78);

      ctx.fillStyle = jugado ? pal.acento : "#f59e0b";
      ctx.beginPath();
      ctx.roundRect(width / 2 - 74, y + 48, 148, 42, 10);
      ctx.fill();

      ctx.fillStyle = "#020617";
      ctx.font = `900 22px monospace`;
      ctx.textAlign = "center";
      ctx.fillText(centro, width / 2, y + 76);

      // Escudo Visitante
      if (mostrarEscudos) {
        const imgV = escudosMap[p.visitanteId];
        if (imgV) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(width / 2 + 108, y + 70, 18, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(imgV, width / 2 + 90, y + 52, 36, 36);
          ctx.restore();
        } else {
          ctx.fillStyle = eqV?.color || "#f59e0b";
          ctx.beginPath();
          ctx.arc(width / 2 + 108, y + 70, 12, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.font = `800 22px ${fontFam}`;
      ctx.fillStyle = pal.texto;
      ctx.textAlign = "left";
      ctx.fillText(truncar(eqV?.nombre || "Por definir", maxAnchoEq), width / 2 + (mostrarEscudos ? 136 : 92), y + 78);
    });
  }

  // 4. Zona de Espacios Publicitarios (2, 3 o 4 recuadros configurables)
  if (mostrarPub) {
    const pubY = height - footerH + 22;
    ctx.textAlign = "left";
    ctx.fillStyle = pal.acento;
    ctx.font = `800 16px ${fontFam}`;
    ctx.fillText("PATROCINADORES OFICIALES  ·  ESPACIOS PUBLICITARIOS", 56, pubY);

    const totalW = width - 96;
    const boxGap = 18;
    const boxW = (totalW - boxGap * (cantPub - 1)) / cantPub;
    const boxH = 104;
    const textoPauta = String(cfg.textoPauta || "Paute su marca aquí");

    for (let s = 0; s < cantPub; s++) {
      const bx = 48 + s * (boxW + boxGap);
      const by = pubY + 18;
      const pat = patrocinadores[s];

      ctx.fillStyle = "rgba(15, 23, 42, 0.80)";
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 14);
      ctx.fill();

      ctx.save();
      if (!pat) ctx.setLineDash([8, 6]);
      ctx.strokeStyle = pat ? pal.acento : "rgba(148, 163, 184, 0.42)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      if (pat) {
        const imgPat = await cargarImg(pat.logoUrl);
        if (imgPat && boxW >= 240) {
          ctx.drawImage(imgPat, bx + 14, by + 18, 66, 66);
          ctx.textAlign = "left";
          ctx.fillStyle = pal.texto;
          ctx.font = `800 18px ${fontFam}`;
          ctx.fillText(truncar(pat.nombre || "Patrocinador", boxW - 100), bx + 90, by + 58);
        } else if (imgPat) {
          ctx.drawImage(imgPat, bx + boxW / 2 - 28, by + 10, 56, 56);
          ctx.textAlign = "center";
          ctx.fillStyle = pal.texto;
          ctx.font = `800 14px ${fontFam}`;
          ctx.fillText(truncar(pat.nombre || "Patrocinador", boxW - 20), bx + boxW / 2, by + 88);
        } else {
          ctx.textAlign = "center";
          ctx.fillStyle = pal.texto;
          ctx.font = `800 18px ${fontFam}`;
          ctx.fillText(truncar(pat.nombre, boxW - 24), bx + boxW / 2, by + 58);
        }
      } else {
        ctx.textAlign = "center";
        ctx.fillStyle = "#94a3b8";
        ctx.font = `800 15px ${fontFam}`;
        ctx.fillText(`ESPACIO ${s + 1}`, bx + boxW / 2, by + 46);
        ctx.fillStyle = pal.sub;
        ctx.font = `600 13px ${fontFam}`;
        ctx.fillText(truncar(textoPauta, boxW - 24), bx + boxW / 2, by + 72);
      }
    }
  }

  // 5. Pie de marca
  const slugFinal = slugActivo || torneo?.id || "";
  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.font = `700 17px ${fontFam}`;
  ctx.fillText(`Resultados y tablas en vivo: https://torneo.live/?torneo=${slugFinal}`, 56, height - 30);

  return canvas.toDataURL("image/png");
};

export const generarPlacaJornadaCanvas = async (
  torneo,
  partidosLista = [],
  teamMap = {},
  tituloSeccion = "PRÓXIMA JORNADA / RESULTADOS",
  slugActivo = ""
) => {
  const dataUrl = await renderizarPlacaJornadaDataUrl(torneo, partidosLista, teamMap, tituloSeccion, slugActivo);
  const slugFinal = slugActivo || torneo?.id || "torneo";
  const link = document.createElement("a");
  link.download = `placa-jornada-${slugFinal}.png`;
  link.href = dataUrl;
  link.click();
};

export const EstudioPlacaGraficaPro = ({ torneo, partidosFiltrados = [], teamMap = {}, slugActivo = "", guardarTorneo }) => {
  const cfg = torneo?.identidad?.placaConfig || {};
  const [previewUrl, setPreviewUrl] = React.useState("");
  const [generando, setGenerando] = React.useState(false);

  const updateCfg = (patch) => {
    guardarTorneo({
      ...torneo,
      identidad: {
        ...torneo.identidad,
        placaConfig: { ...(torneo.identidad?.placaConfig || {}), ...patch }
      }
    });
  };

  const handleSubirFondo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = Math.min(1, maxW / img.width);
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.width * scale);
        cv.height = Math.round(img.height * scale);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        updateCfg({ fondoUrl: cv.toDataURL("image/jpeg", 0.68) });
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  React.useEffect(() => {
    let activo = true;
    const timer = setTimeout(async () => {
      setGenerando(true);
      try {
        const url = await renderizarPlacaJornadaDataUrl(
          torneo,
          partidosFiltrados,
          teamMap,
          cfg.titulo || "PRÓXIMA JORNADA / RESULTADOS",
          slugActivo
        );
        if (activo) setPreviewUrl(url);
      } finally {
        if (activo) setGenerando(false);
      }
    }, 350);
    return () => {
      activo = false;
      clearTimeout(timer);
    };
  }, [JSON.stringify(cfg), torneo?.identidad?.logoUrl, torneo?.identidad?.nombreTorneo, (torneo?.identidad?.patrocinadores || []).length, partidosFiltrados.length]);

  return (
    <div className="rounded-2xl bg-slate-900 border border-emerald-500/40 p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-black text-emerald-300 text-sm uppercase tracking-wide">
            🎨 Estudio Personalizador de Placa Gráfica Pro
          </h3>
          <p className="text-[11px] text-slate-400">
            Personaliza colores, fondo, tipografía, escudos, formato para redes y espacios publicitarios con vista previa en vivo.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            generarPlacaJornadaCanvas(
              torneo,
              partidosFiltrados,
              teamMap,
              cfg.titulo || "PRÓXIMA JORNADA / RESULTADOS",
              slugActivo
            )
          }
          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition"
        >
          ⬇ Descargar Placa PNG
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4 text-xs">
          {/* Fila 1: Tema, Formato, Fuente, Tamaño */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1">Paleta Base</label>
              <select
                value={cfg.tema || "oscuro"}
                onChange={(e) => updateCfg({ tema: e.target.value, usarColoresLibres: false })}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                <option value="oscuro">Oscuro Deportivo</option>
                <option value="esmeralda">Verde Esmeralda</option>
                <option value="azul">Azul Noche</option>
                <option value="rojo">Rojo Final</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1">Formato Red</label>
              <select
                value={cfg.formato || "auto"}
                onChange={(e) => updateCfg({ formato: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                <option value="auto">Automático</option>
                <option value="post">Post (1080×1350)</option>
                <option value="historia">Historia (1080×1920)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1">Tipografía</label>
              <select
                value={cfg.fuente || "sans"}
                onChange={(e) => updateCfg({ fuente: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                <option value="sans">Moderna Sans</option>
                <option value="impact">Deportiva Impacto</option>
                <option value="serif">Clásica Serif</option>
                <option value="mono">Técnica Mono</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1">Tamaño Título</label>
              <select
                value={cfg.tamanoTitulo || 40}
                onChange={(e) => updateCfg({ tamanoTitulo: Number(e.target.value) })}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                <option value={32}>Compacto</option>
                <option value={40}>Normal</option>
                <option value={48}>Grande</option>
              </select>
            </div>
          </div>

          {/* Fila 2: Colores libres */}
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
            <label className="flex items-center gap-2 text-slate-200 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(cfg.usarColoresLibres)}
                onChange={(e) => updateCfg({ usarColoresLibres: e.target.checked })}
              />
              Usar colores personalizados libres
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="flex items-center justify-between gap-2 bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-800">
                <span className="text-[11px] text-slate-400">Fondo</span>
                <input
                  type="color"
                  value={cfg.colorFondo || "#0f172a"}
                  onChange={(e) => updateCfg({ colorFondo: e.target.value, usarColoresLibres: true })}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              <label className="flex items-center justify-between gap-2 bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-800">
                <span className="text-[11px] text-slate-400">Acento</span>
                <input
                  type="color"
                  value={cfg.colorAcento || "#10b981"}
                  onChange={(e) => updateCfg({ colorAcento: e.target.value, usarColoresLibres: true })}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              <label className="flex items-center justify-between gap-2 bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-800">
                <span className="text-[11px] text-slate-400">Texto</span>
                <input
                  type="color"
                  value={cfg.colorTexto || "#ffffff"}
                  onChange={(e) => updateCfg({ colorTexto: e.target.value, usarColoresLibres: true })}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
            </div>
          </div>

          {/* Fila 3: Títulos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1">Título Principal</label>
              <input
                type="text"
                placeholder="PRÓXIMA JORNADA / RESULTADOS"
                value={cfg.titulo || ""}
                onChange={(e) => updateCfg({ titulo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1">Subtítulo / Lema</label>
              <input
                type="text"
                placeholder="Ej. Estadio de Techo · Entrada libre"
                value={cfg.subtitulo || ""}
                onChange={(e) => updateCfg({ subtitulo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
          </div>

          {/* Fila 4: Imagen de Fondo + Opacidad */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block text-[11px] text-slate-400 font-bold mb-1">Imagen de Fondo (URL o Archivo)</label>
              <input
                type="url"
                placeholder="https://... (JPG/PNG)"
                value={cfg.fondoUrl?.startsWith("data:") ? "" : (cfg.fondoUrl || "")}
                onChange={(e) => updateCfg({ fondoUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div className="sm:col-span-4 flex items-center gap-2">
              <label className="flex-1 text-center px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 font-black cursor-pointer">
                📤 Subir Foto
                <input type="file" accept="image/*" onChange={handleSubirFondo} className="hidden" />
              </label>
              {cfg.fondoUrl && (
                <button
                  type="button"
                  onClick={() => updateCfg({ fondoUrl: "" })}
                  className="px-2.5 py-2 rounded-xl bg-rose-500/20 text-rose-300 font-bold"
                  title="Quitar fondo"
                >
                  ✕
                </button>
              )}
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] text-slate-400 font-bold mb-1">
                Opacidad Fondo ({cfg.fondoOpacidad || 25}%)
              </label>
              <input
                type="range"
                min={10}
                max={85}
                value={cfg.fondoOpacidad || 25}
                onChange={(e) => updateCfg({ fondoOpacidad: Number(e.target.value) })}
                className="w-full accent-emerald-400"
              />
            </div>
          </div>

          {/* Fila 5: Logos, Escudos y Publicidad */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1">Posición Logo Torneo</label>
              <select
                value={cfg.posicionLogo || "izquierda"}
                onChange={(e) => updateCfg({ posicionLogo: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                <option value="izquierda">Izquierda</option>
                <option value="centro">Centrado</option>
                <option value="derecha">Derecha</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1">Espacios Publicitarios</label>
              <select
                value={cfg.cantidadPublicidad || 3}
                onChange={(e) => updateCfg({ cantidadPublicidad: Number(e.target.value) })}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                <option value={2}>2 Espacios</option>
                <option value={3}>3 Espacios</option>
                <option value={4}>4 Espacios</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1">Texto Cupo Disponible</label>
              <input
                type="text"
                placeholder="Paute su marca aquí"
                value={cfg.textoPauta || ""}
                onChange={(e) => updateCfg({ textoPauta: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
          </div>

          {/* Fila 6: Interruptores */}
          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-slate-300 font-bold cursor-pointer">
              <input type="checkbox" checked={cfg.mostrarLogo !== false} onChange={(e) => updateCfg({ mostrarLogo: e.target.checked })} />
              Logo torneo
            </label>
            <label className="flex items-center gap-2 text-slate-300 font-bold cursor-pointer">
              <input type="checkbox" checked={cfg.mostrarEscudos !== false} onChange={(e) => updateCfg({ mostrarEscudos: e.target.checked })} />
              Escudos equipos
            </label>
            <label className="flex items-center gap-2 text-slate-300 font-bold cursor-pointer">
              <input type="checkbox" checked={cfg.soloMayusculas !== false} onChange={(e) => updateCfg({ soloMayusculas: e.target.checked })} />
              Títulos en MAYÚSCULAS
            </label>
            <label className="flex items-center gap-2 text-slate-300 font-bold cursor-pointer">
              <input type="checkbox" checked={cfg.mostrarEspaciosPublicidad !== false} onChange={(e) => updateCfg({ mostrarEspaciosPublicidad: e.target.checked })} />
              Espacios de publicidad
            </label>
          </div>
        </div>

        {/* Columna derecha: Vista Previa en Vivo */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-950 border border-slate-800 p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-black text-emerald-300 uppercase">Vista Previa en Vivo</span>
            <span className="text-slate-400">{generando ? "Renderizando..." : "1080px HD"}</span>
          </div>
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Vista previa Placa Gráfica Pro"
              className="w-full max-h-[460px] object-contain rounded-xl border border-slate-800 bg-slate-900"
            />
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-500">
              Generando vista previa...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export const compartirCarnesQRWhatsApp = (torneo, equipo, slugActivo = "") => {
  const jugadores = Array.isArray(equipo?.jugadores) ? equipo.jugadores : [];
  if (jugadores.length === 0) {
    alert("Este equipo aún no tiene jugadores registrados en su planilla.");
    return;
  }
  const urlSlug = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("torneo") : "";
  const slugFinal = slugActivo || torneo?.slug || torneo?.id || urlSlug || "";
  const nombreTorneo = torneo?.identidad?.nombreTorneo || "Torneo Oficial";
  const baseUrl = `https://torneo.live/?torneo=${encodeURIComponent(slugFinal)}`;

  const lineas = [
    `🪪 *CARNÉS DIGITALES QR · ${String(equipo.nombre || "EQUIPO").toUpperCase()}*`,
    `🏆 ${nombreTorneo}`,
    `📋 Plantilla oficial (${jugadores.length} jugadores):`,
    ""
  ];

  jugadores.forEach((j, idx) => {
    const dorsal = j.numero || j.dorsal ? `#${j.numero || j.dorsal} ` : `${idx + 1}. `;
    const docTxt = j.documento ? ` (Doc: ${j.documento})` : "";
    lineas.push(`${dorsal}*${j.nombre || "Jugador"}*${docTxt}`);
  });

  lineas.push("");
  lineas.push(`🔗 Consulta el torneo y los carnés oficiales en vivo:`);
  lineas.push(baseUrl);

  const waUrl = `https://wa.me/?text=${encodeURIComponent(lineas.join("\n"))}`;
  window.open(waUrl, "_blank", "noopener,noreferrer");
};

export const generarPlanillaCarnesQRCanvas = async (torneo, equipo, slugActivo = "") => {
  const jugadores = Array.isArray(equipo?.jugadores) ? equipo.jugadores : [];
  if (jugadores.length === 0) {
    alert("Este equipo aún no tiene jugadores registrados para generar carnés.");
    return;
  }

  const cargarImg = (url) =>
    new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });

  const urlSlug = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("torneo") : "";
  const slugFinal = slugActivo || torneo?.slug || torneo?.id || urlSlug || "";
  const nombreTorneo = String(torneo?.identidad?.nombreTorneo || "TORNEO OFICIAL").toUpperCase();
  const nombreEquipo = String(equipo?.nombre || "EQUIPO").toUpperCase();

  const cols = 2;
  const rows = Math.ceil(jugadores.length / cols);
  const width = 1080;
  const headerH = 190;
  const cardW = 480;
  const cardH = 210;
  const gapX = 24;
  const gapY = 20;
  const footerH = 72;
  const height = headerH + rows * (cardH + gapY) + footerH;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#020617");
  grad.addColorStop(0.55, "#0f172a");
  grad.addColorStop(1, "#022c22");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#10b981";
  ctx.fillRect(0, 0, width, 12);

  const [imgLogo, imgEscudo] = await Promise.all([
    cargarImg(torneo?.identidad?.logoUrl),
    cargarImg(equipo?.escudo || equipo?.escudoUrl || equipo?.logoUrl)
  ]);

  if (imgEscudo) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(48, 42, 100, 100, 18);
    ctx.clip();
    ctx.drawImage(imgEscudo, 48, 42, 100, 100);
    ctx.restore();
  } else if (imgLogo) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(48, 42, 100, 100, 18);
    ctx.clip();
    ctx.drawImage(imgLogo, 48, 42, 100, 100);
    ctx.restore();
  }

  const tx = imgEscudo || imgLogo ? 170 : 48;
  ctx.textAlign = "left";
  ctx.fillStyle = "#10b981";
  ctx.font = "800 18px system-ui, sans-serif";
  ctx.fillText("PLANILLA DE CARNÉS DIGITALES QR · TORNEOSTS", tx, 64);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 36px system-ui, sans-serif";
  ctx.fillText(nombreEquipo.slice(0, 30), tx, 108);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 18px system-ui, sans-serif";
  ctx.fillText(`${nombreTorneo.slice(0, 36)}  ·  ${jugadores.length} jugadores`, tx, 140);

  const truncar = (txt, maxW) => {
    let s = String(txt || "");
    while (ctx.measureText(s).width > maxW && s.length > 3) s = s.slice(0, -1);
    return s !== String(txt || "") ? s + "…" : s;
  };

  const recursos = await Promise.all(
    jugadores.map(async (j, idx) => {
      const qrPayload = `https://torneo.live/?torneo=${slugFinal}&equipo=${equipo.id || ""}&doc=${encodeURIComponent(j.documento || j.id || idx)}`;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&margin=4&data=${encodeURIComponent(qrPayload)}`;
      const [imgFoto, imgQr] = await Promise.all([
        cargarImg(j.foto || j.fotoUrl),
        cargarImg(qrUrl)
      ]);
      return { imgFoto, imgQr };
    })
  );

  jugadores.forEach((j, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = 48 + col * (cardW + gapX);
    const y = headerH + row * (cardH + gapY);

    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(16, 185, 129, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Foto o avatar
    const { imgFoto, imgQr } = recursos[idx];
    if (imgFoto) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + 18, y + 24, 86, 106, 12);
      ctx.clip();
      ctx.drawImage(imgFoto, x + 18, y + 24, 86, 106);
      ctx.restore();
    } else {
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.roundRect(x + 18, y + 24, 86, 106, 12);
      ctx.fill();
      ctx.fillStyle = "#10b981";
      ctx.font = "900 32px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(j.numero || j.dorsal || idx + 1), x + 61, y + 88);
    }

    // Datos del jugador
    const infoX = x + 118;
    ctx.textAlign = "left";
    ctx.fillStyle = "#10b981";
    ctx.font = "800 13px system-ui, sans-serif";
    ctx.fillText(`CARNÉ OFICIAL  ·  #${j.numero || j.dorsal || idx + 1}`, infoX, y + 40);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 19px system-ui, sans-serif";
    ctx.fillText(truncar(j.nombre || "Jugador", 215), infoX, y + 72);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 14px system-ui, sans-serif";
    ctx.fillText(`Doc: ${truncar(j.documento || "N/R", 170)}`, infoX, y + 102);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.fillText(`Pos: ${truncar(j.posicion || "Jugador", 170)}`, infoX, y + 126);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.fillText(truncar(nombreEquipo, 215), infoX, y + 168);

    // Código QR
    if (imgQr) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(x + cardW - 134, y + 42, 116, 116, 10);
      ctx.fill();
      ctx.drawImage(imgQr, x + cardW - 128, y + 48, 104, 104);
    }
  });

  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillText(`Verificación oficial en vivo: https://torneo.live/?torneo=${slugFinal}`, 48, height - 26);

  const link = document.createElement("a");
  const limpio = nombreEquipo.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  link.download = `planilla-carnes-qr-${limpio}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
};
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
      if (ev.tipo === "azul") {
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

  return {
    reglasDisc,
    statsJugadores,
    tablaFairPlay,
    suspendidosActivos,
    tablaGoleadores
  };
}

export function generarPlacaTablaCanvas(torneo, nombreGrupo, filasTabla) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = Math.max(920, 420 + filasTabla.length * 64);
  const ctx = canvas.getContext("2d");

  // Fondo degradado oscuro deportivo
  const grad = ctx.createLinearGradient(0, 0, 1080, canvas.height);
  grad.addColorStop(0, "#020617");
  grad.addColorStop(1, "#0f172a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Franja superior de acento
  ctx.fillStyle = torneo?.identidad?.colorPrimario || "#10b981";
  ctx.fillRect(0, 0, 1080, 18);

  // Título del torneo
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px system-ui, sans-serif";
  ctx.fillText((torneo?.identidad?.nombreTorneo || "TORNEO OFICIAL").toUpperCase(), 60, 95);

  ctx.fillStyle = "#34d399";
  ctx.font = "800 26px system-ui, sans-serif";
  ctx.fillText(`TABLA DE POSICIONES · ${nombreGrupo === "General" ? "TABLA ÚNICA" : `GRUPO ${nombreGrupo}`}`, 60, 142);

  // Encabezado de tabla
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(60, 180, 960, 56);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "800 22px system-ui, sans-serif";
  ctx.fillText("#", 80, 216);
  ctx.fillText("EQUIPO", 145, 216);
  ctx.fillText("PJ", 640, 216);
  ctx.fillText("PG", 725, 216);
  ctx.fillText("DG", 815, 216);
  ctx.fillText("PTS", 920, 216);

  filasTabla.forEach((eq, idx) => {
    const y = 246 + idx * 62;
    ctx.fillStyle = idx % 2 === 0 ? "rgba(15, 23, 42, 0.85)" : "rgba(30, 41, 59, 0.55)";
    ctx.fillRect(60, y, 960, 54);

    ctx.fillStyle = idx < 4 ? "#34d399" : "#cbd5e1";
    ctx.font = "900 24px system-ui, sans-serif";
    ctx.fillText(String(idx + 1), 80, y + 36);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 24px system-ui, sans-serif";
    ctx.fillText((eq.nombre || "").slice(0, 26), 145, y + 36);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 22px monospace";
    ctx.fillText(String(eq.pj), 640, y + 36);
    ctx.fillText(String(eq.pg), 725, y + 36);
    ctx.fillText(eq.dg > 0 ? `+${eq.dg}` : String(eq.dg), 810, y + 36);

    ctx.fillStyle = "#34d399";
    ctx.font = "900 26px monospace";
    ctx.fillText(String(eq.pts), 920, y + 36);
  });

  // Pie de placa con marca y espacio patrocinador
  const footerY = canvas.height - 95;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(60, footerY, 960, 64);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 20px system-ui, sans-serif";
  const pats = (torneo?.identidad?.patrocinadores || []).map((p) => p.nombre).filter(Boolean);
  const textoPat =
    torneo?.reglasJuego?.modulosActivos?.publicidadPropiaHabilitada && pats.length > 0
      ? `Patrocinan: ${pats.join(" · ")}`
      : "Resultados en vivo en torneo.live · Tekcellcom Solutions";
  ctx.fillText(textoPat.slice(0, 72), 80, footerY + 40);

  const link = document.createElement("a");
  link.download = `Tabla_${nombreGrupo}_${torneo?.identidad?.nombreTorneo || "Torneo"}.png`;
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
import React, { useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import { db, uploadMediaToCloudinary } from "../../firebase";
import {
  Trophy,
  Calendar,
  Users,
  DollarSign,
  Settings,
  Lock,
  Unlock,
  Copy,
  Check,
  MapPin,
  MessageCircle,
  ArrowLeft,
  Upload,
  Trash2,
  Download,
  Flame,
  ShieldCheck,
  AlertTriangle,
  Plus,
  Megaphone,
  Newspaper,
  Sun,
  Moon,
  Radio,
  ExternalLink
} from "lucide-react";
import AdAndPopupEngine from "../../AdAndPopupEngine";
import { getSportMeta, getModalityLabel } from "../shared/sportsCatalog";
import CuadroEliminatorioProyectado from "../shared/CuadroEliminatorioProyectado";
import ProgramacionManager, { ModalEditarFechaHora } from "../shared/ProgramacionManager";
import { ordenarPartidosDescendente, formatearEncabezadoPartido } from "../shared/schedulingEngine";
import { generarPlacaTablaCanvas, generarPlacaJornadaCanvas } from "../../TournamentProModules";
import MediosYPublicidadPanel from "../shared/MediosYPublicidadPanel";
import ConfiguracionGeneralPanel from "../shared/ConfiguracionGeneralPanel";
import NoticiasPanel from "../shared/NoticiasPanel";

function descargarPlacaBaloncestoPNG(torneo, nombreGrupo, filasTabla) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = Math.max(880, 420 + filasTabla.length * 64);
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 1080, canvas.height);
  grad.addColorStop(0, "#020617");
  grad.addColorStop(1, "#1e1b18");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(0, 0, 1080, 18);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 42px system-ui, sans-serif";
  ctx.fillText((torneo?.identidad?.nombreTorneo || "TORNEO BALONCESTO").toUpperCase().slice(0, 38), 60, 92);

  ctx.fillStyle = "#fbbf24";
  ctx.font = "800 24px system-ui, sans-serif";
  ctx.fillText(
    `🏀 TABLA DE POSICIONES · ${nombreGrupo === "General" ? "TABLA ÚNICA" : `GRUPO ${nombreGrupo}`}`,
    60,
    138
  );

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(60, 176, 960, 56);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "800 21px system-ui, sans-serif";
  ctx.fillText("#", 80, 212);
  ctx.fillText("EQUIPO", 140, 212);
  ctx.fillText("PJ", 560, 212);
  ctx.fillText("PG", 635, 212);
  ctx.fillText("PP", 710, 212);
  ctx.fillText("PF", 785, 212);
  ctx.fillText("PC", 855, 212);
  ctx.fillText("DP", 925, 212);
  ctx.fillText("PTS", 975, 212);

  filasTabla.forEach((eq, idx) => {
    const y = 242 + idx * 62;
    ctx.fillStyle = idx % 2 === 0 ? "rgba(15, 23, 42, 0.88)" : "rgba(30, 41, 59, 0.55)";
    ctx.fillRect(60, y, 960, 54);

    ctx.fillStyle = idx < 4 ? "#fbbf24" : "#cbd5e1";
    ctx.font = "900 23px system-ui, sans-serif";
    ctx.fillText(String(idx + 1), 80, y + 36);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.fillText((eq.nombre || "").slice(0, 22), 140, y + 36);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 20px monospace";
    ctx.fillText(String(eq.pj), 560, y + 36);
    ctx.fillText(String(eq.pg), 635, y + 36);
    ctx.fillText(String(eq.pp), 710, y + 36);
    ctx.fillText(String(eq.pf), 785, y + 36);
    ctx.fillText(String(eq.pc), 855, y + 36);
    ctx.fillText(eq.dp > 0 ? `+${eq.dp}` : String(eq.dp), 920, y + 36);

    ctx.fillStyle = "#fbbf24";
    ctx.font = "900 24px monospace";
    ctx.fillText(String(eq.pts), 975, y + 36);
  });

  const footerY = canvas.height - 90;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(60, footerY, 960, 60);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 19px system-ui, sans-serif";
  ctx.fillText("Resultados en vivo en torneo.live · Módulo Baloncesto", 80, footerY + 38);

  const link = document.createElement("a");
  link.download = `Tabla_Baloncesto_${nombreGrupo}_${torneo?.identidad?.nombreTorneo || "Torneo"}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export default function BaloncestoApp({
  initialSlug,
  initialEquipoId = null,
  onBackToPortal
}) {
  const [torneo, setTorneo] = useState(null);
  const [organizadores, setOrganizadores] = useState([]);
  const [todosTorneos, setTodosTorneos] = useState([]);
  const [tab, setTab] = useState(initialEquipoId ? "equipos" : "tablas");

  const [isAdmin, setIsAdmin] = useState(false);
  const [planilleroAutenticado, setPlanilleroAutenticado] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [modoAccesoModal, setModoAccesoModal] = useState("organizador");
  const [loginCelInput, setLoginCelInput] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [pinPlanilleroInput, setPinPlanilleroInput] = useState("");

  const [copiedMsg, setCopiedMsg] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [filtroEquipo, setFiltroEquipo] = useState("todos");

  const [nuevoEquipo, setNuevoEquipo] = useState({ nombre: "", grupo: "General", delegado: "", telefono: "" });
  const [nuevoPartido, setNuevoPartido] = useState({
    jornada: "Fecha 1",
    grupo: "General",
    fecha: new Date().toISOString().slice(0, 10),
    hora: "19:00",
    cancha: "Coliseo Principal",
    localId: "",
    visitanteId: ""
  });
  const [marcadorModal, setMarcadorModal] = useState(null);
  const [editPartidoModal, setEditPartidoModal] = useState(null);
  const [modoSol, setModoSol] = useState(() => localStorage.getItem("torneosts_modo_sol") === "1");
  const [eventoForm, setEventoForm] = useState({ equipoId: "", jugadorId: "", tipo: "doble" });

  const [jugadorForm, setJugadorForm] = useState({
    equipoId: initialEquipoId || "",
    nombre: "",
    documento: "",
    eps: "",
    celular: "",
    dorsal: ""
  });

  const metaDeporte = getSportMeta("baloncesto");

  useEffect(() => {
    if (!initialSlug) return;
    if (sessionStorage.getItem(`torneosts_auth_${initialSlug}`) === "true") {
      setIsAdmin(true);
    }
    if (sessionStorage.getItem(`torneosts_planillero_${initialSlug}`) === "true") {
      setPlanilleroAutenticado(true);
    }

    const unsub = onSnapshot(doc(db, "tournaments", initialSlug), (snap) => {
      if (snap.exists()) {
        setTorneo({ slug: snap.id, ...snap.data() });
      }
    });
    const unsubOrgs = onSnapshot(collection(db, "organizadores"), (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      setOrganizadores(list);
    });
    const unsubAll = onSnapshot(collection(db, "tournaments"), (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ slug: d.id, ...d.data() }));
      setTodosTorneos(list);
    });

    return () => {
      unsub();
      unsubOrgs();
      unsubAll();
    };
  }, [initialSlug]);

  const guardarTorneo = async (updated) => {
    const { slug, ...payload } = updated;
    setTorneo(updated);
    try {
      await setDoc(doc(db, "tournaments", initialSlug), payload);
    } catch (e) {
      alert("Error guardando cambios: " + e.message);
    }
  };

  const modalidadActual =
    torneo?.configuracionDeportiva?.modalidad ||
    torneo?.configuracionDeportiva?.modalidadFutbol ||
    "baloncesto_5x5";
  const limiteFaltas = Number(
    torneo?.reglasJuego?.limiteFaltasJugador ?? (modalidadActual === "baloncesto_3x3" ? 4 : 5)
  );
  const ptsVictoria = Number(torneo?.reglasJuego?.puntosVictoria ?? 2);
  const ptsDerrota = Number(torneo?.reglasJuego?.puntosDerrota ?? 1);

  const teamMap = useMemo(() => {
    const map = {};
    (torneo?.equipos || []).forEach((e) => {
      map[e.id] = e;
    });
    return map;
  }, [torneo]);

  const tablasPorGrupo = useMemo(() => {
    if (!torneo) return {};
    const stats = {};
    (torneo.equipos || []).forEach((eq) => {
      stats[eq.id] = {
        ...eq,
        pj: 0,
        pg: 0,
        pp: 0,
        pf: 0,
        pc: 0,
        dp: 0,
        pts: 0
      };
    });

    (torneo.partidos || [])
      .filter((p) => p.estado === "jugado" && p.puntosLocal !== null && p.puntosVisitante !== null)
      .forEach((p) => {
        const loc = stats[p.localId];
        const vis = stats[p.visitanteId];
        if (!loc || !vis) return;

        const pl = Number(p.puntosLocal);
        const pv = Number(p.puntosVisitante);
        loc.pj += 1;
        vis.pj += 1;
        loc.pf += pl;
        loc.pc += pv;
        vis.pf += pv;
        vis.pc += pl;

        if (pl > pv) {
          loc.pg += 1;
          loc.pts += ptsVictoria;
          vis.pp += 1;
          vis.pts += p.derrotaPorWId === vis.id ? 0 : ptsDerrota;
        } else if (pv > pl) {
          vis.pg += 1;
          vis.pts += ptsVictoria;
          loc.pp += 1;
          loc.pts += p.derrotaPorWId === loc.id ? 0 : ptsDerrota;
        }
      });

    Object.values(stats).forEach((s) => {
      s.dp = s.pf - s.pc;
    });

    const usarTablaUnica = Number(torneo?.configuracionDeportiva?.numeroGrupos || 1) === 1;
    const agrupado = {};
    Object.values(stats).forEach((s) => {
      const g = usarTablaUnica ? "General" : s.grupo || "General";
      if (!agrupado[g]) agrupado[g] = [];
      agrupado[g].push(s);
    });

    Object.keys(agrupado).forEach((g) => {
      agrupado[g].sort((a, b) => b.pts - a.pts || b.dp - a.dp || b.pf - a.pf);
    });

    return agrupado;
  }, [torneo, ptsVictoria, ptsDerrota]);

  const estadisticasJugadores = useMemo(() => {
    const mapa = {};
    (torneo?.equipos || []).forEach((eq) => {
      (eq.jugadores || []).forEach((j) => {
        mapa[j.id] = {
          jugadorId: j.id,
          nombre: j.nombre,
          dorsal: j.dorsal || "",
          equipoId: eq.id,
          equipoNombre: eq.nombre,
          puntos: 0,
          triples: 0,
          faltasTotales: 0
        };
      });
    });

    (torneo?.partidos || [])
      .filter((p) => p.estado === "jugado")
      .forEach((p) => {
        (p.eventos || []).forEach((ev) => {
          const st = mapa[ev.jugadorId];
          if (!st) return;
          if (ev.tipo === "libre") st.puntos += 1;
          if (ev.tipo === "doble") st.puntos += 2;
          if (ev.tipo === "triple") {
            st.puntos += 3;
            st.triples += 1;
          }
          if (ev.tipo === "falta") st.faltasTotales += 1;
        });
      });

    const rankingAnotadores = Object.values(mapa)
      .filter((x) => x.puntos > 0 || x.faltasTotales > 0)
      .sort((a, b) => b.puntos - a.puntos || b.triples - a.triples);

    return { mapa, rankingAnotadores };
  }, [torneo]);

  const partidosOrdenados = useMemo(() => {
    const lista = (torneo?.partidos || []).filter((p) => {
      if (filtroEquipo === "todos") return true;
      return p.localId === filtroEquipo || p.visitanteId === filtroEquipo;
    });
    const pendientes = lista
      .filter((p) => p.estado !== "jugado")
      .sort((a, b) => `${a.fecha || ""} ${a.hora || ""}`.localeCompare(`${b.fecha || ""} ${b.hora || ""}`));
    const jugados = lista
      .filter((p) => p.estado === "jugado")
      .sort((a, b) => `${b.fecha || ""} ${b.hora || ""}`.localeCompare(`${a.fecha || ""} ${a.hora || ""}`));
    return [...pendientes, ...jugados];
  }, [torneo, filtroEquipo]);

  const handleLoginOrganizador = (e) => {
    e.preventDefault();
    const celIngresado = loginCelInput.replace(/\D/g, "");
    const pinIngresado = pinInput.trim();
    if (!celIngresado || !pinIngresado) return;

    const orgRegistrado = organizadores.find(
      (o) => (o.celular || "").replace(/\D/g, "") === celIngresado && (o.pinMaestro || "") === pinIngresado
    );
    const celTorneo = (torneo?.identidad?.celularContacto || "").replace(/\D/g, "");
    const pertenece = Boolean(
      (orgRegistrado &&
        ((celTorneo && celTorneo === celIngresado) ||
          torneo?.organizadorId === orgRegistrado.id ||
          torneo?.organizatorId === orgRegistrado.id)) ||
        (celTorneo && celIngresado === celTorneo && pinIngresado === (torneo?.pinAdmin || "2026"))
    );

    if (pertenece) {
      setIsAdmin(true);
      sessionStorage.setItem(`torneosts_auth_${initialSlug}`, "true");
      setShowPinModal(false);
      setLoginCelInput("");
      setPinInput("");
    } else {
      const propios = todosTorneos.filter((t) => {
        const c = (t.identidad?.celularContacto || "").replace(/\D/g, "");
        return orgRegistrado
          ? c === celIngresado || t.organizadorId === orgRegistrado.id
          : c === celIngresado && (t.pinAdmin || "2026") === pinIngresado;
      });
      if (propios.length > 0) {
        alert(
          `No tienes permisos sobre este campeonato. Tus torneos autorizados son: ${propios
            .map((x) => x.identidad?.nombreTorneo || x.slug)
            .join(", ")}`
        );
      } else {
        alert("Celular o PIN de organizador incorrectos para este campeonato.");
      }
    }
  };

  const handleLoginPlanillero = (e) => {
    e.preventDefault();
    const pinMesa = String(torneo?.pinPlanillero || "4321").trim();
    if (pinPlanilleroInput.trim() === pinMesa) {
      setPlanilleroAutenticado(true);
      sessionStorage.setItem(`torneosts_planillero_${initialSlug}`, "true");
      setShowPinModal(false);
      setPinPlanilleroInput("");
    } else {
      alert("PIN de Mesa / Planillero incorrecto.");
    }
  };

  const handleCopiarWhatsapp = () => {
    let texto = `🏀 *${torneo?.identidad?.nombreTorneo}*\n`;
    Object.keys(tablasPorGrupo).forEach((g) => {
      texto += `\n📊 *${g === "General" ? "TABLA DE POSICIONES" : `GRUPO ${g}`}*\n`;
      (tablasPorGrupo[g] || []).forEach((eq, idx) => {
        texto += `${idx + 1}. ${eq.nombre} — *${eq.pts} pts* (PJ:${eq.pj} PG:${eq.pg} DP:${eq.dp > 0 ? `+${eq.dp}` : eq.dp})\n`;
      });
    });
    texto += `\n📲 En vivo: https://torneo.live/?torneo=${initialSlug}`;
    navigator.clipboard?.writeText(texto);
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 2500);
  };

  if (!torneo) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center p-6">
        <p className="text-sm font-bold animate-pulse">Cargando campeonato de Baloncesto...</p>
      </div>
    );
  }

  const puedeEditarMarcadores = isAdmin || planilleroAutenticado;

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <button
              type="button"
              onClick={() => {
                const next = !modoSol;
                setModoSol(next);
                localStorage.setItem("torneosts_modo_sol", next ? "1" : "0");
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
              title="Alternar Modo Cancha (Sol / Noche)"
            >
              {modoSol ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{modoSol ? "Noche" : "Sol"}</span>
            </button>
            <button
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-amber-400"
          >
            <ArrowLeft className="w-4 h-4" /> torneo.live
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopiarWhatsapp}
              className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
            >
              {copiedMsg ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedMsg ? "¡Copiado!" : "Resumen WhatsApp"}
            </button>

            {isAdmin ? (
              <button
                onClick={() => {
                  setIsAdmin(false);
                  sessionStorage.removeItem(`torneosts_auth_${initialSlug}`);
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black inline-flex items-center gap-1"
              >
                <Unlock className="w-3.5 h-3.5" /> Organizador
              </button>
            ) : planilleroAutenticado ? (
              <button
                onClick={() => {
                  setPlanilleroAutenticado(false);
                  sessionStorage.removeItem(`torneosts_planillero_${initialSlug}`);
                }}
                className="px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-black inline-flex items-center gap-1"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Mesa / Planillero
              </button>
            ) : (
              <button
                onClick={() => {
                  setModoAccesoModal("organizador");
                  setShowPinModal(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Lock className="w-3.5 h-3.5 text-amber-400" /> Soy Organizador / Mesa
              </button>
            )}
          </div>
        </div>
      </header>

      <section className="bg-gradient-to-b from-slate-900 to-slate-950 border-b border-slate-800 px-4 py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {torneo.identidad?.logoUrl ? (
              <img
                src={torneo.identidad.logoUrl}
                alt={torneo.identidad.nombreTorneo}
                className="w-16 h-16 rounded-2xl object-cover border border-amber-500/40"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-2xl">
                🏀
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-md border text-[10px] font-black uppercase ${metaDeporte.colorBadge}`}>
                  🏀 {getModalityLabel("baloncesto", modalidadActual)} · {torneo.configuracionDeportiva?.categoria || "Única"}
                </span>
                <span className="text-xs text-slate-400">Org: {torneo.identidad?.organizador}</span>
              </div>
              <h1 className="text-xl sm:text-3xl font-black text-white mt-1">
                {torneo.identidad?.nombreTorneo}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                {torneo.identidad?.frase || `Reglas FIBA · Victoria ${ptsVictoria} pts · Derrota ${ptsDerrota} pt · Sin empates`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {torneo.sedes?.[0]?.mapsUrl && (
              <a
                href={torneo.sedes[0].mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-amber-400" /> Coliseo / Cancha
              </a>
            )}
            {torneo.identidad?.celularContacto && (
              <a
                href={`https://wa.me/57${torneo.identidad.celularContacto.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Organizador
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="border-b border-slate-800 bg-slate-950 sticky top-14 z-30">
        <div className="max-w-7xl mx-auto px-4 flex overflow-x-auto gap-1 py-2">
          {[
            { id: "tablas", label: "Tablas de Posiciones", icon: Trophy },
            { id: "jornadas", label: "Fechas y Resultados", icon: Calendar },
            { id: "anotadores", label: "Anotadores y Faltas", icon: Flame },
            { id: "equipos", label: "Equipos y Plantillas", icon: Users },
            ...(isAdmin ? [{ id: "tesoreria", label: "Tesorería", icon: DollarSign }] : []),
            { id: "noticias", label: "Divulgación y Eventos", icon: Newspaper },
    ...(isAdmin ? [{ id: "medios", label: "Medios y Publicidad", icon: Megaphone }, { id: "ajustes", label: "Configuración Torneo", icon: Settings }] : [])
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition ${
                  tab === item.id
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-400 hover:text-white hover:bg-slate-900"
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <main className="max-w-7xl mx-auto w-full px-4 py-6 flex-1">
        <AdAndPopupEngine
          mode="banner_horizontal"
          currentPage="torneo"
          torneoSlug={initialSlug}
          modalidad={modalidadActual}
          categoria={torneo.configuracionDeportiva?.categoria}
        />

        <div className="mt-4 space-y-6">
          {tab === "tablas" && (
            <div className="space-y-6">
              {Object.keys(tablasPorGrupo).length === 0 ? (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-xs text-slate-400">
                  Aún no hay equipos inscritos en este torneo de baloncesto.
                </div>
              ) : (
                Object.keys(tablasPorGrupo).map((grupo) => (
                  <div key={grupo} className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
                    <div className="px-4 py-3 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-black text-white text-sm">
                          {grupo === "General" ? "Clasificación General · Baloncesto" : `Grupo ${grupo}`}
                        </h3>
                        <span className="text-[11px] text-slate-400">
                          Ganado: {ptsVictoria} pts · Perdido: {ptsDerrota} pt · Sin empates (Tiempo Extra)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => generarPlacaTablaCanvas(torneo, grupo, tablasPorGrupo[grupo] || [], torneo.slug || "baloncesto")}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" /> Imagen Tabla PNG
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="text-slate-400 border-b border-slate-800">
                          <tr>
                            <th className="py-2.5 px-3">#</th>
                            <th className="py-2.5 px-3">Equipo</th>
                            <th className="py-2.5 px-2 text-center">PJ</th>
                            <th className="py-2.5 px-2 text-center">PG</th>
                            <th className="py-2.5 px-2 text-center">PP</th>
                            <th className="py-2.5 px-2 text-center">PF</th>
                            <th className="py-2.5 px-2 text-center">PC</th>
                            <th className="py-2.5 px-2 text-center">DP</th>
                            <th className="py-2.5 px-3 text-center font-black text-amber-400">PTS</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {(tablasPorGrupo[grupo] || []).map((eq, i) => (
                            <tr key={eq.id} className={i < 4 ? "bg-amber-500/5" : ""}>
                              <td className="py-2.5 px-3 font-bold text-slate-400">{i + 1}</td>
                              <td className="py-2.5 px-3 font-extrabold text-white flex items-center gap-2">
                                {eq.escudoUrl && (
                                  <img src={eq.escudoUrl} alt={eq.nombre} className="w-5 h-5 rounded-full object-cover" />
                                )}
                                {eq.nombre}
                              </td>
                              <td className="py-2.5 px-2 text-center">{eq.pj}</td>
                              <td className="py-2.5 px-2 text-center text-emerald-400 font-bold">{eq.pg}</td>
                              <td className="py-2.5 px-2 text-center text-slate-400">{eq.pp}</td>
                              <td className="py-2.5 px-2 text-center">{eq.pf}</td>
                              <td className="py-2.5 px-2 text-center">{eq.pc}</td>
                              <td className="py-2.5 px-2 text-center font-mono">
                                {eq.dp > 0 ? `+${eq.dp}` : eq.dp}
                              </td>
                              <td className="py-2.5 px-3 text-center font-black text-amber-400">{eq.pts}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))
              )}
                <CuadroEliminatorioProyectado
                  torneo={torneo}
                  tablasPorGrupo={tablasPorGrupo}
                  scoreKeys={["puntosLocal", "puntosVisitante"]}
                  isAdmin={isAdmin}
                  onGuardarCrucesProyectados={(crucesProyectados) =>
                    guardarTorneo({
                      ...torneo,
                      configuracionDeportiva: {
                        ...torneo.configuracionDeportiva,
                        crucesProyectados
                      }
                    })
                  }
                />
            </div>
          )}

          {tab === "jornadas" && (
            <div className="space-y-6">
              <ProgramacionManager
            torneo={torneo}
            tablasPorGrupo={tablasPorGrupo}
            teamMap={teamMap}
            isAdmin={isAdmin}
            guardarTorneo={guardarTorneo}
            scoreKeys={["puntosLocal", "puntosVisitante"]}
            sportLabel="Partido de Baloncesto"
            venuePlaceholder="Coliseo / Cancha"
            accent="amber"
            extraHeaderActions={
              torneo.reglasJuego?.modulosActivos?.placasGraficasPro === true ? (
                <button
                  type="button"
                  onClick={() =>
                    generarPlacaJornadaCanvas(
                      torneo,
                      partidosOrdenados,
                      teamMap,
                      torneo.identidad?.placaConfig?.titulo || "PRÓXIMA JORNADA / RESULTADOS",
                      torneo.slug || "baloncesto"
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-black"
                >
                  🎨 Placa Gráfica Jornada
                </button>
              ) : null
            }
            matchFactory={(base) => ({
              ...base,
              puntosLocal: null,
              puntosVisitante: null,
              cuartos: { q1L: 0, q1V: 0, q2L: 0, q2V: 0, q3L: 0, q3V: 0, q4L: 0, q4V: 0, teL: 0, teV: 0 },
              eventos: []
            })}
          />

          <ModalEditarFechaHora
            partido={editPartidoModal}
            torneo={torneo}
            teamMap={teamMap}
            onClose={() => setEditPartidoModal(null)}
            onGuardar={(actualizado) => {
              guardarTorneo({
                ...torneo,
                partidos: (torneo.partidos || []).map((x) => (x.id === actualizado.id ? actualizado : x))
              });
              setEditPartidoModal(null);
            }}
          />

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-400">
                  Encuentros ({partidosOrdenados.length})
                </span>
                <select
                  value={filtroEquipo}
                  onChange={(e) => setFiltroEquipo(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                >
                  <option value="todos">Todos los equipos</option>
                  {(torneo.equipos || []).map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                {ordenarPartidosDescendente(partidosOrdenados).map((p) => {
                  const loc = teamMap[p.localId];
                  const vis = teamMap[p.visitanteId];
                  return (
                    <div
                      key={p.id}
                      className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <span className="text-[11px] font-bold text-amber-400">
                          {formatearEncabezadoPartido(p)}
                        </span>
                        <div className="mt-1.5 flex items-center gap-3 text-sm sm:text-base font-extrabold text-white">
                          <span>{loc?.nombre || "Local"}</span>
                          <span className="px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-amber-400">
                            {p.estado === "jugado" ? `${p.puntosLocal} - ${p.puntosVisitante}` : "VS"}
                          </span>
                          <span>{vis?.nombre || "Visitante"}</span>
                        </div>
                        {p.estado === "jugado" && p.cuartos && (p.cuartos.q1L > 0 || p.cuartos.q1V > 0) && (
                          <p className="text-[11px] text-slate-400 font-mono mt-1">
                            Parciales: 1C ({p.cuartos.q1L}-{p.cuartos.q1V}) · 2C ({p.cuartos.q2L}-{p.cuartos.q2V}) · 3C ({p.cuartos.q3L}-{p.cuartos.q3V}) · 4C ({p.cuartos.q4L}-{p.cuartos.q4V})
                            {(p.cuartos.teL > 0 || p.cuartos.teV > 0) ? ` · TE (${p.cuartos.teL}-${p.cuartos.teV})` : ""}
                          </p>
                        )}
                      </div>

                      {puedeEditarMarcadores && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setEventoForm({ equipoId: p.localId, jugadorId: "", tipo: "doble" });
                              setMarcadorModal({
                                ...p,
                                puntosLocal: p.puntosLocal === null || p.puntosLocal === undefined ? "" : String(p.puntosLocal),
                                puntosVisitante: p.puntosVisitante === null || p.puntosVisitante === undefined ? "" : String(p.puntosVisitante),
                                cuartos: p.cuartos || { q1L: 0, q1V: 0, q2L: 0, q2V: 0, q3L: 0, q3V: 0, q4L: 0, q4V: 0, teL: 0, teV: 0 },
                                eventos: p.eventos || []
                              });
                            }}
                            className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 text-xs font-bold hover:bg-amber-500/30"
                          >
                            {p.estado === "jugado" ? "Editar Acta" : "Cargar Acta"}
                          </button>
                          {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setEditPartidoModal(p)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold"
                    >
                      ✎ Fecha/Hora
                    </button>
                  )}
                  {isAdmin && (
                            <button
                              onClick={() =>
                                guardarTorneo({
                                  ...torneo,
                                  partidos: torneo.partidos.filter((x) => x.id !== p.id)
                                })
                              }
                              className="p-1.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "anotadores" && (
            <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
              <div className="px-4 py-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between">
                <h3 className="font-black text-white text-sm">🏀 Líderes de Puntos, Triples y Faltas</h3>
                <span className="text-[11px] text-slate-400">Límite de faltas por partido: {limiteFaltas}</span>
              </div>
              {estadisticasJugadores.rankingAnotadores.length === 0 ? (
                <div className="p-6 text-xs text-slate-400 text-center">
                  Registra puntos o faltas por jugador en el acta de cada partido para alimentar este ranking.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Jugador</th>
                        <th className="py-2.5 px-3">Equipo</th>
                        <th className="py-2.5 px-2 text-center">Triples (3P)</th>
                        <th className="py-2.5 px-2 text-center">Faltas</th>
                        <th className="py-2.5 px-3 text-center font-black text-amber-400">PTS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {estadisticasJugadores.rankingAnotadores.slice(0, 15).map((st, idx) => (
                        <tr key={st.jugadorId}>
                          <td className="py-2.5 px-3 font-bold text-slate-400">{idx + 1}</td>
                          <td className="py-2.5 px-3 font-extrabold text-white">
                            {st.dorsal ? `#${st.dorsal} ` : ""}
                            {st.nombre}
                          </td>
                          <td className="py-2.5 px-3 text-slate-300">{st.equipoNombre}</td>
                          <td className="py-2.5 px-2 text-center text-cyan-300 font-bold">{st.triples}</td>
                          <td className="py-2.5 px-2 text-center text-rose-300">{st.faltasTotales}</td>
                          <td className="py-2.5 px-3 text-center font-black text-amber-400">{st.puntos}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === "equipos" && (
            <div className="space-y-6">
              {isAdmin && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!nuevoEquipo.nombre.trim()) return;
                    const maxEq = torneo.suscripcion?.maxEquiposPorTorneo || 16;
                    if ((torneo.equipos || []).length >= maxEq) {
                      alert(`Alcanzaste el límite de ${maxEq} equipos de tu plan.`);
                      return;
                    }
                    const creado = {
                      id: `eqb_${Date.now()}`,
                      nombre: nuevoEquipo.nombre.trim(),
                      grupo: nuevoEquipo.grupo,
                      delegado: nuevoEquipo.delegado.trim(),
                      telefono: nuevoEquipo.telefono.trim(),
                      escudoUrl: "",
                      abonoInscripcion: 0,
                      deudaPendiente: 0,
                      jugadores: []
                    };
                    guardarTorneo({ ...torneo, equipos: [...(torneo.equipos || []), creado] });
                    setNuevoEquipo({ nombre: "", grupo: "General", delegado: "", telefono: "" });
                  }}
                  className="rounded-2xl bg-slate-900 border border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-5 gap-2"
                >
                  <input
                    type="text"
                    required
                    placeholder="Nombre del quinteto / club"
                    value={nuevoEquipo.nombre}
                    onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, nombre: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white sm:col-span-2"
                  />
                  <select
                    value={nuevoEquipo.grupo}
                    onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, grupo: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  >
                    <option value="General">Tabla General</option>
                    <option value="A">Grupo A</option>
                    <option value="B">Grupo B</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Capitán / Delegado"
                    value={nuevoEquipo.delegado}
                    onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, delegado: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <button type="submit" className="py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs">
                    + Inscribir Equipo
                  </button>
                </form>
              )}

              {(isAdmin || initialEquipoId) && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const eqId = jugadorForm.equipoId || initialEquipoId;
                    if (!eqId || !jugadorForm.nombre || !jugadorForm.documento) {
                      alert("Selecciona equipo, nombre completo y documento.");
                      return;
                    }
                    const nuevosEquipos = (torneo.equipos || []).map((eq) => {
                      if (eq.id !== eqId) return eq;
                      return {
                        ...eq,
                        jugadores: [
                          ...(eq.jugadores || []),
                          {
                            id: `jb_${Date.now()}`,
                            nombre: jugadorForm.nombre.trim(),
                            documento: jugadorForm.documento.trim(),
                            eps: jugadorForm.eps.trim() || "Activa",
                            celular: jugadorForm.celular.trim(),
                            dorsal: jugadorForm.dorsal || "7"
                          }
                        ]
                      };
                    });
                    guardarTorneo({ ...torneo, equipos: nuevosEquipos });
                    setJugadorForm({ ...jugadorForm, nombre: "", documento: "", eps: "", celular: "", dorsal: "" });
                  }}
                  className="rounded-2xl bg-slate-900 border border-amber-500/30 p-4 space-y-3"
                >
                  <h3 className="text-xs font-black uppercase text-amber-400">
                    + Inscribir Jugador en Plantilla de Baloncesto
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <select
                      value={jugadorForm.equipoId}
                      onChange={(e) => setJugadorForm({ ...jugadorForm, equipoId: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    >
                      <option value="">Equipo...</option>
                      {(torneo.equipos || []).map((eq) => (
                        <option key={eq.id} value={eq.id}>
                          {eq.nombre}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="Nombre completo *"
                      value={jugadorForm.nombre}
                      onChange={(e) => setJugadorForm({ ...jugadorForm, nombre: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Documento *"
                      value={jugadorForm.documento}
                      onChange={(e) => setJugadorForm({ ...jugadorForm, documento: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Dorsal (ej. 23)"
                      value={jugadorForm.dorsal}
                      onChange={(e) => setJugadorForm({ ...jugadorForm, dorsal: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="EPS (opcional)"
                      value={jugadorForm.eps}
                      onChange={(e) => setJugadorForm({ ...jugadorForm, eps: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <input
                      type="tel"
                      placeholder="Celular contacto"
                      value={jugadorForm.celular}
                      onChange={(e) => setJugadorForm({ ...jugadorForm, celular: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <button type="submit" className="py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs">
                      Guardar Jugador
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(torneo.equipos || []).map((eq) => (
                  <div key={eq.id} className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {eq.escudoUrl && (
                          <img src={eq.escudoUrl} alt={eq.nombre} className="w-10 h-10 rounded-xl object-cover" />
                        )}
                        <div>
                          <h4 className="font-extrabold text-white text-sm">{eq.nombre}</h4>
                          <p className="text-[11px] text-slate-400">
                            Delegado: {eq.delegado || "Por definir"} · {(eq.jugadores || []).length} jugadores
                          </p>
                        </div>
                      </div>
                      {isAdmin && (
                        <label className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer">
                          Escudo
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              if (!e.target.files?.[0]) return;
                              setUploading(true);
                              try {
                                const url = await uploadMediaToCloudinary(
                                  e.target.files[0],
                                  `torneosts/${initialSlug}/escudos`,
                                  "escudo"
                                );
                                guardarTorneo({
                                  ...torneo,
                                  equipos: torneo.equipos.map((x) => (x.id === eq.id ? { ...x, escudoUrl: url } : x))
                                });
                              } finally {
                                setUploading(false);
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>
                    {(eq.jugadores || []).length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-800 space-y-1">
                        {eq.jugadores.map((jug) => (
                          <div key={jug.id} className="flex items-center justify-between text-xs text-slate-300">
                            <span>
                              #{jug.dorsal} {jug.nombre}
                            </span>
                            <span className="text-[11px] text-amber-400 font-mono">
                              {estadisticasJugadores.mapa[jug.id]?.puntos || 0} pts
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "tesoreria" && isAdmin && (
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <h3 className="font-black text-white text-base">Control de Inscripciones · Baloncesto</h3>
              {(torneo.equipos || []).map((eq) => (
                <div key={eq.id} className="flex flex-wrap items-center justify-between py-2 border-b border-slate-800 text-xs gap-2">
                  <span className="font-bold text-white">{eq.nombre}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-emerald-400">Abonado: ${(eq.abonoInscripcion || 0).toLocaleString()}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const abono = Number(prompt(`Abono total acumulado para ${eq.nombre}:`, eq.abonoInscripcion || 0));
                        if (!Number.isNaN(abono)) {
                          guardarTorneo({
                            ...torneo,
                            equipos: torneo.equipos.map((x) =>
                              x.id === eq.id ? { ...x, abonoInscripcion: abono } : x
                            )
                          });
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
                    >
                      Actualizar Abono
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {torneo.transmisionEnVivo?.activa && torneo.transmisionEnVivo?.urlTransmision && (
          <div className="mb-4 rounded-2xl bg-red-500/10 border border-red-500/30 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-black text-red-300 inline-flex items-center gap-1.5">
              <Radio className="w-4 h-4 animate-pulse" /> EN VIVO{torneo.transmisionEnVivo.tituloTransmision ? ` · ${torneo.transmisionEnVivo.tituloTransmision}` : ""}
            </span>
            <a
              href={torneo.transmisionEnVivo.urlTransmision}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1 rounded-xl bg-red-500 hover:bg-red-400 text-white font-black inline-flex items-center gap-1"
            >
              Ver Transmisión <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}

        {tab === "noticias" && (
          <NoticiasPanel torneo={torneo} isAdmin={isAdmin} guardarTorneo={guardarTorneo} />
        )}

        {tab === "medios" && isAdmin && (
          <MediosYPublicidadPanel torneo={torneo} guardarTorneo={guardarTorneo} partidosFiltrados={partidosOrdenados} teamMap={teamMap} slugActivo={torneo.slug || "baloncesto"} />
        )}

        {modoSol && (
          <style>{`
            body { background: #f8fafc !important; color: #0f172a !important; }
            .bg-slate-950, .bg-slate-900, .bg-slate-900\\/90 { background-color: #ffffff !important; color: #0f172a !important; }
            .border-slate-800, .border-slate-700 { border-color: #cbd5e1 !important; }
            .text-white, .text-slate-100, .text-slate-200 { color: #0f172a !important; }
            .text-slate-300, .text-slate-400 { color: #475569 !important; }
          `}</style>
        )}

        {tab === "ajustes" && isAdmin && (
            <div className="space-y-6">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
              <h3 className="font-black text-white text-sm">Reglas del Campeonato de Baloncesto</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Puntos por Victoria</label>
                  <input
                    type="number"
                    value={ptsVictoria}
                    onChange={(e) =>
                      guardarTorneo({
                        ...torneo,
                        reglasJuego: { ...torneo.reglasJuego, puntosVictoria: Number(e.target.value) }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Puntos por Derrota en Cancha</label>
                  <input
                    type="number"
                    value={ptsDerrota}
                    onChange={(e) =>
                      guardarTorneo({
                        ...torneo,
                        reglasJuego: { ...torneo.reglasJuego, puntosDerrota: Number(e.target.value) }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Faltas para Expulsión (5×5=5 / 3×3=4)</label>
                  <input
                    type="number"
                    value={limiteFaltas}
                    onChange={(e) =>
                      guardarTorneo({
                        ...torneo,
                        reglasJuego: { ...torneo.reglasJuego, limiteFaltasJugador: Number(e.target.value) }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
                <div>
                  <label className="block text-slate-400 mb-1">PIN de Mesa / Planillero en Cancha</label>
                  <input
                    type="text"
                    value={torneo.pinPlanillero || "4321"}
                    onChange={(e) => guardarTorneo({ ...torneo, pinPlanillero: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Estructura de Tabla</label>
                  <select
                    value={Number(torneo.configuracionDeportiva?.numeroGrupos || 1)}
                    onChange={(e) =>
                      guardarTorneo({
                        ...torneo,
                        configuracionDeportiva: {
                          ...torneo.configuracionDeportiva,
                          numeroGrupos: Number(e.target.value)
                        }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value={1}>Tabla Única (Todos contra Todos)</option>
                    <option value={2}>Por Grupos (Grupo A / Grupo B)</option>
                  </select>
                </div>
              </div>
            </div>
          <ConfiguracionGeneralPanel torneo={torneo} guardarTorneo={guardarTorneo} />
        </div>
          )}
        </div>
      </main>

      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4">
            <div className="flex gap-2 p-1 rounded-xl bg-slate-950">
              <button
                type="button"
                onClick={() => setModoAccesoModal("organizador")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-black ${
                  modoAccesoModal === "organizador" ? "bg-amber-500 text-slate-950" : "text-slate-400"
                }`}
              >
                Organizador
              </button>
              <button
                type="button"
                onClick={() => setModoAccesoModal("planillero")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-black ${
                  modoAccesoModal === "planillero" ? "bg-cyan-500 text-slate-950" : "text-slate-400"
                }`}
              >
                Mesa / Planillero
              </button>
            </div>

            {modoAccesoModal === "organizador" ? (
              <form onSubmit={handleLoginOrganizador} className="space-y-3">
                <h3 className="font-black text-white text-base">Acceso Organizador</h3>
                <input
                  type="text"
                  required
                  placeholder="Celular del organizador"
                  value={loginCelInput}
                  onChange={(e) => setLoginCelInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
                <input
                  type="password"
                  required
                  placeholder="PIN Maestro / Torneo"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center font-mono text-base text-white"
                />
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowPinModal(false)}
                    className="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="flex-1 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black">
                    Ingresar
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleLoginPlanillero} className="space-y-3">
                <h3 className="font-black text-white text-base">Acceso Mesa de Control</h3>
                <p className="text-xs text-slate-400">
                  Ingresa el PIN de mesa para registrar puntos, cuartos y faltas en cancha.
                </p>
                <input
                  type="password"
                  required
                  placeholder="PIN Planillero"
                  value={pinPlanilleroInput}
                  onChange={(e) => setPinPlanilleroInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center font-mono text-lg text-white"
                />
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowPinModal(false)}
                    className="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="flex-1 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-black">
                    Abrir Mesa
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {marcadorModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4 my-6">
            <h3 className="font-black text-white text-base">🏀 Acta Oficial de Baloncesto</h3>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div>
                <p className="text-xs font-bold text-slate-300 mb-1">{teamMap[marcadorModal.localId]?.nombre}</p>
                <input
                  type="text" inputMode="numeric" pattern="[0-9]*" placeholder="0"
                  onFocus={(e) => e.target.select()} value={marcadorModal.puntosLocal}
                  onChange={(e) => setMarcadorModal({ ...marcadorModal, puntosLocal: e.target.value.replace(/\D/g, "") })}
                  className="w-full py-2 rounded-xl bg-slate-950 border border-slate-800 text-center text-2xl font-black text-amber-400"
                />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-300 mb-1">{teamMap[marcadorModal.visitanteId]?.nombre}</p>
                <input
                  type="text" inputMode="numeric" pattern="[0-9]*" placeholder="0"
                  onFocus={(e) => e.target.select()} value={marcadorModal.puntosVisitante}
                  onChange={(e) => setMarcadorModal({ ...marcadorModal, puntosVisitante: e.target.value.replace(/\D/g, "") })}
                  className="w-full py-2 rounded-xl bg-slate-950 border border-slate-800 text-center text-2xl font-black text-amber-400"
                />
              </div>
            </div>

            {marcadorModal.puntosLocal !== "" && marcadorModal.puntosVisitante !== "" && Number(marcadorModal.puntosLocal) === Number(marcadorModal.puntosVisitante) && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>En baloncesto no hay empates. Define el ganador en Tiempo Extra antes de guardar.</span>
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <p className="text-[11px] font-bold uppercase text-slate-400">Desglose por Cuartos (Opcional)</p>
              <div className="grid grid-cols-5 gap-1.5 text-center text-[11px]">
                {["q1", "q2", "q3", "q4", "te"].map((q, idx) => (
                  <div key={q} className="space-y-1">
                    <span className="text-slate-400 font-bold">{idx < 4 ? `${idx + 1}C` : "TE"}</span>
                    <input
                      type="number"
                      min={0}
                      value={marcadorModal.cuartos?.[`${q}L`] ?? 0}
                      onChange={(e) =>
                        setMarcadorModal({
                          ...marcadorModal,
                          cuartos: { ...marcadorModal.cuartos, [`${q}L`]: Number(e.target.value) }
                        })
                      }
                      className="w-full py-1 rounded bg-slate-900 border border-slate-800 text-center text-white"
                    />
                    <input
                      type="number"
                      min={0}
                      value={marcadorModal.cuartos?.[`${q}V`] ?? 0}
                      onChange={(e) =>
                        setMarcadorModal({
                          ...marcadorModal,
                          cuartos: { ...marcadorModal.cuartos, [`${q}V`]: Number(e.target.value) }
                        })
                      }
                      className="w-full py-1 rounded bg-slate-900 border border-slate-800 text-center text-white"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <p className="text-[11px] font-bold uppercase text-amber-400">Registrar Puntos o Faltas por Jugador</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                <select
                  value={eventoForm.equipoId}
                  onChange={(e) => setEventoForm({ ...eventoForm, equipoId: e.target.value, jugadorId: "" })}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
                >
                  <option value={marcadorModal.localId}>{teamMap[marcadorModal.localId]?.nombre}</option>
                  <option value={marcadorModal.visitanteId}>{teamMap[marcadorModal.visitanteId]?.nombre}</option>
                </select>
                <select
                  value={eventoForm.jugadorId}
                  onChange={(e) => setEventoForm({ ...eventoForm, jugadorId: e.target.value })}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
                >
                  <option value="">Jugador...</option>
                  {(teamMap[eventoForm.equipoId]?.jugadores || []).map((j) => (
                    <option key={j.id} value={j.id}>
                      #{j.dorsal} {j.nombre}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1">
                  <select
                    value={eventoForm.tipo}
                    onChange={(e) => setEventoForm({ ...eventoForm, tipo: e.target.value })}
                    className="flex-1 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
                  >
                    <option value="libre">+1 Libre</option>
                    <option value="doble">+2 Doble</option>
                    <option value="triple">+3 Triple</option>
                    <option value="falta">Falta Personal</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!eventoForm.jugadorId) return;
                      const ptsMap = { libre: 1, doble: 2, triple: 3, falta: 0 };
                      const sumaPts = ptsMap[eventoForm.tipo] || 0;
                      const esLocal = eventoForm.equipoId === marcadorModal.localId;
                      const nuevoEv = {
                        id: `evb_${Date.now()}`,
                        equipoId: eventoForm.equipoId,
                        jugadorId: eventoForm.jugadorId,
                        tipo: eventoForm.tipo
                      };
                      setMarcadorModal({
                        ...marcadorModal,
                        puntosLocal: esLocal ? Number(marcadorModal.puntosLocal) + sumaPts : marcadorModal.puntosLocal,
                        puntosVisitante: !esLocal
                          ? Number(marcadorModal.puntosVisitante) + sumaPts
                          : marcadorModal.puntosVisitante,
                        eventos: [...(marcadorModal.eventos || []), nuevoEv]
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black text-xs inline-flex items-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {(marcadorModal.eventos || []).length > 0 && (
                <div className="max-h-28 overflow-y-auto space-y-1 pt-1">
                  {marcadorModal.eventos.map((ev) => {
                    const eq = teamMap[ev.equipoId];
                    const jug = (eq?.jugadores || []).find((j) => j.id === ev.jugadorId);
                    const faltasEnPartido = (marcadorModal.eventos || []).filter(
                      (x) => x.jugadorId === ev.jugadorId && x.tipo === "falta"
                    ).length;
                    return (
                      <div key={ev.id} className="flex items-center justify-between text-[11px] text-slate-300 bg-slate-900 px-2.5 py-1 rounded">
                        <span>
                          <strong>{jug?.nombre || "Jugador"}</strong> ({eq?.nombre}) ·{" "}
                          <span className="uppercase text-amber-300">{ev.tipo}</span>
                          {ev.tipo === "falta" && faltasEnPartido >= limiteFaltas && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-black">
                              EXPULSADO ({faltasEnPartido} faltas)
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setMarcadorModal({
                              ...marcadorModal,
                              eventos: marcadorModal.eventos.filter((x) => x.id !== ev.id)
                            })
                          }
                          className="text-rose-400 font-bold"
                        >
                          ✕
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setMarcadorModal(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Cancelar
              </button>
              <button
                disabled={marcadorModal.puntosLocal !== "" && marcadorModal.puntosVisitante !== "" && Number(marcadorModal.puntosLocal) === Number(marcadorModal.puntosVisitante)}
                onClick={() => {
                  const actualizados = (torneo.partidos || []).map((p) =>
                    p.id === marcadorModal.id ? { ...marcadorModal, estado: "jugado" } : p
                  );
                  guardarTorneo({ ...torneo, partidos: actualizados });
                  setMarcadorModal(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 disabled:opacity-40 text-slate-950 text-xs font-black"
              >
                Guardar Resultado
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
import { generarSlug9Letras } from "../../utils/slugGenerator";
import React, { useMemo, useState } from "react";
import { deleteDoc, doc, setDoc } from "firebase/firestore";
import {
  Search,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Clock,
  KeyRound,
  Shuffle,
  Edit3,
  ExternalLink,
  MessageCircle,
  Copy,
  Trash2,
  Layers
} from "lucide-react";
import { db } from "../../firebase";

const DEPORTES_META = {
  futbol: { label: "Fútbol", emoji: "⚽", badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  baloncesto: { label: "Baloncesto", emoji: "🏀", badge: "bg-orange-500/15 text-orange-300 border-orange-500/30" },
  voleibol: { label: "Voleibol", emoji: "🏐", badge: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  raqueta: { label: "Pádel / Tenis", emoji: "🎾", badge: "bg-lime-500/15 text-lime-300 border-lime-500/30" }
};

function normalizarDeporte(t) {
  const raw = String(
    t?.deporte || t?.configuracionDeportiva?.deporte || t?.identidad?.deporte || "futbol"
  ).toLowerCase();
  if (raw.includes("balonc") || raw.includes("basket")) return "baloncesto";
  if (raw.includes("volei") || raw.includes("voley")) return "voleibol";
  if (raw.includes("raquet") || raw.includes("padel") || raw.includes("tenis")) return "raqueta";
  return "futbol";
}

function evaluarVencimiento(t) {
  const fechaStr =
    t?.suscripcion?.fechaVencimiento ||
    t?.suscripcion?.vencimiento ||
    t?.fechaVencimiento ||
    "";
  if (!fechaStr) {
    return { estado: "sin_fecha", dias: null, label: "Sin fecha", color: "bg-slate-800 text-slate-300" };
  }
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const fin = new Date(`${String(fechaStr).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(fin.getTime())) {
    return { estado: "sin_fecha", dias: null, label: "Sin fecha", color: "bg-slate-800 text-slate-300" };
  }
  const dias = Math.ceil((fin.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
  if (dias < 0) {
    return {
      estado: "vencido",
      dias,
      label: `Vencido (${Math.abs(dias)}d)`,
      color: "bg-red-500/20 text-red-300 border border-red-500/40"
    };
  }
  if (dias <= 7) {
    return {
      estado: "por_vencer",
      dias,
      label: dias === 0 ? "Vence HOY" : `Vence en ${dias}d`,
      color: "bg-amber-500/20 text-amber-300 border border-amber-500/40"
    };
  }
  return {
    estado: "vigente",
    dias,
    label: `Vigente (${dias}d)`,
    color: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
  };
}

function crearDatosSemilla(deporte, slug) {
  const hoy = new Date();
  const venc = new Date(hoy.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const fechaHoy = hoy.toISOString().split("T")[0];

  const nombresPorDeporte = {
    baloncesto: ["Halcones 3x3", "Titanes Sur", "Búfalos Club", "Águilas Norte"],
    voleibol: ["Saque Maestro", "Bloqueo FC", "Vóley Bogotá", "Remate Pro"],
    raqueta: [
      "Pareja Alfa (C. Ruiz / M. Díaz)",
      "Pareja Beta (L. Gómez / J. Soto)",
      "Pareja Gamma (A. Mora / D. Gil)",
      "Pareja Delta (P. Cruz / S. Paz)"
    ]
  };

  const nombres = nombresPorDeporte[deporte] || nombresPorDeporte.voleibol;
  const colores = ["#10b981", "#f59e0b", "#06b6d4", "#ec4899"];

  const equipos = nombres.map((nombre, idx) => ({
    id: `eq_demo_${idx + 1}_${Date.now()}`,
    nombre,
    grupo: "General",
    delegado: `Capitán ${idx + 1}`,
    celular: "3000000000",
    color: colores[idx % colores.length],
    escudoUrl: "",
    jugadores: [
      {
        id: `jug_demo_${idx}_1`,
        nombre: `Jugador ${idx + 1}A`,
        tipoDocumento: "CC",
        documento: `${1000100 + idx * 10 + 1}`,
        dorsal: `${idx + 7}`,
        eps: "Sura EPS"
      },
      {
        id: `jug_demo_${idx}_2`,
        nombre: `Jugador ${idx + 1}B`,
        tipoDocumento: "CC",
        documento: `${1000100 + idx * 10 + 2}`,
        dorsal: `${idx + 10}`,
        eps: "Sanitas EPS"
      }
    ]
  }));

  let partidos = [];
  if (deporte === "baloncesto") {
    partidos = [
      {
        id: `p_demo_1_${Date.now()}`,
        jornada: "Fecha 1",
        fecha: fechaHoy,
        hora: "18:00",
        cancha: "Coliseo Central",
        localId: equipos[0].id,
        visitanteId: equipos[1].id,
        estado: "jugado",
        puntosLocal: 68,
        puntosVisitante: 61,
        cuartos: { q1: { l: 18, v: 15 }, q2: { l: 16, v: 17 }, q3: { l: 20, v: 14 }, q4: { l: 14, v: 15 } }
      },
      {
        id: `p_demo_2_${Date.now()}`,
        jornada: "Fecha 1",
        fecha: fechaHoy,
        hora: "19:30",
        cancha: "Coliseo Central",
        localId: equipos[2].id,
        visitanteId: equipos[3].id,
        estado: "programado",
        puntosLocal: 0,
        puntosVisitante: 0
      }
    ];
  } else if (deporte === "voleibol") {
    partidos = [
      {
        id: `p_demo_1_${Date.now()}`,
        jornada: "Fecha 1",
        fecha: fechaHoy,
        hora: "18:00",
        cancha: "Coliseo Vóley 1",
        localId: equipos[0].id,
        visitanteId: equipos[1].id,
        estado: "jugado",
        setsLocal: 3,
        setsVisitante: 1,
        puntosLocal: 96,
        puntosVisitante: 84,
        parciales: [
          { l: "25", v: "20" },
          { l: "21", v: "25" },
          { l: "25", v: "19" },
          { l: "25", v: "20" },
          { l: "", v: "" }
        ]
      },
      {
        id: `p_demo_2_${Date.now()}`,
        jornada: "Fecha 1",
        fecha: fechaHoy,
        hora: "19:30",
        cancha: "Coliseo Vóley 1",
        localId: equipos[2].id,
        visitanteId: equipos[3].id,
        estado: "programado",
        setsLocal: 0,
        setsVisitante: 0,
        puntosLocal: 0,
        puntosVisitante: 0,
        parciales: [{ l: "", v: "" }, { l: "", v: "" }, { l: "", v: "" }, { l: "", v: "" }, { l: "", v: "" }]
      }
    ];
  } else {
    partidos = [
      {
        id: `p_demo_1_${Date.now()}`,
        jornada: "Ronda 1",
        fecha: fechaHoy,
        hora: "17:00",
        cancha: "Pista 1",
        localId: equipos[0].id,
        visitanteId: equipos[1].id,
        estado: "jugado",
        setsLocal: 2,
        setsVisitante: 1,
        gamesLocal: 16,
        gamesVisitante: 13,
        parciales: [
          { l: "6", v: "4" },
          { l: "4", v: "6" },
          { l: "6", v: "3" }
        ]
      },
      {
        id: `p_demo_2_${Date.now()}`,
        jornada: "Ronda 1",
        fecha: fechaHoy,
        hora: "18:30",
        cancha: "Pista 2",
        localId: equipos[2].id,
        visitanteId: equipos[3].id,
        estado: "programado",
        setsLocal: 0,
        setsVisitante: 0,
        gamesLocal: 0,
        gamesVisitante: 0,
        parciales: [{ l: "", v: "" }, { l: "", v: "" }, { l: "", v: "" }]
      }
    ];
  }

  const titulo =
    deporte === "baloncesto"
      ? "Copa Demo Baloncesto Pro"
      : deporte === "voleibol"
      ? "Copa Demo Voleibol FIVB"
      : "Open Demo Pádel / Tenis";

  return {
    slug,
    deporte,
    modalidad: deporte === "baloncesto" ? "5x5" : deporte === "voleibol" ? "6x6" : "padel_dobles",
    pinAdmin: "1234",
    adminPin: "1234",
    identidad: {
      nombre: titulo,
      nombreTorneo: titulo,
      deporte,
      ciudad: "Bogotá",
      organizador: "Demo Master",
      celularContacto: "3000000000",
      pinOrganizador: "1234"
    },
    suscripcion: {
      plan: "liga",
      modo: "plan_pago",
      estado: "activo",
      fechaVencimiento: venc,
      maxEquiposPorTorneo: 32
    },
    configuracionDeportiva: {
      deporte,
      numeroGrupos: 1,
      clasificanPorGrupo: 4,
      maxJugadoresPorEquipo: deporte === "raqueta" ? 2 : 12
    },
    reglasJuego: {
      modulosActivos: {
        tesoreria: true,
        juegoLimpio: true,
        carneDigitalQR: true,
        estadisticasPro: true,
        publicidadPropia: true,
        placasGraficasPro: true,
        planilleroCancha: true
      }
    },
    equipos,
    partidos,
    sancionesDisciplinarias: [],
    noticias: [],
    tesoreriaPro: { valorInscripcion: 150000, pagos: [], egresos: [], cargosExtra: {} },
    creadoEn: new Date().toISOString()
  };
}

export default function MasterTorneosPanel({
  todosTorneos = [],
  generarPinAleatorio,
  handleActualizarPinRapido,
  handleAutorizarPoc,
  setEditTorneoMaster,
  handleExportarTorneoJson,
  handleRestaurarTorneoJson
}) {
  const [filtroDeporte, setFiltroDeporte] = useState("todos");
  const [soloAlertasVenc, setSoloAlertasVenc] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [creandoDemo, setCreandoDemo] = useState("");
  const [clonandoId, setClonandoId] = useState("");

  const kpisPorDeporte = useMemo(() => {
    const base = {
      futbol: { torneos: 0, equipos: 0, jugadores: 0 },
      baloncesto: { torneos: 0, equipos: 0, jugadores: 0 },
      voleibol: { torneos: 0, equipos: 0, jugadores: 0 },
      raqueta: { torneos: 0, equipos: 0, jugadores: 0 }
    };
    todosTorneos.forEach((t) => {
      const dep = normalizarDeporte(t);
      base[dep].torneos += 1;
      const eqs = Array.isArray(t.equipos) ? t.equipos : [];
      base[dep].equipos += eqs.length;
      base[dep].jugadores += eqs.reduce(
        (acc, e) => acc + (Array.isArray(e.jugadores) ? e.jugadores.length : 0),
        0
      );
    });
    return base;
  }, [todosTorneos]);

  const alertasCount = useMemo(
    () =>
      todosTorneos.filter((t) => {
        const v = evaluarVencimiento(t);
        return v.estado === "vencido" || v.estado === "por_vencer";
      }).length,
    [todosTorneos]
  );

  const torneosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return todosTorneos
      .map((t) => ({
        ...t,
        _deporte: normalizarDeporte(t),
        _venc: evaluarVencimiento(t)
      }))
      .filter((t) => {
        if (filtroDeporte !== "todos" && t._deporte !== filtroDeporte) return false;
        if (soloAlertasVenc && t._venc.estado !== "vencido" && t._venc.estado !== "por_vencer") return false;
        if (q) {
          const texto = `${t.slug} ${t.identidad?.nombreTorneo || ""} ${t.identidad?.nombre || ""} ${
            t.identidad?.organizador || ""
          } ${t.identidad?.celularContacto || ""} ${t.identidad?.ciudad || ""}`.toLowerCase();
          if (!texto.includes(q)) return false;
        }
        return true;
      });
  }, [todosTorneos, filtroDeporte, soloAlertasVenc, busqueda]);

  const handleCrearDemo = async (deporte) => {
    setCreandoDemo(deporte);
    try {
      const nombreDemoBase =
        deporte === "baloncesto"
          ? "Copa Demo Baloncesto Pro"
          : deporte === "voleibol"
          ? "Copa Demo Voleibol FIVB"
          : deporte === "raqueta"
          ? "Open Demo Padel Tenis"
          : "Copa Demo Futbol";
      const slug = generarSlug9Letras(
        nombreDemoBase,
        deporte,
        (todosTorneos || []).map((x) => x.slug)
      );
      const payload = crearDatosSemilla(deporte, slug);
      await setDoc(doc(db, "tournaments", slug), payload);
      if (confirm(`✅ Torneo Demo creado: ?torneo=${slug} (PIN: 1234).\n\n¿Deseas abrirlo en una nueva pestaña?`)) {
        sessionStorage.setItem(`torneosts_auth_${slug}`, "true");
        window.open(`/?torneo=${slug}`, "_blank");
      }
    } catch (err) {
      alert("Error al crear torneo demo: " + (err?.message || "intenta de nuevo."));
    } finally {
      setCreandoDemo("");
    }
  };

  const handleClonarTemporada = async (t) => {
    const nombreBase = t.identidad?.nombreTorneo || t.identidad?.nombre || t.slug;
    const nuevoNombre = prompt(`Nombre para la nueva temporada clonada de "${nombreBase}":`, `${nombreBase} · Ed. 2`);
    if (!nuevoNombre || !nuevoNombre.trim()) return;

    const deporteClon = t._deporte || t.deporte || t.configuracionDeportiva?.deporte || "futbol";
    const nuevoSlug = generarSlug9Letras(
      nuevoNombre,
      deporteClon,
      (todosTorneos || []).map((x) => x.slug)
    );

    setClonandoId(t.slug);
    try {
      const { _deporte, _venc, slug, ...base } = t;
      const clon = {
        ...base,
        slug: nuevoSlug,
        identidad: {
          ...(base.identidad || {}),
          nombre: nuevoNombre.trim(),
          nombreTorneo: nuevoNombre.trim()
        },
        partidos: [],
        sancionesDisciplinarias: [],
        noticias: [],
        tesoreriaPro: {
          valorInscripcion: base.tesoreriaPro?.valorInscripcion || 0,
          pagos: [],
          egresos: [],
          cargosExtra: {}
        },
        creadoEn: new Date().toISOString(),
        clonadoDe: t.slug
      };
      await setDoc(doc(db, "tournaments", nuevoSlug), clon);
      if (
        confirm(
          `✅ Nueva temporada creada: ?torneo=${nuevoSlug}\nSe conservaron ${(clon.equipos || []).length} equipos/parejas y se limpiaron partidos y tesorería.\n\n¿Abrir en una nueva pestaña?`
        )
      ) {
        sessionStorage.setItem(`torneosts_auth_${nuevoSlug}`, "true");
        window.open(`/?torneo=${nuevoSlug}`, "_blank");
      }
    } catch (err) {
      alert("Error al clonar torneo: " + (err?.message || "intenta de nuevo."));
    } finally {
      setClonandoId("");
    }
  };

  const handleCobroWhatsApp = (t) => {
    const celRaw =
      t.identidad?.celularContacto ||
      t.identidad?.celular ||
      t.organizadorCelular ||
      t.celular ||
      "";
    const cel = String(celRaw).replace(/\D/g, "");
    const tel = cel.length === 10 ? `57${cel}` : cel;
    const nombre = t.identidad?.nombreTorneo || t.identidad?.nombre || t.slug;
    const plan = t.suscripcion?.plan || t.suscripcion?.modo || "Estándar";
    const fechaV = t.suscripcion?.fechaVencimiento || t.suscripcion?.vencimiento || "próximamente";
    const msg = `Hola ${t.identidad?.organizador || "Organizador"}, te saludamos de *TorneosTS (torneo.live)*. Te recordamos que tu campeonato *${nombre}* (Plan ${plan}) tiene fecha de renovación *${fechaV}*. Escríbenos por aquí para renovarlo y mantenerlo activo sin interrupciones.`;
    const url = tel
      ? `https://wa.me/${tel}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 1. KPIS Y FILTRO INTERACTIVO POR DEPORTE */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {Object.keys(DEPORTES_META).map((depKey) => {
          const meta = DEPORTES_META[depKey];
          const kpi = kpisPorDeporte[depKey];
          const activo = filtroDeporte === depKey;
          return (
            <button
              key={depKey}
              type="button"
              onClick={() => setFiltroDeporte(activo ? "todos" : depKey)}
              className={`text-left rounded-2xl p-4 border transition ${
                activo
                  ? "bg-slate-800/90 border-cyan-400"
                  : "bg-slate-900 border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-black text-white text-sm">
                  {meta.emoji} {meta.label}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-950 text-cyan-300 font-mono font-black">
                  {kpi.torneos}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                {kpi.equipos} equipos/parejas · {kpi.jugadores} jugadores
              </p>
            </button>
          );
        })}
      </div>

      {/* 2. CREADOR RÁPIDO DE TORNEOS DEMO CON DATOS SEMILLA */}
      <div className="rounded-2xl bg-slate-900 border border-cyan-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-black text-cyan-300 uppercase flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Creador Rápido de Torneos Demo (Datos Semilla)
          </h3>
          <p className="text-[11px] text-slate-400">
            Crea en 1 clic un torneo de prueba poblado con 4 equipos/parejas, jugadores y partidos (PIN: <strong className="text-white">1234</strong>).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={Boolean(creandoDemo)}
            onClick={() => handleCrearDemo("baloncesto")}
            className="px-3 py-1.5 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/40 text-orange-300 font-black"
          >
            {creandoDemo === "baloncesto" ? "Creando..." : "+ Demo Baloncesto"}
          </button>
          <button
            type="button"
            disabled={Boolean(creandoDemo)}
            onClick={() => handleCrearDemo("voleibol")}
            className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-black"
          >
            {creandoDemo === "voleibol" ? "Creando..." : "+ Demo Voleibol"}
          </button>
          <button
            type="button"
            disabled={Boolean(creandoDemo)}
            onClick={() => handleCrearDemo("raqueta")}
            className="px-3 py-1.5 rounded-xl bg-lime-500/20 hover:bg-lime-500/30 border border-lime-500/40 text-lime-300 font-black"
          >
            {creandoDemo === "raqueta" ? "Creando..." : "+ Demo Pádel / Tenis"}
          </button>
        </div>
      </div>

      {/* 3. BARRA DE BÚSQUEDA Y FILTRO DE VENCIMIENTOS */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar torneo, slug, organizador..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white w-64"
            />
          </div>
          <button
            type="button"
            onClick={() => setFiltroDeporte("todos")}
            className={`px-3 py-2 rounded-xl font-bold ${
              filtroDeporte === "todos"
                ? "bg-cyan-400 text-slate-950 font-black"
                : "bg-slate-900 border border-slate-800 text-slate-300"
            }`}
          >
            Todos ({todosTorneos.length})
          </button>
          <button
            type="button"
            onClick={() => setSoloAlertasVenc((v) => !v)}
            className={`px-3 py-2 rounded-xl font-bold inline-flex items-center gap-1.5 ${
              soloAlertasVenc
                ? "bg-amber-500 text-slate-950 font-black"
                : "bg-slate-900 border border-amber-500/40 text-amber-300"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" /> Alertas Vencimiento ({alertasCount})
          </button>
        </div>
        <span className="text-slate-400 font-bold inline-flex items-center gap-1">
          <Layers className="w-3.5 h-3.5 text-cyan-400" /> {torneosFiltrados.length} de {todosTorneos.length}
        </span>
      </div>

      {/* 4. TABLA MAESTRA UNIFICADA (CLÁSICA + MULTI-DEPORTE PRO) */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 pr-2">Torneo / Deporte</th>
                <th className="py-2.5 pr-2">Usuario / Org.</th>
                <th className="py-2.5 pr-2">PIN Clave</th>
                <th className="py-2.5 pr-2">Estado / Semáforo</th>
                <th className="py-2.5">Acciones (Todos los Deportes)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {torneosFiltrados.map((t) => {
                const pendiente = t.suscripcion?.estado === "pendiente_autorizacion";
                const meta = DEPORTES_META[t._deporte] || DEPORTES_META.futbol;
                const nombre = t.identidad?.nombreTorneo || t.identidad?.nombre || t.slug;
                const pinActual = t.pinAdmin || t.adminPin || "2026";
                return (
                  <tr key={t.slug} className={pendiente ? "bg-amber-500/5" : ""}>
                    <td className="py-3 pr-2 font-bold text-white">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{nombre}</span>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${meta.badge}`}>
                          {meta.emoji} {meta.label}
                        </span>
                      </div>
                      <span className="block text-[11px] text-emerald-400 font-mono">?torneo={t.slug}</span>
                    </td>
                    <td className="py-3 pr-2 text-slate-300">
                      <span className="font-mono font-bold text-white block">
                        {t.slug === "cop" && (!t.identidad?.organizador || t.identidad?.organizador === "TorneosTS Demo")
                          ? "Usuario: demo"
                          : t.identidad?.celularContacto || "Sin celular"}
                      </span>
                      <span className="text-slate-400">{t.identidad?.organizador || "—"}</span>
                    </td>
                    <td className="py-3 pr-2">
                      <div className="inline-flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1">
                        <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                        <span className="font-mono font-black text-amber-300 text-sm">{pinActual}</span>
                        <button
                          type="button"
                          title="Generar nuevo PIN"
                          onClick={() => {
                            const np = generarPinAleatorio();
                            if (confirm(`¿Confirmas cambiar el PIN de "${nombre}" al nuevo código ${np}?`)) {
                              handleActualizarPinRapido(t.slug, np);
                            }
                          }}
                          className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          <Shuffle className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Editar PIN"
                          onClick={() => {
                            const nuevo = prompt(`Nuevo PIN para "${nombre}":`, pinActual);
                            if (nuevo && confirm(`¿Guardar el nuevo PIN "${nuevo}" para "${nombre}"?`)) {
                              handleActualizarPinRapido(t.slug, nuevo);
                            }
                          }}
                          className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 pr-2 space-y-1">
                      {pendiente ? (
                        <button
                          type="button"
                          onClick={() => handleAutorizarPoc(t)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] animate-pulse block"
                        >
                          ✓ Autorizar PoC (30 días)
                        </button>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              t.suscripcion?.estado === "suspendido"
                                ? "bg-red-500/15 text-red-400"
                                : "bg-emerald-500/15 text-emerald-400"
                            }`}
                          >
                            {t.suscripcion?.modo || "activo"} · {t.suscripcion?.estado || "activo"}
                          </span>
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 ${t._venc.color}`}>
                            {t._venc.estado === "vencido" ? (
                              <AlertTriangle className="w-3 h-3" />
                            ) : t._venc.estado === "por_vencer" ? (
                              <Clock className="w-3 h-3" />
                            ) : (
                              <CheckCircle2 className="w-3 h-3" />
                            )}
                            {t._venc.label}
                          </span>
                        </div>
                      )}
                      <span className="block font-mono text-[11px] text-slate-400">
                        Equipos: {t.equipos?.length || 0} / {t.suscripcion?.maxEquiposPorTorneo || t.suscripcion?.limiteEquipos || 16}
                      </span>
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditTorneoMaster({ esNuevo: false, ...t })}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 font-bold hover:bg-amber-500/30 inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> Editar Todo
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sessionStorage.setItem(`torneosts_auth_${t.slug}`, "true");
                            window.open(`/?torneo=${t.slug}`, "_blank");
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 font-bold hover:bg-cyan-500/30 inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" /> Abrir
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCobroWhatsApp(t)}
                          title="Enviar recordatorio de renovación por WhatsApp"
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 font-bold hover:bg-emerald-500/25 inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" /> Cobro WA
                        </button>
                        <button
                          type="button"
                          disabled={clonandoId === t.slug}
                          onClick={() => handleClonarTemporada(t)}
                          title="Clonar torneo para nueva temporada"
                          className="px-2.5 py-1.5 rounded-lg bg-purple-500/20 text-purple-300 font-bold hover:bg-purple-500/30 inline-flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" /> {clonandoId === t.slug ? "Clonando..." : "Clonar"}
                        </button>
                        <button
                          type="button"
                          title="Descargar respaldo JSON de este torneo"
                          onClick={() => handleExportarTorneoJson(t)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 font-bold hover:bg-emerald-500/25"
                        >
                          💾 JSON
                        </button>
                        <label
                          title="Restaurar este torneo desde un archivo JSON"
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-500/20 text-indigo-300 font-bold hover:bg-indigo-500/30 cursor-pointer"
                        >
                          ♻️ Restaurar
                          <input
                            type="file"
                            accept="application/json,.json"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleRestaurarTorneoJson(t, f);
                              e.target.value = "";
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={async () => {
                            if (confirm(`¿Eliminar el torneo "${nombre}"?`)) {
                              await deleteDoc(doc(db, "tournaments", t.slug));
                            }
                          }}
                          className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
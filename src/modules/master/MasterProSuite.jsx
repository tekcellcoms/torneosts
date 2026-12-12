import React, { useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import {
  ShieldCheck,
  Search,
  Download,
  Copy,
  MessageCircle,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sparkles,
  Lock,
  ArrowLeft,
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
  const raw = String(t?.deporte || t?.configuracionDeportiva?.deporte || t?.identidad?.deporte || "futbol").toLowerCase();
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
    return { estado: "sin_fecha", dias: null, label: "Sin vencimiento", color: "bg-slate-800 text-slate-300" };
  }
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const fin = new Date(`${String(fechaStr).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(fin.getTime())) {
    return { estado: "sin_fecha", dias: null, label: "Sin vencimiento", color: "bg-slate-800 text-slate-300" };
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
    raqueta: ["Pareja Alfa (C. Ruiz / M. Díaz)", "Pareja Beta (L. Gómez / J. Soto)", "Pareja Gamma (A. Mora / D. Gil)", "Pareja Delta (P. Cruz / S. Paz)"]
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
      estado: "plan_pago",
      fechaVencimiento: venc,
      limiteEquipos: 32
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

export default function MasterProSuite({ onOpenTournament, onBackToPortal, onSwitchClassic }) {
  const [autenticado, setAutenticado] = useState(
    () => sessionStorage.getItem("torneosts_master_auth") === "true"
  );
  const [credsReales, setCredsReales] = useState({ usuario: "admin", clave: "TorneosTS2026*" });
  const [loginForm, setLoginForm] = useState({ usuario: "", clave: "" });
  const [errorLogin, setErrorLogin] = useState("");

  const [torneos, setTorneos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtroDeporte, setFiltroDeporte] = useState("todos");
  const [soloAlertasVenc, setSoloAlertasVenc] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [creandoDemo, setCreandoDemo] = useState("");
  const [clonandoId, setClonandoId] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "configuracion_web", "master_auth"), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        if (d?.usuario && d?.clave) setCredsReales({ usuario: d.usuario, clave: d.clave });
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!autenticado) return;
    const unsub = onSnapshot(collection(db, "tournaments"), (snap) => {
      const lista = snap.docs.map((d) => ({ slug: d.id, ...d.data() }));
      setTorneos(lista);
      setCargando(false);
    });
    return () => unsub();
  }, [autenticado]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (
      loginForm.usuario.trim() === credsReales.usuario &&
      loginForm.clave.trim() === credsReales.clave
    ) {
      sessionStorage.setItem("torneosts_master_auth", "true");
      setAutenticado(true);
      setErrorLogin("");
    } else {
      setErrorLogin("Usuario o contraseña Master incorrectos.");
    }
  };

  const kpisPorDeporte = useMemo(() => {
    const base = {
      futbol: { torneos: 0, equipos: 0, jugadores: 0 },
      baloncesto: { torneos: 0, equipos: 0, jugadores: 0 },
      voleibol: { torneos: 0, equipos: 0, jugadores: 0 },
      raqueta: { torneos: 0, equipos: 0, jugadores: 0 }
    };
    torneos.forEach((t) => {
      const dep = normalizarDeporte(t);
      base[dep].torneos += 1;
      const eqs = Array.isArray(t.equipos) ? t.equipos : [];
      base[dep].equipos += eqs.length;
      base[dep].jugadores += eqs.reduce((acc, e) => acc + (Array.isArray(e.jugadores) ? e.jugadores.length : 0), 0);
    });
    return base;
  }, [torneos]);

  const torneosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return torneos
      .map((t) => ({
        ...t,
        _deporte: normalizarDeporte(t),
        _venc: evaluarVencimiento(t)
      }))
      .filter((t) => {
        if (filtroDeporte !== "todos" && t._deporte !== filtroDeporte) return false;
        if (soloAlertasVenc && t._venc.estado !== "vencido" && t._venc.estado !== "por_vencer") return false;
        if (q) {
          const texto = `${t.slug} ${t.identidad?.nombre || ""} ${t.identidad?.nombreTorneo || ""} ${t.identidad?.organizador || ""} ${t.identidad?.ciudad || ""}`.toLowerCase();
          if (!texto.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const peso = { vencido: 0, por_vencer: 1, vigente: 2, sin_fecha: 3 };
        return peso[a._venc.estado] - peso[b._venc.estado] || a.slug.localeCompare(b.slug);
      });
  }, [torneos, filtroDeporte, soloAlertasVenc, busqueda]);

  const alertasCount = useMemo(
    () =>
      torneos.filter((t) => {
        const v = evaluarVencimiento(t);
        return v.estado === "vencido" || v.estado === "por_vencer";
      }).length,
    [torneos]
  );

  const handleCrearDemo = async (deporte) => {
    setCreandoDemo(deporte);
    try {
      const sufijo = Math.floor(10 + Math.random() * 89);
      const pref = deporte === "baloncesto" ? "bal" : deporte === "voleibol" ? "vol" : "raq";
      const slug = `dem-${pref}-${sufijo}`;
      const payload = crearDatosSemilla(deporte, slug);
      await setDoc(doc(db, "tournaments", slug), payload);
      if (confirm(`✅ Torneo Demo creado: ?torneo=${slug} (PIN Organizador: 1234).\n\n¿Deseas abrirlo ahora mismo?`)) {
        onOpenTournament?.(slug);
      }
    } catch (err) {
      alert("Error al crear torneo demo: " + (err?.message || "intenta de nuevo."));
    } finally {
      setCreandoDemo("");
    }
  };

  const handleDescargarBackup = (t) => {
    const { _deporte, _venc, ...limpio } = t;
    const blob = new Blob([JSON.stringify(limpio, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const fecha = new Date().toISOString().split("T")[0];
    a.href = url;
    a.download = `backup_${t.slug}_${fecha}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClonarTemporada = async (t) => {
    const nombreBase = t.identidad?.nombre || t.identidad?.nombreTorneo || t.slug;
    const nuevoNombre = prompt(`Nombre para la nueva temporada clonada de "${nombreBase}":`, `${nombreBase} · Ed. 2`);
    if (!nuevoNombre || !nuevoNombre.trim()) return;

    const pref = nuevoNombre
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toLowerCase()
      .slice(0, 3) || "tor";
    const nuevoSlug = `${pref}-${Math.floor(10 + Math.random() * 89)}`;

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
      if (confirm(`✅ Nueva temporada creada: ?torneo=${nuevoSlug}\nSe conservaron ${(clon.equipos || []).length} equipos/parejas y se limpiaron partidos y tesorería.\n\n¿Deseas abrirla ahora?`)) {
        onOpenTournament?.(nuevoSlug);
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
    const nombre = t.identidad?.nombre || t.identidad?.nombreTorneo || t.slug;
    const plan = t.suscripcion?.plan || "Estándar";
    const fechaV = t.suscripcion?.fechaVencimiento || t.suscripcion?.vencimiento || "próximamente";
    const msg = `Hola ${t.identidad?.organizador || "Organizador"}, te saludamos del equipo de *TorneosTS (torneo.live)*. Te recordamos que tu campeonato *${nombre}* (Plan ${plan}) tiene fecha de renovación *${fechaV}*. Escríbenos por aquí para renovarlo en 1 minuto y mantener tu torneo activo sin interrupciones.`;
    const url = tel
      ? `https://wa.me/${tel}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  if (!autenticado) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 text-cyan-400 font-black text-sm">
            <Lock className="w-4 h-4" /> Acceso Suite Master Pro
          </div>
          {errorLogin && (
            <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 font-bold">
              {errorLogin}
            </div>
          )}
          <input
            type="text"
            required
            placeholder="Usuario Master"
            value={loginForm.usuario}
            onChange={(e) => setLoginForm({ ...loginForm, usuario: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
          <input
            type="password"
            required
            placeholder="Contraseña Master"
            value={loginForm.clave}
            onChange={(e) => setLoginForm({ ...loginForm, clave: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black">
            Ingresar a Suite Master Pro
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-12">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 text-xs">
        {/* ENCABEZADO */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-cyan-400" /> Suite Master Multi-Deporte Pro
            </h1>
            <p className="text-slate-400 mt-0.5">
              Control global por disciplina, creación rápida de demos, semáforo de renovaciones, backups JSON y clonación de temporadas.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onSwitchClassic && (
              <button
                type="button"
                onClick={onSwitchClassic}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold"
              >
                Ir a Consola Clásica
              </button>
            )}
            {onBackToPortal && (
              <button
                type="button"
                onClick={onBackToPortal}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 font-bold inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Portal
              </button>
            )}
          </div>
        </div>

        {/* 1. KPIS POR DEPORTE */}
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
                <p className="text-[11px] text-slate-400 mt-2">
                  {kpi.equipos} equipos/parejas · {kpi.jugadores} jugadores
                </p>
              </button>
            );
          })}
        </div>

        {/* 2. CREADOR RÁPIDO DE TORNEOS DEMO CON DATOS SEMILLA */}
        <div className="rounded-2xl bg-slate-900 border border-cyan-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black text-cyan-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Creador Rápido de Torneos Demo (Datos Semilla)
            </h2>
            <p className="text-[11px] text-slate-400">
              Crea en 1 clic un torneo de prueba ya poblado con 4 equipos/parejas, jugadores y partidos (PIN Organizador: <strong className="text-white">1234</strong>).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={Boolean(creandoDemo)}
              onClick={() => handleCrearDemo("baloncesto")}
              className="px-3 py-2 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/40 text-orange-300 font-black"
            >
              {creandoDemo === "baloncesto" ? "Creando..." : "+ Demo Baloncesto"}
            </button>
            <button
              type="button"
              disabled={Boolean(creandoDemo)}
              onClick={() => handleCrearDemo("voleibol")}
              className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-black"
            >
              {creandoDemo === "voleibol" ? "Creando..." : "+ Demo Voleibol"}
            </button>
            <button
              type="button"
              disabled={Boolean(creandoDemo)}
              onClick={() => handleCrearDemo("raqueta")}
              className="px-3 py-2 rounded-xl bg-lime-500/20 hover:bg-lime-500/30 border border-lime-500/40 text-lime-300 font-black"
            >
              {creandoDemo === "raqueta" ? "Creando..." : "+ Demo Pádel / Tenis"}
            </button>
          </div>
        </div>

        {/* 3. BARRA DE FILTROS + SEMÁFORO DE VENCIMIENTOS */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Buscar por slug, nombre, ciudad..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white w-64"
              />
            </div>

            <button
              type="button"
              onClick={() => setFiltroDeporte("todos")}
              className={`px-3 py-2 rounded-xl font-bold ${
                filtroDeporte === "todos" ? "bg-cyan-400 text-slate-950 font-black" : "bg-slate-900 border border-slate-800 text-slate-300"
              }`}
            >
              Todos ({torneos.length})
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

          <span className="text-slate-400 font-bold flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-cyan-400" /> Mostrando {torneosFiltrados.length} de {torneos.length} torneos
          </span>
        </div>

        {/* 4. TABLA MAESTRA CON SEMÁFORO, BACKUP JSON, CLONAR Y COBRO WA */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
          {cargando ? (
            <div className="p-8 text-center text-slate-400 animate-pulse">Cargando torneos desde Firestore...</div>
          ) : torneosFiltrados.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No hay torneos que coincidan con el filtro actual.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950/90 border-b border-slate-800 text-[10px] uppercase text-slate-400">
                    <th className="py-3 px-3">Torneo / Slug</th>
                    <th className="py-3 px-2">Deporte</th>
                    <th className="py-3 px-2 text-center">Equipos</th>
                    <th className="py-3 px-2 text-center">PIN</th>
                    <th className="py-3 px-2">Semáforo Renovación</th>
                    <th className="py-3 px-3 text-right">Acciones Pro</th>
                  </tr>
                </thead>
                <tbody>
                  {torneosFiltrados.map((t) => {
                    const meta = DEPORTES_META[t._deporte] || DEPORTES_META.futbol;
                    const nombre = t.identidad?.nombre || t.identidad?.nombreTorneo || t.slug;
                    const pin = t.pinAdmin || t.adminPin || t.identidad?.pinOrganizador || "—";
                    return (
                      <tr key={t.slug} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                        <td className="py-3 px-3">
                          <p className="font-black text-white">{nombre}</p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            ?torneo={t.slug}{t.identidad?.ciudad ? ` · ${t.identidad.ciudad}` : ""}
                          </p>
                        </td>
                        <td className="py-3 px-2">
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${meta.badge}`}>
                            {meta.emoji} {meta.label}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center font-mono text-slate-200 font-bold">
                          {(t.equipos || []).length}
                        </td>
                        <td className="py-3 px-2 text-center font-mono text-cyan-300 font-bold">{pin}</td>
                        <td className="py-3 px-2">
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
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenTournament?.(t.slug)}
                              className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 font-bold inline-flex items-center gap-1"
                              title="Abrir Torneo"
                            >
                              <ExternalLink className="w-3 h-3" /> Abrir
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCobroWhatsApp(t)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-bold inline-flex items-center gap-1"
                              title="Enviar Recordatorio de Renovación por WhatsApp"
                            >
                              <MessageCircle className="w-3 h-3" /> Cobro WA
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDescargarBackup(t)}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold inline-flex items-center gap-1"
                              title="Descargar Backup JSON"
                            >
                              <Download className="w-3 h-3" /> JSON
                            </button>
                            <button
                              type="button"
                              disabled={clonandoId === t.slug}
                              onClick={() => handleClonarTemporada(t)}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-bold inline-flex items-center gap-1"
                              title="Clonar Torneo para Nueva Temporada"
                            >
                              <Copy className="w-3 h-3" /> {clonandoId === t.slug ? "Clonando..." : "Clonar"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
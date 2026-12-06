import React, { useEffect, useState } from "react";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import {
  Trophy,
  Radio,
  Search,
  MapPin,
  Calendar,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  MessageCircle,
  CheckCircle2,
  X,
  LogIn,
  Mail,
  Phone,
  Clock,
  Globe,
  Send
} from "lucide-react";
import AdAndPopupEngine from "./AdAndPopupEngine";

const CATEGORIAS_LABELS = {
  infantil: "Infantil",
  juvenil: "Juvenil",
  unica: "Única",
  femenino: "Femenino",
  mixto: "Mixto",
  veteranos_35: "Veteranos +35",
  veteranos_40: "Veteranos +40",
  master_45: "Máster +45"
};

const DEFAULT_MASTER_CONTACTO = {
  empresa: "TEKCELLCOM Solutions",
  correo: "tekcellcoms@gmail.com",
  celularWhatsapp: "3000000000",
  telefonoAlterno: "",
  ciudad: "Bogotá, Colombia",
  horario: "Lunes a Domingo · 8:00 AM - 9:00 PM",
  instagram: "",
  facebook: "",
  tiktok: "",
  youtube: "",
  linkedin: ""
};

export default function LandingPortal({
  vistaActual = "inicio",
  onChangeVista,
  onOpenTournament
}) {
  const [torneos, setTorneos] = useState([]);
  const [organizadores, setOrganizadores] = useState([]);
  const [contactoMaster, setContactoMaster] = useState(DEFAULT_MASTER_CONTACTO);
  const [busqueda, setBusqueda] = useState("");
  const [filtroModalidad, setFiltroModalidad] = useState("todas");
  const [showPocModal, setShowPocModal] = useState(false);
  const [showLoginOrgModal, setShowLoginOrgModal] = useState(false);
  const [loginOrgForm, setLoginOrgForm] = useState({ celular: "", pin: "" });
  const [misTorneosLogin, setMisTorneosLogin] = useState(null);
  const [creando, setCreando] = useState(false);
  const [contactForm, setContactForm] = useState({
    nombre: "",
    celular: "",
    correo: "",
    asunto: "Información de Planes",
    mensaje: ""
  });

  const [formPoc, setFormPoc] = useState({
    nombreTorneo: "",
    organizador: "",
    celular: "",
    ciudad: "Bogotá",
    cancha: "",
    modalidadFutbol: "banquitas",
    categoria: "unica",
    rama: "Masculino",
    pin: "2026"
  });

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "tournaments"),
      (snap) => {
        const lista = [];
        snap.forEach((d) => {
          const data = d.data();
          if (data.suscripcion?.estado !== "suspendido") {
            lista.push({ slug: d.id, ...data });
          }
        });
        setTorneos(lista);
      },
      () => {}
    );
    const unsubOrgs = onSnapshot(
      collection(db, "organizers"),
      (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        setOrganizadores(list);
      },
      () => {}
    );
    const unsubContacto = onSnapshot(
      doc(db, "configuracion_web", "contacto_master"),
      (snap) => {
        if (snap.exists()) {
          setContactoMaster({ ...DEFAULT_MASTER_CONTACTO, ...snap.data() });
        }
      },
      () => {}
    );
    return () => {
      unsub();
      unsubOrgs();
      unsubContacto();
    };
  }, []);

  const waMasterClean = (contactoMaster.celularWhatsapp || "3000000000").replace(/\D/g, "");
  const waMasterLink = (texto) =>
    `https://wa.me/${waMasterClean.startsWith("57") ? waMasterClean : `57${waMasterClean}`}?text=${encodeURIComponent(texto)}`;

  const handleAutenticarOrganizador = (e) => {
    e.preventDefault();
    const userInput = loginOrgForm.celular.trim().toLowerCase();
    const celLimpio = loginOrgForm.celular.replace(/\D/g, "");
    const pinIngresado = loginOrgForm.pin.trim();
    if (!userInput || !pinIngresado) return;

    if (userInput === "demo" && pinIngresado === "1234") {
      sessionStorage.setItem("torneosts_auth_cop", "true");
      setShowLoginOrgModal(false);
      onOpenTournament("cop");
      return;
    }

    const orgMatch = organizadores.find(
      (o) => (o.celular || "").replace(/\D/g, "") === celLimpio && (o.pinMaestro || "") === pinIngresado
    );

    const torneosCoincidentes = torneos.filter((t) => {
      if (t.slug === "cop") return false;
      const celT = (t.identidad?.celularContacto || "").replace(/\D/g, "");
      if (orgMatch) return celT === celLimpio || t.organizadorId === orgMatch.id;
      return celLimpio && celT === celLimpio && (t.pinAdmin || "2026") === pinIngresado;
    });

    if (torneosCoincidentes.length === 1) {
      const target = torneosCoincidentes[0];
      sessionStorage.setItem(`torneosts_auth_${target.slug}`, "true");
      setShowLoginOrgModal(false);
      onOpenTournament(target.slug);
    } else if (torneosCoincidentes.length > 1) {
      torneosCoincidentes.forEach((t) => sessionStorage.setItem(`torneosts_auth_${t.slug}`, "true"));
      setMisTorneosLogin(torneosCoincidentes);
    } else if (orgMatch) {
      alert(`Bienvenido ${orgMatch.nombre}. Aún no tienes torneos asignados; puedes crear tu torneo ahora.`);
      setShowLoginOrgModal(false);
      setShowPocModal(true);
    } else {
      alert("Usuario/Celular o PIN incorrectos.");
    }
  };

  const torneosEnVivo = torneos.filter((t) => t.transmisionEnVivo?.activa && t.suscripcion?.estado === "activo");
  const torneosFiltrados = torneos.filter((t) => {
    if (t.suscripcion?.estado === "pendiente_autorizacion") return false;
    const texto = `${t.identidad?.nombreTorneo || ""} ${t.ciudad || ""} ${t.organizador || ""}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.toLowerCase());
    const coincideMod =
      filtroModalidad === "todas" || t.configuracionDeportiva?.modalidadFutbol === filtroModalidad;
    return coincideTexto && coincideMod;
  });

  const handleCrearPoc = async (e) => {
    e.preventDefault();
    if (!formPoc.nombreTorneo.trim() || !formPoc.organizador.trim() || !formPoc.celular.trim()) return;

    const celLimpio = formPoc.celular.replace(/\D/g, "");
    const yaTienePoc = torneos.some(
      (t) =>
        (t.identidad?.celularContacto || "").replace(/\D/g, "") === celLimpio &&
        t.suscripcion?.modo === "prueba_concepto"
    );

    if (yaTienePoc) {
      alert(
        "Este número de celular ya registró una Prueba de Concepto (PoC). Solo se permite 1 PoC por organizador. Comunícate con nuestro equipo para activar un plan."
      );
      return;
    }

    setCreando(true);

    const letras3 = formPoc.nombreTorneo
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 3)
      .padEnd(3, "x");

    const existeSlug = torneos.some((t) => t.slug === letras3);
    const slug = existeSlug ? `${letras3}-${Math.floor(10 + Math.random() * 89)}` : letras3;

    const ahora = new Date();
    const vence = new Date(ahora.getTime() + 30 * 24 * 60 * 60 * 1000);

    const nuevoTorneo = {
      identidad: {
        nombreTorneo: formPoc.nombreTorneo.trim(),
        nombreBloqueado: true,
        organizador: formPoc.organizador.trim(),
        frase: "Torneo oficial gestionado en tiempo real",
        celularContacto: formPoc.celular.trim(),
        colorPrimario: "#10b981",
        logoUrl: "",
        redesSociales: {
          instagram: { activa: false, url: "" },
          facebook: { activa: false, url: "" },
          tiktok: { activa: false, url: "" },
          youtube: { activa: false, url: "" },
          x_twitter: { activa: false, url: "" },
          kick_twitch: { activa: false, url: "" }
        },
        patrocinadores: []
      },
      ciudad: formPoc.ciudad.trim(),
      sedes: formPoc.cancha.trim()
        ? [{ id: "sede_1", nombre: formPoc.cancha.trim(), direccion: formPoc.ciudad.trim(), mapsUrl: "", wazeUrl: "" }]
        : [],
      inscripcionesAbiertas: true,
      valorInscripcion: "",
      pinAdmin: formPoc.pin || "2026",
      configuracionDeportiva: {
        modalidadFutbol: formPoc.modalidadFutbol,
        categoria: formPoc.categoria,
        rama: formPoc.rama,
        numeroEquiposObjetivo: 16,
        numeroGrupos: 2,
        fasesTorneo: "grupos_y_eliminacion_directa",
        maxJugadoresPorEquipo: 12,
        permitirExcepcionesEdad: false,
        cantidadExcepcionesEdad: 2,
        edadMinimaExcepcion: null
      },
      reglasJuego: {
        puntosVictoria: 3,
        puntosEmpate: 1,
        penaltisEnEmpate: false,
        puntosExtraPenaltis: 1,
        cobroTarjetasHabilitado: true,
        tarifasTesoreria: {
          valorInscripcion: 350000,
          valorArbitraje: 70000,
          multaAmarilla: 5000,
          multaAzul: 10000,
          multaRoja: 15000
        },
        modulosActivos: {
          tesoreria: true,
          estadisticasPro: true,
          planillasBlindadas: true,
          carneDigitalQR: true
        }
      },
      suscripcion: {
        modo: "prueba_concepto",
        estado: "pendiente_autorizacion",
        fechaInicio: ahora.toISOString(),
        fechaVencimiento: vence.toISOString(),
        diasPruebaTotal: 30,
        maxEquiposPorTorneo: 16
      },
      transmisionEnVivo: {
        activa: false,
        plataforma: "youtube",
        urlTransmision: "",
        tituloTransmision: ""
      },
      comunicados: [],
      movimientosTesoreria: [],
      equipos: [],
      partidos: []
    };

    try {
      await setDoc(doc(db, "tournaments", slug), nuevoTorneo);
      sessionStorage.setItem(`torneosts_auth_${slug}`, "true");
      setShowPocModal(false);
      alert(
        `¡Solicitud de PoC creada!\n\nTu enlace asignado es: torneo.live/?torneo=${slug}\nEstado: Pendiente de autorización por el Master Admin. Apenas sea aprobado podrás operar durante 30 días.`
      );
      onOpenTournament(slug);
    } catch (err) {
      alert("Error al crear el torneo: " + err.message);
    } finally {
      setCreando(false);
    }
  };

  const redesMasterActivas = [
    { nombre: "Instagram", url: contactoMaster.instagram },
    { nombre: "Facebook", url: contactoMaster.facebook },
    { nombre: "TikTok", url: contactoMaster.tiktok },
    { nombre: "YouTube", url: contactoMaster.youtube },
    { nombre: "LinkedIn / X", url: contactoMaster.linkedin }
  ].filter((r) => r.url && r.url.trim() !== "");

  return (
    <div className="min-h-screen flex flex-col">
      {torneosEnVivo.length > 0 && (
        <div className="bg-red-600/95 text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-3">
          <span className="inline-flex items-center gap-1.5 animate-pulse">
            <Radio className="w-4 h-4" /> EN VIVO AHORA:
          </span>
          <button type="button" onClick={toggleModoCancha} title="Modo Cancha (Sol / Noche)" className="px-2.5 py-2 rounded-xl text-xs font-bold bg-slate-900 border border-slate-700 text-amber-400">{modoCancha ? "🌙" : "☀️"}</button>
            <button type="button" onClick={handleInstalarApp} title="Instalar App PWA" className="px-2.5 py-2 rounded-xl text-xs font-bold bg-slate-900 border border-cyan-500/40 text-cyan-300">📲 <span className="hidden md:inline">App</span></button>
            <button
            onClick={() => onOpenTournament(torneosEnVivo[0].slug)}
            className="underline hover:text-slate-100 truncate"
          >
            {torneosEnVivo[0].identidad?.nombreTorneo}
          </button>
        </div>
      )}

      {/* Cabecera Global con Navegación a Inicio, Planes Exclusivos y Contáctenos */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <button
            onClick={() => onChangeVista("inicio")}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-slate-950 font-black">
              TS
            </div>
            <div>
              <span className="font-black text-lg tracking-tight text-white">
                Torneos<span className="text-emerald-400">TS</span>
              </span>
              <span className="block text-[10px] text-slate-400 -mt-1">torneo.live</span>
            </div>
          </button>

          <nav className="flex items-center gap-2 sm:gap-5 text-xs sm:text-sm font-bold">
            <button
              onClick={() => onChangeVista("inicio")}
              className={`px-2.5 py-1.5 rounded-lg transition ${
                vistaActual === "inicio" ? "text-emerald-400 bg-emerald-500/10" : "text-slate-300 hover:text-white"
              }`}
            >
              Torneos
            </button>
            <button
              onClick={() => onChangeVista("planes")}
              className={`px-2.5 py-1.5 rounded-lg transition ${
                vistaActual === "planes" ? "text-emerald-400 bg-emerald-500/10" : "text-slate-300 hover:text-white"
              }`}
            >
              Planes
            </button>
            <button
              onClick={() => onChangeVista("contacto")}
              className={`px-2.5 py-1.5 rounded-lg transition ${
                vistaActual === "contacto" ? "text-emerald-400 bg-emerald-500/10" : "text-slate-300 hover:text-white"
              }`}
            >
              Contáctenos
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setMisTorneosLogin(null);
                setShowLoginOrgModal(true);
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 inline-flex items-center gap-1.5 transition"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Soy Organizador</span>
            </button>
            <button
              onClick={() => setShowPocModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition shadow-lg shadow-emerald-500/20"
            >
              <span className="hidden sm:inline">Probar Gratis 30 Días</span>
              <span className="sm:hidden">Prueba 30d</span>
            </button>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* VISTA EXCLUSIVA 1: PÁGINA DE PLANES DISPONIBLES (?vista=planes)       */}
      {/* ===================================================================== */}
      {vistaActual === "planes" && (
        <section className="max-w-7xl mx-auto w-full px-4 py-12 space-y-12 flex-1">
          <div className="text-center max-w-3xl mx-auto">
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-black uppercase">
              Licenciamiento Flexible SaaS · torneo.live
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-white mt-4">
              Planes Diseñados para Cada Cancha, Liga o Federación
            </h1>
            <p className="text-sm sm:text-base text-slate-400 mt-3">
              Comienza con nuestra Prueba de Concepto gratuita de 30 días y escala en cualquier momento sin migrar datos ni cambiar tus enlaces.
            </p>
          </div>

          {/* Tarjetas Principales de Planes */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Plan 0: Prueba de Concepto */}
            <div className="rounded-3xl bg-slate-900 border-2 border-emerald-500 p-6 flex flex-col justify-between">
              <div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-black">
                  PRUEBA DE CONCEPTO
                </span>
                <h3 className="text-xl font-black text-white mt-3">Plan PoC 30 Días</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-black text-white">$0</span>
                  <span className="text-xs text-slate-400">/ 30 días calendario</span>
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  Ideal para validar la plataforma en un torneo real antes de comprar.
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> 1 torneo activo (1 por organizador)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Hasta 16 equipos (ampliable a 64 por Master)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Acceso total a todos los módulos Pro
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Activación autorizada sin migrar datos
                  </li>
                </ul>
              </div>
              <button
                onClick={() => setShowPocModal(true)}
                className="mt-6 w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition"
              >
                Solicitar Prueba Gratis
              </button>
            </div>

            {/* Plan 1: Emprendedor / Cancha (1 a 3 Torneos) */}
            <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-400 text-[11px] font-black">
                  NIVEL 1 · CANCHA / BARRIO
                </span>
                <h3 className="text-xl font-black text-white mt-3">Plan 1 a 3 Torneos</h3>
                <p className="text-xs text-slate-400 mt-2">
                  Para organizadores independientes o canchas sintéticas con hasta 3 categorías simultáneas.
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" /> Hasta 3 torneos simultáneos
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" /> Capacidad: Hasta 32 o 64 equipos/torneo
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" /> Elección de módulos (Base, Pro o Full Tesorería)
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" /> Enlace propio en torneo.live + WhatsApp
                  </li>
                </ul>
              </div>
              <a
                href={waMasterLink("Hola TEKCELLCOM Solutions, me interesa cotizar el Plan 1 a 3 Torneos en torneo.live")}
                target="_blank"
                rel="noreferrer"
                className="mt-6 w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-black text-xs text-center block transition"
              >
                Cotizar Plan 1-3 Torneos
              </a>
            </div>

            {/* Plan 2: Liga / Complejo (3 a 6 Torneos) */}
            <div className="rounded-3xl bg-slate-900/90 border border-amber-500/40 p-6 flex flex-col justify-between">
              <div>
                <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 text-[11px] font-black">
                  NIVEL 2 · COMPLEJO DEPORTIVO
                </span>
                <h3 className="text-xl font-black text-white mt-3">Plan 3 a 6 Torneos</h3>
                <p className="text-xs text-slate-400 mt-2">
                  Diseñado para complejos multicancha o ligas locales con múltiples divisiones y ramas.
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" /> De 3 hasta 6 torneos simultáneos
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" /> Capacidad: 32, 64 o +64 equipos por torneo
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" /> Tesorería Pro + Arbitrajes + Multas tarjetas
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" /> Planillas blindadas con EPS y Carné QR
                  </li>
                </ul>
              </div>
              <a
                href={waMasterLink("Hola TEKCELLCOM Solutions, me interesa cotizar el Plan 3 a 6 Torneos en torneo.live")}
                target="_blank"
                rel="noreferrer"
                className="mt-6 w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs text-center block transition"
              >
                Cotizar Plan 3-6 Torneos
              </a>
            </div>

            {/* Plan 3: Corporativo / Federación (+6 Torneos) */}
            <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <span className="px-2.5 py-1 rounded-full bg-purple-500/15 text-purple-400 text-[11px] font-black">
                  NIVEL 3 · FEDERACIÓN / EMPRESA
                </span>
                <h3 className="text-xl font-black text-white mt-3">Plan +6 Torneos (Ilimitado)</h3>
                <p className="text-xs text-slate-400 mt-2">
                  Para grandes organizadores, cajas de compensación, empresas y torneos intermunicipales.
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0" /> Más de 6 torneos activos sin límite
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0" /> Mega-torneos de +64 equipos (Modalidad Liga)
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0" /> Todos los módulos y soporte prioritario
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0" /> Espacios para patrocinadores y marca blanca
                  </li>
                </ul>
              </div>
              <a
                href={waMasterLink("Hola TEKCELLCOM Solutions, me interesa cotizar el Plan Corporativo (+6 Torneos) en torneo.live")}
                target="_blank"
                rel="noreferrer"
                className="mt-6 w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-black text-xs text-center block transition"
              >
                Cotizar Plan +6 Torneos
              </a>
            </div>
          </div>

          {/* Tabla Comparativa de Módulos Contratables */}
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 overflow-x-auto">
            <h2 className="text-lg font-black text-white mb-4">
              Módulos Funcionales Disponibles (Configurables según tu Plan)
            </h2>
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3">Módulo / Funcionalidad</th>
                  <th className="py-3 text-center">Plan Esencial</th>
                  <th className="py-3 text-center">Plan Competencia</th>
                  <th className="py-3 text-center text-emerald-400">Plan Full / Pro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-200">
                <tr>
                  <td className="py-3 font-semibold">Tablas de Posiciones en Tiempo Real y Resumen WhatsApp</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold">Programación Inteligente (Rotación cada 50 min) y Llaves</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold">Cartelera de Flyers, Divulgación y Ubicación GPS Canchas</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold">Planillas Blindadas (EPS/Documento) y Link Privado Delegados</td>
                  <td className="py-3 text-center text-slate-600">—</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold">Carné Digital QR y Control de Excepciones de Edad</td>
                  <td className="py-3 text-center text-slate-600">—</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold">Tesorería Pro (Anticipos, Arbitrajes Auto, Multas Tarjetas y Estado Cuenta WA)</td>
                  <td className="py-3 text-center text-slate-600">—</td>
                  <td className="py-3 text-center text-slate-600">—</td>
                  <td className="py-3 text-center text-emerald-400 font-bold">✓</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* VISTA EXCLUSIVA 2: PÁGINA DE CONTÁCTENOS (?vista=contacto)            */}
      {/* ===================================================================== */}
      {vistaActual === "contacto" && (
        <section className="max-w-6xl mx-auto w-full px-4 py-12 space-y-10 flex-1">
          <div className="text-center max-w-2xl mx-auto">
            <span className="px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-400 text-xs font-black uppercase">
              Atención Comercial y Soporte · {contactoMaster.empresa}
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-white mt-4">Contáctenos</h1>
            <p className="text-sm text-slate-400 mt-3">
              ¿Quieres activar tu plan, ampliar el cupo de equipos de tu torneo o solicitar una demostración personalizada? Escríbenos por cualquiera de nuestros canales oficiales.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Tarjeta de Canales Directos y Redes Sociales */}
            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-xl font-black text-white">{contactoMaster.empresa}</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Desarrolladores oficiales de la plataforma deportiva TorneosTS (torneo.live).
                </p>
              </div>

              <div className="space-y-4 text-sm">
                <a
                  href={waMasterLink("Hola TEKCELLCOM Solutions, quiero información sobre TorneosTS (torneo.live)")}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 transition"
                >
                  <MessageCircle className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div>
                    <span className="block text-xs font-bold text-emerald-400 uppercase">WhatsApp Directo</span>
                    <span className="font-black text-white">{contactoMaster.celularWhatsapp}</span>
                  </div>
                </a>

                {contactoMaster.telefonoAlterno && (
                  <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                    <Phone className="w-5 h-5 text-cyan-400 shrink-0" />
                    <div>
                      <span className="block text-xs text-slate-400">Teléfono Adicional</span>
                      <span className="font-bold text-white">{contactoMaster.telefonoAlterno}</span>
                    </div>
                  </div>
                )}

                <a
                  href={`mailto:${contactoMaster.correo}`}
                  className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition"
                >
                  <Mail className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <span className="block text-xs text-slate-400">Correo Electrónico Oficial</span>
                    <span className="font-bold text-white">{contactoMaster.correo}</span>
                  </div>
                </a>

                <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                  <MapPin className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <span className="block text-xs text-slate-400">Ubicación</span>
                    <span className="font-bold text-white">{contactoMaster.ciudad}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                  <Clock className="w-5 h-5 text-cyan-400 shrink-0" />
                  <div>
                    <span className="block text-xs text-slate-400">Horario de Atención</span>
                    <span className="font-bold text-white">{contactoMaster.horario}</span>
                  </div>
                </div>
              </div>

              {redesMasterActivas.length > 0 && (
                <div className="pt-2 border-t border-slate-800">
                  <p className="text-xs font-bold text-slate-400 mb-3 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-emerald-400" /> Síguenos en Nuestras Redes Sociales:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {redesMasterActivas.map((r) => (
                      <a
                        key={r.nombre}
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white transition"
                      >
                        {r.nombre}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Formulario de Mensaje Rápido */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const textoWa = `Hola *${contactoMaster.empresa}*, soy *${contactForm.nombre}* (${contactForm.celular}).\nAsunto: *${contactForm.asunto}*\nMensaje: ${contactForm.mensaje}`;
                window.open(waMasterLink(textoWa), "_blank");
              }}
              className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-4 text-sm"
            >
              <h2 className="text-xl font-black text-white">Envíanos un Mensaje Directo</h2>
              <p className="text-xs text-slate-400">
                Completa tus datos y te conectaremos de inmediato con un asesor de {contactoMaster.empresa}.
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Nombre Completo *</label>
                <input
                  required
                  type="text"
                  placeholder="Tu nombre o nombre de la cancha"
                  value={contactForm.nombre}
                  onChange={(e) => setContactForm({ ...contactForm, nombre: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Celular WhatsApp *</label>
                  <input
                    required
                    type="tel"
                    placeholder="3001234567"
                    value={contactForm.celular}
                    onChange={(e) => setContactForm({ ...contactForm, celular: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Asunto</label>
                  <select
                    value={contactForm.asunto}
                    onChange={(e) => setContactForm({ ...contactForm, asunto: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="Información de Planes">Información de Planes</option>
                    <option value="Autorizar Prueba de Concepto">Autorizar Prueba de Concepto</option>
                    <option value="Ampliar Cupo de Equipos">Ampliar Cupo de Equipos</option>
                    <option value="Pauta Publicitaria en torneo.live">Pauta Publicitaria</option>
                    <option value="Soporte Técnico">Soporte Técnico</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Mensaje *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Cuéntanos sobre tu torneo, cantidad de equipos o consulta..."
                  value={contactForm.mensaje}
                  onChange={(e) => setContactForm({ ...contactForm, mensaje: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 transition"
              >
                <Send className="w-4 h-4" /> Enviar Consulta por WhatsApp
              </button>
            </form>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* VISTA PRINCIPAL (INICIO): HERO + VITRINA DE TORNEOS ACTIVOS           */}
      {/* ===================================================================== */}
      {vistaActual === "inicio" && (
        <>
          <section className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950">
            <div className="max-w-7xl mx-auto px-4 py-14 md:py-20 text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold mb-6">
                <Sparkles className="w-3.5 h-3.5" /> Plataforma SaaS para Banquitas, Futsal y Fútbol 5 a 11
              </div>
              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight max-w-4xl mx-auto leading-tight">
                Gestiona tu campeonato en tiempo real,{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
                  sin cuadernos ni hojas de Excel.
                </span>
              </h1>
              <p className="mt-4 text-slate-400 text-base sm:text-lg max-w-2xl mx-auto">
                Tablas automáticas, programación inteligente, planillas blindadas con EPS, carné digital QR,
                tesorería y enlaces listos para WhatsApp bajo tu propia marca.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={() => setShowPocModal(true)}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition shadow-xl shadow-emerald-500/20"
                >
                  Activar Prueba Gratis (30 Días) <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onChangeVista("planes")}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold text-sm transition"
                >
                  Ver Planes Disponibles
                </button>
              </div>
            </div>
          </section>

          <section id="torneos" className="max-w-7xl mx-auto w-full px-4 py-12 flex-1">
            <AdAndPopupEngine mode="banner_horizontal" currentPage="portada" />

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mt-6 mb-8">
              <div>
                <h2 className="text-2xl font-black text-white flex items-center gap-2">
                  <Trophy className="w-6 h-6 text-emerald-400" /> Torneos Activos e Inscripciones Abiertas
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  Consulta resultados en tiempo real, tablas de posiciones o inscribe tu equipo directamente.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar torneo o ciudad..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <select
                  value={filtroModalidad}
                  onChange={(e) => setFiltroModalidad(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="todas">Todas las modalidades</option>
                  <option value="banquitas">Banquitas</option>
                  <option value="microfutbol">Microfútbol / Futsal</option>
                  <option value="futbol_5">Fútbol 5</option>
                  <option value="futbol_6">Fútbol 6</option>
                  <option value="futbol_7">Fútbol 7</option>
                  <option value="futbol_8">Fútbol 8</option>
                  <option value="futbol_11">Fútbol 11</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <div className="rounded-2xl bg-slate-900/90 border border-emerald-500/30 p-5 flex flex-col justify-between hover:border-emerald-400 transition">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400">
                      Demo Oficial · Usuario: demo / PIN: 1234
                    </span>
                    <span className="text-xs text-slate-400 uppercase font-semibold">Banquitas</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white">Copa Demo</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    16 equipos base (Equipo 1 al Equipo 16) · Listo para probar desde cero · Acceso demo con usuario <strong>demo</strong> y PIN <strong>1234</strong>.
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-xs text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" /> Bogotá · Cancha Principal Demo
                  </div>
                </div>
                <button
                  onClick={() => onOpenTournament("cop")}
                  className="mt-5 w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition"
                >
                  Entrar al Torneo Demo →
                </button>
              </div>

              {torneosFiltrados
                .filter((t) => t.slug !== "cop")
                .map((t) => (
                  <div
                    key={t.slug}
                    className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 flex flex-col justify-between hover:border-slate-700 transition"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            t.inscripcionesAbiertas
                              ? "bg-cyan-500/15 text-cyan-400"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          {t.inscripcionesAbiertas ? "Inscripciones Abiertas" : "En Competencia"}
                        </span>
                        <span className="text-xs text-slate-400 uppercase font-semibold">
                          {t.configuracionDeportiva?.modalidadFutbol?.replace("_", " ") || "Fútbol"}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        {t.identidad?.logoUrl && (
                          <img
                            src={t.identidad.logoUrl}
                            alt={t.identidad.nombreTorneo}
                            className="w-11 h-11 rounded-xl object-cover border border-slate-700"
                          />
                        )}
                        <div>
                          <h3 className="text-base font-extrabold text-white">{t.identidad?.nombreTorneo}</h3>
                          <p className="text-xs text-slate-400">Org: {t.identidad?.organizador}</p>
                        </div>
                      </div>
                      <div className="mt-4 space-y-1 text-xs text-slate-300">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                          <span>
                            {t.ciudad || "Colombia"} {t.sedes?.[0]?.nombre ? `· ${t.sedes[0].nombre}` : ""}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                          <span>
                            Categoría {CATEGORIAS_LABELS[t.configuracionDeportiva?.categoria] || t.configuracionDeportiva?.categoria || "Única"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center gap-2">
                      <button
                        onClick={() => onOpenTournament(t.slug)}
                        className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition"
                      >
                        Ver Torneo
                      </button>
                      {t.inscripcionesAbiertas && t.identidad?.celularContacto && (
                        <a
                          href={`https://wa.me/57${t.identidad.celularContacto.replace(/\D/g, "")}?text=${encodeURIComponent(
                            `Hola, quiero inscribir un equipo en ${t.identidad?.nombreTorneo}`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 font-bold text-xs inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Inscribir
                        </a>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </section>
        </>
      )}

      {/* PIE DE PÁGINA GLOBAL: TEKCELLCOM SOLUTIONS + COPYRIGHT 2026 */}
      <footer className="mt-auto border-t border-slate-800/80 bg-slate-950 py-8 px-4 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <p className="text-slate-300 font-bold">
              TorneosTS (<span className="text-emerald-400">torneo.live</span>) · Plataforma diseñada y desarrollada por{" "}
              <span className="text-white font-black">TEKCELLCOM Solutions</span>.
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              © 2026 TEKCELLCOM Solutions. Todos los derechos reservados. Prohibida su reproducción total o parcial sin autorización.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold">
            <button onClick={() => onChangeVista("inicio")} className="hover:text-emerald-400 transition">
              Inicio
            </button>
            <button onClick={() => onChangeVista("planes")} className="hover:text-emerald-400 transition">
              Planes Disponibles
            </button>
            <button onClick={() => onChangeVista("contacto")} className="hover:text-emerald-400 transition">
              Contáctenos
            </button>
          </div>
        </div>
      </footer>

      {/* Modal Portal de Autenticación de Organizador */}
      {showLoginOrgModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-white">Portal de Organizadores</h3>
                <p className="text-xs text-slate-400">Ingresa con tu celular registrado (o usuario demo) y tu PIN.</p>
              </div>
              <button onClick={() => setShowLoginOrgModal(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {!misTorneosLogin ? (
              <form onSubmit={handleAutenticarOrganizador} className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Número de Celular o Usuario</label>
                  <input
                    required
                    type="text"
                    placeholder="Ej. 3001234567 o demo"
                    value={loginOrgForm.celular}
                    onChange={(e) => setLoginOrgForm({ ...loginOrgForm, celular: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">PIN de Acceso (Clave)</label>
                  <input
                    required
                    type="password"
                    placeholder="••••"
                    value={loginOrgForm.pin}
                    onChange={(e) => setLoginOrgForm({ ...loginOrgForm, pin: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-center text-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm transition"
                >
                  Ingresar a Mi Panel
                </button>
              </form>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-bold text-emerald-400">Selecciona el campeonato que deseas administrar:</p>
                {misTorneosLogin.map((t) => (
                  <button
                    key={t.slug}
                    onClick={() => {
                      setShowLoginOrgModal(false);
                      onOpenTournament(t.slug);
                    }}
                    className="w-full text-left p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-white"
                  >
                    {t.identidad?.nombreTorneo}
                    <span className="block text-[11px] text-slate-400 font-normal">?torneo={t.slug}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal de Solicitud Prueba de Concepto (30 Días · Máx 1 por organizador) */}
      {showPocModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-black text-white">Solicitar Prueba Gratis (30 Días)</h3>
                <p className="text-xs text-slate-400">
                  Límite de 1 PoC por organizador. El nombre del torneo no podrá modificarse luego de creado.
                </p>
              </div>
              <button onClick={() => setShowPocModal(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCrearPoc} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Nombre del Torneo * (No modificable después de guardar)
                </label>
                <input
                  required
                  type="text"
                  placeholder="Ej. Copa Relámpago Barrio Modelo"
                  value={formPoc.nombreTorneo}
                  onChange={(e) => setFormPoc({ ...formPoc, nombreTorneo: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Nombre del Organizador *</label>
                  <input
                    required
                    type="text"
                    placeholder="Tu nombre o club"
                    value={formPoc.organizador}
                    onChange={(e) => setFormPoc({ ...formPoc, organizador: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Celular WhatsApp (Usuario) *</label>
                  <input
                    required
                    type="tel"
                    placeholder="3001234567"
                    value={formPoc.celular}
                    onChange={(e) => setFormPoc({ ...formPoc, celular: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Modalidad</label>
                  <select
                    value={formPoc.modalidadFutbol}
                    onChange={(e) => setFormPoc({ ...formPoc, modalidadFutbol: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                  >
                    <option value="banquitas">Banquitas</option>
                    <option value="microfutbol">Microfútbol / Futsal</option>
                    <option value="futbol_5">Fútbol 5</option>
                    <option value="futbol_6">Fútbol 6</option>
                    <option value="futbol_7">Fútbol 7</option>
                    <option value="futbol_8">Fútbol 8</option>
                    <option value="futbol_11">Fútbol 11</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Categoría</label>
                  <select
                    value={formPoc.categoria}
                    onChange={(e) => setFormPoc({ ...formPoc, categoria: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                  >
                    <option value="infantil">Infantil</option>
                    <option value="juvenil">Juvenil</option>
                    <option value="unica">Única</option>
                    <option value="femenino">Femenino</option>
                    <option value="mixto">Mixto</option>
                    <option value="veteranos_35">Veteranos +35</option>
                    <option value="veteranos_40">Veteranos +40</option>
                    <option value="master_45">Máster +45</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">PIN Secreto (Clave) *</label>
                  <input
                    required
                    maxLength={6}
                    type="text"
                    value={formPoc.pin}
                    onChange={(e) => setFormPoc({ ...formPoc, pin: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Ciudad</label>
                  <input
                    type="text"
                    value={formPoc.ciudad}
                    onChange={(e) => setFormPoc({ ...formPoc, ciudad: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Cancha Principal</label>
                  <input
                    type="text"
                    placeholder="Ej. Sintética El Campín"
                    value={formPoc.cancha}
                    onChange={(e) => setFormPoc({ ...formPoc, cancha: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
              </div>

              <button
                disabled={creando}
                type="submit"
                className="mt-4 w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm transition disabled:opacity-50"
              >
                {creando ? "Enviando solicitud..." : "Registrar PoC para Autorización →"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
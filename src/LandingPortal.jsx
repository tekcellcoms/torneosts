import { generarSlug9Letras } from "./utils/slugGenerator";
import React, { useEffect, useState } from "react";
import { collection, doc, onSnapshot, setDoc, addDoc, serverTimestamp } from "firebase/firestore";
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
import { SPORTS_CATALOG, getSportMeta, getModalityLabel } from "./modules/shared/sportsCatalog";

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
  empresa: "Tekcellcom Solutions",
  correo: "tekcellcoms@gmail.com",
  celularWhatsapp: "3157078700",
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
  const [aliadosActivos, setAliadosActivos] = useState([]);
  const [contactoMaster, setContactoMaster] = useState(DEFAULT_MASTER_CONTACTO);
  const [busqueda, setBusqueda] = useState("");
  const [filtroDeporte, setFiltroDeporte] = useState("todos");
  const [filtroModalidad, setFiltroModalidad] = useState("todas");
  const [showPocModal, setShowPocModal] = useState(false);
  const [showLoginOrgModal, setShowLoginOrgModal] = useState(false);
  const [loginOrgForm, setLoginOrgForm] = useState({ celular: "", pin: "" });
  const [misTorneosLogin, setMisTorneosLogin] = useState(null);
  const [creando, setCreando] = useState(false);
  const [sesionOrganizador, setSesionOrganizador] = useState(() => {
    try {
      const saved = sessionStorage.getItem("torneosts_org_session");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [planDestinoSel, setPlanDestinoSel] = useState("cancha");
  const [addonsSolicitados, setAddonsSolicitados] = useState({
    tesoreria: false,
    juegoLimpio: true,
    carneQR: false,
    estadisticasPro: true,
    publicidadPropia: false
  });
  const [confirmarDowngradeOrg, setConfirmarDowngradeOrg] = useState(false);
  const [enviandoSolicitudPlan, setEnviandoSolicitudPlan] = useState(false);
  const [solicitudesEnviadasOrg, setSolicitudesEnviadasOrg] = useState([]);

  const [catalogoDinamico, setCatalogoDinamico] = useState(null);

  const DEFAULT_PLANES_ORG_BASE = {
    esencial: { id: "esencial", nombre: "Plan Esencial", nivel: 1, maxTorneos: 1, cupoEquipos: 32, mensual: 39900, visible: true, incluidos: [] },
    cancha: { id: "cancha", nombre: "Plan Cancha", nivel: 2, maxTorneos: 3, cupoEquipos: 32, mensual: 69900, visible: true, incluidos: ["juegoLimpio", "estadisticasPro", "planilleroCancha"] },
    liga: { id: "liga", nombre: "Plan Liga", nivel: 3, maxTorneos: 6, cupoEquipos: 64, mensual: 119900, visible: true, incluidos: ["tesoreria", "juegoLimpio", "carneQR", "estadisticasPro", "publicidadPropia", "planilleroCancha", "placasGraficasPro"] },
    corporativo: { id: "corporativo", nombre: "Plan Corporativo", nivel: 4, maxTorneos: 99, cupoEquipos: 128, mensual: 199900, visible: true, incluidos: ["tesoreria", "juegoLimpio", "carneQR", "estadisticasPro", "publicidadPropia", "planilleroCancha", "placasGraficasPro"] }
  };

  const CATALOGO_PLANES_ORG = (() => {
    const merged = { ...DEFAULT_PLANES_ORG_BASE };
    if (catalogoDinamico?.planes) {
      Object.entries(catalogoDinamico.planes).forEach(([k, v]) => {
        if (k === "poc") return;
        merged[k] = { ...(merged[k] || { id: k, nivel: 5, maxTorneos: 1, cupoEquipos: 32, mensual: 0, incluidos: [] }), ...v };
      });
    }
    return Object.fromEntries(Object.entries(merged).filter(([, v]) => v.visible !== false));
  })();

  const CATALOGO_ADDONS_ORG = (
    Array.isArray(catalogoDinamico?.addons) && catalogoDinamico.addons.length > 0
      ? catalogoDinamico.addons
          .filter((a) => a.id !== "ampliacion64" && a.visible !== false)
          .map((a) => ({ id: a.id, label: a.nombre.split(" (")[0], precio: a.mensual }))
      : [
          { id: "tesoreria", label: "Tesorería Pro", precio: 19900 },
          { id: "juegoLimpio", label: "Juego Limpio y Disciplina", precio: 12900 },
          { id: "carneQR", label: "Carné Digital QR", precio: 9900 },
          { id: "estadisticasPro", label: "Estadísticas Pro", precio: 9900 },
          { id: "planilleroCancha", label: "Modo Planillero en Cancha", precio: 14900 },
          { id: "placasGraficasPro", label: "Placas Gráficas Pro", precio: 12900 },
          { id: "publicidadPropia", label: "Publicidad Propia", precio: 14900 }
        ]
  );
  const [contactForm, setContactForm] = useState({
    nombre: "",
    celular: "",
    correo: "",
    asunto: "Información de Planes",
    mensaje: ""
  });
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [modoCancha, setModoCancha] = useState(() => document.documentElement.classList.contains("modo-cancha"));
  const [calcPlanBase, setCalcPlanBase] = useState("esencial");
  const [calcPeriodo, setCalcPeriodo] = useState("mensual");
  const [calcAddons, setCalcAddons] = useState({
    tesoreria: false,
    juegoLimpio: false,
    carneQR: false,
    estadisticasPro: false,
    ampliacion64: false,
    publicidadPropia: false,
    setupLlaveEnMano: false
  });

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const toggleModoCancha = () => {
    const next = !modoCancha;
    setModoCancha(next);
    document.documentElement.classList.toggle("modo-cancha", next);
  };

  const handleInstalarApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } else {
      alert("📲 Para instalar TorneosTS como App:\n\n• Android (Chrome): Menú (⋮) → 'Instalar aplicación'.\n• iPhone (Safari): Compartir (□↑) → 'Agregar a pantalla de inicio'.");
    }
  };

  const [formPoc, setFormPoc] = useState({
    nombreTorneo: "",
    organizador: "",
    celular: "",
    ciudad: "Bogotá",
    cancha: "",
    deporte: "futbol",
    modalidadFutbol: "banquitas",
    categoria: "unica",
    rama: "Masculino",
    pin: "2026",
    codigoReferido: ""
  });

  useEffect(() => {
    const unsubAliadosRef = onSnapshot(collection(db, "aliados_referidos"), (snap) => {
      const lista = [];
      snap.forEach((d) => {
        const data = d.data();
        if (data.activo !== false && data.codigo) {
          lista.push({ id: d.id, ...data, codigo: String(data.codigo).trim().toUpperCase() });
        }
      });
      setAliadosActivos(lista);
    });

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
    const unsubCatalogo = onSnapshot(
      doc(db, "configuracion_web", "planes_catalogo"),
      (snap) => {
        if (snap.exists()) setCatalogoDinamico(snap.data());
      }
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

  const waMasterClean = (contactoMaster.celularWhatsapp || "3157078700").replace(/\D/g, "");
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
      const celT = (t.identidad?.celularContacto || "").replace(/\D/g, "");
      if (orgMatch) return celT === celLimpio || t.organizadorId === orgMatch.id;
      return celLimpio && celT === celLimpio && (t.pinAdmin || "2026") === pinIngresado;
    });

    if (torneosCoincidentes.length > 0 || orgMatch) {
      torneosCoincidentes.forEach((t) => sessionStorage.setItem(`torneosts_auth_${t.slug}`, "true"));
      const torneoRef = torneosCoincidentes[0] || null;
      const planBaseActual = torneoRef?.suscripcion?.plan || "esencial";
      const planNormalizado = CATALOGO_PLANES_ORG[planBaseActual] ? planBaseActual : "esencial";
      const modActivos = torneoRef?.reglasJuego?.modulosActivos || {};

      const datosSesion = {
        nombre: orgMatch?.nombre || torneoRef?.identidad?.organizador || "Organizador",
        celular: celLimpio || (torneoRef?.identidad?.celularContacto || "").replace(/\D/g, ""),
        torneos: torneosCoincidentes.map((x) => ({ slug: x.slug, nombre: x.identidad?.nombreTorneo || x.slug })),
        planActualId: planNormalizado
      };
      try { sessionStorage.setItem("torneosts_org_session", JSON.stringify(datosSesion)); } catch {}
      setSesionOrganizador(datosSesion);
      setPlanDestinoSel(planNormalizado);
      setAddonsSolicitados({
        tesoreria: !!modActivos.tesoreria,
        juegoLimpio: !!modActivos.juegoLimpio,
        carneQR: !!(modActivos.carneDigitalQR || modActivos.carneQR),
        estadisticasPro: !!modActivos.estadisticasPro,
        publicidadPropia: !!modActivos.publicidadPropia
      });
      setConfirmarDowngradeOrg(false);
      setShowLoginOrgModal(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      alert("Usuario/Celular o PIN incorrectos.");
    }
  };
  const torneosEnVivo = torneos.filter((t) => t.transmisionEnVivo?.activa && t.suscripcion?.estado === "activo");
  const torneosFiltrados = torneos.filter((t) => {
    if (t.suscripcion?.estado === "pendiente_autorizacion") return false;
    const texto = `${t.identidad?.nombreTorneo || ""} ${t.ciudad || ""} ${t.organizador || ""}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.toLowerCase());
    const depTorneo = t.deporte || t.configuracionDeportiva?.deporte || "futbol";
    const modTorneo = t.configuracionDeportiva?.modalidad || t.configuracionDeportiva?.modalidadFutbol || "";
    const coincideDeporte = filtroDeporte === "todos" || depTorneo === filtroDeporte;
    const coincideMod = filtroModalidad === "todas" || modTorneo === filtroModalidad;
    return coincideTexto && coincideDeporte && coincideMod;
  });

  const codRefIngresado = formPoc.codigoReferido.trim().toUpperCase();
  const aliadoVerificado = codRefIngresado
    ? aliadosActivos.find((a) => a.codigo === codRefIngresado) || null
    : null;

  const handleCrearPoc = async (e) => {
    e.preventDefault();
    if (!formPoc.nombreTorneo.trim() || !formPoc.organizador.trim() || !formPoc.celular.trim()) return;

    if (codRefIngresado && !aliadoVerificado) {
      alert(
        `El código de referido "${codRefIngresado}" no es válido o no está activo. Verifica el código con tu árbitro/planillero o borra el campo para continuar sin referido.`
      );
      return;
    }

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

    const slug = generarSlug9Letras(
      formPoc.nombreTorneo,
      formPoc.deporte || "futbol",
      torneos.map((t) => t.slug)
    );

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
      deporte: formPoc.deporte || "futbol",
      pinAdmin: formPoc.pin || "2026",
      configuracionDeportiva: {
        deporte: formPoc.deporte || "futbol",
        modalidad: formPoc.modalidadFutbol,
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
      referidoPor: formPoc.codigoReferido.trim().toUpperCase(),
      suscripcion: {
        modo: "prueba_concepto",
        estado: "pendiente_autorizacion",
        fechaInicio: ahora.toISOString(),
        fechaVencimiento: vence.toISOString(),
        diasPruebaTotal: 30,
        maxEquiposPorTorneo: 16,
        codigoReferido: formPoc.codigoReferido.trim().toUpperCase()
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
      const codRefClean = formPoc.codigoReferido.trim().toUpperCase();
      const msgWaPoc =
        `Hola ${contactoMaster.empresa || "Tekcellcom Solutions"}, acabo de registrar una solicitud PoC en *torneo.live*:\n` +
        `• Torneo: *${formPoc.nombreTorneo.trim()}*\n` +
        `• Enlace: torneo.live/?torneo=${slug}\n` +
        `• Organizador: ${formPoc.organizador.trim()} (${formPoc.celular.trim()})\n` +
        `• Deporte: ${(formPoc.deporte || "futbol").toUpperCase()}\n` +
        (codRefClean ? `• Código Referido / Árbitro: *${codRefClean}*\n` : "") +
        `Solicito autorización de los 30 días de prueba.`;
      setShowPocModal(false);
      window.open(waMasterLink(msgWaPoc), "_blank");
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
          <button type="button" onClick={toggleModoCancha} title="Modo Cancha (Sol / Noche)" className="px-1.5 sm:px-2.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold bg-[#0C203D] border border-sky-500/25 text-amber-400">{modoCancha ? "🌙" : "☀️"}</button>
            <button type="button" onClick={handleInstalarApp} title="Instalar App PWA" className="px-1.5 sm:px-2.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold bg-[#0C203D] border border-cyan-500/40 text-cyan-300">📲 <span className="hidden md:inline">App</span></button>
            <button
            onClick={() => onOpenTournament(torneosEnVivo[0].slug)}
            className="underline hover:text-slate-100 truncate"
          >
            {torneosEnVivo[0].identidad?.nombreTorneo}
          </button>
        </div>
      )}

      {/* Cabecera Global con Navegación a Inicio, Planes Exclusivos y Contáctenos */}
      <header data-keep-dark="true" className="sticky top-0 z-40 bg-[#081426]/95 backdrop-blur-md border-b border-sky-500/20 shadow-lg shadow-sky-950/40">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-4 py-2.5 sm:py-0 min-h-14 sm:h-16 flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-between gap-2">
          <button
            onClick={() => onChangeVista("inicio")}
            className="flex items-center gap-1.5 sm:gap-2.5 text-left shrink-0"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-[#0B2545] via-[#0EA5E9] to-[#38BDF8] p-0.5 shadow-md shadow-sky-500/30 flex items-center justify-center shrink-0">
              <div className="w-full h-full rounded-full bg-[#081426] flex items-center justify-center text-sky-400 font-black">
                <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1">
                <span className="font-black text-base sm:text-xl tracking-tight text-white">
                  torneo<span className="text-[#EF4444]">.live</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-[#EF4444] text-white text-[9px] font-black uppercase tracking-wider shadow-sm shadow-red-500/50">
                  +LIVE
                </span>
              </div>
              <span className="hidden sm:block text-[9px] font-bold uppercase tracking-widest text-sky-300/80 -mt-0.5">
                All Sports, One Platform
              </span>
            </div>
          </button>

          <nav className="flex items-center gap-0.5 sm:gap-5 text-[11px] sm:text-sm font-bold">
            <button
              onClick={() => onChangeVista("inicio")}
              className={`px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-lg transition whitespace-nowrap ${
                vistaActual === "inicio" ? "text-sky-300 bg-sky-500/15 border border-sky-400/30" : "text-slate-300 hover:text-white"
              }`}
            >
              Torneos
            </button>
            <button
              onClick={() => onChangeVista("planes")}
              className={`px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-lg transition whitespace-nowrap ${
                vistaActual === "planes" ? "text-sky-300 bg-sky-500/15 border border-sky-400/30" : "text-slate-300 hover:text-white"
              }`}
            >
              Planes
            </button>
            <button
              onClick={() => onChangeVista("contacto")}
              className={`px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-lg transition whitespace-nowrap ${
                vistaActual === "contacto" ? "text-sky-300 bg-sky-500/15 border border-sky-400/30" : "text-slate-300 hover:text-white"
              }`}
            >
              Contáctenos
            </button>
          </nav>

          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 shrink-0">
            <button type="button" onClick={toggleModoCancha} title="Modo Cancha (Sol / Noche)" className="px-1.5 sm:px-2.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold bg-[#0C203D] border border-sky-500/25 text-amber-400">{modoCancha ? "🌙" : "☀️"}</button>
            <button type="button" onClick={handleInstalarApp} title="Instalar App PWA" className="px-1.5 sm:px-2.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold bg-[#0C203D] border border-cyan-500/40 text-cyan-300">📲 <span className="hidden md:inline">App</span></button>
            <button
              onClick={() => {
                setMisTorneosLogin(null);
                setShowLoginOrgModal(true);
              }}
              className="px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold bg-[#0C203D] hover:bg-slate-800 border border-sky-500/25 text-slate-200 inline-flex items-center gap-1 sm:gap-1.5 transition"
            >
              <LogIn className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Soy Organizador</span>
            </button>
            <button
              onClick={() => { if (sesionOrganizador) { const celAct = String(sesionOrganizador.celular || "").replace(/\D/g, ""); const cantAct = (torneos || []).filter((t) => (sesionOrganizador.id && t.organizadorId === sesionOrganizador.id) || (celAct && String(t.identidad?.celularContacto || "").replace(/\D/g, "") === celAct)).length; const maxAct = Number(sesionOrganizador.maxTorneos || 1); if (cantAct >= maxAct) { alert(`Tu plan actual permite hasta ${maxAct} torneo(s) y ya tienes ${cantAct}. Solicita un cambio de plan para crear más torneos.`); return; } } setShowPocModal(true); }}
              className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-extrabold bg-[#EF4444] hover:bg-red-500 text-white transition shadow-lg shadow-emerald-500/20 whitespace-nowrap"
            >
              <span className="sm:hidden">Probar 30 dias</span><span className="hidden sm:inline">Probar Gratis 30 Días</span>
            </button>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* VISTA EXCLUSIVA 1: PÁGINA DE PLANES DISPONIBLES (?vista=planes)       */}
      {/* ===================================================================== */}
      {vistaActual === "planes" && (
        <section className="max-w-6xl mx-auto w-full px-4 py-12 space-y-10">
          {(() => {
      const DEFAULT_PLANES_PUBLICOS = {
        poc: {
          nombre: "PoC Prueba 30 Días",
          torneos: "1 torneo (16 eq.)",
          mensual: 0,
          trimestral: 0,
          visible: true,
          incluidos: ["tesoreria", "juegoLimpio", "carneQR", "estadisticasPro", "publicidadPropia", "planilleroCancha", "placasGraficasPro"]
        },
        esencial: {
          nombre: "Plan Esencial",
          torneos: "1 torneo (32 eq.)",
          mensual: 39900,
          trimestral: 99000,
          visible: true,
          incluidos: []
        },
        cancha: {
          nombre: "Plan Cancha",
          torneos: "1 a 3 torneos (32 eq.)",
          mensual: 69900,
          trimestral: 179000,
          visible: true,
          incluidos: ["juegoLimpio", "estadisticasPro", "planilleroCancha"]
        },
        liga: {
          nombre: "Plan Liga",
          torneos: "3 a 6 torneos (64 eq.)",
          mensual: 119900,
          trimestral: 299000,
          visible: true,
          incluidos: ["tesoreria", "juegoLimpio", "carneQR", "estadisticasPro", "ampliacion64", "publicidadPropia", "planilleroCancha", "placasGraficasPro"]
        },
        corporativo: {
          nombre: "Plan Corporativo",
          torneos: "+6 torneos (+64 eq.)",
          mensual: 199900,
          trimestral: 499000,
          visible: true,
          incluidos: ["tesoreria", "juegoLimpio", "carneQR", "estadisticasPro", "ampliacion64", "publicidadPropia", "planilleroCancha", "placasGraficasPro"]
        }
      };

      const PLANES_BASE = (() => {
        const merged = { ...DEFAULT_PLANES_PUBLICOS };
        if (catalogoDinamico?.planes) {
          Object.entries(catalogoDinamico.planes).forEach(([k, v]) => {
            merged[k] = { ...(merged[k] || { nombre: k, torneos: "1 torneo", mensual: 0, trimestral: 0, incluidos: [] }), ...v };
          });
        }
        const visibles = Object.fromEntries(Object.entries(merged).filter(([, v]) => v.visible !== false));
        return Object.keys(visibles).length > 0 ? visibles : DEFAULT_PLANES_PUBLICOS;
      })();

      const ADDONS_LISTA = (
        Array.isArray(catalogoDinamico?.addons) && catalogoDinamico.addons.length > 0
          ? catalogoDinamico.addons
          : [
              { id: "tesoreria", nombre: "Tesorería Pro (Nequi, Bre-B, Arbitrajes y Multas)", mensual: 19900, trimestral: 49900, visible: true },
              { id: "juegoLimpio", nombre: "Juego Limpio y Disciplina (Tarjetas, Sanciones y Boletín)", mensual: 12900, trimestral: 32900, visible: true },
              { id: "carneQR", nombre: "Carné Digital QR y Verificación en Cancha", mensual: 9900, trimestral: 24900, visible: true },
              { id: "estadisticasPro", nombre: "Estadísticas Pro (Goleadores y Valla Menos Vencida)", mensual: 9900, trimestral: 24900, visible: true },
              { id: "planilleroCancha", nombre: "Modo Planillero / Árbitro en Cancha", mensual: 14900, trimestral: 37900, visible: true },
              { id: "placasGraficasPro", nombre: "Placas Gráficas Pro para Redes y WhatsApp", mensual: 12900, trimestral: 32900, visible: true },
              { id: "ampliacion64", nombre: "Ampliación de Cupo (32 → 64 Equipos)", mensual: 20000, trimestral: 49000, visible: true },
              { id: "publicidadPropia", nombre: "Gestión de Publicidad y Patrocinadores Propios", mensual: 14900, trimestral: 36900, visible: true }
            ]
      ).filter((a) => a.visible !== false);

      const baseSel = PLANES_BASE[calcPlanBase] || Object.values(PLANES_BASE)[0] || DEFAULT_PLANES_PUBLICOS.esencial;
      const incluidosPlan = baseSel.incluidos || [];
      const costoBase = calcPeriodo === "mensual" ? baseSel.mensual : baseSel.trimestral;

      const costoAddons = ADDONS_LISTA.reduce((acc, item) => {
        if (incluidosPlan.includes(item.id)) return acc;
        return acc + (calcAddons[item.id] ? (calcPeriodo === "mensual" ? item.mensual : item.trimestral) : 0);
      }, 0);

      const valorSetupDinamico = typeof catalogoDinamico?.setupLlaveEnMano === "number" ? catalogoDinamico.setupLlaveEnMano : 49900;
      const costoSetup = calcAddons.setupLlaveEnMano ? valorSetupDinamico : 0;
            const totalCalculado = costoBase + costoAddons + costoSetup;
            const formatCOP = (v) => `$${Number(v || 0).toLocaleString("es-CO")}`;

            return (
              <div className="space-y-10">
                <div className="text-center max-w-3xl mx-auto">
                  <span className="px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 text-xs font-black uppercase">
                    Planes 100% Modulares · Escala Sin Migrar Tus Datos
                  </span>
                  <h1 className="text-3xl sm:text-4xl font-black text-white mt-3">
                    Arma tu Plan a la Medida de tu Campeonato
                  </h1>
                  <p className="text-sm sm:text-base text-slate-400 mt-3">
                    Todos los planes incluyen <strong>Tablas en Tiempo Real, Programación Inteligente, Resumen WhatsApp</strong>{" "}
                    y <strong>Planilla de Inscripción gratuita para Delegados</strong> (validación EPS y anti-duplicidad).
                  </p>
                </div>

                {/* Tarjeta Destacada Plan Esencial 1 Torneo */}
                <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/30 border border-sky-400/35 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 text-[11px] font-black uppercase">
                        Plan Esencial · 1 Torneo
                      </span>
                      <span className="px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 text-[11px] font-bold">
                        Hasta 32 equipos · Ampliable a 64
                      </span>
                    </div>
                    <h3 className="text-2xl font-black text-white">
                      Plan Esencial Individual — <span className="text-sky-400">$39.900 / mes</span>{" "}
                      <span className="text-xs font-normal text-slate-400">(o $99.000 / trimestre)</span>
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Diseñado para <strong>1 campeonato de hasta 32 equipos</strong> con planilla de delegados incluida sin
                      costo adicional. Amplíalo hasta <strong>64 equipos por +$20.000/mes</strong> y súmale módulos como
                      Tesorería o Juego Limpio cuando los necesites.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCalcPlanBase("esencial");
                      const msg = encodeURIComponent("Hola Tekcellcom Solutions, quiero activar el Plan Esencial (1 Torneo hasta 32 equipos - $39.900/mes) en torneo.live");
                      window.open(`https://wa.me/57${(contactoMaster?.celularWhatsapp || contactoMaster?.whatsapp || "3157078700").replace(/\D/g, "")}?text=${msg}`, "_blank");
                    }}
                    className="px-5 py-3 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-black text-xs transition shrink-0"
                  >
                    Activar Plan Esencial (32 eq.)
                  </button>
                </div>

                {/* CALCULADOR MODULAR INTERACTIVO */}
                <div className="rounded-3xl bg-[#0C203D] border border-sky-400/30 p-6 sm:p-8 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sky-500/20 pb-4">
                    <div>
                      <span className="text-[11px] font-black uppercase text-sky-400">Cotizador Modular a la Medida</span>
                      <h2 className="text-2xl font-black text-white">Configura tu Plan + Complementos</h2>
                    </div>
                    <div className="inline-flex rounded-xl bg-[#081426] p-1 border border-sky-500/20 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setCalcPeriodo("mensual")}
                        className={`px-3.5 py-1.5 rounded-lg transition ${calcPeriodo === "mensual" ? "bg-[#0EA5E9] text-slate-950" : "text-slate-400"}`}
                      >
                        Pago Mensual
                      </button>
                      <button
                        type="button"
                        onClick={() => setCalcPeriodo("trimestral")}
                        className={`px-3.5 py-1.5 rounded-lg transition ${calcPeriodo === "trimestral" ? "bg-[#0EA5E9] text-slate-950" : "text-slate-400"}`}
                      >
                        Trimestral (Ahorro ~15%)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-4 text-xs">
                      <div>
                        <label className="block font-bold text-slate-300 mb-2">1. Elige tu Plan Base:</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {Object.entries(PLANES_BASE).map(([key, p]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setCalcPlanBase(key)}
                              className={`p-3 rounded-xl border text-left transition ${calcPlanBase === key ? "bg-sky-500/15 border-sky-400 text-white" : "bg-[#081426] border-sky-500/20 text-slate-300"}`}
                            >
                              <span className="block font-black">{p.nombre}</span>
                              <span className="text-[11px] text-slate-400">
                                {p.torneos} · {formatCOP(calcPeriodo === "mensual" ? p.mensual : p.trimestral)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-300 mb-2">
                          2. Complementos del Plan y Opcionales (Add-ons):
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {ADDONS_LISTA.map((ad) => {
                            const yaIncluido = incluidosPlan.includes(ad.id);
                            const estaMarcado = yaIncluido || Boolean(calcAddons[ad.id]);
                            return (
                              <label
                                key={ad.id}
                                className={`p-3 rounded-xl border flex items-start justify-between gap-2 transition ${
                                  yaIncluido
                                    ? "bg-sky-500/15 border-sky-400/60 text-white cursor-not-allowed"
                                    : estaMarcado
                                    ? "bg-cyan-500/15 border-cyan-500 text-white cursor-pointer"
                                    : "bg-[#081426] border-sky-500/20 text-slate-300 cursor-pointer"
                                }`}
                              >
                                <div className="flex items-start gap-2">
                                  <input
                                    type="checkbox"
                                    checked={estaMarcado}
                                    disabled={yaIncluido}
                                    onChange={(e) => {
                                      if (yaIncluido) return;
                                      setCalcAddons({ ...calcAddons, [ad.id]: e.target.checked });
                                    }}
                                    className="mt-0.5 accent-emerald-500 disabled:opacity-90"
                                  />
                                  <div>
                                    <span className="font-bold leading-snug block">{ad.nombre}</span>
                                    {yaIncluido && (
                                      <span className="text-[10px] font-black uppercase text-sky-400">
                                        ✓ Incluido en {baseSel.nombre}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <span
                                  className={`font-mono font-bold shrink-0 ${
                                    yaIncluido ? "text-sky-400" : "text-cyan-300"
                                  }`}
                                >
                                  {yaIncluido
                                    ? "Incluido"
                                    : `+${formatCOP(calcPeriodo === "mensual" ? ad.mensual : ad.trimestral)}`}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      <label className="p-3 rounded-xl bg-[#081426] border border-amber-500/30 flex items-start sm:items-center justify-between gap-2.5 cursor-pointer">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
            <input
              type="checkbox"
              className="mt-1 sm:mt-0 shrink-0"
              checked={Boolean(calcAddons.setupLlaveEnMano)}
              onChange={(e) => setCalcAddons({ ...calcAddons, setupLlaveEnMano: e.target.checked })}
            />
            <div className="min-w-0 flex-1">
              <span className="block font-bold text-amber-300 leading-snug break-words">Servicio Opcional: Setup "Llave en Mano" (Pago único)</span>
              <span className="block text-[11px] text-slate-400 leading-snug break-words mt-0.5">Cargamos por ti todos los equipos, escudos y calendario inicial en menos de 24 horas.</span>
            </div>
          </div>
                        <span className="font-mono font-bold text-amber-300 shrink-0">+{formatCOP(valorSetupDinamico)}</span>
                      </label>
                    </div>

                    <div className="rounded-2xl bg-[#081426] border border-sky-500/20 p-5 flex flex-col justify-between space-y-4">
                      <div className="space-y-3 text-xs">
                        <div>
                          <span className="text-[10px] font-black uppercase text-slate-400">Resumen de tu Configuración</span>
                          <h4 className="text-lg font-black text-white mt-0.5">{baseSel.nombre}</h4>
                          <p className="text-slate-400">{baseSel.torneos}</p>
                        </div>

                        <div className="pt-3 border-t border-sky-500/20 space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-slate-300 font-bold">Plan Base ({calcPeriodo}):</span>
                            <span className="font-mono font-bold text-white">{formatCOP(costoBase)}</span>
                          </div>

                          <div className="pt-2 border-t border-sky-500/20/70">
                            <span className="block text-[10px] font-black uppercase text-slate-400 mb-1.5">
                              Detalle de Complementos:
                            </span>
                            {(() => {
                              const itemsActivos = ADDONS_LISTA.filter(
                                (ad) => incluidosPlan.includes(ad.id) || Boolean(calcAddons[ad.id])
                              );
                              if (itemsActivos.length === 0 && !calcAddons.setupLlaveEnMano) {
                                return (
                                  <p className="text-[11px] text-slate-500 italic">
                                    Sin complementos adicionales seleccionados.
                                  </p>
                                );
                              }
                              return (
                                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                                  {itemsActivos.map((ad) => {
                                    const esIncluido = incluidosPlan.includes(ad.id);
                                    const valorItem = esIncluido
                                      ? 0
                                      : calcPeriodo === "mensual"
                                      ? ad.mensual
                                      : ad.trimestral;
                                    const nombreCorto = ad.nombre.split(" (")[0];
                                    return (
                                      <div
                                        key={ad.id}
                                        className="flex items-start justify-between gap-2 text-[11px]"
                                      >
                                        <span className="text-slate-300 leading-tight">
                                          {esIncluido ? "✓" : "+"} {nombreCorto}
                                        </span>
                                        <span
                                          className={`font-mono font-bold shrink-0 ${
                                            esIncluido ? "text-sky-400" : "text-cyan-300"
                                          }`}
                                        >
                                          {esIncluido ? "$0 (Incluido)" : formatCOP(valorItem)}
                                        </span>
                                      </div>
                                    );
                                  })}

                                  {calcAddons.setupLlaveEnMano && (
                                    <div className="flex items-start justify-between gap-2 text-[11px] pt-1 border-t border-sky-500/20/60">
                                      <span className="text-amber-300 leading-tight">+ Setup "Llave en Mano"</span>
                                      <span className="font-mono font-bold text-amber-300 shrink-0">
                                        {formatCOP(costoSetup)}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-sky-500/20 space-y-3">
                        <div>
                          <span className="block text-[11px] text-slate-400">Inversión Total Estimada:</span>
                          <span className="text-3xl font-black text-sky-400">{formatCOP(totalCalculado)}</span>
                          <span className="text-xs text-slate-400"> COP / {calcPeriodo}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const itemsActivos = ADDONS_LISTA.filter(
                              (ad) => incluidosPlan.includes(ad.id) || Boolean(calcAddons[ad.id])
                            );
                            const detalleLineas = itemsActivos
                              .map((ad) => {
                                const esInc = incluidosPlan.includes(ad.id);
                                const val = esInc ? "$0 (Incluido)" : formatCOP(calcPeriodo === "mensual" ? ad.mensual : ad.trimestral);
                                return `  - ${ad.nombre.split(" (")[0]}: ${val}`;
                              })
                              .join("\n");
                            const msg = encodeURIComponent(
                              `Hola Tekcellcom Solutions, armé mi plan en torneo.live:\n` +
                              `• Base: *${baseSel.nombre}* (${calcPeriodo}) - ${formatCOP(costoBase)}\n` +
                              `${detalleLineas ? `• Complementos:\n${detalleLineas}\n` : "• Complementos: Ninguno\n"}` +
                              `${calcAddons.setupLlaveEnMano ? "• Setup Llave en Mano (Pago único): ${formatCOP(valorSetupDinamico)}\n" : ""}` +
                              `• Total estimado: *${formatCOP(totalCalculado)} COP*`
                            );
                            window.open(`https://wa.me/57${(contactoMaster?.celularWhatsapp || contactoMaster?.whatsapp || "3157078700").replace(/\D/g, "")}?text=${msg}`, "_blank");
                          }}
                          className="w-full py-3 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-black text-xs transition"
                        >
                          Solicitar Activación por WhatsApp →
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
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
            <div className="rounded-3xl bg-[#0C203D] border border-sky-500/20 p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-xl font-black text-white">{contactoMaster.empresa}</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Desarrolladores oficiales de la plataforma deportiva TorneosTS (torneo.live).
                </p>
              </div>

              <div className="space-y-4 text-sm">
                <a
                  href={waMasterLink("Hola Tekcellcom Solutions, quiero información sobre TorneosTS (torneo.live)")}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-sky-500/15 border border-sky-400/30 hover:bg-sky-500/20 transition"
                >
                  <MessageCircle className="w-6 h-6 text-sky-400 shrink-0" />
                  <div>
                    <span className="block text-xs font-bold text-sky-400 uppercase">WhatsApp Directo</span>
                    <span className="font-black text-white">{contactoMaster.celularWhatsapp}</span>
                  </div>
                </a>

                {contactoMaster.telefonoAlterno && (
                  <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#081426] border border-sky-500/20">
                    <Phone className="w-5 h-5 text-cyan-400 shrink-0" />
                    <div>
                      <span className="block text-xs text-slate-400">Teléfono Adicional</span>
                      <span className="font-bold text-white">{contactoMaster.telefonoAlterno}</span>
                    </div>
                  </div>
                )}

                <a
                  href={`mailto:${contactoMaster.correo}`}
                  className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#081426] border border-sky-500/20 hover:border-sky-500/25 transition"
                >
                  <Mail className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <span className="block text-xs text-slate-400">Correo Electrónico Oficial</span>
                    <span className="font-bold text-white">{contactoMaster.correo}</span>
                  </div>
                </a>

                <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#081426] border border-sky-500/20">
                  <MapPin className="w-5 h-5 text-sky-400 shrink-0" />
                  <div>
                    <span className="block text-xs text-slate-400">Ubicación</span>
                    <span className="font-bold text-white">{contactoMaster.ciudad}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#081426] border border-sky-500/20">
                  <Clock className="w-5 h-5 text-cyan-400 shrink-0" />
                  <div>
                    <span className="block text-xs text-slate-400">Horario de Atención</span>
                    <span className="font-bold text-white">{contactoMaster.horario}</span>
                  </div>
                </div>
              </div>

              {redesMasterActivas.length > 0 && (
                <div className="pt-2 border-t border-sky-500/20">
                  <p className="text-xs font-bold text-slate-400 mb-3 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-sky-400" /> Síguenos en Nuestras Redes Sociales:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {redesMasterActivas.map((r) => (
                      <a
                        key={r.nombre}
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-[#081426] hover:bg-slate-800 border border-sky-500/25 text-xs font-bold text-white transition"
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
              className="rounded-3xl bg-[#0C203D] border border-sky-500/20 p-6 sm:p-8 space-y-4 text-sm"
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white"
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
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Asunto</label>
                  <select
                    value={contactForm.asunto}
                    onChange={(e) => setContactForm({ ...contactForm, asunto: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white"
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-[#EF4444] hover:bg-red-500 text-white font-black text-sm inline-flex items-center justify-center gap-2 transition"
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
            {sesionOrganizador && (
        <section className="max-w-6xl mx-auto w-full px-4 py-10 space-y-8 flex-1">
          {(() => {
            const celSesion = String(sesionOrganizador.celular || "").replace(/\D/g, "");
            const orgVivo = organizadores.find(
              (o) => celSesion && String(o.celular || "").replace(/\D/g, "") === celSesion
            );
            const torneosVivos = torneos.filter((t) => {
              const celT = String(t.identidad?.celularContacto || "").replace(/\D/g, "");
              return (orgVivo && t.organizadorId === orgVivo.id) || (celSesion && celT === celSesion);
            });
            const torneoVivoRef = torneosVivos[0] || null;
            const planVivoId =
              (orgVivo?.plan && CATALOGO_PLANES_ORG[orgVivo.plan] ? orgVivo.plan : null) ||
              (torneoVivoRef?.suscripcion?.plan && CATALOGO_PLANES_ORG[torneoVivoRef.suscripcion.plan]
                ? torneoVivoRef.suscripcion.plan
                : null) ||
              sesionOrganizador.planActualId ||
              "esencial";
            const planActual = CATALOGO_PLANES_ORG[planVivoId] || CATALOGO_PLANES_ORG.esencial;
            const addonsOrgVivos = Array.isArray(orgVivo?.complementosActivos) ? orgVivo.complementosActivos : [];
            const planDestino = CATALOGO_PLANES_ORG[planDestinoSel] || planActual;
            const addonsEfectivos = CATALOGO_ADDONS_ORG.filter(
              (a) => planDestino.incluidos.includes(a.id) || !!addonsSolicitados[a.id]
            );
            const costoComboActual =
              planDestino.mensual +
              CATALOGO_ADDONS_ORG.reduce((sum, a) => {
                if (planDestino.incluidos.includes(a.id)) return sum;
                return sum + (addonsSolicitados[a.id] ? a.precio : 0);
              }, 0);

            const sugerenciaPlanSuperior = Object.values(CATALOGO_PLANES_ORG).find(
              (p) =>
                p.nivel > planDestino.nivel &&
                addonsEfectivos.every((act) => p.incluidos.includes(act.id)) &&
                p.mensual < costoComboActual
            );

            const modulosActuales = CATALOGO_ADDONS_ORG.filter((a) => {
              const m = torneoVivoRef?.reglasJuego?.modulosActivos || {};
              return (
                planActual.incluidos.includes(a.id) ||
                addonsOrgVivos.includes(a.id) ||
                (a.id === "carneQR" && addonsOrgVivos.includes("carneDigitalQR")) ||
                !!m[a.id] ||
                (a.id === "carneQR" && !!m.carneDigitalQR)
              );
            });

            const ganados = addonsEfectivos.filter((a) => !modulosActuales.some((m) => m.id === a.id));
            const perdidos = modulosActuales.filter((m) => !addonsEfectivos.some((a) => a.id === m.id));
            const esDowngrade =
              planDestino.nivel < planActual.nivel ||
              planDestino.cupoEquipos < planActual.cupoEquipos ||
              perdidos.length > 0;

            const idsActualesSet = new Set(modulosActuales.map((m) => m.id));
            const idsDestinoSet = new Set(addonsEfectivos.map((a) => a.id));
            const sinCambiosAddons =
              idsActualesSet.size === idsDestinoSet.size &&
              Array.from(idsActualesSet).every((id) => idsDestinoSet.has(id));
            const esMismoPlanSinCambios = planDestino.id === planActual.id && sinCambiosAddons;
            const hayDowngradeReal =
              planDestino.nivel < planActual.nivel ||
              planDestino.maxTorneos < planActual.maxTorneos ||
              planDestino.cupoEquipos < planActual.cupoEquipos ||
              perdidos.length > 0;

            const handleEnviarSolicitudPlan = async () => {
              if (esMismoPlanSinCambios) {
                alert("Ya tienes activo este mismo plan y estos mismos complementos. Selecciona otro plan o modifica tus complementos para enviar una solicitud.");
                return;
              }
              if (hayDowngradeReal && !confirmarDowngradeOrg) {
                alert("¡Atención! Estás bajando de plan o reduciendo complementos/capacidad. Debes marcar la casilla de confirmación sobre lo que pierdes o congelas antes de enviar.");
                return;
              }
              setEnviandoSolicitudPlan(true);
              try {
                const payload = {
                  organizadorNombre: sesionOrganizador.nombre,
                  celular: sesionOrganizador.celular,
                  torneosSlugs: (sesionOrganizador.torneos || []).map((t) => t.slug),
                  planActual: planActual.id,
                  planSolicitado: planDestino.id,
                  cupoSolicitado: planDestino.cupoEquipos,
                  complementosSolicitados: addonsEfectivos.map((a) => a.id),
                  esDowngrade,
                  modulosPerdidos: perdidos.map((p) => p.label),
                  modulosGanados: ganados.map((g) => g.label),
                  estado: "pendiente_aprobacion",
                  creadoEn: new Date().toISOString(),
                  timestamp: serverTimestamp()
                };
                await addDoc(collection(db, "solicitudes_plan"), payload);
                setSolicitudesEnviadasOrg((prev) => [payload, ...prev]);
                alert(
                  `Solicitud enviada para aprobación del Master Admin.\n\nPlan solicitado: ${planDestino.nombre}\nEstado: Pendiente de aprobación.`
                );
              } catch (err) {
                alert("No se pudo enviar la solicitud: " + err.message);
              } finally {
                setEnviandoSolicitudPlan(false);
              }
            };

            return (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sky-500/20 pb-6">
                  <div>
                    <span className="px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 text-xs font-black uppercase">
                      Panel del Organizador · {sesionOrganizador.nombre}
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-black text-white mt-2">
                      Mis Torneos y Gestión de Plan
                    </h1>
                    <p className="text-xs text-slate-400 mt-1">
                      Celular: {sesionOrganizador.celular} · Plan actual: <strong className="text-sky-400">{planActual.nombre}</strong> (hasta {planActual.maxTorneos} torneos · {planActual.cupoEquipos} equipos)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSesionOrganizador(null)}
                    className="px-4 py-2.5 rounded-xl bg-[#0C203D] hover:bg-slate-800 border border-sky-500/25 text-xs font-bold text-slate-200 self-start"
                  >
                    ← Volver al Portal
                  </button>
                </div>

                <div className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-black text-white">
                Tus Torneos ({torneosVivos.length} / {planActual.maxTorneos})
              </h2>
              {torneosVivos.length >= planActual.maxTorneos && (
                <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-black">
                  Límite de {planActual.maxTorneos} torneo(s) alcanzado en {planActual.nombre} — cambia de plan para crear más
                </span>
              )}
            </div>
                  {sesionOrganizador.torneos.length === 0 ? (
                    <div className="rounded-2xl bg-[#0C203D] border border-sky-500/20 p-6 text-sm text-slate-300 flex items-center justify-between gap-4">
                      <span>Aún no tienes torneos creados con este número.</span>
                      <button
                        type="button"
                        onClick={() => { if (sesionOrganizador) { const celAct = String(sesionOrganizador.celular || "").replace(/\D/g, ""); const cantAct = (torneos || []).filter((t) => (sesionOrganizador.id && t.organizadorId === sesionOrganizador.id) || (celAct && String(t.identidad?.celularContacto || "").replace(/\D/g, "") === celAct)).length; const maxAct = Number(sesionOrganizador.maxTorneos || 1); if (cantAct >= maxAct) { alert(`Tu plan actual permite hasta ${maxAct} torneo(s) y ya tienes ${cantAct}. Solicita un cambio de plan para crear más torneos.`); return; } } setShowPocModal(true); }}
                        className="px-4 py-2 rounded-xl bg-[#0EA5E9] text-slate-950 font-black text-xs"
                      >
                        Solicitar PoC Inicial
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {sesionOrganizador.torneos.map((t) => (
                        <div key={t.slug} className="rounded-2xl bg-[#0C203D] border border-sky-500/20 p-5 flex flex-col justify-between gap-4">
                          <div>
                            <div className="flex items-center justify-between text-[11px] font-bold mb-2">
                              <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 uppercase">
                                {t.suscripcion?.estado || "activo"}
                              </span>
                              <span className="text-slate-400">?torneo={t.slug}</span>
                            </div>
                            <h3 className="text-base font-black text-white">{t.identidad?.nombreTorneo}</h3>
                            <p className="text-xs text-slate-400 mt-1">
                              {(t.equipos || []).length} equipos · Plan: {(t.suscripcion?.plan || planActual.id).toUpperCase()}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenTournament(t.slug)}
                            className="w-full py-2.5 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-black text-xs transition"
                          >
                            Administrar Torneo →
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-3xl bg-[#0C203D] border border-sky-500/20 p-6 sm:p-8 space-y-6">
                  <div>
                    <h2 className="text-xl font-black text-white">Solicitar Cambio de Plan o Complementos</h2>
                    <p className="text-xs text-slate-400 mt-1">
                      La opción PoC no está disponible en cambios de plan para cuentas activas (solo la habilita Master Admin). Todo cambio envía una solicitud para aprobación del Master Admin.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {Object.values(CATALOGO_PLANES_ORG).map((p) => {
                      const activo = planDestinoSel === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPlanDestinoSel(p.id);
                            setConfirmarDowngradeOrg(false);
                          }}
                          className={`p-4 rounded-2xl border text-left transition ${
                            activo
                              ? "bg-sky-500/15 border-sky-400 text-white"
                              : "bg-[#081426] border-sky-500/20 text-slate-300 hover:border-sky-500/25"
                          }`}
                        >
                          <div className="font-black text-sm">{p.nombre}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Hasta {p.maxTorneos} torneos · {p.cupoEquipos} eq.
                          </div>
                          <div className="text-xs font-mono font-bold text-sky-400 mt-2">
                            ${p.mensual.toLocaleString("es-CO")} / mes
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-300">Complementos modulares:</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {CATALOGO_ADDONS_ORG.map((addon) => {
                        const incluidoEnPlan = planDestino.incluidos.includes(addon.id);
                        const marcado = incluidoEnPlan || !!addonsSolicitados[addon.id];
                        return (
                          <label
                            key={addon.id}
                            className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-xs cursor-pointer ${
                              marcado
                                ? "bg-[#081426] border-sky-400/35 text-white"
                                : "bg-[#081426]/60 border-sky-500/20 text-slate-400"
                            }`}
                          >
                            <span className="inline-flex items-center gap-2 font-bold">
                              <input
                                type="checkbox"
                                checked={marcado}
                                disabled={incluidoEnPlan}
                                onChange={(e) => {
                                  setAddonsSolicitados((prev) => ({ ...prev, [addon.id]: e.target.checked }));
                                  setConfirmarDowngradeOrg(false);
                                }}
                              />
                              {addon.label}
                            </span>
                            <span className="text-[11px] font-mono text-sky-400">
                              {incluidoEnPlan ? "Incluido" : `+$${addon.precio.toLocaleString("es-CO")}`}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {sugerenciaPlanSuperior && (
                    <div className="rounded-2xl bg-cyan-500/10 border border-cyan-500/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-cyan-100">
                        <strong className="text-cyan-300 block text-sm">
                          💡 Opción más económica recomendada: {sugerenciaPlanSuperior.nombre}
                        </strong>
                        Sumar complementos aparte te cuesta <strong>${costoComboActual.toLocaleString("es-CO")}/mes</strong>, mientras que{" "}
                        <strong>{sugerenciaPlanSuperior.nombre}</strong> ya los incluye todos y te da mayor capacidad por{" "}
                        <strong>${sugerenciaPlanSuperior.mensual.toLocaleString("es-CO")}/mes</strong>.
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPlanDestinoSel(sugerenciaPlanSuperior.id);
                          setConfirmarDowngradeOrg(false);
                        }}
                        className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs shrink-0"
                      >
                        Elegir {sugerenciaPlanSuperior.nombre}
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="rounded-2xl bg-sky-500/15 border border-sky-400/30 p-4">
                      <div className="font-black text-sky-400 mb-1.5">✅ Lo que adquieres al subir / activar</div>
                      {ganados.length > 0 || planDestino.nivel > planActual.nivel ? (
                        <ul className="space-y-1 text-emerald-100 list-disc pl-4">
                          {planDestino.maxTorneos > planActual.maxTorneos && (
                            <li>Capacidad de hasta {planDestino.maxTorneos} torneos activos ({planDestino.cupoEquipos} equipos).</li>
                          )}
                          {ganados.map((g) => (
                            <li key={g.id}>{g.label}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-slate-300">Mantienes tu nivel y complementos actuales.</p>
                      )}
                    </div>

                    <div
                      className={`rounded-2xl p-4 border ${
                        esDowngrade
                          ? "bg-red-500/15 border-red-500/50 text-red-100"
                          : "bg-[#081426] border-sky-500/20 text-slate-300"
                      }`}
                    >
                      <div className={`font-black mb-1.5 ${esDowngrade ? "text-red-400 text-sm" : "text-slate-200"}`}>
                        {esDowngrade ? "⚠️ ADVERTENCIA: Lo que PIERDES o CONGELAS al bajar de plan" : "Impacto de reducción"}
                      </div>
                      {esDowngrade ? (
                        <div className="space-y-2">
                          <ul className="space-y-1 list-disc pl-4">
                            {planDestino.maxTorneos < planActual.maxTorneos && (
                              <li>Límite de torneos baja de <strong>{planActual.maxTorneos}</strong> a <strong>{planDestino.maxTorneos}</strong>.</li>
                            )}
                            {planDestino.cupoEquipos < planActual.cupoEquipos && (
                              <li>Cupo por torneo baja de <strong>{planActual.cupoEquipos}</strong> a <strong>{planDestino.cupoEquipos}</strong> equipos.</li>
                            )}
                            {perdidos.map((p) => (
                              <li key={p.id}>
                                Pierdes/congelas <strong>{p.label}</strong> (los registros históricos no se borran, pero el módulo deja de operar en vivo).
                              </li>
                            ))}
                          </ul>
                          <label className="flex items-center gap-2 pt-2 font-bold text-amber-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={confirmarDowngradeOrg}
                              onChange={(e) => setConfirmarDowngradeOrg(e.target.checked)}
                            />
                            Confirmo que entiendo lo que pierdo o congelo al bajar de plan.
                          </label>
                        </div>
                      ) : (
                        <p className="text-slate-400">No pierdes complementos ni reduces capacidad con esta selección.</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-sky-500/20">
                    <div className="text-sm font-black text-white">
                      Total estimado: <span className="text-sky-400 font-mono">${costoComboActual.toLocaleString("es-CO")} / mes</span>
                    </div>
                    <button
                type="button"
                disabled={enviandoSolicitudPlan || esMismoPlanSinCambios || (hayDowngradeReal && !confirmarDowngradeOrg)}
                onClick={handleEnviarSolicitudPlan}
                className="px-5 py-3 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-black text-xs transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {enviandoSolicitudPlan
                  ? "Enviando solicitud..."
                  : esMismoPlanSinCambios
                    ? "Plan Actual Seleccionado (Sin Cambios)"
                    : hayDowngradeReal
                      ? "Solicitar Reducción de Plan →"
                      : "Enviar Solicitud de Cambio a Master Admin →"}
              </button>
                  </div>

                  {solicitudesEnviadasOrg.length > 0 && (
                    <div className="rounded-2xl bg-[#081426] border border-sky-500/20 p-4 text-xs space-y-1">
                      <div className="font-black text-sky-400">Solicitudes enviadas en esta sesión:</div>
                      {solicitudesEnviadasOrg.map((s, idx) => (
                        <div key={idx} className="text-slate-300">
                          • {s.planActual.toUpperCase()} → <strong>{s.planSolicitado.toUpperCase()}</strong> ({s.estado})
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </section>
      )}

      {!sesionOrganizador && vistaActual === "inicio" && (
        <>
          <section data-keep-dark="true" className="relative overflow-hidden border-b border-sky-500/20 bg-gradient-to-br from-[#061021] via-[#0B1E3B] to-[#081426]">
            <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sky-500/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 right-0 w-[28rem] h-[28rem] rounded-full bg-red-500/15 blur-3xl" />

            <div className="relative max-w-7xl mx-auto px-4 py-12 md:py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 text-center lg:text-left space-y-5">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-500/10 border border-sky-400/30 text-sky-300 text-xs font-extrabold tracking-wide">
                    <span className="w-2 h-2 rounded-full bg-[#EF4444] animate-ping" />
                    <span>PLATAFORMA MULTIDEPORTE EN TIEMPO REAL</span>
                  </div>

                  <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-black text-white tracking-tight leading-[1.08] uppercase">
                    ¡MÁS DEPORTES,{" "}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-cyan-300 to-[#EF4444]">
                      MÁS EMOCIÓN!
                    </span>
                  </h1>

                  <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto lg:mx-0">
                    El próximo nivel de <strong className="text-white">torneo<span className="text-[#EF4444]">.live</span></strong> ya está aquí. Gestiona tablas en vivo, fixture inteligente, carnés QR y resultados al instante.
                  </p>

                  <div className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-2 px-4 py-2 rounded-2xl bg-[#061021]/80 border border-sky-500/25 text-xs font-bold text-sky-200">
                    <span>⚽ Fútbol</span>
                    <span className="text-sky-500">•</span>
                    <span>🏀 Básquetbol</span>
                    <span className="text-sky-500">•</span>
                    <span>🎾 Tenis</span>
                    <span className="text-sky-500">•</span>
                    <span>🏐 Voleibol</span>
                    <span className="text-sky-500">•</span>
                    <span>🏁 Motor y más</span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                    <a
                      href="#torneos"
                      className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#EF4444] to-[#DC2626] hover:from-[#F87171] hover:to-[#EF4444] text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-red-600/35 transition inline-flex items-center justify-center gap-2"
                    >
                      EXPLORAR TORNEOS <span>▶</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onChangeVista("planes")}
                      className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#0F274A]/90 hover:bg-[#153563] border border-sky-400/30 text-sky-100 font-bold text-sm transition"
                    >
                      Ver Planes para Organizadores
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="relative rounded-3xl bg-gradient-to-b from-[#0E2647]/90 to-[#071326]/95 border border-sky-400/30 p-6 shadow-2xl shadow-sky-950/70">
                    <div className="flex items-center justify-between border-b border-sky-500/20 pb-4 mb-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EF4444] text-white text-[10px] font-black uppercase">
                        • LIVE MATCH CENTER
                      </span>
                      <span className="text-[11px] font-bold text-sky-300">torneo.live</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-left">
                      <div className="p-3.5 rounded-2xl bg-[#071326]/90 border border-sky-500/20">
                        <span className="text-[11px] font-bold text-sky-400 uppercase">Torneos Activos</span>
                        <p className="text-2xl font-black text-white mt-0.5">{torneos.length || 1}+</p>
                        <span className="text-[10px] text-slate-400">Sincronización en vivo</span>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-[#071326]/90 border border-red-500/25">
                        <span className="text-[11px] font-bold text-[#F87171] uppercase">Multideporte</span>
                        <p className="text-2xl font-black text-white mt-0.5">4+ Ligas</p>
                        <span className="text-[10px] text-slate-400">Fútbol, Basket, Voley, Tenis</span>
                      </div>
                      <div className="col-span-2 p-3.5 rounded-2xl bg-gradient-to-r from-sky-500/10 to-red-500/10 border border-sky-400/25 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-black text-white">¿Organizas un campeonato?</p>
                          <p className="text-[11px] text-slate-300">Activa tu torneo con tablas, QR y placas automáticas.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowPocModal(true)}
                          className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs shrink-0 transition"
                        >
                          Probar Gratis
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="torneos" className="max-w-7xl mx-auto w-full px-4 py-12 flex-1">
            

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mt-6 mb-8">
              <div>
                <h2 className="text-2xl font-black text-white flex items-center gap-2">
                  <Trophy className="w-6 h-6 text-sky-400" /> Torneos Activos e Inscripciones Abiertas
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
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#0C203D] border border-sky-500/20 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <select
                  value={filtroDeporte}
                  onChange={(e) => {
                    setFiltroDeporte(e.target.value);
                    setFiltroModalidad("todas");
                  }}
                  className="px-3 py-2 rounded-xl bg-[#0C203D] border border-sky-500/20 text-sm text-slate-200 focus:outline-none focus:border-sky-400"
                >
                  <option value="todos">Todos los deportes</option>
                  {Object.values(SPORTS_CATALOG).map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.icono} {sp.nombre}
                    </option>
                  ))}
                </select>
                <select
                  value={filtroModalidad}
                  onChange={(e) => setFiltroModalidad(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#0C203D] border border-sky-500/20 text-sm text-slate-200 focus:outline-none focus:border-sky-400"
                >
                  <option value="todas">Todas las modalidades</option>
                  {filtroDeporte === "todos"
                    ? Object.values(SPORTS_CATALOG).map((sp) => (
                        <optgroup key={sp.id} label={`${sp.icono} ${sp.nombre}`}>
                          {sp.modalidades.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </optgroup>
                      ))
                    : getSportMeta(filtroDeporte).modalidades.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {(filtroDeporte === "todos" || filtroDeporte === "futbol") &&
                (filtroModalidad === "todas" || filtroModalidad === "banquitas") &&
                (!busqueda.trim() || "copa demo bogota cancha principal demo".includes(busqueda.toLowerCase())) && (
              <div className="rounded-2xl bg-[#0C203D]/90 border border-sky-400/30 p-5 flex flex-col justify-between hover:border-sky-400 transition">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400">
                      Demo Oficial · Usuario: demo / PIN: 1234
                    </span>
                    <span className="text-xs text-slate-400 uppercase font-semibold">Banquitas</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white">Copa Demo</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    16 equipos base (Equipo 1 al Equipo 16) · Listo para probar desde cero · Acceso demo con usuario <strong>demo</strong> y PIN <strong>1234</strong>.
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-xs text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-sky-400" /> Bogotá · Cancha Principal Demo
                  </div>
                </div>
                <button
                  onClick={() => onOpenTournament("cop")}
                  className="mt-5 w-full py-2.5 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-extrabold text-xs transition"
                >
                  Entrar al Torneo Demo →
                </button>
              </div>
              )}

              {torneosFiltrados
                .filter((t) => t.slug !== "cop")
                .map((t) => (
                  <div
                    key={t.slug}
                    className="rounded-2xl bg-[#0C203D]/85 border border-sky-500/20 p-5 flex flex-col justify-between hover:border-sky-500/25 transition"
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
                          {`${getSportMeta(t.deporte || t.configuracionDeportiva?.deporte).icono} ${getModalityLabel(t.deporte || t.configuracionDeportiva?.deporte, t.configuracionDeportiva?.modalidad || t.configuracionDeportiva?.modalidadFutbol)}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        {t.identidad?.logoUrl && (
                          <img
                            src={t.identidad.logoUrl}
                            alt={t.identidad.nombreTorneo}
                            className="w-11 h-11 rounded-xl object-cover border border-sky-500/25"
                          />
                        )}
                        <div>
                          <h3 className="text-base font-extrabold text-white">{t.identidad?.nombreTorneo}</h3>
                          <p className="text-xs text-slate-400">Org: {t.identidad?.organizador}</p>
                        </div>
                      </div>
                      <div className="mt-4 space-y-1 text-xs text-slate-300">
                        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 shrink-0">
                          <MapPin className="w-3.5 h-3.5 text-sky-400" />
                          <span>
                            {t.ciudad || "Colombia"} {t.sedes?.[0]?.nombre ? `· ${t.sedes[0].nombre}` : ""}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 shrink-0">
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
                          className="px-3 py-2.5 rounded-xl bg-sky-500/20 hover:bg-[#0EA5E9]/30 text-sky-400 font-bold text-xs inline-flex items-center gap-1"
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

      {/* PIE DE PÁGINA GLOBAL: Tekcellcom SOLUTIONS + COPYRIGHT 2026 */}

      <footer className="mt-auto border-t border-sky-500/20 bg-[#081426] py-8 px-4 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <p className="text-slate-300 font-bold">
              TorneosTS (<span className="text-sky-400">torneo.live</span>) · Plataforma diseñada y desarrollada por{" "}
              <span className="text-white font-black">Tekcellcom Solutions</span>.
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              © 2026 Tekcellcom Solutions. Todos los derechos reservados. Prohibida su reproducción total o parcial sin autorización.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold">
            <button onClick={() => onChangeVista("inicio")} className="hover:text-sky-400 transition">
              Inicio
            </button>
            <button onClick={() => onChangeVista("planes")} className="hover:text-sky-400 transition">
              Planes Disponibles
            </button>
            <button onClick={() => onChangeVista("contacto")} className="hover:text-sky-400 transition">
              Contáctenos
            </button>
          </div>
        </div>
      </footer>

      {/* Modal Portal de Autenticación de Organizador */}
      {showLoginOrgModal && (
        <div className="fixed inset-0 z-50 bg-[#081426]/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0C203D] border border-sky-500/25 rounded-3xl p-6 shadow-2xl space-y-4">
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
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white"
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
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white font-mono text-center text-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-black text-sm transition"
                >
                  Ingresar a Mi Panel
                </button>
              </form>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-bold text-sky-400">Selecciona el campeonato que deseas administrar:</p>
                {misTorneosLogin.map((t) => (
                  <button
                    key={t.slug}
                    onClick={() => {
                      setShowLoginOrgModal(false);
                      onOpenTournament(t.slug);
                    }}
                    className="w-full text-left p-3 rounded-xl bg-[#081426] hover:bg-slate-800 border border-sky-500/20 text-xs font-bold text-white"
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
        <div className="fixed inset-0 z-50 bg-[#081426]/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0C203D] border border-sky-500/25 rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-black text-white">Solicitar Prueba Gratis (30 Días)</h3>
                <p className="text-xs text-slate-400">
                  Límite de 1 PoC por organizador. El nombre del torneo no podrá modificarse luego de creado.
                </p>
              </div>
              <button type="button" onClick={() => setShowPocModal(false)} className="text-slate-400 hover:text-white p-1">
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
                  maxLength={45} value={formPoc.nombreTorneo}
                  onChange={(e) => setFormPoc({ ...formPoc, nombreTorneo: e.target.value.slice(0, 45) })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white"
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
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white"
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
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Disciplina Deportiva</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {Object.values(SPORTS_CATALOG).map((sp) => {
                    const activo = (formPoc.deporte || "futbol") === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() =>
                          setFormPoc({
                            ...formPoc,
                            deporte: sp.id,
                            modalidadFutbol: sp.modalidades[0]?.id || ""
                          })
                        }
                        className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                          activo
                            ? "bg-sky-500/20 border-sky-400 text-sky-300"
                            : "bg-[#081426] border-sky-500/20 text-slate-400 hover:text-white"
                        }`}
                      >
                        <span>{sp.icono}</span>
                        <span>{sp.nombre}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Modalidad</label>
                  <select
                    value={formPoc.modalidadFutbol}
                    onChange={(e) => setFormPoc({ ...formPoc, modalidadFutbol: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white text-xs"
                  >
                    {getSportMeta(formPoc.deporte || "futbol").modalidades.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Categoría</label>
                  <select
                    value={formPoc.categoria}
                    onChange={(e) => setFormPoc({ ...formPoc, categoria: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white text-xs"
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
                    className="w-full px-3 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white font-mono text-xs"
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
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Cancha Principal</label>
                  <input
                    type="text"
                    placeholder="Ej. Sintética El Campín"
                    value={formPoc.cancha}
                    onChange={(e) => setFormPoc({ ...formPoc, cancha: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#081426] border border-sky-500/20 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-sky-300 mb-1">
                  Código de Referido / Árbitro o Planillero (Opcional)
                </label>
                <input
                  type="text"
                  maxLength={12}
                  placeholder="Ej. ARB-8700 o PLN-4512"
                  value={formPoc.codigoReferido}
                  onChange={(e) =>
                    setFormPoc({
                      ...formPoc,
                      codigoReferido: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "")
                    })
                  }
                  className={`w-full px-3.5 py-2 rounded-xl bg-[#081426] border font-mono uppercase text-xs ${
                    !codRefIngresado
                      ? "border-sky-500/30 text-sky-300"
                      : aliadoVerificado
                      ? "border-emerald-400 text-emerald-300"
                      : "border-red-500 text-red-300"
                  }`}
                />
                {codRefIngresado && (
                  <p
                    className={`mt-1 text-[11px] font-bold ${
                      aliadoVerificado ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    {aliadoVerificado
                      ? `✓ Código válido: ${aliadoVerificado.nombre} (${
                          aliadoVerificado.rol === "planillero" ? "Planillero" : "Árbitro"
                        })`
                      : "✕ Código no encontrado o inactivo. Corrígelo o déjalo vacío."}
                  </p>
                )}
              </div>

              <button
                disabled={creando}
                type="submit"
                className="mt-4 w-full py-3 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-black text-sm transition disabled:opacity-50"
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
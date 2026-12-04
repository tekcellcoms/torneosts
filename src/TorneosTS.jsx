import React, { useEffect, useMemo, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, setDoc } from "firebase/firestore";
import { db, uploadMediaToCloudinary } from "./firebase";
import {
  Trophy,
  Calendar,
  Users,
  Radio,
  Megaphone,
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
  QrCode,
  Trash2,
  KeyRound,
  Shuffle,
  Edit3,
  Plus,
  ExternalLink
} from "lucide-react";
import AdAndPopupEngine from "./AdAndPopupEngine";

const DEMO_TOURNAMENT_DATA = {
  identidad: {
    nombreTorneo: "Copa Navidad · Arborizadora Baja",
    organizador: "Torneos WJ / TorneosTS",
    frase: "Banquitas Veteranos · Cancha Arborizadora Baja",
    celularContacto: "3000000000",
    colorPrimario: "#10b981",
    logoUrl: "",
    redesSociales: {
      instagram: { activa: true, url: "https://instagram.com" },
      facebook: { activa: true, url: "https://facebook.com" },
      tiktok: { activa: false, url: "" },
      youtube: { activa: true, url: "https://youtube.com" },
      x_twitter: { activa: false, url: "" },
      kick_twitch: { activa: false, url: "" }
    },
    patrocinadores: []
  },
  ciudad: "Bogotá",
  sedes: [
    {
      id: "sede_arb",
      nombre: "Cancha Arborizadora Baja",
      direccion: "Ciudad Bolívar, Bogotá",
      mapsUrl: "https://maps.google.com/?q=Arborizadora+Baja+Bogota",
      wazeUrl: "https://waze.com/ul?q=Arborizadora+Baja+Bogota"
    }
  ],
  inscripcionesAbiertas: false,
  valorInscripcion: "$350.000",
  pinAdmin: "2026",
  configuracionDeportiva: {
    modalidadFutbol: "banquitas",
    categoria: "master",
    rama: "Masculino",
    edadLimite: 35,
    excepcionesEdad: "Máximo 2 refuerzos menores de 35 años (mínimo 30 años)"
  },
  reglasJuego: {
    puntosVictoria: 3,
    puntosEmpate: 1,
    penaltisEnEmpate: true,
    puntosExtraPenaltis: 1,
    cobroTarjetasHabilitado: true,
    tarifasTesoreria: {
      valorInscripcion: 350000,
      valorArbitraje: 35000,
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
    modo: "activo_plan",
    estado: "activo",
    fechaInicio: "2026-12-01T00:00:00Z",
    fechaVencimiento: "2027-12-01T00:00:00Z",
    diasPruebaTotal: 30,
    maxEquiposPorTorneo: 64
  },
  transmisionEnVivo: {
    activa: false,
    plataforma: "youtube",
    urlTransmision: "",
    tituloTransmision: "Jornada Dominical en Vivo · Arborizadora Baja"
  },
  comunicados: [
    {
      id: "com_demo_1",
      categoria: "Fecha Especial",
      titulo: "Cierre de Fase de Grupos y Sorteo de Llaves",
      descripcion:
        "Clasifican los 6 primeros de cada grupo a Primera Ronda (Ida y Vuelta). Presentarse 20 minutos antes con documento original o carné digital QR.",
      fechaEvento: "2026-12-14",
      destacado: true
    }
  ],
  equipos: [
    { id: "eq_a1", nombre: "Foráneos", grupo: "A", delegado: "Carlos M.", telefono: "3001112233", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] },
    { id: "eq_a2", nombre: "La Recocha", grupo: "A", delegado: "Andrés P.", telefono: "3001112234", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] },
    { id: "eq_a3", nombre: "Evolución", grupo: "A", delegado: "Luis R.", telefono: "3001112235", escudoUrl: "", abonoInscripcion: 300000, deudaPendiente: 50000, jugadores: [] },
    { id: "eq_a4", nombre: "Los de Lain", grupo: "A", delegado: "Jorge L.", telefono: "3001112236", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] },
    { id: "eq_a5", nombre: "Azafatas Club Venecia", grupo: "A", delegado: "Diego V.", telefono: "3001112237", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] },
    { id: "eq_a6", nombre: "Importaciones Fénix", grupo: "A", delegado: "Julián F.", telefono: "3001112238", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] },
    { id: "eq_a7", nombre: "Juventus FC", grupo: "A", delegado: "Fabián J.", telefono: "3001112239", escudoUrl: "", abonoInscripcion: 250000, deudaPendiente: 100000, jugadores: [] },
    { id: "eq_a8", nombre: "Los Z FC", grupo: "A", delegado: "Camilo Z.", telefono: "3001112240", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b1", nombre: "Angel Lujos", grupo: "B", delegado: "Ángel G.", telefono: "3002223341", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b2", nombre: "La Suprema G E R-Y", grupo: "B", delegado: "Wilson S.", telefono: "3002223342", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b3", nombre: "Q Antico", grupo: "B", delegado: "Héctor Q.", telefono: "3002223343", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b4", nombre: "Bremen", grupo: "B", delegado: "Óscar B.", telefono: "3002223344", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b5", nombre: "Yellows Cars", grupo: "B", delegado: "Mauricio Y.", telefono: "3002223345", escudoUrl: "", abonoInscripcion: 300000, deudaPendiente: 50000, jugadores: [] },
    { id: "eq_b6", nombre: "Combo de Carlos", grupo: "B", delegado: "Carlos C.", telefono: "3002223346", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b7", nombre: "Combo de Jhon's", grupo: "B", delegado: "Jhon H.", telefono: "3002223347", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b8", nombre: "La Concordia", grupo: "B", delegado: "Edwin K.", telefono: "3002223348", escudoUrl: "", abonoInscripcion: 350000, deudaPendiente: 0, jugadores: [] }
  ],
  partidos: [
    { id: "p_1", jornada: "Fecha 1", grupo: "A", fecha: "2026-11-15", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_a1", visitanteId: "eq_a2", golesLocal: 4, golesVisitante: 2, ganadorPenaltisId: "", estado: "jugado" },
    { id: "p_2", jornada: "Fecha 1", grupo: "A", fecha: "2026-11-15", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a3", visitanteId: "eq_a4", golesLocal: 3, golesVisitante: 3, ganadorPenaltisId: "eq_a3", estado: "jugado" },
    { id: "p_3", jornada: "Fecha 1", grupo: "B", fecha: "2026-11-15", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_b1", visitanteId: "eq_b2", golesLocal: 2, golesVisitante: 1, ganadorPenaltisId: "", estado: "jugado" },
    { id: "p_4", jornada: "Fecha 1", grupo: "B", fecha: "2026-11-15", hora: "21:40", cancha: "Cancha Arborizadora Baja", localId: "eq_b3", visitanteId: "eq_b4", golesLocal: 1, golesVisitante: 1, ganadorPenaltisId: "eq_b4", estado: "jugado" },
    { id: "p_5", jornada: "Fecha 2", grupo: "A", fecha: "2026-12-06", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_a5", visitanteId: "eq_a6", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "p_6", jornada: "Fecha 2", grupo: "B", fecha: "2026-12-06", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_b5", visitanteId: "eq_b6", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" }
  ]
};

const getEmbedUrl = (url) => {
  if (!url) return "";
  if (url.includes("youtube.com/watch?v=")) {
    const id = url.split("v=")[1]?.split("&")[0];
    return `https://www.youtube.com/embed/${id}?autoplay=0`;
  }
  if (url.includes("youtu.be/")) {
    const id = url.split("youtu.be/")[1]?.split("?")[0];
    return `https://www.youtube.com/embed/${id}?autoplay=0`;
  }
  if (url.includes("facebook.com")) {
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`;
  }
  return url;
};

const generarPinAleatorio = () => String(Math.floor(1000 + Math.random() * 9000));

export default function TorneosTS({
  initialSlug = "copa-navidad-arborizadora",
  initialEquipoId = null,
  isMasterAdmin = false,
  onBackToPortal
}) {
  const [torneo, setTorneo] = useState(null);
  const [todosTorneos, setTodosTorneos] = useState([]);
  const [organizadores, setOrganizadores] = useState([]);
  const [masterTab, setMasterTab] = useState("torneos");
  const [editTorneoMaster, setEditTorneoMaster] = useState(null);
  const [editOrgForm, setEditOrgForm] = useState({
    id: "",
    nombre: "",
    club: "",
    celular: "",
    correo: "",
    pinMaestro: generarPinAleatorio(),
    maxTorneos: 3,
    maxEquipos: 32,
    estado: "activo"
  });

  const [tab, setTab] = useState("jornadas");
  const [isAdmin, setIsAdmin] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [showPinModal, setShowPinModal] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [filtroJornada, setFiltroJornada] = useState("todas");
  const [fechasSugeridas, setFechasSugeridas] = useState([]);
  const [rondaSiguienteForm, setRondaSiguienteForm] = useState({
    nombreRonda: "Cuartos de Final",
    idaYVuelta: false,
    clasificadosPorGrupo: 4
  });

  const [nuevoEquipo, setNuevoEquipo] = useState({ nombre: "", grupo: "A", delegado: "", telefono: "" });
  const [movimientoTesoreriaForm, setMovimientoTesoreriaForm] = useState({
    equipoId: "",
    concepto: "anticipo_inscripcion",
    monto: "",
    medioPago: "Efectivo",
    nota: ""
  });
  const [nuevoPartido, setNuevoPartido] = useState({
    jornada: "Fecha 3",
    grupo: "A",
    fecha: "2026-12-13",
    hora: "19:30",
    cancha: "Cancha Principal",
    localId: "",
    visitanteId: ""
  });
  const [marcadorModal, setMarcadorModal] = useState(null);
  const [nuevoComunicado, setNuevoComunicado] = useState({
    categoria: "Fecha Especial",
    titulo: "",
    descripcion: "",
    fechaEvento: ""
  });
  const [jugadorForm, setJugadorForm] = useState({
    equipoId: initialEquipoId || "",
    nombre: "",
    documento: "",
    eps: "",
    celular: "",
    dorsal: "",
    fotoUrl: ""
  });

  const [popupForm, setPopupForm] = useState({
    titulo: "",
    mensaje: "",
    textoBoton: "Ver Información",
    urlDestino: "",
    destino: "todos_los_torneos",
    frecuencia: "una_vez_por_sesion"
  });
  const [adForm, setAdForm] = useState({
    anunciante: "",
    formato: "banner_horizontal",
    tituloArticulo: "",
    urlDestino: "",
    imagenUrl: "",
    modalidad: "todas",
    categoria: "todas"
  });

  useEffect(() => {
    const savedAuth = sessionStorage.getItem(`torneosts_auth_${initialSlug}`);
    if (savedAuth === "true") setIsAdmin(true);

    const ref = doc(db, "tournaments", initialSlug);
    const unsub = onSnapshot(ref, async (snap) => {
      if (snap.exists()) {
        setTorneo({ slug: snap.id, ...snap.data() });
      } else if (initialSlug === "copa-navidad-arborizadora") {
        await setDoc(ref, DEMO_TOURNAMENT_DATA);
        setTorneo({ slug: initialSlug, ...DEMO_TOURNAMENT_DATA });
      } else {
        setTorneo({
          slug: initialSlug,
          ...DEMO_TOURNAMENT_DATA,
          identidad: { ...DEMO_TOURNAMENT_DATA.identidad, nombreTorneo: initialSlug }
        });
      }
    });

    let unsubAll = () => {};
    let unsubOrgs = () => {};
    if (isMasterAdmin) {
      unsubAll = onSnapshot(collection(db, "tournaments"), (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ slug: d.id, ...d.data() }));
        setTodosTorneos(list);
      });
      unsubOrgs = onSnapshot(collection(db, "organizers"), (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        setOrganizadores(list);
      });
    }

    return () => {
      unsub();
      unsubAll();
      unsubOrgs();
    };
  }, [initialSlug, isMasterAdmin]);

  const tablasPorGrupo = useMemo(() => {
    if (!torneo) return {};
    const stats = {};
    (torneo.equipos || []).forEach((eq) => {
      stats[eq.id] = {
        ...eq,
        pj: 0, pg: 0, pe: 0, pp: 0, pgp: 0, ppp: 0, gf: 0, gc: 0, dg: 0, pts: 0
      };
    });

    const ptsVic = torneo.reglasJuego?.puntosVictoria ?? 3;
    const ptsEmp = torneo.reglasJuego?.puntosEmpate ?? 1;
    const usaPen = torneo.reglasJuego?.penaltisEnEmpate ?? false;
    const ptsExtra = torneo.reglasJuego?.puntosExtraPenaltis ?? 1;

    (torneo.partidos || [])
      .filter((p) => p.estado === "jugado" && p.golesLocal !== null && p.golesVisitante !== null)
      .forEach((p) => {
        const loc = stats[p.localId];
        const vis = stats[p.visitanteId];
        if (!loc || !vis) return;

        const gl = Number(p.golesLocal);
        const gv = Number(p.golesVisitante);
        loc.pj += 1;
        vis.pj += 1;
        loc.gf += gl;
        loc.gc += gv;
        vis.gf += gv;
        vis.gc += gl;

        if (gl > gv) {
          loc.pg += 1;
          loc.pts += ptsVic;
          vis.pp += 1;
        } else if (gv > gl) {
          vis.pg += 1;
          vis.pts += ptsVic;
          loc.pp += 1;
        } else {
          loc.pe += 1;
          vis.pe += 1;
          loc.pts += ptsEmp;
          vis.pts += ptsEmp;
          if (usaPen && p.ganadorPenaltisId) {
            if (p.ganadorPenaltisId === loc.id) {
              loc.pgp += 1;
              loc.pts += ptsExtra;
              vis.ppp += 1;
            } else if (p.ganadorPenaltisId === vis.id) {
              vis.pgp += 1;
              vis.pts += ptsExtra;
              loc.ppp += 1;
            }
          }
        }
      });

    Object.values(stats).forEach((s) => {
      s.dg = s.gf - s.gc;
    });

    const agrupado = {};
    Object.values(stats).forEach((s) => {
      const g = s.grupo || "General";
      if (!agrupado[g]) agrupado[g] = [];
      agrupado[g].push(s);
    });

    Object.keys(agrupado).forEach((g) => {
      agrupado[g].sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf);
    });

    return agrupado;
  }, [torneo]);

  const teamMap = useMemo(() => {
    const map = {};
    (torneo?.equipos || []).forEach((e) => {
      map[e.id] = e;
    });
    return map;
  }, [torneo]);

  const jornadasUnicas = useMemo(() => {
    const setJ = new Set();
    (torneo?.partidos || []).forEach((p) => {
      if (p.jornada) setJ.add(p.jornada);
    });
    return Array.from(setJ);
  }, [torneo]);

  const partidosFiltrados = useMemo(() => {
    const all = torneo?.partidos || [];
    if (filtroJornada === "todas") return all;
    if (filtroJornada === "jugados") return all.filter((p) => p.estado === "jugado");
    if (filtroJornada === "pendientes") return all.filter((p) => p.estado !== "jugado");
    return all.filter((p) => p.jornada === filtroJornada);
  }, [torneo, filtroJornada]);

  const guardarTorneo = async (updated) => {
    const { slug, ...payload } = updated;
    setTorneo(updated);
    try {
      await setDoc(doc(db, "tournaments", initialSlug), payload);
    } catch (e) {
      alert("Error guardando cambios: " + e.message);
    }
  };

  // =========================================================================
  // CONSOLA MASTER SAAS (?admin=master) — CONTROL TOTAL DE TORNEOS, ADMINS Y PINS
  // =========================================================================
  if (isMasterAdmin) {
    const abrirNuevoTorneoMaster = () => {
      setEditTorneoMaster({
        esNuevo: true,
        slug: "",
        identidad: {
          nombreTorneo: "",
          organizador: "",
          frase: "Torneo oficial en tiempo real",
          celularContacto: "",
          colorPrimario: "#10b981",
          logoUrl: "",
          redesSociales: DEMO_TOURNAMENT_DATA.identidad.redesSociales,
          patrocinadores: []
        },
        ciudad: "Bogotá",
        sedes: [{ id: "sede_1", nombre: "Cancha Principal", direccion: "Bogotá", mapsUrl: "", wazeUrl: "" }],
        inscripcionesAbiertas: true,
        valorInscripcion: "$350.000",
        pinAdmin: generarPinAleatorio(),
        configuracionDeportiva: {
          modalidadFutbol: "banquitas",
          categoria: "unica",
          rama: "Masculino",
          edadLimite: null,
          excepcionesEdad: ""
        },
        reglasJuego: {
          puntosVictoria: 3,
          puntosEmpate: 1,
          penaltisEnEmpate: false,
          puntosExtraPenaltis: 1,
          modulosActivos: {
            tesoreria: true,
            estadisticasPro: true,
            planillasBlindadas: true,
            carneDigitalQR: true
          }
        },
        suscripcion: {
          modo: "prueba_concepto",
          estado: "activo",
          fechaInicio: new Date().toISOString(),
          fechaVencimiento: new Date(Date.now() + 30 * 86400000).toISOString(),
          diasPruebaTotal: 30,
          maxEquiposPorTorneo: 16
        },
        transmisionEnVivo: { activa: false, plataforma: "youtube", urlTransmision: "", tituloTransmision: "" },
        comunicados: [],
        equipos: [],
        partidos: []
      });
    };

    const handleGuardarTorneoMaster = async (e) => {
      e.preventDefault();
      if (!editTorneoMaster?.identidad?.nombreTorneo) return;
      const slugFinal = editTorneoMaster.esNuevo
        ? (editTorneoMaster.slug || editTorneoMaster.identidad.nombreTorneo)
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "")
        : editTorneoMaster.slug;

      if (!slugFinal) {
        alert("Ingresa un identificador (slug) válido para el enlace del torneo.");
        return;
      }

      const { esNuevo, slug, ...payload } = editTorneoMaster;
      await setDoc(doc(db, "tournaments", slugFinal), payload, { merge: true });
      setEditTorneoMaster(null);
      alert(`Torneo "${payload.identidad.nombreTorneo}" guardado. PIN de acceso: ${payload.pinAdmin}`);
    };

    const handleActualizarPinRapido = async (slugTorneo, nuevoPin) => {
      if (!nuevoPin || !nuevoPin.trim()) return;
      await setDoc(doc(db, "tournaments", slugTorneo), { pinAdmin: nuevoPin.trim() }, { merge: true });
    };

    const handleGuardarOrganizador = async (e) => {
      e.preventDefault();
      if (!editOrgForm.nombre.trim()) return;
      const orgId = editOrgForm.id || `org_${Date.now()}`;
      await setDoc(
        doc(db, "organizers", orgId),
        {
          nombre: editOrgForm.nombre.trim(),
          club: editOrgForm.club.trim(),
          celular: editOrgForm.celular.trim(),
          correo: editOrgForm.correo.trim(),
          pinMaestro: editOrgForm.pinMaestro.trim() || generarPinAleatorio(),
          maxTorneos: Number(editOrgForm.maxTorneos) || 3,
          maxEquipos: Number(editOrgForm.maxEquipos) || 32,
          estado: editOrgForm.estado
        },
        { merge: true }
      );
      setEditOrgForm({
        id: "",
        nombre: "",
        club: "",
        celular: "",
        correo: "",
        pinMaestro: generarPinAleatorio(),
        maxTorneos: 3,
        maxEquipos: 32,
        estado: "activo"
      });
      alert("Organizador guardado en la base maestra.");
    };

    const handleGuardarPopup = async (e) => {
      e.preventDefault();
      if (!popupForm.titulo) return;
      const nuevo = {
        id: `popup_${Date.now()}`,
        activo: true,
        titulo: popupForm.titulo,
        mensaje: popupForm.mensaje,
        textoBoton: popupForm.textoBoton,
        urlDestino: popupForm.urlDestino,
        segmentacion: { destino: popupForm.destino, torneosSlugs: [] },
        comportamiento: { frecuencia: popupForm.frecuencia, retrasoSegundos: 2, modoNoIntrusivoEnVivo: true }
      };
      await setDoc(doc(db, "configuracion_web", "popups"), { lista: [nuevo] }, { merge: true });
      alert("Pop-up publicado en tiempo real en torneo.live");
      setPopupForm({ ...popupForm, titulo: "", mensaje: "" });
    };

    const handleGuardarAd = async (e) => {
      e.preventDefault();
      if (!adForm.anunciante) return;
      const nuevaCampana = {
        id: `ad_${Date.now()}`,
        anunciante: adForm.anunciante,
        formato: adForm.formato,
        tituloArticulo: adForm.tituloArticulo,
        urlDestino: adForm.urlDestino,
        imagenUrl: adForm.imagenUrl,
        segmentacion: { modalidades: [adForm.modalidad], categorias: [adForm.categoria] },
        activa: true
      };
      await setDoc(doc(db, "configuracion_web", "publicidad"), { campanas: [nuevaCampana] }, { merge: true });
      alert("Campaña publicitaria publicada (respetando tope visual <= 20%)");
      setAdForm({ ...adForm, anunciante: "", tituloArticulo: "", imagenUrl: "" });
    };

    return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-amber-400">
              Consola Maestra SaaS · tekcellcoms@gmail.com
            </span>
            <h1 className="text-2xl font-black text-white">Super Admin · TorneosTS (torneo.live)</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={abrirNuevoTorneoMaster}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-black text-slate-950 inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Crear Torneo Manual
            </button>
            <button
              onClick={onBackToPortal}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
            >
              ← Volver a torneo.live
            </button>
          </div>
        </div>

        {/* Pestañas internas del Master Admin */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "torneos", label: `Torneos y PINs (${todosTorneos.length})` },
            { id: "organizadores", label: `Organizadores / Clientes (${organizadores.length})` },
            { id: "marketing", label: "Pop-ups y Pauta Publicitaria" }
          ].map((tItem) => (
            <button
              key={tItem.id}
              onClick={() => setMasterTab(tItem.id)}
              className={`px-4 py-2 rounded-xl text-xs font-black transition ${
                masterTab === tItem.id
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
              }`}
            >
              {tItem.label}
            </button>
          ))}
        </div>

        {/* SECCIÓN 1: GESTIÓN TOTAL DE TORNEOS Y PINS */}
        {masterTab === "torneos" && (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold text-white">
                Control Maestro de Campeonatos, Módulos y Códigos PIN
              </h2>
              <span className="text-xs text-slate-400">
                Haz clic en el PIN o en 🎲 para cambiar/generar clave al instante
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5">Torneo / Enlace</th>
                    <th className="py-2.5">Organizador / Contacto</th>
                    <th className="py-2.5">PIN Acceso Admin</th>
                    <th className="py-2.5">Suscripción / Cupo</th>
                    <th className="py-2.5">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {todosTorneos.map((t) => (
                    <tr key={t.slug}>
                      <td className="py-3 font-bold text-white">
                        {t.identidad?.nombreTorneo}
                        <span className="block text-[11px] text-emerald-400 font-mono">?torneo={t.slug}</span>
                      </td>
                      <td className="py-3 text-slate-300">
                        <span className="font-semibold block">{t.identidad?.organizador}</span>
                        <span className="text-slate-400">{t.identidad?.celularContacto || "Sin celular"}</span>
                      </td>
                      <td className="py-3">
                        <div className="inline-flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1">
                          <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                          <span className="font-mono font-black text-amber-300 text-sm">
                            {t.pinAdmin || "2026"}
                          </span>
                          <button
                            type="button"
                            title="Generar nuevo PIN aleatorio"
                            onClick={() => handleActualizarPinRapido(t.slug, generarPinAleatorio())}
                            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                          >
                            <Shuffle className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            title="Escribir PIN personalizado"
                            onClick={() => {
                              const nuevo = prompt(`Nuevo PIN para "${t.identidad?.nombreTorneo}":`, t.pinAdmin || "2026");
                              if (nuevo) handleActualizarPinRapido(t.slug, nuevo);
                            }}
                            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            t.suscripcion?.estado === "suspendido"
                              ? "bg-red-500/15 text-red-400"
                              : "bg-emerald-500/15 text-emerald-400"
                          }`}
                        >
                          {t.suscripcion?.modo || "activo"} · {t.suscripcion?.estado || "activo"}
                        </span>
                        <span className="block font-mono text-[11px] text-slate-300 mt-1">
                          Equipos: {t.equipos?.length || 0} / {t.suscripcion?.maxEquiposPorTorneo || 16}
                        </span>
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            onClick={() => setEditTorneoMaster({ esNuevo: false, ...t })}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 font-bold hover:bg-amber-500/30 inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3 h-3" /> Editar Todo
                          </button>
                          <button
                            onClick={() => {
                              sessionStorage.setItem(`torneosts_auth_${t.slug}`, "true");
                              window.open(`/?torneo=${t.slug}`, "_blank");
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 font-bold hover:bg-cyan-500/30 inline-flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" /> Abrir Admin
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm(`¿Seguro deseas eliminar el torneo "${t.identidad?.nombreTorneo}"?`)) {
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
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SECCIÓN 2: GESTIÓN DE ORGANIZADORES / CLIENTES */}
        {masterTab === "organizadores" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleGuardarOrganizador}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3 text-xs"
            >
              <h3 className="font-extrabold text-white text-sm">
                {editOrgForm.id ? "Editar Organizador" : "+ Agregar / Registrar Organizador"}
              </h3>
              <input
                type="text"
                required
                placeholder="Nombre completo del organizador *"
                value={editOrgForm.nombre}
                onChange={(e) => setEditOrgForm({ ...editOrgForm, nombre: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
              <input
                type="text"
                placeholder="Club, cancha o empresa"
                value={editOrgForm.club}
                onChange={(e) => setEditOrgForm({ ...editOrgForm, club: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="tel"
                  placeholder="Celular WhatsApp"
                  value={editOrgForm.celular}
                  onChange={(e) => setEditOrgForm({ ...editOrgForm, celular: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
                <input
                  type="email"
                  placeholder="Correo electrónico"
                  value={editOrgForm.correo}
                  onChange={(e) => setEditOrgForm({ ...editOrgForm, correo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">PIN Maestro</label>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      value={editOrgForm.pinMaestro}
                      onChange={(e) => setEditOrgForm({ ...editOrgForm, pinMaestro: e.target.value })}
                      className="w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 font-mono font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => setEditOrgForm({ ...editOrgForm, pinMaestro: generarPinAleatorio() })}
                      className="px-2 rounded-xl bg-slate-800 text-slate-200"
                    >
                      🎲
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Max Torneos</label>
                  <select
                    value={editOrgForm.maxTorneos}
                    onChange={(e) => setEditOrgForm({ ...editOrgForm, maxTorneos: Number(e.target.value) })}
                    className="w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value={1}>1 (PoC)</option>
                    <option value={3}>Hasta 3</option>
                    <option value={6}>3 a 6</option>
                    <option value={999}>+6 (Ilim.)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Max Equipos</label>
                  <select
                    value={editOrgForm.maxEquipos}
                    onChange={(e) => setEditOrgForm({ ...editOrgForm, maxEquipos: Number(e.target.value) })}
                    className="w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value={16}>16 (PoC)</option>
                    <option value={32}>Hasta 32</option>
                    <option value={64}>Hasta 64</option>
                    <option value={999}>+64</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black">
                {editOrgForm.id ? "Guardar Cambios" : "Guardar Organizador"}
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <h3 className="font-extrabold text-white text-sm mb-3">Organizadores Registrados</h3>
              {organizadores.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Aún no hay organizadores en el directorio. Agrega el primero desde el formulario izquierdo.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2">Organizador / Club</th>
                        <th className="py-2">Contacto</th>
                        <th className="py-2">PIN Maestro</th>
                        <th className="py-2">Capacidad Plan</th>
                        <th className="py-2">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {organizadores.map((org) => (
                        <tr key={org.id}>
                          <td className="py-2.5 font-bold text-white">
                            {org.nombre}
                            <span className="block text-[11px] text-slate-400 font-normal">{org.club}</span>
                          </td>
                          <td className="py-2.5 text-slate-300">
                            {org.celular}
                            <span className="block text-[11px] text-slate-400">{org.correo}</span>
                          </td>
                          <td className="py-2.5 font-mono font-black text-amber-300">{org.pinMaestro}</td>
                          <td className="py-2.5 text-slate-300">
                            {org.maxTorneos === 999 ? "+6" : org.maxTorneos} torneos ·{" "}
                            {org.maxEquipos === 999 ? "+64" : org.maxEquipos} eq.
                          </td>
                          <td className="py-2.5 flex gap-2">
                            <button
                              onClick={() => setEditOrgForm(org)}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-bold"
                            >
                              Editar
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm(`¿Eliminar organizador ${org.nombre}?`)) {
                                  await deleteDoc(doc(db, "organizers", org.id));
                                }
                              }}
                              className="p-1 rounded-lg bg-red-500/10 text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECCIÓN 3: POP-UPS Y PAUTA PUBLICITARIA */}
        {masterTab === "marketing" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form onSubmit={handleGuardarPopup} className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <h3 className="font-extrabold text-white text-base">Lanzar Pop-up Dinámico en Tiempo Real</h3>
              <input
                type="text"
                required
                placeholder="Título del Pop-up"
                value={popupForm.titulo}
                onChange={(e) => setPopupForm({ ...popupForm, titulo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
              <textarea
                required
                placeholder="Mensaje del aviso..."
                value={popupForm.mensaje}
                onChange={(e) => setPopupForm({ ...popupForm, mensaje: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={popupForm.destino}
                  onChange={(e) => setPopupForm({ ...popupForm, destino: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                >
                  <option value="portada">Solo Portada (torneo.live)</option>
                  <option value="todos_los_torneos">Todos los Torneos</option>
                </select>
                <input
                  type="text"
                  placeholder="Enlace destino (https://...)"
                  value={popupForm.urlDestino}
                  onChange={(e) => setPopupForm({ ...popupForm, urlDestino: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs">
                Publicar Pop-up Ahora
              </button>
            </form>

            <form onSubmit={handleGuardarAd} className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <h3 className="font-extrabold text-white text-base">Publicar Banner Segmentado (Tope ≤ 20%)</h3>
              <input
                type="text"
                required
                placeholder="Nombre del Anunciante"
                value={adForm.anunciante}
                onChange={(e) => setAdForm({ ...adForm, anunciante: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Texto promocional corto"
                value={adForm.tituloArticulo}
                onChange={(e) => setAdForm({ ...adForm, tituloArticulo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={adForm.formato}
                  onChange={(e) => setAdForm({ ...adForm, formato: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                >
                  <option value="banner_horizontal">Banner Horizontal</option>
                  <option value="banner_vertical">Banner Vertical (Lateral)</option>
                </select>
                <input
                  type="text"
                  placeholder="Enlace WhatsApp o Web"
                  value={adForm.urlDestino}
                  onChange={(e) => setAdForm({ ...adForm, urlDestino: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <label className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-950 border border-dashed border-slate-700 text-xs text-slate-300 cursor-pointer">
                <Upload className="w-4 h-4 text-emerald-400" />
                {uploading ? "Subiendo a Cloudinary..." : "Subir Banner a Cloudinary"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    if (!e.target.files?.[0]) return;
                    setUploading(true);
                    try {
                      const url = await uploadMediaToCloudinary(e.target.files[0], "torneosts/publicidad", "banner");
                      setAdForm({ ...adForm, imagenUrl: url });
                    } finally {
                      setUploading(false);
                    }
                  }}
                />
              </label>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">
                Activar Pauta Segmentada
              </button>
            </form>
          </div>
        )}

        {/* MODAL DE EDICIÓN / CREACIÓN COMPLETA DE TORNEO DESDE MASTER ADMIN */}
        {editTorneoMaster && (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <form
              onSubmit={handleGuardarTorneoMaster}
              className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-3xl p-6 space-y-4 text-xs my-8"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-black text-white">
                  {editTorneoMaster.esNuevo ? "Crear Nuevo Torneo Manualmente" : `Editar Torneo: ${editTorneoMaster.slug}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditTorneoMaster(null)}
                  className="text-slate-400 hover:text-white font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Nombre del Torneo *</label>
                  <input
                    required
                    type="text"
                    value={editTorneoMaster.identidad?.nombreTorneo || ""}
                    onChange={(e) =>
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        identidad: { ...editTorneoMaster.identidad, nombreTorneo: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Identificador URL (slug) *</label>
                  <input
                    required
                    disabled={!editTorneoMaster.esNuevo}
                    type="text"
                    placeholder="ej. copa-relampago-2026"
                    value={editTorneoMaster.slug || ""}
                    onChange={(e) => setEditTorneoMaster({ ...editTorneoMaster, slug: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-mono disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Nombre del Organizador *</label>
                  <input
                    required
                    type="text"
                    value={editTorneoMaster.identidad?.organizador || ""}
                    onChange={(e) =>
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        identidad: { ...editTorneoMaster.identidad, organizador: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Celular WhatsApp Organizador</label>
                  <input
                    type="tel"
                    value={editTorneoMaster.identidad?.celularContacto || ""}
                    onChange={(e) =>
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        identidad: { ...editTorneoMaster.identidad, celularContacto: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">PIN de Acceso Organizador *</label>
                  <div className="flex gap-1.5">
                    <input
                      required
                      type="text"
                      value={editTorneoMaster.pinAdmin || ""}
                      onChange={(e) => setEditTorneoMaster({ ...editTorneoMaster, pinAdmin: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 font-mono font-black"
                    />
                    <button
                      type="button"
                      onClick={() => setEditTorneoMaster({ ...editTorneoMaster, pinAdmin: generarPinAleatorio() })}
                      className="px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold"
                    >
                      🎲 Generar
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Modalidad Deportiva</label>
                  <select
                    value={editTorneoMaster.configuracionDeportiva?.modalidadFutbol || "banquitas"}
                    onChange={(e) =>
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        configuracionDeportiva: {
                          ...editTorneoMaster.configuracionDeportiva,
                          modalidadFutbol: e.target.value
                        }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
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
                  <label className="block text-slate-400 mb-1">Modo y Estado Suscripción SaaS</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={editTorneoMaster.suscripcion?.modo || "prueba_concepto"}
                      onChange={(e) =>
                        setEditTorneoMaster({
                          ...editTorneoMaster,
                          suscripcion: { ...editTorneoMaster.suscripcion, modo: e.target.value }
                        })
                      }
                      className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="prueba_concepto">Prueba 30 días</option>
                      <option value="plan_pago">Plan Pago</option>
                    </select>
                    <select
                      value={editTorneoMaster.suscripcion?.estado || "activo"}
                      onChange={(e) =>
                        setEditTorneoMaster({
                          ...editTorneoMaster,
                          suscripcion: { ...editTorneoMaster.suscripcion, estado: e.target.value }
                        })
                      }
                      className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="activo">Activo</option>
                      <option value="suspendido">Suspendido</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Tope Máximo de Equipos</label>
                  <select
                    value={editTorneoMaster.suscripcion?.maxEquiposPorTorneo || 16}
                    onChange={(e) =>
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        suscripcion: {
                          ...editTorneoMaster.suscripcion,
                          maxEquiposPorTorneo: Number(e.target.value)
                        }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  >
                    <option value={16}>16 equipos (PoC Base)</option>
                    <option value={32}>32 equipos</option>
                    <option value={64}>64 equipos</option>
                    <option value={999}>Ilimitado (+64)</option>
                  </select>
                </div>
              </div>

              {/* Encendido/Apagado de Módulos Contratados */}
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <p className="font-black text-slate-300">Módulos Habilitados para este Cliente:</p>
                <div className="flex flex-wrap gap-4">
                  {[
                    { key: "tesoreria", label: "Tesorería y Pagos" },
                    { key: "estadisticasPro", label: "Estadísticas Pro" },
                    { key: "planillasBlindadas", label: "Planillas EPS" },
                    { key: "carneDigitalQR", label: "Carné Digital QR" }
                  ].map((mod) => (
                    <label key={mod.key} className="flex items-center gap-2 text-slate-200 font-bold">
                      <input
                        type="checkbox"
                        checked={Boolean(editTorneoMaster.reglasJuego?.modulosActivos?.[mod.key])}
                        onChange={(e) =>
                          setEditTorneoMaster({
                            ...editTorneoMaster,
                            reglasJuego: {
                              ...editTorneoMaster.reglasJuego,
                              modulosActivos: {
                                ...editTorneoMaster.reglasJuego?.modulosActivos,
                                [mod.key]: e.target.checked
                              }
                            }
                          })
                        }
                      />
                      {mod.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTorneoMaster(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black">
                  Guardar Cambios en Tiempo Real
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (!torneo) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">
        Cargando campeonato en tiempo real...
      </div>
    );
  }

  const handleLoginPin = (e) => {
    e.preventDefault();
    if (pinInput === (torneo.pinAdmin || "2026")) {
      setIsAdmin(true);
      sessionStorage.setItem(`torneosts_auth_${initialSlug}`, "true");
      setShowPinModal(false);
      setPinInput("");
    } else {
      alert("PIN incorrecto");
    }
  };

  const handleCopiarWhatsapp = () => {
    const grupos = Object.keys(tablasPorGrupo);
    let texto = `🏆 *${torneo.identidad?.nombreTorneo}*\n`;
    grupos.forEach((g) => {
      texto += `\n📊 *GRUPO ${g}*\n`;
      (tablasPorGrupo[g] || []).forEach((eq, idx) => {
        texto += `${idx + 1}. ${eq.nombre} — *${eq.pts} pts* (PJ:${eq.pj} DG:${eq.dg})\n`;
      });
    });
    texto += `\n📲 En vivo: https://torneo.live/?torneo=${initialSlug}`;
    navigator.clipboard?.writeText(texto);
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 2500);
  };

  const buscarAntecedentes = (aId, bId, excludeId = null) => {
    if (!aId || !bId || aId === bId) return [];
    return (torneo.partidos || []).filter((p) => {
      if (excludeId && p.id === excludeId) return false;
      return (p.localId === aId && p.visitanteId === bId) || (p.localId === bId && p.visitanteId === aId);
    });
  };

  const generarFechasSugeridas = () => {
    const partidosAll = torneo.partidos || [];
    const equiposAll = torneo.equipos || [];
    const gruposMap = {};
    equiposAll.forEach((eq) => {
      const g = eq.grupo || "General";
      if (!gruposMap[g]) gruposMap[g] = [];
      gruposMap[g].push(eq);
    });

    const paresExistentes = new Set();
    partidosAll.forEach((p) => {
      const key = [p.localId, p.visitanteId].sort().join("_");
      paresExistentes.add(key);
    });

    const faltantes = [];
    Object.entries(gruposMap).forEach(([g, lista]) => {
      for (let i = 0; i < lista.length; i++) {
        for (let j = i + 1; j < lista.length; j++) {
          const a = lista[i];
          const b = lista[j];
          const key = [a.id, b.id].sort().join("_");
          if (!paresExistentes.has(key)) {
            faltantes.push({ grupo: g, localId: a.id, visitanteId: b.id });
            paresExistentes.add(key);
          }
        }
      }
    });

    if (faltantes.length === 0) {
      alert("No hay cruces pendientes por sugerir en los grupos actuales.");
      return;
    }

    const maxNumFecha = jornadasUnicas.reduce((max, j) => {
      const m = j.match(/\d+/);
      return m ? Math.max(max, Number(m[0])) : max;
    }, 0);

    const porPartidoTurno = 4;
    const turnos = ["19:20", "20:10", "21:00", "21:40"];
    const baseDate = new Date();
    const sedeDef = torneo.sedes?.[0]?.nombre || "Cancha Principal";

    const sugeridos = faltantes.map((item, idx) => {
      const bloqueIdx = Math.floor(idx / porPartidoTurno);
      const slotIdx = idx % porPartidoTurno;
      const fechaObj = new Date(baseDate.getTime() + (bloqueIdx + 1) * 7 * 86400000);
      return {
        id: `sug_${Date.now()}_${idx}`,
        jornada: `Fecha ${maxNumFecha + bloqueIdx + 1} (Sugerida)`,
        jornadaOficial: `Fecha ${maxNumFecha + bloqueIdx + 1}`,
        grupo: item.grupo,
        fecha: fechaObj.toISOString().split("T")[0],
        hora: turnos[slotIdx] || "20:00",
        cancha: sedeDef,
        localId: item.localId,
        visitanteId: item.visitanteId,
        golesLocal: null,
        golesVisitante: null,
        ganadorPenaltisId: "",
        estado: "pendiente"
      };
    });

    setFechasSugeridas(sugeridos);
  };

  const aprobarSugerido = (sug) => {
    const oficial = {
      ...sug,
      id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      jornada: sug.jornadaOficial || sug.jornada.replace(" (Sugerida)", "")
    };
    delete oficial.jornadaOficial;
    guardarTorneo({ ...torneo, partidos: [...(torneo.partidos || []), oficial] });
    setFechasSugeridas((prev) => prev.filter((x) => x.id !== sug.id));
  };

  const aprobarFechaCompleta = (jornadaSug) => {
    const delBloque = fechasSugeridas.filter((x) => x.jornada === jornadaSug);
    if (delBloque.length === 0) return;
    const oficiales = delBloque.map((sug, i) => {
      const clean = {
        ...sug,
        id: `p_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
        jornada: sug.jornadaOficial || sug.jornada.replace(" (Sugerida)", "")
      };
      delete clean.jornadaOficial;
      return clean;
    });
    guardarTorneo({ ...torneo, partidos: [...(torneo.partidos || []), ...oficiales] });
    setFechasSugeridas((prev) => prev.filter((x) => x.jornada !== jornadaSug));
  };

  const generarRondaSiguiente = (e) => {
    e.preventDefault();
    const cupos = Number(rondaSiguienteForm.clasificadosPorGrupo) || 4;
    const clasificados = [];
    Object.keys(tablasPorGrupo).forEach((g) => {
      (tablasPorGrupo[g] || []).slice(0, cupos).forEach((eq) => clasificados.push(eq));
    });

    if (clasificados.length < 2) {
      alert("Se necesitan al menos 2 equipos en la tabla para armar una ronda siguiente.");
      return;
    }

    const nuevosCruces = [];
    const pares = Math.floor(clasificados.length / 2);
    const sedeDef = torneo.sedes?.[0]?.nombre || "Cancha Principal";
    const fechaDef = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];

    for (let i = 0; i < pares; i++) {
      const a = clasificados[i];
      const b = clasificados[clasificados.length - 1 - i];
      nuevosCruces.push({
        id: `p_ronda_${Date.now()}_${i}_ida`,
        jornada: rondaSiguienteForm.idaYVuelta ? `${rondaSiguienteForm.nombreRonda} (Ida)` : rondaSiguienteForm.nombreRonda,
        grupo: "Llaves",
        fecha: fechaDef,
        hora: "20:00",
        cancha: sedeDef,
        localId: a.id,
        visitanteId: b.id,
        golesLocal: null,
        golesVisitante: null,
        ganadorPenaltisId: "",
        estado: "pendiente"
      });
      if (rondaSiguienteForm.idaYVuelta) {
        nuevosCruces.push({
          id: `p_ronda_${Date.now()}_${i}_vuelta`,
          jornada: `${rondaSiguienteForm.nombreRonda} (Vuelta)`,
          grupo: "Llaves",
          fecha: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0],
          hora: "20:00",
          cancha: sedeDef,
          localId: b.id,
          visitanteId: a.id,
          golesLocal: null,
          golesVisitante: null,
          ganadorPenaltisId: "",
          estado: "pendiente"
        });
      }
    }

    guardarTorneo({ ...torneo, partidos: [...(torneo.partidos || []), ...nuevosCruces] });
    setFiltroJornada(nuevosCruces[0].jornada);
    alert(`Se generaron ${nuevosCruces.length} partidos para "${rondaSiguienteForm.nombreRonda}".`);
  };

  const redesActivas = Object.entries(torneo.identidad?.redesSociales || {}).filter(([, val]) => val?.activa && val?.url);
  const antecedentesModalNuevo = buscarAntecedentes(nuevoPartido.localId, nuevoPartido.visitanteId);
  const bloquesSugeridos = Array.from(new Set(fechasSugeridas.map((s) => s.jornada)));

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <button
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-emerald-400"
          >
            <ArrowLeft className="w-4 h-4" /> torneo.live
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopiarWhatsapp}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-xs font-bold inline-flex items-center gap-1.5"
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
                <Unlock className="w-3.5 h-3.5" /> Modo Organizador
              </button>
            ) : (
              <button
                onClick={() => setShowPinModal(true)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Lock className="w-3.5 h-3.5" /> Admin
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
                className="w-16 h-16 rounded-2xl object-cover border border-slate-700"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Trophy className="w-8 h-8" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[10px] font-black uppercase">
                  {torneo.configuracionDeportiva?.modalidadFutbol?.replace("_", " ")} ·{" "}
                  {torneo.configuracionDeportiva?.categoria}
                </span>
                <span className="text-xs text-slate-400">Org: {torneo.identidad?.organizador}</span>
              </div>
              <h1 className="text-xl sm:text-3xl font-black text-white mt-1">
                {torneo.identidad?.nombreTorneo}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">{torneo.identidad?.frase}</p>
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
                <MapPin className="w-3.5 h-3.5 text-emerald-400" /> Cómo llegar (GPS)
              </a>
            )}
            {torneo.identidad?.celularContacto && (
              <a
                href={`https://wa.me/57${torneo.identidad.celularContacto.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Organizador
              </a>
            )}
            {redesActivas.map(([red, data]) => (
              <a
                key={red}
                href={data.url}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-[11px] uppercase font-bold text-slate-300 hover:text-white"
              >
                {red.replace("_", "/")}
              </a>
            ))}
          </div>
        </div>

        {torneo.transmisionEnVivo?.activa && torneo.transmisionEnVivo?.urlTransmision && (
          <div className="max-w-4xl mx-auto mt-6 rounded-2xl overflow-hidden border border-red-500/40 bg-slate-950 shadow-2xl">
            <div className="bg-red-600/20 border-b border-red-500/30 px-4 py-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-black text-red-400 animate-pulse">
                <Radio className="w-4 h-4" /> TRANSMISIÓN EN VIVO · {torneo.transmisionEnVivo.tituloTransmision}
              </span>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                src={getEmbedUrl(torneo.transmisionEnVivo.urlTransmision)}
                title="Transmisión en vivo"
                className="w-full h-full"
                allowFullScreen
              />
            </div>
          </div>
        )}
      </section>

      <div className="border-b border-slate-800 bg-slate-950 sticky top-14 z-30">
        <div className="max-w-7xl mx-auto px-4 flex overflow-x-auto gap-1 py-2">
          {[
            { id: "jornadas", label: "Fechas y Resultados", icon: Calendar },
            { id: "tablas", label: "Tablas de Posiciones", icon: Trophy },
            { id: "equipos", label: "Equipos y Planillas", icon: Users },
            { id: "noticias", label: "Divulgación y Eventos", icon: Megaphone },
            ...(isAdmin && torneo.reglasJuego?.modulosActivos?.tesoreria
              ? [{ id: "tesoreria", label: "Tesorería", icon: DollarSign }]
              : []),
            ...(isAdmin ? [{ id: "ajustes", label: "Configuración Torneo", icon: Settings }] : [])
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition ${
                  tab === item.id
                    ? "bg-emerald-500 text-slate-950"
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
          modalidad={torneo.configuracionDeportiva?.modalidadFutbol}
          categoria={torneo.configuracionDeportiva?.categoria}
        />

        <div className="flex flex-col lg:flex-row gap-6 mt-4">
          <div className="flex-1 min-w-0 space-y-6">
            {/* PESTAÑA 1: FECHAS, HISTÓRICO, SUGERIDAS Y RONDAS SIGUIENTES */}
            {tab === "jornadas" && (
              <div className="space-y-6">
                {isAdmin && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!nuevoPartido.localId || !nuevoPartido.visitanteId) return;
                      const creado = {
                        id: `p_${Date.now()}`,
                        ...nuevoPartido,
                        golesLocal: null,
                        golesVisitante: null,
                        ganadorPenaltisId: "",
                        estado: "pendiente"
                      };
                      guardarTorneo({ ...torneo, partidos: [creado, ...(torneo.partidos || [])] });
                    }}
                    className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-black uppercase text-emerald-400">+ Programar Partido / Nueva Fecha</h3>
                      <button
                        type="button"
                        onClick={generarFechasSugeridas}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-black"
                      >
                        ✨ Sugerir Fechas Faltantes
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        placeholder="Jornada (ej. Fecha 3)"
                        value={nuevoPartido.jornada}
                        onChange={(e) => setNuevoPartido({ ...nuevoPartido, jornada: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      />
                      <input
                        type="date"
                        value={nuevoPartido.fecha}
                        onChange={(e) => setNuevoPartido({ ...nuevoPartido, fecha: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      />
                      <input
                        type="time"
                        value={nuevoPartido.hora}
                        onChange={(e) => setNuevoPartido({ ...nuevoPartido, hora: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Cancha"
                        value={nuevoPartido.cancha}
                        onChange={(e) => setNuevoPartido({ ...nuevoPartido, cancha: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={nuevoPartido.localId}
                        onChange={(e) => setNuevoPartido({ ...nuevoPartido, localId: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      >
                        <option value="">Equipo Local...</option>
                        {(torneo.equipos || []).map((eq) => (
                          <option key={eq.id} value={eq.id}>
                            {eq.nombre} (Grupo {eq.grupo})
                          </option>
                        ))}
                      </select>
                      <select
                        value={nuevoPartido.visitanteId}
                        onChange={(e) => setNuevoPartido({ ...nuevoPartido, visitanteId: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      >
                        <option value="">Equipo Visitante...</option>
                        {(torneo.equipos || []).map((eq) => (
                          <option key={eq.id} value={eq.id}>
                            {eq.nombre} (Grupo {eq.grupo})
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">
                        Agregar Partido
                      </button>
                    </div>

                    {antecedentesModalNuevo.length > 0 && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
                        <p className="font-black text-amber-400">⚠ Antecedente de enfrentamiento directo:</p>
                        {antecedentesModalNuevo.map((ant) => (
                          <p key={ant.id}>
                            • <strong>{ant.jornada}</strong> ({ant.fecha}): {teamMap[ant.localId]?.nombre}{" "}
                            {ant.estado === "jugado" ? `${ant.golesLocal} - ${ant.golesVisitante}` : "VS"}{" "}
                            {teamMap[ant.visitanteId]?.nombre}
                            {ant.ganadorPenaltisId ? ` (Penaltis: ${teamMap[ant.ganadorPenaltisId]?.nombre})` : ""}
                          </p>
                        ))}
                      </div>
                    )}
                  </form>
                )}

                {isAdmin && bloquesSugeridos.length > 0 && (
                  <div className="rounded-2xl bg-amber-500/5 border border-amber-500/30 p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black uppercase text-amber-400">
                        Programaciones Sugeridas (Ajusta día/hora y aprueba)
                      </h3>
                      <button
                        type="button"
                        onClick={() => setFechasSugeridas([])}
                        className="text-xs text-slate-400 hover:text-white"
                      >
                        Descartar sugerencias
                      </button>
                    </div>

                    {bloquesSugeridos.map((bloque) => (
                      <div key={bloque} className="rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                          <span className="text-xs font-black text-white">{bloque}</span>
                          <button
                            type="button"
                            onClick={() => aprobarFechaCompleta(bloque)}
                            className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-black"
                          >
                            ✓ Aprobar Toda la Fecha
                          </button>
                        </div>
                        {fechasSugeridas
                          .filter((s) => s.jornada === bloque)
                          .map((sug) => (
                            <div
                              key={sug.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-1.5 text-xs"
                            >
                              <span className="font-bold text-slate-200">
                                {teamMap[sug.localId]?.nombre} vs {teamMap[sug.visitanteId]?.nombre}{" "}
                                <span className="text-slate-400 font-normal">(Grupo {sug.grupo})</span>
                              </span>
                              <div className="flex items-center gap-2">
                                <input
                                  type="date"
                                  value={sug.fecha}
                                  onChange={(e) =>
                                    setFechasSugeridas((prev) =>
                                      prev.map((x) => (x.id === sug.id ? { ...x, fecha: e.target.value } : x))
                                    )
                                  }
                                  className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white"
                                />
                                <input
                                  type="time"
                                  value={sug.hora}
                                  onChange={(e) =>
                                    setFechasSugeridas((prev) =>
                                      prev.map((x) => (x.id === sug.id ? { ...x, hora: e.target.value } : x))
                                    )
                                  }
                                  className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => aprobarSugerido(sug)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold hover:bg-emerald-500/30"
                                >
                                  ✓ Aprobar
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1">
                  {[
                    { id: "todas", label: `Todas (${(torneo.partidos || []).length})` },
                    { id: "jugados", label: `Histórico Jugados (${(torneo.partidos || []).filter((p) => p.estado === "jugado").length})` },
                    { id: "pendientes", label: `Próximos (${(torneo.partidos || []).filter((p) => p.estado !== "jugado").length})` },
                    ...jornadasUnicas.map((j) => ({ id: j, label: j }))
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFiltroJornada(f.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                        filtroJornada === f.id
                          ? "bg-cyan-500 text-slate-950"
                          : "bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {partidosFiltrados.map((p) => {
                    const loc = teamMap[p.localId];
                    const vis = teamMap[p.visitanteId];
                    const previos = buscarAntecedentes(p.localId, p.visitanteId, p.id);
                    return (
                      <div
                        key={p.id}
                        className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-emerald-400">
                            <span>
                              {p.jornada} · {p.grupo ? `Grupo ${p.grupo} · ` : ""}
                              {p.fecha} {p.hora}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] ${
                                p.estado === "jugado"
                                  ? "bg-emerald-500/15 text-emerald-400"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              {p.estado === "jugado" ? "Finalizado" : "Programado"}
                            </span>
                          </div>

                          <div className="mt-1.5 flex items-center gap-3 text-sm sm:text-base font-extrabold text-white">
                            <span>{loc?.nombre || "Local"}</span>
                            <span className="px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-emerald-400">
                              {p.estado === "jugado" ? `${p.golesLocal} - ${p.golesVisitante}` : "VS"}
                            </span>
                            <span>{vis?.nombre || "Visitante"}</span>
                          </div>

                          {p.estado === "jugado" && p.ganadorPenaltisId && (
                            <span className="block text-[11px] text-cyan-400 font-semibold mt-0.5">
                              Penaltis ganados por: {teamMap[p.ganadorPenaltisId]?.nombre} (+1 pt)
                            </span>
                          )}

                          {previos.length > 0 && (
                            <span className="block text-[11px] text-amber-300/90 mt-1">
                              Antecedente: {previos[0].jornada} ({previos[0].fecha}) · {teamMap[previos[0].localId]?.nombre}{" "}
                              {previos[0].estado === "jugado"
                                ? `${previos[0].golesLocal} - ${previos[0].golesVisitante}`
                                : "Pendiente"}{" "}
                              {teamMap[previos[0].visitanteId]?.nombre}
                            </span>
                          )}
                        </div>

                        {isAdmin && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() =>
                                setMarcadorModal({
                                  ...p,
                                  golesLocal: p.golesLocal ?? 0,
                                  golesVisitante: p.golesVisitante ?? 0
                                })
                              }
                              className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold hover:bg-emerald-500/30"
                            >
                              {p.estado === "jugado" ? "Editar Marcador" : "Registrar Marcador"}
                            </button>
                            <button
                              onClick={() =>
                                guardarTorneo({
                                  ...torneo,
                                  partidos: (torneo.partidos || []).filter((x) => x.id !== p.id)
                                })
                              }
                              className="p-1.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {isAdmin && (
                  <form
                    onSubmit={generarRondaSiguiente}
                    className="rounded-2xl bg-slate-900 border border-cyan-500/30 p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3"
                  >
                    <div className="space-y-2 flex-1">
                      <h3 className="text-xs font-black uppercase text-cyan-400">
                        Generar Ronda Siguiente / Fase Final (Según Posiciones Actuales)
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <select
                          value={rondaSiguienteForm.nombreRonda}
                          onChange={(e) => setRondaSiguienteForm({ ...rondaSiguienteForm, nombreRonda: e.target.value })}
                          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                        >
                          <option value="Octavos de Final">Octavos de Final</option>
                          <option value="Cuartos de Final">Cuartos de Final</option>
                          <option value="Semifinal">Semifinal</option>
                          <option value="Gran Final">Gran Final</option>
                        </select>
                        <select
                          value={rondaSiguienteForm.clasificadosPorGrupo}
                          onChange={(e) =>
                            setRondaSiguienteForm({ ...rondaSiguienteForm, clasificadosPorGrupo: Number(e.target.value) })
                          }
                          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                        >
                          <option value={2}>Top 2 por grupo</option>
                          <option value={4}>Top 4 por grupo</option>
                          <option value={6}>Top 6 por grupo</option>
                        </select>
                        <label className="flex items-center gap-2 text-slate-200 font-bold">
                          <input
                            type="checkbox"
                            checked={rondaSiguienteForm.idaYVuelta}
                            onChange={(e) => setRondaSiguienteForm({ ...rondaSiguienteForm, idaYVuelta: e.target.checked })}
                          />
                          Ida y Vuelta
                        </label>
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black whitespace-nowrap"
                    >
                      Generar Cruces de Ronda
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* PESTAÑA 2: TABLAS DE POSICIONES */}
            {tab === "tablas" && (
              <div className="space-y-6">
                {Object.keys(tablasPorGrupo).map((grupo) => (
                  <div key={grupo} className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
                    <div className="px-4 py-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between">
                      <h3 className="font-black text-white text-sm">Grupo {grupo}</h3>
                      <span className="text-[11px] text-slate-400">
                        Vic: {torneo.reglasJuego?.puntosVictoria ?? 3} pts · Emp: {torneo.reglasJuego?.puntosEmpate ?? 1} pt
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="text-slate-400 border-b border-slate-800">
                          <tr>
                            <th className="py-2.5 px-3">#</th>
                            <th className="py-2.5 px-3">Equipo</th>
                            <th className="py-2.5 px-2 text-center">PJ</th>
                            <th className="py-2.5 px-2 text-center">PG</th>
                            <th className="py-2.5 px-2 text-center">PE</th>
                            <th className="py-2.5 px-2 text-center">PP</th>
                            {torneo.reglasJuego?.penaltisEnEmpate && (
                              <>
                                <th className="py-2.5 px-2 text-center text-cyan-400">PGP</th>
                                <th className="py-2.5 px-2 text-center text-slate-500">PPP</th>
                              </>
                            )}
                            <th className="py-2.5 px-2 text-center">GF</th>
                            <th className="py-2.5 px-2 text-center">GC</th>
                            <th className="py-2.5 px-2 text-center">DG</th>
                            <th className="py-2.5 px-3 text-center font-black text-emerald-400">PTS</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {(tablasPorGrupo[grupo] || []).map((eq, i) => (
                            <tr key={eq.id} className={i < 6 ? "bg-emerald-500/5" : ""}>
                              <td className="py-2.5 px-3 font-bold text-slate-400">{i + 1}</td>
                              <td className="py-2.5 px-3 font-extrabold text-white flex items-center gap-2">
                                {eq.escudoUrl && (
                                  <img src={eq.escudoUrl} alt={eq.nombre} className="w-5 h-5 rounded-full object-cover" />
                                )}
                                {eq.nombre}
                              </td>
                              <td className="py-2.5 px-2 text-center">{eq.pj}</td>
                              <td className="py-2.5 px-2 text-center">{eq.pg}</td>
                              <td className="py-2.5 px-2 text-center">{eq.pe}</td>
                              <td className="py-2.5 px-2 text-center">{eq.pp}</td>
                              {torneo.reglasJuego?.penaltisEnEmpate && (
                                <>
                                  <td className="py-2.5 px-2 text-center text-cyan-400 font-bold">{eq.pgp}</td>
                                  <td className="py-2.5 px-2 text-center text-slate-500">{eq.ppp}</td>
                                </>
                              )}
                              <td className="py-2.5 px-2 text-center">{eq.gf}</td>
                              <td className="py-2.5 px-2 text-center">{eq.gc}</td>
                              <td className="py-2.5 px-2 text-center">{eq.dg}</td>
                              <td className="py-2.5 px-3 text-center font-black text-emerald-400">{eq.pts}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* PESTAÑA 3: EQUIPOS Y PLANILLAS BLINDADAS */}
            {tab === "equipos" && (
              <div className="space-y-6">
                {isAdmin && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!nuevoEquipo.nombre.trim()) return;
                      const maxEq = torneo.suscripcion?.maxEquiposPorTorneo || 16;
                      if ((torneo.equipos || []).length >= maxEq) {
                        alert(`Has alcanzado el límite de ${maxEq} equipos de tu plan actual.`);
                        return;
                      }
                      const creado = {
                        id: `eq_${Date.now()}`,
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
                      setNuevoEquipo({ nombre: "", grupo: "A", delegado: "", telefono: "" });
                    }}
                    className="rounded-2xl bg-slate-900 border border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-5 gap-2"
                  >
                    <input
                      type="text"
                      required
                      placeholder="Nombre del equipo"
                      value={nuevoEquipo.nombre}
                      onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, nombre: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white sm:col-span-2"
                    />
                    <select
                      value={nuevoEquipo.grupo}
                      onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, grupo: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    >
                      <option value="A">Grupo A</option>
                      <option value="B">Grupo B</option>
                      <option value="C">Grupo C</option>
                      <option value="General">Tabla General</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Delegado"
                      value={nuevoEquipo.delegado}
                      onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, delegado: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <button type="submit" className="py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">
                      + Inscribir Equipo
                    </button>
                  </form>
                )}

                {(isAdmin || initialEquipoId) && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const eqId = jugadorForm.equipoId || initialEquipoId;
                      if (!eqId || !jugadorForm.nombre || !jugadorForm.documento || !jugadorForm.eps || !jugadorForm.celular) {
                        alert("Todos los campos (Nombre, Documento, EPS y Celular) son obligatorios.");
                        return;
                      }
                      const nuevosEquipos = (torneo.equipos || []).map((eq) => {
                        if (eq.id !== eqId) return eq;
                        return {
                          ...eq,
                          jugadores: [
                            ...(eq.jugadores || []),
                            {
                              id: `jug_${Date.now()}`,
                              nombre: jugadorForm.nombre.trim(),
                              documento: jugadorForm.documento.trim(),
                              eps: jugadorForm.eps.trim(),
                              celular: jugadorForm.celular.trim(),
                              dorsal: jugadorForm.dorsal || "10",
                              fotoUrl: jugadorForm.fotoUrl,
                              bloqueado: true
                            }
                          ]
                        };
                      });
                      guardarTorneo({ ...torneo, equipos: nuevosEquipos });
                      setJugadorForm({ ...jugadorForm, nombre: "", documento: "", eps: "", celular: "", fotoUrl: "" });
                      alert("Jugador inscrito y blindado en planilla oficial.");
                    }}
                    className="rounded-2xl bg-slate-900 border border-cyan-500/30 p-4 space-y-3"
                  >
                    <h3 className="text-xs font-black uppercase text-cyan-400">
                      Inscripción Oficial de Jugador (Planilla Blindada con EPS)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={jugadorForm.equipoId}
                        onChange={(e) => setJugadorForm({ ...jugadorForm, equipoId: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      >
                        <option value="">Selecciona Equipo...</option>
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
                        placeholder="Documento de identidad *"
                        value={jugadorForm.documento}
                        onChange={(e) => setJugadorForm({ ...jugadorForm, documento: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="EPS obligatoria *"
                        value={jugadorForm.eps}
                        onChange={(e) => setJugadorForm({ ...jugadorForm, eps: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      />
                      <input
                        type="tel"
                        required
                        placeholder="Celular contacto *"
                        value={jugadorForm.celular}
                        onChange={(e) => setJugadorForm({ ...jugadorForm, celular: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      />
                      <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-dashed border-slate-700 text-xs text-slate-300 cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-cyan-400" />
                        {uploading ? "Subiendo foto..." : jugadorForm.fotoUrl ? "Foto cargada ✓" : "Foto Carné (Opcional)"}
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
                                `torneosts/${initialSlug}/carnes`,
                                "carne"
                              );
                              setJugadorForm({ ...jugadorForm, fotoUrl: url });
                            } finally {
                              setUploading(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                    <button type="submit" className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-black text-xs">
                      Guardar Jugador en Planilla
                    </button>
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
                              Grupo {eq.grupo} · Delegado: {eq.delegado} · {(eq.jugadores || []).length} inscritos
                            </p>
                          </div>
                        </div>
                        {isAdmin && (
                          <label className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer">
                            Subir Escudo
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
                        <div className="mt-3 pt-3 border-t border-slate-800 space-y-1.5">
                          {eq.jugadores.map((jug) => (
                            <div key={jug.id} className="flex items-center justify-between text-xs text-slate-300">
                              <span className="font-semibold">
                                #{jug.dorsal} {jug.nombre}{" "}
                                {isAdmin && <span className="text-slate-500">· CC {jug.documento} · {jug.eps}</span>}
                              </span>
                              {torneo.reglasJuego?.modulosActivos?.carneDigitalQR && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-bold">
                                  <QrCode className="w-3 h-3" /> Habilitado
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PESTAÑA 4: CARTELERA INFORMATIVA Y DIVULGACIÓN */}
            {tab === "noticias" && (
              <div className="space-y-4">
                {isAdmin && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!nuevoComunicado.titulo) return;
                      const item = { id: `com_${Date.now()}`, ...nuevoComunicado, destacado: true };
                      guardarTorneo({ ...torneo, comunicados: [item, ...(torneo.comunicados || [])] });
                      setNuevoComunicado({ categoria: "Fecha Especial", titulo: "", descripcion: "", fechaEvento: "" });
                    }}
                    className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3"
                  >
                    <h3 className="text-xs font-black uppercase text-emerald-400">
                      + Publicar Fecha Especial, Evento o Comunicado Oficial
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={nuevoComunicado.categoria}
                        onChange={(e) => setNuevoComunicado({ ...nuevoComunicado, categoria: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      >
                        <option value="Fecha Especial">Fecha Especial</option>
                        <option value="Evento">Evento / Inauguración</option>
                        <option value="Premiación">Premiación</option>
                        <option value="Reglamento">Aviso / Reglamento</option>
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="Título del comunicado"
                        value={nuevoComunicado.titulo}
                        onChange={(e) => setNuevoComunicado({ ...nuevoComunicado, titulo: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white sm:col-span-2"
                      />
                    </div>
                    <textarea
                      required
                      placeholder="Detalles para los equipos e hinchas..."
                      value={nuevoComunicado.descripcion}
                      onChange={(e) => setNuevoComunicado({ ...nuevoComunicado, descripcion: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                    <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">
                      Publicar en Cartelera
                    </button>
                  </form>
                )}

                {(torneo.comunicados || []).map((com) => (
                  <div key={com.id} className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
                    <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 text-[10px] font-black uppercase">
                      {com.categoria} {com.fechaEvento ? `· ${com.fechaEvento}` : ""}
                    </span>
                    <h4 className="text-base font-extrabold text-white mt-2">{com.titulo}</h4>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{com.descripcion}</p>
                  </div>
                ))}
              </div>
            )}

            {/* PESTAÑA 5: TESORERÍA PRO (ANTICIPOS, SALDOS, ARBITRAJES, TARJETAS Y MEDIOS DE PAGO) */}
            {tab === "tesoreria" && isAdmin && (() => {
              const cobroTarjetas = torneo.reglasJuego?.cobroTarjetasHabilitado ?? true;
              const tarifas = {
                valorInscripcion: Number(torneo.reglasJuego?.tarifasTesoreria?.valorInscripcion ?? 350000),
                valorArbitraje: Number(torneo.reglasJuego?.tarifasTesoreria?.valorArbitraje ?? 35000),
                multaAmarilla: Number(torneo.reglasJuego?.tarifasTesoreria?.multaAmarilla ?? 5000),
                multaAzul: Number(torneo.reglasJuego?.tarifasTesoreria?.multaAzul ?? 10000),
                multaRoja: Number(torneo.reglasJuego?.tarifasTesoreria?.multaRoja ?? 15000)
              };

              const movimientos = torneo.movimientosTesoreria || [];
              const mediosLista = ["Efectivo", "Nequi", "Bre-B", "Daviplata", "Otros"];

              const resumenPorMedio = mediosLista.reduce((acc, m) => {
                acc[m] = movimientos
                  .filter((mov) => mov.tipo === "ingreso" && mov.medioPago === m)
                  .reduce((sum, mov) => sum + Number(mov.monto || 0), 0);
                return acc;
              }, {});

              const estadosCuenta = (torneo.equipos || []).map((eq) => {
                const movsEq = movimientos.filter((m) => m.equipoId === eq.id);
                const inscripcionPactada = Number(eq.valorInscripcionEquipo ?? tarifas.valorInscripcion);
                const anticiposInsc =
                  Number(eq.abonoInscripcion || 0) +
                  movsEq
                    .filter((m) => m.tipo === "ingreso" && m.concepto === "anticipo_inscripcion")
                    .reduce((s, m) => s + Number(m.monto || 0), 0);

                const cargosArbitraje = movsEq
                  .filter((m) => m.tipo === "cargo" && m.concepto === "cargo_arbitraje")
                  .reduce((s, m) => s + Number(m.monto || 0), 0);
                const pagosArbitraje = movsEq
                  .filter((m) => m.tipo === "ingreso" && m.concepto === "pago_arbitraje")
                  .reduce((s, m) => s + Number(m.monto || 0), 0);

                const cargosTarjetas = cobroTarjetas
                  ? movsEq
                      .filter((m) => m.tipo === "cargo" && m.concepto.startsWith("tarjeta_"))
                      .reduce((s, m) => s + Number(m.monto || 0), 0)
                  : 0;
                const pagosTarjetas = cobroTarjetas
                  ? movsEq
                      .filter((m) => m.tipo === "ingreso" && m.concepto === "pago_multa_tarjeta")
                      .reduce((s, m) => s + Number(m.monto || 0), 0)
                  : 0;

                const saldoInscripcion = Math.max(0, inscripcionPactada - anticiposInsc);
                const saldoArbitraje = Math.max(0, cargosArbitraje - pagosArbitraje);
                const saldoTarjetas = cobroTarjetas ? Math.max(0, cargosTarjetas - pagosTarjetas) : 0;
                const saldoTotal = saldoInscripcion + saldoArbitraje + saldoTarjetas;
                const totalPagadoEquipo = anticiposInsc + pagosArbitraje + pagosTarjetas;

                return {
                  ...eq,
                  inscripcionPactada,
                  anticiposInsc,
                  saldoInscripcion,
                  saldoArbitraje,
                  saldoTarjetas,
                  saldoTotal,
                  totalPagadoEquipo
                };
              });

              const totalRecaudadoGlobal = estadosCuenta.reduce((s, e) => s + e.totalPagadoEquipo, 0);
              const totalPendienteGlobal = estadosCuenta.reduce((s, e) => s + e.saldoTotal, 0);

              const actualizarTarifa = (campo, valor) => {
                guardarTorneo({
                  ...torneo,
                  reglasJuego: {
                    ...torneo.reglasJuego,
                    tarifasTesoreria: {
                      ...tarifas,
                      [campo]: Number(valor) || 0
                    }
                  }
                });
              };

              const registrarCargoRapido = (equipoId, concepto, monto, detalle) => {
                if (!equipoId) return;
                const nuevoMov = {
                  id: `mov_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                  equipoId,
                  tipo: "cargo",
                  concepto,
                  monto: Number(monto),
                  medioPago: "Cargo en Cuenta",
                  nota: detalle,
                  fecha: new Date().toISOString()
                };
                guardarTorneo({
                  ...torneo,
                  movimientosTesoreria: [nuevoMov, ...movimientos]
                });
              };

              const handleRegistrarIngreso = (e) => {
                e.preventDefault();
                if (!movimientoTesoreriaForm.equipoId || !Number(movimientoTesoreriaForm.monto)) return;
                const nuevoMov = {
                  id: `mov_${Date.now()}`,
                  equipoId: movimientoTesoreriaForm.equipoId,
                  tipo: "ingreso",
                  concepto: movimientoTesoreriaForm.concepto,
                  monto: Number(movimientoTesoreriaForm.monto),
                  medioPago: movimientoTesoreriaForm.medioPago,
                  nota: movimientoTesoreriaForm.nota.trim(),
                  fecha: new Date().toISOString()
                };
                guardarTorneo({
                  ...torneo,
                  movimientosTesoreria: [nuevoMov, ...movimientos]
                });
                setMovimientoTesoreriaForm({
                  ...movimientoTesoreriaForm,
                  monto: "",
                  nota: ""
                });
              };

              return (
                <div className="space-y-6">
                  {/* KPIs Principales de Caja */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-4">
                      <span className="text-[11px] font-bold uppercase text-slate-400">Total Recaudado en Caja</span>
                      <p className="text-2xl font-black text-emerald-400 mt-1">
                        ${totalRecaudadoGlobal.toLocaleString()}
                      </p>
                      <span className="text-[11px] text-slate-400">Anticipos + arbitrajes + multas cobradas</span>
                    </div>
                    <div className="rounded-2xl bg-slate-900 border border-amber-500/30 p-4">
                      <span className="text-[11px] font-bold uppercase text-slate-400">Cartera / Saldos Pendientes</span>
                      <p className="text-2xl font-black text-amber-400 mt-1">
                        ${totalPendienteGlobal.toLocaleString()}
                      </p>
                      <span className="text-[11px] text-slate-400">Por cobrar a equipos</span>
                    </div>
                    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-1">
                      <span className="text-[11px] font-bold uppercase text-slate-400">Desglose por Medio de Ingreso</span>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] pt-1">
                        {mediosLista.map((m) => (
                          <div key={m} className="flex justify-between text-slate-300">
                            <span>{m}:</span>
                            <span className="font-mono font-bold text-white">${(resumenPorMedio[m] || 0).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Configuración de Tarifas e Interruptor de Cobro de Tarjetas */}
                  <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-black text-white text-sm">Tarifas del Torneo y Cobro de Tarjetas</h3>
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-black text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cobroTarjetas}
                          onChange={(e) =>
                            guardarTorneo({
                              ...torneo,
                              reglasJuego: {
                                ...torneo.reglasJuego,
                                cobroTarjetasHabilitado: e.target.checked
                              }
                            })
                          }
                        />
                        {cobroTarjetas ? "Cobro de Tarjetas HABILITADO" : "Cobro de Tarjetas DESHABILITADO"}
                      </label>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                      <div>
                        <label className="block text-slate-400 mb-1">Inscripción Base ($)</label>
                        <input
                          type="number"
                          value={tarifas.valorInscripcion}
                          onChange={(e) => actualizarTarifa("valorInscripcion", e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Arbitraje x Fecha ($)</label>
                        <input
                          type="number"
                          value={tarifas.valorArbitraje}
                          onChange={(e) => actualizarTarifa("valorArbitraje", e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-amber-400 mb-1">Multa Amarilla ($)</label>
                        <input
                          type="number"
                          disabled={!cobroTarjetas}
                          value={tarifas.multaAmarilla}
                          onChange={(e) => actualizarTarifa("multaAmarilla", e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono disabled:opacity-40"
                        />
                      </div>
                      <div>
                        <label className="block text-cyan-400 mb-1">Multa Azul ($)</label>
                        <input
                          type="number"
                          disabled={!cobroTarjetas}
                          value={tarifas.multaAzul}
                          onChange={(e) => actualizarTarifa("multaAzul", e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono disabled:opacity-40"
                        />
                      </div>
                      <div>
                        <label className="block text-red-400 mb-1">Multa Roja ($)</label>
                        <input
                          type="number"
                          disabled={!cobroTarjetas}
                          value={tarifas.multaRoja}
                          onChange={(e) => actualizarTarifa("multaRoja", e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono disabled:opacity-40"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Formulario de Registro de Anticipo / Pago con Medio de Ingreso */}
                  <form
                    onSubmit={handleRegistrarIngreso}
                    className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-5 space-y-3 text-xs"
                  >
                    <h3 className="font-black text-emerald-400 uppercase">+ Registrar Anticipo o Pago de Equipo</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                      <select
                        required
                        value={movimientoTesoreriaForm.equipoId}
                        onChange={(e) => setMovimientoTesoreriaForm({ ...movimientoTesoreriaForm, equipoId: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      >
                        <option value="">Selecciona Equipo...</option>
                        {(torneo.equipos || []).map((eq) => (
                          <option key={eq.id} value={eq.id}>
                            {eq.nombre}
                          </option>
                        ))}
                      </select>

                      <select
                        value={movimientoTesoreriaForm.concepto}
                        onChange={(e) => setMovimientoTesoreriaForm({ ...movimientoTesoreriaForm, concepto: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      >
                        <option value="anticipo_inscripcion">Anticipo / Abono Inscripción</option>
                        <option value="pago_arbitraje">Pago de Arbitraje</option>
                        {cobroTarjetas && <option value="pago_multa_tarjeta">Pago Multa de Tarjeta</option>}
                      </select>

                      <input
                        type="number"
                        required
                        min={1}
                        placeholder="Valor recibido ($)"
                        value={movimientoTesoreriaForm.monto}
                        onChange={(e) => setMovimientoTesoreriaForm({ ...movimientoTesoreriaForm, monto: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                      />

                      <select
                        value={movimientoTesoreriaForm.medioPago}
                        onChange={(e) => setMovimientoTesoreriaForm({ ...movimientoTesoreriaForm, medioPago: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-300 font-bold"
                      >
                        <option value="Efectivo">💵 Efectivo</option>
                        <option value="Nequi">📱 Nequi</option>
                        <option value="Bre-B">⚡ Bre-B</option>
                        <option value="Daviplata">📲 Daviplata</option>
                        <option value="Otros">🏦 Otros</option>
                      </select>

                      <button type="submit" className="py-2 rounded-xl bg-emerald-500 text-slate-950 font-black">
                        Registrar Ingreso
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Nota opcional (ej. Abono Fecha 2, comprobante #1234...)"
                      value={movimientoTesoreriaForm.nota}
                      onChange={(e) => setMovimientoTesoreriaForm({ ...movimientoTesoreriaForm, nota: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </form>

                  {/* Estado de Cuenta por Equipo y Cargos Rápidos (Arbitraje y Tarjetas) */}
                  <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
                    <h3 className="font-black text-white text-sm mb-4">
                      Estado de Cuenta por Equipo (Anticipos, Arbitrajes, Multas y Saldos)
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="text-slate-400 border-b border-slate-800">
                          <tr>
                            <th className="py-2">Equipo</th>
                            <th className="py-2">Anticipos Insc.</th>
                            <th className="py-2">Saldo Insc.</th>
                            <th className="py-2">Saldo Arbitraje</th>
                            {cobroTarjetas && <th className="py-2">Saldo Tarjetas</th>}
                            <th className="py-2">Saldo Total</th>
                            <th className="py-2">Cargar Deuda Rápida</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {estadosCuenta.map((eq) => (
                            <tr key={eq.id}>
                              <td className="py-3 font-bold text-white">{eq.nombre}</td>
                              <td className="py-3 font-mono text-emerald-400">${eq.anticiposInsc.toLocaleString()}</td>
                              <td className="py-3 font-mono text-slate-300">${eq.saldoInscripcion.toLocaleString()}</td>
                              <td className="py-3 font-mono text-slate-300">${eq.saldoArbitraje.toLocaleString()}</td>
                              {cobroTarjetas && (
                                <td className="py-3 font-mono text-slate-300">${eq.saldoTarjetas.toLocaleString()}</td>
                              )}
                              <td className="py-3 font-mono font-black">
                                <span className={eq.saldoTotal > 0 ? "text-amber-400" : "text-emerald-400"}>
                                  ${eq.saldoTotal.toLocaleString()}
                                </span>
                              </td>
                              <td className="py-3">
                                <div className="flex flex-wrap gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      registrarCargoRapido(eq.id, "cargo_arbitraje", tarifas.valorArbitraje, "Arbitraje jornada")
                                    }
                                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200"
                                  >
                                    + Arbitraje
                                  </button>
                                  {cobroTarjetas && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          registrarCargoRapido(eq.id, "tarjeta_amarilla", tarifas.multaAmarilla, "Tarjeta Amarilla")
                                        }
                                        className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-[11px] font-bold text-amber-300"
                                      >
                                        + Amarilla
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          registrarCargoRapido(eq.id, "tarjeta_azul", tarifas.multaAzul, "Tarjeta Azul")
                                        }
                                        className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-[11px] font-bold text-cyan-300"
                                      >
                                        + Azul
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          registrarCargoRapido(eq.id, "tarjeta_roja", tarifas.multaRoja, "Tarjeta Roja")
                                        }
                                        className="px-2 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-[11px] font-bold text-red-300"
                                      >
                                        + Roja
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Historial Reciente de Movimientos */}
                  {movimientos.length > 0 && (
                    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
                      <h3 className="font-black text-white text-sm mb-3">Historial de Movimientos de Caja</h3>
                      <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                        {movimientos.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between py-2 border-b border-slate-800/80"
                          >
                            <div>
                              <span className="font-bold text-white">{teamMap[m.equipoId]?.nombre || "Equipo"}</span>
                              <span className="text-slate-400">
                                {" "}
                                · {m.concepto.replace(/_/g, " ")} {m.nota ? `(${m.nota})` : ""}
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-[11px] text-slate-300">
                                {m.medioPago}
                              </span>
                              <span
                                className={`font-mono font-black ${
                                  m.tipo === "ingreso" ? "text-emerald-400" : "text-amber-400"
                                }`}
                              >
                                {m.tipo === "ingreso" ? "+" : "-"}${Number(m.monto).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* PESTAÑA 6: CONFIGURACIÓN AMPLIADA DEL TORNEO */}
            {tab === "ajustes" && isAdmin && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                  <h3 className="font-black text-white text-sm">Reglas de Competencia, Sede y Puntuación</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">Nombre del Torneo</label>
                      <input
                        type="text"
                        value={torneo.identidad?.nombreTorneo || ""}
                        onChange={(e) =>
                          guardarTorneo({
                            ...torneo,
                            identidad: { ...torneo.identidad, nombreTorneo: e.target.value }
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">PIN Secreto del Organizador</label>
                      <input
                        type="text"
                        value={torneo.pinAdmin || "2026"}
                        onChange={(e) => guardarTorneo({ ...torneo, pinAdmin: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Ciudad</label>
                      <input
                        type="text"
                        value={torneo.ciudad || ""}
                        onChange={(e) => guardarTorneo({ ...torneo, ciudad: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Cancha Principal</label>
                      <input
                        type="text"
                        value={torneo.sedes?.[0]?.nombre || ""}
                        onChange={(e) => {
                          const sedes = [...(torneo.sedes || [])];
                          sedes[0] = {
                            ...(sedes[0] || { id: "sede_1", direccion: torneo.ciudad || "", mapsUrl: "", wazeUrl: "" }),
                            nombre: e.target.value
                          };
                          guardarTorneo({ ...torneo, sedes });
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Puntos por Victoria</label>
                      <input
                        type="number"
                        value={torneo.reglasJuego?.puntosVictoria ?? 3}
                        onChange={(e) =>
                          guardarTorneo({
                            ...torneo,
                            reglasJuego: { ...torneo.reglasJuego, puntosVictoria: Number(e.target.value) }
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Puntos Empate / Extra Penaltis</label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          value={torneo.reglasJuego?.puntosEmpate ?? 1}
                          onChange={(e) =>
                            guardarTorneo({
                              ...torneo,
                              reglasJuego: { ...torneo.reglasJuego, puntosEmpate: Number(e.target.value) }
                            })
                          }
                          className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                        />
                        <input
                          type="number"
                          value={torneo.reglasJuego?.puntosExtraPenaltis ?? 1}
                          onChange={(e) =>
                            guardarTorneo({
                              ...torneo,
                              reglasJuego: { ...torneo.reglasJuego, puntosExtraPenaltis: Number(e.target.value) }
                            })
                          }
                          className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-200">
                    <label className="flex items-center gap-2 font-bold">
                      <input
                        type="checkbox"
                        checked={Boolean(torneo.reglasJuego?.penaltisEnEmpate)}
                        onChange={(e) =>
                          guardarTorneo({
                            ...torneo,
                            reglasJuego: { ...torneo.reglasJuego, penaltisEnEmpate: e.target.checked }
                          })
                        }
                      />
                      Desempate por penaltis en fase regular
                    </label>
                    <label className="flex items-center gap-2 font-bold">
                      <input
                        type="checkbox"
                        checked={Boolean(torneo.reglasJuego?.modulosActivos?.carneDigitalQR)}
                        onChange={(e) =>
                          guardarTorneo({
                            ...torneo,
                            reglasJuego: {
                              ...torneo.reglasJuego,
                              modulosActivos: {
                                ...torneo.reglasJuego?.modulosActivos,
                                carneDigitalQR: e.target.checked
                              }
                            }
                          })
                        }
                      />
                      Carné Digital QR activo
                    </label>
                    <label className="flex items-center gap-2 font-bold">
                      <input
                        type="checkbox"
                        checked={Boolean(torneo.inscripcionesAbiertas)}
                        onChange={(e) => guardarTorneo({ ...torneo, inscripcionesAbiertas: e.target.checked })}
                      />
                      Mostrar en directorio de Inscripciones Abiertas
                    </label>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                  <h3 className="font-black text-white text-sm">Transmisión en Vivo (YouTube / Facebook / Twitch / Kick)</h3>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-200">
                    <input
                      type="checkbox"
                      checked={Boolean(torneo.transmisionEnVivo?.activa)}
                      onChange={(e) =>
                        guardarTorneo({
                          ...torneo,
                          transmisionEnVivo: { ...torneo.transmisionEnVivo, activa: e.target.checked }
                        })
                      }
                    />
                    Activar reproductor EN VIVO en la página del torneo y portada
                  </label>
                  <input
                    type="text"
                    placeholder="Pega aquí el enlace del video en vivo (https://youtube.com/...)"
                    value={torneo.transmisionEnVivo?.urlTransmision || ""}
                    onChange={(e) =>
                      guardarTorneo({
                        ...torneo,
                        transmisionEnVivo: { ...torneo.transmisionEnVivo, urlTransmision: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>

                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                  <h3 className="font-black text-white text-sm">Identidad, Logo y Redes Sociales del Organizador</h3>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 border border-dashed border-slate-700 text-xs text-slate-200 cursor-pointer">
                    <Upload className="w-4 h-4 text-emerald-400" />
                    {uploading ? "Subiendo logo..." : "Subir Logo del Torneo a Cloudinary"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        if (!e.target.files?.[0]) return;
                        setUploading(true);
                        try {
                          const url = await uploadMediaToCloudinary(e.target.files[0], `torneosts/${initialSlug}/logo`, "logo");
                          guardarTorneo({ ...torneo, identidad: { ...torneo.identidad, logoUrl: url } });
                        } finally {
                          setUploading(false);
                        }
                      }}
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {["instagram", "facebook", "tiktok", "youtube", "x_twitter", "kick_twitch"].map((red) => {
                      const actual = torneo.identidad?.redesSociales?.[red] || { activa: false, url: "" };
                      return (
                        <div key={red} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                          <label className="flex items-center justify-between text-xs font-bold uppercase text-slate-300">
                            <span>{red.replace("_", " / ")}</span>
                            <input
                              type="checkbox"
                              checked={Boolean(actual.activa)}
                              onChange={(e) =>
                                guardarTorneo({
                                  ...torneo,
                                  identidad: {
                                    ...torneo.identidad,
                                    redesSociales: {
                                      ...torneo.identidad?.redesSociales,
                                      [red]: { ...actual, activa: e.target.checked }
                                    }
                                  }
                                })
                              }
                            />
                          </label>
                          {actual.activa && (
                            <input
                              type="url"
                              placeholder={`https://${red}.com/...`}
                              value={actual.url || ""}
                              onChange={(e) =>
                                guardarTorneo({
                                  ...torneo,
                                  identidad: {
                                    ...torneo.identidad,
                                    redesSociales: {
                                      ...torneo.identidad?.redesSociales,
                                      [red]: { ...actual, url: e.target.value }
                                    }
                                  }
                                })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <aside className="w-full lg:w-60 shrink-0 space-y-4">
            <AdAndPopupEngine
              mode="banner_vertical"
              currentPage="torneo"
              torneoSlug={initialSlug}
              modalidad={torneo.configuracionDeportiva?.modalidadFutbol}
              categoria={torneo.configuracionDeportiva?.categoria}
            />
          </aside>
        </div>
      </main>

      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleLoginPin}
            className="w-full max-w-xs bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-black text-white text-base">Acceso Organizador</h3>
            <p className="text-xs text-slate-400">Ingresa el PIN secreto del torneo para editar resultados y equipos.</p>
            <input
              type="password"
              autoFocus
              placeholder="PIN (ej. 2026)"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center font-mono text-lg text-white"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowPinModal(false)}
                className="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Cancelar
              </button>
              <button type="submit" className="flex-1 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black">
                Entrar
              </button>
            </div>
          </form>
        </div>
      )}

      {marcadorModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4">
            <h3 className="font-black text-white text-base">Marcador Oficial</h3>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div>
                <p className="text-xs font-bold text-slate-300 mb-1">{teamMap[marcadorModal.localId]?.nombre}</p>
                <input
                  type="number"
                  min={0}
                  value={marcadorModal.golesLocal}
                  onChange={(e) => setMarcadorModal({ ...marcadorModal, golesLocal: Number(e.target.value) })}
                  className="w-full py-2 rounded-xl bg-slate-950 border border-slate-800 text-center text-xl font-black text-white"
                />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-300 mb-1">{teamMap[marcadorModal.visitanteId]?.nombre}</p>
                <input
                  type="number"
                  min={0}
                  value={marcadorModal.golesVisitante}
                  onChange={(e) => setMarcadorModal({ ...marcadorModal, golesVisitante: Number(e.target.value) })}
                  className="w-full py-2 rounded-xl bg-slate-950 border border-slate-800 text-center text-xl font-black text-white"
                />
              </div>
            </div>

            {torneo.reglasJuego?.penaltisEnEmpate &&
              Number(marcadorModal.golesLocal) === Number(marcadorModal.golesVisitante) && (
                <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 space-y-2">
                  <p className="text-xs font-bold text-cyan-300">Empate: ¿Quién ganó los penaltis (+1 pt)?</p>
                  <select
                    value={marcadorModal.ganadorPenaltisId || ""}
                    onChange={(e) => setMarcadorModal({ ...marcadorModal, ganadorPenaltisId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="">Selecciona ganador...</option>
                    <option value={marcadorModal.localId}>{teamMap[marcadorModal.localId]?.nombre}</option>
                    <option value={marcadorModal.visitanteId}>{teamMap[marcadorModal.visitanteId]?.nombre}</option>
                  </select>
                </div>
              )}

            <div className="flex gap-2">
              <button
                onClick={() => setMarcadorModal(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  const actualizados = (torneo.partidos || []).map((p) =>
                    p.id === marcadorModal.id ? { ...marcadorModal, estado: "jugado" } : p
                  );
                  guardarTorneo({ ...torneo, partidos: actualizados });
                  setMarcadorModal(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black"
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
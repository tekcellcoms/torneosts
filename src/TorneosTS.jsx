import React, { useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, setDoc, deleteDoc } from "firebase/firestore";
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
  Trash2
} from "lucide-react";
import AdAndPopupEngine from "./AdAndPopupEngine";

const DEMO_TOURNAMENT_DATA = {
  identidad: {
    nombreTorneo: "Copa Demo · TorneosTS",
    organizador: "Demo Oficial TorneosTS",
    frase: "Torneo de Prueba en Vivo · Banquitas / Fútbol 5",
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

export default function TorneosTS({
  initialSlug = "torneo-demo",
  initialEquipoId = null,
  isMasterAdmin = false,
  onBackToPortal
}) {
  const [torneo, setTorneo] = useState(null);
  const [todosTorneos, setTodosTorneos] = useState([]);
  const [organizadores, setOrganizadores] = useState([]);
  const [tab, setTab] = useState("jornadas");
  const [isAdmin, setIsAdmin] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [showPinModal, setShowPinModal] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingMaster, setEditingMaster] = useState(null);
  const [movForm, setMovForm] = useState({ equipoId: "", tipo: "abono_inscripcion", monto: "", nota: "" });

  const [nuevoEquipo, setNuevoEquipo] = useState({ nombre: "", grupo: "A", delegado: "", telefono: "" });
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
      } else if (initialSlug === "torneo-demo") {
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
        const orgs = [];
        snap.forEach((d) => orgs.push({ id: d.id, ...d.data() }));
        setOrganizadores(orgs);
      });
    }

    return () => {
      unsub();
      unsubAll();
      unsubOrgs();
    };
  }, [initialSlug, isMasterAdmin]);

  const guardarTorneo = async (updated) => {
    const { slug, ...payload } = updated;
    setTorneo(updated);
    try {
      await setDoc(doc(db, "tournaments", initialSlug), payload);
    } catch (e) {
      alert("Error guardando cambios: " + e.message);
    }
  };

  const tablasPorGrupo = useMemo(() => {
    if (!torneo) return {};
    const stats = {};
    (torneo.equipos || []).forEach((eq) => {
      stats[eq.id] = { ...eq, pj: 0, pg: 0, pe: 0, pp: 0, pgp: 0, ppp: 0, gf: 0, gc: 0, dg: 0, pts: 0 };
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

  if (isMasterAdmin) {
    const abrirNuevoTorneoMaster = () => {
      const vence = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
      setEditingMaster({
        isNew: true,
        slug: "",
        nombreTorneo: "",
        organizador: "",
        celularContacto: "",
        pinAdmin: String(Math.floor(1000 + Math.random() * 9000)),
        ciudad: "Bogotá",
        cancha: "",
        frase: "Torneo oficial gestionado en tiempo real",
        modalidadFutbol: "banquitas",
        categoria: "unica",
        rama: "Masculino",
        penaltisEnEmpate: false,
        inscripcionesAbiertas: true,
        modo: "prueba_concepto",
        estado: "activo",
        maxEquiposPorTorneo: 16,
        fechaVencimiento: vence,
        modulosActivos: { tesoreria: true, estadisticasPro: true, planillasBlindadas: true, carneDigitalQR: true }
      });
    };

    const abrirEditarTorneoMaster = (t) => {
      setEditingMaster({
        isNew: false,
        raw: t,
        slug: t.slug,
        nombreTorneo: t.identidad?.nombreTorneo || "",
        organizador: t.identidad?.organizador || "",
        celularContacto: t.identidad?.celularContacto || "",
        pinAdmin: t.pinAdmin || "2026",
        ciudad: t.ciudad || "Bogotá",
        cancha: t.sedes?.[0]?.nombre || "",
        frase: t.identidad?.frase || "",
        modalidadFutbol: t.configuracionDeportiva?.modalidadFutbol || "banquitas",
        categoria: t.configuracionDeportiva?.categoria || "unica",
        rama: t.configuracionDeportiva?.rama || "Masculino",
        penaltisEnEmpate: Boolean(t.reglasJuego?.penaltisEnEmpate),
        inscripcionesAbiertas: Boolean(t.inscripcionesAbiertas),
        modo: t.suscripcion?.modo === "activo_plan" ? "plan_pago" : (t.suscripcion?.modo || "prueba_concepto"),
        estado: t.suscripcion?.estado || "activo",
        maxEquiposPorTorneo: t.suscripcion?.maxEquiposPorTorneo || 16,
        fechaVencimiento:
          (t.suscripcion?.fechaVencimiento || "").split("T")[0] ||
          new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
        modulosActivos: {
          tesoreria: t.reglasJuego?.modulosActivos?.tesoreria ?? true,
          estadisticasPro: t.reglasJuego?.modulosActivos?.estadisticasPro ?? true,
          planillasBlindadas: t.reglasJuego?.modulosActivos?.planillasBlindadas ?? true,
          carneDigitalQR: t.reglasJuego?.modulosActivos?.carneDigitalQR ?? true
        }
      });
    };

    const handleGuardarMasterTorneo = async (e) => {
      e.preventDefault();
      if (!editingMaster?.nombreTorneo.trim()) return;

      let targetSlug = editingMaster.slug.trim();
      if (editingMaster.isNew) {
        const base = (targetSlug || editingMaster.nombreTorneo)
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
        targetSlug = targetSlug ? base : `${base}-${Math.floor(100 + Math.random() * 900)}`;
      }

      const prev = editingMaster.raw || {};
      const sedesActualizadas = editingMaster.cancha.trim()
        ? [
            {
              id: prev.sedes?.[0]?.id || "sede_1",
              nombre: editingMaster.cancha.trim(),
              direccion: editingMaster.ciudad.trim(),
              mapsUrl: prev.sedes?.[0]?.mapsUrl || "",
              wazeUrl: prev.sedes?.[0]?.wazeUrl || ""
            },
            ...(prev.sedes?.slice(1) || [])
          ]
        : prev.sedes || [];

      const payload = {
        ...prev,
        identidad: {
          ...(prev.identidad || {}),
          nombreTorneo: editingMaster.nombreTorneo.trim(),
          organizador: editingMaster.organizador.trim(),
          celularContacto: editingMaster.celularContacto.trim(),
          frase: editingMaster.frase.trim(),
          colorPrimario: prev.identidad?.colorPrimario || "#10b981",
          logoUrl: prev.identidad?.logoUrl || "",
          redesSociales: prev.identidad?.redesSociales || {
            instagram: { activa: false, url: "" },
            facebook: { activa: false, url: "" },
            tiktok: { activa: false, url: "" },
            youtube: { activa: false, url: "" },
            x_twitter: { activa: false, url: "" },
            kick_twitch: { activa: false, url: "" }
          },
          patrocinadores: prev.identidad?.patrocinadores || []
        },
        ciudad: editingMaster.ciudad.trim(),
        sedes: sedesActualizadas,
        pinAdmin: editingMaster.pinAdmin.trim() || "2026",
        inscripcionesAbiertas: editingMaster.inscripcionesAbiertas,
        configuracionDeportiva: {
          ...(prev.configuracionDeportiva || {}),
          modalidadFutbol: editingMaster.modalidadFutbol,
          categoria: editingMaster.categoria,
          rama: editingMaster.rama
        },
        reglasJuego: {
          puntosVictoria: prev.reglasJuego?.puntosVictoria ?? 3,
          puntosEmpate: prev.reglasJuego?.puntosEmpate ?? 1,
          penaltisEnEmpate: editingMaster.penaltisEnEmpate,
          puntosExtraPenaltis: prev.reglasJuego?.puntosExtraPenaltis ?? 1,
          modulosActivos: editingMaster.modulosActivos
        },
        suscripcion: {
          ...(prev.suscripcion || {}),
          modo: editingMaster.modo,
          estado: editingMaster.estado,
          fechaInicio: prev.suscripcion?.fechaInicio || new Date().toISOString(),
          fechaVencimiento: new Date(`${editingMaster.fechaVencimiento}T23:59:59Z`).toISOString(),
          diasPruebaTotal: prev.suscripcion?.diasPruebaTotal || 30,
          maxEquiposPorTorneo: Number(editingMaster.maxEquiposPorTorneo) || 16
        },
        transmisionEnVivo: prev.transmisionEnVivo || { activa: false, plataforma: "youtube", urlTransmision: "", tituloTransmision: "" },
        comunicados: prev.comunicados || [],
        equipos: prev.equipos || [],
        partidos: prev.partidos || []
      };
      delete payload.slug;

      try {
        await setDoc(doc(db, "tournaments", targetSlug), payload, { merge: true });
        setEditingMaster(null);
      } catch (err) {
        alert("Error guardando torneo: " + err.message);
      }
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
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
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
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-black text-slate-950"
            >
              + Nuevo Torneo / Organizador
            </button>
            <button
              onClick={onBackToPortal}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
            >
              ← Volver a torneo.live
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-white">
                Organizadores y Planes por Número de Torneos (1 · 3 · 6 · 6+)
              </h2>
              <p className="text-xs text-slate-400">
                Asigna cuántos torneos puede crear y gestionar cada organizador desde su pantalla <span className="font-mono text-emerald-400">?panel=organizador</span>
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-3">Organizador / Celular</th>
                  <th className="py-2 pr-3">PIN Panel</th>
                  <th className="py-2 pr-3">Torneos Activos / Cupo</th>
                  <th className="py-2">Asignar Plan Comercial</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {(() => {
                  const mapa = {};
                  organizadores.forEach((o) => {
                    mapa[o.id] = { ...o, count: 0 };
                  });
                  todosTorneos.forEach((t) => {
                    const cel = (t.organizadorId || t.identidad?.celularContacto || "").replace(/\D/g, "");
                    if (!cel) return;
                    if (!mapa[cel]) {
                      mapa[cel] = {
                        id: cel,
                        celular: cel,
                        nombre: t.identidad?.organizador || "Organizador",
                        pinAcceso: t.pinAdmin || "2026",
                        maxTorneos: 1,
                        count: 0
                      };
                    }
                    mapa[cel].count += 1;
                  });
                  return Object.values(mapa).map((org) => (
                    <tr key={org.id}>
                      <td className="py-3 pr-3 font-bold text-white">
                        {org.nombre}
                        <span className="block text-[11px] text-slate-400 font-mono">{org.celular}</span>
                      </td>
                      <td className="py-3 pr-3 font-mono text-amber-400 font-bold">{org.pinAcceso || "2026"}</td>
                      <td className="py-3 pr-3 font-mono text-white">
                        {org.count} / {Number(org.maxTorneos) >= 99 ? "∞" : org.maxTorneos || 1} torneos
                      </td>
                      <td className="py-3 flex flex-wrap gap-1.5">
                        {[
                          { n: 1, label: "1 Torneo" },
                          { n: 3, label: "3 Torneos" },
                          { n: 6, label: "6 Torneos" },
                          { n: 99, label: "6+ (Ilimitado)" }
                        ].map((plan) => (
                          <button
                            key={plan.n}
                            onClick={async () => {
                              await setDoc(
                                doc(db, "organizers", org.id),
                                {
                                  nombre: org.nombre,
                                  celular: org.celular,
                                  pinAcceso: org.pinAcceso || "2026",
                                  maxTorneos: plan.n,
                                  estado: "activo"
                                },
                                { merge: true }
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg font-bold transition ${
                              Number(org.maxTorneos || 1) === plan.n
                                ? "bg-emerald-500 text-slate-950"
                                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                            }`}
                          >
                            {plan.label}
                          </button>
                        ))}
                      </td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
          <h2 className="text-lg font-extrabold text-white mb-4">
            Torneos Registrados y Administradores ({todosTorneos.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-3">Torneo / Enlace</th>
                  <th className="py-2 pr-3">Organizador / PIN</th>
                  <th className="py-2 pr-3">Modalidad / Cat.</th>
                  <th className="py-2 pr-3">Plan / Estado</th>
                  <th className="py-2 pr-3">Equipos</th>
                  <th className="py-2">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {todosTorneos.map((t) => (
                  <tr key={t.slug}>
                    <td className="py-3 pr-3 font-bold text-white">
                      {t.identidad?.nombreTorneo}
                      <span className="block text-[11px] text-slate-400 font-mono">?torneo={t.slug}</span>
                    </td>
                    <td className="py-3 pr-3 text-slate-300">
                      {t.identidad?.organizador} · {t.identidad?.celularContacto}
                      <span className="block text-[11px] text-amber-400 font-mono font-bold">
                        PIN: {t.pinAdmin || "2026"}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-slate-300 uppercase">
                      {t.configuracionDeportiva?.modalidadFutbol?.replace("_", " ") || "banquitas"}
                      <span className="block text-[11px] text-slate-400">
                        {t.configuracionDeportiva?.categoria || "unica"} · {t.configuracionDeportiva?.rama || "Masculino"}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          t.suscripcion?.estado === "suspendido"
                            ? "bg-red-500/20 text-red-400"
                            : "bg-emerald-500/15 text-emerald-400"
                        }`}
                      >
                        {t.suscripcion?.modo || "activo"} ({t.suscripcion?.estado || "activo"})
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-mono text-white">
                      {t.equipos?.length || 0} / {t.suscripcion?.maxEquiposPorTorneo || 16}
                    </td>
                    <td className="py-3 flex flex-wrap gap-1.5">
                      <button
                        onClick={() => abrirEditarTorneoMaster(t)}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-bold hover:bg-amber-500/30"
                      >
                        Editar Todo
                      </button>
                      <button
                        onClick={() => {
                          sessionStorage.setItem(`torneosts_auth_${t.slug}`, "true");
                          window.open(`?torneo=${t.slug}`, "_blank");
                        }}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 font-bold hover:bg-cyan-500/30"
                      >
                        Entrar Admin
                      </button>
                      <button
                        onClick={async () => {
                          if (!window.confirm(`¿Eliminar permanentemente "${t.identidad?.nombreTorneo}"?`)) return;
                          await deleteDoc(doc(db, "tournaments", t.slug));
                        }}
                        className="px-2 py-1 rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25"
                        title="Eliminar torneo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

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

        {editingMaster && (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <form
              onSubmit={handleGuardarMasterTorneo}
              className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-3xl p-6 space-y-4 my-8"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-lg font-black text-white">
                  {editingMaster.isNew ? "Crear Nuevo Torneo y Organizador" : `Editar: ${editingMaster.nombreTorneo}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingMaster(null)}
                  className="text-slate-400 hover:text-white text-xs font-bold px-2 py-1"
                >
                  ✕ Cerrar
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Nombre del Torneo *</label>
                  <input
                    required
                    type="text"
                    value={editingMaster.nombreTorneo}
                    onChange={(e) => setEditingMaster({ ...editingMaster, nombreTorneo: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">
                    Enlace / Slug {editingMaster.isNew ? "(opcional)" : "(fijo)"}
                  </label>
                  <input
                    disabled={!editingMaster.isNew}
                    type="text"
                    placeholder="ej: copa-verano-2026"
                    value={editingMaster.slug}
                    onChange={(e) => setEditingMaster({ ...editingMaster, slug: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Nombre del Organizador (Admin) *</label>
                  <input
                    required
                    type="text"
                    value={editingMaster.organizador}
                    onChange={(e) => setEditingMaster({ ...editingMaster, organizador: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 mb-1">Celular WhatsApp</label>
                    <input
                      type="text"
                      value={editingMaster.celularContacto}
                      onChange={(e) => setEditingMaster({ ...editingMaster, celularContacto: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-400 font-bold mb-1">PIN de Acceso *</label>
                    <div className="flex gap-1.5">
                      <input
                        required
                        type="text"
                        value={editingMaster.pinAdmin}
                        onChange={(e) => setEditingMaster({ ...editingMaster, pinAdmin: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-amber-500/40 text-amber-300 font-mono font-bold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingMaster({ ...editingMaster, pinAdmin: String(Math.floor(1000 + Math.random() * 9000)) })
                        }
                        className="px-2 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold"
                        title="Generar PIN aleatorio"
                      >
                        🎲
                      </button>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Ciudad</label>
                  <input
                    type="text"
                    value={editingMaster.ciudad}
                    onChange={(e) => setEditingMaster({ ...editingMaster, ciudad: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Cancha Principal</label>
                  <input
                    type="text"
                    value={editingMaster.cancha}
                    onChange={(e) => setEditingMaster({ ...editingMaster, cancha: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  <div>
                    <label className="block text-slate-400 mb-1">Modalidad</label>
                    <select
                      value={editingMaster.modalidadFutbol}
                      onChange={(e) => setEditingMaster({ ...editingMaster, modalidadFutbol: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="banquitas">Banquitas</option>
                      <option value="microfutbol">Microfútbol / Futsal</option>
                      <option value="futbol_5">Fútbol 5</option>
                      <option value="futbol_7">Fútbol 7</option>
                      <option value="futbol_8">Fútbol 8</option>
                      <option value="futbol_11">Fútbol 11</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Categoría</label>
                    <select
                      value={editingMaster.categoria}
                      onChange={(e) => setEditingMaster({ ...editingMaster, categoria: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="unica">Única / Libre</option>
                      <option value="infantil">Infantil</option>
                      <option value="juvenil">Juvenil</option>
                      <option value="master">Máster (+35)</option>
                      <option value="senior">Senior (+40)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Rama</label>
                    <select
                      value={editingMaster.rama}
                      onChange={(e) => setEditingMaster({ ...editingMaster, rama: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="Masculino">Masculino</option>
                      <option value="Femenino">Femenino</option>
                      <option value="Mixto">Mixto</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:col-span-2 pt-2 border-t border-slate-800">
                  <div>
                    <label className="block text-slate-400 mb-1">Plan</label>
                    <select
                      value={editingMaster.modo}
                      onChange={(e) => setEditingMaster({ ...editingMaster, modo: e.target.value })}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="prueba_concepto">Prueba (PoC)</option>
                      <option value="plan_pago">Plan Pago</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Estado</label>
                    <select
                      value={editingMaster.estado}
                      onChange={(e) => setEditingMaster({ ...editingMaster, estado: e.target.value })}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="activo">Activo</option>
                      <option value="suspendido">Suspendido</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Tope Equipos</label>
                    <input
                      type="number"
                      min={2}
                      value={editingMaster.maxEquiposPorTorneo}
                      onChange={(e) => setEditingMaster({ ...editingMaster, maxEquiposPorTorneo: e.target.value })}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Vencimiento</label>
                    <input
                      type="date"
                      value={editingMaster.fechaVencimiento}
                      onChange={(e) => setEditingMaster({ ...editingMaster, fechaVencimiento: e.target.value })}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-800 text-xs text-slate-200">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={editingMaster.penaltisEnEmpate}
                    onChange={(e) => setEditingMaster({ ...editingMaster, penaltisEnEmpate: e.target.checked })}
                  />
                  Penaltis en empate
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={editingMaster.inscripcionesAbiertas}
                    onChange={(e) => setEditingMaster({ ...editingMaster, inscripcionesAbiertas: e.target.checked })}
                  />
                  Inscripciones abiertas
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={editingMaster.modulosActivos.tesoreria}
                    onChange={(e) =>
                      setEditingMaster({
                        ...editingMaster,
                        modulosActivos: { ...editingMaster.modulosActivos, tesoreria: e.target.checked }
                      })
                    }
                  />
                  Tesorería
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={editingMaster.modulosActivos.carneDigitalQR}
                    onChange={(e) =>
                      setEditingMaster({
                        ...editingMaster,
                        modulosActivos: { ...editingMaster.modulosActivos, carneDigitalQR: e.target.checked }
                      })
                    }
                  />
                  Carné QR
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingMaster(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black"
                >
                  Guardar Cambios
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

  const redesActivas = Object.entries(torneo.identidad?.redesSociales || {}).filter(([, val]) => val?.activa && val?.url);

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

            {isAdmin && (<a href="/?panel=organizador" className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold">Mis Torneos</a>)} {isAdmin ? (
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
            {tab === "jornadas" && (() => {
              const partidosAll = torneo.partidos || [];
              const equiposAll = torneo.equipos || [];

              const jornadasUnicas = useMemo(() => {
                const setJ = new Set();
                partidosAll.forEach((p) => {
                  if (p.jornada) setJ.add(p.jornada);
                });
                return Array.from(setJ);
              }, [partidosAll]);

              const partidosFiltrados = useMemo(() => {
                if (filtroJornada === "todas") return partidosAll;
                if (filtroJornada === "jugados") return partidosAll.filter((p) => p.estado === "jugado");
                if (filtroJornada === "pendientes") return partidosAll.filter((p) => p.estado !== "jugado");
                return partidosAll.filter((p) => p.jornada === filtroJornada);
              }, [partidosAll, filtroJornada]);

              const buscarAntecedentes = (aId, bId, excludeId = null) => {
                if (!aId || !bId || aId === bId) return [];
                return partidosAll.filter((p) => {
                  if (excludeId && p.id === excludeId) return false;
                  const match = (p.localId === aId && p.visitanteId === bId) || (p.localId === bId && p.visitanteId === aId);
                  return match;
                });
              };

              const antecedentesModalNuevo = buscarAntecedentes(nuevoPartido.localId, nuevoPartido.visitanteId);

              const generarFechasSugeridas = () => {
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
                guardarTorneo({ ...torneo, partidos: [...partidosAll, oficial] });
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
                guardarTorneo({ ...torneo, partidos: [...partidosAll, ...oficiales] });
                setFechasSugeridas((prev) => prev.filter((x) => x.jornada !== jornadaSug));
              };

              const generarRondaSiguiente = (e) => {
                e.preventDefault();
                const clasificados = [];
                Object.keys(tablasPorGrupo).forEach((g) => {
                  (tablasPorGrupo[g] || []).slice(0, 4).forEach((eq) => clasificados.push(eq));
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

                guardarTorneo({ ...torneo, partidos: [...partidosAll, ...nuevosCruces] });
                setFiltroJornada(nuevosCruces[0].jornada);
                alert(`Se generaron ${nuevosCruces.length} partidos para "${rondaSiguienteForm.nombreRonda}".`);
              };

              const bloquesSugeridos = Array.from(new Set(fechasSugeridas.map((s) => s.jornada)));

              return (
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
                        guardarTorneo({ ...torneo, partidos: [creado, ...partidosAll] });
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
                          {equiposAll.map((eq) => (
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
                          {equiposAll.map((eq) => (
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

                  {/* Filtro de jornadas e histórico */}
                  <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1">
                    {[
                      { id: "todas", label: `Todas (${partidosAll.length})` },
                      { id: "jugados", label: `Histórico Jugados (${partidosAll.filter((p) => p.estado === "jugado").length})` },
                      { id: "pendientes", label: `Próximos (${partidosAll.filter((p) => p.estado !== "jugado").length})` },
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
                                  guardarTorneo({ ...torneo, partidos: partidosAll.filter((x) => x.id !== p.id) })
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

                  {/* Generador de rondas siguientes / fases finales */}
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
              );
            })()}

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

            {tab === "tesoreria" && isAdmin && (() => {
              const cfgFin = {
                valorInscripcion: Number(torneo.configFinanciera?.valorInscripcion ?? 350000),
                valorArbitraje: Number(torneo.configFinanciera?.valorArbitraje ?? 50000),
                cobrarTarjetas: Boolean(torneo.configFinanciera?.cobrarTarjetas ?? true),
                valorAmarilla: Number(torneo.configFinanciera?.valorAmarilla ?? 10000),
                valorRoja: Number(torneo.configFinanciera?.valorRoja ?? 20000)
              };
              const movs = torneo.movimientosTesoreria || [];
              const equipos = torneo.equipos || [];

              const totalInscripciones = equipos.reduce((acc, e) => acc + Number(e.abonoInscripcion || 0), 0);
              const totalPendienteInsc = equipos.reduce(
                (acc, e) => acc + Math.max(0, cfgFin.valorInscripcion - Number(e.abonoInscripcion || 0)),
                0
              );
              const totalArbitrajes = equipos.reduce((acc, e) => acc + Number(e.arbitrajesPagados || 0), 0);
              const totalTarjetasPagadas = equipos.reduce((acc, e) => acc + Number(e.tarjetasPagadas || 0), 0);
              const totalTarjetasDeuda = equipos.reduce((acc, e) => acc + Number(e.deudaTarjetas || 0), 0);
              const totalCaja = totalInscripciones + totalArbitrajes + totalTarjetasPagadas;

              const actualizarCfgFin = (patch) => {
                guardarTorneo({
                  ...torneo,
                  configFinanciera: { ...cfgFin, ...patch }
                });
              };

              const registrarMovimiento = (e) => {
                e.preventDefault();
                if (!movForm.equipoId) return;
                const montoNum = Number(movForm.monto || 0);
                if (montoNum <= 0) return;

                const eqTarget = equipos.find((x) => x.id === movForm.equipoId);
                if (!eqTarget) return;

                const nuevosEquipos = equipos.map((eq) => {
                  if (eq.id !== movForm.equipoId) return eq;
                  const next = { ...eq };
                  if (movForm.tipo === "abono_inscripcion") {
                    next.abonoInscripcion = Number(eq.abonoInscripcion || 0) + montoNum;
                    next.deudaPendiente = Math.max(0, cfgFin.valorInscripcion - next.abonoInscripcion);
                  } else if (movForm.tipo === "pago_arbitraje") {
                    next.arbitrajesPagados = Number(eq.arbitrajesPagados || 0) + montoNum;
                    next.arbitrajesCount = Number(eq.arbitrajesCount || 0) + 1;
                  } else if (movForm.tipo === "cargo_amarilla" || movForm.tipo === "cargo_roja") {
                    next.deudaTarjetas = Number(eq.deudaTarjetas || 0) + montoNum;
                  } else if (movForm.tipo === "pago_tarjetas") {
                    next.tarjetasPagadas = Number(eq.tarjetasPagadas || 0) + montoNum;
                    next.deudaTarjetas = Math.max(0, Number(eq.deudaTarjetas || 0) - montoNum);
                  }
                  return next;
                });

                const nuevoMov = {
                  id: `mov_${Date.now()}`,
                  fecha: new Date().toLocaleDateString("es-CO"),
                  equipoId: movForm.equipoId,
                  equipoNombre: eqTarget.nombre,
                  tipo: movForm.tipo,
                  monto: montoNum,
                  nota: movForm.nota.trim()
                };

                guardarTorneo({
                  ...torneo,
                  equipos: nuevosEquipos,
                  movimientosTesoreria: [nuevoMov, ...movs]
                });
                setMovForm({ ...movForm, monto: "", nota: "" });
              };

              const eliminarMovimiento = (mov) => {
                if (!window.confirm(`¿Revertir movimiento de $${mov.monto.toLocaleString()} (${mov.equipoNombre})?`)) return;
                const nuevosEquipos = equipos.map((eq) => {
                  if (eq.id !== mov.equipoId) return eq;
                  const next = { ...eq };
                  if (mov.tipo === "abono_inscripcion") {
                    next.abonoInscripcion = Math.max(0, Number(eq.abonoInscripcion || 0) - mov.monto);
                    next.deudaPendiente = Math.max(0, cfgFin.valorInscripcion - next.abonoInscripcion);
                  } else if (mov.tipo === "pago_arbitraje") {
                    next.arbitrajesPagados = Math.max(0, Number(eq.arbitrajesPagados || 0) - mov.monto);
                    next.arbitrajesCount = Math.max(0, Number(eq.arbitrajesCount || 0) - 1);
                  } else if (mov.tipo === "cargo_amarilla" || mov.tipo === "cargo_roja") {
                    next.deudaTarjetas = Math.max(0, Number(eq.deudaTarjetas || 0) - mov.monto);
                  } else if (mov.tipo === "pago_tarjetas") {
                    next.tarjetasPagadas = Math.max(0, Number(eq.tarjetasPagadas || 0) - mov.monto);
                    next.deudaTarjetas = Number(eq.deudaTarjetas || 0) + mov.monto;
                  }
                  return next;
                });
                guardarTorneo({
                  ...torneo,
                  equipos: nuevosEquipos,
                  movimientosTesoreria: movs.filter((m) => m.id !== mov.id)
                });
              };

              const tipoLabel = {
                abono_inscripcion: "Abono Inscripción",
                pago_arbitraje: "Pago Arbitraje",
                cargo_amarilla: "Multa Tarjeta Amarilla",
                cargo_roja: "Multa Tarjeta Roja",
                pago_tarjetas: "Pago Deuda Tarjetas"
              };

              return (
                <div className="space-y-6">
                  {/* 1. Resumen Financiero */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-4">
                      <span className="text-[11px] font-bold text-slate-400">Total en Caja</span>
                      <p className="text-xl font-black text-emerald-400 mt-1">${totalCaja.toLocaleString()}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-900 border border-amber-500/30 p-4">
                      <span className="text-[11px] font-bold text-slate-400">Saldo Inscripciones</span>
                      <p className="text-xl font-black text-amber-400 mt-1">${totalPendienteInsc.toLocaleString()}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-900 border border-cyan-500/30 p-4">
                      <span className="text-[11px] font-bold text-slate-400">Recaudo Arbitrajes</span>
                      <p className="text-xl font-black text-cyan-400 mt-1">${totalArbitrajes.toLocaleString()}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
                      <span className="text-[11px] font-bold text-slate-400">Tarjetas (Pagado / Deuda)</span>
                      <p className="text-sm font-black text-white mt-1.5">
                        <span className="text-emerald-400">${totalTarjetasPagadas.toLocaleString()}</span>
                        {" / "}
                        <span className="text-red-400">${totalTarjetasDeuda.toLocaleString()}</span>
                      </p>
                    </div>
                  </div>

                  {/* 2. Configuración de Tarifas */}
                  <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-black text-white text-sm">Tarifas del Campeonato (Inscripción, Arbitraje y Tarjetas)</h3>
                      <label className="flex items-center gap-2 text-xs font-bold text-amber-300">
                        <input
                          type="checkbox"
                          checked={cfgFin.cobrarTarjetas}
                          onChange={(e) => actualizarCfgFin({ cobrarTarjetas: e.target.checked })}
                        />
                        Cobrar multas por tarjetas
                      </label>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="block text-slate-400 mb-1">Valor Inscripción ($)</label>
                        <input
                          type="number"
                          min={0}
                          value={cfgFin.valorInscripcion}
                          onChange={(e) => actualizarCfgFin({ valorInscripcion: Number(e.target.value) })}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Valor Arbitraje ($)</label>
                        <input
                          type="number"
                          min={0}
                          value={cfgFin.valorArbitraje}
                          onChange={(e) => actualizarCfgFin({ valorArbitraje: Number(e.target.value) })}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                        />
                      </div>
                      {cfgFin.cobrarTarjetas && (
                        <>
                          <div>
                            <label className="block text-amber-400 mb-1">Tarjeta Amarilla ($)</label>
                            <input
                              type="number"
                              min={0}
                              value={cfgFin.valorAmarilla}
                              onChange={(e) => actualizarCfgFin({ valorAmarilla: Number(e.target.value) })}
                              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-red-400 mb-1">Tarjeta Roja ($)</label>
                            <input
                              type="number"
                              min={0}
                              value={cfgFin.valorRoja}
                              onChange={(e) => actualizarCfgFin({ valorRoja: Number(e.target.value) })}
                              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* 3. Registrar Movimiento */}
                  <form onSubmit={registrarMovimiento} className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-5 space-y-3">
                    <h3 className="font-black text-emerald-400 text-xs uppercase">+ Registrar Abono, Arbitraje o Tarjeta</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
                      <select
                        required
                        value={movForm.equipoId}
                        onChange={(e) => setMovForm({ ...movForm, equipoId: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      >
                        <option value="">Selecciona Equipo...</option>
                        {equipos.map((eq) => (
                          <option key={eq.id} value={eq.id}>{eq.nombre}</option>
                        ))}
                      </select>
                      <select
                        value={movForm.tipo}
                        onChange={(e) => {
                          const t = e.target.value;
                          let auto = "";
                          if (t === "pago_arbitraje") auto = String(cfgFin.valorArbitraje);
                          if (t === "cargo_amarilla") auto = String(cfgFin.valorAmarilla);
                          if (t === "cargo_roja") auto = String(cfgFin.valorRoja);
                          setMovForm({ ...movForm, tipo: t, monto: auto || movForm.monto });
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      >
                        <option value="abono_inscripcion">Abono Inscripción</option>
                        <option value="pago_arbitraje">Pago Arbitraje</option>
                        {cfgFin.cobrarTarjetas && <option value="cargo_amarilla">Cargar Tarjeta Amarilla</option>}
                        {cfgFin.cobrarTarjetas && <option value="cargo_roja">Cargar Tarjeta Roja</option>}
                        {cfgFin.cobrarTarjetas && <option value="pago_tarjetas">Pago Deuda Tarjetas</option>}
                      </select>
                      <input
                        required
                        type="number"
                        min={1}
                        placeholder="Valor ($)"
                        value={movForm.monto}
                        onChange={(e) => setMovForm({ ...movForm, monto: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                      />
                      <input
                        type="text"
                        placeholder="Nota (ej. Fecha 3 / Nequi)"
                        value={movForm.nota}
                        onChange={(e) => setMovForm({ ...movForm, nota: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      />
                      <button type="submit" className="py-2 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black">
                        Guardar
                      </button>
                    </div>
                  </form>

                  {/* 4. Estado de Cuenta por Equipo */}
                  <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
                    <h3 className="font-black text-white text-sm mb-4">Estado de Cuenta por Equipo</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="text-slate-400 border-b border-slate-800">
                          <tr>
                            <th className="py-2 pr-3">Equipo</th>
                            <th className="py-2 pr-3">Inscripción (Abonado / Saldo)</th>
                            <th className="py-2 pr-3">Arbitrajes Pagados</th>
                            {cfgFin.cobrarTarjetas && <th className="py-2 pr-3">Tarjetas (Deuda)</th>}
                            <th className="py-2">Cobro</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {equipos.map((eq) => {
                            const abono = Number(eq.abonoInscripcion || 0);
                            const saldoInsc = Math.max(0, cfgFin.valorInscripcion - abono);
                            const deudaTarj = Number(eq.deudaTarjetas || 0);
                            const totalDebe = saldoInsc + deudaTarj;
                            return (
                              <tr key={eq.id}>
                                <td className="py-2.5 pr-3 font-bold text-white">{eq.nombre}</td>
                                <td className="py-2.5 pr-3 font-mono">
                                  <span className="text-emerald-400">${abono.toLocaleString()}</span>
                                  {" / "}
                                  <span className={saldoInsc > 0 ? "text-amber-400 font-bold" : "text-slate-500"}>
                                    ${saldoInsc.toLocaleString()}
                                  </span>
                                </td>
                                <td className="py-2.5 pr-3 font-mono text-cyan-400">
                                  ${Number(eq.arbitrajesPagados || 0).toLocaleString()} ({eq.arbitrajesCount || 0})
                                </td>
                                {cfgFin.cobrarTarjetas && (
                                  <td className="py-2.5 pr-3 font-mono">
                                    <span className={deudaTarj > 0 ? "text-red-400 font-bold" : "text-slate-500"}>
                                      ${deudaTarj.toLocaleString()}
                                    </span>
                                  </td>
                                )}
                                <td className="py-2.5">
                                  {eq.telefono ? (
                                    <a
                                      href={`https://wa.me/57${eq.telefono.replace(/\D/g, "")}?text=${encodeURIComponent(
                                        `Hola ${eq.delegado || eq.nombre}, estado de cuenta en ${torneo.identidad?.nombreTorneo}:\n• Saldo Inscripción: $${saldoInsc.toLocaleString()}\n• Deuda Tarjetas: $${deudaTarj.toLocaleString()}\n• Total pendiente: $${totalDebe.toLocaleString()}`
                                      )}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 font-bold"
                                    >
                                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                                    </a>
                                  ) : (
                                    <span className="text-slate-600">Sin tel.</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 5. Historial de Movimientos */}
                  {movs.length > 0 && (
                    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
                      <h3 className="font-black text-white text-sm mb-3">Últimos Movimientos ({movs.length})</h3>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {movs.map((m) => (
                          <div key={m.id} className="flex items-center justify-between py-2 border-b border-slate-800 text-xs">
                            <div>
                              <span className="font-bold text-white">{m.equipoNombre}</span>
                              <span className="text-slate-400"> · {tipoLabel[m.tipo] || m.tipo}</span>
                              {m.nota && <span className="text-slate-500"> ({m.nota})</span>}
                              <span className="block text-[10px] text-slate-500">{m.fecha}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className={`font-mono font-bold ${m.tipo.startsWith("cargo_") ? "text-red-400" : "text-emerald-400"}`}>
                                {m.tipo.startsWith("cargo_") ? "-" : "+"}${Number(m.monto).toLocaleString()}
                              </span>
                              <button
                                onClick={() => eliminarMovimiento(m)}
                                className="text-slate-500 hover:text-red-400"
                                title="Revertir movimiento"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {tab === "ajustes" && isAdmin && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                  <h3 className="font-black text-white text-sm">Datos Generales, Tipo de Torneo, Categoría y Reglas</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">Nombre del Torneo</label>
                      <input
                        type="text"
                        value={torneo.identidad?.nombreTorneo || ""}
                        onChange={(e) =>
                          guardarTorneo({ ...torneo, identidad: { ...torneo.identidad, nombreTorneo: e.target.value } })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Organizador</label>
                      <input
                        type="text"
                        value={torneo.identidad?.organizador || ""}
                        onChange={(e) =>
                          guardarTorneo({ ...torneo, identidad: { ...torneo.identidad, organizador: e.target.value } })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Tipo de Torneo (Modalidad)</label>
                      <select
                        value={torneo.configuracionDeportiva?.modalidadFutbol || "banquitas"}
                        onChange={(e) =>
                          guardarTorneo({
                            ...torneo,
                            configuracionDeportiva: { ...torneo.configuracionDeportiva, modalidadFutbol: e.target.value }
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      >
                        <option value="banquitas">Banquitas</option>
                        <option value="microfutbol">Microfútbol / Futsal</option>
                        <option value="futbol_5">Fútbol 5</option>
                        <option value="futbol_7">Fútbol 7</option>
                        <option value="futbol_8">Fútbol 8</option>
                        <option value="futbol_11">Fútbol 11</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Categoría</label>
                      <select
                        value={torneo.configuracionDeportiva?.categoria || "unica"}
                        onChange={(e) =>
                          guardarTorneo({
                            ...torneo,
                            configuracionDeportiva: { ...torneo.configuracionDeportiva, categoria: e.target.value }
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      >
                        <option value="unica">Única / Libre</option>
                        <option value="infantil">Infantil</option>
                        <option value="juvenil">Juvenil</option>
                        <option value="master">Máster (+35)</option>
                        <option value="senior">Senior (+40)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Rama</label>
                      <select
                        value={torneo.configuracionDeportiva?.rama || "Masculino"}
                        onChange={(e) =>
                          guardarTorneo({
                            ...torneo,
                            configuracionDeportiva: { ...torneo.configuracionDeportiva, rama: e.target.value }
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                      >
                        <option value="Masculino">Masculino</option>
                        <option value="Femenino">Femenino</option>
                        <option value="Mixto">Mixto</option>
                      </select>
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
                          sedes[0] = { ...(sedes[0] || { id: "sede_1", direccion: torneo.ciudad || "", mapsUrl: "", wazeUrl: "" }), nombre: e.target.value };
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
                      <label className="block text-slate-400 mb-1">Puntos por Empate / Extra Penaltis</label>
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
                      Definición por penaltis en empates (+1 pt)
                    </label>
                    <label className="flex items-center gap-2 font-bold">
                      <input
                        type="checkbox"
                        checked={Boolean(torneo.inscripcionesAbiertas)}
                        onChange={(e) => guardarTorneo({ ...torneo, inscripcionesAbiertas: e.target.checked })}
                      />
                      Mostrar en portada como &quot;Inscripciones Abiertas&quot;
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
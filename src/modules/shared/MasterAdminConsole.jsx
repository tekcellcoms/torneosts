import { generarSlug9Letras } from "../../utils/slugGenerator";
import MasterTorneosPanel from "../master/MasterTorneosPanel";
import React, { useEffect, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db, uploadMediaToCloudinary } from "../../firebase";
import { validarImagenPublicidad } from "./validarImagenPublicidad";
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
  ExternalLink,
  Share2,
  AlertTriangle,
  ShieldCheck
} from "lucide-react";

const LETRAS_GRUPOS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];
const DEFAULT_CATALOGO_PLANES = {
  planes: {
    poc: { id: "poc", nombre: "PoC Prueba 30 Días", torneos: "1 torneo (16 eq.)", descripcion: "Prueba gratuita por 30 días con todas las herramientas activas.", nivel: 0, maxTorneos: 1, cupoEquipos: 16, mensual: 0, trimestral: 0, visible: true, incluidos: ["tesoreria", "juegoLimpio", "carneQR", "estadisticasPro", "publicidadPropia", "planilleroCancha", "placasGraficasPro"] },
    esencial: { id: "esencial", nombre: "Plan Esencial", torneos: "1 torneo (32 eq.)", descripcion: "Ideal para un campeonato individual con tablas, fixture y planillas blindadas.", nivel: 1, maxTorneos: 1, cupoEquipos: 32, mensual: 39900, trimestral: 99000, visible: true, incluidos: [] },
    cancha: { id: "cancha", nombre: "Plan Cancha", torneos: "1 a 3 torneos (32 eq.)", descripcion: "Pensado para canchas sintéticas y organizadores con hasta 3 torneos simultáneos.", nivel: 2, maxTorneos: 3, cupoEquipos: 32, mensual: 69900, trimestral: 179000, visible: true, incluidos: ["juegoLimpio", "estadisticasPro", "planilleroCancha"] },
    liga: { id: "liga", nombre: "Plan Liga", torneos: "3 a 6 torneos (64 eq.)", descripcion: "Operación multi-torneo con todos los módulos Pro, Carné QR y publicidad propia.", nivel: 3, maxTorneos: 6, cupoEquipos: 64, mensual: 119900, trimestral: 299000, visible: true, incluidos: ["tesoreria", "juegoLimpio", "carneQR", "estadisticasPro", "ampliacion64", "publicidadPropia", "planilleroCancha", "placasGraficasPro"] },
    corporativo: { id: "corporativo", nombre: "Plan Corporativo", torneos: "+6 torneos (+64 eq.)", descripcion: "Capacidad ilimitada para ligas, cajas de compensación y complejos deportivos.", nivel: 4, maxTorneos: 99, cupoEquipos: 128, mensual: 199900, trimestral: 499000, visible: true, incluidos: ["tesoreria", "juegoLimpio", "carneQR", "estadisticasPro", "ampliacion64", "publicidadPropia", "planilleroCancha", "placasGraficasPro"] }
  },
  addons: [
    { id: "tesoreria", nombre: "Tesorería Pro (Nequi, Bre-B, Arbitrajes y Multas)", descripcion: "Control de inscripciones, abonos, arbitrajes automáticos y estado de cuenta WhatsApp.", mensual: 19900, trimestral: 49900, visible: true },
    { id: "juegoLimpio", nombre: "Juego Limpio y Disciplina (Tarjetas, Sanciones y Boletín)", descripcion: "Control de amarillas, azules, rojas, suspensiones automáticas y ranking Fair Play.", mensual: 12900, trimestral: 32900, visible: true },
    { id: "carneQR", nombre: "Carné Digital QR y Verificación en Cancha", descripcion: "Credencial digital con código QR y semáforo de habilitación en tiempo real.", mensual: 9900, trimestral: 24900, visible: true },
    { id: "estadisticasPro", nombre: "Estadísticas Pro (Goleadores y Valla Menos Vencida)", descripcion: "Registro de goles individuales y tablas públicas de goleadores y vallas.", mensual: 9900, trimestral: 24900, visible: true },
    { id: "planilleroCancha", nombre: "Modo Planillero / Árbitro en Cancha", descripcion: "Acceso con PIN temporal por partido para registrar goles, tarjetas y marcador desde el celular sin ver tesorería.", mensual: 14900, trimestral: 37900, visible: true },
    { id: "placasGraficasPro", nombre: "Placas Gráficas Pro para Redes y WhatsApp", descripcion: "Descarga en 1 clic de imágenes PNG de resultados, tabla y próxima fecha con logos de patrocinadores.", mensual: 12900, trimestral: 32900, visible: true },
    { id: "ampliacion64", nombre: "Ampliación de Cupo (32 → 64 Equipos)", descripcion: "Amplía el límite de equipos inscritos en planes Esencial o Cancha.", mensual: 20000, trimestral: 49000, visible: true },
    { id: "publicidadPropia", nombre: "Gestión de Publicidad y Patrocinadores Propios", descripcion: "Habilita espacios propios para banners de patrocinadores dentro de tus torneos.", mensual: 14900, trimestral: 36900, visible: true }
  ],
  setupLlaveEnMano: 49900
};

const generarPinAleatorio = () => String(Math.floor(1000 + Math.random() * 9000));

export default function MasterAdminConsole({ onBackToPortal }) {
  const [masterAuthenticated, setMasterAuthenticated] = useState(
    () => sessionStorage.getItem("torneosts_master_auth") === "true"
  );
  const [masterCreds, setMasterCreds] = useState({ usuario: "admin", clave: "TorneosTS2026*" });
  const [solicitudesPlanMaster, setSolicitudesPlanMaster] = useState([]);
  const [catalogoPlanesForm, setCatalogoPlanesForm] = useState(DEFAULT_CATALOGO_PLANES);
  const [guardandoCatalogoPlanes, setGuardandoCatalogoPlanes] = useState(false);
  const [nuevoPlanDraft, setNuevoPlanDraft] = useState({ activo: false, id: "", nombre: "", torneos: "1 torneo (32 eq.)", descripcion: "", nivel: 5, maxTorneos: 2, cupoEquipos: 32, mensual: 49900, trimestral: 129000 });
  const [nuevoAddonDraft, setNuevoAddonDraft] = useState({ activo: false, id: "", nombre: "", descripcion: "", mensual: 12900, trimestral: 32900 });
  const [analiticaPortal, setAnaliticaPortal] = useState({ visitasPortada: 0, visitasPorTorneo: {}, logsAcceso: [] });
  const [downgradePendiente, setDowngradePendiente] = useState(null);
  const [confirmarDowngradeCheck, setConfirmarDowngradeCheck] = useState(false);
  const [contactoMasterForm, setContactoMasterForm] = useState({
    empresa: "TEKCELLCOM Solutions",
    correo: "info@tekcellcom.co",
    celularWhatsapp: "3000000000",
    telefonoAlterno: "",
    ciudad: "Bogotá, Colombia",
    horario: "Lunes a Domingo · 8:00 AM - 9:00 PM",
    instagram: "",
    facebook: "",
    tiktok: "",
    youtube: "",
    linkedin: ""
  });
  const [masterLoginForm, setMasterLoginForm] = useState({ usuario: "", clave: "" });
  const [todosTorneos, setTodosTorneos] = useState([]);
  const [organizadores, setOrganizadores] = useState([]);
  const [publicidadGlobalLista, setPublicidadGlobalLista] = useState([]);
  const [pagosSaas, setPagosSaas] = useState([]);
  const [masterTab, setMasterTab] = useState("torneos");
  const [aliadosReferidos, setAliadosReferidos] = useState([]);
  const generarCodigoAliadoPorCelular = (rol, celular) => {
    const pref = rol === "planillero" ? "PLN" : "ARB";
    const digitos = (celular || "").replace(/\D/g, "");
    const ultimos4 = digitos.length >= 4 ? digitos.slice(-4) : "";
    return ultimos4 ? `${pref}-${ultimos4}` : "";
  };
  const [aliadoForm, setAliadoForm] = useState({
    id: "",
    nombre: "",
    rol: "arbitro",
    celular: "",
    codigo: "",
    porcentajeComision: 15,
    medioPago: "",
    activo: true
  });
  const [editTorneoMaster, setEditTorneoMaster] = useState(null);
  const [nuevaSedeMaster, setNuevaSedeMaster] = useState({ nombre: "", direccion: "", mapsUrl: "" });
  const [nuevoEquipoMaster, setNuevoEquipoMaster] = useState({ nombre: "", grupo: "A", delegado: "", telefono: "" });
  const [editOrgForm, setEditOrgForm] = useState({
    id: "",
    nombre: "",
    club: "",
    celular: "",
    correo: "",
    pinMaestro: generarPinAleatorio(),
    planComercial: "Plan 1-3 Torneos (32 eq.)",
    valorPlan: 120000,
    maxTorneos: 3,
    maxEquipos: 32,
    fechaProximoPago: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
    estado: "activo"
  });
  const [pagoSaasForm, setPagoSaasForm] = useState({
    organizatorId: "",
    tipo: "abono_plan",
    monto: "",
    medioPago: "Nequi",
    nota: ""
  });
  const [uploading, setUploading] = useState(false);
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
    modoVisual: "carrusel",
    tituloArticulo: "",
    urlDestino: "",
    imagenUrl: "",
    modalidad: "todas",
    categoria: "todas"
  });

  useEffect(() => {
    const unsubCatalogoPlanes = onSnapshot(doc(db, "configuracion_web", "planes_catalogo"), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setCatalogoPlanesForm({
          planes: { ...DEFAULT_CATALOGO_PLANES.planes, ...(d.planes || {}) },
          addons: Array.isArray(d.addons) && d.addons.length > 0
            ? [
                ...d.addons,
                ...DEFAULT_CATALOGO_PLANES.addons.filter((defA) => !d.addons.some((x) => x.id === defA.id))
              ]
            : DEFAULT_CATALOGO_PLANES.addons,
          setupLlaveEnMano: typeof d.setupLlaveEnMano === "number" ? d.setupLlaveEnMano : DEFAULT_CATALOGO_PLANES.setupLlaveEnMano
        });
      }
    });

    const unsubSolicitudesPlan = onSnapshot(collection(db, "solicitudes_plan"), (snap) => {
      const lista = [];
      snap.forEach((d) => lista.push({ id: d.id, ...d.data() }));
      lista.sort((a, b) => (b.creadoEn || "").localeCompare(a.creadoEn || ""));
      setSolicitudesPlanMaster(lista);
    });

    const unsubCreds = onSnapshot(doc(db, "configuracion_web", "master_auth"), (snap) => {
      if (snap.exists() && snap.data().usuario && snap.data().clave) {
        setMasterCreds({ usuario: snap.data().usuario, clave: snap.data().clave });
      }
    });

    const unsubContactoMaster = onSnapshot(doc(db, "configuracion_web", "contacto_master"), (snap) => {
      if (snap.exists()) {
        setContactoMasterForm((prev) => ({ ...prev, ...snap.data() }));
      }
    });

    const unsubPubGlobal = onSnapshot(collection(db, "publicidad_global"), (snap) => {
      const listaPub = [];
      snap.forEach((d) => listaPub.push({ id: d.id, ...d.data() }));
      setPublicidadGlobalLista(listaPub);
    });

    const unsubOrgs = onSnapshot(collection(db, "organizers"), (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      setOrganizadores(list);
    });

    const unsubAll = onSnapshot(collection(db, "tournaments"), (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ slug: d.id, ...d.data() }));
      setTodosTorneos(list);
    });

    const unsubPagosSaas = onSnapshot(doc(db, "configuracion_web", "tesoreria_saas"), (snap) => {
      if (snap.exists() && Array.isArray(snap.data().movimientos)) {
        setPagosSaas(snap.data().movimientos);
      }
    });

    const unsubAnalitica = onSnapshot(doc(db, "analitica_portal", "resumen_global"), (snap) => {
      if (snap.exists()) {
        setAnaliticaPortal((prev) => ({ ...prev, ...snap.data() }));
      }
    });

    const unsubAliados = onSnapshot(collection(db, "aliados_referidos"), (snap) => {
      const listaAliados = [];
      snap.forEach((d) => listaAliados.push({ id: d.id, ...d.data() }));
      listaAliados.sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""));
      setAliadosReferidos(listaAliados);
    });

    return () => {
      unsubCatalogoPlanes();
      unsubSolicitudesPlan();
      unsubCreds();
      unsubContactoMaster();
      unsubPubGlobal();
      unsubOrgs();
      unsubAll();
      unsubPagosSaas();
      unsubAnalitica();
      unsubAliados();
    };
  }, []);
    if (!masterAuthenticated) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (
                masterLoginForm.usuario.trim() === masterCreds.usuario &&
                masterLoginForm.clave === masterCreds.clave
              ) {
                setMasterAuthenticated(true);
                sessionStorage.setItem("torneosts_master_auth", "true");
              } else {
                alert("Usuario o contraseña de Master Admin incorrectos.");
              }
            }}
            className="w-full max-w-sm bg-slate-900 border border-amber-500/40 rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center gap-2 text-amber-400">
              <ShieldCheck className="w-6 h-6" />
              <div>
                <h2 className="text-lg font-black text-white">Consola Master Admin</h2>
                <p className="text-[11px] text-slate-400">Acceso restringido · torneo.live</p>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Usuario Master</label>
              <input
                type="text"
                required
                autoFocus
                placeholder="admin"
                value={masterLoginForm.usuario}
                onChange={(e) => setMasterLoginForm({ ...masterLoginForm, usuario: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Contraseña</label>
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={masterLoginForm.clave}
                onChange={(e) => setMasterLoginForm({ ...masterLoginForm, clave: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onBackToPortal}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Volver
              </button>
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black">
                Ingresar
              </button>
            </div>
          </form>
        </div>
      );
    }

    const abrirNuevoTorneoMaster = () => {
      setEditTorneoMaster({
        esNuevo: true,
        slug: "",
      deporte: "futbol",
        identidad: {
          nombreTorneo: "",
          nombreBloqueado: true,
          organizador: "",
          frase: "Torneo oficial en tiempo real",
          celularContacto: "",
          colorPrimario: "#10b981",
          logoUrl: "",
          redesSociales: { whatsapp: "", instagram: "", facebook: "", youtube: "", tiktok: "" },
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
          numeroEquiposObjetivo: 16,
        numeroGrupos: 2,
        fasesTorneo: "grupos_y_llaves_ida_vuelta",
        maxJugadoresPorEquipo: 12,
        permitirExcepcionesEdad: false,
        cantidadExcepcionesEdad: 2,
        edadMinimaExcepcion: 38
      },
      reglasJuego: {
        puntosVictoria: 3, puntosEmpate: 1, puntosDerrota: 0, tarjetasAmarillasSuspension: 3,
        modulosActivos: {
          tesoreria: false,
          juegoLimpio: false,
          carneDigitalQR: false,
          estadisticasPro: false,
          publicidadPropia: false,
          planilleroCancha: false,
          placasGraficasPro: false
        }
      },
      suscripcion: {
        plan: "esencial",
        planNombre: "Plan Esencial",
        modo: "plan_pago",
        estado: "activo",
        fechaInicio: new Date().toISOString(),
        fechaVencimiento: new Date(Date.now() + 365 * 86400000).toISOString(),
        diasPruebaTotal: 30,
        limiteEquipos: 16,
        maxEquiposPorTorneo: 16
      },
        transmisionEnVivo: { activa: false, plataforma: "youtube", urlTransmision: "", tituloTransmision: "" },
        comunicados: [],
        movimientosTesoreria: [],
        equipos: [],
        partidos: []
      });
    };

    const sincronizarTorneoConOrganizador = async (slugTorneo, datosTorneo) => {
    const celLimpio = (datosTorneo.identidad?.celularContacto || "").replace(/\D/g, "");
    const nombreOrg = (datosTorneo.identidad?.organizador || "").trim();
    const pinTorneo = (datosTorneo.pinAdmin || "2026").trim();
    if (!celLimpio && !nombreOrg) return null;

    const orgExistente = organizadores.find(
      (o) =>
        (datosTorneo.organizadorId && o.id === datosTorneo.organizadorId) ||
        (celLimpio && (o.celular || "").replace(/\D/g, "") === celLimpio)
    );

    const orgIdFinal = orgExistente?.id || `org_${celLimpio || Date.now()}`;
    await setDoc(
      doc(db, "organizers", orgIdFinal),
      {
        nombre: nombreOrg || orgExistente?.nombre || "Organizador",
        club: orgExistente?.club || datosTorneo.identidad?.nombreTorneo || "",
        celular: celLimpio || orgExistente?.celular || "",
        correo: orgExistente?.correo || "",
        pinMaestro: pinTorneo || orgExistente?.pinMaestro || "2026",
        planComercial: orgExistente?.planComercial || (datosTorneo.suscripcion?.estado === "plan_pago" ? "1-3 Torneos · 32 eq." : "PoC 30 días"),
        valorPlan: Number(orgExistente?.valorPlan || 0),
        maxTorneos: Number(orgExistente?.maxTorneos || 3),
        maxEquipos: Number(datosTorneo.suscripcion?.limiteEquipos || orgExistente?.maxEquipos || 32),
        fechaProximoPago: orgExistente?.fechaProximoPago || "",
        estado: datosTorneo.suscripcion?.estado === "suspendido" ? "suspendido" : "activo"
      },
      { merge: true }
    );

    if (datosTorneo.organizadorId !== orgIdFinal) {
      await setDoc(doc(db, "tournaments", slugTorneo), { organizadorId: orgIdFinal }, { merge: true });
    }
    return orgIdFinal;
  };

  const handleSincronizarTodoMaster = async () => {
    let conteo = 0;
    for (const t of todosTorneos) {
      if (t.slug === "cop") continue;
      await sincronizarTorneoConOrganizador(t.slug, t);
      conteo++;
    }
    alert(`✓ Sincronización completada: ${conteo} campeonato(s) cruzados con el directorio de Organizadores.`);
  };

  const handleGuardarTorneoMaster = async (e) => {
    e.preventDefault();
    if (!editTorneoMaster?.identidad?.nombreTorneo) return;
    const slugFinal = editTorneoMaster.esNuevo
      ? editTorneoMaster.slug.trim()
        ? editTorneoMaster.slug.trim().toLowerCase()
        : generarSlug9Letras(
          editTorneoMaster.identidad.nombreTorneo,
          editTorneoMaster.deporte || editTorneoMaster.configuracionDeportiva?.deporte || "futbol",
          todosTorneos.map((x) => x.slug)
        )
      : editTorneoMaster.slug;

    const { esNuevo, slug, ...payload } = editTorneoMaster;
    await setDoc(doc(db, "tournaments", slugFinal), payload, { merge: true });
    await sincronizarTorneoConOrganizador(slugFinal, payload);
    setEditTorneoMaster(null);
    alert(`Torneo "${payload.identidad.nombreTorneo}" guardado y sincronizado con su organizador (?torneo=${slugFinal}).`);
  };

    const handleExportarTorneoJson = (t) => {
      const { slug, ...payload } = t;
      const fecha = new Date().toISOString().slice(0, 10);
      const blob = new Blob([JSON.stringify({ slug, ...payload }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `respaldo_${slug}_${fecha}.json`;
      a.click();
      URL.revokeObjectURL(url);
    };

    const handleExportarTodosTorneosJson = () => {
      const fecha = new Date().toISOString().slice(0, 10);
      const blob = new Blob([JSON.stringify(todosTorneos, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `respaldo_GLOBAL_torneosts_${fecha}.json`;
      a.click();
      URL.revokeObjectURL(url);
    };

    const handleRestaurarTorneoJson = async (t, file) => {
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        if (!data || typeof data !== "object" || !data.identidad || !Array.isArray(data.equipos)) {
          alert("El archivo JSON no tiene una estructura válida de torneo.");
          return;
        }
        const ok = confirm(
          `⚠️ RESTAURACIÓN MASTER\n\n¿Sobrescribir el torneo "${t.identidad?.nombreTorneo || t.slug}" (?torneo=${t.slug}) con los datos del archivo "${file.name}"?\n\nDeporte: ${data.deporte || "futbol"}\nEquipos en respaldo: ${data.equipos.length}\nPartidos en respaldo: ${(data.partidos || []).length}`
        );
        if (!ok) return;
        const { slug, ...payload } = data;
        await setDoc(doc(db, "tournaments", t.slug), payload);
        alert(`✓ Torneo "${t.identidad?.nombreTorneo || t.slug}" restaurado correctamente desde "${file.name}".`);
      } catch (err) {
        alert("Error leyendo o restaurando el archivo JSON: " + err.message);
      }
    };

    const handleAutorizarPoc = async (t) => {
      const ahora = new Date();
      const vence = new Date(ahora.getTime() + 30 * 86400000);
      await setDoc(
        doc(db, "tournaments", t.slug),
        {
          suscripcion: {
            ...t.suscripcion,
            estado: "activo",
            fechaInicio: ahora.toISOString(),
            fechaVencimiento: vence.toISOString()
          }
        },
        { merge: true }
      );
      alert(`PoC de "${t.identidad?.nombreTorneo}" autorizada por 30 días.`);
    };

    const handleReiniciarDemoDesdeCero = async () => {
    if (!confirm('¿Limpiar fechas, resultados y puntuaciones de Copa TS (?torneo=cop) conservando a Torneos TS (3001234567 · PIN 1234), equipos y jugadores?')) {
      return;
    }
    const demoActual = (todosTorneos || []).find((t) => t.slug === "cop") || null;
    const equiposConservados =
      demoActual?.equipos && demoActual.equipos.length > 0
        ? demoActual.equipos.map((eq) => ({
            ...eq,
            eliminadoEnFase: null,
            jugadores: (eq.jugadores || []).map((j) => ({ ...j }))
          }))
        : DEMO_TOURNAMENT_DATA.equipos;

    const identidadFija = {
      ...DEMO_TOURNAMENT_DATA.identidad,
      nombreTorneo: "Copa TS",
      organizador: "Torneos TS",
      celularContacto: "3001234567",
      emailContacto: "info@torneo.live"
    };

    await setDoc(doc(db, "tournaments", "cop"), {
      ...DEMO_TOURNAMENT_DATA,
      organizadorId: demoActual?.organizadorId || "org_3001234567",
      pinAdmin: "1234",
      identidad: identidadFija,
      equipos: equiposConservados
    });

    await setDoc(doc(db, "organizers", demoActual?.organizadorId || "org_3001234567"), {
      nombre: "Torneos TS",
      club: "Copa TS",
      celular: "3001234567",
      email: "info@torneo.live",
      planComercial: "poc",
      valorPlan: 0,
      pin: "1234",
      estado: "activo"
    }, { merge: true });

    alert("Copa TS (?torneo=cop) reiniciada desde cero conservando a Torneos TS (3001234567 · info@torneo.live · PIN 1234), equipos y jugadores.");
  };

    const handleActualizarPinRapido = async (slugTorneo, nuevoPin) => {
      if (!nuevoPin || !nuevoPin.trim()) return;
      await setDoc(doc(db, "tournaments", slugTorneo), { pinAdmin: nuevoPin.trim() }, { merge: true });
    };

    const handleGuardarOrganizador = async (e) => {
    e.preventDefault();
    if (!editOrgForm.nombre.trim()) return;
    const orgPrevio = organizadores.find((o) => o.id === editOrgForm.id);
    const celAnterior = (orgPrevio?.celular || "").replace(/\D/g, "");
    const celNuevo = editOrgForm.celular.trim().replace(/\D/g, "");
    const pinNuevo = editOrgForm.pinMaestro.trim() || generarPinAleatorio();
    const orgId = editOrgForm.id || `org_${celNuevo || Date.now()}`;

    await setDoc(
      doc(db, "organizers", orgId),
      {
        nombre: editOrgForm.nombre.trim(),
        club: editOrgForm.club.trim(),
        celular: celNuevo,
        correo: editOrgForm.correo.trim(),
        pinMaestro: pinNuevo,
        planComercial: editOrgForm.planComercial,
        valorPlan: Number(editOrgForm.valorPlan) || 0,
        maxTorneos: Number(editOrgForm.maxTorneos) || 3,
        maxEquipos: Number(editOrgForm.maxEquipos) || 32,
        fechaProximoPago: editOrgForm.fechaProximoPago,
        estado: editOrgForm.estado
      },
      { merge: true }
    );

    // Propagar actualización en cascada a todos los torneos vinculados a este organizador
    const torneosVinculados = todosTorneos.filter(
      (t) =>
        t.organizadorId === orgId ||
        (celAnterior && (t.identidad?.celularContacto || "").replace(/\D/g, "") === celAnterior) ||
        (celNuevo && (t.identidad?.celularContacto || "").replace(/\D/g, "") === celNuevo)
    );

    for (const t of torneosVinculados) {
      await setDoc(
        doc(db, "tournaments", t.slug),
        {
          organizadorId: orgId,
          pinAdmin: pinNuevo,
          identidad: {
            ...t.identidad,
            organizador: editOrgForm.nombre.trim(),
            celularContacto: celNuevo
          },
          suscripcion: {
            ...t.suscripcion,
            estado: editOrgForm.estado === "suspendido" ? "suspendido" : (t.suscripcion?.estado === "suspendido" ? "activo" : (t.suscripcion?.estado || "activo"))
          }
        },
        { merge: true }
      );
    }
      setEditOrgForm({
        id: "",
        nombre: "",
        club: "",
        celular: "",
        correo: "",
        pinMaestro: generarPinAleatorio(),
        planComercial: "Plan 1-3 Torneos (32 eq.)",
        valorPlan: 120000,
        maxTorneos: 3,
        maxEquipos: 32,
        fechaProximoPago: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
        estado: "activo"
      });
      alert("Organizador guardado.");
    };

    const handleRegistrarPagoSaas = async (e) => {
      e.preventDefault();
      if (!pagoSaasForm.organizadorId || !Number(pagoSaasForm.monto)) return;
      const nuevo = {
        id: `psaas_${Date.now()}`,
        organizadorId: pagoSaasForm.organizadorId,
        tipo: pagoSaasForm.tipo,
        monto: Number(pagoSaasForm.monto),
        medioPago: pagoSaasForm.medioPago,
        nota: pagoSaasForm.nota.trim(),
        fecha: new Date().toISOString()
      };
      await setDoc(doc(db, "configuracion_web", "tesoreria_saas"), { movimientos: [nuevo, ...pagosSaas] }, { merge: true });
      setPagoSaasForm({ ...pagoSaasForm, monto: "", nota: "" });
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
      const popId = `popup_${Date.now()}`;
    await setDoc(
      doc(db, "publicidad_global", popId),
      {
        titulo: popupForm.titulo,
        descripcion: popupForm.mensaje,
        enlaceUrl: popupForm.urlDestino || "",
        imagenUrl: "",
        ubicacion: "popup_modal",
        destino: popupForm.destino || "portada",
        activo: true,
        creadoEn: new Date().toISOString()
      },
      { merge: true }
    );
    alert("✓ Pop-up publicado en tiempo real en torneo.live.");
    setPopupForm({ ...popupForm, titulo: "", mensaje: "", urlDestino: "" });
  };

  const handleGuardarAd = async (e) => {
    e.preventDefault();
    if (!adForm.anunciante) return;
    const adId = `ad_${Date.now()}`;
    await setDoc(
      doc(db, "publicidad_global", adId),
      {
        titulo: adForm.anunciante,
        descripcion: adForm.tituloArticulo || "Aliado oficial de la red deportiva torneo.live",
        enlaceUrl: adForm.urlDestino || "",
        imagenUrl: adForm.imagenUrl || "",
        ubicacion: adForm.formato || "banner_horizontal",
          modoVisual: adForm.modoVisual || "carrusel",
        activo: true,
        creadoEn: new Date().toISOString()
      },
      { merge: true }
    );
    alert("✓ Banner publicitario publicado y visible en tiempo real.");
    setAdForm({ ...adForm, anunciante: "", tituloArticulo: "", urlDestino: "", imagenUrl: "" });
  };

  const handleEliminarPautaGlobal = async (adId) => {
    if (!confirm("¿Eliminar permanentemente esta pauta o pop-up de producción?")) return;
    const { deleteDoc } = await import("firebase/firestore");
    await deleteDoc(doc(db, "publicidad_global", adId));
  };

    const totalIngresosSaas = pagosSaas.reduce((s, x) => s + Number(x.monto || 0), 0);

    return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-amber-400">
              Consola Maestra SaaS · {contactoMasterForm.correo || "info@tekcellcom.co"}
            </span>
            <h1 className="text-2xl font-black text-white">Super Admin · TorneosTS (torneo.live)</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportarTodosTorneosJson}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-black text-emerald-300"
            >
              💾 Respaldo Total JSON
            </button>
            <button
              onClick={handleReiniciarDemoDesdeCero}
              className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-xs font-black text-cyan-300"
            >
              ↺ Limpiar Demo (?torneo=cop)
            </button>

            <button
              onClick={abrirNuevoTorneoMaster}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-black text-slate-950 inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Crear Torneo Manual
            </button>
            <button
              onClick={() => {
                sessionStorage.removeItem("torneosts_master_auth");
                setMasterAuthenticated(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-red-500/15 text-xs font-bold text-red-300"
            >
              Cerrar Sesión Master
            </button>
            <button
              onClick={onBackToPortal}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
            >
              ← torneo.live
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "torneos", label: `Torneos y Autorización PoC (${todosTorneos.length})` },
            { id: "organizadores", label: `Organizadores (${organizadores.length})` },
            { id: "aliados_referidos", label: `Aliados / Referidos (${aliadosReferidos.length})` },
            { id: "tesoreria_saas", label: "Tesorería Plataforma" },
            { id: "marketing", label: "Pop-ups y Pauta" },
            { id: "analitica_master", label: "Estadísticas y Accesos" },
            { id: "planes_catalogo_master", label: "Planes y Complementos" },
          { id: "solicitudes_plan_master", label: `Solicitudes Plan (${solicitudesPlanMaster.filter((s) => s.estado === "pendiente_aprobacion").length})` },
            { id: "contacto_master", label: "Contacto y Redes Master" },
            { id: "seguridad_master", label: "Usuario y Clave Master" }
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

        {/* SECCIÓN 1: CONTROL MAESTRO DE TORNEOS, AUTORIZACIÓN POC Y PINS */}
          {masterTab === "torneos" && (
            <MasterTorneosPanel
              todosTorneos={todosTorneos}
              generarPinAleatorio={generarPinAleatorio}
              handleActualizarPinRapido={handleActualizarPinRapido}
              handleAutorizarPoc={handleAutorizarPoc}
              setEditTorneoMaster={setEditTorneoMaster}
              handleExportarTorneoJson={handleExportarTorneoJson}
              handleRestaurarTorneoJson={handleRestaurarTorneoJson}
            />
          )}

          {/* SECCIÓN 2: GESTIÓN DE ORGANIZADORES */}
        {masterTab === "organizadores" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleGuardarOrganizador}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3 text-xs"
            >
              <h3 className="font-extrabold text-white text-sm">
                {editOrgForm.id ? "Editar Organizador" : "+ Crear / Registrar Organizador"}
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
                  required
                  placeholder="Celular (Usuario Login) *"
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
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Plan Comercial</label>
                  <select
                    value={editOrgForm.planComercial}
                    onChange={(e) => setEditOrgForm({ ...editOrgForm, planComercial: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="PoC 30 Días (16 eq.)">PoC 30 Días (16 eq.)</option>
                    <option value="Plan 1-3 Torneos (32 eq.)">1-3 Torneos · 32 eq.</option>
                    <option value="Plan 1-3 Torneos (64 eq.)">1-3 Torneos · 64 eq.</option>
                    <option value="Plan 3-6 Torneos (64 eq.)">3-6 Torneos · 64 eq.</option>
                    <option value="Plan Corporativo (+6 Torneos)">+6 Torneos · Ilim.</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Valor Plan ($)</label>
                  <input
                    type="number"
                    value={editOrgForm.valorPlan}
                    onChange={(e) => setEditOrgForm({ ...editOrgForm, valorPlan: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">PIN Clave</label>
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
                  <label className="block text-slate-400 mb-1">Próximo Pago</label>
                  <input
                    type="date"
                    value={editOrgForm.fechaProximoPago}
                    onChange={(e) => setEditOrgForm({ ...editOrgForm, fechaProximoPago: e.target.value })}
                    className="w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Estado</label>
                  <select
                    value={editOrgForm.estado}
                    onChange={(e) => setEditOrgForm({ ...editOrgForm, estado: e.target.value })}
                    className="w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="activo">Activo</option>
                    <option value="suspendido">Suspendido</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black">
                {editOrgForm.id ? "Guardar Cambios" : "Guardar Organizador"}
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                      <h3 className="font-extrabold text-white text-sm">Organizadores Registrados ({organizadores.length})</h3>
                      <button
                        type="button"
                        onClick={handleSincronizarTodoMaster}
                        className="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-[11px] font-extrabold transition"
                      >
                        🔄 Sincronizar con Torneos
                      </button>
                    </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2">Organizador / Club</th>
                      <th className="py-2">Usuario (Cel) / PIN</th>
                      <th className="py-2">Plan / Corte</th>
                      <th className="py-2">Estado</th>
                      <th className="py-2">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {organizadores.map((org) => (
                      <tr key={org.id}>
                        <td className="py-2.5 font-bold text-white">
                          {org.nombre}
                          <span className="block text-[11px] text-slate-400 font-normal">{org.club}</span>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {todosTorneos
                                  .filter(
                                    (t) =>
                                      t.organizadorId === org.id ||
                                      ((org.celular || "").replace(/\D/g, "") !== "" &&
                                        (t.identidad?.celularContacto || "").replace(/\D/g, "") ===
                                          (org.celular || "").replace(/\D/g, ""))
                                  )
                                  .map((t) => (
                                    <span
                                      key={t.slug}
                                      className="px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] font-semibold"
                                    >
                                      🏆 {t.identidad?.nombreTorneo || t.slug}
                                    </span>
                                  ))}
                              </div>
                        </td>
                        <td className="py-2.5 font-mono text-slate-200">
                          {org.celular} · <span className="text-amber-300 font-bold">{org.pinMaestro}</span>
                        </td>
                        <td className="py-2.5 text-slate-300">
                          {org.planComercial}
                          <span className="block text-[11px] text-slate-400">Corte: {org.fechaProximoPago}</span>
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              org.estado === "suspendido"
                                ? "bg-red-500/15 text-red-400"
                                : "bg-emerald-500/15 text-emerald-400"
                            }`}
                          >
                            {org.estado}
                          </span>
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
                              const nuevoEstado = org.estado === "suspendido" ? "activo" : "suspendido";
                              if (confirm(`¿Confirmas cambiar el estado de ${org.nombre} a "${nuevoEstado}"?`)) await setDoc(doc(db, "organizers", org.id), { estado: nuevoEstado }, { merge: true });
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 font-bold"
                          >
                            {org.estado === "suspendido" ? "Reactivar" : "Suspender"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SECCIÓN 3: TESORERÍA PROPIA DE LA PLATAFORMA SAAS */}
        {masterTab === "tesoreria_saas" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-4">
                <span className="text-[11px] font-bold uppercase text-slate-400">Ingresos Suscripciones SaaS</span>
                <p className="text-2xl font-black text-emerald-400 mt-1">${totalIngresosSaas.toLocaleString()}</p>
              </div>
              <div className="rounded-2xl bg-slate-900 border border-cyan-500/30 p-4">
                <span className="text-[11px] font-bold uppercase text-slate-400">Clientes Activos</span>
                <p className="text-2xl font-black text-cyan-400 mt-1">
                  {organizadores.filter((o) => o.estado !== "suspendido").length}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-900 border border-red-500/30 p-4">
                <span className="text-[11px] font-bold uppercase text-slate-400">Suspendidos por Mora</span>
                <p className="text-2xl font-black text-red-400 mt-1">
                  {organizadores.filter((o) => o.estado === "suspendido").length}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleRegistrarPagoSaas}
              className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-5 space-y-3 text-xs"
            >
              <h3 className="font-black text-emerald-400 uppercase">+ Registrar Pago / Abono de Plan de Organizador</h3>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                <select
                  required
                  value={pagoSaasForm.organizadorId}
                  onChange={(e) => setPagoSaasForm({ ...pagoSaasForm, organizadorId: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                >
                  <option value="">Selecciona Organizador...</option>
                  {organizadores.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.nombre} ({o.planComercial})
                    </option>
                  ))}
                </select>
                <select
                  value={pagoSaasForm.tipo}
                  onChange={(e) => setPagoSaasForm({ ...pagoSaasForm, tipo: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                >
                  <option value="pago_total_plan">Pago Total Plan</option>
                  <option value="abono_plan">Abono Parcial Plan</option>
                  <option value="renovacion">Renovación Mensual/Anual</option>
                </select>
                <input
                  type="number"
                  required
                  placeholder="Monto recibido ($)"
                  value={pagoSaasForm.monto}
                  onChange={(e) => setPagoSaasForm({ ...pagoSaasForm, monto: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                />
                <select
                  value={pagoSaasForm.medioPago}
                  onChange={(e) => setPagoSaasForm({ ...pagoSaasForm, medioPago: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-300 font-bold"
                >
                  <option value="Nequi">Nequi</option>
                  <option value="Bre-B">Bre-B</option>
                  <option value="Daviplata">Daviplata</option>
                  <option value="Efectivo">Efectivo</option>
                  <option value="Transferencia">Transferencia / Otros</option>
                </select>
                <button type="submit" className="py-2 rounded-xl bg-emerald-500 text-slate-950 font-black">
                  Registrar Cobro SaaS
                </button>
              </div>
              <input
                type="text"
                placeholder="Referencia de pago o fecha renovada..."
                value={pagoSaasForm.nota}
                onChange={(e) => setPagoSaasForm({ ...pagoSaasForm, nota: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </form>
          </div>
        )}

        {/* SECCIÓN 4: POP-UPS Y PAUTA PUBLICITARIA */}
        {masterTab === "marketing" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form onSubmit={handleGuardarPopup} className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <h3 className="font-extrabold text-white text-base">Lanzar Pop-up Dinámico en Tiempo Real</h3>
              <input
                type="text"
                required
                placeholder="Título del Pop-up"
                value={popupForm.titulo}
                onChange={(e) => setPopupForm({ ...popupForm, titulo: e.target.value.slice(0, 45) })}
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
                    <div className="rounded-xl bg-slate-950/90 border border-cyan-500/30 px-3 py-2 text-[11px] text-cyan-200 leading-relaxed">
                      <strong className="text-cyan-300">Requerimientos exactos de imagen:</strong><br />
                      • <strong>Banner Horizontal:</strong> exactamente <strong className="text-white">1920 × 220 px</strong>.<br />
                      • <strong>Banner Vertical (Lateral):</strong> exactamente <strong className="text-white">400 × 600 px</strong>.<br />
                      • <strong>Formatos aceptados:</strong> <strong className="text-white">JPG, PNG o WEBP</strong> (máx. 1 MB). El sistema bloqueará archivos con otras medidas.
                    </div>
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
                  onChange={(e) => setAdForm({ ...adForm, formato: e.target.value, modoVisual: adForm.modoVisual || "carrusel" })}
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
              <select
  value={adForm.modoVisual || "carrusel"}
  onChange={(e) => setAdForm({ ...adForm, modoVisual: e.target.value })}
  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
>
  <option value="carrusel">Carrusel Rotativo (varios anunciantes)</option>
  <option value="estatico">Fijo / Estático (1 solo anunciante, sin animaciones)</option>
</select>
              <label className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-950 border border-dashed border-slate-700 text-xs text-slate-300 cursor-pointer">
                <Upload className="w-4 h-4 text-emerald-400" />
                {uploading ? "Subiendo a Cloudinary..." : "Subir Banner a Cloudinary"}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const tipoBanner = adForm.formato === "banner_vertical" ? "banner_vertical" : "banner_horizontal";
                          const validacion = await validarImagenPublicidad(file, tipoBanner);
                          if (!validacion.ok) {
                            alert("⚠️ Imagen rechazada:\n\n" + validacion.error);
                            e.target.value = "";
                            return;
                          }
                          setUploading(true);
                          try {
                            const url = await uploadMediaToCloudinary(file, "torneosts/publicidad", "banner");
                            setAdForm({ ...adForm, imagenUrl: url });
                          } finally {
                            setUploading(false);
                            e.target.value = "";
                          }
                        }}
                />
              </label>
              {adForm.imagenUrl && (
                <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-950 border border-emerald-500/40">
                  <img src={adForm.imagenUrl} alt="Vista previa" className="h-10 w-16 object-contain rounded bg-white/5" />
                  <span className="text-[11px] text-emerald-300 font-bold truncate flex-1">✓ Imagen lista para publicar</span>
                  <button
                    type="button"
                    onClick={() => setAdForm({ ...adForm, imagenUrl: "" })}
                    className="text-[10px] px-2 py-1 rounded bg-red-500/20 text-red-300 font-bold"
                  >
                    Quitar
                  </button>
                </div>
              )}
              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">
                Activar Pauta Segmentada
              </button>
            </form>

            {/* LISTADO DE PAUTA Y POP-UPS ACTIVOS ACTUALMENTE */}
            <div className="md:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-white text-sm">
                  Pauta y Pop-ups Subidos Actualmente ({publicidadGlobalLista.length})
                </h3>
                <span className="text-[11px] text-slate-400">En vivo en torneo.live</span>
              </div>

              {publicidadGlobalLista.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center bg-slate-950/60 rounded-xl border border-slate-800">
                  No hay banners ni pop-ups subidos todavía. Usa los formularios superiores para publicar uno.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {publicidadGlobalLista.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.imagenUrl ? (
                          <img
                            src={item.imagenUrl}
                            alt={item.titulo}
                            className="w-14 h-12 rounded-lg object-contain bg-white/5 border border-slate-700 shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-12 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300 text-[10px] font-black shrink-0">
                            POP-UP
                          </div>
                        )}
                        <div className="min-w-0">
                          <span className="inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-500/15 text-emerald-300 mb-0.5">
                            {item.ubicacion === "popup_modal" ? "Pop-up Modal" : item.ubicacion === "solo_portada" ? "Banner · Solo Portada" : item.ubicacion === "solo_torneos" ? "Banner · Solo Torneos" : "Banner Global (Portada + Torneos)"}
                          </span>
                          <p className="text-xs font-extrabold text-white truncate">{item.titulo}</p>
                          <p className="text-[11px] text-slate-400 truncate">{item.descripcion}</p>
                          {item.enlaceUrl && (
                            <a
                              href={item.enlaceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-cyan-400 hover:underline truncate block"
                            >
                              {item.enlaceUrl}
                            </a>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleEliminarPautaGlobal(item.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 border border-red-500/30 text-red-300 text-[11px] font-bold shrink-0 transition"
                      >
                        Eliminar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

                {/* SECCIÓN 4B: CONFIGURAR INFORMACIÓN DE CONTACTO Y REDES DEL MASTER */}
        {masterTab === "analitica_master" && (
          <div className="space-y-6 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
                <span className="text-[11px] font-bold uppercase text-slate-400">Visitas Portada torneo.live</span>
                <p className="text-3xl font-black text-emerald-400 mt-1">{analiticaPortal.visitasPortada || 0}</p>
              </div>
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
                <span className="text-[11px] font-bold uppercase text-slate-400">Visitas Totales en Torneos</span>
                <p className="text-3xl font-black text-cyan-400 mt-1">
                  {Object.values(analiticaPortal.visitasPorTorneo || {}).reduce((a, b) => a + (Number(b) || 0), 0)}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
                <span className="text-[11px] font-bold uppercase text-slate-400">Sesiones de Organizadores</span>
                <p className="text-3xl font-black text-amber-400 mt-1">{(analiticaPortal.logsAcceso || []).length}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
                <h3 className="font-extrabold text-white text-sm">Tráfico por Campeonato</h3>
                <div className="space-y-2">
                  {todosTorneos.map((t) => (
                    <div
                      key={t.slug}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                    >
                      <span className="font-bold text-slate-200">{t.identidad?.nombreTorneo || t.slug}</span>
                      <span className="font-mono font-black text-emerald-400">
                        {analiticaPortal.visitasPorTorneo?.[t.slug] || 0} visitas
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
                <h3 className="font-extrabold text-white text-sm">Últimos Accesos de Organizadores</h3>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {[...(analiticaPortal.logsAcceso || [])]
                    .reverse()
                    .slice(0, 20)
                    .map((log, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                      >
                        <div>
                          <span className="font-bold text-cyan-300">{log.torneo}</span>
                          <span className="block text-[10px] text-slate-400">{log.rol}</span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400">
                          {new Date(log.fecha).toLocaleString("es-CO")}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {masterTab === "solicitudes_plan_master" && (
          <div className="space-y-4">
            <div className="bg-slate-900 border border-amber-500/30 rounded-3xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-lg font-black text-white">Solicitudes de Cambio de Plan y Complementos</h2>
                  <p className="text-xs text-slate-400">
                    Revisa upgrades, downgrades y complementos solicitados desde el Portal del Organizador.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-black self-start">
                  Pendientes: {solicitudesPlanMaster.filter((s) => s.estado === "pendiente_aprobacion").length}
                </span>
              </div>

              {solicitudesPlanMaster.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-950 border border-slate-800 text-center text-sm text-slate-400">
                  No hay solicitudes de plan registradas todavía.
                </div>
              ) : (
                <div className="space-y-3">
                  {solicitudesPlanMaster.map((sol) => (
                    <div
                      key={sol.id}
                      className="p-5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-black text-white text-base">
                            {sol.organizadorNombre || "Organizador"}
                          </span>
                          <span className="text-slate-400 font-mono">
                            ({sol.celular || sol.organizadorCelular || "Sin celular"})
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase ${
                              sol.estado === "pendiente_aprobacion"
                                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                                : sol.estado === "aprobada"
                                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                  : "bg-red-500/20 text-red-300 border border-red-500/40"
                            }`}
                          >
                            {sol.estado === "pendiente_aprobacion" ? "Pendiente de Aprobación" : sol.estado}
                          </span>
                          {sol.esDowngrade && (
                            <span className="px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-300 text-[10px] font-black uppercase">
                              Downgrade
                            </span>
                          )}
                        </div>

                        <div className="text-slate-300">
                          Torneos asociados:{" "}
                          <strong className="text-white font-mono">
                            {Array.isArray(sol.torneosSlugs) && sol.torneosSlugs.length > 0
                              ? sol.torneosSlugs.join(", ")
                              : "Sin torneos activos"}
                          </strong>
                        </div>

                        <div className="text-slate-300">
                          Cambio de Plan:{" "}
                          <span className="uppercase font-bold text-slate-400">{sol.planActual || "actual"}</span> →{" "}
                          <span className="uppercase font-black text-emerald-400">{sol.planSolicitado}</span>{" "}
                          {sol.cupoSolicitado ? `(Cupo: ${sol.cupoSolicitado} equipos)` : ""}
                        </div>

                        {Array.isArray(sol.complementosSolicitados) && sol.complementosSolicitados.length > 0 && (
                          <div className="text-cyan-300">
                            Complementos solicitados: <strong>{sol.complementosSolicitados.join(", ")}</strong>
                          </div>
                        )}

                        {Array.isArray(sol.modulosGanados) && sol.modulosGanados.length > 0 && (
                          <div className="text-emerald-400">
                            + Activa: {sol.modulosGanados.join(", ")}
                          </div>
                        )}

                        {Array.isArray(sol.modulosPerdidos) && sol.modulosPerdidos.length > 0 && (
                          <div className="text-red-400">
                            - Congela / Pierde: {sol.modulosPerdidos.join(", ")}
                          </div>
                        )}

                        {sol.creadoEn && (
                          <div className="text-[11px] text-slate-500 font-mono">
                            Enviada: {new Date(sol.creadoEn).toLocaleString("es-CO")}
                          </div>
                        )}
                      </div>

                      {(sol.estado === "pendiente_aprobacion" || sol.estado === "aprobada") && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const planKey = sol.planSolicitado || "esencial";
                                const planCfg = catalogoPlanesForm?.planes?.[planKey] || {};
                                const cupoFinal = Number(sol.cupoSolicitado || planCfg.cupoEquipos || 32);
                                const maxTorneosFinal = Number(planCfg.maxTorneos || 3);
                                const valorPlanFinal = Number(planCfg.mensual || 0);
                                const nombrePlanFinal = planCfg.nombre || `Plan ${planKey.toUpperCase()}`;

                                const listaAddons = Array.isArray(sol.complementosSolicitados)
                                  ? sol.complementosSolicitados
                                  : Array.isArray(planCfg.incluidos)
                                    ? planCfg.incluidos
                                    : [];

                                const modulosActivos = {
                                  tesoreria: listaAddons.includes("tesoreria"),
                                  juegoLimpio: listaAddons.includes("juegoLimpio"),
                                  carneDigitalQR: listaAddons.includes("carneQR") || listaAddons.includes("carneDigitalQR"),
                                  estadisticasPro: listaAddons.includes("estadisticasPro"),
                                  publicidadPropia: listaAddons.includes("publicidadPropia"),
                                  planilleroCancha: listaAddons.includes("planilleroCancha"),
                                  placasGraficasPro: listaAddons.includes("placasGraficasPro")
                                };

                                if (sol.estado === "pendiente_aprobacion") {
                                  await updateDoc(doc(db, "solicitudes_plan", sol.id), {
                                    estado: "aprobada",
                                    fechaResolucion: serverTimestamp()
                                  });
                                }

                                // 1) Actualizar organizador en colección "organizers"
                                const celSol = String(sol.celular || sol.organizadorCelular || "").replace(/\D/g, "");
                                const orgMatch = organizadores.find(
                                  (o) =>
                                    (sol.organizadorId && o.id === sol.organizadorId) ||
                                    (celSol && String(o.celular || "").replace(/\D/g, "") === celSol) ||
                                    (sol.organizadorNombre &&
                                      String(o.nombre || "").trim().toLowerCase() ===
                                        String(sol.organizadorNombre || "").trim().toLowerCase())
                                );
                                const orgIdFinal = orgMatch?.id || sol.organizadorId || (celSol ? `org_${celSol}` : "");
                                if (orgIdFinal) {
                                  await setDoc(
                                    doc(db, "organizers", orgIdFinal),
                                    {
                                      nombre: orgMatch?.nombre || sol.organizadorNombre || "Organizador",
                                      celular: orgMatch?.celular || celSol,
                                      plan: planKey,
                                      planComercial: nombrePlanFinal,
                                      valorPlan: valorPlanFinal,
                                      maxTorneos: maxTorneosFinal,
                                      maxEquipos: cupoFinal,
                                      complementosActivos: listaAddons,
                                      estado: "activo"
                                    },
                                    { merge: true }
                                  );
                                }

                                // 2) Actualizar torneos explícitos + torneos vinculados por organizadorId o celular
                                const slugsSet = new Set(Array.isArray(sol.torneosSlugs) ? sol.torneosSlugs.filter(Boolean) : []);
                                todosTorneos.forEach((t) => {
                                  const celT = String(t.identidad?.celularContacto || "").replace(/\D/g, "");
                                  if (
                                    (orgIdFinal && t.organizadorId === orgIdFinal) ||
                                    (celSol && celT && celT === celSol)
                                  ) {
                                    slugsSet.add(t.slug);
                                  }
                                });

                                const slugsFinal = Array.from(slugsSet);
                                for (const slug of slugsFinal) {
                                  const tObj = todosTorneos.find((x) => x.id === slug || x.slug === slug);
                                  await setDoc(
                                    doc(db, "tournaments", slug),
                                    {
                                      ...(orgIdFinal ? { organizadorId: orgIdFinal } : {}),
                                      suscripcion: {
                                        ...(tObj?.suscripcion || {}),
                                        plan: planKey,
                                        planNombre: nombrePlanFinal,
                                        limiteEquipos: cupoFinal,
                                        estado: "activo"
                                      },
                                      reglasJuego: {
                                        ...(tObj?.reglasJuego || {}),
                                        modulosActivos: {
                                          ...(tObj?.reglasJuego?.modulosActivos || {}),
                                          ...modulosActivos
                                        }
                                      }
                                    },
                                    { merge: true }
                                  );
                                }

                                alert(
                                  `✓ Plan "${nombrePlanFinal}" aplicado correctamente.` +
                                  (orgIdFinal ? `\n• Organizador actualizado (${orgIdFinal})` : "") +
                                  (slugsFinal.length > 0 ? `\n• Torneos actualizados: ${slugsFinal.join(", ")}` : "\n• Sin torneos asociados aún")
                                );
                              } catch (err) {
                                alert("Error al aprobar/aplicar la solicitud: " + err.message);
                              }
                            }}
                            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition"
                          >
                            {sol.estado === "aprobada" ? "↻ Re-aplicar a Organizador y Torneos" : "✓ Aprobar y Aplicar Plan"}
                          </button>

                          {sol.estado === "pendiente_aprobacion" && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await updateDoc(doc(db, "solicitudes_plan", sol.id), {
                                    estado: "rechazada",
                                    fechaResolucion: serverTimestamp()
                                  });
                                  alert("Solicitud rechazada.");
                                } catch (err) {
                                  alert("Error al rechazar: " + err.message);
                                }
                              }}
                              className="px-3.5 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 font-bold text-xs transition"
                            >
                              ✕ Rechazar
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {masterTab === "planes_catalogo_master" && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl p-6 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-lg font-black text-white">Administración de Planes Comerciales y Complementos</h2>
                  <p className="text-xs text-slate-400">
                    Crea, edita precios, define módulos incluidos y controla la visibilidad pública de cada plan y complemento en vivo.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("¿Restaurar todos los planes y complementos a sus valores originales?")) {
                        setCatalogoPlanesForm(DEFAULT_CATALOGO_PLANES);
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
                  >
                    ↺ Valores por Defecto
                  </button>
                  <button
                    type="button"
                    disabled={guardandoCatalogoPlanes}
                    onClick={async () => {
                      setGuardandoCatalogoPlanes(true);
                      try {
                        await setDoc(doc(db, "configuracion_web", "planes_catalogo"), {
                          ...catalogoPlanesForm,
                          actualizadoEn: serverTimestamp()
                        });
                        alert("Catálogo de Planes y Complementos guardado y publicado en vivo.");
                      } catch (err) {
                        alert("Error al guardar catálogo: " + err.message);
                      } finally {
                        setGuardandoCatalogoPlanes(false);
                      }
                    }}
                    className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition disabled:opacity-50"
                  >
                    {guardandoCatalogoPlanes ? "Guardando..." : "💾 Guardar Catálogo en Vivo"}
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-emerald-400 uppercase tracking-wider">1. Planes Comerciales</h3>
                  <button
                    type="button"
                    onClick={() => setNuevoPlanDraft((prev) => ({ ...prev, activo: !prev.activo }))}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-black transition"
                  >
                    {nuevoPlanDraft.activo ? "✕ Cancelar Nuevo Plan" : "+ Crear Nuevo Plan"}
                  </button>
                </div>

                {nuevoPlanDraft.activo && (
                  <div className="p-5 rounded-2xl bg-emerald-950/20 border border-emerald-500/40 space-y-3">
                    <div className="text-xs font-black text-emerald-300 uppercase">Nuevo Plan Comercial</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-400 font-bold mb-1">ID Único (ej. relampago)</label>
                        <input
                          type="text"
                          placeholder="relampago"
                          value={nuevoPlanDraft.id}
                          onChange={(e) => setNuevoPlanDraft((prev) => ({ ...prev, id: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") }))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 font-bold mb-1">Nombre del Plan</label>
                        <input
                          type="text"
                          placeholder="Plan Relámpago"
                          value={nuevoPlanDraft.nombre}
                          onChange={(e) => setNuevoPlanDraft((prev) => ({ ...prev, nombre: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 font-bold mb-1">Etiqueta Torneos / Cupo</label>
                        <input
                          type="text"
                          value={nuevoPlanDraft.torneos}
                          onChange={(e) => setNuevoPlanDraft((prev) => ({ ...prev, torneos: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 font-bold mb-1">Descripción Comercial</label>
                      <input
                        type="text"
                        placeholder="Ideal para torneos de fin de semana..."
                        value={nuevoPlanDraft.descripcion}
                        onChange={(e) => setNuevoPlanDraft((prev) => ({ ...prev, descripcion: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-400 font-bold mb-1">Mensual ($)</label>
                        <input type="number" value={nuevoPlanDraft.mensual} onChange={(e) => setNuevoPlanDraft((prev) => ({ ...prev, mensual: Number(e.target.value) }))} className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono" />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 font-bold mb-1">Trimestral ($)</label>
                        <input type="number" value={nuevoPlanDraft.trimestral} onChange={(e) => setNuevoPlanDraft((prev) => ({ ...prev, trimestral: Number(e.target.value) }))} className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono" />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 font-bold mb-1">Máx. Torneos</label>
                        <input type="number" value={nuevoPlanDraft.maxTorneos} onChange={(e) => setNuevoPlanDraft((prev) => ({ ...prev, maxTorneos: Number(e.target.value) }))} className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono" />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 font-bold mb-1">Cupo Equipos</label>
                        <input type="number" value={nuevoPlanDraft.cupoEquipos} onChange={(e) => setNuevoPlanDraft((prev) => ({ ...prev, cupoEquipos: Number(e.target.value) }))} className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono" />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 font-bold mb-1">Nivel</label>
                        <input type="number" value={nuevoPlanDraft.nivel} onChange={(e) => setNuevoPlanDraft((prev) => ({ ...prev, nivel: Number(e.target.value) }))} className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono" />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const cleanId = nuevoPlanDraft.id.trim();
                          if (!cleanId || !nuevoPlanDraft.nombre.trim()) {
                            alert("Ingresa un ID único y un nombre para el nuevo plan.");
                            return;
                          }
                          if (catalogoPlanesForm.planes[cleanId]) {
                            alert("Ya existe un plan con ese ID.");
                            return;
                          }
                          setCatalogoPlanesForm((prev) => ({
                            ...prev,
                            planes: {
                              ...prev.planes,
                              [cleanId]: {
                                id: cleanId,
                                nombre: nuevoPlanDraft.nombre.trim(),
                                torneos: nuevoPlanDraft.torneos.trim() || "1 torneo",
                                descripcion: nuevoPlanDraft.descripcion.trim(),
                                nivel: Number(nuevoPlanDraft.nivel) || 5,
                                maxTorneos: Number(nuevoPlanDraft.maxTorneos) || 1,
                                cupoEquipos: Number(nuevoPlanDraft.cupoEquipos) || 32,
                                mensual: Number(nuevoPlanDraft.mensual) || 0,
                                trimestral: Number(nuevoPlanDraft.trimestral) || 0,
                                visible: true,
                                incluidos: []
                              }
                            }
                          }));
                          setNuevoPlanDraft({ activo: false, id: "", nombre: "", torneos: "1 torneo (32 eq.)", descripcion: "", nivel: 5, maxTorneos: 2, cupoEquipos: 32, mensual: 49900, trimestral: 129000 });
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition"
                      >
                        ✓ Agregar Plan a la Lista
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {Object.keys(catalogoPlanesForm.planes).map((planKey) => {
                    const p = catalogoPlanesForm.planes[planKey];
                    const esBase = ["poc", "esencial", "cancha", "liga", "corporativo"].includes(planKey);
                    const esVisible = p.visible !== false;
                    return (
                      <div key={planKey} className={`p-5 rounded-2xl border space-y-3 transition ${esVisible ? "bg-slate-950 border-slate-800" : "bg-slate-950/40 border-slate-800/50 opacity-75"}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                              ID: {planKey}
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono">Nivel {p.nivel}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer select-none ${esVisible ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300" : "bg-slate-900 border-slate-700 text-slate-400"}`}>
                              <input
                                type="checkbox"
                                checked={esVisible}
                                onChange={(e) =>
                                  setCatalogoPlanesForm((prev) => ({
                                    ...prev,
                                    planes: { ...prev.planes, [planKey]: { ...p, visible: e.target.checked } }
                                  }))
                                }
                              />
                              {esVisible ? "Visible en Portal" : "Oculto en Portal"}
                            </label>
                            {!esBase && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`¿Eliminar el plan personalizado "${p.nombre}"?`)) {
                                    const copia = { ...catalogoPlanesForm.planes };
                                    delete copia[planKey];
                                    setCatalogoPlanesForm((prev) => ({ ...prev, planes: copia }));
                                  }
                                }}
                                className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 text-[11px] font-bold"
                              >
                                Eliminar
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] text-slate-400 font-bold mb-1">Nombre del Plan</label>
                            <input
                              type="text"
                              value={p.nombre || ""}
                              onChange={(e) =>
                                setCatalogoPlanesForm((prev) => ({
                                  ...prev,
                                  planes: { ...prev.planes, [planKey]: { ...p, nombre: e.target.value } }
                                }))
                              }
                              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 font-bold mb-1">Etiqueta Torneos / Cupo</label>
                            <input
                              type="text"
                              value={p.torneos || ""}
                              onChange={(e) =>
                                setCatalogoPlanesForm((prev) => ({
                                  ...prev,
                                  planes: { ...prev.planes, [planKey]: { ...p, torneos: e.target.value } }
                                }))
                              }
                              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-400 font-bold mb-1">Descripción Comercial</label>
                          <input
                            type="text"
                            value={p.descripcion || ""}
                            onChange={(e) =>
                              setCatalogoPlanesForm((prev) => ({
                                ...prev,
                                planes: { ...prev.planes, [planKey]: { ...p, descripcion: e.target.value } }
                              }))
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                          />
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <div>
                            <label className="block text-[11px] text-slate-400 font-bold mb-1">Mensual ($)</label>
                            <input
                              type="number"
                              value={p.mensual ?? 0}
                              onChange={(e) =>
                                setCatalogoPlanesForm((prev) => ({
                                  ...prev,
                                  planes: { ...prev.planes, [planKey]: { ...p, mensual: Number(e.target.value) } }
                                }))
                              }
                              className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 font-bold mb-1">Trimestral ($)</label>
                            <input
                              type="number"
                              value={p.trimestral ?? 0}
                              onChange={(e) =>
                                setCatalogoPlanesForm((prev) => ({
                                  ...prev,
                                  planes: { ...prev.planes, [planKey]: { ...p, trimestral: Number(e.target.value) } }
                                }))
                              }
                              className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 font-bold mb-1">Máx. Torneos</label>
                            <input
                              type="number"
                              value={p.maxTorneos ?? 1}
                              onChange={(e) =>
                                setCatalogoPlanesForm((prev) => ({
                                  ...prev,
                                  planes: { ...prev.planes, [planKey]: { ...p, maxTorneos: Number(e.target.value) } }
                                }))
                              }
                              className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 font-bold mb-1">Cupo Equipos</label>
                            <input
                              type="number"
                              value={p.cupoEquipos ?? 32}
                              onChange={(e) =>
                                setCatalogoPlanesForm((prev) => ({
                                  ...prev,
                                  planes: { ...prev.planes, [planKey]: { ...p, cupoEquipos: Number(e.target.value) } }
                                }))
                              }
                              className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                            />
                          </div>
                        </div>

                        <div>
                          <span className="block text-[11px] text-slate-400 font-bold mb-1.5">Complementos Incluidos sin costo adicional:</span>
                          <div className="flex flex-wrap gap-2">
                            {catalogoPlanesForm.addons.map((ad) => {
                              const activo = (p.incluidos || []).includes(ad.id);
                              return (
                                <label
                                  key={ad.id}
                                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer select-none transition ${
                                    activo
                                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                                      : "bg-slate-900 border-slate-800 text-slate-400"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    className="hidden"
                                    checked={activo}
                                    onChange={() => {
                                      const actuales = p.incluidos || [];
                                      const nuevos = activo
                                        ? actuales.filter((x) => x !== ad.id)
                                        : [...actuales, ad.id];
                                      setCatalogoPlanesForm((prev) => ({
                                        ...prev,
                                        planes: { ...prev.planes, [planKey]: { ...p, incluidos: nuevos } }
                                      }));
                                    }}
                                  />
                                  {activo ? "✓ " : "+ "}
                                  {ad.id}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-sm font-black text-cyan-400 uppercase tracking-wider">2. Complementos / Add-ons Modulares</h3>
                    <button
                      type="button"
                      onClick={() => setNuevoAddonDraft((prev) => ({ ...prev, activo: !prev.activo }))}
                      className="px-3.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-black transition"
                    >
                      {nuevoAddonDraft.activo ? "✕ Cancelar Nuevo Complemento" : "+ Crear Nuevo Complemento"}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-bold">Servicio Setup Llave en Mano ($):</span>
                    <input
                      type="number"
                      value={catalogoPlanesForm.setupLlaveEnMano ?? 49900}
                      onChange={(e) =>
                        setCatalogoPlanesForm((prev) => ({ ...prev, setupLlaveEnMano: Number(e.target.value) }))
                      }
                      className="w-28 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono"
                    />
                  </div>
                </div>

                {nuevoAddonDraft.activo && (
                  <div className="p-5 rounded-2xl bg-cyan-950/20 border border-cyan-500/40 space-y-3">
                    <div className="text-xs font-black text-cyan-300 uppercase">Nuevo Complemento / Add-on</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-400 font-bold mb-1">ID Único (ej. votacionMvp)</label>
                        <input
                          type="text"
                          placeholder="votacionMvp"
                          value={nuevoAddonDraft.id}
                          onChange={(e) => setNuevoAddonDraft((prev) => ({ ...prev, id: e.target.value.replace(/[^a-zA-Z0-9_]/g, "") }))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 font-bold mb-1">Nombre Visible</label>
                        <input
                          type="text"
                          placeholder="Votación Jugador del Partido (MVP)"
                          value={nuevoAddonDraft.nombre}
                          onChange={(e) => setNuevoAddonDraft((prev) => ({ ...prev, nombre: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 font-bold mb-1">Descripción / Beneficio</label>
                      <input
                        type="text"
                        placeholder="Permite que los hinchas elijan la figura de cada encuentro..."
                        value={nuevoAddonDraft.descripcion}
                        onChange={(e) => setNuevoAddonDraft((prev) => ({ ...prev, descripcion: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-400 font-bold mb-1">Precio Mensual ($)</label>
                        <input type="number" value={nuevoAddonDraft.mensual} onChange={(e) => setNuevoAddonDraft((prev) => ({ ...prev, mensual: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono" />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 font-bold mb-1">Precio Trimestral ($)</label>
                        <input type="number" value={nuevoAddonDraft.trimestral} onChange={(e) => setNuevoAddonDraft((prev) => ({ ...prev, trimestral: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono" />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const cleanId = nuevoAddonDraft.id.trim();
                          if (!cleanId || !nuevoAddonDraft.nombre.trim()) {
                            alert("Ingresa un ID único y un nombre para el nuevo complemento.");
                            return;
                          }
                          if (catalogoPlanesForm.addons.some((a) => a.id === cleanId)) {
                            alert("Ya existe un complemento con ese ID.");
                            return;
                          }
                          setCatalogoPlanesForm((prev) => ({
                            ...prev,
                            addons: [
                              ...prev.addons,
                              {
                                id: cleanId,
                                nombre: nuevoAddonDraft.nombre.trim(),
                                descripcion: nuevoAddonDraft.descripcion.trim(),
                                mensual: Number(nuevoAddonDraft.mensual) || 0,
                                trimestral: Number(nuevoAddonDraft.trimestral) || 0,
                                visible: true
                              }
                            ]
                          }));
                          setNuevoAddonDraft({ activo: false, id: "", nombre: "", descripcion: "", mensual: 12900, trimestral: 32900 });
                        }}
                        className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs transition"
                      >
                        ✓ Agregar Complemento a la Lista
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {catalogoPlanesForm.addons.map((addon, idx) => {
                    const esBaseAddon = ["tesoreria", "juegoLimpio", "carneQR", "estadisticasPro", "ampliacion64", "publicidadPropia"].includes(addon.id);
                    const esVisibleAddon = addon.visible !== false;
                    return (
                      <div key={addon.id} className={`p-4 rounded-2xl border space-y-3 transition ${esVisibleAddon ? "bg-slate-950 border-slate-800" : "bg-slate-950/40 border-slate-800/50 opacity-75"}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-mono text-cyan-400 font-bold">{addon.id}</span>
                          <div className="flex items-center gap-2">
                            <label className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer select-none ${esVisibleAddon ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300" : "bg-slate-900 border-slate-700 text-slate-400"}`}>
                              <input
                                type="checkbox"
                                checked={esVisibleAddon}
                                onChange={(e) => {
                                  const copia = [...catalogoPlanesForm.addons];
                                  copia[idx] = { ...addon, visible: e.target.checked };
                                  setCatalogoPlanesForm((prev) => ({ ...prev, addons: copia }));
                                }}
                              />
                              {esVisibleAddon ? "Visible en Portal" : "Oculto en Portal"}
                            </label>
                            {!esBaseAddon && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`¿Eliminar el complemento "${addon.nombre}"?`)) {
                                    setCatalogoPlanesForm((prev) => ({
                                      ...prev,
                                      addons: prev.addons.filter((_, i) => i !== idx)
                                    }));
                                  }
                                }}
                                className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 text-[11px] font-bold"
                              >
                                Eliminar
                              </button>
                            )}
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 font-bold mb-1">Nombre Visible</label>
                          <input
                            type="text"
                            value={addon.nombre || ""}
                            onChange={(e) => {
                              const copia = [...catalogoPlanesForm.addons];
                              copia[idx] = { ...addon, nombre: e.target.value };
                              setCatalogoPlanesForm((prev) => ({ ...prev, addons: copia }));
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 font-bold mb-1">Descripción / Beneficio</label>
                          <input
                            type="text"
                            value={addon.descripcion || ""}
                            onChange={(e) => {
                              const copia = [...catalogoPlanesForm.addons];
                              copia[idx] = { ...addon, descripcion: e.target.value };
                              setCatalogoPlanesForm((prev) => ({ ...prev, addons: copia }));
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] text-slate-400 font-bold mb-1">Precio Mensual ($)</label>
                            <input
                              type="number"
                              value={addon.mensual ?? 0}
                              onChange={(e) => {
                                const copia = [...catalogoPlanesForm.addons];
                                copia[idx] = { ...addon, mensual: Number(e.target.value) };
                                setCatalogoPlanesForm((prev) => ({ ...prev, addons: copia }));
                              }}
                              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 font-bold mb-1">Precio Trimestral ($)</label>
                            <input
                              type="number"
                              value={addon.trimestral ?? 0}
                              onChange={(e) => {
                                const copia = [...catalogoPlanesForm.addons];
                                copia[idx] = { ...addon, trimestral: Number(e.target.value) };
                                setCatalogoPlanesForm((prev) => ({ ...prev, addons: copia }));
                              }}
                              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
        {masterTab === "contacto_master" && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await setDoc(doc(db, "configuracion_web", "contacto_master"), contactoMasterForm, { merge: true });
              alert("✓ Información de contacto y redes de TEKCELLCOM Solutions guardada en tiempo real.");
            }}
            className="max-w-3xl rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 text-xs"
          >
            <div>
              <h3 className="font-extrabold text-white text-base">
                Información Oficial de Contacto y Redes Sociales (Página Contáctenos)
              </h3>
              <p className="text-slate-400 mt-0.5">
                Estos datos se muestran automáticamente en la página Contáctenos y en los botones de cotización de Planes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">Nombre Empresa / Marca</label>
                <input
                  type="text"
                  required
                  value={contactoMasterForm.empresa}
                  onChange={(e) => setContactoMasterForm({ ...contactoMasterForm, empresa: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Correo Electrónico Oficial *</label>
                <input
                  type="email"
                  required
                  value={contactoMasterForm.correo}
                  onChange={(e) => setContactoMasterForm({ ...contactoMasterForm, correo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Celular / WhatsApp Principal *</label>
                <input
                  type="tel"
                  required
                  value={contactoMasterForm.celularWhatsapp}
                  onChange={(e) => setContactoMasterForm({ ...contactoMasterForm, celularWhatsapp: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-300 font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Teléfono Adicional (Opcional)</label>
                <input
                  type="tel"
                  value={contactoMasterForm.telefonoAlterno}
                  onChange={(e) => setContactoMasterForm({ ...contactoMasterForm, telefonoAlterno: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Ciudad / Ubicación</label>
                <input
                  type="text"
                  value={contactoMasterForm.ciudad}
                  onChange={(e) => setContactoMasterForm({ ...contactoMasterForm, ciudad: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Horario de Atención</label>
                <input
                  type="text"
                  value={contactoMasterForm.horario}
                  onChange={(e) => setContactoMasterForm({ ...contactoMasterForm, horario: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-2">
              <p className="font-bold text-slate-300">Enlaces de Redes Sociales (Deja vacío si no aplica):</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { key: "instagram", label: "Instagram (https://...)" },
                  { key: "facebook", label: "Facebook (https://...)" },
                  { key: "tiktok", label: "TikTok (https://...)" },
                  { key: "youtube", label: "YouTube (https://...)" },
                  { key: "linkedin", label: "LinkedIn / X (https://...)" }
                ].map((red) => (
                  <div key={red.key}>
                    <label className="block text-slate-400 mb-1">{red.label}</label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={contactoMasterForm[red.key] || ""}
                      onChange={(e) => setContactoMasterForm({ ...contactoMasterForm, [red.key]: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black">
              💾 Guardar Información de Contacto
            </button>
          </form>
        )}

        {/* SECCIÓN ALIADOS / REFERIDOS (ÁRBITROS Y PLANILLEROS) */}
        {masterTab === "aliados_referidos" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!aliadoForm.nombre.trim()) return;
                const codigoFinal = generarCodigoAliadoPorCelular(aliadoForm.rol, aliadoForm.celular);
                if (!codigoFinal) {
                  alert("Ingresa un número de celular válido (mínimo 4 dígitos) para generar el código ARB/PLN.");
                  return;
                }
                const colision = aliadosReferidos.find(
                  (a) => a.codigo === codigoFinal && a.id !== aliadoForm.id
                );
                if (colision) {
                  alert(`El código ${codigoFinal} ya está asignado a ${colision.nombre}.`);
                  return;
                }
                const docId = aliadoForm.id || `aliado_${Date.now()}`;
                await setDoc(
                  doc(db, "aliados_referidos", docId),
                  {
                    nombre: aliadoForm.nombre.trim(),
                    rol: aliadoForm.rol || "arbitro",
                    celular: aliadoForm.celular.trim(),
                    codigo: codigoFinal,
                    porcentajeComision: Number(aliadoForm.porcentajeComision) || 15,
                    medioPago: aliadoForm.medioPago.trim(),
                    activo: aliadoForm.activo !== false,
                    actualizadoEn: new Date().toISOString()
                  },
                  { merge: true }
                );
                setAliadoForm({
                  id: "",
                  nombre: "",
                  rol: "arbitro",
                  celular: "",
                  codigo: "",
                  porcentajeComision: 15,
                  medioPago: "",
                  activo: true
                });
                alert(`✓ Aliado guardado con código único: ${codigoFinal}`);
              }}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-white text-base">
                  {aliadoForm.id ? "Editar Aliado / Referido" : "Registrar Árbitro / Planillero"}
                </h3>
                {aliadoForm.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setAliadoForm({
                        id: "",
                        nombre: "",
                        rol: "arbitro",
                        celular: "",
                        codigo: "",
                        porcentajeComision: 15,
                        medioPago: "",
                        activo: true
                      })
                    }
                    className="text-[11px] text-amber-400 underline"
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Nombre Completo *</label>
                <input
                  required
                  type="text"
                  placeholder="Ej. Carlos Andrés Mejía"
                  value={aliadoForm.nombre}
                  onChange={(e) => setAliadoForm({ ...aliadoForm, nombre: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Rol del Aliado *</label>
                  <select
                    value={aliadoForm.rol}
                    onChange={(e) => {
                      const nuevoRol = e.target.value;
                      setAliadoForm({
                        ...aliadoForm,
                        rol: nuevoRol,
                        codigo: generarCodigoAliadoPorCelular(nuevoRol, aliadoForm.celular)
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="arbitro">Árbitro (ARB)</option>
                    <option value="planillero">Planillero (PLN)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Celular WhatsApp *</label>
                  <input
                    required
                    type="tel"
                    placeholder="3001234567"
                    value={aliadoForm.celular}
                    onChange={(e) => {
                      const nuevoCel = e.target.value;
                      setAliadoForm({
                        ...aliadoForm,
                        celular: nuevoCel,
                        codigo: generarCodigoAliadoPorCelular(aliadoForm.rol, nuevoCel)
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  Código Automático (ARB/PLN + 4 últimos dígitos)
                </label>
                <div className="flex gap-2">
                  <input
                    readOnly
                    type="text"
                    placeholder="Se genera con rol + celular"
                    value={aliadoForm.codigo}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-emerald-500/30 text-emerald-300 font-mono font-bold uppercase"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const gen = generarCodigoAliadoPorCelular(aliadoForm.rol, aliadoForm.celular);
                      if (!gen) {
                        alert("Escribe primero el número de celular (mínimo 4 dígitos).");
                        return;
                      }
                      setAliadoForm({ ...aliadoForm, codigo: gen });
                    }}
                    className="px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 font-bold whitespace-nowrap"
                  >
                    🔄 Recalcular
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">% Comisión Plan</label>
                  <input
                    type="number"
                    min="1"
                    max="80"
                    value={aliadoForm.porcentajeComision}
                    onChange={(e) =>
                      setAliadoForm({ ...aliadoForm, porcentajeComision: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Nequi / Cuenta Pago</label>
                  <input
                    type="text"
                    placeholder="Nequi 300..."
                    value={aliadoForm.medioPago}
                    onChange={(e) => setAliadoForm({ ...aliadoForm, medioPago: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black transition"
              >
                Guardar Aliado y Código
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="font-extrabold text-white text-base">
                    Red de Aliados, Torneos Referidos y Liquidación de Comisiones
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Contabiliza en tiempo real los torneos vinculados por código (ARB-XXXX / PLN-XXXX) y calcula la comisión sobre planes activos.
                  </p>
                </div>
              </div>

              {aliadosReferidos.length === 0 ? (
                <p className="text-slate-400 py-8 text-center">
                  Aún no hay árbitros o planilleros registrados. Crea el primero en el formulario izquierdo.
                </p>
              ) : (
                <div className="space-y-3">
                  {aliadosReferidos.map((al) => {
                    const cod = (al.codigo || "").toUpperCase();
                    const torneosRef = todosTorneos.filter(
                      (t) =>
                        (t.suscripcion?.codigoReferido || t.referidoPor || "").toUpperCase() === cod
                    );
                    const torneosActivosRef = torneosRef.filter(
                      (t) => t.suscripcion?.estado === "activo"
                    );
                    const baseFacturada = torneosActivosRef.reduce((acc, t) => {
                      const planKey = t.suscripcion?.plan || "esencial";
                      const precioPlan = Number(
                        t.suscripcion?.valorPagado ||
                          catalogoPlanesForm?.planes?.[planKey]?.precioMensual ||
                          (t.suscripcion?.modo === "prueba_concepto" ? 0 : 39900)
                      );
                      return acc + precioPlan;
                    }, 0);
                    const pct = Number(al.porcentajeComision || 15);
                    const comisionGanada = Math.round((baseFacturada * pct) / 100);
                    const celWa = (al.celular || "").replace(/\D/g, "");

                    return (
                      <div
                        key={al.id}
                        className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-black text-white text-sm">{al.nombre}</span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-bold uppercase">
                              {al.rol === "planillero" ? "Planillero" : "Árbitro"}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono font-black">
                              {cod}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400">
                            Comisión: <strong className="text-white">{pct}%</strong> · Pago:{" "}
                            <span className="text-slate-300">{al.medioPago || "Sin definir"}</span>
                          </p>
                          <div className="flex flex-wrap gap-3 pt-1 text-[11px]">
                            <span className="text-slate-300">
                              Total referidos: <strong>{torneosRef.length}</strong>
                            </span>
                            <span className="text-emerald-400">
                              Activos: <strong>{torneosActivosRef.length}</strong>
                            </span>
                            <span className="text-sky-300">
                              Comisión estimada:{" "}
                              <strong>${comisionGanada.toLocaleString("es-CO")} COP</strong>
                            </span>
                          </div>
                          {torneosRef.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {torneosRef.map((tr) => (
                                <span
                                  key={tr.slug}
                                  className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] text-slate-300"
                                >
                                  {tr.identidad?.nombreTorneo || tr.slug} ({tr.suscripcion?.estado || "poc"})
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setAliadoForm({
                                id: al.id,
                                nombre: al.nombre || "",
                                rol: al.rol || "arbitro",
                                celular: al.celular || "",
                                codigo: generarCodigoAliadoPorCelular(al.rol || "arbitro", al.celular || "") || al.codigo || "",
                                porcentajeComision: al.porcentajeComision || 15,
                                medioPago: al.medioPago || "",
                                activo: al.activo !== false
                              })
                            }
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold"
                          >
                            Editar
                          </button>
                          {celWa && (
                            <a
                              href={`https://wa.me/${celWa.startsWith("57") ? celWa : `57${celWa}`}?text=${encodeURIComponent(
                                `Hola ${al.nombre}, tu código de aliado en torneo.live es *${cod}*. Llevas ${torneosActivosRef.length} torneo(s) activo(s) y una comisión estimada de $${comisionGanada.toLocaleString("es-CO")} COP.`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold"
                            >
                              WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECCIÓN 5: CONFIGURAR USUARIO Y CONTRASEÑA DE ACCESO MASTER */}
        {masterTab === "seguridad_master" && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              // AUDITORÍA DE DOWNGRADE Y CONGELAMIENTO SEGURO
              const torneoPrevio = todosTorneos.find((x) => x.slug === editTorneoMaster.slug);
              if (torneoPrevio) {
                const alertas = [];
                const nuevoLimite = Number(editTorneoMaster.suscripcion?.limiteEquipos ?? 32);
                const cantActual = (editTorneoMaster.equipos || []).length;
                if (cantActual > nuevoLimite) {
                  alertas.push(`• El cupo elegido (${nuevoLimite} eq.) es menor a los ${cantActual} equipos ya inscritos (no se borrarán, pero no podrán agregar más).`);
                }
                const prevMods = torneoPrevio.reglasJuego?.modulosActivos || {};
                const newMods = editTorneoMaster.reglasJuego?.modulosActivos || {};
                if (prevMods.tesoreria !== false && newMods.tesoreria === false && (torneoPrevio.movimientosTesoreria || []).length > 0) {
                  alertas.push("• Se desactivará Tesorería Pro (los movimientos registrados quedarán congelados sin borrarse).");
                }
                if (prevMods.juegoLimpio !== false && newMods.juegoLimpio === false && (torneoPrevio.sanciones || []).length > 0) {
                  alertas.push("• Se desactivará Juego Limpio y Disciplina (el historial disciplinario quedará congelado).");
                }
                if (prevMods.estadisticasPro !== false && newMods.estadisticasPro === false) {
                  alertas.push("• Se desactivará Estadísticas Pro (goleadores y valla menos vencida).");
                }
                if (alertas.length > 0) {
                  const okDowngrade = window.confirm(
                    "⚠️ AUDITORÍA DE CAMBIO DE PLAN / COMPLEMENTOS:\n\n" +
                    alertas.join("\n") +
                    "\n\n¿Deseas aplicar estos cambios manteniendo los datos históricos congelados de forma segura?"
                  );
                  if (!okDowngrade) return;
                }
              }
              await setDoc(doc(db, "configuracion_web", "master_auth"), masterCreds, { merge: true });
              alert("Credenciales de Master Admin actualizadas en tiempo real.");
            }}
            className="max-w-md rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3 text-xs"
          >
            <h3 className="font-extrabold text-white text-sm">Cambiar Usuario y Contraseña del Modo Master</h3>
            <div>
              <label className="block text-slate-400 mb-1">Usuario Master</label>
              <input
                type="text"
                required
                value={masterCreds.usuario}
                onChange={(e) => setMasterCreds({ ...masterCreds, usuario: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Nueva Contraseña Master</label>
              <input
                type="text"
                required
                value={masterCreds.clave}
                onChange={(e) => setMasterCreds({ ...masterCreds, clave: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black">
              Guardar Credenciales Master
            </button>
          </form>
        )}

        {/* MODAL MAESTRO DE EDICIÓN TOTAL (SIN RESTRICCIONES DE ESTADO DEL TORNEO) */}
        {editTorneoMaster && (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <form
              onSubmit={handleGuardarTorneoMaster} onKeyDown={(e) => { if (e.key === "Enter" && e.target?.tagName === "INPUT") e.preventDefault(); }}
              className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-3xl p-6 space-y-5 text-xs my-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-black text-white">
                  {editTorneoMaster.esNuevo
                    ? "Crear Nuevo Torneo (Enlace automático de 9 letras)"
                    : `Edición Total Master: ${editTorneoMaster.slug}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditTorneoMaster(null)}
                  className="text-slate-400 hover:text-white font-bold text-base"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Nombre del Torneo *</label>
                  <input
                    required
                    type="text"
                    value={editTorneoMaster.identidad?.nombreTorneo || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        slug: editTorneoMaster.esNuevo
                          ? generarSlug9Letras(
                        val,
                        editTorneoMaster.deporte || editTorneoMaster.configuracionDeportiva?.deporte || "futbol",
                        todosTorneos.map((x) => x.slug)
                      )
                          : editTorneoMaster.slug,
                        identidad: { ...editTorneoMaster.identidad, nombreTorneo: val }
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Enlace (9 letras: deporte + torneo)</label>
                  <input
                    type="text"
                    disabled={!editTorneoMaster.esNuevo}
                    value={editTorneoMaster.slug || ""}
                    onChange={(e) => setEditTorneoMaster({ ...editTorneoMaster, slug: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-mono disabled:opacity-60"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                      <label className="block text-slate-400">Organizador Único *</label>
                      {organizadores.length > 0 && (
                        <select
                          value={editTorneoMaster.organizadorId || ""}
                          onChange={(e) => {
                            const sel = organizadores.find((o) => o.id === e.target.value);
                            if (sel) {
                              setEditTorneoMaster({
                                ...editTorneoMaster,
                                organizadorId: sel.id,
                                pinAdmin: sel.pinMaestro || editTorneoMaster.pinAdmin,
                                identidad: {
                                  ...editTorneoMaster.identidad,
                                  organizador: sel.nombre,
                                  celularContacto: sel.celular || ""
                                }
                              });
                            }
                          }}
                          className="px-2 py-0.5 rounded-lg bg-slate-950 border border-cyan-500/40 text-cyan-300 text-[10px] font-bold max-w-[155px] truncate"
                        >
                          <option value="">-- Elegir existente --</option>
                          {organizadores.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.nombre} ({o.celular})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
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
                  <label className="block text-slate-400 mb-1">Celular Usuario Login *</label>
                  <input
                    required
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
                  <label className="block text-slate-400 mb-1">PIN de Acceso *</label>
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
                      className="px-2.5 rounded-xl bg-slate-800 text-white font-bold"
                    >
                      🎲
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Deporte Oficial *</label>
                  <select
                    value={editTorneoMaster.deporte || editTorneoMaster.configuracionDeportiva?.deporte || "futbol"}
                    onChange={(e) => {
                      const nuevoDep = e.target.value;
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        deporte: nuevoDep,
                        slug: editTorneoMaster.esNuevo
                          ? generarSlug9Letras(
                              editTorneoMaster.identidad?.nombreTorneo || "",
                              nuevoDep,
                              todosTorneos.map((x) => x.slug)
                            )
                          : editTorneoMaster.slug,
                        configuracionDeportiva: {
                          ...editTorneoMaster.configuracionDeportiva,
                          deporte: nuevoDep
                        }
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-300 font-bold"
                  >
                    <option value="futbol">⚽ Fútbol / Microfútbol</option>
                    <option value="baloncesto">🏀 Baloncesto</option>
                    <option value="voleibol">🏐 Voleibol</option>
                    <option value="raqueta">🎾 Raqueta (Pádel / Tenis)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Categoría Oficial</label>
                  <select
                    value={editTorneoMaster.configuracionDeportiva?.categoria || "unica"}
                    onChange={(e) =>
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        configuracionDeportiva: {
                          ...editTorneoMaster.configuracionDeportiva,
                          categoria: e.target.value
                        }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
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
                  <label className="block text-slate-400 mb-1">Número de Grupos (Modificable)</label>
                  <select
                    value={editTorneoMaster.configuracionDeportiva?.numeroGrupos ?? 2}
                    onChange={(e) =>
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        configuracionDeportiva: {
                          ...editTorneoMaster.configuracionDeportiva,
                          numeroGrupos: Number(e.target.value)
                        }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                                                                                            <option value={1}>1 Grupo (Tabla Única)</option>
                        <option value={2}>2 Grupos (A - B)</option>
                        <option value={3}>3 Grupos (A - B - C)</option>
                        <option value={4}>4 Grupos (A - B - C - D)</option>
                        <option value={5}>5 Grupos (A - B - C - D - E)</option>
                        <option value={6}>6 Grupos (A - B - C - D - E - F)</option>
                        <option value={7}>7 Grupos (A - B - C - D - E - F - G)</option>
                        <option value={8}>8 Grupos (A - B - C - D - E - F - G - H)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Fases del Torneo (Modificable)</label>
                  <select
                    value={editTorneoMaster.configuracionDeportiva?.fasesTorneo || "grupos_y_llaves_ida_vuelta"}
                    onChange={(e) =>
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        configuracionDeportiva: {
                          ...editTorneoMaster.configuracionDeportiva,
                          fasesTorneo: e.target.value
                        }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="grupos_y_eliminacion_directa">Grupos + Eliminación Directa</option>
                    <option value="grupos_y_llaves_ida_vuelta">Grupos + Llaves Ida y Vuelta</option>
                                      <option value="liga_todos_contra_todos">Liga (Tabla Única · Todos contra Todos)</option>
                  <option value="liga_partidos_aleatorios">Liga (Tabla Única · X Partidos Aleatorios)</option>
                    <option value="todos_contra_todos_final">Todos contra Todos + Gran Final</option>
                    <option value="eliminacion_directa_pura">Eliminación Directa Pura</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Estado Suscripción / PoC</label>
                  <select
                    value={editTorneoMaster.suscripcion?.estado || "activo"}
                    onChange={(e) =>
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        suscripcion: { ...editTorneoMaster.suscripcion, estado: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-300 font-bold"
                  >
                    <option value="activo">Activo / Autorizado</option>
                    <option value="pendiente_autorizacion">Pendiente Autorización</option>
                    <option value="suspendido">Suspendido</option>
                  </select>
                </div>
              </div>

              {/* Plan, Cupo de Equipos y Complementos Activos */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-cyan-500/30 space-y-3">
                {(() => {
                  const PLANES_MASTER_PRESET = {
                    poc: {
                      nombre: "PoC (Prueba 30 días)",
                      limiteEquipos: 16,
                      incluidos: ["tesoreria", "juegoLimpio", "carneDigitalQR", "estadisticasPro", "publicidadPropia", "planilleroCancha", "placasGraficasPro"]
                    },
                    esencial: {
                      nombre: "Plan Esencial (1 Torneo)",
                      limiteEquipos: 32,
                      incluidos: []
                    },
                    cancha: {
                      nombre: "Plan Cancha (1-3 Torneos)",
                      limiteEquipos: 32,
                      incluidos: ["juegoLimpio", "estadisticasPro"]
                    },
                    liga: {
                      nombre: "Plan Liga (3-6 Torneos)",
                      limiteEquipos: 64,
                      incluidos: ["tesoreria", "juegoLimpio", "carneDigitalQR", "estadisticasPro", "publicidadPropia", "planilleroCancha", "placasGraficasPro"]
                    },
                    corporativo: {
                      nombre: "Plan Corporativo (+6 Torneos)",
                      limiteEquipos: 128,
                      incluidos: ["tesoreria", "juegoLimpio", "carneDigitalQR", "estadisticasPro", "publicidadPropia", "planilleroCancha", "placasGraficasPro"]
                    }
                  };
                  const planActualKey = editTorneoMaster.suscripcion?.plan || "";
                  const incluidosPlanActual = PLANES_MASTER_PRESET[planActualKey]?.incluidos || [];

                  return (
                    <>
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div>
                          <p className="font-black text-cyan-400 uppercase">Plan, Capacidad y Complementos del Torneo</p>
                          <p className="text-[11px] text-slate-400">Al elegir un plan se ajustan automáticamente el cupo y los módulos incluidos.</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-slate-400 font-bold">Plan Base:</span>
                            <select
                              value={planActualKey}
                              onChange={(e) => {
                                const key = e.target.value;
                                const preset = PLANES_MASTER_PRESET[key];
                                if (!preset) {
                                  setEditTorneoMaster({
                                    ...editTorneoMaster,
                                    suscripcion: {
                                      ...editTorneoMaster.suscripcion,
                                      plan: "",
                                      planNombre: ""
                                    }
                                  });
                                  return;
                                }
                                const todosKeys = ["tesoreria", "juegoLimpio", "carneDigitalQR", "estadisticasPro", "publicidadPropia", "planilleroCancha", "placasGraficasPro"];
                                const nuevosModulos = {};
                                todosKeys.forEach((k) => {
                                  nuevosModulos[k] = preset.incluidos.includes(k);
                                });
                                setEditTorneoMaster({
                                  ...editTorneoMaster,
                                  suscripcion: {
                                    ...editTorneoMaster.suscripcion,
                                    plan: key,
                                    planNombre: preset.nombre,
                                    limiteEquipos: preset.limiteEquipos
                                  },
                                  reglasJuego: {
                                    ...editTorneoMaster.reglasJuego,
                                    modulosActivos: {
                                      ...(editTorneoMaster.reglasJuego?.modulosActivos || {}),
                                      ...nuevosModulos
                                    }
                                  }
                                });
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-cyan-500/40 text-cyan-300 font-bold text-xs"
                            >
                              <option value="">-- Elegir Plan --</option>
                              <option value="poc">PoC (Prueba 30 días)</option>
                              <option value="esencial">Plan Esencial (1 Torneo)</option>
                              <option value="cancha">Plan Cancha (1-3 Torneos)</option>
                              <option value="liga">Plan Liga (3-6 Torneos)</option>
                              <option value="corporativo">Plan Corporativo (+6 Torneos)</option>
                            </select>
                          </div>

                          <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] text-slate-300">
                      <span className="text-slate-400 font-bold">Plan Actual:</span>
                      <span className="font-black text-emerald-400 uppercase">
                        {editTorneoMaster?.suscripcion?.plan || "Esencial"}
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-400 font-bold">Cupo Equipos:</span>
                            <select
                              value={Number(editTorneoMaster.suscripcion?.limiteEquipos ?? 32)}
                              onChange={(e) =>
                                setEditTorneoMaster({
                                  ...editTorneoMaster,
                                  suscripcion: {
                                    ...editTorneoMaster.suscripcion,
                                    limiteEquipos: Number(e.target.value)
                                  }
                                })
                              }
                              className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-emerald-300 font-bold text-xs"
                            >
                              <option value={16}>16 Equipos</option>
                              <option value={32}>32 Equipos</option>
                              <option value={64}>64 Equipos</option>
                              <option value={128}>Ilimitado (+64)</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                        {[
                          { key: "tesoreria", label: "Tesorería Pro", desc: "Inscripciones, arbitrajes y caja" },
                          { key: "juegoLimpio", label: "Juego Limpio y Disciplina", desc: "Tarjetas, multas y sancionados" },
                          { key: "carneDigitalQR", label: "Carné Digital QR", desc: "Verificación en cancha con QR" },
                          { key: "estadisticasPro", label: "Estadísticas Pro", desc: "Goleadores y valla menos vencida" },
                          { key: "publicidadPropia", label: "Publicidad Propia", desc: "Banners y patrocinadores del torneo" },
                  { key: "planilleroCancha", label: "Modo Planillero en Cancha", desc: "Acceso con PIN para goles y tarjetas sin ver tesorería" },
                  { key: "placasGraficasPro", label: "Placas Gráficas Pro", desc: "Descarga PNG de jornada y resultados con patrocinadores" }
                        ].map((mod) => {
                          const activo = ["publicidadPropia", "planilleroCancha", "placasGraficasPro"].includes(mod.key) ? editTorneoMaster.reglasJuego?.modulosActivos?.[mod.key] === true : editTorneoMaster.reglasJuego?.modulosActivos?.[mod.key] !== false;
                          const incluidoEnPlan = incluidosPlanActual.includes(mod.key);
                          return (
                            <label
                              key={mod.key}
                              className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                                activo
                                  ? "bg-emerald-500/10 border-emerald-500/40 text-white"
                                  : "bg-slate-900/80 border-slate-800 text-slate-400"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={activo}
                                onChange={(e) =>
                                  setEditTorneoMaster({
                                    ...editTorneoMaster,
                                    reglasJuego: {
                                      ...editTorneoMaster.reglasJuego,
                                      modulosActivos: {
                                        ...(editTorneoMaster.reglasJuego?.modulosActivos || {}),
                                        [mod.key]: e.target.checked
                                      }
                                    }
                                  })
                                }
                                className="mt-0.5 accent-emerald-500 w-4 h-4"
                              />
                              <div className="leading-tight flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="block text-xs font-extrabold">{mod.label}</span>
                                  {incluidoEnPlan && (
                                    <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[9px] font-black uppercase">
                                      Incluido
                                    </span>
                                  )}
                                </div>
                                <span className="block text-[10px] text-slate-400 mt-0.5">{mod.desc}</span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Ubicaciones de Canchas con Google Maps */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <p className="font-black text-emerald-400 uppercase">Ubicaciones de Canchas (Google Maps)</p>
                {(editTorneoMaster.sedes || []).map((sede, idx) => (
                  <div key={sede.id || idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Nombre Cancha"
                      value={sede.nombre || ""}
                      onChange={(e) => {
                        const sedes = [...editTorneoMaster.sedes];
                        sedes[idx] = { ...sede, nombre: e.target.value };
                        setEditTorneoMaster({ ...editTorneoMaster, sedes });
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    />
                    <input
                      type="text"
                      placeholder="Dirección / Barrio"
                      value={sede.direccion || ""}
                      onChange={(e) => {
                        const sedes = [...editTorneoMaster.sedes];
                        sedes[idx] = { ...sede, direccion: e.target.value };
                        setEditTorneoMaster({ ...editTorneoMaster, sedes });
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    />
                    <input
                      type="url"
                      placeholder="Enlace Google Maps"
                      value={sede.mapsUrl || ""}
                      onChange={(e) => {
                        const sedes = [...editTorneoMaster.sedes];
                        sedes[idx] = { ...sede, mapsUrl: e.target.value };
                        setEditTorneoMaster({ ...editTorneoMaster, sedes });
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-cyan-300"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditTorneoMaster({
                          ...editTorneoMaster,
                          sedes: editTorneoMaster.sedes.filter((_, i) => i !== idx)
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-red-500/15 text-red-400 font-bold"
                    >
                      Quitar Sede
                    </button>
                  </div>
                ))}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Nueva cancha..."
                    value={nuevaSedeMaster.nombre}
                    onChange={(e) => setNuevaSedeMaster({ ...nuevaSedeMaster, nombre: e.target.value })}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                  <input
                    type="text"
                    placeholder="Dirección..."
                    value={nuevaSedeMaster.direccion}
                    onChange={(e) => setNuevaSedeMaster({ ...nuevaSedeMaster, direccion: e.target.value })}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                  <input
                    type="url"
                    placeholder="URL Google Maps..."
                    value={nuevaSedeMaster.mapsUrl}
                    onChange={(e) => setNuevaSedeMaster({ ...nuevaSedeMaster, mapsUrl: e.target.value })}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!nuevaSedeMaster.nombre.trim()) return;
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        sedes: [...(editTorneoMaster.sedes || []), { id: `sede_${Date.now()}`, ...nuevaSedeMaster }]
                      });
                      setNuevaSedeMaster({ nombre: "", direccion: "", mapsUrl: "" });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold"
                  >
                    + Agregar Cancha Maps
                  </button>
                </div>
              </div>

              {/* Gestión Completa de Equipos Participantes desde Master */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <p className="font-black text-cyan-400 uppercase">
                  Equipos Participantes ({(editTorneoMaster.equipos || []).length})
                </p>
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {(editTorneoMaster.equipos || []).map((eq, idx) => (
                    <div key={eq.id} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
                      <input
                        type="text"
                        value={eq.nombre}
                        onChange={(e) => {
                          const eqs = [...editTorneoMaster.equipos];
                          eqs[idx] = { ...eq, nombre: e.target.value };
                          setEditTorneoMaster({ ...editTorneoMaster, equipos: eqs });
                        }}
                        className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-white font-bold"
                      />
                      <select
                        value={eq.grupo || "A"}
                        onChange={(e) => {
                          const eqs = [...editTorneoMaster.equipos];
                          eqs[idx] = { ...eq, grupo: e.target.value };
                          setEditTorneoMaster({ ...editTorneoMaster, equipos: eqs });
                        }}
                        className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-white"
                      >
                        {LETRAS_GRUPOS.map((g) => (
                          <option key={g} value={g}>
                            Grupo {g}
                          </option>
                        ))}
                        <option value="General">General</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Delegado"
                        value={eq.delegado || ""}
                        onChange={(e) => {
                          const eqs = [...editTorneoMaster.equipos];
                          eqs[idx] = { ...eq, delegado: e.target.value };
                          setEditTorneoMaster({ ...editTorneoMaster, equipos: eqs });
                        }}
                        className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-white"
                      />
                      <input
                        type="tel"
                        placeholder="Celular"
                        value={eq.telefono || ""}
                        onChange={(e) => {
                          const eqs = [...editTorneoMaster.equipos];
                          eqs[idx] = { ...eq, telefono: e.target.value };
                          setEditTorneoMaster({ ...editTorneoMaster, equipos: eqs });
                        }}
                        className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditTorneoMaster({
                            ...editTorneoMaster,
                            equipos: editTorneoMaster.equipos.filter((x) => x.id !== eq.id)
                          })
                        }
                        className="px-2 py-1 rounded-lg bg-red-500/15 text-red-400 font-bold"
                      >
                        Eliminar
                      </button>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-800">
                  <input
                    type="text"
                    placeholder="Nuevo equipo..."
                    value={nuevoEquipoMaster.nombre}
                    onChange={(e) => setNuevoEquipoMaster({ ...nuevoEquipoMaster, nombre: e.target.value })}
                    className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                  <select
                    value={nuevoEquipoMaster.grupo}
                    onChange={(e) => setNuevoEquipoMaster({ ...nuevoEquipoMaster, grupo: e.target.value })}
                    className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  >
                    {LETRAS_GRUPOS.map((g) => (
                      <option key={g} value={g}>
                        Grupo {g}
                      </option>
                    ))}
                    <option value="General">General</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Delegado..."
                    value={nuevoEquipoMaster.delegado}
                    onChange={(e) => setNuevoEquipoMaster({ ...nuevoEquipoMaster, delegado: e.target.value })}
                    className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                  <input
                    type="tel"
                    placeholder="Celular..."
                    value={nuevoEquipoMaster.telefono}
                    onChange={(e) => setNuevoEquipoMaster({ ...nuevoEquipoMaster, telefono: e.target.value })}
                    className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!nuevoEquipoMaster.nombre.trim()) return;
                      setEditTorneoMaster({
                        ...editTorneoMaster,
                        equipos: [
                          ...(editTorneoMaster.equipos || []),
                          {
                            id: `eq_${Date.now()}`,
                            ...nuevoEquipoMaster,
                            escudoUrl: "",
                            abonoInscripcion: 0,
                            deudaPendiente: 0,
                            jugadores: []
                          }
                        ]
                      });
                      setNuevoEquipoMaster({ nombre: "", grupo: "A", delegado: "", telefono: "" });
                    }}
                    className="px-2 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-black"
                  >
                    + Agregar Equipo
                  </button>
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
                  {editTorneoMaster.esNuevo ? "Guardar y Crear Torneo" : "Guardar Todo en Tiempo Real"}
                </button>
              </div>
            </form>
          </div>
        )}
      <footer className="mt-auto border-t border-sky-500/20 bg-[#081426] py-8 px-4 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-slate-300 font-bold">
              TorneosTS (<span className="text-sky-400">torneo.live</span>) · Plataforma diseñada y desarrollada por{" "}
              <span className="text-white font-black">Tekcellcom Solutions</span>.
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              © 2026 Tekcellcom Solutions. Todos los derechos reservados. Prohibida su reproducción total o parcial sin autorización.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 font-bold text-slate-300">
            <a href="/" className="hover:text-sky-400 transition">Inicio</a>
            <a href="/?vista=planes" className="hover:text-sky-400 transition">Planes Disponibles</a>
            <a href="/?vista=contacto" className="hover:text-sky-400 transition">Contáctenos</a>
          </div>
        </div>
      </footer>
      </div>
    );
}

import React, { useEffect, useMemo, useState } from "react";
import { arrayUnion, collection, deleteDoc, doc, increment, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db, uploadMediaToCloudinary } from "../../firebase";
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
import AdAndPopupEngine from "../../AdAndPopupEngine";
import CargaMasivaJugadoresModal from "../../CargaMasivaJugadoresModal";
import CuadroEliminatorioProyectado from "../shared/CuadroEliminatorioProyectado";
import {
  EPS_COLOMBIA,
  validarJugadorColombia,
  calcularDisciplinaYEstadisticas,
  generarPlacaTablaCanvas,
  generarPlacaJornadaCanvas,
  EstudioPlacaGraficaPro,
  compartirCarnesQRWhatsApp,
  generarPlanillaCarnesQRCanvas,
  CarneDigitalModal
} from "../../TournamentProModules";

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

const CATEGORIAS_EDAD_MINIMA = ["veteranos_35", "veteranos_40", "master_45"];

// Torneo Demo Oficial ("cop") — Base definitiva: Copa Demo con Equipo 1 al Equipo 16
const DEMO_TOURNAMENT_DATA = {
  identidad: {
    nombreTorneo: "Copa TS",
    nombreBloqueado: true,
    organizador: "Torneos TS",
    frase: "Entorno oficial de demostración · Usuario: demo / PIN: 1234",
    celularContacto: "3001234567",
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
  ciudad: "Bogotá",
  sedes: [
    {
      id: "sede_demo",
      nombre: "Estadio de Techo",
      direccion: "Bogotá",
      mapsUrl: "",
      wazeUrl: ""
    }
  ],
  inscripcionesAbiertas: true,
  valorInscripcion: "$350.000",
  pinAdmin: "1234",
  usuarioDemo: "demo",
  configuracionDeportiva: {
    modalidadFutbol: "banquitas",
    categoria: "unica",
    rama: "Masculino",
    numeroEquiposObjetivo: 20,
    numeroGrupos: 2,
    fasesTorneo: "grupos_y_llaves_ida_vuelta",
    maxJugadoresPorEquipo: 12,
    permitirExcepcionesEdad: false,
    cantidadExcepcionesEdad: 2,
    edadMinimaExcepcion: 38
  },
  reglasJuego: {
    puntosVictoria: 3,
    puntosEmpate: 1,
    penaltisEnEmpate: true,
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
    modo: "demo_oficial",
    estado: "activo",
    fechaInicio: "2026-12-01T00:00:00Z",
    fechaVencimiento: "2028-12-01T00:00:00Z",
    diasPruebaTotal: 30,
    maxEquiposPorTorneo: 64
  },
  transmisionEnVivo: {
    activa: false,
    plataforma: "youtube",
    urlTransmision: "",
    tituloTransmision: ""
  },
  comunicados: [],
  movimientosTesoreria: [],
  equipos: [
    { id: "eq_1", nombre: "Real Club Deportivo Valterra", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_2", nombre: "Atlético Metropolitano FC", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_3", nombre: "Unión Deportiva Montalvo", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_4", nombre: "Sporting Club Belvedere", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_5", nombre: "Racing Club San Lorenzo", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_6", nombre: "Olympique de Castelar", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_7", nombre: "Internacional del Norte FC", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_8", nombre: "Club Atlético Victoria", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_9", nombre: "Deportivo Alborada", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_10", nombre: "Dinamo Central FC", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_11", nombre: "Real Sociedad del Valle", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_12", nombre: "Vanguardia Club de Fútbol", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_13", nombre: "Círculo Deportivo Aurora", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_14", nombre: "Unión Atlética Imperia", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_15", nombre: "Estrella Roja del Sur", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_16", nombre: "Club Deportivo Altamira", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_17", nombre: "AC Soberano", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_18", nombre: "Real Unión Concordia", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_19", nombre: "Sporting Villafranca", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_20", nombre: "Atlético Continental", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] }
  ],
  partidos: []
};


// Torneo Oficial en Producción (?torneo=copa-navidad-arborizadora) — Datos reales extraídos del fixture
const COPA_NAVIDAD_DATA = {
  identidad: {
    nombreTorneo: "Copa Navidad · Cancha Arborizadora Baja",
    nombreBloqueado: true,
    organizador: "William Ortegón y Jackson Cruz (Torneos WJ)",
    frase: "Honestidad, Seriedad y Cumplimiento · Deporte, Amistad y Pasión",
    celularContacto: "3017610238",
    celularSecundario: "3142803516",
    colorPrimario: "#10b981",
    logoUrl: "",
    redesSociales: {
      instagram: { activa: false, url: "" },
      facebook: { activa: true, url: "https://facebook.com" },
      tiktok: { activa: true, url: "https://tiktok.com" },
      youtube: { activa: false, url: "" },
      x_twitter: { activa: false, url: "" },
      kick_twitch: { activa: false, url: "" }
    },
    patrocinadores: [
      { id: "pat_silky", nombre: "Silky Sport", logoUrl: "", enlaceWhatsapp: "" }
    ]
  },
  ciudad: "Bogotá",
  sedes: [
    {
      id: "sede_arb",
      nombre: "Cancha Arborizadora Baja",
      direccion: "Arborizadora Baja, Ciudad Bolívar, Bogotá",
      mapsUrl: "https://maps.google.com/?q=Arborizadora+Baja+Bogota",
      wazeUrl: "https://waze.com/ul?q=Arborizadora+Baja+Bogota"
    }
  ],
  inscripcionesAbiertas: false,
  valorInscripcion: "$400.000",
  pinAdmin: "1234",
  configuracionDeportiva: {
    modalidadFutbol: "banquitas",
    categoria: "veteranos_35",
    rama: "Masculino",
    numeroEquiposObjetivo: 20,
    numeroGrupos: 2,
    fasesTorneo: "grupos_y_llaves_ida_vuelta",
    maxJugadoresPorEquipo: 12,
    permitirExcepcionesEdad: false,
    cantidadExcepcionesEdad: 0,
    edadMinimaExcepcion: null
  },
  reglasJuego: {
    puntosVictoria: 3,
    puntosEmpate: 1,
    penaltisEnEmpate: true,
    puntosExtraPenaltis: 1,
    cobroTarjetasHabilitado: true,
    tarifasTesoreria: {
      valorInscripcion: 400000,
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
    modo: "plan_pago",
    estado: "activo",
    fechaInicio: "2026-11-01T00:00:00Z",
    fechaVencimiento: "2027-11-01T00:00:00Z",
    diasPruebaTotal: 30,
    maxEquiposPorTorneo: 32
  },
  transmisionEnVivo: {
    activa: false,
    plataforma: "facebook",
    urlTransmision: "",
    tituloTransmision: "Copa Navidad · Cancha Arborizadora Baja"
  },
  comunicados: [
    {
      id: "com_cn_1",
      categoria: "Reglamento",
      titulo: "Premiación Oficial, Tarifas y Cierre 18 de Diciembre",
      descripcion:
        "Inscripción: $400.000 | Arbitraje: $70.000 por encuentro ($35.000 por equipo). Premiación: Campeón $6.000.000 · Subcampeón $2.500.000 · Tercer puesto $1.000.000 · Cuarto puesto $1.000.000. Equipo con 2 W queda eliminado. Cierre proyectado el 18 de diciembre; presentarse uniformados con camiseta numerada.",
      fechaEvento: "2026-12-18",
      destacado: true
    },
    {
      id: "com_cn_2",
      categoria: "Fecha Especial",
      titulo: "Sistema de Clasificación: Primera Ronda (12), Tercera Ronda (6) y Tapazo",
      descripcion:
        "Clasifican 6 equipos por grupo a Primera Ronda (Ida y Vuelta: 1°A vs 6°B, 2°A vs 5°B, 3°A vs 4°B, 4°A vs 3°B, 5°A vs 2°B, 6°A vs 1°B). Luego Tercera Ronda (6 equipos ida y vuelta): los 3 ganadores avanzan directo y los 3 perdedores disputan un Tapazo (sale 1 eliminado y los 2 restantes juegan partido extra por el 4° cupo a Cruzados).",
      fechaEvento: "2026-12-12",
      destacado: true
    }
  ],
  movimientosTesoreria: [],
  equipos: [
    { id: "eq_a1", nombre: "Foráneos", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_a2", nombre: "La Recocha", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_a3", nombre: "Evolución", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_a4", nombre: "Los de Lain", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_a5", nombre: "Azafatas Club Venecia", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_a6", nombre: "Importaciones Fénix", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_a7", nombre: "Juventus FC", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_a8", nombre: "Los Z FC", grupo: "A", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b1", nombre: "Angel Lujos", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b2", nombre: "La Suprema G E R-Y", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b3", nombre: "Q Antico", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b4", nombre: "Bremen", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b5", nombre: "Yellows Cars", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b6", nombre: "Combo de Carlos", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b7", nombre: "Combo de Jhon's", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] },
    { id: "eq_b8", nombre: "La Concordia", grupo: "B", delegado: "", telefono: "", escudoUrl: "", abonoInscripcion: 0, deudaPendiente: 0, jugadores: [] }
  ],
  partidos: [
    // FECHA 1 (10 al 13 de Noviembre de 2026)
    { id: "cn_f1_01", jornada: "Fecha 1", grupo: "B", fecha: "2026-11-10", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_b7", visitanteId: "eq_b4", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_02", jornada: "Fecha 1", grupo: "A", fecha: "2026-11-10", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a1", visitanteId: "eq_a2", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_03", jornada: "Fecha 1", grupo: "A", fecha: "2026-11-10", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_a1", visitanteId: "eq_a8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_04", jornada: "Fecha 1", grupo: "A", fecha: "2026-11-11", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_a5", visitanteId: "eq_a4", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_05", jornada: "Fecha 1", grupo: "A", fecha: "2026-11-11", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a3", visitanteId: "eq_a7", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_06", jornada: "Fecha 1", grupo: "B", fecha: "2026-11-11", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_b6", visitanteId: "eq_b8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_07", jornada: "Fecha 1", grupo: "B", fecha: "2026-11-12", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_b5", visitanteId: "eq_b3", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_08", jornada: "Fecha 1", grupo: "A", fecha: "2026-11-12", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a6", visitanteId: "eq_a3", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_09", jornada: "Fecha 1", grupo: "A", fecha: "2026-11-12", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_a6", visitanteId: "eq_a8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_10", jornada: "Fecha 1", grupo: "A", fecha: "2026-11-13", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_a2", visitanteId: "eq_a7", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_11", jornada: "Fecha 1", grupo: "B", fecha: "2026-11-13", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_b6", visitanteId: "eq_b2", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_12", jornada: "Fecha 1", grupo: "B", fecha: "2026-11-13", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_b4", visitanteId: "eq_b1", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },

    // FECHA 2 (17 al 20 de Noviembre de 2026)
    { id: "cn_f2_01", jornada: "Fecha 2", grupo: "A", fecha: "2026-11-17", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_a2", visitanteId: "eq_a4", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f2_02", jornada: "Fecha 2", grupo: "A", fecha: "2026-11-17", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a7", visitanteId: "eq_a4", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f2_03", jornada: "Fecha 2", grupo: "B", fecha: "2026-11-17", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_b1", visitanteId: "eq_b3", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f2_04", jornada: "Fecha 2", grupo: "B", fecha: "2026-11-18", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_b6", visitanteId: "eq_b4", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f2_05", jornada: "Fecha 2", grupo: "A", fecha: "2026-11-18", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a3", visitanteId: "eq_a1", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f2_06", jornada: "Fecha 2", grupo: "A", fecha: "2026-11-18", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_a7", visitanteId: "eq_a1", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f2_07", jornada: "Fecha 2", grupo: "A", fecha: "2026-11-19", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_a6", visitanteId: "eq_a2", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f2_08", jornada: "Fecha 2", grupo: "B", fecha: "2026-11-19", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_b1", visitanteId: "eq_b2", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f2_09", jornada: "Fecha 2", grupo: "B", fecha: "2026-11-19", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_b7", visitanteId: "eq_b2", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f2_10", jornada: "Fecha 2", grupo: "A", fecha: "2026-11-20", hora: "19:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a5", visitanteId: "eq_a6", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f2_11", jornada: "Fecha 2", grupo: "A", fecha: "2026-11-20", hora: "20:00", cancha: "Cancha Arborizadora Baja", localId: "eq_a5", visitanteId: "eq_a8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f2_12", jornada: "Fecha 2", grupo: "B", fecha: "2026-11-20", hora: "20:50", cancha: "Cancha Arborizadora Baja", localId: "eq_b5", visitanteId: "eq_b8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f2_13", jornada: "Fecha 2", grupo: "B", fecha: "2026-11-20", hora: "21:40", cancha: "Cancha Arborizadora Baja", localId: "eq_b5", visitanteId: "eq_b7", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },

    // FECHA 3 (24 al 27 de Noviembre de 2026)
    { id: "cn_f3_01", jornada: "Fecha 3", grupo: "B", fecha: "2026-11-24", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_b2", visitanteId: "eq_b4", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f3_02", jornada: "Fecha 3", grupo: "B", fecha: "2026-11-24", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_b2", visitanteId: "eq_b8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f3_03", jornada: "Fecha 3", grupo: "A", fecha: "2026-11-24", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_a6", visitanteId: "eq_a7", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f3_04", jornada: "Fecha 3", grupo: "B", fecha: "2026-11-25", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_b6", visitanteId: "eq_b3", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f3_05", jornada: "Fecha 3", grupo: "A", fecha: "2026-11-25", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a3", visitanteId: "eq_a2", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f3_06", jornada: "Fecha 3", grupo: "A", fecha: "2026-11-25", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_a4", visitanteId: "eq_a1", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f3_07", jornada: "Fecha 3", grupo: "B", fecha: "2026-11-26", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_b3", visitanteId: "eq_b4", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f3_08", jornada: "Fecha 3", grupo: "A", fecha: "2026-11-26", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a2", visitanteId: "eq_a8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f3_09", jornada: "Fecha 3", grupo: "B", fecha: "2026-11-26", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_b7", visitanteId: "eq_b8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f3_10", jornada: "Fecha 3", grupo: "A", fecha: "2026-11-27", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_a5", visitanteId: "eq_a7", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f3_11", jornada: "Fecha 3", grupo: "A", fecha: "2026-11-27", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a5", visitanteId: "eq_a3", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f3_12", jornada: "Fecha 3", grupo: "B", fecha: "2026-11-27", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_b5", visitanteId: "eq_b1", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },

    // FECHA 4 (1 al 4 de Diciembre de 2026)
    { id: "cn_f4_01", jornada: "Fecha 4", grupo: "B", fecha: "2026-12-01", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_b6", visitanteId: "eq_b7", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_02", jornada: "Fecha 4", grupo: "A", fecha: "2026-12-01", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a1", visitanteId: "eq_a6", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_03", jornada: "Fecha 4", grupo: "A", fecha: "2026-12-01", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_a1", visitanteId: "eq_a8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_04", jornada: "Fecha 4", grupo: "B", fecha: "2026-12-02", hora: "19:10", cancha: "Cancha Arborizadora Baja", localId: "eq_b2", visitanteId: "eq_b3", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_05", jornada: "Fecha 4", grupo: "B", fecha: "2026-12-02", hora: "20:00", cancha: "Cancha Arborizadora Baja", localId: "eq_b2", visitanteId: "eq_b5", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_06", jornada: "Fecha 4", grupo: "A", fecha: "2026-12-02", hora: "20:50", cancha: "Cancha Arborizadora Baja", localId: "eq_a3", visitanteId: "eq_a4", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_07", jornada: "Fecha 4", grupo: "A", fecha: "2026-12-02", hora: "21:40", cancha: "Cancha Arborizadora Baja", localId: "eq_a6", visitanteId: "eq_a4", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_08", jornada: "Fecha 4", grupo: "A", fecha: "2026-12-03", hora: "19:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a2", visitanteId: "eq_a5", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_09", jornada: "Fecha 4", grupo: "A", fecha: "2026-12-03", hora: "20:00", cancha: "Cancha Arborizadora Baja", localId: "eq_a7", visitanteId: "eq_a8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_10", jornada: "Fecha 4", grupo: "B", fecha: "2026-12-03", hora: "20:50", cancha: "Cancha Arborizadora Baja", localId: "eq_b8", visitanteId: "eq_b1", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_11", jornada: "Fecha 4", grupo: "B", fecha: "2026-12-03", hora: "21:40", cancha: "Cancha Arborizadora Baja", localId: "eq_b8", visitanteId: "eq_b4", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_12", jornada: "Fecha 4", grupo: "B", fecha: "2026-12-04", hora: "19:10", cancha: "Cancha Arborizadora Baja", localId: "eq_b6", visitanteId: "eq_b5", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_13", jornada: "Fecha 4", grupo: "A", fecha: "2026-12-04", hora: "20:00", cancha: "Cancha Arborizadora Baja", localId: "eq_a3", visitanteId: "eq_a8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_14", jornada: "Fecha 4", grupo: "B", fecha: "2026-12-04", hora: "20:50", cancha: "Cancha Arborizadora Baja", localId: "eq_b3", visitanteId: "eq_b7", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f4_15", jornada: "Fecha 4", grupo: "B", fecha: "2026-12-04", hora: "21:40", cancha: "Cancha Arborizadora Baja", localId: "eq_b1", visitanteId: "eq_b7", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" }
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
const generarSlug3Letras = (nombre, existentes = []) => {
  const base = (nombre || "tor")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 3)
    .padEnd(3, "x");
  if (!existentes.includes(base)) return base;
  return `${base}-${Math.floor(10 + Math.random() * 89)}`;
};

const LETRAS_GRUPOS = ["A", "B", "C", "D", "E", "F", "G", "H"];

export default function TorneosTS({
  initialSlug = "cop",
  initialEquipoId = null,
  isMasterAdmin = false,
  onBackToPortal,
  onNavigateVista
}) {
  // Autenticación de Consola Master Admin (Usuario + Contraseña)
  const [masterAuthenticated, setMasterAuthenticated] = useState(
    () => sessionStorage.getItem("torneosts_master_auth") === "true"
  );
  const [masterCreds, setMasterCreds] = useState({ usuario: "admin", clave: "TorneosTS2026*" });
  const [solicitudesPlanMaster, setSolicitudesPlanMaster] = useState([]);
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

  const [torneo, setTorneo] = useState(null);
  const [torneoOriginal, setTorneoOriginal] = useState(null);
  const [hayCambiosSinGuardar, setHayCambiosSinGuardar] = useState(false);
  const [cargaMasivaEquipoId, setCargaMasivaEquipoId] = useState(null);
  const [equipoGestionId, setEquipoGestionId] = useState(null);
  const [equipoTesoreriaId, setEquipoTesoreriaId] = useState(null);
  const [nuevoEquipoOrg, setNuevoEquipoOrg] = useState({ nombre: "", grupo: "", delegado: "", telefono: "" });
  const [sorteoRepechajeOpen, setSorteoRepechajeOpen] = useState(false);
  const [eliminadosSeleccionadosIds, setEliminadosSeleccionadosIds] = useState([]);
  const [cuposFaltantesSorteo, setCuposFaltantesSorteo] = useState(1);
  const [rondaDestinoSorteo, setRondaDestinoSorteo] = useState("Semifinal");
  const [carneJugadorModal, setCarneJugadorModal] = useState(null);
  const [todosTorneos, setTodosTorneos] = useState([]);
  const [organizadores, setOrganizadores] = useState([]);
  const [publicidadGlobalLista, setPublicidadGlobalLista] = useState([]);
  const [pagosSaas, setPagosSaas] = useState([]);
  const [masterTab, setMasterTab] = useState("torneos");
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
    organizadorId: "",
    tipo: "abono_plan",
    monto: "",
    medioPago: "Nequi",
    nota: ""
  });

  const [tab, setTab] = useState(initialEquipoId ? "equipos" : "tablas");
  const [planilleroAutenticado, setPlanilleroAutenticado] = useState(false);
  const [pinPlanilleroInput, setPinPlanilleroInput] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [loginCelInput, setLoginCelInput] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [showPinModal, setShowPinModal] = useState(false);
  const [misTorneosOrgModal, setMisTorneosOrgModal] = useState(null);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedSponsorEq, setCopiedSponsorEq] = useState("");
  const [uploading, setUploading] = useState(false);

  const [filtroJornada, setFiltroJornada] = useState("todas");
  const [filtroEquipo, setFiltroEquipo] = useState("todos");
  const [fechasSugeridas, setFechasSugeridas] = useState([]);
  const [rondaSiguienteForm, setRondaSiguienteForm] = useState({
    nombreRonda: "Primera Ronda (Llaves)",
    origen: "tablas",
    rondaOrigen: "",
    criterioCruce: "cruzado_invertido",
    idaYVuelta: true,
    clasificadosPorGrupo: 6
  });
  const [mostrarGeneradorLlaves, setMostrarGeneradorLlaves] = useState(false);
  const [llavesBorrador, setLlavesBorrador] = useState([]);

  const [nuevoEquipo, setNuevoEquipo] = useState({ nombre: "", grupo: "A", delegado: "", telefono: "" });
  const [movimientoTesoreriaForm, setMovimientoTesoreriaForm] = useState({
    equipoId: "",
    concepto: "anticipo_inscripcion",
    monto: "",
    medioPago: "Efectivo",
    nota: ""
  });
  const [editMovModal, setEditMovModal] = useState(null);

  const [nuevoPartido, setNuevoPartido] = useState({
    jornada: "Fecha 1",
    grupo: "A",
    fecha: "2026-12-13",
    hora: "19:30",
    cancha: "Cancha Principal",
    localId: "",
    visitanteId: ""
  });
  const [marcadorModal, setMarcadorModal] = useState(null);
  const [editPartidoModal, setEditPartidoModal] = useState(null);
  const [nuevoComunicado, setNuevoComunicado] = useState({
    categoria: "Fecha Especial",
    titulo: "",
    descripcion: "",
    fechaEvento: "",
    imagenUrl: ""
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
  const [patrocinadorDelegadoForm, setPatrocinadorDelegadoForm] = useState({
    delegado: "",
    telefono: ""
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
    const slugNormalizado = initialSlug;
    const savedAuth =
      sessionStorage.getItem(`torneosts_auth_${slugNormalizado}`) ||
      sessionStorage.getItem("torneosts_master_auth");
    if (savedAuth === "true") setIsAdmin(true);

    const ref = doc(db, "tournaments", slugNormalizado);
    const unsub = onSnapshot(ref, async (snap) => {
      if (snap.exists()) {
        const data = { slug: snap.id, ...snap.data() };
        setTorneo(data);
        setTorneoOriginal(data);
        setHayCambiosSinGuardar(false);
        if (initialEquipoId) {
          const eqFound = (data.equipos || []).find((x) => x.id === initialEquipoId);
          if (eqFound) {
            setPatrocinadorDelegadoForm({
              delegado: eqFound.delegado || "",
              telefono: eqFound.telefono || ""
            });
          }
        }
      } else if (slugNormalizado === "cop") {
        await setDoc(ref, DEMO_TOURNAMENT_DATA);
        setTorneo({ slug: "cop", ...DEMO_TOURNAMENT_DATA });
      } else if (slugNormalizado === "copa-navidad-arborizadora") {
        // Blindado: nunca sobrescribir automáticamente un torneo en producción en Firestore
        setTorneo({ slug: "copa-navidad-arborizadora", ...COPA_NAVIDAD_DATA });
      } else {
        setTorneo({
          slug: slugNormalizado,
          ...DEMO_TOURNAMENT_DATA,
          identidad: { ...DEMO_TOURNAMENT_DATA.identidad, nombreTorneo: slugNormalizado }
        });
      }
    });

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

    let unsubAll = () => {};
    let unsubPagosSaas = () => {};
    if (isMasterAdmin) {
      unsubAll = onSnapshot(collection(db, "tournaments"), (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ slug: d.id, ...d.data() }));
        setTodosTorneos(list);
      });
      unsubPagosSaas = onSnapshot(doc(db, "configuracion_web", "tesoreria_saas"), (snap) => {
        if (snap.exists() && Array.isArray(snap.data().movimientos)) {
          setPagosSaas(snap.data().movimientos);
        }
      });
    }

    const unsubAnalitica = onSnapshot(doc(db, "analitica_portal", "resumen_global"), (snap) => {
      if (snap.exists()) {
        setAnaliticaPortal((prev) => ({ ...prev, ...snap.data() }));
      }
    });

    // Registrar visita única por sesión (Portada vs Torneo) sin contar vistas Master
    if (!isMasterAdmin) {
      const claveSesion = initialSlug ? `visita_torneo_${initialSlug}` : "visita_portada_home";
      if (!sessionStorage.getItem(claveSesion)) {
        sessionStorage.setItem(claveSesion, "1");
        const payloadVisita = initialSlug
          ? { visitasPorTorneo: { [initialSlug]: increment(1) } }
          : { visitasPortada: increment(1) };
        setDoc(doc(db, "analitica_portal", "resumen_global"), payloadVisita, { merge: true }).catch((err) =>
          console.warn("No se pudo registrar analítica de visita:", err)
        );
      }
    }

    return () => {
      unsubAnalitica();
      unsub();
      unsubCreds();
      unsubSolicitudesPlan();
      unsubContactoMaster();
      unsubOrgs();
      unsubAll();
      unsubPagosSaas();
    };
  }, [initialSlug, initialEquipoId, isMasterAdmin]);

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

    const faseActiva = torneo.configuracionDeportiva?.fasesTorneo || "grupos_y_llaves_ida_vuelta";
    const numGrupos = Number(torneo.configuracionDeportiva?.numeroGrupos ?? 2);
    const esTablaUnica =
      numGrupos <= 1 ||
      [
        "liga_todos_contra_todos",
        "liga_partidos_aleatorios",
        "todos_contra_todos_final",
        "eliminacion_directa_pura"
      ].includes(faseActiva);

    const agrupado = {};
    if (esTablaUnica) {
      agrupado["General"] = Object.values(stats);
    } else {
      const letrasValidas = ["A", "B", "C", "D", "E", "F", "G", "H"].slice(0, numGrupos);
      letrasValidas.forEach((l) => {
        agrupado[l] = [];
      });
      Object.values(stats).forEach((s, idx) => {
        const g = letrasValidas.includes(s.grupo) ? s.grupo : letrasValidas[idx % letrasValidas.length];
        agrupado[g].push(s);
      });
    }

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
    let lista = [...(torneo?.partidos || [])];

    if (filtroEquipo !== "todos") {
      lista = lista.filter((p) => p.localId === filtroEquipo || p.visitanteId === filtroEquipo);
    }

    if (filtroJornada === "jugados") {
      lista = lista.filter((p) => p.estado === "jugado");
    } else if (filtroJornada === "pendientes") {
      lista = lista.filter((p) => p.estado !== "jugado");
    } else if (filtroJornada !== "todas") {
      lista = lista.filter((p) => p.jornada === filtroJornada);
    }

    return lista.sort((a, b) => {
      const aPend = a.estado !== "jugado";
      const bPend = b.estado !== "jugado";
      // Próximas programadas primero
      if (aPend !== bPend) return aPend ? -1 : 1;

      const fechaA = `${a.fecha || ""} ${a.hora || "00:00"}`;
      const fechaB = `${b.fecha || ""} ${b.hora || "00:00"}`;

      if (aPend && bPend) {
        // Próximas ordenadas de la más cercana a la más lejana
        return fechaA.localeCompare(fechaB);
      }
      // Resultados jugados ordenados del más reciente al más antiguo
      return fechaB.localeCompare(fechaA);
    });
  }, [torneo, filtroJornada, filtroEquipo]);

  const slugActivo = torneo?.slug || initialSlug;

  // Edita únicamente en memoria local hasta que el organizador presione "Guardar Cambios"
  const editarBorradorTorneo = (updated) => {
    setTorneo(updated);
    setHayCambiosSinGuardar(true);
  };

  // Persiste definitivamente en Firebase al confirmar con el botón de guardado
  const guardarTorneo = async (updated = torneo) => {
    if (!updated) return;
    const { slug, ...payload } = updated;
    setTorneo(updated);
    try {
      await setDoc(doc(db, "tournaments", slugActivo), payload);
      setTorneoOriginal(updated);
      setHayCambiosSinGuardar(false);
    } catch (e) {
      alert("Error guardando cambios: " + e.message);
    }
  };

  const descartarCambiosBorrador = () => {
    if (torneoOriginal) {
      setTorneo(torneoOriginal);
    }
    setHayCambiosSinGuardar(false);
  };

  // =========================================================================
  // CONSOLA MASTER SAAS (?admin=master) — PROTEGIDA CON USUARIO Y CONTRASEÑA
  // =========================================================================
  if (isMasterAdmin) {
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
        identidad: {
          nombreTorneo: "",
          nombreBloqueado: true,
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
          numeroEquiposObjetivo: 20,
          numeroGrupos: 2,
          fasesTorneo: "grupos_y_llaves_ida_vuelta",
          maxJugadoresPorEquipo: 12,
          permitirExcepcionesEdad: false,
          cantidadExcepcionesEdad: 2,
          edadMinimaExcepcion: 38
        },
        reglasJuego: DEMO_TOURNAMENT_DATA.reglasJuego,
        suscripcion: {
          modo: "plan_pago",
          estado: "activo",
          fechaInicio: new Date().toISOString(),
          fechaVencimiento: new Date(Date.now() + 365 * 86400000).toISOString(),
          diasPruebaTotal: 30,
          maxEquiposPorTorneo: 32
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
        : generarSlug3Letras(
            editTorneoMaster.identidad.nombreTorneo,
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
    const demoActual = (todosTorneos || []).find((t) => t.slug === "cop") || (torneo?.slug === "cop" ? torneo : null);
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

    await setDoc(doc(db, "organizadores", demoActual?.organizadorId || "org_3001234567"), {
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
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5">Torneo / Enlace (3 letras)</th>
                    <th className="py-2.5">Usuario / Org.</th>
                    <th className="py-2.5">PIN Clave</th>
                    <th className="py-2.5">Estado / Autorización PoC</th>
                    <th className="py-2.5">Acciones (Sin restricción de inicio)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {todosTorneos.map((t) => {
                    const pendiente = t.suscripcion?.estado === "pendiente_autorizacion";
                    return (
                      <tr key={t.slug} className={pendiente ? "bg-amber-500/5" : ""}>
                        <td className="py-3 font-bold text-white">
                          {t.identidad?.nombreTorneo}
                          <span className="block text-[11px] text-emerald-400 font-mono">?torneo={t.slug}</span>
                        </td>
                        <td className="py-3 text-slate-300">
                          <span className="font-mono font-bold text-white block">
                            {t.slug === "cop" && (!t.identidad?.organizador || t.identidad?.organizador === "TorneosTS Demo") ? "Usuario: demo" : t.identidad?.celularContacto || "Sin celular"}
                          </span>
                          <span className="text-slate-400">{t.identidad?.organizador}</span>
                        </td>
                        <td className="py-3">
                          <div className="inline-flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1">
                            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                            <span className="font-mono font-black text-amber-300 text-sm">{t.pinAdmin || "2026"}</span>
                            <button
                              type="button"
                              title="Generar nuevo PIN"
                              onClick={() => { const np = generarPinAleatorio(); if (confirm(`¿Confirmas cambiar el PIN de "${t.identidad?.nombreTorneo}" al nuevo código ${np}?`)) handleActualizarPinRapido(t.slug, np); }}
                              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                            >
                              <Shuffle className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              title="Editar PIN"
                              onClick={() => {
                                const nuevo = prompt(`Nuevo PIN para "${t.identidad?.nombreTorneo}":`, t.pinAdmin || "2026");
                                if (nuevo && confirm(`¿Guardar el nuevo PIN "${nuevo}" para "${t.identidad?.nombreTorneo}"?`)) handleActualizarPinRapido(t.slug, nuevo);
                              }}
                              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3">
                          {pendiente ? (
                            <button
                              onClick={() => handleAutorizarPoc(t)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] animate-pulse"
                            >
                              ✓ Autorizar PoC (30 días)
                            </button>
                          ) : (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                t.suscripcion?.estado === "suspendido"
                                  ? "bg-red-500/15 text-red-400"
                                  : "bg-emerald-500/15 text-emerald-400"
                              }`}
                            >
                              {t.suscripcion?.modo || "activo"} · {t.suscripcion?.estado || "activo"}
                            </span>
                          )}
                          <span className="block font-mono text-[11px] text-slate-400 mt-1">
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
                              <ExternalLink className="w-3 h-3" /> Abrir Panel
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
                              onClick={async () => {
                                if (confirm(`¿Eliminar el torneo "${t.identidad?.nombreTorneo}"?`)) {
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

                      {sol.estado === "pendiente_aprobacion" && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await updateDoc(doc(db, "solicitudes_plan", sol.id), {
                                  estado: "aprobada",
                                  fechaResolucion: serverTimestamp()
                                });

                                const slugs = Array.isArray(sol.torneosSlugs) ? sol.torneosSlugs : [];
                                const listaAddons = Array.isArray(sol.complementosSolicitados)
                                  ? sol.complementosSolicitados
                                  : [];
                                const modulosActivos = {
                                  tesoreria: listaAddons.includes("tesoreria"),
                                  juegoLimpio: listaAddons.includes("juegoLimpio"),
                                  carneDigitalQR: listaAddons.includes("carneQR"),
                                  estadisticasPro: listaAddons.includes("estadisticasPro"),
                                  publicidadPropia: listaAddons.includes("publicidadPropia"),
      planilleroCancha: listaAddons.includes("planilleroCancha"),
      placasGraficasPro: listaAddons.includes("placasGraficasPro")
                                };

                                for (const slug of slugs) {
                                  const tObj = todosTorneos.find((x) => x.id === slug || x.slug === slug);
                                  await updateDoc(doc(db, "torneos", slug), {
                                    "suscripcion.plan": sol.planSolicitado || "esencial",
                                    "suscripcion.limiteEquipos": Number(sol.cupoSolicitado || 32),
                                    "suscripcion.estado": "activo",
                                    "reglasJuego.modulosActivos": {
                                      ...(tObj?.reglasJuego?.modulosActivos || {}),
                                      ...modulosActivos
                                    }
                                  });
                                }

                                alert(
                                  slugs.length > 0
                                    ? `Solicitud aprobada y plan aplicado a: ${slugs.join(", ")}`
                                    : "Solicitud marcada como aprobada."
                                );
                              } catch (err) {
                                alert("Error al aprobar la solicitud: " + err.message);
                              }
                            }}
                            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition"
                          >
                            ✓ Aprobar y Aplicar Plan
                          </button>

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
              onSubmit={handleGuardarTorneoMaster}
              className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-3xl p-6 space-y-5 text-xs my-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-black text-white">
                  {editTorneoMaster.esNuevo
                    ? "Crear Nuevo Torneo (Enlace automático de 3 letras)"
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
                          ? generarSlug3Letras(val, todosTorneos.map((x) => x.slug))
                          : editTorneoMaster.slug,
                        identidad: { ...editTorneoMaster.identidad, nombreTorneo: val }
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Enlace (3 primeras letras)</label>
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
                        {editTorneoMaster?.suscripcion?.plan || torneo?.suscripcion?.plan || "Esencial"}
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
                  Guardar Todo en Tiempo Real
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

  const esTorneoDemo = slugActivo === "cop";
  const pocPendienteAutorizacion = torneo.suscripcion?.estado === "pendiente_autorizacion";
  const torneoYaIniciado = (torneo.partidos || []).some((p) => p.estado === "jugado");
  // En modo Master o Torneo Demo se permite editar todo sin restricción; en torneos normales se bloquea al iniciar
  const bloquearEstructuraPorInicio = torneoYaIniciado && !esTorneoDemo && !masterAuthenticated;

  const numGruposConfig = Number(torneo.configuracionDeportiva?.numeroGrupos ?? 2);
  const maxJugadoresEquipo = Number(torneo.configuracionDeportiva?.maxJugadoresPorEquipo ?? 12);
  const gruposDisponibles = numGruposConfig === 1 ? ["General"] : LETRAS_GRUPOS.slice(0, numGruposConfig);
  const categoriaActual = torneo.configuracionDeportiva?.categoria || "unica";
  const esCategoriaConEdadMinima = CATEGORIAS_EDAD_MINIMA.includes(categoriaActual);

  // Autenticación del Organizador (Para torneo demo "cop": solo usuario "demo" con PIN "1234" o Master)
    const registrarAccesoOrganizador = (rolTexto = "Organizador") => {
    const entrada = {
      torneo: torneo?.identidad?.nombreTorneo || slugActivo || "Torneo",
      slug: slugActivo || "",
      rol: rolTexto,
      fecha: new Date().toISOString()
    };
    setDoc(
      doc(db, "analitica_portal", "resumen_global"),
      { logsAcceso: arrayUnion(entrada) },
      { merge: true }
    ).catch((err) => console.warn("No se pudo registrar acceso de organizador:", err));
  };

  const handleLoginOrganizadorTorneo = (e) => {
    e.preventDefault();
    const userInput = loginCelInput.trim().toLowerCase();
    const celIngresado = loginCelInput.replace(/\D/g, "");
    const pinIngresado = pinInput.trim();
    if (!userInput || !pinIngresado) return;

    // 1. Acceso exclusivo de demostración: solo aplica a "cop"
    if (userInput === "demo" && pinIngresado === "1234") {
      registrarAccesoOrganizador("Organizador Demo");
      sessionStorage.setItem("torneosts_auth_cop", "true");
      try {
        sessionStorage.setItem("torneosts_org_session", JSON.stringify({
          nombre: "TorneosTS Demo",
          celular: "demo",
          torneos: [{ slug: "cop", nombre: "Copa TS" }],
          planActualId: "poc"
        }));
      } catch {}
      setLoginCelInput("");
      setPinInput("");

      if (slugActivo === "cop") {
        setIsAdmin(true);
        setShowPinModal(false);
        setMisTorneosOrgModal(null);
      } else {
        setIsAdmin(false);
        setMisTorneosOrgModal([{ slug: "cop", identidad: { nombreTorneo: "Copa TS (Torneo Demo)" } }]);
      }
      return;
    }

    // 2. Validación de organizador registrado y torneos propios
    const orgRegistrado = organizadores.find(
      (o) => (o.celular || "").replace(/\D/g, "") === celIngresado && (o.pinMaestro || "") === pinIngresado
    );

    const celTorneo = (torneo.identidad?.celularContacto || "").replace(/\D/g, "");
    const perteneceATorneoActual = Boolean(
      masterAuthenticated ||
      (orgRegistrado && (
        (celTorneo && celTorneo === celIngresado) ||
        torneo.organizadorId === orgRegistrado.id ||
        torneo.organizatorId === orgRegistrado.id
      )) ||
      (celTorneo && celIngresado === celTorneo && pinIngresado === (torneo.pinAdmin || "2026"))
    );

    const torneosCoincidentes = (todosTorneos || []).filter((t) => {
      const celT = (t.identidad?.celularContacto || "").replace(/\D/g, "");
      if (orgRegistrado) {
        return (celT && celT === celIngresado) || t.organizadorId === orgRegistrado.id || t.organizatorId === orgRegistrado.id;
      }
      return Boolean(celIngresado && celT === celIngresado && (t.pinAdmin || "2026") === pinIngresado);
    });

    if (perteneceATorneoActual || orgRegistrado || torneosCoincidentes.length > 0) {
      registrarAccesoOrganizador("Organizador Torneo");

      // Guardar sesión solo para los torneos que realmente le pertenecen
      torneosCoincidentes.forEach((t) => {
        if (t.slug) sessionStorage.setItem(`torneosts_auth_${t.slug}`, "true");
      });
      if (perteneceATorneoActual) {
        sessionStorage.setItem(`torneosts_auth_${slugActivo}`, "true");
      }

      try {
        sessionStorage.setItem("torneosts_org_session", JSON.stringify({
          nombre: orgRegistrado?.nombre || (perteneceATorneoActual ? torneo.identidad?.organizador : null) || "Organizador",
          celular: celIngresado,
          torneos: torneosCoincidentes.map((x) => ({ slug: x.slug, nombre: x.identidad?.nombreTorneo || x.slug })),
          planActualId: (perteneceATorneoActual ? torneo.suscripcion?.plan : torneosCoincidentes[0]?.suscripcion?.plan) || "esencial"
        }));
      } catch {}

      setLoginCelInput("");
      setPinInput("");

      if (perteneceATorneoActual) {
        setIsAdmin(true);
        if (torneosCoincidentes.length > 1) {
          setMisTorneosOrgModal(torneosCoincidentes);
        } else {
          setShowPinModal(false);
          setMisTorneosOrgModal(null);
        }
      } else {
        // No tiene permisos en este torneo ajeno: solo mostrar sus propios torneos
        setIsAdmin(false);
        if (torneosCoincidentes.length > 0) {
          setMisTorneosOrgModal(torneosCoincidentes);
        } else {
          setShowPinModal(false);
          alert("Tus credenciales son válidas, pero no tienes torneos activos asignados todavía.");
        }
      }
    } else {
      alert("Usuario/Celular o PIN incorrectos.");
    }
  };

  const handleEjecutarSorteoAutomatico = () => {
    if (bloquearEstructuraPorInicio) {
      alert("El torneo ya inició y no permite re-sortear grupos.");
      return;
    }
    const lista = [...(torneo.equipos || [])];
    if (lista.length < 2) {
      alert("Inscribe al menos 2 equipos para realizar el sorteo.");
      return;
    }
    if (!confirm(`¿Sortear aleatoriamente los ${lista.length} equipos en ${gruposDisponibles.length} grupo(s)?`)) {
      return;
    }

    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }

    const sorteados = lista.map((eq, idx) => ({
      ...eq,
      grupo: gruposDisponibles[idx % gruposDisponibles.length]
    }));

    guardarTorneo({ ...torneo, equipos: sorteados });
    alert("¡Sorteo completado! Los equipos fueron asignados aleatoriamente a sus grupos.");
  };

  const handleCopiarWhatsapp = () => {
    const pendientes = (torneo.partidos || [])
      .filter((p) => p.estado !== "jugado" && p.localId && p.visitanteId)
      .sort((a, b) => {
        const fa = `${a.fecha || "9999-12-31"} ${a.hora || "23:59"}`;
        const fb = `${b.fecha || "9999-12-31"} ${b.hora || "23:59"}`;
        return fa.localeCompare(fb);
      });

    let texto = `🏆 *${torneo.identidad?.nombreTorneo || "Torneo Oficial"}*\n`;

    if (pendientes.length > 0) {
      const proximos = pendientes.slice(0, 16);
      const porFecha = {};

      proximos.forEach((p) => {
        const claveFecha = p.fecha
          ? `📅 *Fecha: ${p.fecha}*${p.ronda ? ` · ${p.ronda}` : p.jornada ? ` · Jornada ${p.jornada}` : ""}`
          : `📅 *${p.ronda || `Jornada ${p.jornada || "Siguiente"}`}*`;
        if (!porFecha[claveFecha]) porFecha[claveFecha] = [];
        porFecha[claveFecha].push(p);
      });

      texto += `\n⚽ *PRÓXIMAS FECHAS PROGRAMADAS:*\n`;
      Object.entries(porFecha).forEach(([tituloFecha, listaPartidos]) => {
        texto += `\n${tituloFecha}\n`;
        listaPartidos.forEach((p) => {
          const nomL = teamMap[p.localId]?.nombre || "Por definir";
          const nomV = teamMap[p.visitanteId]?.nombre || "Por definir";
          const horaTxt = p.hora ? `⏰ ${p.hora} · ` : "";
          const grupoTxt = p.grupo && p.grupo !== "General" ? `[Grp ${p.grupo}] ` : "";
          const canchaTxt = p.cancha ? ` (${p.cancha})` : "";
          texto += `• ${horaTxt}${grupoTxt}*${nomL}* vs *${nomV}*${canchaTxt}\n`;
        });
      });

      if (pendientes.length > proximos.length) {
        texto += `\n_...y ${pendientes.length - proximos.length} partidos más programados en el calendario._\n`;
      }
    } else {
      texto += `\n📅 *No hay partidos pendientes programados por el momento.*\n`;
    }

    texto += `\nℹ️ _Para consultar la tabla de posiciones completa, resultados, goleadores y toda la información oficial del campeonato, ingresa al portal en vivo:_\n📲 https://torneo.live/?torneo=${slugActivo}`;

    navigator.clipboard?.writeText(texto);
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 3000);
  };

  const buscarAntecedentes = (aId, bId, excludeId = null) => {
    if (!aId || !bId || aId === bId) return [];
    return (torneo.partidos || []).filter((p) => {
      if (excludeId && p.id === excludeId) return false;
      return (p.localId === aId && p.visitanteId === bId) || (p.localId === bId && p.visitanteId === aId);
    });
  };

  const contarPartidosEquipoEnFecha = (eqId, fechaStr, excluirId = null, incluirSugeridos = true) => {
    if (!eqId || !fechaStr) return 0;
    const enOficiales = (torneo?.partidos || []).filter(
      (p) => p.id !== excluirId && p.fecha === fechaStr && (p.localId === eqId || p.visitanteId === eqId)
    ).length;
    if (!incluirSugeridos) return enOficiales;
    const enSugeridos = (fechasSugeridas || []).filter(
      (s) => s.id !== excluirId && s.fecha === fechaStr && (s.localId === eqId || s.visitanteId === eqId)
    ).length;
    return enOficiales + enSugeridos;
  };

  const generarFechasSugeridas = () => {
    const partidosAll = torneo.partidos || [];
    const equiposAll = torneo.equipos || [];
    if (equiposAll.length < 2) {
      alert("Inscribe al menos 2 equipos para generar programación sugerida.");
      return;
    }

    const esLigaAleatoria =
      torneo.configuracionDeportiva?.fasesTorneo === "liga_partidos_aleatorios" ||
      (equiposAll.length > 20 && Number(torneo.configuracionDeportiva?.numeroGrupos ?? 2) === 1);
    const metaPartidosLiga = Number(torneo.configuracionDeportiva?.partidosPorEquipoLiga ?? 10);

    const paresExistentes = new Set();
    const conteoPartidosEquipo = {};
    const historialHorasEquipo = {};

    equiposAll.forEach((eq) => {
      conteoPartidosEquipo[eq.id] = 0;
      historialHorasEquipo[eq.id] = {};
    });

    partidosAll.forEach((p) => {
      const key = [p.localId, p.visitanteId].sort().join("_");
      paresExistentes.add(key);
      if (conteoPartidosEquipo[p.localId] !== undefined) conteoPartidosEquipo[p.localId] += 1;
      if (conteoPartidosEquipo[p.visitanteId] !== undefined) conteoPartidosEquipo[p.visitanteId] += 1;
      if (p.hora) {
        if (historialHorasEquipo[p.localId]) {
          historialHorasEquipo[p.localId][p.hora] = (historialHorasEquipo[p.localId][p.hora] || 0) + 1;
        }
        if (historialHorasEquipo[p.visitanteId]) {
          historialHorasEquipo[p.visitanteId][p.hora] = (historialHorasEquipo[p.visitanteId][p.hora] || 0) + 1;
        }
      }
    });

    const faltantes = [];

    if (esLigaAleatoria) {
      // Modo Liga: cada equipo completa hasta metaPartidosLiga (ej. 10) partidos aleatorios sin repetir rival
      const candidatos = [...equiposAll];
      let progreso = true;
      while (progreso) {
        progreso = false;
        candidatos.sort((a, b) => (conteoPartidosEquipo[a.id] || 0) - (conteoPartidosEquipo[b.id] || 0));
        for (let i = 0; i < candidatos.length; i++) {
          const a = candidatos[i];
          if ((conteoPartidosEquipo[a.id] || 0) >= metaPartidosLiga) continue;

          const posiblesRivales = candidatos
            .filter((b) => {
              if (b.id === a.id) return false;
              if ((conteoPartidosEquipo[b.id] || 0) >= metaPartidosLiga) return false;
              const key = [a.id, b.id].sort().join("_");
              return !paresExistentes.has(key);
            })
            .sort(() => Math.random() - 0.5);

          if (posiblesRivales.length > 0) {
            const b = posiblesRivales[0];
            const key = [a.id, b.id].sort().join("_");
            paresExistentes.add(key);
            conteoPartidosEquipo[a.id] = (conteoPartidosEquipo[a.id] || 0) + 1;
            conteoPartidosEquipo[b.id] = (conteoPartidosEquipo[b.id] || 0) + 1;
            faltantes.push({ grupo: "General", localId: a.id, visitanteId: b.id });
            progreso = true;
          }
        }
      }
    } else {
      const gruposMap = {};
      equiposAll.forEach((eq) => {
        const g = eq.grupo || "General";
        if (!gruposMap[g]) gruposMap[g] = [];
        gruposMap[g].push(eq);
      });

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
    }

    if (faltantes.length === 0) {
      alert("No hay cruces pendientes por sugerir con la configuración actual.");
      return;
    }

    const maxNumFecha = jornadasUnicas.reduce((max, j) => {
      const m = j.match(/\d+/);
      return m ? Math.max(max, Number(m[0])) : max;
    }, 0);

    // Horarios oficiales cada 50 minutos según el día de la semana:
    // Martes (2) a Viernes (5): 19:00, 19:50, 20:40, 21:30
    // Sábado (6): 17:00, 17:50, 18:40, 19:30, 20:20, 21:10, 22:00
    // Domingo (0): 09:00, 09:50, 10:40, 11:30, 12:20, 13:10, 14:00, 14:50, 15:40, 16:30, 17:20
    const obtenerTurnosPorDiaSemana = (dayOfWeek) => {
      if (dayOfWeek === 6) {
        return ["17:00", "17:50", "18:40", "19:30", "20:20", "21:10", "22:00"];
      }
      if (dayOfWeek === 0) {
        return ["09:00", "09:50", "10:40", "11:30", "12:20", "13:10", "14:00", "14:50", "15:40", "16:30", "17:20"];
      }
      return ["19:00", "19:50", "20:40", "21:30"];
    };

    // Generar calendario de días válidos (Martes a Domingo) a partir de mañana
    const diasCalendario = [];
    let cursorFecha = new Date();
    cursorFecha.setDate(cursorFecha.getDate() + 1);
    while (diasCalendario.length < 40) {
      const dow = cursorFecha.getDay();
      if (dow !== 1) {
        diasCalendario.push({
          fechaStr: cursorFecha.toISOString().split("T")[0],
          turnosLibres: [...obtenerTurnosPorDiaSemana(dow)]
        });
      }
      cursorFecha.setDate(cursorFecha.getDate() + 1);
    }

    const sedeDef = torneo.sedes?.[0]?.nombre || "Cancha Principal";
    const pendientes = [...faltantes];
    const sugeridos = [];
    let diaIdx = 0;
    let contadorFecha = maxNumFecha + 1;
    let partidosEnFechaActual = 0;

    while (pendientes.length > 0 && diaIdx < diasCalendario.length) {
      const diaActual = diasCalendario[diaIdx];
      if (diaActual.turnosLibres.length === 0) {
        diaIdx += 1;
        continue;
      }

      const partido = pendientes.shift();

      // Rotación de horarios: elegir entre los turnos libres del día aquel en que ambos equipos hayan jugado menos veces
      let mejorTurnoIdx = 0;
      let menorRepeticion = Infinity;
      diaActual.turnosLibres.forEach((horaCandidata, idxTurno) => {
        const repLocal = historialHorasEquipo[partido.localId]?.[horaCandidata] || 0;
        const repVis = historialHorasEquipo[partido.visitanteId]?.[horaCandidata] || 0;
        const puntaje = repLocal + repVis;
        if (puntaje < menorRepeticion) {
          menorRepeticion = puntaje;
          mejorTurnoIdx = idxTurno;
        }
      });

      const horaAsignada = diaActual.turnosLibres.splice(mejorTurnoIdx, 1)[0];
      if (historialHorasEquipo[partido.localId]) {
        historialHorasEquipo[partido.localId][horaAsignada] = (historialHorasEquipo[partido.localId][horaAsignada] || 0) + 1;
      }
      if (historialHorasEquipo[partido.visitanteId]) {
        historialHorasEquipo[partido.visitanteId][horaAsignada] = (historialHorasEquipo[partido.visitanteId][horaAsignada] || 0) + 1;
      }

      sugeridos.push({
        id: `sug_${Date.now()}_${sugeridos.length}`,
        jornada: `Fecha ${contadorFecha} (Sugerida)`,
        jornadaOficial: `Fecha ${contadorFecha}`,
        grupo: partido.grupo,
        fecha: diaActual.fechaStr,
        hora: horaAsignada,
        cancha: sedeDef,
        localId: partido.localId,
        visitanteId: partido.visitanteId,
        golesLocal: null,
        golesVisitante: null,
        ganadorPenaltisId: "",
        estado: "pendiente"
      });

      partidosEnFechaActual += 1;
      if (partidosEnFechaActual >= Math.max(4, Math.floor(equiposAll.length / 2))) {
        contadorFecha += 1;
        partidosEnFechaActual = 0;
      }
    }

    setFechasSugeridas(sugeridos);
  };

  const aprobarSugerido = (sug) => {
    const oficial = {
      ...sug,
      id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      jornada: sug.jornadaOficial || sug.jornada.replace(" (Sugerida)", "")
    };
    delete oficial.jornadaOficial;
    const esLlave = oficial.grupo === "Llaves";
    const siguienteIdx = esLlave
      ? Math.max(1, Number(torneo.configuracionDeportiva?.etapaActualIndex ?? 0) + 1)
      : Number(torneo.configuracionDeportiva?.etapaActualIndex ?? 0);
    guardarTorneo({
      ...torneo,
      configuracionDeportiva: { ...torneo.configuracionDeportiva, etapaActualIndex: siguienteIdx },
      partidos: [...(torneo.partidos || []), oficial]
    });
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
    const hayLlaves = oficiales.some((o) => o.grupo === "Llaves");
    const siguienteIdx = hayLlaves
      ? Math.max(1, Number(torneo.configuracionDeportiva?.etapaActualIndex ?? 0) + 1)
      : Number(torneo.configuracionDeportiva?.etapaActualIndex ?? 0);
    guardarTorneo({
      ...torneo,
      configuracionDeportiva: { ...torneo.configuracionDeportiva, etapaActualIndex: siguienteIdx },
      partidos: [...(torneo.partidos || []), ...oficiales]
    });
    setFechasSugeridas((prev) => prev.filter((x) => x.jornada !== jornadaSug));
  };

  const aprobarTodasLasSugeridas = () => {
    if (fechasSugeridas.length === 0) return;
    const oficiales = fechasSugeridas.map((sug, i) => {
      const clean = {
        ...sug,
        id: `p_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
        jornada: sug.jornadaOficial || sug.jornada.replace(" (Sugerida)", "")
      };
      delete clean.jornadaOficial;
      return clean;
    });
    const hayLlaves = oficiales.some((o) => o.grupo === "Llaves");
    const siguienteIdx = hayLlaves
      ? Math.max(1, Number(torneo.configuracionDeportiva?.etapaActualIndex ?? 0) + 1)
      : Number(torneo.configuracionDeportiva?.etapaActualIndex ?? 0);
    guardarTorneo({
      ...torneo,
      configuracionDeportiva: { ...torneo.configuracionDeportiva, etapaActualIndex: siguienteIdx },
      partidos: [...(torneo.partidos || []), ...oficiales]
    });
    setFechasSugeridas([]);
    alert(`✓ Se aprobaron y publicaron ${oficiales.length} partidos en el calendario oficial.`);
  };

  const cargarFixtureCopaNavidadSugerido = () => {
    // 1. Limpiar posible duplicado de "Vieja Guardia" y unificar como "Los Z FC"
    const equiposActuales = torneo.equipos || [];
    const vistosIds = new Set();
    let huboCambioEquipos = false;
    const equiposLimpios = [];
    equiposActuales.forEach((eq) => {
      const esViejaGuardia = (eq.nombre || "").toLowerCase().includes("vieja guardia");
      if (eq.id === "eq_a8") {
        if (!vistosIds.has("eq_a8")) {
          vistosIds.add("eq_a8");
          if (esViejaGuardia) huboCambioEquipos = true;
          equiposLimpios.push({ ...eq, nombre: "Los Z FC", grupo: "A" });
        } else {
          huboCambioEquipos = true;
        }
      } else if (esViejaGuardia) {
        huboCambioEquipos = true;
      } else {
        vistosIds.add(eq.id);
        equiposLimpios.push(eq);
      }
    });

    // 2. Preguntar si limpiar partidos pendientes en 0 antes de cargar sugerencias
    const pendientesActuales = (torneo.partidos || []).filter((p) => p.estado !== "jugado").length;
    const jugadosActuales = (torneo.partidos || []).filter((p) => p.estado === "jugado");
    let limpiarPendientes = false;
    if (pendientesActuales > 0) {
      limpiarPendientes = confirm(
        `Actualmente hay ${pendientesActuales} partido(s) pendientes sin marcador.\n\n¿Deseas limpiar esos pendientes para cargar el fixture de las 4 fechas desde cero en "Programaciones Sugeridas" (se conservarán los ${jugadosActuales.length} partidos ya jugados)?`
      );
    }

    if (huboCambioEquipos || limpiarPendientes) {
      guardarTorneo({
        ...torneo,
        equipos: equiposLimpios,
        partidos: limpiarPendientes ? jugadosActuales : torneo.partidos
      });
    }

    const canchaDef = "Cancha Arborizadora Baja";
    const rawFixture = [
      // FECHA 1 (10 al 13 de Noviembre de 2026)
      { j: "Fecha 1", g: "B", f: "2026-11-10", h: "19:20", l: "eq_b7", v: "eq_b4" },
      { j: "Fecha 1", g: "A", f: "2026-11-10", h: "20:10", l: "eq_a1", v: "eq_a2" },
      { j: "Fecha 1", g: "A", f: "2026-11-10", h: "21:00", l: "eq_a1", v: "eq_a8", nota: "⚠ Antes Vieja Guardia · Se repite el 1 Dic" },
      { j: "Fecha 1", g: "A", f: "2026-11-11", h: "19:20", l: "eq_a5", v: "eq_a4" },
      { j: "Fecha 1", g: "A", f: "2026-11-11", h: "20:10", l: "eq_a3", v: "eq_a7" },
      { j: "Fecha 1", g: "B", f: "2026-11-11", h: "21:00", l: "eq_b6", v: "eq_b8" },
      { j: "Fecha 1", g: "B", f: "2026-11-12", h: "19:20", l: "eq_b5", v: "eq_b3" },
      { j: "Fecha 1", g: "A", f: "2026-11-12", h: "20:10", l: "eq_a6", v: "eq_a3" },
      { j: "Fecha 1", g: "A", f: "2026-11-12", h: "21:00", l: "eq_a6", v: "eq_a8", nota: "Antes Vieja Guardia" },
      { j: "Fecha 1", g: "A", f: "2026-11-13", h: "19:20", l: "eq_a2", v: "eq_a7" },
      { j: "Fecha 1", g: "B", f: "2026-11-13", h: "20:10", l: "eq_b6", v: "eq_b2" },
      { j: "Fecha 1", g: "B", f: "2026-11-13", h: "21:00", l: "eq_b4", v: "eq_b1" },

      // FECHA 2 (17 al 20 de Noviembre de 2026)
      { j: "Fecha 2", g: "A", f: "2026-11-17", h: "19:20", l: "eq_a2", v: "eq_a4" },
      { j: "Fecha 2", g: "A", f: "2026-11-17", h: "20:10", l: "eq_a7", v: "eq_a4" },
      { j: "Fecha 2", g: "B", f: "2026-11-17", h: "21:00", l: "eq_b1", v: "eq_b3" },
      { j: "Fecha 2", g: "B", f: "2026-11-18", h: "19:20", l: "eq_b6", v: "eq_b4" },
      { j: "Fecha 2", g: "A", f: "2026-11-18", h: "20:10", l: "eq_a3", v: "eq_a1" },
      { j: "Fecha 2", g: "A", f: "2026-11-18", h: "21:00", l: "eq_a7", v: "eq_a1" },
      { j: "Fecha 2", g: "A", f: "2026-11-19", h: "19:20", l: "eq_a6", v: "eq_a2" },
      { j: "Fecha 2", g: "B", f: "2026-11-19", h: "20:10", l: "eq_b1", v: "eq_b2" },
      { j: "Fecha 2", g: "B", f: "2026-11-19", h: "21:00", l: "eq_b7", v: "eq_b2" },
      { j: "Fecha 2", g: "A", f: "2026-11-20", h: "19:10", l: "eq_a5", v: "eq_a6" },
      { j: "Fecha 2", g: "A", f: "2026-11-20", h: "20:00", l: "eq_a5", v: "eq_a8" },
      { j: "Fecha 2", g: "B", f: "2026-11-20", h: "20:50", l: "eq_b5", v: "eq_b8" },
      { j: "Fecha 2", g: "B", f: "2026-11-20", h: "21:40", l: "eq_b5", v: "eq_b7" },

      // FECHA 3 (24 al 27 de Noviembre de 2026)
      { j: "Fecha 3", g: "B", f: "2026-11-24", h: "19:20", l: "eq_b2", v: "eq_b4" },
      { j: "Fecha 3", g: "B", f: "2026-11-24", h: "20:10", l: "eq_b2", v: "eq_b8" },
      { j: "Fecha 3", g: "A", f: "2026-11-24", h: "21:00", l: "eq_a6", v: "eq_a7" },
      { j: "Fecha 3", g: "B", f: "2026-11-25", h: "19:20", l: "eq_b6", v: "eq_b3" },
      { j: "Fecha 3", g: "A", f: "2026-11-25", h: "20:10", l: "eq_a3", v: "eq_a2" },
      { j: "Fecha 3", g: "A", f: "2026-11-25", h: "21:00", l: "eq_a4", v: "eq_a1" },
      { j: "Fecha 3", g: "B", f: "2026-11-26", h: "19:20", l: "eq_b3", v: "eq_b4" },
      { j: "Fecha 3", g: "A", f: "2026-11-26", h: "20:10", l: "eq_a2", v: "eq_a8" },
      { j: "Fecha 3", g: "B", f: "2026-11-26", h: "21:00", l: "eq_b7", v: "eq_b8" },
      { j: "Fecha 3", g: "A", f: "2026-11-27", h: "19:20", l: "eq_a5", v: "eq_a7" },
      { j: "Fecha 3", g: "A", f: "2026-11-27", h: "20:10", l: "eq_a5", v: "eq_a3" },
      { j: "Fecha 3", g: "B", f: "2026-11-27", h: "21:00", l: "eq_b5", v: "eq_b1" },

      // FECHA 4 (1 al 4 de Diciembre de 2026)
      { j: "Fecha 4", g: "B", f: "2026-12-01", h: "19:20", l: "eq_b6", v: "eq_b7" },
      { j: "Fecha 4", g: "A", f: "2026-12-01", h: "20:10", l: "eq_a1", v: "eq_a6" },
      { j: "Fecha 4", g: "A", f: "2026-12-01", h: "21:00", l: "eq_a1", v: "eq_a8", nota: "⚠ Duplicado · Continuar (van 10 min)" },
      { j: "Fecha 4", g: "B", f: "2026-12-02", h: "19:10", l: "eq_b2", v: "eq_b3" },
      { j: "Fecha 4", g: "B", f: "2026-12-02", h: "20:00", l: "eq_b2", v: "eq_b5" },
      { j: "Fecha 4", g: "A", f: "2026-12-02", h: "20:50", l: "eq_a3", v: "eq_a4" },
      { j: "Fecha 4", g: "A", f: "2026-12-02", h: "21:40", l: "eq_a6", v: "eq_a4" },
      { j: "Fecha 4", g: "A", f: "2026-12-03", h: "19:10", l: "eq_a2", v: "eq_a5" },
      { j: "Fecha 4", g: "A", f: "2026-12-03", h: "20:00", l: "eq_a7", v: "eq_a8" },
      { j: "Fecha 4", g: "B", f: "2026-12-03", h: "20:50", l: "eq_b8", v: "eq_b1" },
      { j: "Fecha 4", g: "B", f: "2026-12-03", h: "21:40", l: "eq_b8", v: "eq_b4" },
      { j: "Fecha 4", g: "B", f: "2026-12-04", h: "19:10", l: "eq_b6", v: "eq_b5" },
      { j: "Fecha 4", g: "A", f: "2026-12-04", h: "20:00", l: "eq_a3", v: "eq_a8" },
      { j: "Fecha 4", g: "B", f: "2026-12-04", h: "20:50", l: "eq_b3", v: "eq_b7" },
      { j: "Fecha 4", g: "B", f: "2026-12-04", h: "21:40", l: "eq_b1", v: "eq_b7" }
    ];

    const sugeridos = rawFixture.map((item, idx) => ({
      id: `sug_cn_${Date.now()}_${idx}`,
      jornada: `${item.j} (Sugerida)`,
      jornadaOficial: item.j,
      grupo: item.g,
      fecha: item.f,
      hora: item.h,
      cancha: canchaDef,
      localId: item.l,
      visitanteId: item.v,
      golesLocal: null,
      golesVisitante: null,
      ganadorPenaltisId: "",
      estado: "pendiente",
      nota: item.nota || ""
    }));

    setFechasSugeridas(sugeridos);
    alert("✓ Se cargaron los 52 partidos de las Fechas 1 a 4 en 'Programaciones Sugeridas' (Vieja Guardia unificado como Los Z FC). Revisa el posible duplicado de Foráneos vs Los Z FC, elimina con ✕ el que no corresponda y aprueba.");
  };

  const calcularVistaPreviaLlaves = () => {
    const origen = rondaSiguienteForm.origen || "tablas";
    const criterio = rondaSiguienteForm.criterioCruce || "cruzado_invertido";
    const pares = [];

    if (origen === "tablas") {
      const cupos = Number(rondaSiguienteForm.clasificadosPorGrupo) || 4;
      const gruposKeys = Object.keys(tablasPorGrupo || {});

      if (gruposKeys.length === 2 && (criterio === "cruzado_invertido" || criterio === "cruzado_directo")) {
        const gA = (tablasPorGrupo[gruposKeys[0]] || []).slice(0, cupos);
        const gB = (tablasPorGrupo[gruposKeys[1]] || []).slice(0, cupos);
        const total = Math.min(gA.length, gB.length);
        for (let i = 0; i < total; i++) {
          const rivalB = criterio === "cruzado_invertido" ? gB[total - 1 - i] : gB[i];
          pares.push({
            id: `llave_prev_${Date.now()}_${i}`,
            etiqueta: `Llave ${i + 1}`,
            localId: gA[i]?.id || "",
            visitanteId: rivalB?.id || ""
          });
        }
      } else {
        const clasificados = [];
        gruposKeys.forEach((g) => {
          (tablasPorGrupo[g] || []).slice(0, cupos).forEach((eq) => clasificados.push(eq));
        });
        const mitad = Math.floor(clasificados.length / 2);
        for (let i = 0; i < mitad; i++) {
          const a = criterio === "secuencial" ? clasificados[i * 2] : clasificados[i];
          const b = criterio === "secuencial" ? clasificados[i * 2 + 1] : clasificados[clasificados.length - 1 - i];
          pares.push({
            id: `llave_prev_${Date.now()}_${i}`,
            etiqueta: `Llave ${i + 1}`,
            localId: a?.id || "",
            visitanteId: b?.id || ""
          });
        }
      }
    } else {
      const rondaRef = (rondaSiguienteForm.rondaOrigen || "").toLowerCase();
      const partidosRef = (torneo.partidos || []).filter((p) => {
        const r = (p.ronda || p.jornada || "").toLowerCase();
        return rondaRef ? r.includes(rondaRef) : p.grupo === "Llaves";
      });

      const ganadores = [];
      const vistos = new Set();
      partidosRef.forEach((p) => {
        if (p.estado !== "jugado") return;
        let ganId = "";
        if (Number(p.golesLocal) > Number(p.golesVisitante)) ganId = p.localId;
        else if (Number(p.golesVisitante) > Number(p.golesLocal)) ganId = p.visitanteId;
        else if (p.ganadorPenaltisId) ganId = p.ganadorPenaltisId;
        if (ganId && !vistos.has(ganId)) {
          vistos.add(ganId);
          ganadores.push(ganId);
        }
      });

      if (ganadores.length < 2) {
        alert("No hay suficientes ganadores definidos en la ronda seleccionada. Puedes agregar llaves manualmente abajo.");
      }

      if (criterio === "alternado") {
        const mitad = Math.floor(ganadores.length / 2);
        for (let i = 0; i < mitad; i++) {
          pares.push({
            id: `llave_prev_${Date.now()}_${i}`,
            etiqueta: `Llave ${i + 1}`,
            localId: ganadores[i] || "",
            visitanteId: ganadores[i + mitad] || ""
          });
        }
      } else if (criterio === "secuencial") {
        for (let i = 0; i < ganadores.length - 1; i += 2) {
          pares.push({
            id: `llave_prev_${Date.now()}_${i}`,
            etiqueta: `Llave ${Math.floor(i / 2) + 1}`,
            localId: ganadores[i] || "",
            visitanteId: ganadores[i + 1] || ""
          });
        }
      } else {
        const mitad = Math.floor(ganadores.length / 2);
        for (let i = 0; i < mitad; i++) {
          pares.push({
            id: `llave_prev_${Date.now()}_${i}`,
            etiqueta: `Llave ${i + 1}`,
            localId: ganadores[i] || "",
            visitanteId: ganadores[ganadores.length - 1 - i] || ""
          });
        }
      }
    }

    setLlavesBorrador(pares);
  };

  const confirmarLlavesBorrador = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const validas = llavesBorrador.filter((l) => l.localId && l.visitanteId && l.localId !== l.visitanteId);
    if (validas.length === 0) {
      alert("Agrega o calcula al menos una llave válida con dos equipos distintos.");
      return;
    }

    const nombreRonda = (rondaSiguienteForm.nombreRonda || "Fase Final").trim();
    const sedeDef = torneo.sedes?.[0]?.nombre || "Cancha Principal";
    const esIdaYVuelta = Boolean(rondaSiguienteForm.idaYVuelta);

    const obtenerTurnosDia = (dow) => {
      if (dow === 6) return ["17:00", "17:50", "18:40", "19:30", "20:20", "21:10", "22:00"];
      if (dow === 0) return ["09:00", "09:50", "10:40", "11:30", "12:20", "13:10", "14:00", "14:50", "15:40", "16:30", "17:20"];
      return ["19:00", "19:50", "20:40", "21:30"];
    };

    const crearDiasDisponibles = (diasOffset) => {
      const dias = [];
      let cursor = new Date();
      cursor.setDate(cursor.getDate() + diasOffset);
      while (dias.length < 14) {
        const dow = cursor.getDay();
        if (dow !== 1) {
          dias.push({
            fechaStr: cursor.toISOString().split("T")[0],
            turnos: [...obtenerTurnosDia(dow)]
          });
        }
        cursor.setDate(cursor.getDate() + 1);
      }
      return dias;
    };

    const asignarSlot = (diasPool) => {
      for (let i = 0; i < diasPool.length; i++) {
        if (diasPool[i].turnos.length > 0) {
          return { fecha: diasPool[i].fechaStr, hora: diasPool[i].turnos.shift() };
        }
      }
      return { fecha: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0], hora: "20:00" };
    };

    const diasIda = crearDiasDisponibles(2);
    const diasVuelta = crearDiasDisponibles(9);
    const sugeridosLlaves = [];

    validas.forEach((llave, i) => {
      const slotIda = asignarSlot(diasIda);
      const jOficialIda = esIdaYVuelta ? `${nombreRonda} (Ida)` : nombreRonda;
      sugeridosLlaves.push({
        id: `sug_llave_${Date.now()}_${i}_ida`,
        jornada: `${jOficialIda} (Sugerida)`,
        jornadaOficial: jOficialIda,
        ronda: nombreRonda,
        numeroLlave: i + 1,
        grupo: "Llaves",
        fecha: slotIda.fecha,
        hora: slotIda.hora,
        cancha: sedeDef,
        localId: llave.localId,
        visitanteId: llave.visitanteId,
        golesLocal: null,
        golesVisitante: null,
        ganadorPenaltisId: "",
        estado: "pendiente"
      });
    });

    if (esIdaYVuelta) {
      validas.forEach((llave, i) => {
        const slotVuelta = asignarSlot(diasVuelta);
        const jOficialVuelta = `${nombreRonda} (Vuelta)`;
        sugeridosLlaves.push({
          id: `sug_llave_${Date.now()}_${i}_vuelta`,
          jornada: `${jOficialVuelta} (Sugerida)`,
          jornadaOficial: jOficialVuelta,
          ronda: nombreRonda,
          numeroLlave: i + 1,
          grupo: "Llaves",
          fecha: slotVuelta.fecha,
          hora: slotVuelta.hora,
          cancha: sedeDef,
          localId: llave.visitanteId,
          visitanteId: llave.localId,
          golesLocal: null,
          golesVisitante: null,
          ganadorPenaltisId: "",
          estado: "pendiente"
        });
      });
    }

    setFechasSugeridas((prev) => [...sugeridosLlaves, ...prev]);
    setLlavesBorrador([]);
    setMostrarGeneradorLlaves(false);
    alert(`✓ Se enviaron ${sugeridosLlaves.length} partidos (${esIdaYVuelta ? "Ida y Vuelta" : "Partido Único"}) a "Programaciones Sugeridas". Ajusta fechas, horas o cancha y apruébalos cuando estén listos.`);
  };

  const generarRondaSiguiente = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cupos = Number(rondaSiguienteForm.clasificadosPorGrupo) || 4;
    const gruposKeys = Object.keys(tablasPorGrupo || {});
    const emparejamientos = [];

    if (gruposKeys.length === 2) {
      const gA = (tablasPorGrupo[gruposKeys[0]] || []).slice(0, cupos);
      const gB = (tablasPorGrupo[gruposKeys[1]] || []).slice(0, cupos);
      const total = Math.min(gA.length, gB.length);
      for (let i = 0; i < total; i++) {
        emparejamientos.push([gA[i], gB[total - 1 - i]]);
      }
    } else {
      const clasificados = [];
      gruposKeys.forEach((g) => {
        (tablasPorGrupo[g] || []).slice(0, cupos).forEach((eq) => clasificados.push(eq));
      });
      const pares = Math.floor(clasificados.length / 2);
      for (let i = 0; i < pares; i++) {
        emparejamientos.push([clasificados[i], clasificados[clasificados.length - 1 - i]]);
      }
    }

    if (emparejamientos.length < 1) {
      alert("Se necesitan al menos 2 equipos clasificados en la tabla para armar los cruces.");
      return;
    }

    const nuevosCruces = [];
    const sedeDef = torneo.sedes?.[0]?.nombre || "Cancha Principal";
    const fechaDef = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];

    emparejamientos.forEach(([a, b], i) => {
      if (!a || !b) return;
      nuevosCruces.push({
        id: `p_ronda_${Date.now()}_${i}_ida`,
        jornada: rondaSiguienteForm.idaYVuelta ? `${rondaSiguienteForm.nombreRonda} (Ida)` : rondaSiguienteForm.nombreRonda,
        ronda: rondaSiguienteForm.nombreRonda,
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
          ronda: rondaSiguienteForm.nombreRonda,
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
    });

    const siguienteIdx = Math.max(1, Number(torneo.configuracionDeportiva?.etapaActualIndex ?? 0) + 1);
    guardarTorneo({
      ...torneo,
      configuracionDeportiva: {
        ...torneo.configuracionDeportiva,
        etapaActualIndex: siguienteIdx
      },
      partidos: [...(torneo.partidos || []), ...nuevosCruces]
    });
    setFiltroJornada(nuevosCruces[0].jornada);
    alert(`✓ Se generaron ${nuevosCruces.length} partidos para "${rondaSiguienteForm.nombreRonda}" y se actualizó el cuadro eliminatorio.`);
  };

  const redesActivas = Object.entries(torneo.identidad?.redesSociales || {}).filter(([, val]) => val?.activa && val?.url);
  const antecedentesModalNuevo = buscarAntecedentes(nuevoPartido.localId, nuevoPartido.visitanteId);
  const bloquesSugeridos = Array.from(new Set(fechasSugeridas.map((s) => s.jornada)));
  const equipoPatrocinadorActual = initialEquipoId ? teamMap[initialEquipoId] : null;
  const esModoPlanilleroUrl = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("modo") === "planillero";
  const tieneModuloPlanillero = Boolean(torneo?.reglasJuego?.modulosActivos?.planilleroCancha === true);
  const tieneModuloPlacasPro = Boolean(torneo?.reglasJuego?.modulosActivos?.placasGraficasPro === true);
  const esVistaPlanilleroAislada = Boolean(esModoPlanilleroUrl && planilleroAutenticado && tieneModuloPlanillero && !isAdmin);
  const puedeEditarMarcadores = Boolean((isAdmin || esVistaPlanilleroAislada) && !pocPendienteAutorizacion);
  const esVistaDelegadoAislada = Boolean((initialEquipoId && !isAdmin) || (esModoPlanilleroUrl && !isAdmin));
  const categoriaTexto = CATEGORIAS_LABELS[categoriaActual] || categoriaActual;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Aviso si la PoC aún está pendiente de autorización por Master Admin */}
      {pocPendienteAutorizacion && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2.5 text-xs font-black text-center">
          ⏳ Esta Prueba de Concepto (?torneo={slugActivo}) está pendiente de autorización por el Master Admin de torneo.live.
        </div>
      )}

      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <button
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-emerald-400"
          >
            <ArrowLeft className="w-4 h-4" /> torneo.live
          </button>

          {!esVistaDelegadoAislada && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopiarWhatsapp}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-xs font-bold inline-flex items-center gap-1.5"
              >
                {copiedMsg ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedMsg ? "¡Copiado!" : "Resumen WhatsApp"}
              </button>

              {isAdmin ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMisTorneosOrgModal(null);
                        setShowPinModal(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black inline-flex items-center gap-1"
                    >
                      <Unlock className="w-3.5 h-3.5" /> Soy Organizador
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMisTorneosOrgModal(null);
                      setShowPinModal(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <Lock className="w-3.5 h-3.5 text-emerald-400" /> Soy Organizador
                  </button>
                )}
            </div>
          )}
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
                  {torneo.configuracionDeportiva?.modalidadFutbol?.replace("_", " ")} · {categoriaTexto}
                </span>
                {esCategoriaConEdadMinima && torneo.configuracionDeportiva?.permitirExcepcionesEdad && (
                  <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 text-[10px] font-bold">
                    Excepción: {torneo.configuracionDeportiva.cantidadExcepcionesEdad} jug. mín.{" "}
                    {torneo.configuracionDeportiva.edadMinimaExcepcion} años
                  </span>
                )}
                <span className="text-xs text-slate-400">Org: {torneo.identidad?.organizador}</span>
              </div>
              <h1 className="text-xl sm:text-3xl font-black text-white mt-1">
                {torneo.identidad?.nombreTorneo}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">{torneo.identidad?.frase}</p>
            </div>
          </div>

          {!esVistaDelegadoAislada && (
            <div className="flex flex-wrap items-center gap-2">
              {(torneo.sedes || [])
                .filter((s) => s.mapsUrl)
                .map((sede) => (
                  <a
                    key={sede.id}
                    href={sede.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" /> {sede.nombre} (GPS)
                  </a>
                ))}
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
                  className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-[11px] uppercase font-bold text-slate-300 hover:text-emerald-400 inline-flex items-center gap-1.5 transition"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  {red.replace("_", " / ")}
                </a>
              ))}
            </div>
          )}
        </div>


      </section>

      {!esVistaDelegadoAislada && (
        <div className="border-b border-slate-800 bg-slate-950 sticky top-14 z-30">
          <div className="max-w-7xl mx-auto px-4 flex overflow-x-auto gap-1 py-2">
            {[
              { id: "tablas", label: "Tablas de Posiciones", icon: Trophy },
              { id: "jornadas", label: "Fechas y Resultados", icon: Calendar },
              ...(isAdmin ? [{ id: "equipos", label: "Equipos y Planillas", icon: Users }] : []),
              ...((torneo.reglasJuego?.modulosActivos?.juegoLimpio !== false ||
                torneo.reglasJuego?.modulosActivos?.estadisticasPro !== false)
                ? [{ id: "disciplina", label: "Juego Limpio y Estadísticas", icon: ShieldCheck }]
                : []),
              { id: "noticias", label: "Divulgación y Eventos", icon: Megaphone },
              ...(isAdmin && torneo.reglasJuego?.modulosActivos?.tesoreria !== false
                ? [{ id: "tesoreria", label: "Tesorería", icon: DollarSign }]
                : []),
              ...(isAdmin ? [{ id: "medios", label: "Medios y Publicidad", icon: Megaphone }, { id: "ajustes", label: "Configuración Torneo", icon: Settings }] : [])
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
      )}

      {torneo.transmisionEnVivo?.activa && torneo.transmisionEnVivo?.urlTransmision && (
  <div className="max-w-4xl mx-auto my-6 rounded-2xl overflow-hidden border border-red-500/40 bg-slate-950 shadow-2xl">
    <div className="bg-red-600/20 border-b border-red-500/30 px-4 py-2 flex items-center justify-between gap-2">
      <span className="inline-flex items-center gap-2 text-xs font-black text-red-400 animate-pulse">
        <Radio className="w-4 h-4" /> TRANSMISIÓN EN VIVO{torneo.transmisionEnVivo.tituloTransmision ? ` · ${torneo.transmisionEnVivo.tituloTransmision}` : ""}
      </span>
      <a
        href={torneo.transmisionEnVivo.urlTransmision}
        target="_blank"
        rel="noreferrer"
        className="text-[11px] font-bold text-red-300 hover:text-white underline"
      >
        Abrir enlace directo
      </a>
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
      <main className="max-w-7xl mx-auto w-full px-4 py-6 flex-1">
        {!esVistaDelegadoAislada && (
          <AdAndPopupEngine
              mode="banner_horizontal"
              currentPage="torneo"
              torneo={torneo}
              isTopBanner={false}
              torneoSlug={slugActivo}
            modalidad={torneo.configuracionDeportiva?.modalidadFutbol}
            categoria={torneo.configuracionDeportiva?.categoria}
          />
        )}

        <div className="flex flex-col lg:flex-row gap-6 mt-4">
          <div className="flex-1 min-w-0 space-y-6">
            {/* PESTAÑA 1: FECHAS Y RESULTADOS */}
            {esModoPlanilleroUrl && !isAdmin && !planilleroAutenticado && (
          <div className="max-w-md mx-auto bg-slate-900 border border-cyan-500/40 rounded-3xl p-6 space-y-4 text-center">
            <div className="text-xs font-black uppercase tracking-wider text-cyan-400">Modo Planillero / Árbitro en Cancha</div>
            <h3 className="text-lg font-black text-white">{torneo.identidad?.nombreTorneo}</h3>
            {!tieneModuloPlanillero ? (
              <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
                Este campeonato no tiene activado el complemento <strong>Modo Planillero en Cancha</strong>.
              </p>
            ) : (
              <>
                <p className="text-xs text-slate-400">
                  Ingresa el PIN de Planillero asignado por el organizador para cargar marcadores, goles y tarjetas en cancha.
                </p>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="PIN Planillero (ej. 4580)"
                  value={pinPlanilleroInput}
                  onChange={(e) => setPinPlanilleroInput(e.target.value.replace(/\D/g, ""))}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-center text-lg font-mono tracking-widest text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const pinValido = String(torneo?.identidad?.pinPlanillero || "4580").trim();
                    if (pinPlanilleroInput.trim() === pinValido) {
                      setPlanilleroAutenticado(true);
                      setTab("jornadas");
                    } else {
                      alert("PIN de planillero incorrecto.");
                    }
                  }}
                  className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs transition"
                >
                  Ingresar a Planilla de Cancha
                </button>
              </>
            )}
          </div>
        )}

        {(!esVistaDelegadoAislada || esVistaPlanilleroAislada) && tab === "jornadas" && (
              <div className="space-y-6">
                {/* GENERADOR PROGRAMABLE DE LLAVES Y PRÓXIMA FASE */}
                {isAdmin && (
                  <div className="rounded-2xl bg-slate-900 border border-cyan-500/40 p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-black uppercase text-cyan-300 flex items-center gap-1.5">
                          ⚡ Generador Programable de Llaves y Próxima Fase
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          Configura el origen (Tablas o Ganadores), el tipo de cruce (1°A vs 6°B, Extremos, Cruzados 1 vs 3) y edita cada llave antes de crear los partidos.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMostrarGeneradorLlaves(!mostrarGeneradorLlaves)}
                        className="px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black"
                      >
                        {mostrarGeneradorLlaves ? "Cerrar Generador" : "Configurar y Generar Llaves"}
                      </button>
                    </div>

                    {mostrarGeneradorLlaves && (
                      <div className="pt-3 border-t border-slate-800 space-y-4 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Nombre de la Ronda:</label>
                            <input
                              type="text"
                              list="rondas-sugeridas"
                              value={rondaSiguienteForm.nombreRonda}
                              onChange={(e) => setRondaSiguienteForm({ ...rondaSiguienteForm, nombreRonda: e.target.value })}
                              placeholder="Ej. Primera Ronda, Tercera Ronda..."
                              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold"
                            />
                            <datalist id="rondas-sugeridas">
                              <option value="Primera Ronda (Llaves)" />
                              <option value="Octavos de Final" />
                              <option value="Tercera Ronda" />
                              <option value="Cuartos de Final" />
                              <option value="Semifinal / Cruzados" />
                              <option value="Gran Final" />
                            </datalist>
                          </div>

                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Origen de Equipos:</label>
                            <select
                              value={rondaSiguienteForm.origen || "tablas"}
                              onChange={(e) =>
                                setRondaSiguienteForm({
                                  ...rondaSiguienteForm,
                                  origen: e.target.value,
                                  criterioCruce: e.target.value === "tablas" ? "cruzado_invertido" : "extremos"
                                })
                              }
                              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                            >
                              <option value="tablas">Desde Tablas de Posiciones</option>
                              <option value="ganadores">Desde Ganadores Ronda Anterior</option>
                            </select>
                          </div>

                          {(rondaSiguienteForm.origen || "tablas") === "tablas" ? (
                            <div>
                              <label className="block text-[11px] text-slate-400 mb-1">Clasificados por Grupo:</label>
                              <select
                                value={rondaSiguienteForm.clasificadosPorGrupo}
                                onChange={(e) =>
                                  setRondaSiguienteForm({ ...rondaSiguienteForm, clasificadosPorGrupo: Number(e.target.value) })
                                }
                                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                              >
                                <option value={2}>Top 2 por grupo</option>
                                <option value={4}>Top 4 por grupo</option>
                                <option value={6}>Top 6 por grupo (12 eq.)</option>
                                <option value={8}>Top 8 por grupo (16 eq.)</option>
                              </select>
                            </div>
                          ) : (
                            <div>
                              <label className="block text-[11px] text-slate-400 mb-1">Filtrar Ronda Anterior (Opcional):</label>
                              <input
                                type="text"
                                placeholder="Ej. Primera Ronda"
                                value={rondaSiguienteForm.rondaOrigen || ""}
                                onChange={(e) => setRondaSiguienteForm({ ...rondaSiguienteForm, rondaOrigen: e.target.value })}
                                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                              />
                            </div>
                          )}

                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Regla de Enfrentamiento:</label>
                            <select
                              value={rondaSiguienteForm.criterioCruce || "cruzado_invertido"}
                              onChange={(e) => setRondaSiguienteForm({ ...rondaSiguienteForm, criterioCruce: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-bold"
                            >
                              {(rondaSiguienteForm.origen || "tablas") === "tablas" ? (
                                <>
                                  <option value="cruzado_invertido">Cruzado Invertido (1°A vs 6°B...)</option>
                                  <option value="cruzado_directo">Cruzado Directo (1°A vs 1°B...)</option>
                                  <option value="secuencial">Secuencial (1 vs 2, 3 vs 4)</option>
                                </>
                              ) : (
                                <>
                                  <option value="extremos">Extremos (Gan. 1 vs Gan. 6, 2 vs 5...)</option>
                                  <option value="alternado">Alternado / Cruzados (1 vs 3, 2 vs 4)</option>
                                  <option value="secuencial">Secuencial (1 vs 2, 3 vs 4)</option>
                                </>
                              )}
                            </select>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <label className="flex items-center gap-2 text-slate-200 font-bold">
                            <input
                              type="checkbox"
                              checked={rondaSiguienteForm.idaYVuelta}
                              onChange={(e) => setRondaSiguienteForm({ ...rondaSiguienteForm, idaYVuelta: e.target.checked })}
                            />
                            Programar encuentros de Ida y Vuelta
                          </label>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={calcularVistaPreviaLlaves}
                              className="px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 font-black"
                            >
                              1. Calcular Vista Previa de Llaves
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setLlavesBorrador([
                                  ...llavesBorrador,
                                  {
                                    id: `llave_man_${Date.now()}`,
                                    etiqueta: `Llave ${llavesBorrador.length + 1}`,
                                    localId: "",
                                    visitanteId: ""
                                  }
                                ])
                              }
                              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold"
                            >
                              + Llave Manual
                            </button>
                          </div>
                        </div>

                        {llavesBorrador.length > 0 && (
                          <form onSubmit={confirmarLlavesBorrador} className="space-y-2.5 pt-2 border-t border-slate-800">
                            <p className="text-[11px] font-black uppercase text-emerald-400">
                              Vista Previa Editable ({llavesBorrador.length} llaves · {rondaSiguienteForm.idaYVuelta ? "Ida y Vuelta" : "Partido Único"}):
                            </p>
                            <div className="space-y-2">
                              {llavesBorrador.map((llave, idx) => (
                                <div
                                  key={llave.id}
                                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800"
                                >
                                  <span className="sm:col-span-2 font-black text-cyan-400">Llave {idx + 1}</span>
                                  <select
                                    required
                                    value={llave.localId}
                                    onChange={(e) =>
                                      setLlavesBorrador(
                                        llavesBorrador.map((x) => (x.id === llave.id ? { ...x, localId: e.target.value } : x))
                                      )
                                    }
                                    className="sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                                  >
                                    <option value="">Selecciona Equipo 1...</option>
                                    {(torneo.equipos || []).map((eq) => (
                                      <option key={eq.id} value={eq.id}>
                                        {eq.nombre} ({eq.grupo})
                                      </option>
                                    ))}
                                  </select>
                                  <span className="sm:col-span-1 text-center font-black text-slate-500">VS</span>
                                  <select
                                    required
                                    value={llave.visitanteId}
                                    onChange={(e) =>
                                      setLlavesBorrador(
                                        llavesBorrador.map((x) => (x.id === llave.id ? { ...x, visitanteId: e.target.value } : x))
                                      )
                                    }
                                    className="sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                                  >
                                    <option value="">Selecciona Equipo 2...</option>
                                    {(torneo.equipos || []).map((eq) => (
                                      <option key={eq.id} value={eq.id}>
                                        {eq.nombre} ({eq.grupo})
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => setLlavesBorrador(llavesBorrador.filter((x) => x.id !== llave.id))}
                                    className="sm:col-span-1 py-1.5 rounded-lg bg-red-500/15 text-red-400 font-bold"
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))}
                            </div>
                            <div className="flex justify-end pt-2">
                              <button
                                type="submit"
                                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
                              >
                                ⚡ 2. Enviar Llaves a Programación Sugerida (Editar Fechas/Horas)
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* ASISTENTE DEFINICIÓN POR SORTEO / REPECHAJE DE ELIMINADOS (CUADROS IMPARES) */}
                {isAdmin && (
                  <div className="rounded-2xl bg-slate-900 border border-amber-500/30 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-black uppercase text-amber-300 flex items-center gap-1.5">
                          <Shuffle className="w-3.5 h-3.5" /> Definición por Sorteo / Repechaje entre Eliminados (Cuadros Impares)
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          Cuando una serie deja un número impar de ganadores (ej. 3 ganadores de 6 equipos), sortea el cupo faltante entre los eliminados.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSorteoRepechajeOpen(!sorteoRepechajeOpen)}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-black"
                      >
                        {sorteoRepechajeOpen ? "Cerrar Asistente" : "Abrir Definición por Sorteo"}
                      </button>
                    </div>

                    {sorteoRepechajeOpen && (
                      <div className="pt-3 border-t border-slate-800 space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Ronda que se va a completar:</label>
                            <input
                              type="text"
                              value={rondaDestinoSorteo}
                              onChange={(e) => setRondaDestinoSorteo(e.target.value)}
                              placeholder="Ej. Semifinal / Cuartos de Final"
                              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Cupos faltantes a definir por sorteo:</label>
                            <input
                              type="number"
                              min={1}
                              max={4}
                              value={cuposFaltantesSorteo}
                              onChange={(e) => setCuposFaltantesSorteo(Math.max(1, Number(e.target.value) || 1))}
                              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] text-amber-300 font-bold mb-1.5">
                            Selecciona los equipos eliminados (perdedores) que entran al sorteo:
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {(torneo.equipos || []).map((eq) => {
                              const marcado = eliminadosSeleccionadosIds.includes(eq.id);
                              return (
                                <button
                                  key={eq.id}
                                  type="button"
                                  onClick={() => {
                                    setEliminadosSeleccionadosIds((prev) =>
                                      prev.includes(eq.id) ? prev.filter((id) => id !== eq.id) : [...prev, eq.id]
                                    );
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                                    marcado
                                      ? "bg-amber-500 text-slate-950 border-amber-400"
                                      : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700"
                                  }`}
                                >
                                  {marcado ? "✓ " : ""}{eq.nombre}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (eliminadosSeleccionadosIds.length < 2) {
                                alert("Selecciona al menos 2 equipos eliminados para realizar el sorteo.");
                                return;
                              }
                              const baraja = [...eliminadosSeleccionadosIds];
                              for (let i = baraja.length - 1; i > 0; i--) {
                                const j = Math.floor(Math.random() * (i + 1));
                                [baraja[i], baraja[j]] = [baraja[j], baraja[i]];
                              }
                              const favorecidosIds = baraja.slice(0, cuposFaltantesSorteo);
                              const descartadosIds = baraja.slice(cuposFaltantesSorteo);
                              const nombresFav = favorecidosIds.map((id) => teamMap[id]?.nombre || id).join(", ");
                              const nombresDesc = descartadosIds.map((id) => teamMap[id]?.nombre || id).join(", ");

                              const acta = {
                                id: `sorteo_${Date.now()}`,
                                fecha: new Date().toLocaleString("es-CO"),
                                escenario: "Escenario 1: Sorteo Directo de Clasificado",
                                rondaDestino: rondaDestinoSorteo,
                                clasificados: nombresFav,
                                eliminados: nombresDesc
                              };

                              guardarTorneo({
                                ...torneo,
                                actasSorteo: [...(torneo.actasSorteo || []), acta]
                              });
                              setEliminadosSeleccionadosIds([]);
                              alert(`🎉 ESCENARIO 1 · DEFINICIÓN POR SORTEO:\n\nClasifica directo a ${rondaDestinoSorteo}: ${nombresFav}\nEliminados definitivamente: ${nombresDesc}`);
                            }}
                            className="p-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-left space-y-1 transition"
                          >
                            <span className="block font-black text-emerald-300 text-xs">
                              Escenario 1 · Sorteo Directo (Pasa el Ganador)
                            </span>
                            <span className="block text-[11px] text-slate-300">
                              Sortea directamente entre los eliminados quién ocupa el cupo faltante sin jugar partido adicional.
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (eliminadosSeleccionadosIds.length < 3) {
                                alert("Para el Escenario 2 (descartar uno por sorteo y jugar partido extra) debes seleccionar al menos 3 equipos eliminados.");
                                return;
                              }
                              const baraja = [...eliminadosSeleccionadosIds];
                              for (let i = baraja.length - 1; i > 0; i--) {
                                const j = Math.floor(Math.random() * (i + 1));
                                [baraja[i], baraja[j]] = [baraja[j], baraja[i]];
                              }
                              const parejaExtraIds = baraja.slice(0, 2);
                              const descartadosIds = baraja.slice(2);
                              const eqLocal = teamMap[parejaExtraIds[0]];
                              const eqVisit = teamMap[parejaExtraIds[1]];
                              const nombresDesc = descartadosIds.map((id) => teamMap[id]?.nombre || id).join(", ");

                              const partidoExtra = {
                                id: `part_extra_${Date.now()}`,
                                fecha: new Date().toISOString().slice(0, 10),
                                hora: "19:00",
                                cancha: "Cancha Principal",
                                ronda: `Repechaje por Sorteo → ${rondaDestinoSorteo}`,
                                grupo: "Eliminatoria",
                                localId: eqLocal.id,
                                visitanteId: eqVisit.id,
                                golesLocal: null,
                                golesVisitante: null,
                                estado: "programado",
                                observaciones: `Definición por Sorteo (Escenario 2). Eliminado por sorteo: ${nombresDesc}.`
                              };

                              const acta = {
                                id: `sorteo_${Date.now()}`,
                                fecha: new Date().toLocaleString("es-CO"),
                                escenario: "Escenario 2: Descarte por Sorteo + Partido Extra",
                                rondaDestino: rondaDestinoSorteo,
                                partidoExtra: `${eqLocal.nombre} vs ${eqVisit.nombre}`,
                                eliminados: nombresDesc
                              };

                              guardarTorneo({
                                ...torneo,
                                partidos: [...(torneo.partidos || []), partidoExtra],
                                actasSorteo: [...(torneo.actasSorteo || []), acta]
                              });
                              setEliminadosSeleccionadosIds([]);
                              alert(`⚽ ESCENARIO 2 · SORTEO + PARTIDO EXTRA:\n\nEliminado por sorteo: ${nombresDesc}\nPartido Extra programado: ${eqLocal.nombre} vs ${eqVisit.nombre}\n\nEl partido ya quedó creado en el calendario.`);
                            }}
                            className="p-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-left space-y-1 transition"
                          >
                            <span className="block font-black text-amber-300 text-xs">
                              Escenario 2 · Descarte Sorteo + Partido Extra
                            </span>
                            <span className="block text-[11px] text-slate-300">
                              Elimina por sorteo a un perdedor y programa automáticamente un partido extra entre los otros dos.
                            </span>
                          </button>
                        </div>

                        {(torneo.actasSorteo || []).length > 0 && (
                          <div className="pt-2 border-t border-slate-800 space-y-1.5">
                            <span className="block text-[10px] font-black uppercase text-slate-400">
                              Historial Oficial de Definiciones por Sorteo:
                            </span>
                            {(torneo.actasSorteo || []).map((a) => (
                              <div key={a.id} className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300">
                                <strong className="text-amber-300">{a.fecha}</strong> · {a.escenario} ({a.rondaDestino}) —{" "}
                                {a.clasificados ? `Clasificó: ${a.clasificados}` : `Partido Extra: ${a.partidoExtra}`} | Eliminado(s): {a.eliminados}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {isAdmin && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!nuevoPartido.localId || !nuevoPartido.visitanteId) return;
                      const pjDiaL = contarPartidosEquipoEnFecha(nuevoPartido.localId, nuevoPartido.fecha, null, false);
                      const pjDiaV = contarPartidosEquipoEnFecha(nuevoPartido.visitanteId, nuevoPartido.fecha, null, false);
                      if (pjDiaL >= 2 || pjDiaV >= 2) {
                        const eqMax = pjDiaL >= 2 ? teamMap[nuevoPartido.localId]?.nombre : teamMap[nuevoPartido.visitanteId]?.nombre;
                        if (!confirm(`⚠ "${eqMax}" ya tiene 2 o más partidos programados el ${nuevoPartido.fecha}. ¿Deseas agregar un partido adicional ese mismo día?`)) {
                          return;
                        }
                      }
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
                      <div className="flex flex-wrap items-center gap-2">
                      {tieneModuloPlacasPro && (
                        <button
                          type="button"
                          onClick={() => generarPlacaJornadaCanvas(torneo, partidosFiltrados, teamMap, torneo.identidad?.placaConfig?.titulo || "PRÓXIMA JORNADA / RESULTADOS", slugActivo)}
                          className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-black"
                        >
                          🎨 Placa Gráfica Jornada
                        </button>
                      )}
                      {isAdmin && slugActivo === "copa-navidad-arborizadora" && (
                        <button
                          type="button"
                          onClick={cargarFixtureCopaNavidadSugerido}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-black"
                        >
                          📥 Cargar Fixture Copa Navidad (52 Sugeridas)
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={generarFechasSugeridas}
                          className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-black"
                        >
                          ✨ Sugerir Fechas Faltantes
                        </button>
                      )}
                    </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        placeholder="Jornada (ej. Fecha 1)"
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
                        {(torneo.equipos || []).map((eq) => {
  const fase = torneo.configuracionDeportiva?.fasesTorneo || "grupos_y_llaves_ida_vuelta";
  const usaTablaUnica =
    Number(torneo.configuracionDeportiva?.numeroGrupos ?? 2) <= 1 ||
    ["liga_todos_contra_todos", "liga_partidos_aleatorios", "todos_contra_todos_final", "eliminacion_directa_pura"].includes(fase);
  return (
    <option key={eq.id} value={eq.id}>
      {usaTablaUnica ? eq.nombre : `${eq.nombre} (Grupo ${eq.grupo || "A"})`}
    </option>
  );
})}
                      </select>
                      <select
                        value={nuevoPartido.visitanteId}
                        onChange={(e) => setNuevoPartido({ ...nuevoPartido, visitanteId: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      >
                        <option value="">Equipo Visitante...</option>
                        {(torneo.equipos || []).map((eq) => {
  const fase = torneo.configuracionDeportiva?.fasesTorneo || "grupos_y_llaves_ida_vuelta";
  const usaTablaUnica =
    Number(torneo.configuracionDeportiva?.numeroGrupos ?? 2) <= 1 ||
    ["liga_todos_contra_todos", "liga_partidos_aleatorios", "todos_contra_todos_final", "eliminacion_directa_pura"].includes(fase);
  return (
    <option key={eq.id} value={eq.id}>
      {usaTablaUnica ? eq.nombre : `${eq.nombre} (Grupo ${eq.grupo || "A"})`}
    </option>
  );
})}
                      </select>
                      <button type="submit" className="py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">
                        Agregar Partido
                      </button>
                    </div>

                    {(() => {
                      const cntL = contarPartidosEquipoEnFecha(nuevoPartido.localId, nuevoPartido.fecha, null, true);
                      const cntV = contarPartidosEquipoEnFecha(nuevoPartido.visitanteId, nuevoPartido.fecha, null, true);
                      if (cntL === 0 && cntV === 0) return null;
                      return (
                        <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-200">
                          <span className="font-black text-cyan-300">ℹ Doble jornada manual ({nuevoPartido.fecha}): </span>
                          {cntL > 0 && <span>{teamMap[nuevoPartido.localId]?.nombre} ya tiene {cntL} partido(s) ese día. </span>}
                          {cntV > 0 && <span>{teamMap[nuevoPartido.visitanteId]?.nombre} ya tiene {cntV} partido(s) ese día. </span>}
                          <span className="text-slate-300">Puedes programarlo manualmente si corresponde a su 2° encuentro del día.</span>
                        </div>
                      );
                    })()}

                    {antecedentesModalNuevo.length > 0 && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
                        <p className="font-black text-amber-400">⚠ Antecedente de enfrentamiento directo:</p>
                        {antecedentesModalNuevo.map((ant) => (
                          <p key={ant.id}>
                            • <strong>{ant.jornada}</strong> ({ant.fecha}): {teamMap[ant.localId]?.nombre}{" "}
                            {ant.estado === "jugado" ? `${ant.golesLocal} - ${ant.golesVisitante}` : "VS"}{" "}
                            {teamMap[ant.visitanteId]?.nombre}
                          </p>
                        ))}
                      </div>
                    )}
                  </form>
                )}

                {editPartidoModal && (
                  <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const actualizados = (torneo.partidos || []).map((x) =>
                          x.id === editPartidoModal.id
                            ? {
                                ...x,
                                jornada: editPartidoModal.jornada.trim() || x.jornada,
                                fecha: editPartidoModal.fecha,
                                hora: editPartidoModal.hora,
                                cancha: editPartidoModal.cancha.trim()
                              }
                            : x
                        );
                        guardarTorneo({ ...torneo, partidos: actualizados });
                        setEditPartidoModal(null);
                      }}
                      className="w-full max-w-md bg-slate-900 border border-cyan-500/40 rounded-2xl p-5 space-y-4 text-xs shadow-2xl"
                    >
                      <div>
                        <h3 className="text-sm font-black text-white">Editar Programación del Partido</h3>
                        <p className="text-slate-400 mt-0.5">
                          {editPartidoModal.localNombre} vs {editPartidoModal.visitanteNombre}
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-slate-400 mb-1">Jornada / Ronda</label>
                          <input
                            type="text"
                            value={editPartidoModal.jornada}
                            onChange={(e) => setEditPartidoModal({ ...editPartidoModal, jornada: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 mb-1">Fecha</label>
                          <input
                            type="date"
                            value={editPartidoModal.fecha}
                            onChange={(e) => setEditPartidoModal({ ...editPartidoModal, fecha: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 mb-1">Hora</label>
                          <input
                            type="time"
                            value={editPartidoModal.hora}
                            onChange={(e) => setEditPartidoModal({ ...editPartidoModal, hora: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-slate-400 mb-1">Cancha / Sede</label>
                          <input
                            type="text"
                            value={editPartidoModal.cancha}
                            onChange={(e) => setEditPartidoModal({ ...editPartidoModal, cancha: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditPartidoModal(null)}
                          className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="flex-1 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black"
                        >
                          Guardar Fecha/Hora
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {isAdmin && bloquesSugeridos.length > 0 && (
                  <div className="rounded-2xl bg-amber-500/5 border border-amber-500/30 p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black uppercase text-amber-400">
                        Programaciones Sugeridas (Ajusta día/hora y aprueba)
                      </h3>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={aprobarTodasLasSugeridas}
                          className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black"
                        >
                          ✓ Aprobar Todo ({fechasSugeridas.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setFechasSugeridas([])}
                          className="text-xs text-slate-400 hover:text-white"
                        >
                          Descartar
                        </button>
                      </div>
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
                          .map((sug) => {
                            const dupDiaL = contarPartidosEquipoEnFecha(sug.localId, sug.fecha, sug.id, true);
                            const dupDiaV = contarPartidosEquipoEnFecha(sug.visitanteId, sug.fecha, sug.id, true);
                            const maxDupDia = Math.max(dupDiaL, dupDiaV);
                            return (
                            <div
                              key={sug.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-1.5 text-xs"
                            >
                              <span className="font-bold text-slate-200">
                                {teamMap[sug.localId]?.nombre} vs {teamMap[sug.visitanteId]?.nombre} (Grupo {sug.grupo}){maxDupDia === 1 && <span className="ml-2 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">⚠ 2° partido mismo día</span>}{maxDupDia >= 2 && <span className="ml-2 px-2 py-0.5 rounded bg-red-500/20 text-red-300 text-[10px] font-bold">⛔ {maxDupDia + 1}° partido mismo día</span>}{sug.nota && <span className="ml-2 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">{sug.nota}</span>}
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
                                <input
                                  type="text"
                                  placeholder="Cancha"
                                  value={sug.cancha || ""}
                                  onChange={(e) =>
                                    setFechasSugeridas((prev) =>
                                      prev.map((x) => (x.id === sug.id ? { ...x, cancha: e.target.value } : x))
                                    )
                                  }
                                  className="w-28 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => aprobarSugerido(sug)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold"
                                >
                                  ✓ Aprobar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setFechasSugeridas((prev) => prev.filter((x) => x.id !== sug.id))}
                                  className="px-2 py-1 rounded-lg bg-red-500/10 text-red-400 font-bold"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          ); })}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end pb-1">
                  <select
                    value={filtroEquipo}
                    onChange={(e) => setFiltroEquipo(e.target.value)}
                    className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-emerald-300 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="todos">⚽ Todos los equipos ({(torneo.partidos || []).length} partidos)</option>
                    {(torneo.equipos || []).map((eq) => {
  const fase = torneo.configuracionDeportiva?.fasesTorneo || "grupos_y_llaves_ida_vuelta";
  const usaTablaUnica =
    Number(torneo.configuracionDeportiva?.numeroGrupos ?? 2) <= 1 ||
    ["liga_todos_contra_todos", "liga_partidos_aleatorios", "todos_contra_todos_final", "eliminacion_directa_pura"].includes(fase);
  return (
    <option key={eq.id} value={eq.id}>
      {usaTablaUnica ? eq.nombre : `${eq.nombre} (Grupo ${eq.grupo || "A"})`}
    </option>
  );
})}
                  </select>
                </div>

                {partidosFiltrados.length === 0 ? (
                  <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-8 text-center text-xs text-slate-400">
                    Aún no hay partidos programados ni resultados cargados en este campeonato.
                  </div>
                ) : (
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
                            <span className="text-[11px] font-bold text-emerald-400">
                              {p.jornada} · {p.grupo ? `Grupo ${p.grupo} · ` : ""}
                              {p.fecha} {p.hora}
                            </span>
                {(() => {
                  const movs = Array.isArray(torneo.movimientosTesoreria) ? torneo.movimientosTesoreria : [];
                  const jugadosAll = (torneo.partidos || []).filter((x) => x.estado === "jugado");
                  const tarTesoreria = torneo.reglasJuego?.tarifasTesoreria || {};
                  const valInscBase = Number(tarTesoreria.valorInscripcion ?? 350000);
                  const valArbBase = Number(tarTesoreria.valorArbitraje ?? 70000);
                  const cobraTarj = Boolean(torneo.reglasJuego?.cobroTarjetasHabilitado ?? true);

                  const getColorPago = (eqObj) => {
                    if (!eqObj) return "bg-slate-500";
                    const movsEq = movs.filter((m) => m.equipoId === eqObj.id);
                    const inscPactada = Number(eqObj.valorInscripcionEquipo ?? valInscBase);
                    const anticiposInsc =
                      Number(eqObj.abonoInscripcion || 0) +
                      movsEq
                        .filter((m) => m.tipo === "ingreso" && m.concepto === "anticipo_inscripcion")
                        .reduce((s, m) => s + Number(m.monto || 0), 0);
                    const saldoInsc = Math.max(0, inscPactada - anticiposInsc);

                    const pjEq = jugadosAll.filter((x) => x.localId === eqObj.id || x.visitanteId === eqObj.id).length;
                    const arbAuto = pjEq * valArbBase;
                    const arbManual = movsEq
                      .filter((m) => m.tipo === "cargo" && m.concepto === "cargo_arbitraje")
                      .reduce((s, m) => s + Number(m.monto || 0), 0);
                    const pagosArb = movsEq
                      .filter((m) => m.tipo === "ingreso" && m.concepto === "pago_arbitraje")
                      .reduce((s, m) => s + Number(m.monto || 0), 0);
                    const saldoArb = Math.max(0, arbAuto + arbManual - pagosArb);

                    const cargosTarj = cobraTarj
                      ? movsEq
                          .filter((m) => m.tipo === "cargo" && String(m.concepto || "").startsWith("tarjeta_"))
                          .reduce((s, m) => s + Number(m.monto || 0), 0)
                      : 0;
                    const pagosTarj = cobraTarj
                      ? movsEq
                          .filter((m) => m.tipo === "ingreso" && m.concepto === "pago_multa_tarjeta")
                          .reduce((s, m) => s + Number(m.monto || 0), 0)
                      : 0;
                    const saldoTarj = Math.max(0, cargosTarj - pagosTarj);

                    const cargosAdmin = movsEq.filter((m) => m.tipo === "cargo" && m.concepto === "multa_administrativa").reduce((s, m) => s + Number(m.monto || 0), 0);
                    const pagosAdmin = movsEq.filter((m) => m.tipo === "ingreso" && m.concepto === "pago_multa_administrativa").reduce((s, m) => s + Number(m.monto || 0), 0);
                    const saldoAdmin = Math.max(0, cargosAdmin - pagosAdmin);
                    const saldoTotal = saldoInsc + saldoArb + saldoTarj + saldoAdmin;
                    const totalAbonado = anticiposInsc + pagosArb + pagosTarj + pagosAdmin;

                    if (saldoTotal <= 0) {
                      return "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)]";
                    }
                    if (totalAbonado > 0) {
                      return "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]";
                    }
                    return "bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.85)]";
                  };

                  return (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-sm sm:text-base font-extrabold text-white">
                      <span className="inline-flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${getColorPago(loc)}`} />
                        <span>{loc?.nombre || "Local"}</span>
                      </span>
                      <span className="px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-emerald-400">
                        {p.estado === "jugado" ? `${p.golesLocal} - ${p.golesVisitante}` : "VS"}
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span>{vis?.nombre || "Visitante"}</span>
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${getColorPago(vis)}`} />
                      </span>
                    </div>
                  );
                })()}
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

                          {puedeEditarMarcadores && (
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
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditPartidoModal({
                                      id: p.id,
                                      jornada: p.jornada || "",
                                      fecha: p.fecha || "",
                                      hora: p.hora || "",
                                      cancha: p.cancha || "",
                                      localNombre: loc?.nombre || "Local",
                                      visitanteNombre: vis?.nombre || "Visitante"
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-cyan-400" /> Fecha/Hora
                                </button>
                              )}
                              {isAdmin && (<button
                                onClick={() =>
                                  guardarTorneo({
                                    ...torneo,
                                    partidos: (torneo.partidos || []).filter((x) => x.id !== p.id)
                                  })
                                }
                                className="p-1.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                
              </div>
            )}

            {/* PESTAÑA 2: TABLAS DE POSICIONES */}
            {!esVistaDelegadoAislada && tab === "tablas" && (
              <div className="space-y-6">
                {Object.keys(tablasPorGrupo).map((grupo) => (
                  <div key={grupo} className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
                    <div className="px-4 py-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <h3 className="font-black text-white text-sm">{grupo === "General" ? "Tabla General" : `Grupo ${grupo}`}</h3>
                        <button
                          type="button"
                          onClick={() => generarPlacaTablaCanvas(torneo, grupo, tablasPorGrupo[grupo] || [])}
                          title="Descargar placa gráfica PNG para WhatsApp / Instagram"
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-[11px] font-extrabold inline-flex items-center gap-1 transition"
                        >
                          🖼️ Imagen Tabla
                        </button>
                      </div>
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
                          {(tablasPorGrupo[grupo] || []).map((eq, i) => {
                            const fase1Cfg = torneo.configuracionDeportiva?.fasesConfig?.[0];
                            const cuposClasif = Number(
                              fase1Cfg?.clasificados ??
                              (grupo === "General" ? 8 : 4)
                            );
                            return (
                              <tr key={eq.id} className={i < cuposClasif ? "bg-emerald-500/10" : ""}>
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
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
                {/* CUADRO GRÁFICO DE ELIMINACIONES HASTA LA FINAL (COMPARTIDO MULTI-DEPORTE) */}
                <CuadroEliminatorioProyectado
                  torneo={torneo}
                  tablasPorGrupo={tablasPorGrupo}
                  scoreKeys={["golesLocal", "golesVisitante"]}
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

            {/* PESTAÑA 3: EQUIPOS Y PLANILLAS (AISLAMIENTO TOTAL PARA DELEGADOS) */}
            {((esVistaDelegadoAislada && !esModoPlanilleroUrl) || (!esModoPlanilleroUrl && tab === "equipos")) && (
              <div className="space-y-6">
                {esVistaDelegadoAislada ? (
                  equipoPatrocinadorActual ? (
                    <div className="max-w-2xl mx-auto space-y-5">
                      <div className="rounded-3xl bg-slate-900 border-2 border-emerald-500/60 p-6 space-y-4">
                        <div>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-black uppercase">
                            Planilla Oficial del Equipo · Cupo: {(equipoPatrocinadorActual.jugadores || []).length} / {maxJugadoresEquipo} jugadores
                          </span>
                          <h3 className="text-xl font-black text-white mt-1">
                            {equipoPatrocinadorActual.nombre} (Grupo {equipoPatrocinadorActual.grupo})
                          </h3>
                        </div>
                {torneo.reglasJuego?.modulosActivos?.carneDigitalQR && (equipoPatrocinadorActual.jugadores || []).length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => generarPlanillaCarnesQRCanvas(torneo, equipoPatrocinadorActual, slugActivo)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-black transition"
                    >
                      🪪 Descargar Planilla QR (PNG)
                    </button>
                    <button
                      type="button"
                      onClick={() => compartirCarnesQRWhatsApp(torneo, equipoPatrocinadorActual, slugActivo)}
                      className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-black transition"
                    >
                      📲 Enviar Carnés por WhatsApp
                    </button>
                  </div>
                )}

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const nuevosEquipos = (torneo.equipos || []).map((eq) =>
                              eq.id === initialEquipoId
                                ? {
                                    ...eq,
                                    delegado: patrocinadorDelegadoForm.delegado.trim(),
                                    telefono: patrocinadorDelegadoForm.telefono.trim()
                                  }
                                : eq
                            );
                            guardarTorneo({ ...torneo, equipos: nuevosEquipos });
                            alert("Datos del delegado guardados correctamente.");
                          }}
                          className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs bg-slate-950 p-4 rounded-2xl border border-slate-800"
                        >
                          <input
                            type="text"
                            required
                            placeholder="Nombre del Delegado *"
                            value={patrocinadorDelegadoForm.delegado}
                            onChange={(e) => setPatrocinadorDelegadoForm({ ...patrocinadorDelegadoForm, delegado: e.target.value })}
                            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                          />
                          <input
                            type="tel"
                            required
                            placeholder="Celular del Delegado *"
                            value={patrocinadorDelegadoForm.telefono}
                            onChange={(e) => setPatrocinadorDelegadoForm({ ...patrocinadorDelegadoForm, telefono: e.target.value })}
                            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                          />
                          <button type="submit" className="py-2 rounded-xl bg-emerald-500 text-slate-950 font-black">
                            Guardar Delegado
                          </button>
                        </form>

                        <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-start gap-3 text-xs text-amber-200">
                          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-black text-amber-300 uppercase">
                              ¡Atención! Verifica cada dato antes de guardar
                            </p>
                            <p className="mt-0.5 leading-relaxed">
                              Una vez guardado el jugador (Nombre, Documento de identidad y EPS),{" "}
                              <strong>la información quedará sellada y NO se podrá modificar ni eliminar</strong>. El límite máximo permitido es de{" "}
                              <strong>{maxJugadoresEquipo} jugadores</strong> por equipo.
                            </p>
                          </div>
                        </div>

              {(equipoPatrocinadorActual.jugadores || []).length < maxJugadoresEquipo && (
                <div className="flex justify-end pb-1">
                  <button
                    type="button"
                    onClick={() => setCargaMasivaEquipoId(initialEquipoId)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
                  >
                    Carga Masiva desde Planilla (Excel / CSV)
                  </button>
                </div>
              )}
                        {(equipoPatrocinadorActual.jugadores || []).length < maxJugadoresEquipo ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (!jugadorForm.nombre || !jugadorForm.documento || !jugadorForm.eps) {
                                alert("Los campos Nombre, Documento y EPS son obligatorios.");
                                return;
                              }
                              const confirmar = confirm(
                                `¿Confirmas que los datos son exactos?\n\nNombre: ${jugadorForm.nombre}\nDocumento: ${jugadorForm.documento}\nEPS: ${jugadorForm.eps}\nCelular: ${jugadorForm.celular || "No registrado"}\n\nUna vez guardado NO podrá modificarse.`
                              );
                              if (!confirmar) return;

                              const nuevosEquipos = (torneo.equipos || []).map((eq) => {
                                if (eq.id !== initialEquipoId) return eq;
                                return {
                                  ...eq,
                                  jugadores: [
                                    ...(eq.jugadores || []),
                                    {
                                      id: `jug_${Date.now()}`,
                                      nombre: jugadorForm.nombre.trim(),
                                      documento: jugadorForm.documento.trim(),
                                      eps: jugadorForm.eps.trim(),
                                      celular: (jugadorForm.celular || "").trim(),
                                      dorsal: jugadorForm.dorsal || String((eq.jugadores || []).length + 1),
                                      fotoUrl: jugadorForm.fotoUrl,
                                      bloqueado: true
                                    }
                                  ]
                                };
                              });
                              guardarTorneo({ ...torneo, equipos: nuevosEquipos });
                              setJugadorForm({ ...jugadorForm, nombre: "", documento: "", eps: "", celular: "", dorsal: "", fotoUrl: "" });
                            }}
                            className="space-y-3 text-xs pt-2"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <input
                                type="text"
                                required
                                placeholder="Nombre completo del jugador *"
                                value={jugadorForm.nombre}
                                onChange={(e) => setJugadorForm({ ...jugadorForm, nombre: e.target.value.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]/g, "") })}
                                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                              />
                    <div className="flex gap-1.5">
                      <select
                        value={jugadorForm.tipoDocumento || "CC"}
                        onChange={(e) => setJugadorForm({ ...jugadorForm, tipoDocumento: e.target.value })}
                        className="px-2.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-cyan-300"
                      >
                        <option value="CC">CC</option>
                        <option value="TI">TI</option>
                        <option value="CE">CE</option>
                        <option value="PPT">PPT</option>
                      </select>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        maxLength={12}
                        placeholder="No. Documento *"
                        value={jugadorForm.documento}
                        onChange={(e) => setJugadorForm({ ...jugadorForm, documento: e.target.value.replace(/\D/g, "") })}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono"
                      />
                    </div>
                    <select
                      required
                      value={jugadorForm.eps}
                      onChange={(e) => setJugadorForm({ ...jugadorForm, eps: e.target.value })}
                      className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    >
                      <option value="">Selecciona EPS Activa en Colombia *</option>
                      <optgroup label="Régimen Contributivo">
                        {EPS_COLOMBIA.contributivo.map((eps) => (
                          <option key={eps} value={eps}>{eps}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Régimen Subsidiado">
                        {EPS_COLOMBIA.subsidiado.map((eps) => (
                          <option key={eps} value={eps}>{eps}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Regímenes Especiales">
                        {EPS_COLOMBIA.especiales.map((eps) => (
                          <option key={eps} value={eps}>{eps}</option>
                        ))}
                      </optgroup>
                    </select>
                              <input
                                type="tel"
                          placeholder="Celular del jugador (Opcional)"
                                value={jugadorForm.celular}
                                onChange={(e) => setJugadorForm({ ...jugadorForm, celular: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                              />
                              <input
                                type="text"
                                placeholder="Número de camiseta / dorsal"
                                value={jugadorForm.dorsal}
                                onChange={(e) => setJugadorForm({ ...jugadorForm, dorsal: e.target.value })}
                                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                              />
                              <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-950 border border-dashed border-slate-700 text-slate-300 cursor-pointer">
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
                                        `torneosts/${slugActivo}/carnes`,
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
                            <button type="submit" className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black">
                              Confirmar e Inscribir Jugador (Bloqueo Permanente)
                            </button>
                          </form>
                        ) : (
                          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-300 text-center">
                            Has completado el cupo máximo de {maxJugadoresEquipo} jugadores inscritos para este equipo.
                          </div>
                        )}

                        <div className="pt-4 border-t border-slate-800 space-y-2">
                          <h4 className="text-xs font-black uppercase text-slate-300">
                            Jugadores Inscritos en {equipoPatrocinadorActual.nombre} ({(equipoPatrocinadorActual.jugadores || []).length} / {maxJugadoresEquipo})
                          </h4>
                          {(equipoPatrocinadorActual.jugadores || []).length === 0 ? (
                            <p className="text-xs text-slate-500">Aún no has registrado jugadores en tu planilla.</p>
                          ) : (
                            <div className="space-y-2">
                              {equipoPatrocinadorActual.jugadores.map((jug, idx) => (
                                <div
                                  key={jug.id}
                                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                                >
                                  <div>
                                    <span className="font-bold text-white">
                                      {idx + 1}. #{jug.dorsal} {jug.nombre}
                                    </span>
                                    <span className="block text-[11px] text-slate-400">
                                      Doc: {jug.documento} · EPS: {jug.eps}{jug.celular ? ` · Cel: ${jug.celular}` : ""}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setCarneJugadorModal({ jugador: jug, equipo: equipoPatrocinadorActual })}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-[10px] font-extrabold text-cyan-300 transition"
                          >
                            <QrCode className="w-3 h-3" /> Carné QR
                          </button>
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[10px] font-bold text-emerald-400">
                            <Lock className="w-3 h-3" /> Sellado
                          </span>
                        </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-xs text-slate-400">
                      El equipo solicitado no existe en este campeonato.
                    </div>
                  )
                ) : (
                  <>
                    {equipoGestionId && teamMap[equipoGestionId] ? (() => {
                      const eqSel = teamMap[equipoGestionId];
                      return (
                        <div className="space-y-5">
                          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-4">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setEquipoGestionId(null)}
                                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-black text-white inline-flex items-center gap-1.5"
                              >
                                <ArrowLeft className="w-4 h-4" /> Volver a Equipos
                              </button>
                              <div>
                                <h3 className="text-lg font-black text-white">{eqSel.nombre}</h3>
                                <p className="text-xs text-slate-400">
                                  {eqSel.grupo === "General" || gruposDisponibles.length === 1 ? "Tabla General" : `Grupo ${eqSel.grupo || gruposDisponibles[0]}`} · Delegado: {eqSel.delegado || "Por definir"} · {(eqSel.jugadores || []).length}/{maxJugadoresEquipo} inscritos
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                {torneo.reglasJuego?.modulosActivos?.carneDigitalQR && (eqSel.jugadores || []).length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => generarPlanillaCarnesQRCanvas(torneo, eqSel, slugActivo)}
                      className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-black transition"
                    >
                      🪪 Planilla QR (PNG)
                    </button>
                    <button
                      type="button"
                      onClick={() => compartirCarnesQRWhatsApp(torneo, eqSel, slugActivo)}
                      className="px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-black transition"
                    >
                      📲 WhatsApp Carnés
                    </button>
                  </>
                )}
                              <button
                                type="button"
                                onClick={() => {
                                  const link = `https://torneo.live/?torneo=${slugActivo}&equipo=${eqSel.id}`;
                                  navigator.clipboard?.writeText(link);
                                  setCopiedSponsorEq(eqSel.id);
                                  setTimeout(() => setCopiedSponsorEq(""), 2500);
                                }}
                                className="text-xs px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold inline-flex items-center gap-1.5"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                                {copiedSponsorEq === eqSel.id ? "¡Link Copiado!" : "Link Delegado"}
                              </button>
                              <label className="text-xs px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer">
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
                                        `torneosts/${slugActivo}/escudos`,
                                        "escudo"
                                      );
                                      guardarTorneo({
                                        ...torneo,
                                        equipos: torneo.equipos.map((x) => (x.id === eqSel.id ? { ...x, escudoUrl: url } : x))
                                      });
                                    } finally {
                                      setUploading(false);
                                    }
                                  }}
                                />
                              </label>
                            </div>
                          </div>

                          {puedeEditarMarcadores && (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                if (!jugadorForm.nombre || !jugadorForm.documento || !jugadorForm.eps) {
                                  alert("Los campos Nombre, Documento y EPS son obligatorios.");
                                  return;
                                }
                                if ((eqSel.jugadores || []).length >= maxJugadoresEquipo) {
                                  alert(`Este equipo ya alcanzó el límite de ${maxJugadoresEquipo} jugadores.`);
                                  return;
                                }
                                const nuevosEquipos = (torneo.equipos || []).map((eq) => {
                                  if (eq.id !== eqSel.id) return eq;
                                  return {
                                    ...eq,
                                    jugadores: [
                                      ...(eq.jugadores || []),
                                      {
                                        id: `jug_${Date.now()}`,
                                        nombre: jugadorForm.nombre.trim(),
                                        documento: jugadorForm.documento.trim(),
                                        eps: jugadorForm.eps.trim(),
                                        celular: (jugadorForm.celular || "").trim(),
                                        dorsal: jugadorForm.dorsal || String((eq.jugadores || []).length + 1),
                                        fotoUrl: jugadorForm.fotoUrl,
                                        bloqueado: true
                                      }
                                    ]
                                  };
                                });
                                guardarTorneo({ ...torneo, equipos: nuevosEquipos });
                                setJugadorForm({ ...jugadorForm, nombre: "", documento: "", eps: "", celular: "", dorsal: "", fotoUrl: "" });
                                alert("Jugador inscrito correctamente en " + eqSel.nombre + ".");
                              }}
                              className="rounded-2xl bg-slate-900 border border-cyan-500/30 p-5 space-y-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className="text-xs font-black uppercase text-cyan-400">
                                  + Agregar Jugador a {eqSel.nombre} (Máx. {maxJugadoresEquipo})
                                </h4>
                                <button
                                  type="button"
                                  onClick={() => setCargaMasivaEquipoId(eqSel.id)}
                                  className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
                                >
                                  Carga Masiva desde Planilla (Excel / CSV)
                                </button>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <input
                                  type="text"
                                  required
                                  placeholder="Nombre completo *"
                                  value={jugadorForm.nombre}
                                  onChange={(e) => setJugadorForm({ ...jugadorForm, nombre: e.target.value.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]/g, "") })}
                                  className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                                />
                                <div className="flex gap-1.5">
                                  <select
                                    value={jugadorForm.tipoDocumento || "CC"}
                                    onChange={(e) => setJugadorForm({ ...jugadorForm, tipoDocumento: e.target.value })}
                                    className="px-2.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-cyan-300"
                                  >
                                    <option value="CC">CC</option>
                                    <option value="TI">TI</option>
                                    <option value="CE">CE</option>
                                    <option value="PPT">PPT</option>
                                  </select>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    required
                                    maxLength={12}
                                    placeholder="No. Documento *"
                                    value={jugadorForm.documento}
                                    onChange={(e) => setJugadorForm({ ...jugadorForm, documento: e.target.value.replace(/\D/g, "") })}
                                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono"
                                  />
                                </div>
                                <select
                                  required
                                  value={jugadorForm.eps}
                                  onChange={(e) => setJugadorForm({ ...jugadorForm, eps: e.target.value })}
                                  className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                                >
                                  <option value="">Selecciona EPS Activa en Colombia *</option>
                                  <optgroup label="Régimen Contributivo">
                                    {EPS_COLOMBIA.contributivo.map((eps) => (
                                      <option key={eps} value={eps}>{eps}</option>
                                    ))}
                                  </optgroup>
                                  <optgroup label="Régimen Subsidiado">
                                    {EPS_COLOMBIA.subsidiado.map((eps) => (
                                      <option key={eps} value={eps}>{eps}</option>
                                    ))}
                                  </optgroup>
                                  <optgroup label="Regímenes Especiales">
                                    {EPS_COLOMBIA.especiales.map((eps) => (
                                      <option key={eps} value={eps}>{eps}</option>
                                    ))}
                                  </optgroup>
                                </select>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <input
                                  type="tel"
                                  placeholder="Celular contacto (Opcional)"
                                  value={jugadorForm.celular}
                                  onChange={(e) => setJugadorForm({ ...jugadorForm, celular: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                                  className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                                />
                                <input
                                  type="text"
                                  placeholder="Dorsal / Camiseta"
                                  value={jugadorForm.dorsal}
                                  onChange={(e) => setJugadorForm({ ...jugadorForm, dorsal: e.target.value })}
                                  className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                                />
                                <button type="submit" className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs">
                                  Guardar Jugador en {eqSel.nombre}
                                </button>
                              </div>
                            </form>
                          )}

                          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
                            <h4 className="text-xs font-black uppercase text-slate-300">
                              Jugadores Inscritos en {eqSel.nombre} ({(eqSel.jugadores || []).length} / {maxJugadoresEquipo})
                            </h4>
                            {(eqSel.jugadores || []).length === 0 ? (
                              <p className="text-xs text-slate-500">Este equipo aún no tiene jugadores inscritos.</p>
                            ) : (
                              <div className="divide-y divide-slate-800">
                                {eqSel.jugadores.map((jug, idx) => (
                                  <div key={jug.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                                    <div>
                                      <span className="font-bold text-white">
                                        {idx + 1}. #{jug.dorsal} {jug.nombre}
                                      </span>
                                      <span className="block text-[11px] text-slate-400">
                                        CC {jug.documento} · EPS: {jug.eps}{jug.celular ? ` · Cel: ${jug.celular}` : ""}
                                      </span>
                                    </div>
                                    {torneo.reglasJuego?.modulosActivos?.carneDigitalQR !== false && (
                                      <button
                                        type="button"
                                        onClick={() => setCarneJugadorModal({ jugador: jug, equipo: eqSel })}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] text-emerald-300 font-bold"
                                      >
                                        <QrCode className="w-3.5 h-3.5" /> Carné QR
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })() : (
                      <div className="space-y-4">
                        {puedeEditarMarcadores && (() => {
                          const idxEtapaActual = Number(torneo.configuracionDeportiva?.etapaActualIndex ?? 0);
                          const fasesCfg = torneo.configuracionDeportiva?.fasesConfig || [];
                          const fase1Tipo = fasesCfg[0]?.tipo || "";
                          const fase1EsEliminacion =
                            torneo.configuracionDeportiva?.fasesTorneo === "eliminacion_directa_pura" ||
                            ["eliminacion_directa", "llaves_ida_vuelta", "repechaje"].includes(fase1Tipo);
                          const fase1Cerrada = Boolean(fasesCfg[0]?.cerrada || fasesCfg[0]?.finalizada);
                          const hayPartidosFasePosterior = (torneo.partidos || []).some((p) => {
                            if (Number(p.etapaIndex ?? 0) > 0) return true;
                            if (!fase1EsEliminacion) {
                              const txtFase = `${p.fase || ""} ${p.ronda || ""} ${p.etapa || ""}`.toLowerCase();
                              return /(repechaje|octavos|cuartos|semifinal|final|tercer|playoff|llave)/.test(txtFase);
                            }
                            return false;
                          });
                          const primeraFaseTerminada = idxEtapaActual > 0 || fase1Cerrada || hayPartidosFasePosterior;

                          if (primeraFaseTerminada) {
                            return (
                              <div className="rounded-2xl bg-slate-900/80 border border-amber-500/30 px-4 py-3 text-xs text-amber-300 font-bold">
                                🔒 Inscripción de equipos cerrada: la primera fase del torneo ya finalizó y no se permite agregar equipos nuevos.
                              </div>
                            );
                          }

                          return (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                if (primeraFaseTerminada) return;
                                const nombreLimpio = (nuevoEquipoOrg.nombre || "").trim();
                                if (!nombreLimpio) return;
                                const limiteEq = Number(torneo.suscripcion?.limiteEquipos ?? 32);
                                if (limiteEq < 128 && (torneo.equipos || []).length >= limiteEq) {
                                  alert(`Tu plan actual permite hasta ${limiteEq} equipos en este torneo. Solicita una ampliación de cupo para inscribir más.`);
                                  return;
                                }
                                const yaExiste = (torneo.equipos || []).some(
                                  (x) => (x.nombre || "").trim().toLowerCase() === nombreLimpio.toLowerCase()
                                );
                                if (yaExiste) {
                                  alert("Ya existe un equipo inscrito con ese nombre en este torneo.");
                                  return;
                                }
                                const grupoFinal =
                                  nuevoEquipoOrg.grupo && gruposDisponibles.includes(nuevoEquipoOrg.grupo)
                                    ? nuevoEquipoOrg.grupo
                                    : (gruposDisponibles[0] || "General");
                                const nuevoEq = {
                                  id: `eq_${Date.now()}`,
                                  nombre: nombreLimpio,
                                  grupo: grupoFinal,
                                  delegado: (nuevoEquipoOrg.delegado || "").trim(),
                                  telefono: (nuevoEquipoOrg.telefono || "").trim(),
                                  escudoUrl: "",
                                  abonoInscripcion: 0,
                                  deudaPendiente: 0,
                                  jugadores: []
                                };
                                guardarTorneo({ ...torneo, equipos: [...(torneo.equipos || []), nuevoEq] });
                                setNuevoEquipoOrg({ nombre: "", grupo: "", delegado: "", telefono: "" });
                              }}
                              className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-4 space-y-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-xs font-black uppercase text-emerald-400">
                                  + Inscribir Nuevo Equipo
                                </h3>
                                <span className="text-[11px] text-slate-400 font-bold">
                                  {(torneo.equipos || []).length} / {Number(torneo.suscripcion?.limiteEquipos ?? 32) >= 128 ? "Ilimitado" : Number(torneo.suscripcion?.limiteEquipos ?? 32)} equipos
                                </span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                                <input
                                  type="text"
                                  required
                                  placeholder="Nombre del equipo *"
                                  value={nuevoEquipoOrg.nombre}
                                  onChange={(e) => setNuevoEquipoOrg({ ...nuevoEquipoOrg, nombre: e.target.value })}
                                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                                />
                                <select
                                  value={nuevoEquipoOrg.grupo || gruposDisponibles[0] || "General"}
                                  onChange={(e) => setNuevoEquipoOrg({ ...nuevoEquipoOrg, grupo: e.target.value })}
                                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-emerald-300"
                                >
                                  {gruposDisponibles.map((g) => (
                                    <option key={g} value={g}>
                                      {g === "General" ? "Tabla General" : `Grupo ${g}`}
                                    </option>
                                  ))}
                                </select>
                                <input
                                  type="text"
                                  placeholder="Nombre delegado (Opcional)"
                                  value={nuevoEquipoOrg.delegado}
                                  onChange={(e) => setNuevoEquipoOrg({ ...nuevoEquipoOrg, delegado: e.target.value })}
                                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                                />
                                <input
                                  type="tel"
                                  placeholder="Celular delegado (Opcional)"
                                  value={nuevoEquipoOrg.telefono}
                                  onChange={(e) => setNuevoEquipoOrg({ ...nuevoEquipoOrg, telefono: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                                />
                                <button
                                  type="submit"
                                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                                >
                                  + Inscribir Equipo
                                </button>
                              </div>
                            </form>
                          );
                        })()}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {(torneo.equipos || []).map((eq) => (
                          <div key={eq.id} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-3 min-w-0">
                                {eq.escudoUrl && (
                                  <img src={eq.escudoUrl} alt={eq.nombre} className="w-10 h-10 rounded-xl object-cover shrink-0" />
                                )}
                                <div className="truncate">
                                  <h4 className="font-extrabold text-white text-sm truncate">{eq.nombre}</h4>
                                  <p className="text-[11px] text-slate-400 truncate">
                                    {eq.grupo === "General" || gruposDisponibles.length === 1 ? "Tabla General" : `Grupo ${eq.grupo || gruposDisponibles[0]}`} · Delegado: {eq.delegado || "Por definir"}
                                  </p>
                                </div>
                              </div>
                              {isAdmin && (
                                <select
                                  disabled={bloquearEstructuraPorInicio}
                                  value={gruposDisponibles.includes(eq.grupo) ? eq.grupo : gruposDisponibles[0]}
                                  onChange={(e) =>
                                    guardarTorneo({
                                      ...torneo,
                                      equipos: (torneo.equipos || []).map((x) =>
                                        x.id === eq.id ? { ...x, grupo: e.target.value } : x
                                      )
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-emerald-400 font-bold disabled:opacity-50 shrink-0"
                                >
                                  {gruposDisponibles.map((g) => (
                                    <option key={g} value={g}>
                                      {g === "General" ? "Tabla General" : `Grupo ${g}`}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-800 text-xs">
                              <span className="text-slate-400 font-medium">
                                Jugadores: <strong className="text-emerald-400 font-mono">{(eq.jugadores || []).length}</strong> / {maxJugadoresEquipo}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const link = `https://torneo.live/?torneo=${slugActivo}&equipo=${eq.id}`;
                                    navigator.clipboard?.writeText(link);
                                    setCopiedSponsorEq(eq.id);
                                    setTimeout(() => setCopiedSponsorEq(""), 2500);
                                  }}
                                  className="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold inline-flex items-center gap-1"
                                >
                                  <Share2 className="w-3 h-3" />
                                  {copiedSponsorEq === eq.id ? "¡Copiado!" : "Link"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEquipoGestionId(eq.id)}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 text-[11px] font-black"
                                >
                                  Ver Jugadores →
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
{/* PESTAÑA JUEGO LIMPIO, SANCIONES Y GOLEADORES */}
            {!esVistaDelegadoAislada && tab === "disciplina" && (() => {
              const { tablaFairPlay, suspendidosActivos, tablaGoleadores, tablaVallaMenosVencida = [] } = calcularDisciplinaYEstadisticas(torneo);
              return (
                <div className="space-y-6">
                  {/* Tabla de Goleadores (Top 5) y Valla Menos Vencida (Top 5) lado a lado */}
          {(torneo.reglasJuego?.modulosActivos?.estadisticasPro ?? true) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Columna Izquierda: Top 5 Goleadores */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black uppercase text-amber-400">⚽ Tabla de Goleadores (Top 5)</h3>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Bota de Oro</span>
                </div>
                {tablaGoleadores.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Aún no se han registrado goleadores individuales en los partidos jugados.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {tablaGoleadores.slice(0, 5).map((g, idx) => (
                      <div
                        key={g.jugadorId}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                      >
                        <div className="truncate pr-2">
                          <span className="font-black text-amber-400 mr-2">#{idx + 1}</span>
                          <span className="font-bold text-white">{g.nombre}</span>
                          <span className="text-slate-400 ml-2">({g.equipoNombre})</span>
                        </div>
                        <span className="shrink-0 px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-mono font-black">
                          {g.goles} {g.goles === 1 ? "gol" : "goles"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Columna Derecha: Top 5 Valla Menos Vencida */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black uppercase text-cyan-400">🧤 Valla Menos Vencida (Top 5)</h3>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Guante de Oro</span>
                </div>
                {tablaVallaMenosVencida.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Aún no hay partidos jugados para calcular la valla menos vencida.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {tablaVallaMenosVencida.slice(0, 5).map((v, idx) => (
                      <div
                        key={v.equipoId}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                      >
                        <div className="truncate pr-2">
                          <span className="font-black text-cyan-400 mr-2">#{idx + 1}</span>
                          <span className="font-bold text-white">{v.equipoNombre}</span>
                          <span className="text-slate-400 ml-2">({v.pj} PJ)</span>
                        </div>
                        <span className="shrink-0 px-3 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 font-mono font-black">
                          {v.gc} GC
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

              {/* Boletín Oficial de Suspendidos */}
                  <div className="rounded-2xl bg-slate-900 border border-red-500/30 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-black uppercase text-red-400">
                          ⛔ Boletín de Jugadores Sancionados (Próxima Fecha)
                        </h3>
                        <p className="text-xs text-slate-400">
                          Control automático de acumulación de tarjetas amarillas, azules, rojas y resoluciones.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          let txt = `⛔ *BOLETÍN DISCIPLINARIO - ${torneo.identidad?.nombreTorneo}*\n\n`;
                          if (suspendidosActivos.length === 0) {
                            txt += "✅ No hay jugadores suspendidos para la próxima jornada.";
                          } else {
                            suspendidosActivos.forEach((s) => {
                              txt += `• *${s.nombre}* (${s.equipoNombre}) — Debe *${s.fechasSuspensionPendientes} fecha(s)* (${s.motivoSuspension})\n`;
                            });
                          }
                          navigator.clipboard?.writeText(txt);
                          alert("✓ Boletín disciplinario copiado para WhatsApp.");
                        }}
                        className="px-3.5 py-2 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-bold"
                      >
                        📋 Copiar Boletín WhatsApp
                      </button>
                    </div>

                    {suspendidosActivos.length === 0 ? (
                      <p className="text-xs text-emerald-400 font-bold">
                        ✅ Todos los jugadores inscritos se encuentran habilitados para la próxima fecha.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {suspendidosActivos.map((s) => (
                          <div
                            key={s.jugadorId}
                            className="p-3 rounded-xl bg-red-950/30 border border-red-500/30 flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-black text-white">{s.nombre}</span>
                              <span className="block text-[11px] text-slate-300">{s.equipoNombre}</span>
                              <span className="block text-[10px] text-red-300">{s.motivoSuspension}</span>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-black">
                              {s.fechasSuspensionPendientes} fecha(s)
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Tabla de Juego Limpio (Fair Play) */}
                  <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-800">
                      <h3 className="text-sm font-black uppercase text-emerald-400">
                        🛡️ Ranking de Juego Limpio (Fair Play)
                      </h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-950/70 text-slate-400 uppercase text-[10px]">
                          <tr>
                            <th className="py-2.5 px-4">#</th>
                            <th className="py-2.5 px-4">Equipo</th>
                            <th className="py-2.5 px-3 text-center">🟨 Amarillas</th>
                            {torneo.configuracionDeportiva?.modalidadFutbol !== "futbol_11" && <th className="py-2.5 px-3 text-center">🟦 Azules</th>}
                            <th className="py-2.5 px-3 text-center">🟥 Rojas</th>
                            <th className="py-2.5 px-3 text-center">W</th>
                            <th className="py-2.5 px-4 text-right">Pts Castigo</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {tablaFairPlay.map((fp, idx) => (
                            <tr key={fp.equipoId}>
                              <td className="py-2.5 px-4 font-bold text-slate-400">{idx + 1}</td>
                              <td className="py-2.5 px-4 font-bold text-white">
                                {fp.nombre}{" "}
                                {fp.eliminadoPorW && (
                                  <span className="ml-1 px-2 py-0.5 rounded bg-red-600 text-white text-[9px] font-black">
                                    ELIMINADO POR W
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono text-amber-300">{fp.amarillas}</td>
                              {torneo.configuracionDeportiva?.modalidadFutbol !== "futbol_11" && <td className="py-2.5 px-3 text-center font-mono text-cyan-300">{fp.azules}</td>}
                              <td className="py-2.5 px-3 text-center font-mono text-red-400">{fp.rojas}</td>
                              <td className="py-2.5 px-3 text-center font-mono text-slate-300">{fp.derrotasW}</td>
                              <td className="py-2.5 px-4 text-right font-mono font-black text-emerald-400">
                                {fp.puntosNegativos}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
        </div>
      );
    })()}

      {/* PESTAÑA 4: CARTELERA INFORMATIVA CON IMÁGENES Y FLYERS */}
            {!esVistaDelegadoAislada && tab === "noticias" && (
              <div className="space-y-4">
                {isAdmin && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!nuevoComunicado.titulo) return;
                      const item = { id: `com_${Date.now()}`, ...nuevoComunicado, destacado: true };
                      guardarTorneo({ ...torneo, comunicados: [item, ...(torneo.comunicados || [])] });
                      setNuevoComunicado({
                        categoria: "Fecha Especial",
                        titulo: "",
                        descripcion: "",
                        fechaEvento: "",
                        imagenUrl: ""
                      });
                    }}
                    className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3"
                  >
                    <h3 className="text-xs font-black uppercase text-emerald-400">
                      + Publicar Flyer, Imagen, Fecha Especial o Comunicado Oficial
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={nuevoComunicado.categoria}
                        onChange={(e) => setNuevoComunicado({ ...nuevoComunicado, categoria: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      >
                        <option value="Flyer Oficial">Flyer / Afiche Oficial</option>
                        <option value="Fecha Especial">Fecha Especial</option>
                        <option value="Evento">Evento / Inauguración</option>
                        <option value="Premiación">Premiación</option>
                        <option value="Reglamento">Aviso / Reglamento</option>
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="Título del flyer o comunicado"
                        value={nuevoComunicado.titulo}
                        onChange={(e) => setNuevoComunicado({ ...nuevoComunicado, titulo: e.target.value.slice(0, 45) })}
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
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950 border border-dashed border-slate-700 text-xs text-slate-200 cursor-pointer hover:border-emerald-500">
                        <Upload className="w-4 h-4 text-emerald-400"/>
                        {uploading
                          ? "Subiendo flyer..."
                          : nuevoComunicado.imagenUrl
                            ? "Flyer / Imagen cargada ✓"
                            : "Adjuntar Imagen o Flyer"}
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
                                `torneosts/${slugActivo}/flyers`,
                                "banner"
                              );
                              setNuevoComunicado({ ...nuevoComunicado, imagenUrl: url });
                            } finally {
                              setUploading(false);
                            }
                          }}
                        />
                      </label>
                      <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">
                        Publicar en Cartelera
                      </button>
                    </div>
                  </form>
                )}

                {(torneo.comunicados || []).map((com) => (
                  <div key={com.id} className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
                    {com.imagenUrl && (
                      <a href={com.imagenUrl} target="_blank" rel="noreferrer" className="block bg-slate-950">
                        <img
                          src={com.imagenUrl}
                          alt={com.titulo}
                          className="w-full max-h-[520px] object-contain mx-auto"
                        />
                      </a>
                    )}
                    <div className="p-5 flex items-start justify-between gap-3">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 text-[10px] font-black uppercase">
                          {com.categoria} {com.fechaEvento ? `· ${com.fechaEvento}` : ""}
                        </span>
                        <h4 className="text-base font-extrabold text-white mt-2">{com.titulo}</h4>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed whitespace-pre-line">{com.descripcion}</p>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            guardarTorneo({
                              ...torneo,
                              comunicados: (torneo.comunicados || []).filter((x) => x.id !== com.id)
                            })
                          }
                          className="p-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 shrink-0"
                        >
                          <Trash2 className="w-4 h-4"/>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* PESTAÑA 5: TESORERÍA PRO */}
            {!esVistaDelegadoAislada && tab === "tesoreria" && isAdmin && (() => {
              const cobroTarjetas = torneo.reglasJuego?.cobroTarjetasHabilitado ?? true;
              const tarifas = {
                valorInscripcion: Number(torneo.reglasJuego?.tarifasTesoreria?.valorInscripcion ?? 350000),
                valorArbitraje: Number(torneo.reglasJuego?.tarifasTesoreria?.valorArbitraje ?? 70000),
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

              const partidosJugados = (torneo.partidos || []).filter((p) => p.estado === "jugado");

              const estadosCuenta = (torneo.equipos || []).map((eq) => {
                const movsEq = movimientos.filter((m) => m.equipoId === eq.id);
                const inscripcionPactada = Number(eq.valorInscripcionEquipo ?? tarifas.valorInscripcion);
                const anticiposInsc =
                  Number(eq.abonoInscripcion || 0) +
                  movsEq
                    .filter((m) => m.tipo === "ingreso" && m.concepto === "anticipo_inscripcion")
                    .reduce((s, m) => s + Number(m.monto || 0), 0);

                // Cuenta automáticamente los partidos ya jugados por este equipo
                const cantPartidosJugados = partidosJugados.filter(
                  (p) => p.localId === eq.id || p.visitanteId === eq.id
                ).length;
                const arbitrajeAutoPartidos = cantPartidosJugados * tarifas.valorArbitraje;

                const cargosArbitrajeManual = movsEq
                  .filter((m) => m.tipo === "cargo" && m.concepto === "cargo_arbitraje")
                  .reduce((s, m) => s + Number(m.monto || 0), 0);

                const totalArbitrajeCausado = arbitrajeAutoPartidos + cargosArbitrajeManual;

                const pagosArbitraje = movsEq
                  .filter((m) => m.tipo === "ingreso" && m.concepto === "pago_arbitraje")
                  .reduce((s, m) => s + Number(m.monto || 0), 0);

                // Suma automática de tarjetas registradas en partidos jugados + cargos manuales extra
      let tarjetasAutoPartidosMonto = 0;
      if (cobroTarjetas) {
        partidosJugados.forEach((p) => {
          (p.eventos || []).forEach((ev) => {
            if (ev.equipoId === eq.id) {
              if (ev.tipo === "amarilla") tarjetasAutoPartidosMonto += tarifas.multaAmarilla;
              else if (ev.tipo === "azul" && torneo.configuracionDeportiva?.modalidadFutbol !== "futbol_11") tarjetasAutoPartidosMonto += tarifas.multaAzul;
              else if (ev.tipo === "roja") tarjetasAutoPartidosMonto += tarifas.multaRoja;
            }
          });
        });
      }

      const cargosTarjetasManual = cobroTarjetas
        ? movsEq
            .filter((m) => m.tipo === "cargo" && m.concepto.startsWith("tarjeta_"))
            .reduce((s, m) => s + Number(m.monto || 0), 0)
        : 0;

      const cargosTarjetas = cobroTarjetas ? tarjetasAutoPartidosMonto + cargosTarjetasManual : 0;

      const pagosTarjetas = cobroTarjetas
        ? movsEq
            .filter((m) => m.tipo === "ingreso" && m.concepto === "pago_multa_tarjeta")
            .reduce((s, m) => s + Number(m.monto || 0), 0)
        : 0;

      const saldoInscripcion = Math.max(0, inscripcionPactada - anticiposInsc);
                const saldoArbitraje = Math.max(0, totalArbitrajeCausado - pagosArbitraje);
                const saldoTarjetas = cobroTarjetas ? Math.max(0, cargosTarjetas - pagosTarjetas) : 0;
                const cargosAdmin = movsEq
                  .filter((m) => m.tipo === "cargo" && m.concepto === "multa_administrativa")
                  .reduce((s, m) => s + Number(m.monto || 0), 0);
                const pagosAdmin = movsEq
                  .filter((m) => m.tipo === "ingreso" && m.concepto === "pago_multa_administrativa")
                  .reduce((s, m) => s + Number(m.monto || 0), 0);
                const saldoAdmin = Math.max(0, cargosAdmin - pagosAdmin);
                const saldoTotal = saldoInscripcion + saldoArbitraje + saldoTarjetas + saldoAdmin;
                const totalPagadoEquipo = anticiposInsc + pagosArbitraje + pagosTarjetas + pagosAdmin;

                return {
                  ...eq,
                  inscripcionPactada,
                  anticiposInsc,
                  cantPartidosJugados,
                  totalArbitrajeCausado,
                  pagosArbitraje,
                  cargosTarjetas,
                  pagosTarjetas,
                  saldoInscripcion,
                  saldoArbitraje,
                  saldoTarjetas,
                  saldoTotal,
                  totalPagadoEquipo
                };
              });

              const enviarEstadoCuentaWhatsapp = (eq) => {
                const fechaHoy = new Date().toLocaleDateString("es-CO");
                let msg = `🏆 *${torneo.identidad?.nombreTorneo}*\n`;
                msg += `📋 *ESTADO DE CUENTA A LA FECHA (${fechaHoy})*\n`;
                msg += `⚽ Equipo: *${eq.nombre}* (Grupo ${eq.grupo})\n`;
                if (eq.delegado) msg += `👤 Delegado / Patrocinador: ${eq.delegado}\n`;
                msg += `\n1️⃣ *INSCRIPCIÓN:*\n`;
                msg += `   • Valor Torneo: $${eq.inscripcionPactada.toLocaleString()}\n`;
                msg += `   • Abonado: $${eq.anticiposInsc.toLocaleString()}\n`;
                msg += `   • Saldo Inscripción: *$${eq.saldoInscripcion.toLocaleString()}*\n`;
                msg += `\n2️⃣ *ARBITRAJES (${eq.cantPartidosJugados} partido(s) jugado(s)):*\n`;
                msg += `   • Total Causado: $${eq.totalArbitrajeCausado.toLocaleString()}\n`;
                msg += `   • Pagado: $${eq.pagosArbitraje.toLocaleString()}\n`;
                msg += `   • Saldo Arbitrajes: *$${eq.saldoArbitraje.toLocaleString()}*\n`;
                if (cobroTarjetas) {
                  msg += `\n3️⃣ *MULTAS POR TARJETAS:*\n`;
                  msg += `   • Total Multas: $${eq.cargosTarjetas.toLocaleString()}\n`;
                  msg += `   • Pagado: $${eq.pagosTarjetas.toLocaleString()}\n`;
                  msg += `   • Saldo Tarjetas: *$${eq.saldoTarjetas.toLocaleString()}*\n`;
                }
                msg += `\n💰 *TOTAL SALDO PENDIENTE A PAGAR: $${eq.saldoTotal.toLocaleString()}*\n`;
                msg += `\nMedios de pago: Efectivo, Nequi, Bre-B o Daviplata.\n📲 Consulta resultados en vivo: https://torneo.live/?torneo=${slugActivo}`;

                const telLimpio = (eq.telefono || "").replace(/\D/g, "");
                if (telLimpio.length >= 10) {
                  const prefijo = telLimpio.startsWith("57") ? telLimpio : `57${telLimpio}`;
                  window.open(`https://wa.me/${prefijo}?text=${encodeURIComponent(msg)}`, "_blank");
                } else {
                  navigator.clipboard?.writeText(msg);
                  alert(
                    `El equipo "${eq.nombre}" aún no tiene celular de delegado registrado.\n\n✓ El estado de cuenta discriminado se copió al portapapeles para que lo pegues directamente en WhatsApp.`
                  );
                }
              };

              const totalRecaudadoGlobal = estadosCuenta.reduce((s, e) => s + e.totalPagadoEquipo, 0);
              const totalPendienteGlobal = estadosCuenta.reduce((s, e) => s + e.saldoTotal, 0);

              const actualizarTarifa = (campo, valor) => {
                editarBorradorTorneo({
                  ...torneo,
                  reglasJuego: {
                    ...torneo.reglasJuego,
                    tarifasTesoreria: { ...tarifas, [campo]: Number(valor) || 0 }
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
                guardarTorneo({ ...torneo, movimientosTesoreria: [nuevoMov, ...movimientos] });
              };

              const handleRegistrarIngreso = (e) => {
                e.preventDefault();
                if (!movimientoTesoreriaForm.equipoId || !Number(movimientoTesoreriaForm.monto)) return;
                const esCargoAdmin = movimientoTesoreriaForm.concepto === "multa_administrativa";
                const nuevoMov = {
                  id: `mov_${Date.now()}`,
                  equipoId: movimientoTesoreriaForm.equipoId,
                  tipo: esCargoAdmin ? "cargo" : "ingreso",
                  concepto: movimientoTesoreriaForm.concepto,
                  monto: Number(movimientoTesoreriaForm.monto),
                  medioPago: esCargoAdmin ? "Cargo Administrativo" : movimientoTesoreriaForm.medioPago,
                  nota: movimientoTesoreriaForm.nota.trim(),
                  fecha: new Date().toISOString()
                };
                guardarTorneo({ ...torneo, movimientosTesoreria: [nuevoMov, ...movimientos] });
                setMovimientoTesoreriaForm({ ...movimientoTesoreriaForm, monto: "", nota: "" });
              };

              return (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-4">
                      <span className="text-[11px] font-bold uppercase text-slate-400">Total Recaudado en Caja</span>
                      <p className="text-2xl font-black text-emerald-400 mt-1">${totalRecaudadoGlobal.toLocaleString()}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-900 border border-amber-500/30 p-4">
                      <span className="text-[11px] font-bold uppercase text-slate-400">Saldos Pendientes</span>
                      <p className="text-2xl font-black text-amber-400 mt-1">${totalPendienteGlobal.toLocaleString()}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-1">
                      <span className="text-[11px] font-bold uppercase text-slate-400">Desglose por Medio</span>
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

                  <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-black text-white text-sm">Tarifas del Torneo y Cobro de Tarjetas</h3>
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-black text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cobroTarjetas}
                          onChange={(e) =>
                            editarBorradorTorneo({
                              ...torneo,
                              reglasJuego: { ...torneo.reglasJuego, cobroTarjetasHabilitado: e.target.checked }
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
                      {torneo.configuracionDeportiva?.modalidadFutbol !== "futbol_11" && (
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
)}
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
                        <option value="multa_administrativa">+ Cargo / Multa Administrativa (Deuda)</option>
                        <option value="pago_multa_administrativa">Pago Multa Administrativa</option>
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
                      placeholder="Nota opcional (ej. Abono Fecha 2, comprobante...)"
                      value={movimientoTesoreriaForm.nota}
                      onChange={(e) => setMovimientoTesoreriaForm({ ...movimientoTesoreriaForm, nota: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </form>

                  {(() => {
                    const eqTesSel = equipoTesoreriaId
                      ? estadosCuenta.find((e) => e.id === equipoTesoreriaId)
                      : null;

                    if (eqTesSel) {
                      const movsEqSel = movimientos.filter((m) => m.equipoId === eqTesSel.id);
                      return (
                        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setEquipoTesoreriaId(null)}
                                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-black text-white inline-flex items-center gap-1.5"
                              >
                                <ArrowLeft className="w-4 h-4" /> Volver a Estado de Cuenta
                              </button>
                              <div>
                                <h3 className="font-black text-white text-sm">
                                  Movimientos de {eqTesSel.nombre}
                                </h3>
                                <p className="text-[11px] text-slate-400">
                                  {movsEqSel.length} movimiento(s) registrado(s) en caja
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5 text-xs">
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono font-bold">
                                Pagado: ${Number(eqTesSel.totalPagadoEquipo || 0).toLocaleString()}
                              </span>
                              <span
                                className={`px-2.5 py-1 rounded-lg border font-mono font-black ${
                                  eqTesSel.saldoTotal > 0
                                    ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                                    : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                                }`}
                              >
                                Saldo: ${Number(eqTesSel.saldoTotal || 0).toLocaleString()}
                              </span>
                              <button
                                type="button"
                                onClick={() => enviarEstadoCuentaWhatsapp(eqTesSel)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[11px] font-black text-slate-950 inline-flex items-center gap-1"
                              >
                                <MessageCircle className="w-3 h-3" /> WhatsApp Cuenta
                              </button>
                            </div>
                          </div>

                          {movsEqSel.length === 0 ? (
                            <p className="text-xs text-slate-500 py-3">
                              Este equipo aún no tiene movimientos registrados en caja.
                            </p>
                          ) : (
                            <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
                              {movsEqSel.map((m) => (
                                <div
                                  key={m.id}
                                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 border-b border-slate-800/80"
                                >
                                  <div>
                                    <span className="font-bold text-white capitalize">
                                      {m.concepto.replace(/_/g, " ")}
                                    </span>
                                    {m.nota && (
                                      <span className="text-slate-400"> · {m.nota}</span>
                                    )}
                                    {m.fecha && (
                                      <span className="block text-[10px] text-slate-500 mt-0.5">
                                        {new Date(m.fecha).toLocaleDateString("es-CO", {
                                          year: "numeric",
                                          month: "short",
                                          day: "numeric"
                                        })}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2">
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
                                    <button
                                      type="button"
                                      onClick={() => setEditMovModal({ ...m })}
                                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-cyan-300"
                                    >
                                      Editar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        guardarTorneo({
                                          ...torneo,
                                          movimientosTesoreria: movimientos.filter((x) => x.id !== m.id)
                                        })
                                      }
                                      className="p-1 rounded-lg bg-red-500/10 text-red-400"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
                    <h3 className="font-black text-white text-sm mb-4">Estado de Cuenta por Equipo</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="text-slate-400 border-b border-slate-800">
                          <tr>
                            <th className="py-2">Equipo</th>
                            <th className="py-2">Anticipos Insc.</th>
                            <th className="py-2">Saldo Insc.</th>
                            <th className="py-2">Saldo Arbitraje (Auto PJ)</th>
                            {cobroTarjetas && <th className="py-2">Saldo Tarjetas</th>}
                            <th className="py-2">Saldo Total</th>
                            <th className="py-2">Acciones / Cuenta</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {estadosCuenta.map((eq) => (
                            <tr key={eq.id}>
                              <td className="py-3 font-bold text-white">
                                {eq.nombre}
                                <span className="block text-[10px] text-slate-400 font-normal">
                                  {eq.cantPartidosJugados} PJ jugados
                                </span>
                              </td>
                              <td className="py-3 font-mono text-emerald-400">${eq.anticiposInsc.toLocaleString()}</td>
                              <td className="py-3 font-mono text-slate-300">${eq.saldoInscripcion.toLocaleString()}</td>
                              <td className="py-3 font-mono text-slate-300">
                                ${eq.saldoArbitraje.toLocaleString()}
                                <span className="block text-[10px] text-slate-500">
                                  Causado: ${eq.totalArbitrajeCausado.toLocaleString()}
                                </span>
                              </td>
                              {cobroTarjetas && (
                                <td className="py-3 font-mono text-slate-300">${eq.saldoTarjetas.toLocaleString()}</td>
                              )}
                              <td className="py-3 font-mono font-black">
                                <span className={eq.saldoTotal > 0 ? "text-amber-400" : "text-emerald-400"}>
                                  ${eq.saldoTotal.toLocaleString()}
                                </span>
                              </td>
                              <td className="py-3">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setEquipoTesoreriaId(eq.id)}
                                    className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/30 text-[11px] font-black text-cyan-300 inline-flex items-center gap-1"
                                  >
                                    Ver Movimientos ({movimientos.filter((m) => m.equipoId === eq.id).length})
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => enviarEstadoCuentaWhatsapp(eq)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[11px] font-black text-slate-950 inline-flex items-center gap-1"
                                  >
                                    <MessageCircle className="w-3 h-3" /> WhatsApp Cuenta
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                    );
                  })()}
                </div>
              );
            })()}

            {/* PESTAÑA 6: CONFIGURACIÓN DEL TORNEO (NOMBRE BLOQUEADO PARA ORGANIZADORES Y EXCEPCIONES DE EDAD MÍNIMA) */}
            {!esVistaDelegadoAislada && tab === "ajustes" && isAdmin && (
              <div className="space-y-6">
                {/* MÓDULO COMPLEMENTARIO: MODO PLANILLERO / ÁRBITRO EN CANCHA */}
            {tieneModuloPlanillero && (
              <div className="rounded-2xl bg-slate-900 border border-cyan-500/40 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-black text-cyan-300 text-sm uppercase tracking-wide">
                      📋 Modo Planillero / Árbitro en Cancha
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Comparte este enlace y PIN con tu árbitro o planillero para que cargue goles y tarjetas sin ver la tesorería ni la configuración.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-black">
                    Complemento Activo
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] text-slate-400 font-bold mb-1">PIN de Planillero (4-6 dígitos)</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={torneo.identidad?.pinPlanillero || "4580"}
                      onChange={(e) =>
                        editarBorradorTorneo({
                          ...torneo,
                          identidad: { ...torneo.identidad, pinPlanillero: e.target.value.replace(/\D/g, "") }
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const urlPlanillero = `${window.location.origin}/?torneo=${slugActivo}&modo=planillero`;
                        navigator.clipboard?.writeText(urlPlanillero);
                        alert(`Enlace de Planillero copiado:\n${urlPlanillero}\nPIN: ${torneo.identidad?.pinPlanillero || "4580"}`);
                      }}
                      className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs transition"
                    >
                      🔗 Copiar Enlace de Planillero
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-black text-white text-sm">
                        Estructura, Categoría, Excepciones de Edad y Sorteo Automático
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {bloquearEstructuraPorInicio
                          ? "🔒 El torneo ya tiene partidos jugados: la división de grupos y fases está bloqueada."
                          : "🔓 Edición habilitada: configura grupos, fases, excepciones de edad y ejecuta el sorteo."}
                      </p>
                    </div>
                    {!bloquearEstructuraPorInicio && (
                      <button
                        type="button"
                        onClick={handleEjecutarSorteoAutomatico}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
                      >
                        <Shuffle className="w-4 h-4" /> Sortear y Asignar Grupos Automáticamente
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">{esTorneoDemo ? "Nombre del Torneo (Editable en Demo 🔓)" : "Nombre del Torneo (Bloqueado 🔒)"}</label>
                      <input
                        type="text"
                        disabled={!masterAuthenticated && !esTorneoDemo}
                        value={torneo.identidad?.nombreTorneo || ""}
                        onChange={(e) =>
                          editarBorradorTorneo({
                            ...torneo,
                            identidad: { ...torneo.identidad, nombreTorneo: e.target.value }
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 disabled:opacity-70"
                      />
                    </div>

                <div>
                  <label className="block text-slate-400 mb-1">Modalidad de Fútbol</label>
                  <select
                    value={torneo.configuracionDeportiva?.modalidadFutbol || "banquitas"}
                    onChange={(e) =>
                      editarBorradorTorneo({
                        ...torneo,
                        configuracionDeportiva: {
                          ...torneo.configuracionDeportiva,
                          modalidadFutbol: e.target.value
                        }
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-bold"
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
                      <label className="block text-slate-400 mb-1">Categoría Oficial</label>
                      <select
                        value={categoriaActual}
                        onChange={(e) =>
                          editarBorradorTorneo({
                            ...torneo,
                            configuracionDeportiva: {
                              ...torneo.configuracionDeportiva,
                              categoria: e.target.value
                            }
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-300 font-bold"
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
                      <label className="block text-slate-400 mb-1">Número de Grupos</label>
                      <select
                        disabled={bloquearEstructuraPorInicio}
                        value={numGruposConfig}
                        onChange={(e) =>
                          editarBorradorTorneo({
                            ...torneo,
                            configuracionDeportiva: {
                              ...torneo.configuracionDeportiva,
                              numeroGrupos: Number(e.target.value)
                            }
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white disabled:opacity-50"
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
                      <label className="block text-slate-400 mb-1">Fases del Torneo</label>
                      <select
                        disabled={bloquearEstructuraPorInicio}
                        value={torneo.configuracionDeportiva?.fasesTorneo || "grupos_y_llaves_ida_vuelta"}
                        onChange={(e) =>
                          editarBorradorTorneo({
                            ...torneo,
                            configuracionDeportiva: {
                              ...torneo.configuracionDeportiva,
                              fasesTorneo: e.target.value
                            }
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white disabled:opacity-50"
                      >
                        <option value="grupos_y_eliminacion_directa">Grupos + Eliminación Directa</option>
                        <option value="grupos_y_llaves_ida_vuelta">Grupos + Llaves Ida y Vuelta</option>
                        <option value="liga_todos_contra_todos">Liga (Tabla Única · Todos contra Todos)</option>
                        <option value="liga_partidos_aleatorios">Liga (Tabla Única · X Partidos Aleatorios)</option>
                    <option value="todos_contra_todos_final">Todos contra Todos + Gran Final</option>
                        <option value="eliminacion_directa_pura">Eliminación Directa Pura</option>
                      </select>
                    </div>

                    {(torneo.configuracionDeportiva?.fasesTorneo === "liga_partidos_aleatorios" ||
                      Number(torneo.configuracionDeportiva?.numeroEquiposObjetivo ?? 16) > 20) && (
                      <div>
                        <label className="block text-cyan-300 mb-1">
                          Partidos Aleatorios por Equipo (Liga &gt;20 eq.)
                        </label>
                        <input
                          type="number"
                          min={2}
                          max={30}
                          disabled={bloquearEstructuraPorInicio}
                          value={torneo.configuracionDeportiva?.partidosPorEquipoLiga ?? 10}
                          onChange={(e) =>
                            editarBorradorTorneo({
                              ...torneo,
                              configuracionDeportiva: {
                                ...torneo.configuracionDeportiva,
                                partidosPorEquipoLiga: Number(e.target.value) || 10
                              }
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-cyan-500/40 text-cyan-300 font-mono font-bold disabled:opacity-50"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-slate-400 mb-1">Número de Equipos Torneo</label>
                      <input
                        type="number"
                        min={2}
                        max={torneo.suscripcion?.maxEquiposPorTorneo || 64}
                        disabled={bloquearEstructuraPorInicio}
                        value={torneo.configuracionDeportiva?.numeroEquiposObjetivo ?? 16}
                        onChange={(e) =>
                          editarBorradorTorneo({
                            ...torneo,
                            configuracionDeportiva: {
                              ...torneo.configuracionDeportiva,
                              numeroEquiposObjetivo: Number(e.target.value)
                            }
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Máx. Jugadores por Equipo</label>
                      <input
                        type="number"
                        min={5}
                        max={30}
                        value={maxJugadoresEquipo}
                        onChange={(e) =>
                          editarBorradorTorneo({
                            ...torneo,
                            configuracionDeportiva: {
                              ...torneo.configuracionDeportiva,
                              maxJugadoresPorEquipo: Number(e.target.value) || 12
                            }
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">PIN Secreto del Organizador</label>
                      <input
                        type="text"
                        value={torneo.pinAdmin || "2026"}
                        onChange={(e) => editarBorradorTorneo({ ...torneo, pinAdmin: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Puntos Victoria / Empate / Extra</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="number"
                          value={torneo.reglasJuego?.puntosVictoria ?? 3}
                          onChange={(e) =>
                            editarBorradorTorneo({
                              ...torneo,
                              reglasJuego: { ...torneo.reglasJuego, puntosVictoria: Number(e.target.value) }
                            })
                          }
                          className="w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                        />
                        <input
                          type="number"
                          value={torneo.reglasJuego?.puntosEmpate ?? 1}
                          onChange={(e) =>
                            editarBorradorTorneo({
                              ...torneo,
                              reglasJuego: { ...torneo.reglasJuego, puntosEmpate: Number(e.target.value) }
                            })
                          }
                          className="w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                        />
                        <input
                          type="number"
                          value={torneo.reglasJuego?.puntosExtraPenaltis ?? 1}
                          onChange={(e) =>
                            editarBorradorTorneo({
                              ...torneo,
                              reglasJuego: { ...torneo.reglasJuego, puntosExtraPenaltis: Number(e.target.value) }
                            })
                          }
                          className="w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Excepciones de Edad Mínima (Veteranos +35, Veteranos +40, Máster +45) */}
                                    {/* Personalización de Equipos por Grupo y Sorteo Aleatorio (cuando hay más de 1 grupo) */}
                  {numGruposConfig > 1 && (
                    <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/30 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-black text-emerald-300 uppercase">
                            Distribución y Cupos Personalizados por Grupo ({numGruposConfig} Grupos)
                          </h4>
                          <p className="text-[11px] text-slate-400">
                            Define cuántos equipos integran cada grupo y sortea aleatoriamente sus integrantes.
                          </p>
                        </div>
                        {!bloquearEstructuraPorInicio && (
                          <button
                            type="button"
                            onClick={() => {
                              const lista = [...(torneo.equipos || [])];
                              if (lista.length < 2) {
                                alert("Inscribe al menos 2 equipos para sortear.");
                                return;
                              }
                              for (let i = lista.length - 1; i > 0; i--) {
                                const j = Math.floor(Math.random() * (i + 1));
                                [lista[i], lista[j]] = [lista[j], lista[i]];
                              }
                              const cuposCfg = torneo.configuracionDeportiva?.equiposPorGrupo || {};
                              const asignados = [];
                              let cursor = 0;
                              gruposDisponibles.forEach((g) => {
                                const limite = Number(cuposCfg[g]) || Math.ceil(lista.length / gruposDisponibles.length);
                                for (let k = 0; k < limite && cursor < lista.length; k++) {
                                  asignados.push({ ...lista[cursor], grupo: g });
                                  cursor++;
                                }
                              });
                              while (cursor < lista.length) {
                                asignados.push({ ...lista[cursor], grupo: gruposDisponibles[cursor % gruposDisponibles.length] });
                                cursor++;
                              }
                              editarBorradorTorneo({ ...torneo, equipos: asignados });
                              alert("✓ Integrantes sorteados aleatoriamente según los cupos de cada grupo.");
                            }}
                            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center gap-1.5"
                          >
                            <Shuffle className="w-3.5 h-3.5" /> Sortear Integrantes de Cada Grupo
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {gruposDisponibles.map((g) => {
                          const asignadosActualmente = (torneo.equipos || []).filter((eq) => eq.grupo === g).length;
                          const valorCupo =
                            torneo.configuracionDeportiva?.equiposPorGrupo?.[g] ??
                            Math.ceil((torneo.equipos || []).length / gruposDisponibles.length);
                          return (
                            <div key={g} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-black text-white">Grupo {g}</span>
                                <span className="text-[10px] text-emerald-400 font-mono">{asignadosActualmente} asignados</span>
                              </div>
                              <label className="block text-[10px] text-slate-400">Máx. equipos en Grupo {g}:</label>
                              <input
                                type="number"
                                min={1}
                                max={32}
                                disabled={bloquearEstructuraPorInicio}
                                value={valorCupo}
                                onChange={(e) => {
                                  const val = Math.max(1, Number(e.target.value) || 1);
                                  const nuevosCupos = {
                                    ...(torneo.configuracionDeportiva?.equiposPorGrupo || {}),
                                    [g]: val
                                  };
                                  editarBorradorTorneo({
                                    ...torneo,
                                    configuracionDeportiva: {
                                      ...torneo.configuracionDeportiva,
                                      equiposPorGrupo: nuevosCupos
                                    }
                                  });
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono font-bold disabled:opacity-50"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                                    {/* Personalización de Cantidad de Fases y Clasificación por Ronda */}
                  <div className="p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/30 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                  <h4 className="font-black text-indigo-300 uppercase">
                    Fases del Campeonato y Reglas de Clasificación (Encadenadas e Ilimitadas)
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Agrega tantas fases como necesites. Cada etapa toma los clasificados de la anterior (o el total inscrito en Fase 1) y conserva repechaje y definición por sorteo.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-indigo-500/30 text-indigo-300 text-[11px] font-black">
                    {(torneo.configuracionDeportiva?.fasesConfig || []).length || 2} Fases Configuradas
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const actuales =
                        torneo.configuracionDeportiva?.fasesConfig &&
                        torneo.configuracionDeportiva.fasesConfig.length > 0
                          ? [...torneo.configuracionDeportiva.fasesConfig]
                          : [
                              {
                                numero: 1,
                                nombre: numGruposConfig === 1 ? "Fase 1 · Todos contra Todos" : "Fase 1 · Fase de Grupos",
                                tipo: numGruposConfig === 1 ? "todos_contra_todos" : "grupos_o_liga",
                                gruposFase: numGruposConfig,
                                clasificados: numGruposConfig === 1 ? (torneo.equipos?.length || numEquiposConfig || 16) : 4
                              },
                              {
                                numero: 2,
                                nombre: "Fase 2 · Ronda Final",
                                tipo: "eliminacion_directa",
                                gruposFase: 1,
                                clasificados: 1
                              }
                            ];
                      const nuevoNum = actuales.length + 1;
                      const nuevaFase = {
                        numero: nuevoNum,
                        nombre: `Fase ${nuevoNum} · Nueva Etapa`,
                        tipo: "eliminacion_directa",
                        gruposFase: 1,
                        clasificados: 1,
                        definicionCuadroImpar: "preguntar"
                      };
                      const actualizadas = [...actuales, nuevaFase].map((f, i) => ({ ...f, numero: i + 1 }));
                      editarBorradorTorneo({
                        ...torneo,
                        configuracionDeportiva: {
                          ...torneo.configuracionDeportiva,
                          cantidadFases: actualizadas.length,
                          fasesConfig: actualizadas
                        }
                      });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 shadow-lg shadow-indigo-500/20 transition"
                  >
                    + Agregar Fase
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {(() => {
                  const totalInscritosBase = (torneo.equipos || []).length || Number(numEquiposConfig || 16);
                  const fasesLista =
                    torneo.configuracionDeportiva?.fasesConfig &&
                    torneo.configuracionDeportiva.fasesConfig.length > 0
                      ? torneo.configuracionDeportiva.fasesConfig
                      : [
                          {
                            numero: 1,
                            nombre: numGruposConfig === 1 ? "Todos contra Todos" : "Fase de Grupos",
                            tipo: numGruposConfig === 1 ? "todos_contra_todos" : "grupos_o_liga",
                            gruposFase: numGruposConfig,
                            clasificados: numGruposConfig === 1 ? totalInscritosBase : 4
                          },
                          {
                            numero: 2,
                            nombre: "Ronda Final / Eliminación",
                            tipo: "eliminacion_directa",
                            gruposFase: 1,
                            clasificados: 1
                          }
                        ];

                  let equiposDisponibles = totalInscritosBase;
                  const fasesConCupos = fasesLista.map((fItem, idx) => {
                    const entran = equiposDisponibles;
                    const esUltima = idx === fasesLista.length - 1;
                    const usaGrupos = fItem.tipo === "grupos_o_liga" || fItem.tipo === "cuadrangulares";
                    const cantGruposEstaFase = usaGrupos
                      ? Math.max(2, Number(fItem.gruposFase ?? (idx === 0 ? numGruposConfig : 2)))
                      : 1;
                    const rawClasif = Math.max(1, Number(fItem.clasificados || 1));
                    const totalAvanzan = esUltima
                      ? 1
                      : usaGrupos
                      ? Math.min(entran, rawClasif * cantGruposEstaFase)
                      : Math.min(entran, rawClasif);
                    const eliminados = esUltima ? Math.max(0, entran - 1) : Math.max(0, entran - totalAvanzan);
                    equiposDisponibles = totalAvanzan;
                    return {
                      ...fItem,
                      _entran: entran,
                      _usaGrupos: usaGrupos,
                      _cantGrupos: cantGruposEstaFase,
                      _totalAvanzan: totalAvanzan,
                      _eliminados: eliminados,
                      _esUltima: esUltima
                    };
                  });

                  return fasesConCupos.map((fItem, idx) => {
                    const esUltimaFase = fItem._esUltima;
                    const nombreFaseLower = (fItem.nombre || "").toLowerCase();
                    const faseEnJuego =
                      idx === 0
                        ? false
                        : (torneo.partidos || []).some((p) => {
                            const r = (p.ronda || p.jornada || "").toLowerCase();
                            return (
                              (nombreFaseLower && r.includes(nombreFaseLower)) ||
                              (fItem.tipo !== "grupos_o_liga" &&
                                fItem.tipo !== "todos_contra_todos" &&
                                (p.grupo || "").toLowerCase() === "eliminatoria" &&
                                p.golesLocal !== null &&
                                p.golesLocal !== undefined)
                            );
                          });

                    const actualizarFase = (campo, valor) => {
                      const copia = fasesLista.map((x, i) => (i === idx ? { ...x, [campo]: valor } : x));
                      editarBorradorTorneo({
                        ...torneo,
                        configuracionDeportiva: {
                          ...torneo.configuracionDeportiva,
                          fasesConfig: copia
                        }
                      });
                    };

                    const eliminarFase = () => {
                      if (fasesLista.length <= 1) return;
                      const filtradas = fasesLista
                        .filter((_, i) => i !== idx)
                        .map((x, i) => ({ ...x, numero: i + 1 }));
                      editarBorradorTorneo({
                        ...torneo,
                        configuracionDeportiva: {
                          ...torneo.configuracionDeportiva,
                          cantidadFases: filtradas.length,
                          fasesConfig: filtradas
                        }
                      });
                    };

                    const avanzarClasificadosASiguienteFase = () => {
                      const sigFase = fasesConCupos[idx + 1];
                      if (!sigFase) return;
                      const gruposActuales = Object.keys(tablaPosiciones || {});
                      let clasificadosIds = [];
                      if (fItem._usaGrupos && gruposActuales.length > 1) {
                        const porGrupo = Math.max(1, Number(fItem.clasificados || 2));
                        gruposActuales.forEach((gKey) => {
                          const topG = (tablaPosiciones[gKey] || []).slice(0, porGrupo).map((row) => row.id);
                          clasificadosIds.push(...topG);
                        });
                      } else {
                        const general = tablaPosiciones["General"] || Object.values(tablaPosiciones || {}).flat();
                        clasificadosIds = general.slice(0, fItem._totalAvanzan).map((row) => row.id);
                      }

                      if (clasificadosIds.length < 2) {
                        alert("Aún no hay suficientes equipos clasificados en la tabla para avanzar.");
                        return;
                      }

                      if (
                        !confirm(
                          `¿Avanzar los ${clasificadosIds.length} equipos clasificados de "${fItem.nombre}" hacia "${sigFase.nombre}"?`
                        )
                      ) {
                        return;
                      }

                      if (sigFase._usaGrupos) {
                        const letras = ["A", "B", "C", "D", "E", "F", "G", "H"].slice(0, sigFase._cantGrupos);
                        const nuevosEquipos = (torneo.equipos || []).map((eq) => {
                          const posClasif = clasificadosIds.indexOf(eq.id);
                          if (posClasif === -1) {
                            return { ...eq, eliminadoEnFase: fItem.nombre };
                          }
                          const rondaSerp = Math.floor(posClasif / letras.length);
                          const idxGrupo =
                            rondaSerp % 2 === 0
                              ? posClasif % letras.length
                              : letras.length - 1 - (posClasif % letras.length);
                          return {
                            ...eq,
                            grupo: letras[idxGrupo],
                            eliminadoEnFase: null
                          };
                        });
                        guardarTorneo({
                          ...torneo,
                          equipos: nuevosEquipos,
                          configuracionDeportiva: {
                            ...torneo.configuracionDeportiva,
                            numeroGrupos: letras.length,
                            etapaActualIndex: idx + 1
                          }
                        });
                        alert(
                          `✓ ${clasificadosIds.length} equipos sembrados automáticamente en ${letras.length} grupos para "${sigFase.nombre}".`
                        );
                      } else {
                        guardarTorneo({
                          ...torneo,
                          configuracionDeportiva: {
                            ...torneo.configuracionDeportiva,
                            etapaActualIndex: idx + 1
                          }
                        });
                        alert(
                          `✓ ${clasificadosIds.length} equipos clasificados listos para generar llaves en "${sigFase.nombre}".`
                        );
                      }
                    };

                    return (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                          <div className="flex flex-wrap items-center gap-2 text-[10px] font-black">
                            <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                              FASE {idx + 1}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-900 text-slate-300 border border-slate-700">
                              Entran: {fItem._entran} eq.
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              {esUltimaFase ? "Define Campeón (1)" : `Clasifican: ${fItem._totalAvanzan} eq.`}
                            </span>
                            {!esUltimaFase && (
                              <span
                                className={`px-2 py-0.5 rounded-md border ${
                                  fItem._eliminados === 0
                                    ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/30"
                                    : "bg-rose-500/15 text-rose-300 border-rose-500/30"
                                }`}
                              >
                                {fItem._eliminados === 0
                                  ? "Sin eliminados (Pasan todos)"
                                  : `Eliminados: ${fItem._eliminados} eq.`}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {!esUltimaFase && (
                              <button
                                type="button"
                                onClick={avanzarClasificadosASiguienteFase}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-[10px] font-black transition"
                              >
                                Avanzar Clasificados → Fase {idx + 2}
                              </button>
                            )}
                            {fasesLista.length > 1 && !faseEnJuego && (
                              <button
                                type="button"
                                onClick={eliminarFase}
                                className="px-2 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/30 border border-red-500/30 text-red-300 text-[10px] font-bold transition"
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                          <div className="sm:col-span-4">
                            <label className="block text-[10px] text-indigo-400 font-bold mb-1">
                              Nombre de Etapa {faseEnJuego ? "🔒 (En juego)" : "✏️ (Editable)"}
                            </label>
                            <input
                              type="text"
                              disabled={faseEnJuego}
                              value={fItem.nombre}
                              onChange={(e) => actualizarFase("nombre", e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold text-xs disabled:opacity-50"
                            />
                          </div>

                          <div className="sm:col-span-4">
                            <label className="block text-[10px] text-slate-400 mb-1">Modalidad de Fase</label>
                            <select
                              disabled={faseEnJuego}
                              value={fItem.tipo}
                              onChange={(e) => actualizarFase("tipo", e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 text-xs disabled:opacity-50"
                            >
                              <option value="todos_contra_todos">Todos contra Todos (Tabla Única)</option>
                              <option value="grupos_o_liga">Por Grupos (Todos contra Todos)</option>
                              <option value="repechaje">Repechaje / Play-In</option>
                              <option value="eliminacion_directa">Eliminación Directa (Partido Único)</option>
                              <option value="llaves_ida_vuelta">Llaves Ida y Vuelta</option>
                              <option value="cuadrangulares">Cuadrangulares / Triangular</option>
                            </select>
                          </div>

                          {fItem._usaGrupos && (
                            <div className="sm:col-span-2">
                              <label className="block text-[10px] text-cyan-300 font-bold mb-1">
                                Grupos (Fase {idx + 1})
                              </label>
                              <select
                                disabled={faseEnJuego}
                                value={fItem._cantGrupos}
                                onChange={(e) => actualizarFase("gruposFase", Number(e.target.value))}
                                className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/40 text-cyan-200 font-bold text-xs disabled:opacity-50"
                              >
                                {[2, 3, 4, 5, 6, 8].map((gNum) => (
                                  <option key={gNum} value={gNum}>
                                    {gNum} Grupos
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          <div className={fItem._usaGrupos ? "sm:col-span-2" : "sm:col-span-4"}>
                            {esUltimaFase ? (
                              <div className="py-1.5 text-center">
                                <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-black">
                                  🏆 Define Campeón
                                </span>
                              </div>
                            ) : (
                              <div>
                                <label className="block text-[10px] text-emerald-400 font-bold mb-1">
                                  {fItem._usaGrupos
                                    ? `Clasif. x Grupo (Tot: ${fItem._totalAvanzan})`
                                    : "Clasifican a sig. fase:"}
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  max={fItem._entran}
                                  disabled={faseEnJuego}
                                  value={fItem.clasificados}
                                  onChange={(e) =>
                                    actualizarFase("clasificados", Math.max(1, Number(e.target.value) || 1))
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-emerald-500/40 text-emerald-300 font-mono font-bold text-xs disabled:opacity-50"
                                />
                              </div>
                            )}
                          </div>
                        </div>

                        {(fItem.tipo === "eliminacion_directa" ||
                          fItem.tipo === "llaves_ida_vuelta" ||
                          fItem.tipo === "repechaje") && (
                          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 bg-amber-500/5 border border-amber-500/20 rounded-lg px-3 py-1.5">
                            <span className="text-[10px] text-amber-300 font-bold">
                              Si el cuadro queda impar ({fItem._entran} eq.) · Definición por Sorteo:
                            </span>
                            <select
                              disabled={faseEnJuego}
                              value={fItem.definicionCuadroImpar || "preguntar"}
                              onChange={(e) => actualizarFase("definicionCuadroImpar", e.target.value)}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-500/30 text-[11px] text-amber-200 disabled:opacity-50"
                            >
                              <option value="preguntar">Elegir al cerrar ronda</option>
                              <option value="sorteo_directo">Escenario 1: Sorteo directo (Pasa ganador)</option>
                              <option value="descarte_y_partido_extra">Escenario 2: Descarte sorteo + Partido Extra</option>
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  });
                })()}
                    </div>
                  </div>
                  {esCategoriaConEdadMinima && (
                    <div className="p-4 rounded-2xl bg-cyan-500/5 border border-cyan-500/30 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 font-black text-cyan-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(torneo.configuracionDeportiva?.permitirExcepcionesEdad)}
                            onChange={(e) =>
                              editarBorradorTorneo({
                                ...torneo,
                                configuracionDeportiva: {
                                  ...torneo.configuracionDeportiva,
                                  permitirExcepcionesEdad: e.target.checked
                                }
                              })
                            }
                          />
                          Habilitar excepciones de edad mínima en {categoriaTexto}
                        </label>
                      </div>

                      {torneo.configuracionDeportiva?.permitirExcepcionesEdad && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-slate-400 mb-1">
                              Cantidad de jugadores de excepción por equipo (ej. 2)
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              value={torneo.configuracionDeportiva?.cantidadExcepcionesEdad ?? 2}
                              onChange={(e) =>
                                editarBorradorTorneo({
                                  ...torneo,
                                  configuracionDeportiva: {
                                    ...torneo.configuracionDeportiva,
                                    cantidadExcepcionesEdad: Number(e.target.value) || 1
                                  }
                                })
                              }
                              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-400 mb-1">
                              Edad mínima permitida para la excepción (ej. 38 años en +40)
                            </label>
                            <input
                              type="number"
                              min={15}
                              max={60}
                              value={torneo.configuracionDeportiva?.edadMinimaExcepcion ?? 38}
                              onChange={(e) =>
                                editarBorradorTorneo({
                                  ...torneo,
                                  configuracionDeportiva: {
                                    ...torneo.configuracionDeportiva,
                                    edadMinimaExcepcion: Number(e.target.value) || 35
                                  }
                                })
                              }
                              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                {/* Checkboxes de reglas */}
                <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-200">
                  <label className="flex items-center gap-2 font-bold">
                    <input
                      type="checkbox"
                      checked={!!torneo.reglasJuego?.penaltisEnEmpate}
                      onChange={(e) =>
                        editarBorradorTorneo({
                          ...torneo,
                          reglasJuego: { ...torneo.reglasJuego, penaltisEnEmpate: e.target.checked }
                        })
                      }
                    />
                    Desempate por penaltis en fase regular
                  </label>
                  <label className="flex items-center gap-2 font-bold text-cyan-300">
                    <input
                      type="checkbox"
                      checked={torneo.reglasJuego?.modulosActivos?.carneDigitalQR !== false}
                      onChange={(e) =>
                        editarBorradorTorneo({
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
                  <label className="flex items-center gap-2 font-bold text-emerald-300">
                    <input
                      type="checkbox"
                      checked={torneo.inscripcionesAbiertas !== false}
                      onChange={(e) =>
                        editarBorradorTorneo({
                          ...torneo,
                          inscripcionesAbiertas: e.target.checked
                        })
                      }
                    />
                    Mostrar en directorio de Inscripciones Abiertas
                  </label>
                </div>
                </div>

              {/* Reglamento Disciplinario y Sanciones */}
          {(() => {
            const esFutbol11 = torneo.configuracionDeportiva?.modalidadFutbol === "futbol_11";
            const rd = {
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
              ...(torneo.reglasDisciplina || {})
            };
            const actualizarReglaDisc = (campo, valor) => {
              guardarTorneo({
                ...torneo,
                reglasDisciplina: {
                  ...rd,
                  [campo]: Math.max(0, Number(valor) || 0)
                }
              });
            };

            return (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-black text-white text-sm">
                      ⚖️ Reglamento Disciplinario, Tarjetas y Suspensiones
                    </h3>
                    <p className="text-xs text-slate-400">
                      Configura las fechas de suspensión automática y los puntos de castigo para el Ranking Fair Play.
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                      esFutbol11
                        ? "bg-slate-800 border-slate-700 text-slate-300"
                        : "bg-cyan-500/15 border-cyan-500/30 text-cyan-300"
                    }`}
                  >
                    {esFutbol11
                      ? "Modalidad Fútbol 11 · Tarjeta Azul deshabilitada"
                      : "Tarjeta Azul habilitada para esta modalidad"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">
                      🟨 Amarillas para suspensión
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={rd.amarillasParaSuspension}
                      onChange={(e) => actualizarReglaDisc("amarillasParaSuspension", e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-amber-300 font-bold mb-1">
                      🟨 Fechas sanción por amarillas
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={rd.fechasPorAmarillas}
                      onChange={(e) => actualizarReglaDisc("fechasPorAmarillas", e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                    />
                  </div>

                  {!esFutbol11 && (
                    <>
                      <div>
                        <label className="block text-cyan-300 font-bold mb-1">
                          🟦 Azules para suspensión
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={rd.azulesParaSuspension}
                          onChange={(e) => actualizarReglaDisc("azulesParaSuspension", e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-cyan-300 font-bold mb-1">
                          🟦 Fechas sanción por azules
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={rd.fechasPorAzules}
                          onChange={(e) => actualizarReglaDisc("fechasPorAzules", e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-rose-400 font-bold mb-1">
                      🟥 Fechas sanción Roja directa
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={rd.fechasPorRoja}
                      onChange={(e) => actualizarReglaDisc("fechasPorRoja", e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      🚫 Máx. derrotas por W (descalif.)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={rd.maxDerrotasW}
                      onChange={(e) => actualizarReglaDisc("maxDerrotasW", e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80">
                  <p className="text-[11px] font-bold text-slate-400 mb-2">
                    Puntos negativos para Ranking Juego Limpio (Fair Play):
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">Pts. Amarilla</label>
                      <input
                        type="number"
                        min={0}
                        value={rd.puntosAmarilla}
                        onChange={(e) => actualizarReglaDisc("puntosAmarilla", e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                      />
                    </div>
                    {!esFutbol11 && (
                      <div>
                        <label className="block text-slate-400 mb-1">Pts. Azul</label>
                        <input
                          type="number"
                          min={0}
                          value={rd.puntosAzul}
                          onChange={(e) => actualizarReglaDisc("puntosAzul", e.target.value)}
                          className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-slate-400 mb-1">Pts. Roja</label>
                      <input
                        type="number"
                        min={0}
                        value={rd.puntosRoja}
                        onChange={(e) => actualizarReglaDisc("puntosRoja", e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Pts. Derrota W</label>
                      <input
                        type="number"
                        min={0}
                        value={rd.puntosW}
                        onChange={(e) => actualizarReglaDisc("puntosW", e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Botón Guardar Configuración */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    guardarTorneo(torneo);
                    alert("Configuración del torneo guardada correctamente.");
                  }}
                  className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg"
                >
                  Guardar Configuración del Torneo
                </button>
              </div>
            </div>
            )}

        {/* PESTAÑA: MEDIOS Y PUBLICIDAD (SOLO ORGANIZADOR) */}
        {isAdmin && tab === "medios" && (
          <div className="space-y-6">
            {/* MÓDULO COMPLEMENTARIO: ESTUDIO PERSONALIZADOR DE PLACA GRÁFICA PRO */}
            {tieneModuloPlacasPro && (
              <EstudioPlacaGraficaPro
                torneo={torneo}
                partidosFiltrados={partidosFiltrados}
                teamMap={teamMap}
                slugActivo={slugActivo}
                guardarTorneo={guardarTorneo}
              />
            )}

            {/* MÓDULO COMPLEMENTARIO: PUBLICIDAD Y PATROCINADORES PROPIOS DEL TORNEO */}
            {(torneo.reglasJuego?.modulosActivos?.publicidadPropia === true ||
              torneo.reglasJuego?.modulosActivos?.publicidadPropiaHabilitada === true) && (
              <div className="rounded-2xl bg-slate-900 border border-emerald-500/40 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-black text-emerald-300 text-sm uppercase tracking-wide">
                      📢 Publicidad Propia y Patrocinadores del Torneo
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Sube los logos o banners de tus patrocinadores (PNG/JPG/WebP, 500×500 px). Se mostrarán en el banner interno de tu campeonato.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-black">
                    Complemento Activo
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <input
                    id="patNombreInput"
                    type="text"
                    placeholder="Nombre del Patrocinador *"
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <input
                    id="patEnlaceInput"
                    type="text"
                    placeholder="Enlace WhatsApp o Web (opcional)"
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer transition">
                    <Upload className="w-4 h-4" />
                    <span>Subir Logo / Banner</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        const nomEl = document.getElementById("patNombreInput");
                        const urlEl = document.getElementById("patEnlaceInput");
                        const nombrePat = (nomEl?.value || "").trim() || "Patrocinador Oficial";
                        const enlacePat = (urlEl?.value || "").trim();
                        if (!file) return;
                        try {
                          const logoUrl = await uploadMediaToCloudinary(file, "torneosts/patrocinadores", "patrocinador");
                          const actuales = torneo.identidad?.patrocinadores || [];
                          const nuevos = [...actuales, { nombre: nombrePat, logoUrl, enlaceUrl: enlacePat }];
                          await setDoc(
                            doc(db, "tournaments", slugActivo),
                            { identidad: { ...torneo.identidad, patrocinadores: nuevos } },
                            { merge: true }
                          );
                          if (nomEl) nomEl.value = "";
                          if (urlEl) urlEl.value = "";
                          alert("✓ Patrocinador publicado en el banner de tu campeonato.");
                        } catch (err) {
                          alert("Error al subir imagen: " + err.message);
                        }
                      }}
                    />
                  </label>
                </div>

                {(torneo.identidad?.patrocinadores || []).length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                    {(torneo.identidad?.patrocinadores || []).map((pat, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {pat.logoUrl ? (
                            <img
                              src={pat.logoUrl}
                              alt={pat.nombre}
                              className="w-11 h-11 rounded-lg object-contain bg-white/5 border border-slate-700 shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300 text-[10px] font-black shrink-0">
                              LOGO
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{pat.nombre}</p>
                            <p className="text-[10px] text-slate-400 truncate">{pat.enlaceUrl || "Enlace directo a tu WhatsApp"}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm(`¿Eliminar al patrocinador "${pat.nombre}"?`)) return;
                            const filtrados = (torneo.identidad?.patrocinadores || []).filter((_, i) => i !== idx);
                            await setDoc(
                              doc(db, "tournaments", slugActivo),
                              { identidad: { ...torneo.identidad, patrocinadores: filtrados } },
                              { merge: true }
                            );
                          }}
                          className="px-2 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 text-[10px] font-bold shrink-0"
                        >
                          Eliminar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Transmisión en Vivo */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
                <h3 className="font-black text-white text-sm">Transmisión en Vivo (YouTube / Facebook / Twitch / Kick)</h3>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-200">
                  <input
                    type="checkbox"
                    checked={!!torneo.transmisionEnVivo?.activa}
                    onChange={(e) =>
                      editarBorradorTorneo({
                        ...torneo,
                        transmisionEnVivo: { ...torneo.transmisionEnVivo, activa: e.target.checked }
                      })
                    }
                  />
                  Activar reproductor EN VIVO en la página del torneo y portada
                </label>
                <input
                  type="url"
                  placeholder="Pega aquí el enlace del video en vivo (https://youtube.com/...)"
                  value={torneo.transmisionEnVivo?.urlTransmision || ""}
                  onChange={(e) =>
                    editarBorradorTorneo({
                      ...torneo,
                      transmisionEnVivo: { ...torneo.transmisionEnVivo, urlTransmision: e.target.value }
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>

              {/* Redes Sociales del Organizador */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
                <h3 className="font-black text-white text-sm">Redes Sociales del Organizador</h3>
                <p className="text-xs text-slate-400">
                  Habilita las redes sociales que deseas mostrar en el torneo y configura sus enlaces.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/tu_torneo" },
                    { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/tu_torneo" },
                    { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@tu_torneo" },
                    { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@tu_torneo" },
                  ].map((red) => {
                    const redActual = torneo?.identidad?.redesSociales?.[red.key] || { activa: false, url: "" };
                    return (
                      <div key={red.key} className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
                        <label className="flex items-center justify-between text-xs font-bold text-slate-200 cursor-pointer">
                          <span>{red.label}</span>
                          <input
                            type="checkbox"
                            checked={Boolean(redActual.activa)}
                            onChange={(e) =>
                              editarBorradorTorneo({
                                ...torneo,
                                identidad: {
                                  ...(torneo.identidad || {}),
                                  redesSociales: {
                                    ...(torneo.identidad?.redesSociales || {}),
                                    [red.key]: {
                                      ...(torneo.identidad?.redesSociales?.[red.key] || { url: "" }),
                                      activa: e.target.checked,
                                    },
                                  },
                                },
                              })
                            }
                            className="accent-emerald-500 w-4 h-4"
                          />
                        </label>
                        <input
                          type="url"
                          placeholder={red.placeholder}
                          value={redActual.url || ""}
                          onChange={(e) =>
                            editarBorradorTorneo({
                              ...torneo,
                              identidad: {
                                ...(torneo.identidad || {}),
                                redesSociales: {
                                  ...(torneo.identidad?.redesSociales || {}),
                                  [red.key]: {
                                    ...(torneo.identidad?.redesSociales?.[red.key] || { activa: false }),
                                    url: e.target.value,
                                  },
                                },
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

            {/* Botón Guardar Medios y Redes */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  guardarTorneo(torneo);
                  alert("Medios, transmisión y redes guardados correctamente.");
                }}
                className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg"
              >
                Guardar Medios y Redes
              </button>
            </div>
          </div>
        )}
          </div>
        </div>
      </main>

      {/* Barra flotante de advertencia de cambios sin guardar */}
      {hayCambiosSinGuardar && isAdmin && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-xl rounded-2xl bg-amber-950/95 border border-amber-500/60 shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 backdrop-blur-md">
          <div className="text-xs text-amber-100">
            <span className="font-black text-amber-300 block">Tienes cambios sin guardar</span>
            <span>Guarda para aplicarlos en Firebase o descarta para revertir.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={descartarCambiosBorrador}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700"
            >
              Descartar
            </button>
            <button
              type="button"
              onClick={() => {
                guardarTorneo(torneo);
                alert("Cambios guardados correctamente.");
              }}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-lg"
            >
              Guardar Cambios
            </button>
          </div>
        </div>
      )}

      {/* Modal Carné Digital QR */}
      {carneJugadorModal && (
        <CarneDigitalModal
          torneo={torneo}
          slug={slugActivo}
          jugador={carneJugadorModal.jugador}
          equipo={carneJugadorModal.equipo}
          suspendidoInfo={carneJugadorModal.suspendidoInfo}
          onClose={() => setCarneJugadorModal(null)}
        />
      )}

      {/* Modal Carga Masiva de Jugadores */}
      {cargaMasivaEquipoId && (
        <CargaMasivaJugadoresModal
          torneo={torneo}
          equipo={(torneo.equipos || []).find((eq) => eq.id === cargaMasivaEquipoId)}
          maxJugadoresEquipo={maxJugadoresEquipo}
          esDelegado={esVistaDelegadoAislada}
          onClose={() => setCargaMasivaEquipoId(null)}
          onConfirmarCarga={(eqId, nuevosJugadores) => {
            const nuevosEquipos = (torneo.equipos || []).map((eq) => {
              if (eq.id !== eqId) return eq;
              return {
                ...eq,
                jugadores: [...(eq.jugadores || []), ...nuevosJugadores],
              };
            });
            guardarTorneo({ ...torneo, equipos: nuevosEquipos });
            setCargaMasivaEquipoId(null);
            alert(`Se inscribieron ${nuevosJugadores.length} jugador(es) correctamente.`);
          }}
        />
      )}

      {/* Modal Unificado Portal de Organizadores */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-white">Portal de Organizadores</h3>
                <p className="text-xs text-slate-400">
                  {isAdmin
                    ? "Sesión activa como organizador en este campeonato."
                    : "Ingresa con tu celular registrado (o usuario demo) y tu PIN."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowPinModal(false);
                  setMisTorneosOrgModal(null);
                  setLoginCelInput("");
                  setPinInput("");
                }}
                className="text-slate-400 hover:text-white p-1"
              >
                <span className="text-base font-black leading-none">✕</span>
              </button>
            </div>

            {isAdmin && !misTorneosOrgModal ? (
              <div className="space-y-2.5 pt-1">
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 font-bold">
                  ✓ Administrando: {torneo.identidad?.nombreTorneo || slugActivo}
                </div>
                {typeof onBackToPortal === "function" && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowPinModal(false);
                      onBackToPortal();
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition"
                  >
                    Ir a Mi Panel de Organizador (Todos mis torneos)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsAdmin(false);
                    sessionStorage.removeItem(`torneosts_auth_${slugActivo}`);
                    sessionStorage.removeItem("torneosts_auth_cop");
                    try { sessionStorage.removeItem("torneosts_org_session"); } catch {}
                    setShowPinModal(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-bold text-xs transition"
                >
                  Cerrar Sesión de Organizador
                </button>
              </div>
            ) : !misTorneosOrgModal ? (
              <form onSubmit={handleLoginOrganizadorTorneo} className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Número de Celular o Usuario</label>
                  <input
                    required
                    autoFocus
                    type="text"
                    placeholder="Ej. 3001234567 o demo"
                    value={loginCelInput}
                    onChange={(e) => setLoginCelInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">PIN de Acceso (Clave)</label>
                  <input
                    required
                    type="password"
                    placeholder="••••"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-center text-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm transition"
                >
                  Ingresar a Mi Panel
                </button>
                {typeof onBackToPortal === "function" && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowPinModal(false);
                      onBackToPortal();
                    }}
                    className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition"
                  >
                    ¿Aún no tienes torneo? Crear o registrarme en Portal
                  </button>
                )}
              </form>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-bold text-amber-300">
                  {isAdmin
                    ? "Selecciona el campeonato que deseas administrar:"
                    : "No tienes permisos de administración en este torneo. Selecciona uno de tus campeonatos autorizados:"}
                </p>
                {misTorneosOrgModal.map((t) => (
                  <button
                    key={t.slug}
                    type="button"
                    onClick={() => {
                      setShowPinModal(false);
                      setMisTorneosOrgModal(null);
                      if (t.slug && t.slug !== slugActivo) {
                        window.location.href = `/?torneo=${encodeURIComponent(t.slug)}`;
                      }
                    }}
                    className="w-full text-left p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-white"
                  >
                    {t.identidad?.nombreTorneo || t.slug}
                    <span className="block text-[11px] text-slate-400 font-normal">?torneo={t.slug}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL REGISTRAR / EDITAR MARCADOR */}
      {marcadorModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black uppercase text-white">
                  {marcadorModal.estado === "jugado" ? "Editar Marcador Oficial" : "Registrar Marcador Oficial"}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {marcadorModal.ronda || `Fecha ${marcadorModal.jornada || 1}`} · Grupo {marcadorModal.grupo || "General"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMarcadorModal(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <span className="font-black text-xs leading-none">✕</span>
              </button>
            </div>

            <div className="grid grid-cols-11 gap-2 items-center pt-1">
              <div className="col-span-5 text-center space-y-2">
                <span className="block text-xs font-black text-white truncate">
                  {teamMap[marcadorModal.localId]?.nombre || "Local"}
                </span>
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={marcadorModal.golesLocal}
                  onChange={(e) =>
                    setMarcadorModal({
                      ...marcadorModal,
                      golesLocal: Math.max(0, Number(e.target.value) || 0)
                    })
                  }
                  className="w-full text-center text-2xl font-mono font-black py-2 rounded-xl bg-slate-950 border border-emerald-500/40 text-emerald-300"
                />
              </div>

              <div className="col-span-1 text-center font-black text-slate-500 text-sm">VS</div>

              <div className="col-span-5 text-center space-y-2">
                <span className="block text-xs font-black text-white truncate">
                  {teamMap[marcadorModal.visitanteId]?.nombre || "Visitante"}
                </span>
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={marcadorModal.golesVisitante}
                  onChange={(e) =>
                    setMarcadorModal({
                      ...marcadorModal,
                      golesVisitante: Math.max(0, Number(e.target.value) || 0)
                    })
                  }
                  className="w-full text-center text-2xl font-mono font-black py-2 rounded-xl bg-slate-950 border border-emerald-500/40 text-emerald-300"
                />
              </div>
            </div>

            {Number(marcadorModal.golesLocal) === Number(marcadorModal.golesVisitante) && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5">
              <label className="block text-[11px] font-bold text-amber-300">
                Empate detectado · Ganador por Penaltis (opcional):
              </label>
              <select
                value={marcadorModal.ganadorPenaltisId || ""}
                onChange={(e) =>
                  setMarcadorModal({
                    ...marcadorModal,
                    ganadorPenaltisId: e.target.value
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="">Sin penaltis (Empate regular)</option>
                <option value={marcadorModal.localId}>
                  Gana en penaltis: {teamMap[marcadorModal.localId]?.nombre || "Local"}
                </option>
                <option value={marcadorModal.visitanteId}>
                  Gana en penaltis: {teamMap[marcadorModal.visitanteId]?.nombre || "Visitante"}
                </option>
              </select>
            </div>
          )}

          {/* Planilla de Goleadores y Tarjetas (Amarillas / Azules / Rojas) */}
          {(() => {
            const eqLocal = teamMap[marcadorModal.localId];
            const eqVisit = teamMap[marcadorModal.visitanteId];
            const jugLocal = eqLocal?.jugadores || [];
            const jugVisit = eqVisit?.jugadores || [];
            const eventosActuales = marcadorModal.eventos || [];
            const equipoSel = marcadorModal._evEquipoId || marcadorModal.localId;
            const listaJugadoresSel = equipoSel === marcadorModal.visitanteId ? jugVisit : jugLocal;
            const jugadorSel = marcadorModal._evJugadorId || (listaJugadoresSel[0]?.id || "");
            const tipoSel = marcadorModal._evTipo || "gol";

            const agregarEvento = () => {
              if (!jugadorSel) {
                alert("Selecciona un jugador de la planilla primero (o inscribe jugadores en Equipos y Planillas).");
                return;
              }
              const nuevoEv = {
                id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                equipoId: equipoSel,
                jugadorId: jugadorSel,
                tipo: tipoSel
              };
              const proximosEventos = [...eventosActuales, nuevoEv];
              const golesLocCalc =
                tipoSel === "gol" && equipoSel === marcadorModal.localId
                  ? Number(marcadorModal.golesLocal || 0) + 1
                  : Number(marcadorModal.golesLocal || 0);
              const golesVisCalc =
                tipoSel === "gol" && equipoSel === marcadorModal.visitanteId
                  ? Number(marcadorModal.golesVisitante || 0) + 1
                  : Number(marcadorModal.golesVisitante || 0);

              setMarcadorModal({
                ...marcadorModal,
                golesLocal: golesLocCalc,
                golesVisitante: golesVisCalc,
                eventos: proximosEventos
              });
            };

            const quitarEvento = (idxEv) => {
              const evEliminado = eventosActuales[idxEv];
              const proximosEventos = eventosActuales.filter((_, i) => i !== idxEv);
              const golesLocCalc =
                evEliminado?.tipo === "gol" && evEliminado?.equipoId === marcadorModal.localId
                  ? Math.max(0, Number(marcadorModal.golesLocal || 0) - 1)
                  : Number(marcadorModal.golesLocal || 0);
              const golesVisCalc =
                evEliminado?.tipo === "gol" && evEliminado?.equipoId === marcadorModal.visitanteId
                  ? Math.max(0, Number(marcadorModal.golesVisitante || 0) - 1)
                  : Number(marcadorModal.golesVisitante || 0);

              setMarcadorModal({
                ...marcadorModal,
                golesLocal: golesLocCalc,
                golesVisitante: golesVisCalc,
                eventos: proximosEventos
              });
            };

            return (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase text-cyan-300">
                    ⚽ Goles y Tarjetas por Jugador (Planilla Oficial)
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {eventosActuales.length} registro(s)
                  </span>
                </div>

                {jugLocal.length === 0 && jugVisit.length === 0 ? (
                  <p className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2">
                    Ninguno de los dos equipos tiene jugadores inscritos todavía. Agrégalos en <b>Equipos y Planillas</b> para asignar goles y tarjetas aquí.
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
                      <select
                        value={equipoSel}
                        onChange={(e) => {
                          const nuevoEq = e.target.value;
                          const nuevaLista = nuevoEq === marcadorModal.visitanteId ? jugVisit : jugLocal;
                          setMarcadorModal({
                            ...marcadorModal,
                            _evEquipoId: nuevoEq,
                            _evJugadorId: nuevaLista[0]?.id || ""
                          });
                        }}
                        className="sm:col-span-4 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                      >
                        <option value={marcadorModal.localId}>{eqLocal?.nombre || "Local"}</option>
                        <option value={marcadorModal.visitanteId}>{eqVisit?.nombre || "Visitante"}</option>
                      </select>

                      <select
                        value={jugadorSel}
                        onChange={(e) =>
                          setMarcadorModal({
                            ...marcadorModal,
                            _evJugadorId: e.target.value
                          })
                        }
                        className="sm:col-span-4 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                      >
                        {listaJugadoresSel.length === 0 ? (
                          <option value="">Sin jugadores</option>
                        ) : (
                          listaJugadoresSel.map((j) => (
                            <option key={j.id} value={j.id}>
                              {j.dorsal ? `#${j.dorsal} ` : ""}{j.nombre}
                            </option>
                          ))
                        )}
                      </select>

                      <select
                        value={tipoSel}
                        onChange={(e) =>
                          setMarcadorModal({
                            ...marcadorModal,
                            _evTipo: e.target.value
                          })
                        }
                        className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                      >
                        <option value="gol">⚽ Gol</option>
                        <option value="amarilla">🟨 Amarilla</option>
                        {torneo.configuracionDeportiva?.modalidadFutbol !== "futbol_11" && <option value="azul">🟦 Azul</option>}
                        <option value="roja">🟥 Roja</option>
                      </select>

                      <button
                        type="button"
                        onClick={agregarEvento}
                        className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-[11px]"
                      >
                        + Añadir
                      </button>
                    </div>

                    {eventosActuales.length > 0 && (
                      <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                        {eventosActuales.map((ev, idxEv) => {
                          const eqObj = teamMap[ev.equipoId];
                          const jugObj = (eqObj?.jugadores || []).find((x) => x.id === ev.jugadorId);
                          const badge =
                            ev.tipo === "gol"
                              ? "⚽ GOL"
                              : ev.tipo === "amarilla"
                              ? "🟨 AMARILLA"
                              : ev.tipo === "azul"
                              ? "🟦 AZUL"
                              : "🟥 ROJA";
                          return (
                            <div
                              key={ev.id || idxEv}
                              className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px]"
                            >
                              <div className="truncate">
                                <span className="font-black mr-1.5">{badge}</span>
                                <span className="text-white font-bold">
                                  {jugObj ? `${jugObj.dorsal ? `#${jugObj.dorsal} ` : ""}${jugObj.nombre}` : "Jugador"}
                                </span>
                                <span className="text-slate-400 ml-1.5">({eqObj?.nombre || "Equipo"})</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => quitarEvento(idxEv)}
                                className="text-rose-400 hover:text-rose-300 font-black px-1.5"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })()}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setMarcadorModal(null)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                const gl = Number(marcadorModal.golesLocal) || 0;
                const gv = Number(marcadorModal.golesVisitante) || 0;
                const partidosActualizados = (torneo.partidos || []).map((item) =>
                  item.id === marcadorModal.id
                    ? {
                        ...item,
                        golesLocal: gl,
                        golesVisitante: gv,
                        ganadorPenaltisId: gl === gv ? (marcadorModal.ganadorPenaltisId || "") : "",
                        eventos: marcadorModal.eventos || [],
                        estado: "jugado"
                      }
                    : item
                );
                guardarTorneo({
                  ...torneo,
                  partidos: partidosActualizados
                });
                setMarcadorModal(null);
              }}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black"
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
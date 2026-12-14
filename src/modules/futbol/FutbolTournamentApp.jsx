import { validarImagenPublicidad } from "../shared/validarImagenPublicidad";
import React, { useEffect, useMemo, useState } from "react";
import MasterTorneosPanel from "../master/MasterTorneosPanel";
import NoticiasPanel from "../shared/NoticiasPanel";
import MediosYPublicidadPanel from "../shared/MediosYPublicidadPanel";
import DisciplinaYJuegoLimpioPanel from "../shared/DisciplinaYJuegoLimpioPanel";
import TesoreriaProPanel from "../shared/TesoreriaProPanel";
import EquiposYPlanillasPanel from "../shared/EquiposYPlanillasPanel";
import ConfiguracionGeneralPanel from "../shared/ConfiguracionGeneralPanel";
import { arrayUnion, collection, deleteDoc, doc, increment, onSnapshot, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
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
import CuadroEliminatorioProyectado from "../shared/CuadroEliminatorioProyectado";
import ProgramacionManager, { ModalEditarFechaHora } from "../shared/ProgramacionManager";
import {
  calcularDisciplinaYEstadisticas,
  generarPlacaTablaCanvas,
  generarPlacaJornadaCanvas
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
    { id: "cn_f1_01", jornada: "", grupo: "B", fecha: "2026-11-10", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_b7", visitanteId: "eq_b4", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_02", jornada: "", grupo: "A", fecha: "2026-11-10", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a1", visitanteId: "eq_a2", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_03", jornada: "", grupo: "A", fecha: "2026-11-10", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_a1", visitanteId: "eq_a8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_04", jornada: "", grupo: "A", fecha: "2026-11-11", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_a5", visitanteId: "eq_a4", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_05", jornada: "", grupo: "A", fecha: "2026-11-11", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a3", visitanteId: "eq_a7", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_06", jornada: "", grupo: "B", fecha: "2026-11-11", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_b6", visitanteId: "eq_b8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_07", jornada: "", grupo: "B", fecha: "2026-11-12", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_b5", visitanteId: "eq_b3", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_08", jornada: "", grupo: "A", fecha: "2026-11-12", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_a6", visitanteId: "eq_a3", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_09", jornada: "", grupo: "A", fecha: "2026-11-12", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_a6", visitanteId: "eq_a8", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_10", jornada: "", grupo: "A", fecha: "2026-11-13", hora: "19:20", cancha: "Cancha Arborizadora Baja", localId: "eq_a2", visitanteId: "eq_a7", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_11", jornada: "", grupo: "B", fecha: "2026-11-13", hora: "20:10", cancha: "Cancha Arborizadora Baja", localId: "eq_b6", visitanteId: "eq_b2", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },
    { id: "cn_f1_12", jornada: "", grupo: "B", fecha: "2026-11-13", hora: "21:00", cancha: "Cancha Arborizadora Baja", localId: "eq_b4", visitanteId: "eq_b1", golesLocal: null, golesVisitante: null, ganadorPenaltisId: "", estado: "pendiente" },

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
  const [sorteoRepechajeOpen, setSorteoRepechajeOpen] = useState(false);
  const [eliminadosSeleccionadosIds, setEliminadosSeleccionadosIds] = useState([]);
  const [cuposFaltantesSorteo, setCuposFaltantesSorteo] = useState(1);
  const [rondaDestinoSorteo, setRondaDestinoSorteo] = useState("Semifinal");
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
  const [uploading, setUploading] = useState(false);

  const [filtroJornada, setFiltroJornada] = useState("todas");
  const [filtroEquipo, setFiltroEquipo] = useState("todos");


  const [marcadorModal, setMarcadorModal] = useState(null);
  const [editPartidoModal, setEditPartidoModal] = useState(null);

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

      // Ordenar siempre del más reciente al más antiguo (fecha y hora)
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

  const redesActivas = Object.entries(torneo.identidad?.redesSociales || {}).filter(([, val]) => val?.activa && val?.url);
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
        <div className="bg-[#0EA5E9] hover:bg-sky-400 text-slate-950 px-4 py-2.5 text-xs font-black text-center">
          ⏳ Esta Prueba de Concepto (?torneo={slugActivo}) está pendiente de autorización por el Master Admin de torneo.live.
        </div>
      )}

      <header className="sticky top-0 z-40 bg-[#081426]/95 backdrop-blur-md border-b border-sky-500/20 shadow-lg shadow-sky-950/40">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <button
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-sky-400"
          >
            <ArrowLeft className="w-4 h-4 text-sky-400" /> <span className="font-black text-white">torneo<span className="text-[#EF4444]">.live</span></span> <span className="px-1.5 py-0.5 rounded-full bg-[#EF4444] text-white text-[9px] font-black uppercase">+LIVE</span>
          </button>

          {!esVistaDelegadoAislada && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopiarWhatsapp}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-sky-400 text-xs font-bold inline-flex items-center gap-1.5"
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
                      className="px-3 py-1.5 rounded-xl bg-[#0EA5E9] hover:bg-sky-400 text-slate-950 text-xs font-black inline-flex items-center gap-1"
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
                    <Lock className="w-3.5 h-3.5 text-sky-400" /> Soy Organizador
                  </button>
                )}
            </div>
          )}
        </div>
      </header>

      <section className="bg-gradient-to-br from-[#061021] via-[#0B1E3B] to-[#081426] border-b border-sky-500/20 px-4 py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {torneo.identidad?.logoUrl ? (
              <img
                src={torneo.identidad.logoUrl}
                alt={torneo.identidad.nombreTorneo}
                className="w-16 h-16 rounded-2xl object-cover border border-slate-700"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-sky-400">
                <Trophy className="w-8 h-8" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-sky-400 text-[10px] font-black uppercase">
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
                    <MapPin className="w-3.5 h-3.5 text-sky-400" /> {sede.nombre} (GPS)
                  </a>
                ))}
              {torneo.identidad?.celularContacto && (
                <a
                  href={`https://wa.me/57${torneo.identidad.celularContacto.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-[#0EA5E9] hover:bg-sky-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5"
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
                  className="px-2.5 py-2 rounded-xl bg-[#0C203D] border border-sky-500/20 hover:border-emerald-500/40 text-[11px] uppercase font-bold text-slate-300 hover:text-sky-400 inline-flex items-center gap-1.5 transition"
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
        <div className="border-b border-sky-500/20 bg-[#081426]/95 backdrop-blur sticky top-14 z-30">
          <div className="max-w-7xl mx-auto px-4 flex overflow-x-auto gap-1 py-2">
            {[
              { id: "tablas", label: "Tablas de Posiciones", icon: Trophy },
              { id: "jornadas", label: "Fechas y Resultados", icon: Calendar },
              ...(isAdmin ? [{ id: "equipos", label: "Equipos y Planillas", icon: Users }] : []),
              ...((torneo.reglasJuego?.modulosActivos?.juegoLimpio !== false ||
                (esTorneoDemo || torneo.reglasJuego?.modulosActivos?.juegoLimpio === true || torneo.reglasJuego?.modulosActivos?.estadisticasPro === true))
                ? [{ id: "disciplina", label: "Juego Limpio y Estadísticas", icon: ShieldCheck }]
                : []),
              { id: "noticias", label: "Divulgación y Eventos", icon: Megaphone },
              ...(isAdmin && (esTorneoDemo || torneo.reglasJuego?.modulosActivos?.tesoreria === true)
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
                      ? "bg-[#0EA5E9] hover:bg-sky-400 text-slate-950"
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
                                      ? "bg-[#0EA5E9] hover:bg-sky-400 text-slate-950 border-amber-400"
                                      : "bg-[#081426] text-slate-300 border-slate-800 hover:border-slate-700"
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
                <ProgramacionManager
            torneo={torneo}
            tablasPorGrupo={tablasPorGrupo}
            teamMap={teamMap}
            isAdmin={isAdmin}
            guardarTorneo={guardarTorneo}
            scoreKeys={["golesLocal", "golesVisitante"]}
            sportLabel="Partido / Nueva Fecha"
            venuePlaceholder="Cancha / Sede"
            accent="emerald"
            extraHeaderActions={
              tieneModuloPlacasPro ? (
                <button
                  type="button"
                  onClick={() =>
                    generarPlacaJornadaCanvas(
                      torneo,
                      partidosFiltrados,
                      teamMap,
                      torneo.identidad?.placaConfig?.titulo || "PRÓXIMA JORNADA / RESULTADOS",
                      slugActivo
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
              golesLocal: null,
              golesVisitante: null,
              ganadorPenaltisId: ""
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
                partidos: (torneo.partidos || []).map((x) =>
                  x.id === actualizado.id
                    ? { ...x, fecha: actualizado.fecha, hora: actualizado.hora, cancha: actualizado.cancha }
                    : x
                )
              });
              setEditPartidoModal(null);
            }}
          />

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
                          className="rounded-2xl bg-[#0C203D]/90 border border-sky-500/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <span className="text-[11px] font-bold text-sky-400">
                              {p.fecha} {p.hora}
                              {p.grupo ? ` · Grupo ${p.grupo}` : ""}
                              {p.jornada && !/^fecha\s+\d+$/i.test(p.jornada.trim()) ? ` · ${p.jornada}` : ""}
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
                      <span className="px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-sky-400">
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
                                Antecedente ({previos[0].fecha}): {teamMap[previos[0].localId]?.nombre}{" "}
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
                                    golesLocal: p.golesLocal === null || p.golesLocal === undefined ? "" : String(p.golesLocal),
                                    golesVisitante: p.golesVisitante === null || p.golesVisitante === undefined ? "" : String(p.golesVisitante)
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
                  <div key={grupo} className="rounded-2xl bg-[#0C203D] border border-sky-500/20 overflow-hidden">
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
                            <th className="py-2.5 px-3 text-center font-black text-sky-400">PTS</th>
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
                              <td className="py-2.5 px-3 text-center font-black text-sky-400">{eq.pts}</td>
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
                  onGenerarPartidosEliminatorios={(nuevosPartidos, tituloRonda) => {
                    guardarTorneo({
                      ...torneo,
                      partidos: [...(torneo.partidos || []), ...nuevosPartidos]
                    });
                    alert(`✓ ${nuevosPartidos.length} partido(s) de ${tituloRonda} generados en Fechas y Resultados.`);
                  }}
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
              <EquiposYPlanillasPanel
                torneo={torneo}
                isAdmin={isAdmin}
                guardarTorneo={guardarTorneo}
                slugActivo={slugActivo}
              />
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
              <div className="rounded-2xl bg-[#0C203D] border border-sky-500/20 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black uppercase text-sky-400">⚽ Tabla de Goleadores (Top 5)</h3>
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
                          <span className="font-black text-sky-400 mr-2">#{idx + 1}</span>
                          <span className="font-bold text-white">{g.nombre}</span>
                          <span className="text-slate-400 ml-2">({g.equipoNombre})</span>
                        </div>
                        <span className="shrink-0 px-3 py-1 rounded-lg bg-emerald-500/15 text-sky-400 font-mono font-black">
                          {g.goles} {g.goles === 1 ? "gol" : "goles"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Columna Derecha: Top 5 Valla Menos Vencida */}
              <div className="rounded-2xl bg-[#0C203D] border border-sky-500/20 p-5 space-y-3">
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
                      <p className="text-xs text-sky-400 font-bold">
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
                  <div className="rounded-2xl bg-[#0C203D] border border-sky-500/20 overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-800">
                      <h3 className="text-sm font-black uppercase text-sky-400">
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
                              <td className="py-2.5 px-4 text-right font-mono font-black text-sky-400">
                                {fp.puntosNegativos}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
              <DisciplinaYJuegoLimpioPanel torneo={torneo} isAdmin={isAdmin} guardarTorneo={guardarTorneo} />
        </div>
      );
    })()}

      {/* PESTAÑA 4: CARTELERA INFORMATIVA CON IMÁGENES Y FLYERS */}
        {!esVistaDelegadoAislada && tab === "noticias" && (
          <NoticiasPanel
            torneo={torneo}
            isAdmin={isAdmin}
            guardarTorneo={guardarTorneo}
            slugActivo={slugActivo}
          />
        )}

        {/* PESTAÑA 5: TESORERÍA PRO */}
        {!esVistaDelegadoAislada && tab === "tesoreria" && isAdmin && (
          <TesoreriaProPanel
            torneo={torneo}
            guardarTorneo={guardarTorneo}
            slugActivo={slugActivo}
          />
        )}

        {/* PESTAÑA 6: CONFIGURACIÓN DEL TORNEO (NOMBRE BLOQUEADO PARA ORGANIZADORES Y EXCEPCIONES DE EDAD MÍNIMA) */}
            {!esVistaDelegadoAislada && tab === "ajustes" && isAdmin && (
              <div className="space-y-6">
                <ConfiguracionGeneralPanel torneo={torneo} guardarTorneo={guardarTorneo} />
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

            <div className="rounded-2xl bg-[#0C203D] border border-sky-500/20 p-5 space-y-4">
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
                            className="px-3.5 py-2 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-black text-xs inline-flex items-center gap-1.5"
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
                                <span className="text-[10px] text-sky-400 font-mono">{asignadosActualmente} asignados</span>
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
                                <label className="block text-[10px] text-sky-400 font-bold mb-1">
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
              <div className="rounded-2xl bg-[#0C203D] border border-sky-500/20 p-5 space-y-4">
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
                  className="px-6 py-3 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-black text-xs shadow-lg"
                >
                  Guardar Configuración del Torneo
                </button>
              </div>
            </div>
            )}

        {/* PESTAÑA: MEDIOS Y PUBLICIDAD (SOLO ORGANIZADOR) */}
        {isAdmin && tab === "medios" && (
          <MediosYPublicidadPanel
            torneo={torneo}
            guardarTorneo={guardarTorneo}
            partidosFiltrados={partidosFiltrados}
            teamMap={teamMap}
            slugActivo={slugActivo}
          />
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
              className="px-4 py-2 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white text-xs font-black shadow-lg"
            >
              Guardar Cambios
            </button>
          </div>
        </div>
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
                    className="w-full py-2.5 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-black text-xs transition"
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
                  className="w-full py-3 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-black text-sm transition"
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
                  type="text" inputMode="numeric" pattern="[0-9]*" placeholder="0"
                  max={99}
                  onFocus={(e) => e.target.select()} value={marcadorModal.golesLocal}
                  onChange={(e) =>
                    setMarcadorModal({
                      ...marcadorModal,
                      golesLocal: Math.max(0, e.target.value.replace(/\D/g, "") || 0)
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
                  type="text" inputMode="numeric" pattern="[0-9]*" placeholder="0"
                  max={99}
                  onFocus={(e) => e.target.select()} value={marcadorModal.golesVisitante}
                  onChange={(e) =>
                    setMarcadorModal({
                      ...marcadorModal,
                      golesVisitante: Math.max(0, e.target.value.replace(/\D/g, "") || 0)
                    })
                  }
                  className="w-full text-center text-2xl font-mono font-black py-2 rounded-xl bg-slate-950 border border-emerald-500/40 text-emerald-300"
                />
              </div>
            </div>

            {marcadorModal.golesLocal !== "" && marcadorModal.golesVisitante !== "" && Number(marcadorModal.golesLocal) === Number(marcadorModal.golesVisitante) && (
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
                              className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#0C203D] border border-sky-500/20 text-[11px]"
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
              className="px-4 py-2 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white text-xs font-black"
            >
              Guardar Resultado
            </button>
          </div>
          </div>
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
export const SPORTS_CATALOG = {
  futbol: {
    id: "futbol",
    nombre: "Fútbol",
    icono: "⚽",
    colorBadge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    modalidades: [
      { id: "banquitas", label: "Banquitas", maxJugadores: 8 },
      { id: "microfutbol", label: "Microfútbol / Futsal", maxJugadores: 12 },
      { id: "futbol_5", label: "Fútbol 5", maxJugadores: 12 },
      { id: "futbol_6", label: "Fútbol 6", maxJugadores: 14 },
      { id: "futbol_7", label: "Fútbol 7", maxJugadores: 15 },
      { id: "futbol_8", label: "Fútbol 8", maxJugadores: 16 },
      { id: "futbol_9", label: "Fútbol 9", maxJugadores: 18 },
      { id: "futbol_11", label: "Fútbol 11", maxJugadores: 22 }
    ],
    reglasDefault: {
      puntosVictoria: 3,
      puntosEmpate: 1,
      penaltisEnEmpate: false,
      puntosExtraPenaltis: 1,
      cobroTarjetasHabilitado: true
    }
  },
  baloncesto: {
    id: "baloncesto",
    nombre: "Baloncesto",
    icono: "🏀",
    colorBadge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    modalidades: [
      { id: "baloncesto_5x5", label: "Baloncesto 5×5", maxJugadores: 12 },
      { id: "baloncesto_3x3", label: "Baloncesto 3×3", maxJugadores: 4 }
    ],
    reglasDefault: {
      puntosVictoria: 2,
      puntosDerrota: 1,
      permiteEmpate: false,
      limiteFaltasJugador: 5
    }
  },
  voleibol: {
    id: "voleibol",
    nombre: "Voleibol",
    icono: "🏐",
    colorBadge: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    modalidades: [
      { id: "voleibol_sala", label: "Voleibol Sala (6×6)", maxJugadores: 14 },
      { id: "voley_playa_2x2", label: "Vóley Playa (2×2)", maxJugadores: 2 },
      { id: "voley_playa_4x4", label: "Vóley Playa (4×4)", maxJugadores: 6 }
    ],
    reglasDefault: {
      setsParaGanar: 2,
      puntosSetNormal: 25,
      puntosSetDecisivo: 15
    }
  },
  raqueta: {
    id: "raqueta",
    nombre: "Pádel / Tenis",
    icono: "🎾",
    colorBadge: "bg-lime-500/15 text-lime-300 border-lime-500/30",
    modalidades: [
      { id: "padel_dobles", label: "Pádel (Parejas)", maxJugadores: 2 },
      { id: "tenis_singles", label: "Tenis (Singles)", maxJugadores: 1 },
      { id: "tenis_dobles", label: "Tenis (Dobles)", maxJugadores: 2 },
      { id: "tenis_mesa_singles", label: "Tenis de Mesa (Singles)", maxJugadores: 1 }
    ],
    reglasDefault: {
      setsParaGanar: 2,
      gamesPorSet: 6,
      tieBreakEnSeis: true
    }
  }
};

export function getSportMeta(deporteId) {
  return SPORTS_CATALOG[deporteId] || SPORTS_CATALOG.futbol;
}

export function getModalityLabel(deporteId, modalidadId) {
  const sport = getSportMeta(deporteId);
  const found = sport.modalidades.find((m) => m.id === modalidadId);
  return found ? found.label : (modalidadId || sport.modalidades[0]?.label || sport.nombre);
}
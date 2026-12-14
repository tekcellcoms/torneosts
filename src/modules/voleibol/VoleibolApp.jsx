import AdAndPopupEngine from "../../AdAndPopupEngine";
import React, { useEffect, useMemo, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import {
  Trophy,
  Calendar,
  Users,
  ShieldAlert,
  Newspaper,
  DollarSign,
  Megaphone,
  Settings,
  Sun,
  Moon,
  Lock,
  Unlock,
  ArrowLeft,
  Download,
  Plus,
  Trash2,
  Edit3,
  X
} from "lucide-react";
import { db } from "../../firebase";
import { getSportMeta, getModalityLabel } from "../shared/sportsCatalog";
import CuadroEliminatorioProyectado from "../shared/CuadroEliminatorioProyectado";
import ProgramacionManager from "../shared/ProgramacionManager";
import EquiposYPlanillasPanel from "../shared/EquiposYPlanillasPanel";
import TesoreriaProPanel from "../shared/TesoreriaProPanel";
import DisciplinaYJuegoLimpioPanel from "../shared/DisciplinaYJuegoLimpioPanel";
import NoticiasPanel from "../shared/NoticiasPanel";
import MediosYPublicidadPanel from "../shared/MediosYPublicidadPanel";
import ConfiguracionGeneralPanel from "../shared/ConfiguracionGeneralPanel";
import { generarPlacaTablaCanvas, generarPlacaJornadaCanvas } from "../../TournamentProModules";

function calcularTablasVoleibol(torneo) {
  const equipos = torneo?.equipos || [];
  const partidos = (torneo?.partidos || []).filter((p) => p.estado === "jugado");
  const numGrupos = Math.max(1, Number(torneo?.configuracionDeportiva?.numeroGrupos || 1));

  const stats = {};
  equipos.forEach((eq) => {
    const grupo = numGrupos === 1 ? "General" : eq.grupo || "A";
    stats[eq.id] = {
      id: eq.id,
      nombre: eq.nombre,
      grupo,
      escudoUrl: eq.escudoUrl || "",
      color: eq.color || "#10b981",
      pj: 0,
      pg: 0,
      pe: 0,
      pp: 0,
      sf: 0,
      sc: 0,
      ds: 0,
      pf: 0,
      pc: 0,
      dp: 0,
      pts: 0
    };
  });

  partidos.forEach((p) => {
    const loc = stats[p.localId];
    const vis = stats[p.visitanteId];
    if (!loc || !vis) return;

    const sL = Number(p.setsLocal ?? 0);
    const sV = Number(p.setsVisitante ?? 0);
    const pL = Number(p.puntosLocal ?? 0);
    const pV = Number(p.puntosVisitante ?? 0);

    loc.pj += 1;
    vis.pj += 1;
    loc.sf += sL;
    loc.sc += sV;
    vis.sf += sV;
    vis.sc += sL;
    loc.pf += pL;
    loc.pc += pV;
    vis.pf += pV;
    vis.pc += pL;

    if (sL > sV) {
      loc.pg += 1;
      vis.pp += 1;
      // Regla FIVB: 3-0 o 3-1 => 3 pts / 0 pts; 3-2 => 2 pts / 1 pt (y 2-0 / 2-1 en playa/3 sets)
      const esAjustado = Math.abs(sL - sV) === 1 && sL >= 2;
      loc.pts += esAjustado ? 2 : 3;
      vis.pts += esAjustado ? 1 : 0;
    } else if (sV > sL) {
      vis.pg += 1;
      loc.pp += 1;
      const esAjustado = Math.abs(sV - sL) === 1 && sV >= 2;
      vis.pts += esAjustado ? 2 : 3;
      loc.pts += esAjustado ? 1 : 0;
    }
  });

  const porGrupo = {};
  Object.values(stats).forEach((row) => {
    row.ds = row.sf - row.sc;
    row.dp = row.pf - row.pc;
    if (!porGrupo[row.grupo]) porGrupo[row.grupo] = [];
    porGrupo[row.grupo].push(row);
  });

  Object.keys(porGrupo).forEach((g) => {
    porGrupo[g].sort(
      (a, b) =>
        b.pts - a.pts ||
        b.pg - a.pg ||
        b.ds - a.ds ||
        b.dp - a.dp ||
        b.pf - a.pf ||
        a.nombre.localeCompare(b.nombre)
    );
  });

  return porGrupo;
}

export default function VoleibolApp({ initialSlug, onBackToPortal }) {
  const urlParams = new URLSearchParams(window.location.search);
  const initialEquipoId = urlParams.get("equipo") || "";
  const esPlanilleroUrl = urlParams.get("planillero") === "1";

  const [torneo, setTorneo] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [tab, setTab] = useState(initialEquipoId ? "equipos" : "tablas");
  const [isAdmin, setIsAdmin] = useState(false);
  const [modoSol, setModoSol] = useState(false);

  const [nuevoPartido, setNuevoPartido] = useState({
    fecha: new Date().toISOString().split("T")[0],
    hora: "18:00",
    jornada: "Fecha 1",
    cancha: "",
    localId: "",
    visitanteId: ""
  });
  const [marcadorModal, setMarcadorModal] = useState(null);

  useEffect(() => {
    if (!initialSlug) return;
    const unsub = onSnapshot(doc(db, "tournaments", initialSlug), (snap) => {
      if (snap.exists()) {
        setTorneo({ slug: snap.id, ...snap.data() });
      }
      setCargando(false);
    });
    return () => unsub();
  }, [initialSlug]);

  const guardarTorneo = async (nuevoEstado) => {
    if (!initialSlug) return;
    const { slug, ...payload } = nuevoEstado;
    setTorneo(nuevoEstado);
    await setDoc(doc(db, "tournaments", initialSlug), payload, { merge: true });
  };

  const meta = getSportMeta("voleibol");

  const teamMap = useMemo(() => {
    const m = {};
    (torneo?.equipos || []).forEach((e) => {
      m[e.id] = e;
    });
    return m;
  }, [torneo?.equipos]);

  const tablasPorGrupo = useMemo(() => calcularTablasVoleibol(torneo), [torneo]);

  const partidosOrdenados = useMemo(() => {
    return [...(torneo?.partidos || [])].sort((a, b) =>
      String(b.fecha || "").localeCompare(String(a.fecha || ""))
    );
  }, [torneo?.partidos]);

  const handleToggleAdmin = () => {
    if (isAdmin) {
      setIsAdmin(false);
      return;
    }
    const pinReal = String(torneo?.adminPin || torneo?.identidad?.pinOrganizador || "1234");
    const ingresado = prompt("Ingresa el PIN de Organizador del torneo:");
    if (ingresado === null) return;
    if (ingresado.trim() === pinReal || ingresado.trim() === "TSMASTER2026") {
      setIsAdmin(true);
    } else {
      alert("PIN incorrecto.");
    }
  };

  const handleCrearPartido = (e) => {
    e.preventDefault();
    if (!nuevoPartido.localId || !nuevoPartido.visitanteId || nuevoPartido.localId === nuevoPartido.visitanteId) {
      alert("Selecciona dos equipos diferentes.");
      return;
    }
    const item = {
      id: `vol_${Date.now()}`,
      ...nuevoPartido,
      estado: "programado",
      setsLocal: 0,
      setsVisitante: 0,
      puntosLocal: 0,
      puntosVisitante: 0,
      parciales: [
        { l: "", v: "" },
        { l: "", v: "" },
        { l: "", v: "" },
        { l: "", v: "" },
        { l: "", v: "" }
      ]
    };
    guardarTorneo({ ...torneo, partidos: [item, ...(torneo.partidos || [])] });
    setNuevoPartido({ ...nuevoPartido, localId: "", visitanteId: "" });
  };

  const abrirModalMarcador = (p) => {
    const baseParciales = Array.isArray(p.parciales) && p.parciales.length >= 3
      ? [...p.parciales]
      : [
          { l: "", v: "" },
          { l: "", v: "" },
          { l: "", v: "" },
          { l: "", v: "" },
          { l: "", v: "" }
        ];
    while (baseParciales.length < 5) baseParciales.push({ l: "", v: "" });
    setMarcadorModal({ ...p, parciales: baseParciales });
  };

  const guardarMarcador = () => {
    if (!marcadorModal) return;
    let sL = 0;
    let sV = 0;
    let pL = 0;
    let pV = 0;
    marcadorModal.parciales.forEach((set) => {
      const a = set.l === "" ? null : Number(set.l);
      const b = set.v === "" ? null : Number(set.v);
      if (a !== null && b !== null && !Number.isNaN(a) && !Number.isNaN(b) && (a > 0 || b > 0)) {
        pL += a;
        pV += b;
        if (a > b) sL += 1;
        else if (b > a) sV += 1;
      }
    });

    const actualizado = {
      ...marcadorModal,
      estado: "jugado",
      setsLocal: sL,
      setsVisitante: sV,
      puntosLocal: pL,
      puntosVisitante: pV
    };

    guardarTorneo({
      ...torneo,
      partidos: (torneo.partidos || []).map((x) => (x.id === actualizado.id ? actualizado : x))
    });
    setMarcadorModal(null);
  };

  if (cargando) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center p-6">
        <p className="text-sm font-bold animate-pulse">Cargando módulo de Voleibol...</p>
      </div>
    );
  }

  if (!torneo) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col items-center justify-center gap-3 p-6">
        <p className="text-sm font-bold text-red-400">Torneo de Voleibol no encontrado.</p>
        {onBackToPortal && (
          <button onClick={onBackToPortal} className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold">
            Volver al Portal
          </button>
        )}
      </div>
    );
  }

  const tabs = [
    { id: "tablas", label: "Tablas de Posiciones", icon: Trophy },
    { id: "partidos", label: "Fechas y Resultados", icon: Calendar },
    { id: "equipos", label: "Equipos y Planillas", icon: Users },
    ...((torneo.reglasJuego?.modulosActivos?.juegoLimpio === true || torneo.reglasJuego?.modulosActivos?.estadisticasPro === true) ? [{ id: "disciplina", label: "Juego Limpio", icon: ShieldAlert }] : []),
    { id: "noticias", label: "Divulgación y Eventos", icon: Newspaper },
    ...(isAdmin
      ? [
          { id: "tesoreria", label: "Tesorería", icon: DollarSign },
          { id: "medios", label: "Medios y Publicidad", icon: Megaphone },
          { id: "ajustes", label: "Configuración Torneo", icon: Settings }
        ]
      : [])
  ];

  const puedeEditarMarcador = isAdmin || esPlanilleroUrl;

  return (
    <div className={`min-h-screen transition-colors ${modoSol ? "bg-slate-100 text-slate-900" : "bg-[#081426] text-slate-100"}`}>
      {/* HEADER */}
      <header className="border-b border-slate-800 bg-slate-900/95 sticky top-0 z-30 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {onBackToPortal && (
              <button
                type="button"
                onClick={onBackToPortal}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
                title="Volver al Portal"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            {torneo.identidad?.logoUrl && (
              <img
                src={torneo.identidad.logoUrl}
                alt="Logo"
                className="w-10 h-10 rounded-xl object-contain bg-slate-950 p-1 border border-slate-700"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-black uppercase">
                  {meta?.emoji || "🏐"} {getModalityLabel("voleibol", torneo.modalidad) || "Voleibol"}
                </span>
                {esPlanilleroUrl && (
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-black uppercase">
                    Modo Planillero
                  </span>
                )}
              </div>
              <h1 className="text-base sm:text-lg font-black text-white truncate">
                {torneo.identidad?.nombre || torneo.slug}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setModoSol((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
            >
              {modoSol ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              {modoSol ? "Noche" : "Sol"}
            </button>
            <button
              type="button"
              onClick={handleToggleAdmin}
              className={`px-3 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 ${
                isAdmin ? "bg-[#0EA5E9] hover:bg-sky-400 text-slate-950" : "bg-slate-800 hover:bg-slate-700 text-slate-200"
              }`}
            >
              {isAdmin ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              {isAdmin ? "Organizador Activo" : "Modo Organizador"}
            </button>
          </div>
        </div>

        {/* NAVEGACIÓN */}
        <div className="max-w-6xl mx-auto px-4 pb-2 flex items-center gap-1.5 overflow-x-auto">
          {tabs.map((item) => {
            const Icon = item.icon;
            const activo = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition ${
                  activo
                    ? "bg-[#0EA5E9] hover:bg-sky-400 text-slate-950 font-black"
                    : "bg-slate-900/60 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <AdAndPopupEngine currentPage="torneo" isTopBanner={false} mode="banner_horizontal" torneo={torneo} />
        {/* 1. TABLAS DE POSICIONES FIVB */}
        {tab === "tablas" && (
          <div className="space-y-5">
            {Object.keys(tablasPorGrupo).length === 0 ? (
              <div className="rounded-2xl bg-[#0C203D] border border-sky-500/20 p-8 text-center text-slate-400 text-xs">
                Inscribe equipos en la pestaña <strong>Equipos y Planillas</strong> para visualizar la tabla de posiciones FIVB.
              </div>
            ) : (
              Object.keys(tablasPorGrupo).map((grupo) => (
                <div key={grupo} className="rounded-2xl bg-[#0C203D] border border-sky-500/20 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-black text-white">
                      🏐 Clasificación FIVB · {grupo === "General" ? "Tabla Única" : `Grupo ${grupo}`}
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        generarPlacaTablaCanvas(torneo, grupo, tablasPorGrupo[grupo] || [], torneo.slug || "voleibol")
                      }
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Imagen Tabla PNG
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="bg-slate-950/80 text-[10px] uppercase text-slate-400 border-b border-slate-800">
                          <th className="py-2.5 px-3">#</th>
                          <th className="py-2.5 px-3">Equipo</th>
                          <th className="py-2.5 px-2 text-center">PJ</th>
                          <th className="py-2.5 px-2 text-center">PG</th>
                          <th className="py-2.5 px-2 text-center">PP</th>
                          <th className="py-2.5 px-2 text-center">SF</th>
                          <th className="py-2.5 px-2 text-center">SC</th>
                          <th className="py-2.5 px-2 text-center">DS</th>
                          <th className="py-2.5 px-2 text-center">PF</th>
                          <th className="py-2.5 px-2 text-center">PC</th>
                          <th className="py-2.5 px-3 text-center text-amber-300">PTS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(tablasPorGrupo[grupo] || []).map((eq, idx) => (
                          <tr key={eq.id} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                            <td className="py-2.5 px-3 font-mono font-black text-sky-400">{idx + 1}</td>
                            <td className="py-2.5 px-3 font-bold text-white">{eq.nombre}</td>
                            <td className="py-2.5 px-2 text-center font-mono">{eq.pj}</td>
                            <td className="py-2.5 px-2 text-center font-mono text-sky-400">{eq.pg}</td>
                            <td className="py-2.5 px-2 text-center font-mono text-red-400">{eq.pp}</td>
                            <td className="py-2.5 px-2 text-center font-mono">{eq.sf}</td>
                            <td className="py-2.5 px-2 text-center font-mono">{eq.sc}</td>
                            <td className="py-2.5 px-2 text-center font-mono text-cyan-300">
                              {eq.ds > 0 ? `+${eq.ds}` : eq.ds}
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono text-slate-400">{eq.pf}</td>
                            <td className="py-2.5 px-2 text-center font-mono text-slate-400">{eq.pc}</td>
                            <td className="py-2.5 px-3 text-center font-mono font-black text-amber-300 text-sm">
                              {eq.pts}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))
            )}
            <CuadroEliminatorioProyectado
              torneo={torneo}
              tablasPorGrupo={tablasPorGrupo}
              scoreKeys={["setsLocal", "setsVisitante"]}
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

        {/* 2. FECHAS Y RESULTADOS (SET A SET) */}
        {tab === "partidos" && (
          <div className="space-y-5 text-xs">
            <ProgramacionManager
              torneo={torneo}
              tablasPorGrupo={tablasPorGrupo}
              teamMap={teamMap}
              isAdmin={isAdmin}
              guardarTorneo={guardarTorneo}
              scoreKeys={["setsLocal", "setsVisitante"]}
              sportLabel="Partido de Voleibol"
              venuePlaceholder="Coliseo / Cancha"
              accent="amber"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-white">Programación y Marcadores Set a Set</h2>
              {partidosOrdenados.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    generarPlacaJornadaCanvas(torneo, partidosOrdenados, teamMap, torneo.slug || "voleibol")
                  }
                  className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Placa Jornada PNG
                </button>
              )}
            </div>

            {isAdmin && (
              <form onSubmit={handleCrearPartido} className="rounded-2xl bg-[#0C203D] border border-sky-500/20 p-4 space-y-3">
                <h3 className="text-xs font-black uppercase text-sky-400 flex items-center gap-1.5">
                  <Plus className="w-4 h-4" /> Programar Nuevo Partido de Voleibol
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
                  <select
                    required
                    value={nuevoPartido.localId}
                    onChange={(e) => setNuevoPartido({ ...nuevoPartido, localId: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="">Equipo Local *</option>
                    {(torneo.equipos || []).map((eq) => (
                      <option key={eq.id} value={eq.id}>{eq.nombre}</option>
                    ))}
                  </select>
                  <select
                    required
                    value={nuevoPartido.visitanteId}
                    onChange={(e) => setNuevoPartido({ ...nuevoPartido, visitanteId: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="">Equipo Visitante *</option>
                    {(torneo.equipos || []).map((eq) => (
                      <option key={eq.id} value={eq.id}>{eq.nombre}</option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={nuevoPartido.fecha}
                    onChange={(e) => setNuevoPartido({ ...nuevoPartido, fecha: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <input
                    type="time"
                    value={nuevoPartido.hora}
                    onChange={(e) => setNuevoPartido({ ...nuevoPartido, hora: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <input
                    type="text"
                    placeholder="Cancha / Coliseo"
                    value={nuevoPartido.cancha}
                    onChange={(e) => setNuevoPartido({ ...nuevoPartido, cancha: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <button type="submit" className="px-4 py-2 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-black">
                    + Programar
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {partidosOrdenados.length === 0 ? (
                <div className="rounded-2xl bg-[#0C203D] border border-sky-500/20 p-8 text-center text-slate-500">
                  Aún no hay partidos programados.
                </div>
              ) : (
                partidosOrdenados.map((p) => {
                  const loc = teamMap[p.localId];
                  const vis = teamMap[p.visitanteId];
                  const jugado = p.estado === "jugado";
                  const setsValidos = (p.parciales || []).filter((s) => s.l !== "" && s.v !== "");
                  return (
                    <div key={p.id} className="rounded-2xl bg-[#0C203D] border border-sky-500/20 p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span>
                          {p.jornada || "Jornada"} · {p.fecha} {p.hora ? `· ${p.hora}` : ""}{p.cancha ? ` · ${p.cancha}` : ""}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {puedeEditarMarcador && (
                            <button
                              type="button"
                              onClick={() => abrirModalMarcador(p)}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" /> {jugado ? "Editar Sets" : "Registrar Sets"}
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!confirm("¿Eliminar este partido?")) return;
                                guardarTorneo({
                                  ...torneo,
                                  partidos: (torneo.partidos || []).filter((x) => x.id !== p.id)
                                });
                              }}
                              className="p-1.5 rounded-lg bg-red-500/15 text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 items-center gap-2 py-2">
                        <p className="font-black text-white text-right text-sm truncate">{loc?.nombre || "Local"}</p>
                        <div className="text-center">
                          <span className={`px-3 py-1 rounded-xl font-mono font-black text-base ${jugado ? "bg-[#0EA5E9] hover:bg-sky-400 text-slate-950" : "bg-slate-800 text-slate-300"}`}>
                            {jugado ? `${p.setsLocal ?? 0} - ${p.setsVisitante ?? 0}` : "VS"}
                          </span>
                        </div>
                        <p className="font-black text-white text-left text-sm truncate">{vis?.nombre || "Visitante"}</p>
                      </div>

                      {setsValidos.length > 0 && (
                        <div className="flex flex-wrap justify-center gap-2 pt-1">
                          {setsValidos.map((s, idx) => (
                            <span key={idx} className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] text-cyan-300">
                              S{idx + 1}: {s.l}-{s.v}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* 3. MÓDULOS COMPARTIDOS MULTI-DEPORTE */}
        {tab === "equipos" && (
          <EquiposYPlanillasPanel
            torneo={torneo}
            isAdmin={isAdmin}
            guardarTorneo={guardarTorneo}
            slugActivo={torneo.slug || "voleibol"}
          />
        )}

        {tab === "disciplina" && (
          <DisciplinaYJuegoLimpioPanel torneo={torneo} isAdmin={isAdmin} guardarTorneo={guardarTorneo} />
        )}

        {tab === "noticias" && (
          <NoticiasPanel torneo={torneo} isAdmin={isAdmin} guardarTorneo={guardarTorneo} />
        )}

        {tab === "tesoreria" && isAdmin && (
          <TesoreriaProPanel torneo={torneo} guardarTorneo={guardarTorneo} />
        )}

        {tab === "medios" && isAdmin && (
          <MediosYPublicidadPanel
            torneo={torneo}
            guardarTorneo={guardarTorneo}
            partidosFiltrados={partidosOrdenados}
            teamMap={teamMap}
            slugActivo={torneo.slug || "voleibol"}
          />
        )}

        {tab === "ajustes" && isAdmin && (
          <ConfiguracionGeneralPanel torneo={torneo} guardarTorneo={guardarTorneo} />
        )}
      </main>

      {/* MODAL MARCADOR SET A SET */}
      {marcadorModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white">Planilla de Sets (Voleibol)</h3>
              <button type="button" onClick={() => setMarcadorModal(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-center font-bold text-amber-300">
              {teamMap[marcadorModal.localId]?.nombre || "Local"} vs {teamMap[marcadorModal.visitanteId]?.nombre || "Visitante"}
            </p>
            <div className="space-y-2">
              {marcadorModal.parciales.map((set, idx) => (
                <div key={idx} className="grid grid-cols-3 items-center gap-2">
                  <span className="font-bold text-slate-400">Set {idx + 1}</span>
                  <input
                    type="number"
                    min={0}
                    placeholder="Local"
                    value={set.l}
                    onChange={(e) => {
                      const copia = [...marcadorModal.parciales];
                      copia[idx] = { ...copia[idx], l: e.target.value };
                      setMarcadorModal({ ...marcadorModal, parciales: copia });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-center font-mono"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Visitante"
                    value={set.v}
                    onChange={(e) => {
                      const copia = [...marcadorModal.parciales];
                      copia[idx] = { ...copia[idx], v: e.target.value };
                      setMarcadorModal({ ...marcadorModal, parciales: copia });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-center font-mono"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMarcadorModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardarMarcador}
                className="px-4 py-2 rounded-xl bg-[#EF4444] hover:bg-red-500 text-white font-black"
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
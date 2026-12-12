import React, { useMemo, useState } from "react";
import {
  Users,
  Plus,
  Trash2,
  Upload,
  Copy,
  Check,
  QrCode,
  Download,
  MessageCircle,
  FileSpreadsheet,
  ShieldCheck,
  UserPlus
} from "lucide-react";
import { uploadMediaToCloudinary } from "../../firebase";
import CargaMasivaJugadoresModal from "../../CargaMasivaJugadoresModal";
import {
  EPS_COLOMBIA,
  validarJugadorColombia,
  CarneDigitalModal,
  compartirCarnesQRWhatsApp,
  generarPlanillaCarnesQRCanvas
} from "../../TournamentProModules";

const LISTA_EPS = Array.isArray(EPS_COLOMBIA)
  ? EPS_COLOMBIA
  : Object.values(EPS_COLOMBIA || {})
      .flatMap((v) => (Array.isArray(v) ? v : [v]))
      .filter((v) => typeof v === "string" && v.trim() !== "");

export default function EquiposYPlanillasPanel({
  torneo,
  isAdmin = false,
  guardarTorneo,
  slugActivo = ""
}) {
  const urlParams = new URLSearchParams(window.location.search);
  const equipoUrlId = urlParams.get("equipo") || "";
  const esVistaDelegadoAislada = Boolean(equipoUrlId && !isAdmin);

  const deporte = String(torneo?.deporte || torneo?.identidad?.deporte || "futbol").toLowerCase();
  const esRaqueta = deporte === "raqueta";
  const etqEntidad = esRaqueta ? "Jugador / Pareja" : "Equipo";
  const etqEntidades = esRaqueta ? "Jugadores / Parejas" : "Equipos";

  const numGrupos = Math.max(1, Number(torneo?.configuracionDeportiva?.numeroGrupos || 1));
  const letrasGrupos = useMemo(() => {
    if (numGrupos <= 1) return ["General"];
    return ["A", "B", "C", "D", "E", "F", "G", "H"].slice(0, numGrupos);
  }, [numGrupos]);

  const maxJugadoresEquipo = Number(
    torneo?.configuracionDeportiva?.maxJugadoresPorEquipo || (esRaqueta ? 2 : 12)
  );
  const tieneCarneQR = torneo?.reglasJuego?.modulosActivos?.carneDigitalQR !== false;
  const slug = slugActivo || torneo?.slug || urlParams.get("torneo") || "torneo";

  const [nuevoEq, setNuevoEq] = useState({
    nombre: "",
    grupo: numGrupos > 1 ? "A" : "General",
    delegado: "",
    celular: "",
    color: "#10b981"
  });
  const [equipoSelId, setEquipoSelId] = useState(equipoUrlId || "");
  const [copiadoEqId, setCopiadoEqId] = useState("");
  const [subiendoEscudoId, setSubiendoEscudoId] = useState("");
  const [cargaMasivaEquipoId, setCargaMasivaEquipoId] = useState(null);
  const [carneModalData, setCarneModalData] = useState(null);

  const [nuevoJug, setNuevoJug] = useState({
    nombre: "",
    tipoDocumento: "CC",
    documento: "",
    dorsal: "",
    eps: LISTA_EPS[0] || "Sura EPS",
    posicion: ""
  });
  const [errorJug, setErrorJug] = useState("");

  if (!torneo) return null;

  const equiposTodos = torneo.equipos || [];
  const equiposVisibles = esVistaDelegadoAislada
    ? equiposTodos.filter((e) => e.id === equipoUrlId)
    : equiposTodos;

  const equipoSeleccionado =
    equiposVisibles.find((e) => e.id === (esVistaDelegadoAislada ? equipoUrlId : equipoSelId)) ||
    equiposVisibles[0] ||
    null;

  const puedeEditarPlanilla = isAdmin || esVistaDelegadoAislada;

  const handleCrearEquipo = (e) => {
    e.preventDefault();
    if (!nuevoEq.nombre.trim()) return;
    const item = {
      id: `eq_${Date.now()}`,
      nombre: nuevoEq.nombre.trim(),
      grupo: numGrupos === 1 ? "General" : nuevoEq.grupo || "A",
      delegado: nuevoEq.delegado.trim(),
      celular: nuevoEq.celular.trim(),
      color: nuevoEq.color || "#10b981",
      escudoUrl: "",
      jugadores: []
    };
    guardarTorneo({ ...torneo, equipos: [...equiposTodos, item] });
    setNuevoEq({
      nombre: "",
      grupo: numGrupos > 1 ? "A" : "General",
      delegado: "",
      celular: "",
      color: "#10b981"
    });
    setEquipoSelId(item.id);
  };

  const handleEliminarEquipo = (id) => {
    if (!confirm(`¿Eliminar este ${etqEntidad.toLowerCase()} y toda su planilla?`)) return;
    guardarTorneo({
      ...torneo,
      equipos: equiposTodos.filter((e) => e.id !== id)
    });
    if (equipoSelId === id) setEquipoSelId("");
  };

  const handleCambiarGrupo = (id, nuevoGrupo) => {
    guardarTorneo({
      ...torneo,
      equipos: equiposTodos.map((e) => (e.id === id ? { ...e, grupo: nuevoGrupo } : e))
    });
  };

  const handleSubirEscudo = async (eqId, file) => {
    if (!file) return;
    setSubiendoEscudoId(eqId);
    try {
      const escudoUrl = await uploadMediaToCloudinary(file, "torneosts/escudos", "escudo");
      await guardarTorneo({
        ...torneo,
        equipos: equiposTodos.map((e) => (e.id === eqId ? { ...e, escudoUrl } : e))
      });
    } catch (err) {
      alert("Error al subir escudo: " + (err?.message || "intenta de nuevo."));
    } finally {
      setSubiendoEscudoId("");
    }
  };

  const copiarEnlaceDelegado = (eqId) => {
    const link = `${window.location.origin}/?torneo=${slug}&equipo=${eqId}`;
    navigator.clipboard?.writeText(link);
    setCopiadoEqId(eqId);
    setTimeout(() => setCopiadoEqId(""), 2000);
  };

  const handleAgregarJugador = (e) => {
    e.preventDefault();
    if (!equipoSeleccionado) return;
    setErrorJug("");

    const jugadoresActuales = equipoSeleccionado.jugadores || [];
    if (jugadoresActuales.length >= maxJugadoresEquipo) {
      setErrorJug(`Límite alcanzado: máximo ${maxJugadoresEquipo} integrantes por ${etqEntidad.toLowerCase()}.`);
      return;
    }

    const candidato = {
      id: `jug_${Date.now()}`,
      nombre: nuevoJug.nombre.trim(),
      tipoDocumento: nuevoJug.tipoDocumento,
      documento: nuevoJug.documento.trim(),
      dorsal: nuevoJug.dorsal.trim(),
      eps: nuevoJug.eps,
      posicion: nuevoJug.posicion.trim()
    };

    const validacion = validarJugadorColombia(candidato, torneo, equipoSeleccionado.id);
    if (validacion && validacion.valido === false) {
      setErrorJug(validacion.error || "Datos de jugador no válidos.");
      return;
    }

    guardarTorneo({
      ...torneo,
      equipos: equiposTodos.map((eq) =>
        eq.id === equipoSeleccionado.id
          ? { ...eq, jugadores: [...jugadoresActuales, candidato] }
          : eq
      )
    });

    setNuevoJug({
      nombre: "",
      tipoDocumento: "CC",
      documento: "",
      dorsal: "",
      eps: LISTA_EPS[0] || "Sura EPS",
      posicion: ""
    });
  };

  const handleEliminarJugador = (eqId, jugId) => {
    if (!confirm("¿Retirar este integrante de la planilla?")) return;
    guardarTorneo({
      ...torneo,
      equipos: equiposTodos.map((eq) =>
        eq.id === eqId
          ? { ...eq, jugadores: (eq.jugadores || []).filter((j) => j.id !== jugId) }
          : eq
      )
    });
  };

  return (
    <div className="space-y-6 text-xs">
      {esVistaDelegadoAislada && (
        <div className="rounded-2xl bg-cyan-500/10 border border-cyan-500/30 p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-cyan-300 font-bold">
            <ShieldCheck className="w-4 h-4" />
            Portal Exclusivo de Delegado · Solo tienes acceso a la planilla de{" "}
            <span className="text-white">{equipoSeleccionado?.nombre || "tu equipo"}</span>.
          </div>
        </div>
      )}

      {/* 1. INSCRIBIR NUEVO EQUIPO / PAREJA (SOLO ADMIN) */}
      {isAdmin && (
        <form
          onSubmit={handleCrearEquipo}
          className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3"
        >
          <h3 className="text-xs font-black uppercase text-emerald-400 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Inscribir Nuevo {etqEntidad}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
            <input
              type="text"
              required
              placeholder={`Nombre del ${etqEntidad} *`}
              value={nuevoEq.nombre}
              onChange={(e) => setNuevoEq({ ...nuevoEq, nombre: e.target.value })}
              className="lg:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            {numGrupos > 1 && (
              <select
                value={nuevoEq.grupo}
                onChange={(e) => setNuevoEq({ ...nuevoEq, grupo: e.target.value })}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              >
                {letrasGrupos.map((g) => (
                  <option key={g} value={g}>Grupo {g}</option>
                ))}
              </select>
            )}
            <input
              type="text"
              placeholder="Delegado / Capitán"
              value={nuevoEq.delegado}
              onChange={(e) => setNuevoEq({ ...nuevoEq, delegado: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <input
              type="text"
              placeholder="Celular WhatsApp"
              value={nuevoEq.celular}
              onChange={(e) => setNuevoEq({ ...nuevoEq, celular: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
            >
              + Inscribir
            </button>
          </div>
        </form>
      )}

      {/* 2. LISTADO DE EQUIPOS + PLANILLA ACTIVA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Lista izquierda */}
        <div className="space-y-2">
          <h4 className="text-[11px] font-black uppercase text-slate-400 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> {etqEntidades} Inscritos ({equiposVisibles.length})
          </h4>
          {equiposVisibles.length === 0 ? (
            <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5 text-slate-500 text-center">
              No hay {etqEntidades.toLowerCase()} inscritos aún.
            </div>
          ) : (
            <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
              {equiposVisibles.map((eq) => {
                const activo = equipoSeleccionado?.id === eq.id;
                return (
                  <div
                    key={eq.id}
                    onClick={() => !esVistaDelegadoAislada && setEquipoSelId(eq.id)}
                    className={`p-3 rounded-2xl border cursor-pointer transition space-y-2 ${
                      activo
                        ? "bg-slate-800/90 border-cyan-500/60"
                        : "bg-slate-900 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {eq.escudoUrl ? (
                          <img
                            src={eq.escudoUrl}
                            alt={eq.nombre}
                            className="w-9 h-9 rounded-lg object-contain bg-slate-950 p-0.5 shrink-0"
                          />
                        ) : (
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center font-black text-slate-950 shrink-0"
                            style={{ backgroundColor: eq.color || "#10b981" }}
                          >
                            {(eq.nombre || "E").slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-black text-white truncate">{eq.nombre}</p>
                          <p className="text-[10px] text-slate-400">
                            {numGrupos > 1 ? `Grupo ${eq.grupo || "A"} · ` : ""}
                            {(eq.jugadores || []).length}/{maxJugadoresEquipo} inscritos
                          </p>
                        </div>
                      </div>

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEliminarEquipo(eq.id);
                          }}
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400"
                          title={`Eliminar ${etqEntidad}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {isAdmin && (
                      <div
                        className="flex flex-wrap items-center gap-1.5 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => copiarEnlaceDelegado(eq.id)}
                          className="px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-[10px] font-bold inline-flex items-center gap-1"
                        >
                          {copiadoEqId === eq.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {copiadoEqId === eq.id ? "Enlace Copiado" : "Enlace Delegado"}
                        </button>

                        <label className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1">
                          <Upload className="w-3 h-3" />
                          {subiendoEscudoId === eq.id ? "Subiendo..." : "Escudo"}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleSubirEscudo(eq.id, e.target.files?.[0])}
                          />
                        </label>

                        {numGrupos > 1 && (
                          <select
                            value={eq.grupo || "A"}
                            onChange={(e) => handleCambiarGrupo(eq.id, e.target.value)}
                            className="px-1.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[10px] text-white"
                          >
                            {letrasGrupos.map((g) => (
                              <option key={g} value={g}>G.{g}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Planilla derecha */}
        <div className="lg:col-span-2 space-y-4">
          {equipoSeleccionado ? (
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-black text-white">{equipoSeleccionado.nombre}</h3>
                  <p className="text-[11px] text-slate-400">
                    Planilla oficial ({(equipoSeleccionado.jugadores || []).length}/{maxJugadoresEquipo})
                    {equipoSeleccionado.delegado ? ` · Delegado: ${equipoSeleccionado.delegado}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {puedeEditarPlanilla && (
                    <button
                      type="button"
                      onClick={() => setCargaMasivaEquipoId(equipoSeleccionado.id)}
                      className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold inline-flex items-center gap-1.5"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" /> Carga Masiva
                    </button>
                  )}

                  {tieneCarneQR && (equipoSeleccionado.jugadores || []).length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          generarPlanillaCarnesQRCanvas(torneo, equipoSeleccionado, slug)
                        }
                        className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 font-bold inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" /> Planilla Carnés QR
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          compartirCarnesQRWhatsApp(torneo, equipoSeleccionado, slug)
                        }
                        className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> Enviar Carnés WA
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Formulario agregar jugador */}
              {puedeEditarPlanilla && (
                <form
                  onSubmit={handleAgregarJugador}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
                >
                  <p className="text-[11px] font-black text-cyan-400 flex items-center gap-1.5">
                    <UserPlus className="w-3.5 h-3.5" /> Registrar Integrante (Validación Documento + EPS Colombia)
                  </p>
                  {errorJug && (
                    <div className="p-2 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-[11px] font-bold">
                      {errorJug}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Nombre completo *"
                      value={nuevoJug.nombre}
                      onChange={(e) => setNuevoJug({ ...nuevoJug, nombre: e.target.value })}
                      className="lg:col-span-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                    />
                    <select
                      value={nuevoJug.tipoDocumento}
                      onChange={(e) => setNuevoJug({ ...nuevoJug, tipoDocumento: e.target.value })}
                      className="px-2 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                    >
                      <option value="CC">CC</option>
                      <option value="TI">TI</option>
                      <option value="CE">CE</option>
                      <option value="PPT">PPT</option>
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="N° Documento *"
                      value={nuevoJug.documento}
                      onChange={(e) => setNuevoJug({ ...nuevoJug, documento: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                    />
                    <select
                      value={nuevoJug.eps}
                      onChange={(e) => setNuevoJug({ ...nuevoJug, eps: e.target.value })}
                      className="px-2 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                    >
                      {LISTA_EPS.map((eps) => (
                        <option key={eps} value={eps}>{eps}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Dorsal #"
                      value={nuevoJug.dorsal}
                      onChange={(e) => setNuevoJug({ ...nuevoJug, dorsal: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
                    >
                      + Agregar a Planilla
                    </button>
                  </div>
                </form>
              )}

              {/* Tabla de jugadores */}
              {(equipoSeleccionado.jugadores || []).length === 0 ? (
                <p className="text-slate-500 text-center py-6">
                  Aún no hay jugadores registrados en {equipoSeleccionado.nombre}.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                        <th className="py-2 px-2">#</th>
                        <th className="py-2 px-2">Jugador</th>
                        <th className="py-2 px-2">Documento</th>
                        <th className="py-2 px-2">EPS</th>
                        <th className="py-2 px-2 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(equipoSeleccionado.jugadores || []).map((jug, idx) => (
                        <tr key={jug.id || idx} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                          <td className="py-2 px-2 font-mono text-amber-300 font-bold">
                            {jug.dorsal || idx + 1}
                          </td>
                          <td className="py-2 px-2 font-bold text-white">{jug.nombre}</td>
                          <td className="py-2 px-2 text-slate-300 font-mono">
                            {jug.tipoDocumento || "CC"} {jug.documento || "—"}
                          </td>
                          <td className="py-2 px-2 text-slate-400">{jug.eps || "—"}</td>
                          <td className="py-2 px-2 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {tieneCarneQR && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCarneModalData({ jugador: jug, equipo: equipoSeleccionado })
                                  }
                                  className="px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 font-bold inline-flex items-center gap-1"
                                  title="Ver Carné Digital QR"
                                >
                                  <QrCode className="w-3.5 h-3.5" /> Carné QR
                                </button>
                              )}
                              {puedeEditarPlanilla && (
                                <button
                                  type="button"
                                  onClick={() => handleEliminarJugador(equipoSeleccionado.id, jug.id)}
                                  className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-8 text-center text-slate-500">
              Selecciona o inscribe un {etqEntidad.toLowerCase()} para gestionar su planilla y Carnés QR.
            </div>
          )}
        </div>
      </div>

      {/* MODAL CARGA MASIVA */}
      {cargaMasivaEquipoId && (
        <CargaMasivaJugadoresModal
          torneo={torneo}
          equipo={equiposTodos.find((eq) => eq.id === cargaMasivaEquipoId)}
          maxJugadoresEquipo={maxJugadoresEquipo}
          esDelegado={esVistaDelegadoAislada}
          onClose={() => setCargaMasivaEquipoId(null)}
          onConfirmarCarga={(eqId, nuevosJugadores) => {
            const nuevosEquipos = equiposTodos.map((eq) =>
              eq.id === eqId
                ? { ...eq, jugadores: [...(eq.jugadores || []), ...nuevosJugadores] }
                : eq
            );
            guardarTorneo({ ...torneo, equipos: nuevosEquipos });
          }}
        />
      )}

      {/* MODAL CARNÉ DIGITAL QR */}
      {carneModalData && (
        <CarneDigitalModal
          torneo={torneo}
          slug={slug}
          jugador={carneModalData.jugador}
          equipo={carneModalData.equipo}
          suspendidoInfo={null}
          onClose={() => setCarneModalData(null)}
        />
      )}
    </div>
  );
}
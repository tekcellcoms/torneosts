import React, { useState } from "react";
import { MapPin, Shuffle, Upload, Copy, Check, Plus, Trash2, Shield, ExternalLink } from "lucide-react";
import { uploadMediaToCloudinary } from "../../firebase";

const CATEGORIAS_OFICIALES = [
  { id: "infantil", label: "Infantil" },
  { id: "juvenil", label: "Juvenil" },
  { id: "unica", label: "Única / Libre" },
  { id: "veteranos_35", label: "Veteranos desde 35" },
  { id: "veteranos_40", label: "Veteranos desde 40" },
  { id: "master_45", label: "Máster desde 45" }
];

export default function ConfiguracionGeneralPanel({ torneo, guardarTorneo }) {
  const [nuevaSede, setNuevaSede] = useState({ nombre: "", direccion: "", mapsUrl: "" });
  const [subiendoLogo, setSubiendoLogo] = useState(false);
  const [copiadoPlanillero, setCopiadoPlanillero] = useState(false);

  if (!torneo) return null;

  const torneoIniciado = (torneo.partidos || []).some((p) => p.estado === "jugado");
  const cfgDep = torneo.configuracionDeportiva || {};
  const sedes = torneo.sedes || [];
  const slugActual =
    torneo.slug || new URLSearchParams(window.location.search).get("torneo") || "torneo";
  const urlPlanillero = `${window.location.origin}/?torneo=${slugActual}&modo=planillero`;

  const handleSubirLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubiendoLogo(true);
    try {
      const logoUrl = await uploadMediaToCloudinary(file, "torneosts/logos", "logo");
      await guardarTorneo({
        ...torneo,
        identidad: { ...torneo.identidad, logoUrl }
      });
      alert("✓ Logo del torneo actualizado.");
    } catch (err) {
      alert("Error al subir logo: " + (err?.message || "intenta nuevamente."));
    } finally {
      setSubiendoLogo(false);
      e.target.value = "";
    }
  };

  const ejecutarSorteoGrupos = () => {
    if (torneoIniciado) {
      alert("El torneo ya inició (existen partidos jugados). La estructura de grupos está bloqueada.");
      return;
    }
    const equipos = [...(torneo.equipos || [])];
    if (equipos.length < 2) {
      alert("Inscribe al menos 2 equipos para ejecutar el sorteo automático.");
      return;
    }
    const numGrupos = Math.max(1, Number(cfgDep.numeroGrupos || 1));
    if (!confirm(`¿Sortear aleatoriamente ${equipos.length} equipo(s) en ${numGrupos} grupo(s)?`)) {
      return;
    }
    for (let i = equipos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [equipos[i], equipos[j]] = [equipos[j], equipos[i]];
    }
    const letras = ["A", "B", "C", "D", "E", "F", "G", "H"];
    const actualizados = equipos.map((eq, idx) => ({
      ...eq,
      grupo: numGrupos === 1 ? "General" : letras[idx % numGrupos]
    }));
    guardarTorneo({ ...torneo, equipos: actualizados });
    alert(`✓ Sorteo completado: ${actualizados.length} equipos asignados.`);
  };

  const agregarSede = (e) => {
    e.preventDefault();
    if (!nuevaSede.nombre.trim()) return;
    const item = {
      id: `sede_${Date.now()}`,
      nombre: nuevaSede.nombre.trim(),
      direccion: nuevaSede.direccion.trim(),
      mapsUrl: nuevaSede.mapsUrl.trim()
    };
    guardarTorneo({ ...torneo, sedes: [...sedes, item] });
    setNuevaSede({ nombre: "", direccion: "", mapsUrl: "" });
  };

  const copiarUrlPlanillero = () => {
    navigator.clipboard?.writeText(urlPlanillero);
    setCopiadoPlanillero(true);
    setTimeout(() => setCopiadoPlanillero(false), 2000);
  };

  return (
    <div className="space-y-6 text-xs">
      {/* 1. IDENTIDAD, LOGO Y CATEGORÍA */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <h3 className="text-sm font-black text-white">Identidad, Logo y Categoría del Torneo</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-slate-400 mb-1">Nombre del Campeonato</label>
            <input
              type="text"
              value={torneo.identidad?.nombre || ""}
              onChange={(e) =>
                guardarTorneo({
                  ...torneo,
                  identidad: { ...torneo.identidad, nombre: e.target.value }
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Categoría Oficial</label>
            <select
              value={torneo.identidad?.categoria || "unica"}
              onChange={(e) =>
                guardarTorneo({
                  ...torneo,
                  identidad: { ...torneo.identidad, categoria: e.target.value }
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              {CATEGORIAS_OFICIALES.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Ciudad / Localidad</label>
            <input
              type="text"
              value={torneo.identidad?.ciudad || ""}
              onChange={(e) =>
                guardarTorneo({
                  ...torneo,
                  identidad: { ...torneo.identidad, ciudad: e.target.value }
                })
              }
              placeholder="Bogotá D.C."
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Celular WhatsApp Organizador</label>
            <input
              type="text"
              value={torneo.identidad?.celularContacto || ""}
              onChange={(e) =>
                guardarTorneo({
                  ...torneo,
                  identidad: { ...torneo.identidad, celularContacto: e.target.value }
                })
              }
              placeholder="3001234567"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {torneo.identidad?.logoUrl && (
            <img
              src={torneo.identidad.logoUrl}
              alt="Logo"
              className="w-12 h-12 rounded-xl object-contain bg-slate-950 border border-slate-800 p-1"
            />
          )}
          <label className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer inline-flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            {subiendoLogo ? "Subiendo logo..." : "Cambiar Logo del Torneo"}
            <input type="file" accept="image/*" disabled={subiendoLogo} onChange={handleSubirLogo} className="hidden" />
          </label>
        </div>
      </div>

      {/* 2. ESTRUCTURA DE GRUPOS, FASES Y SORTEO AUTOMÁTICO */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-white">Estructura de Fases y Sorteo Automático</h3>
            <p className="text-[11px] text-slate-400">
              {torneoIniciado
                ? "🔒 Estructura bloqueada automáticamente porque el torneo ya tiene partidos jugados."
                : "Configurable libremente antes del primer resultado oficial."}
            </p>
          </div>
          <button
            type="button"
            disabled={torneoIniciado}
            onClick={ejecutarSorteoGrupos}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black inline-flex items-center gap-1.5"
          >
            <Shuffle className="w-3.5 h-3.5" /> Ejecutar Sorteo Automático de Grupos
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-slate-400 mb-1">Número de Grupos</label>
            <select
              disabled={torneoIniciado}
              value={Number(cfgDep.numeroGrupos || 1)}
              onChange={(e) =>
                guardarTorneo({
                  ...torneo,
                  configuracionDeportiva: { ...cfgDep, numeroGrupos: Number(e.target.value) }
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white disabled:opacity-50"
            >
              <option value={1}>1 · Tabla Única General</option>
              <option value={2}>2 · Grupos A y B</option>
              <option value={3}>3 · Grupos A, B y C</option>
              <option value={4}>4 · Grupos A, B, C y D</option>
              <option value={6}>6 · Grupos A a F</option>
              <option value={8}>8 · Grupos A a H</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Sistema de Fases</label>
            <select
              disabled={torneoIniciado}
              value={cfgDep.fasesTorneo || "grupos_y_eliminacion"}
              onChange={(e) =>
                guardarTorneo({
                  ...torneo,
                  configuracionDeportiva: { ...cfgDep, fasesTorneo: e.target.value }
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white disabled:opacity-50"
            >
              <option value="grupos_y_eliminacion">Grupos + Eliminación Directa</option>
              <option value="grupos_y_llaves_ida_vuelta">Grupos + Llaves Ida y Vuelta</option>
              <option value="todos_contra_todos_final">Todos contra Todos + Final</option>
              <option value="eliminacion_directa">Eliminación Directa Pura</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Máx. Jugadores por Equipo</label>
            <input
              type="number"
              min={1}
              max={30}
              value={Number(cfgDep.maxJugadoresPorEquipo || 12)}
              onChange={(e) =>
                guardarTorneo({
                  ...torneo,
                  configuracionDeportiva: { ...cfgDep, maxJugadoresPorEquipo: Number(e.target.value) }
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Clasifican por Grupo</label>
            <input
              type="number"
              min={1}
              max={16}
              value={Number(cfgDep.clasificadosPorGrupo || 4)}
              onChange={(e) =>
                guardarTorneo({
                  ...torneo,
                  configuracionDeportiva: { ...cfgDep, clasificadosPorGrupo: Number(e.target.value) }
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
        </div>
      </div>

      {/* 3. ACCESO DIRECTO MODO PLANILLERO / MESA EN CANCHA */}
      <div className="rounded-2xl bg-slate-900 border border-cyan-500/30 p-5 space-y-3">
        <h3 className="text-sm font-black text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-cyan-400" /> Enlace Directo para Planillero / Mesa en Cancha
        </h3>
        <p className="text-[11px] text-slate-400">
          Comparte este enlace con tu árbitro o planillero para que solo cargue actas y marcadores sin acceso a Tesorería ni Configuración.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            readOnly
            value={urlPlanillero}
            className="flex-1 min-w-[220px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono"
          />
          <button
            type="button"
            onClick={copiarUrlPlanillero}
            className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black inline-flex items-center gap-1.5"
          >
            {copiadoPlanillero ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiadoPlanillero ? "Copiado" : "Copiar Enlace"}
          </button>
        </div>
      </div>

      {/* 4. SEDES / CANCHAS CON GOOGLE MAPS */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <h3 className="text-sm font-black text-white flex items-center gap-2">
          <MapPin className="w-4 h-4 text-emerald-400" /> Sedes / Escenarios Deportivos (Google Maps / Waze)
        </h3>
        <form onSubmit={agregarSede} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="text"
            required
            placeholder="Nombre escenario / coliseo *"
            value={nuevaSede.nombre}
            onChange={(e) => setNuevaSede({ ...nuevaSede, nombre: e.target.value })}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
          <input
            type="text"
            placeholder="Dirección o barrio"
            value={nuevaSede.direccion}
            onChange={(e) => setNuevaSede({ ...nuevaSede, direccion: e.target.value })}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
          <input
            type="url"
            placeholder="Enlace Google Maps / Waze"
            value={nuevaSede.mapsUrl}
            onChange={(e) => setNuevaSede({ ...nuevaSede, mapsUrl: e.target.value })}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black inline-flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Agregar Sede
          </button>
        </form>

        {sedes.length > 0 && (
          <div className="space-y-2">
            {sedes.map((s) => (
              <div
                key={s.id || s.nombre}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800"
              >
                <div>
                  <p className="font-bold text-white">{s.nombre}</p>
                  {s.direccion && <p className="text-[11px] text-slate-400">{s.direccion}</p>}
                </div>
                <div className="flex items-center gap-2">
                  {s.mapsUrl && (
                    <a
                      href={s.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 font-bold inline-flex items-center gap-1"
                    >
                      Abrir GPS <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      guardarTorneo({ ...torneo, sedes: sedes.filter((x) => (x.id || x.nombre) !== (s.id || s.nombre)) })
                    }
                    className="p-1.5 rounded-lg bg-red-500/15 text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
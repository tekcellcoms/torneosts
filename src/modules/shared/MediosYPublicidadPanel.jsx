import React, { useState } from "react";
import { Megaphone, Radio, Share2, Upload, Trash2, Palette, ExternalLink } from "lucide-react";
import { uploadMediaToCloudinary } from "../../firebase";

const REDES_DEF = [
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/tu_torneo" },
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/tu_torneo" },
  { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@tu_torneo" },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@tu_torneo" }
];

export default function MediosYPublicidadPanel({ torneo, guardarTorneo }) {
  const [nombrePat, setNombrePat] = useState("");
  const [urlPat, setUrlPat] = useState("");
  const [subiendoPat, setSubiendoPat] = useState(false);

  if (!torneo) return null;

  const mods = torneo.reglasJuego?.modulosActivos || {};
  const tienePublicidadPropia =
    mods.publicidadPropia === true || mods.publicidadPropiaHabilitada === true;
  const tienePlacasPro = mods.placasGraficasPro === true;

  const placaCfg = torneo.identidad?.placaConfig || {
    titulo: "PRÓXIMA JORNADA / RESULTADOS",
    subtitulo: torneo.identidad?.nombre || "",
    colorAcento: "#10b981",
    mostrarPatrocinadores: true
  };

  const patrocinadores = torneo.identidad?.patrocinadores || [];
  const transmision = torneo.transmisionEnVivo || {
    activa: false,
    plataforma: "youtube",
    urlTransmision: "",
    tituloTransmision: ""
  };
  const redes = torneo.identidad?.redesSociales || {};

  const actualizarPlaca = (patch) => {
    guardarTorneo({
      ...torneo,
      identidad: {
        ...torneo.identidad,
        placaConfig: { ...placaCfg, ...patch }
      }
    });
  };

  const handleSubirPatrocinador = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubiendoPat(true);
    try {
      const logoUrl = await uploadMediaToCloudinary(file, "torneosts/patrocinadores", "patrocinador");
      const nuevo = {
        id: `pat_${Date.now()}`,
        nombre: nombrePat.trim() || "Patrocinador Oficial",
        url: urlPat.trim(),
        logoUrl
      };
      await guardarTorneo({
        ...torneo,
        identidad: {
          ...torneo.identidad,
          patrocinadores: [...patrocinadores, nuevo]
        }
      });
      setNombrePat("");
      setUrlPat("");
      alert("✓ Patrocinador publicado en el banner y placas del campeonato.");
    } catch (err) {
      alert("Error al subir el logo del patrocinador: " + (err?.message || "intenta de nuevo."));
    } finally {
      setSubiendoPat(false);
      e.target.value = "";
    }
  };

  const eliminarPatrocinador = (id) => {
    if (!confirm("¿Eliminar este patrocinador del torneo?")) return;
    guardarTorneo({
      ...torneo,
      identidad: {
        ...torneo.identidad,
        patrocinadores: patrocinadores.filter((p) => p.id !== id)
      }
    });
  };

  return (
    <div className="space-y-6 text-xs">
      {/* 1. ESTUDIO PERSONALIZADOR DE PLACA GRÁFICA PRO */}
      <div className="rounded-2xl bg-slate-900 border border-cyan-500/30 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Palette className="w-4 h-4 text-cyan-400" /> Estudio Personalizador de Placa Gráfica Pro
            </h3>
            <p className="text-[11px] text-slate-400">
              Define el estilo visual de las placas PNG de Tablas y Próxima Jornada listas para estados de WhatsApp e Instagram.
            </p>
          </div>
          {!tienePlacasPro && (
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold">
              Add-on Placas Pro inactivo en tu plan
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-slate-400 mb-1">Título Principal de Placa</label>
            <input
              type="text"
              value={placaCfg.titulo || ""}
              onChange={(e) => actualizarPlaca({ titulo: e.target.value })}
              placeholder="PRÓXIMA JORNADA / RESULTADOS"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Subtítulo / Eslogan</label>
            <input
              type="text"
              value={placaCfg.subtitulo || ""}
              onChange={(e) => actualizarPlaca({ subtitulo: e.target.value })}
              placeholder="Edición 2026"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className="block text-slate-400 mb-1">Color Acento</label>
              <input
                type="color"
                value={placaCfg.colorAcento || "#10b981"}
                onChange={(e) => actualizarPlaca({ colorAcento: e.target.value })}
                className="w-full h-9 rounded-xl bg-slate-950 border border-slate-800 p-1 cursor-pointer"
              />
            </div>
            <label className="flex items-center gap-2 pb-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={placaCfg.mostrarPatrocinadores !== false}
                onChange={(e) => actualizarPlaca({ mostrarPatrocinadores: e.target.checked })}
                className="accent-emerald-500"
              />
              Incluir sponsors
            </label>
          </div>
        </div>
      </div>

      {/* 2. PUBLICIDAD PROPIA Y PATROCINADORES DEL TORNEO */}
      <div className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-emerald-400" /> Publicidad Propia y Patrocinadores del Torneo
            </h3>
            <p className="text-[11px] text-slate-400">
              Sube los logos o banners de tus patrocinadores (PNG/JPG/WebP). Se mostrarán en el banner interno y placas del campeonato.
            </p>
          </div>
          {!tienePublicidadPropia && (
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold">
              Activable desde Consola Master (Publicidad Propia)
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            value={nombrePat}
            onChange={(e) => setNombrePat(e.target.value)}
            placeholder="Nombre del Patrocinador *"
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
          <input
            type="url"
            value={urlPat}
            onChange={(e) => setUrlPat(e.target.value)}
            placeholder="Enlace web o WhatsApp (opcional)"
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
          <label className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-center cursor-pointer inline-flex items-center justify-center gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            {subiendoPat ? "Subiendo..." : "Subir Logo / Banner"}
            <input
              type="file"
              accept="image/*"
              disabled={subiendoPat}
              onChange={handleSubirPatrocinador}
              className="hidden"
            />
          </label>
        </div>

        {patrocinadores.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
            {patrocinadores.map((pat) => (
              <div
                key={pat.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {pat.logoUrl && (
                    <img
                      src={pat.logoUrl}
                      alt={pat.nombre}
                      className="w-10 h-10 rounded-lg object-contain bg-white/5 p-1 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{pat.nombre}</p>
                    {pat.url && (
                      <a
                        href={pat.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] text-cyan-400 hover:underline inline-flex items-center gap-1 truncate"
                      >
                        Ver enlace <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => eliminarPatrocinador(pat.id)}
                  className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-500 italic">Aún no has cargado patrocinadores propios en este torneo.</p>
        )}
      </div>

      {/* 3. TRANSMISIÓN EN VIVO */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Radio className="w-4 h-4 text-red-400" /> Transmisión en Vivo (YouTube / Facebook / Twitch / Kick)
          </h3>
          <label className="inline-flex items-center gap-2 font-bold text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={!!transmision.activa}
              onChange={(e) =>
                guardarTorneo({
                  ...torneo,
                  transmisionEnVivo: { ...transmision, activa: e.target.checked }
                })
              }
              className="accent-red-500"
            />
            Mostrar en vivo en el torneo
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={transmision.plataforma || "youtube"}
            onChange={(e) =>
              guardarTorneo({
                ...torneo,
                transmisionEnVivo: { ...transmision, plataforma: e.target.value }
              })
            }
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          >
            <option value="youtube">YouTube Live</option>
            <option value="facebook">Facebook Live</option>
            <option value="twitch">Twitch</option>
            <option value="kick">Kick</option>
          </select>
          <input
            type="text"
            value={transmision.tituloTransmision || ""}
            onChange={(e) =>
              guardarTorneo({
                ...torneo,
                transmisionEnVivo: { ...transmision, tituloTransmision: e.target.value }
              })
            }
            placeholder="Título (ej. Gran Final en Vivo)"
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
          <input
            type="url"
            value={transmision.urlTransmision || ""}
            onChange={(e) =>
              guardarTorneo({
                ...torneo,
                transmisionEnVivo: { ...transmision, urlTransmision: e.target.value }
              })
            }
            placeholder="https://youtube.com/live/..."
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
        </div>
      </div>

      {/* 4. REDES SOCIALES DEL ORGANIZADOR */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <h3 className="text-sm font-black text-white flex items-center gap-2">
          <Share2 className="w-4 h-4 text-cyan-400" /> Redes Sociales del Organizador
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {REDES_DEF.map((red) => {
            const actual = redes[red.key] || { activa: false, url: "" };
            return (
              <div key={red.key} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{red.label}</span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!actual.activa}
                      onChange={(e) =>
                        guardarTorneo({
                          ...torneo,
                          identidad: {
                            ...torneo.identidad,
                            redesSociales: {
                              ...redes,
                              [red.key]: { ...actual, activa: e.target.checked }
                            }
                          }
                        })
                      }
                      className="accent-cyan-500"
                    />
                    Visible
                  </label>
                </div>
                <input
                  type="url"
                  value={actual.url || ""}
                  placeholder={red.placeholder}
                  onChange={(e) =>
                    guardarTorneo({
                      ...torneo,
                      identidad: {
                        ...torneo.identidad,
                        redesSociales: {
                          ...redes,
                          [red.key]: { ...actual, url: e.target.value }
                        }
                      }
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
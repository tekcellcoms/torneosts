import React, { useMemo, useState } from "react";
import { Newspaper, Plus, Trash2, Upload, Calendar } from "lucide-react";
import { uploadMediaToCloudinary } from "../../firebase";

const CATEGORIAS_DEFAULT = [
  "Flyer Oficial",
  "Fecha Especial",
  "Comunicado Oficial",
  "Cambio de Programación",
  "Resolución / Reglamento"
];

export default function NoticiasPanel({ torneo, isAdmin = false, guardarTorneo, slugActivo = "" }) {
  const [form, setForm] = useState({
    categoria: "Flyer Oficial",
    titulo: "",
    descripcion: "",
    fechaEvento: "",
    imagenUrl: ""
  });
  const [subiendo, setSubiendo] = useState(false);

  const items = useMemo(() => {
    const rawNot = Array.isArray(torneo?.noticias) ? torneo.noticias : [];
    const rawCom = Array.isArray(torneo?.comunicados) ? torneo.comunicados : [];
    const mapa = new Map();
    [...rawCom, ...rawNot].forEach((item, idx) => {
      if (!item) return;
      const key = item.id || `legacy_${idx}_${item.titulo || ""}`;
      if (!mapa.has(key)) mapa.set(key, item);
    });
    return Array.from(mapa.values());
  }, [torneo]);

  const persistirLista = (nuevaLista) => {
    const updated = { ...torneo, noticias: nuevaLista };
    if (Array.isArray(torneo?.comunicados)) {
      updated.comunicados = nuevaLista;
    }
    guardarTorneo(updated);
  };

  const handleSubirFlyer = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubiendo(true);
    try {
      const folderSlug = slugActivo || torneo?.slug || "general";
      const url = await uploadMediaToCloudinary(file, `torneosts/${folderSlug}/flyers`, "flyer");
      if (url) {
        setForm((prev) => ({ ...prev, imagenUrl: url }));
      }
    } catch (err) {
      alert("Error al subir imagen o flyer: " + (err?.message || "intenta de nuevo."));
    } finally {
      setSubiendo(false);
      e.target.value = "";
    }
  };

  const publicar = (e) => {
    e.preventDefault();
    if (!form.titulo.trim()) return;
    const fechaHoy = new Date().toISOString().split("T")[0];
    const nuevo = {
      id: `not_${Date.now()}`,
      categoria: form.categoria,
      tipo: form.categoria,
      titulo: form.titulo.trim(),
      descripcion: form.descripcion.trim(),
      contenido: form.descripcion.trim(),
      fechaEvento: form.fechaEvento || fechaHoy,
      fecha: form.fechaEvento || fechaHoy,
      imagenUrl: form.imagenUrl || ""
    };
    persistirLista([nuevo, ...items]);
    setForm({
      categoria: "Flyer Oficial",
      titulo: "",
      descripcion: "",
      fechaEvento: "",
      imagenUrl: ""
    });
  };

  const eliminar = (itemEliminar) => {
    if (!confirm(`¿Eliminar "${itemEliminar.titulo || "este comunicado"}"?`)) return;
    const nueva = items.filter((it) => it !== itemEliminar && it.id !== itemEliminar.id);
    persistirLista(nueva);
  };

  return (
    <div className="space-y-5 text-xs">
      {isAdmin && (
        <form onSubmit={publicar} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <h3 className="text-xs font-black uppercase text-emerald-400 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Publicar Flyer, Imagen, Fecha Especial o Comunicado Oficial
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={form.categoria}
              onChange={(e) => setForm({ ...form, categoria: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              {CATEGORIAS_DEFAULT.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <input
              type="text"
              required
              placeholder="Título del flyer o comunicado *"
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value.slice(0, 80) })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />

            <input
              type="date"
              value={form.fechaEvento}
              onChange={(e) => setForm({ ...form, fechaEvento: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>

          <textarea
            rows={3}
            placeholder="Descripción, detalles del evento, premiación o resolución oficial..."
            value={form.descripcion}
            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 hover:border-emerald-500/50 text-slate-200 cursor-pointer font-bold">
              <Upload className="w-4 h-4 text-emerald-400" />
              <span>
                {subiendo
                  ? "Subiendo flyer..."
                  : form.imagenUrl
                  ? "Flyer / Imagen cargada ✓"
                  : "Adjuntar Imagen o Flyer"}
              </span>
              <input
                type="file"
                accept="image/*"
                disabled={subiendo}
                onChange={handleSubirFlyer}
                className="hidden"
              />
            </label>

            <button
              type="submit"
              disabled={subiendo}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
            >
              Publicar en Cartelera
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <h3 className="text-xs font-black uppercase text-slate-300 flex items-center gap-1.5">
          <Newspaper className="w-4 h-4 text-emerald-400" /> Cartelera Oficial ({items.length})
        </h3>

        {items.length === 0 ? (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-slate-500">
            Aún no hay comunicados, eventos ni flyers publicados en este campeonato.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((com, idx) => {
              const badge = com.categoria || com.tipo || "Comunicado";
              const fecha = com.fechaEvento || com.fecha || "";
              const texto = com.descripcion || com.contenido || "";
              return (
                <article
                  key={com.id || idx}
                  className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden flex flex-col"
                >
                  {com.imagenUrl && (
                    <a
                      href={com.imagenUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block bg-slate-950 border-b border-slate-800"
                    >
                      <img
                        src={com.imagenUrl}
                        alt={com.titulo || "Flyer oficial"}
                        className="w-full max-h-72 object-contain mx-auto"
                      />
                    </a>
                  )}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-black text-[10px] uppercase">
                          {badge}
                        </span>
                        <div className="flex items-center gap-2">
                          {fecha && (
                            <span className="text-[10px] text-slate-400 font-mono inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {fecha}
                            </span>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => eliminar(com)}
                              className="p-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                              title="Eliminar publicación"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <h4 className="text-base font-extrabold text-white mt-2">{com.titulo}</h4>
                      {texto && (
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed whitespace-pre-line">{texto}</p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
import React, { useState } from "react";
import { Newspaper, Plus, Trash2 } from "lucide-react";

export default function NoticiasPanel({ torneo, isAdmin = false, guardarTorneo }) {
  const [form, setForm] = useState({ titulo: "", contenido: "", tipo: "comunicado" });
  const noticias = torneo?.noticias || [];

  const publicar = (e) => {
    e.preventDefault();
    if (!form.titulo.trim() || !form.contenido.trim()) return;
    const nueva = {
      id: `not_${Date.now()}`,
      titulo: form.titulo.trim(),
      contenido: form.contenido.trim(),
      tipo: form.tipo,
      fecha: new Date().toISOString().split("T")[0]
    };
    guardarTorneo({ ...torneo, noticias: [nueva, ...noticias] });
    setForm({ titulo: "", contenido: "", tipo: "comunicado" });
  };

  return (
    <div className="space-y-5 text-xs">
      {isAdmin && (
        <form onSubmit={publicar} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <h3 className="text-xs font-black uppercase text-emerald-400 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Publicar Comunicado o Evento Oficial
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              placeholder="Título del aviso *"
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <select
              value={form.tipo}
              onChange={(e) => setForm({ ...form, tipo: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              <option value="comunicado">Comunicado Oficial</option>
              <option value="programacion">Cambio de Programación</option>
              <option value="resolucion">Resolución / Reglamento</option>
              <option value="evento">Evento Especial</option>
            </select>
          </div>
          <textarea
            rows={3}
            required
            placeholder="Redacta el mensaje para delegados, jugadores e hinchas..."
            value={form.contenido}
            onChange={(e) => setForm({ ...form, contenido: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
            >
              Publicar Comunicado
            </button>
          </div>
        </form>
      )}

      {noticias.length === 0 ? (
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-8 text-center text-slate-400">
          <Newspaper className="w-7 h-7 mx-auto mb-2 text-slate-600" />
          No hay comunicados publicados todavía en este campeonato.
        </div>
      ) : (
        <div className="space-y-3">
          {noticias.map((n) => (
            <div key={n.id} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                    {n.tipo || "comunicado"} · {n.fecha}
                  </span>
                  <h4 className="text-sm font-black text-white mt-1.5">{n.titulo}</h4>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => guardarTorneo({ ...torneo, noticias: noticias.filter((x) => x.id !== n.id) })}
                    className="p-1.5 rounded-lg bg-red-500/15 text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <p className="text-slate-300 whitespace-pre-line leading-relaxed">{n.contenido}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
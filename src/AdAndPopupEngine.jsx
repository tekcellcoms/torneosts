import React, { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";
import { X, ExternalLink, Megaphone } from "lucide-react";

export default function AdAndPopupEngine({
  mode = "banner_horizontal",
  currentPage = "portada",
  torneoSlug = null,
  modalidad = "todas",
  categoria = "todas",
  isLiveActive = false
}) {
  const [ads, setAds] = useState([]);
  const [popups, setPopups] = useState([]);
  const [activePopup, setActivePopup] = useState(null);

  useEffect(() => {
    const unsubAds = onSnapshot(
      doc(db, "configuracion_web", "publicidad"),
      (snap) => {
        if (snap.exists() && Array.isArray(snap.data().campanas)) {
          setAds(snap.data().campanas.filter((c) => c.activa));
        }
      },
      () => {}
    );

    const unsubPopups = onSnapshot(
      doc(db, "configuracion_web", "popups"),
      (snap) => {
        if (snap.exists() && Array.isArray(snap.data().lista)) {
          setPopups(snap.data().lista.filter((p) => p.activo));
        }
      },
      () => {}
    );

    return () => {
      unsubAds();
      unsubPopups();
    };
  }, []);

  useEffect(() => {
    if (mode !== "popup" || popups.length === 0) return;

    const match = popups.find((p) => {
      const dest = p.segmentacion?.destino || "portada";
      if (dest === "portada" && currentPage !== "portada") return false;
      if (dest === "todos_los_torneos" && currentPage !== "torneo") return false;
      if (
        dest === "torneo_especifico" &&
        !(p.segmentacion?.torneosSlugs || []).includes(torneoSlug)
      ) {
        return false;
      }

      const freq = p.comportamiento?.frecuencia || "una_vez_por_sesion";
      const storageKey = `torneosts_popup_${p.id}`;
      if (freq === "una_vez_por_sesion" && sessionStorage.getItem(storageKey)) return false;
      if (freq === "cada_24h") {
        const last = localStorage.getItem(storageKey);
        if (last && Date.now() - Number(last) < 86400000) return false;
      }
      return true;
    });

    if (match) {
      const delay = (match.comportamiento?.retrasoSegundos ?? 2) * 1000;
      const timer = setTimeout(() => setActivePopup(match), delay);
      return () => clearTimeout(timer);
    } else {
      setActivePopup(null);
    }
  }, [mode, popups, currentPage, torneoSlug]);

  const closePopup = () => {
    if (!activePopup) return;
    const key = `torneosts_popup_${activePopup.id}`;
    sessionStorage.setItem(key, "1");
    localStorage.setItem(key, String(Date.now()));
    setActivePopup(null);
  };

  if (mode === "popup") {
    if (!activePopup) return null;
    const isBottomToast = isLiveActive && activePopup.comportamiento?.modoNoIntrusivoEnVivo;

    if (isBottomToast) {
      return (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm bg-slate-900 border border-emerald-500/40 rounded-2xl p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
                Aviso Oficial
              </span>
              <h4 className="font-bold text-white text-sm mt-0.5">{activePopup.titulo}</h4>
              <p className="text-xs text-slate-300 mt-1">{activePopup.mensaje}</p>
            </div>
            <button onClick={closePopup} className="text-slate-400 hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
          {activePopup.urlDestino && (
            <a
              href={activePopup.urlDestino}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold bg-emerald-500 text-slate-950 px-3 py-1.5 rounded-lg"
            >
              {activePopup.textoBoton || "Ver más"} <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      );
    }

    return (
      <div
        onClick={closePopup}
        className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl"
        >
          <button
            onClick={closePopup}
            aria-label="Cerrar aviso"
            className="absolute top-3 right-3 z-10 bg-slate-950/80 hover:bg-slate-800 text-white p-2 rounded-full"
          >
            <X className="w-4 h-4" />
          </button>
          {activePopup.imagenUrl && (
            <img
              src={activePopup.imagenUrl}
              alt={activePopup.titulo}
              className="w-full max-h-64 object-cover"
            />
          )}
          <div className="p-6">
            <h3 className="text-lg font-extrabold text-white">{activePopup.titulo}</h3>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">{activePopup.mensaje}</p>
            <div className="mt-5 flex items-center gap-3">
              {activePopup.urlDestino && (
                <a
                  href={activePopup.urlDestino}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 text-center bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-sm transition"
                >
                  {activePopup.textoBoton || "Más Información"}
                </a>
              )}
              <button
                onClick={closePopup}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const matchingAds = ads.filter((ad) => {
    if (ad.formato !== mode) return false;
    const mods = ad.segmentacion?.modalidades || ["todas"];
    const cats = ad.segmentacion?.categorias || ["todas"];
    const modOk = mods.includes("todas") || mods.includes(modalidad);
    const catOk = cats.includes("todas") || cats.includes(categoria);
    return modOk && catOk;
  });

  if (matchingAds.length === 0) return null;
  const ad = matchingAds[0];

  if (mode === "banner_horizontal") {
    return (
      <div className="my-4 max-h-24 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70 p-2 flex items-center justify-between gap-3">
        <a
          href={ad.urlDestino || "#"}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 flex-1 min-w-0"
        >
          {ad.imagenUrl ? (
            <img
              src={ad.imagenUrl}
              alt={ad.anunciante}
              className="h-14 md:h-16 w-auto max-w-full object-contain rounded-lg"
            />
          ) : (
            <div className="flex items-center gap-2 text-sm text-slate-200 truncate">
              <Megaphone className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-bold">{ad.anunciante}:</span>
              <span className="truncate text-slate-400">{ad.tituloArticulo}</span>
            </div>
          )}
        </a>
        <span className="text-[10px] uppercase tracking-widest text-slate-500 px-2 py-0.5 rounded bg-slate-950 shrink-0">
          Publicidad
        </span>
      </div>
    );
  }

  if (mode === "banner_vertical") {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-widest text-slate-500">Patrocinado</span>
        </div>
        <a href={ad.urlDestino || "#"} target="_blank" rel="noreferrer" className="block">
          {ad.imagenUrl && (
            <img
              src={ad.imagenUrl}
              alt={ad.anunciante}
              className="w-full max-h-96 object-cover rounded-xl"
            />
          )}
          <p className="text-xs font-bold text-white mt-2">{ad.anunciante}</p>
          {ad.resumenArticulo && (
            <p className="text-xs text-slate-400 mt-0.5">{ad.resumenArticulo}</p>
          )}
        </a>
      </div>
    );
  }

  return null;
}

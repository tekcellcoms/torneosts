import React, { useEffect, useState } from "react";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";
import { Megaphone, ExternalLink, Sparkles, X } from "lucide-react";

export default function AdAndPopupEngine({
  mode = "banner_horizontal",
  currentPage = "portada",
  torneo = null,
  isTopBanner = false
}) {
  const [adsGlobales, setAdsGlobales] = useState([]);
  const [contactoMaster, setContactoMaster] = useState({
    empresa: "Tekcellcom Solutions",
    celularWhatsapp: "3157078700", whatsapp: "3157078700"
  });
  const [indiceCarrusel, setIndiceCarrusel] = useState(0);
  const [popupCerrado, setPopupCerrado] = useState(false);

  useEffect(() => {
    const unsubAds = onSnapshot(
      collection(db, "publicidad_global"),
      (snap) => {
        const list = [];
        snap.forEach((d) => {
          const item = d.data();
          if (item.activo) list.push({ id: d.id, ...item });
        });
        setAdsGlobales(list);
      },
      () => {}
    );

    const unsubContact = onSnapshot(
      doc(db, "configuracion_web", "contacto_master"),
      (snap) => {
        if (snap.exists()) {
          setContactoMaster((prev) => ({ ...prev, ...snap.data() }));
        }
      },
      () => {}
    );

    return () => {
      unsubAds();
      unsubContact();
    };
  }, []);

  const permitePublicidadPropia = Boolean(
    !isTopBanner &&
      (torneo?.reglasJuego?.modulosActivos?.publicidadPropia === true ||
        torneo?.reglasJuego?.modulosActivos?.publicidadPropiaHabilitada === true)
  );

  const patrocinadoresTorneo = permitePublicidadPropia
    ? (torneo?.identidad?.patrocinadores || []).filter((p) => p.nombre || p.logoUrl)
    : [];

  const whatsappMasterNum = (contactoMaster.celularWhatsapp || contactoMaster.whatsapp || "3157078700").replace(/\D/g, "");
  const waMasterLink = `https://wa.me/${
    whatsappMasterNum.startsWith("57") ? whatsappMasterNum : `57${whatsappMasterNum}`
  }?text=${encodeURIComponent(
    torneo
      ? `Hola ${contactoMaster.empresa}, vi el espacio publicitario en el torneo "${torneo.identidad?.nombreTorneo}" (torneo.live) y quiero pautar mi marca.`
      : `Hola ${contactoMaster.empresa}, vi el banner "Paute Aquí" en torneo.live y quiero información para pautar mi negocio.`
  )}`;

  const whatsappOrgNum = (torneo?.identidad?.celularContacto || "").replace(/\D/g, "");
  const waOrgLink = whatsappOrgNum
    ? `https://wa.me/${
        whatsappOrgNum.startsWith("57") ? whatsappOrgNum : `57${whatsappOrgNum}`
      }?text=${encodeURIComponent(
        `Hola, quiero ser patrocinador y pautar mi negocio en el torneo "${torneo?.identidad?.nombreTorneo}" en torneo.live.`
      )}`
    : waMasterLink;

  const slides = [];
  let esModoEstatico = false;

  if (!isTopBanner && currentPage === "torneo") {
    // Banner exclusivo del torneo: independiente de Master Admin
    const modoTorneo = torneo?.identidad?.modoBannerPatrocinadores || "auto";
    if (permitePublicidadPropia && patrocinadoresTorneo.length > 0) {
      const listaPats =
        modoTorneo === "estatico" ? [patrocinadoresTorneo[0]] : patrocinadoresTorneo;
      listaPats.forEach((pat, idx) => {
        slides.push({
          tipo: "patrocinador_torneo",
          id: `pat_${idx}`,
          titulo: pat.nombre || "Patrocinador Oficial",
          subtitulo: `Patrocinador oficial de ${torneo?.identidad?.nombreTorneo || "este campeonato"}`,
          imagenUrl: pat.logoUrl || "",
          enlaceUrl: pat.enlaceUrl || waOrgLink,
          badge: "Patrocinador Oficial"
        });
      });
      esModoEstatico = modoTorneo === "estatico" || slides.length <= 1;
    } else {
      slides.push({
        tipo: "paute_aqui",
        id: "paute_torneo",
        titulo: "¡PAUTE SU MARCA EN ESTE TORNEO!",
        subtitulo: `Impulsa tu negocio frente a todos los equipos e hinchas de ${
          torneo?.identidad?.nombreTorneo || "este campeonato"
        }.`,
        enlaceUrl: waOrgLink,
        badge: "Publicidad del Torneo"
      });
      esModoEstatico = true;
    }
  } else {
    // Banner Superior Global (Master Admin): independiente de cada torneo
    const globalesFiltrados = adsGlobales.filter((a) => {
      if (a.ubicacion === "popup_modal") return false;
      if (a.ubicacion === "solo_portada") return currentPage === "portada";
      if (a.ubicacion === "solo_torneos") return currentPage === "torneo";
      return !a.ubicacion || a.ubicacion === mode || a.ubicacion === "todas";
    });
    const hayEstaticoGlobal = globalesFiltrados.some((a) => a.modoVisual === "estatico");
    const listaGlobal = hayEstaticoGlobal
      ? [globalesFiltrados.find((a) => a.modoVisual === "estatico")]
      : globalesFiltrados;

    if (listaGlobal.length > 0) {
      listaGlobal.forEach((item) => {
        slides.push({
          tipo: "pauta_global",
          id: item.id,
          titulo: item.titulo || "Anuncio Oficial",
          subtitulo: item.descripcion || "Aliado oficial de la red deportiva torneo.live",
          imagenUrl: item.imagenUrl || "",
          enlaceUrl: item.enlaceUrl || waMasterLink,
          badge: "Aliado Oficial"
        });
      });
      esModoEstatico = hayEstaticoGlobal || slides.length <= 1;
    } else {
      slides.push({
        tipo: "paute_aqui",
        id: "paute_global",
        titulo: "¡PAUTE AQUÍ EN TORNEO.LIVE!",
        subtitulo:
          "Llega cada fin de semana a cientos de deportistas, delegados y familias en tiempo real.",
        enlaceUrl: waMasterLink,
        badge: "Espacio Publicitario Global"
      });
      esModoEstatico = true;
    }
  }

  useEffect(() => {
    if (esModoEstatico || slides.length <= 1) {
      setIndiceCarrusel(0);
      return;
    }
    const timer = setInterval(() => {
      setIndiceCarrusel((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [esModoEstatico, slides.length]);

  const actual = slides[esModoEstatico ? 0 : indiceCarrusel % slides.length] || slides[0];

  if (mode === "popup_modal") {
    const popupActivo = adsGlobales.find((a) => a.ubicacion === "popup_modal");
    if (!popupActivo || popupCerrado) return null;
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="relative max-w-md w-full rounded-3xl bg-slate-900 border border-emerald-500/40 overflow-hidden shadow-2xl">
          <button
            onClick={() => setPopupCerrado(true)}
            className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-slate-950/80 text-white hover:bg-red-500"
          >
            <X className="w-4 h-4" />
          </button>
          {popupActivo.imagenUrl && (
            <img src={popupActivo.imagenUrl} alt={popupActivo.titulo} className="w-full max-h-80 object-cover" />
          )}
          <div className="p-5 text-center space-y-2">
            <h4 className="text-lg font-black text-white">{popupActivo.titulo}</h4>
            <p className="text-xs text-slate-300">{popupActivo.descripcion}</p>
            <a
              href={popupActivo.enlaceUrl || waMasterLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 mt-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs"
            >
              Conocer Más <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!actual) return null;

  const esLateral = ["sidebar", "lateral", "vertical"].some((k) => String(mode || "").toLowerCase().includes(k));

  if (actual.imagenUrl) {
    return (
      <a
        href={actual.enlaceUrl}
        target="_blank"
        rel="noreferrer"
        title={actual.titulo || "Publicidad"}
        className={`group relative block w-full rounded-2xl border border-slate-800 ${
          esModoEstatico ? "" : "hover:border-cyan-500/60 transition-all"
        } bg-slate-950 overflow-hidden shadow-lg`}
      >
        <img
          src={actual.imagenUrl}
          alt={actual.titulo || "Publicidad"}
          className={`w-full block ${
            esLateral
              ? "h-64 sm:h-80 object-cover"
              : "h-24 sm:h-28 md:h-32 object-cover"
          } ${esModoEstatico ? "" : "group-hover:scale-[1.01] transition-transform duration-300"}`}
        />
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-950/80 backdrop-blur-sm border border-white/10 text-[9px] font-black uppercase tracking-wider text-emerald-300 pointer-events-none">
          {actual.badge || "Publicidad"}
        </span>
      </a>
    );
  }

  return (
    <a
      href={actual.enlaceUrl}
      target="_blank"
      rel="noreferrer"
      className={`group block rounded-2xl border overflow-hidden ${
        esModoEstatico ? "" : "transition-all"
      } ${
        actual.tipo === "paute_aqui"
          ? "bg-gradient-to-br from-emerald-950/75 via-slate-900 to-cyan-950/75 border-emerald-500/40"
          : "bg-slate-900/90 border-slate-800"
      }`}
    >
      <div
        className={
          esLateral
            ? "p-4 flex flex-col items-center text-center gap-3"
            : "px-4 py-3.5 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3"
        }
      >
        <div
          className={
            esLateral
              ? "flex flex-col items-center text-center gap-2"
              : "flex items-center gap-3.5 text-center sm:text-left"
          }
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <Megaphone className={`w-5 h-5 ${esModoEstatico ? "" : "animate-pulse"}`} />
          </div>
          <div>
            <div className={`flex items-center ${esLateral ? "justify-center" : "justify-center sm:justify-start"} gap-2`}>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> {actual.badge}
              </span>
            </div>
            <h4 className="text-sm font-black text-white mt-1.5">
              {actual.titulo}
            </h4>
            <p className="text-xs text-slate-300 mt-0.5">{actual.subtitulo}</p>
          </div>
        </div>

        <span
          className={`${
            esLateral ? "w-full justify-center" : "shrink-0"
          } px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 shadow-lg shadow-emerald-500/20`}
        >
          {actual.tipo === "paute_aqui" ? "Contactar para Pautar" : "Visitar"}
          <ExternalLink className="w-3.5 h-3.5" />
        </span>
      </div>
    </a>
  );
}

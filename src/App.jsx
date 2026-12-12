import React, { Suspense, lazy, useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db, initAnonAuth } from "./firebase";
import LandingPortal from "./LandingPortal";
import AdAndPopupEngine from "./AdAndPopupEngine";

const FutbolTournamentApp = lazy(() => import("./modules/futbol/FutbolTournamentApp"));
const BaloncestoApp = lazy(() => import("./modules/baloncesto/BaloncestoApp"));
const VoleibolApp = lazy(() => import("./modules/voleibol/VoleibolApp"));
const RaquetaApp = lazy(() => import("./modules/raqueta/RaquetaApp"));
const MasterProSuite = lazy(() => import("./modules/master/MasterProSuite"));

export default function App() {
  const [routeState, setRouteState] = useState({
    torneoSlug: null,
    equipoId: null,
    isMasterAdmin: false,
    vistaPortal: "inicio"
  });
  const [torneoDeporte, setTorneoDeporte] = useState(null);
  const [resolviendoDeporte, setResolviendoDeporte] = useState(false);

  useEffect(() => {
    initAnonAuth();

    const syncRouteFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      setRouteState({
        torneoSlug: params.get("torneo"),
        equipoId: params.get("equipo"),
        isMasterAdmin: params.get("admin") === "master",
        vistaPortal: params.get("vista") || "inicio"
      });
    };

    syncRouteFromUrl();
    window.addEventListener("popstate", syncRouteFromUrl);
    return () => window.removeEventListener("popstate", syncRouteFromUrl);
  }, []);

  useEffect(() => {
    let cancelado = false;
    const slug = routeState.torneoSlug;

    if (!slug || routeState.isMasterAdmin) {
      setTorneoDeporte("futbol");
      setResolviendoDeporte(false);
      return;
    }

    setResolviendoDeporte(true);
    getDoc(doc(db, "tournaments", slug))
      .then((snap) => {
        if (cancelado) return;
        if (snap.exists()) {
          const data = snap.data();
          const dep = data?.deporte || data?.configuracionDeportiva?.deporte || "futbol";
          setTorneoDeporte(dep);
        } else {
          setTorneoDeporte("futbol");
        }
      })
      .catch(() => {
        if (!cancelado) setTorneoDeporte("futbol");
      })
      .finally(() => {
        if (!cancelado) setResolviendoDeporte(false);
      });

    return () => {
      cancelado = true;
    };
  }, [routeState.torneoSlug, routeState.isMasterAdmin]);

  const navigateTo = (queryString) => {
    const newUrl = queryString
      ? `${window.location.pathname}${queryString}`
      : window.location.pathname;
    window.history.pushState({}, "", newUrl);
    const params = new URLSearchParams(queryString || "");
    setRouteState({
      torneoSlug: params.get("torneo"),
      equipoId: params.get("equipo"),
      isMasterAdmin: params.get("admin") === "master",
      vistaPortal: params.get("vista") || "inicio"
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isInsideTournament = Boolean(routeState.torneoSlug || routeState.isMasterAdmin);
  const [masterView, setMasterView] = useState("clasica");

  const renderSportModule = () => {
    const commonProps = {
      initialSlug: routeState.torneoSlug || "cop",
      initialEquipoId: routeState.equipoId,
      isMasterAdmin: routeState.isMasterAdmin,
      onBackToPortal: () => navigateTo(""),
      onNavigateVista: (vista) => navigateTo(vista === "inicio" ? "" : `?vista=${vista}`)
    };

    if (routeState.isMasterAdmin && masterView === "pro") {
      return (
        <MasterProSuite
          onOpenTournament={(slug) => navigateTo(`?torneo=${slug}`)}
          onBackToPortal={() => navigateTo("")}
          onSwitchClassic={() => setMasterView("clasica")}
        />
      );
    }

    if (resolviendoDeporte) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center p-6">
          <p className="text-sm font-bold animate-pulse">Abriendo campeonato...</p>
        </div>
      );
    }

    switch (torneoDeporte) {
      case "baloncesto":
        return <BaloncestoApp {...commonProps} />;
      case "voleibol":
        return <VoleibolApp {...commonProps} />;
      case "raqueta":
        return <RaquetaApp {...commonProps} />;
      case "futbol":
      default:
        return <FutbolTournamentApp {...commonProps} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-slate-950">
      <AdAndPopupEngine
        mode="popup"
        currentPage={isInsideTournament ? "torneo" : "portada"}
        torneoSlug={routeState.torneoSlug}
      />

      {routeState.isMasterAdmin && (
        <div className="bg-slate-900 border-b border-emerald-500/30 px-4 py-2 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-black text-emerald-400 tracking-wide">
              👑 MODO MASTER ADMIN · TORNEO.LIVE
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMasterView("clasica")}
                className={`px-3 py-1 rounded-lg font-bold transition ${
                  masterView === "clasica"
                    ? "bg-emerald-500 text-slate-950 font-black"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                Consola Clásica
              </button>
              <button
                type="button"
                onClick={() => setMasterView("pro")}
                className={`px-3 py-1 rounded-lg font-bold transition ${
                  masterView === "pro"
                    ? "bg-cyan-400 text-slate-950 font-black"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                🚀 Suite Multi-Deporte Pro
              </button>
            </div>
          </div>
        </div>
      )}

      {isInsideTournament ? (
        <Suspense
          fallback={
            <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center p-6">
              <p className="text-sm font-bold animate-pulse">Cargando plataforma deportiva...</p>
            </div>
          }
        >
          {renderSportModule()}
        </Suspense>
      ) : (
        <LandingPortal
          vistaActual={routeState.vistaPortal}
          onChangeVista={(vista) => navigateTo(vista === "inicio" ? "" : `?vista=${vista}`)}
          onOpenTournament={(slug) => navigateTo(`?torneo=${slug}`)}
        />
      )}
    </div>
  );
}
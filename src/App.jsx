import React, { useEffect, useState } from "react";
import { initAnonAuth } from "./firebase";
import LandingPortal from "./LandingPortal";
import TorneosTS from "./TorneosTS";
import AdAndPopupEngine from "./AdAndPopupEngine";

export default function App() {
  const [routeState, setRouteState] = useState({
    torneoSlug: null,
    equipoId: null,
    isMasterAdmin: false,
    vistaPortal: "inicio"
  });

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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-slate-950">
      <AdAndPopupEngine isTopBanner={true}
        mode="popup"
        currentPage={isInsideTournament ? "torneo" : "portada"}
        torneoSlug={routeState.torneoSlug}
      />

      {isInsideTournament ? (
        <TorneosTS
          initialSlug={routeState.torneoSlug || "cop"}
          initialEquipoId={routeState.equipoId}
          isMasterAdmin={routeState.isMasterAdmin}
          onBackToPortal={() => navigateTo("")}
          onNavigateVista={(vista) => navigateTo(vista === "inicio" ? "" : `?vista=${vista}`)}
        />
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
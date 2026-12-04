import React, { useEffect, useState } from "react";
import { initAnonAuth } from "./firebase";
import LandingPortal from "./LandingPortal";
import TorneosTS from "./TorneosTS";
import AdAndPopupEngine from "./AdAndPopupEngine";

export default function App() {
  const [routeState, setRouteState] = useState({
    torneoSlug: null,
    equipoId: null,
    isMasterAdmin: false
  });

  useEffect(() => {
    initAnonAuth();

    const syncRouteFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      setRouteState({
        torneoSlug: params.get("torneo"),
        equipoId: params.get("equipo"),
        isMasterAdmin: params.get("admin") === "master"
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
      isMasterAdmin: params.get("admin") === "master"
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isInsideTournament = Boolean(routeState.torneoSlug || routeState.isMasterAdmin);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-slate-950">
      <AdAndPopupEngine
        mode="popup"
        currentPage={isInsideTournament ? "torneo" : "portada"}
        torneoSlug={routeState.torneoSlug}
      />

      {isInsideTournament ? (
        <TorneosTS
          initialSlug={routeState.torneoSlug || "copa-navidad-arborizadora"}
          initialEquipoId={routeState.equipoId}
          isMasterAdmin={routeState.isMasterAdmin}
          onBackToPortal={() => navigateTo("")}
        />
      ) : (
        <LandingPortal onOpenTournament={(slug) => navigateTo(`?torneo=${slug}`)} />
      )}
    </div>
  );
}

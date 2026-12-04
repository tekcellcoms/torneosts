import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import OrganizerDashboard from "./OrganizerDashboard.jsx";
import "./index.css";

const isOrgPanel = new URLSearchParams(window.location.search).get("panel") === "organizador";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {isOrgPanel ? (
      <OrganizerDashboard
        onBackToPortal={() => {
          window.location.href = "/";
        }}
        onOpenTournament={(slug) => {
          window.location.href = `/?torneo=${slug}`;
        }}
      />
    ) : (
      <App />
    )}
  </React.StrictMode>
);
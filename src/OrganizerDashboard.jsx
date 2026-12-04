import React, { useEffect, useMemo, useState } from "react";
import { collection, doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import {
  Trophy,
  Plus,
  ArrowLeft,
  Lock,
  ExternalLink,
  Settings,
  Users,
  Calendar,
  LogOut,
  ShieldCheck,
  MessageCircle
} from "lucide-react";

const PLAN_LABELS = {
  1: "Plan 1 Torneo",
  3: "Plan 3 Torneos",
  6: "Plan 6 Torneos",
  99: "Plan 6+ Torneos (Ilimitado)"
};

export default function OrganizerDashboard({ onBackToPortal, onOpenTournament }) {
  const [todosTorneos, setTodosTorneos] = useState([]);
  const [orgSession, setOrgSession] = useState(() => {
    try {
      const saved = sessionStorage.getItem("torneosts_org_session");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [orgProfile, setOrgProfile] = useState(null);
  const [celularInput, setCelularInput] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newForm, setNewForm] = useState({
    nombreTorneo: "",
    ciudad: "Bogotá",
    cancha: "",
    modalidadFutbol: "banquitas",
    categoria: "unica",
    rama: "Masculino",
    penaltisEnEmpate: false
  });

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "tournaments"), (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ slug: d.id, ...d.data() }));
      setTodosTorneos(list);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!orgSession?.celular) {
      setOrgProfile(null);
      return;
    }
    const ref = doc(db, "organizers", orgSession.celular);
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        setOrgProfile({ id: snap.id, ...snap.data() });
      } else {
        setOrgProfile({
          id: orgSession.celular,
          nombre: orgSession.nombre || "Organizador",
          celular: orgSession.celular,
          pinAcceso: orgSession.pin || "2026",
          maxTorneos: 1,
          estado: "activo"
        });
      }
    });
    return () => unsub();
  }, [orgSession]);

  const misTorneos = useMemo(() => {
    if (!orgSession?.celular) return [];
    return todosTorneos.filter((t) => {
      const celTorneo = (t.organizadorId || t.identidad?.celularContacto || "").replace(/\D/g, "");
      return celTorneo === orgSession.celular;
    });
  }, [todosTorneos, orgSession]);

  const maxTorneos = Number(orgProfile?.maxTorneos || 1);
  const esIlimitado = maxTorneos >= 99;
  const cupoLleno = !esIlimitado && misTorneos.length >= maxTorneos;

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    const cel = celularInput.replace(/\D/g, "");
    const pin = pinInput.trim();
    if (!cel || !pin) {
      setErrorMsg("Ingresa tu número de celular y tu PIN.");
      return;
    }

    try {
      const orgRef = doc(db, "organizers", cel);
      const snap = await getDoc(orgRef);

      if (snap.exists()) {
        const data = snap.data();
        if (String(data.pinAcceso || "2026") === pin) {
          const session = { celular: cel, nombre: data.nombre || "Organizador", pin };
          sessionStorage.setItem("torneosts_org_session", JSON.stringify(session));
          setOrgSession(session);
          return;
        }
        setErrorMsg("PIN incorrecto para este organizador.");
        return;
      }

      // Compatibilidad con torneos ya creados antes del panel unificado
      const match = todosTorneos.find((t) => {
        const celT = (t.organizadorId || t.identidad?.celularContacto || "").replace(/\D/g, "");
        return celT === cel && String(t.pinAdmin || "2026") === pin;
      });

      if (match) {
        const nombreOrg = match.identidad?.organizador || "Organizador";
        await setDoc(orgRef, {
          nombre: nombreOrg,
          celular: cel,
          pinAcceso: pin,
          maxTorneos: 1,
          estado: "activo",
          creadoEn: new Date().toISOString()
        });
        const session = { celular: cel, nombre: nombreOrg, pin };
        sessionStorage.setItem("torneosts_org_session", JSON.stringify(session));
        setOrgSession(session);
        return;
      }

      setErrorMsg("No encontramos un organizador con ese celular y PIN.");
    } catch (err) {
      setErrorMsg("Error verificando acceso: " + err.message);
    }
  };

  const handleCrearTorneo = async (e) => {
    e.preventDefault();
    if (cupoLleno || !newForm.nombreTorneo.trim()) return;
    setSaving(true);
    try {
      const baseSlug = newForm.nombreTorneo
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const slug = `${baseSlug || "torneo"}-${Math.floor(100 + Math.random() * 900)}`;

      const payload = {
        organizadorId: orgSession.celular,
        identidad: {
          nombreTorneo: newForm.nombreTorneo.trim(),
          organizador: orgProfile?.nombre || orgSession.nombre || "Organizador",
          frase: `${newForm.modalidadFutbol.replace("_", " ").toUpperCase()} · ${newForm.ciudad}`,
          celularContacto: orgSession.celular,
          colorPrimario: "#10b981",
          logoUrl: "",
          redesSociales: {
            instagram: { activa: false, url: "" },
            facebook: { activa: false, url: "" },
            tiktok: { activa: false, url: "" },
            youtube: { activa: false, url: "" },
            x_twitter: { activa: false, url: "" },
            kick_twitch: { activa: false, url: "" }
          },
          patrocinadores: []
        },
        ciudad: newForm.ciudad.trim() || "Bogotá",
        sedes: newForm.cancha.trim()
          ? [{ id: "sede_1", nombre: newForm.cancha.trim(), direccion: newForm.ciudad.trim(), mapsUrl: "", wazeUrl: "" }]
          : [],
        inscripcionesAbiertas: true,
        pinAdmin: orgProfile?.pinAcceso || orgSession.pin || "2026",
        configuracionDeportiva: {
          modalidadFutbol: newForm.modalidadFutbol,
          categoria: newForm.categoria,
          rama: newForm.rama
        },
        reglasJuego: {
          puntosVictoria: 3,
          puntosEmpate: 1,
          penaltisEnEmpate: newForm.penaltisEnEmpate,
          puntosExtraPenaltis: 1,
          modulosActivos: { tesoreria: true, estadisticasPro: true, planillasBlindadas: true, carneDigitalQR: true }
        },
        suscripcion: {
          modo: maxTorneos > 1 ? "plan_pago" : "prueba_concepto",
          estado: "activo",
          fechaInicio: new Date().toISOString(),
          fechaVencimiento: new Date(Date.now() + 30 * 86400000).toISOString(),
          diasPruebaTotal: 30,
          maxEquiposPorTorneo: 64
        },
        transmisionEnVivo: { activa: false, plataforma: "youtube", urlTransmision: "", tituloTransmision: "" },
        comunicados: [],
        equipos: [],
        partidos: []
      };

      await setDoc(doc(db, "tournaments", slug), payload);
      setShowNewModal(false);
      setNewForm({
        nombreTorneo: "",
        ciudad: "Bogotá",
        cancha: "",
        modalidadFutbol: "banquitas",
        categoria: "unica",
        rama: "Masculino",
        penaltisEnEmpate: false
      });
      sessionStorage.setItem(`torneosts_auth_${slug}`, "true");
      onOpenTournament(slug);
    } catch (err) {
      alert("Error creando torneo: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!orgSession) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <button
              onClick={onBackToPortal}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-emerald-400"
            >
              <ArrowLeft className="w-4 h-4" /> Volver a torneo.live
            </button>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-black uppercase">
              Panel Organizador
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-black text-white">Mis Torneos</h1>
            <p className="text-xs text-slate-400 mt-1">
              Ingresa con tu celular WhatsApp registrado y tu PIN para gestionar todos tus campeonatos desde un solo lugar.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Celular WhatsApp del Organizador</label>
              <input
                type="tel"
                required
                placeholder="Ej. 3000000000"
                value={celularInput}
                onChange={(e) => setCelularInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">PIN de Acceso</label>
              <input
                type="password"
                required
                placeholder="Tu PIN (ej. 2026)"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-mono text-white"
              />
            </div>
            {errorMsg && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2">{errorMsg}</p>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" /> Entrar a Mis Torneos
            </button>
          </form>
        </div>
      </div>
    );
  }

  const porcentajeUso = esIlimitado ? 25 : Math.min(100, Math.round((misTorneos.length / maxTorneos) * 100));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-emerald-400"
          >
            <ArrowLeft className="w-4 h-4" /> torneo.live
          </button>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-slate-400">
              {orgProfile?.nombre || orgSession.nombre} · <strong className="text-white">{orgSession.celular}</strong>
            </span>
            <button
              onClick={() => {
                sessionStorage.removeItem("torneosts_org_session");
                setOrgSession(null);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:text-red-400 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Salir
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-black">
              <ShieldCheck className="w-4 h-4" />
              {PLAN_LABELS[maxTorneos] || `Plan ${maxTorneos} Torneos`}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Hola, {orgProfile?.nombre || orgSession.nombre}
            </h1>
            <p className="text-xs text-slate-400">
              Selecciona cualquier campeonato para editar resultados, programar fechas, gestionar equipos o configurar transmisión en vivo.
            </p>
          </div>

          <div className="w-full md:w-72 rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-bold">Cupo de Torneos</span>
              <span className="font-mono font-black text-white">
                {misTorneos.length} / {esIlimitado ? "∞" : maxTorneos}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full ${cupoLleno ? "bg-amber-500" : "bg-emerald-500"}`}
                style={{ width: `${porcentajeUso}%` }}
              />
            </div>
            {cupoLleno ? (
              <a
                href={`https://wa.me/573000000000?text=${encodeURIComponent(
                  `Hola TorneosTS, soy ${orgProfile?.nombre || orgSession.nombre} (${orgSession.celular}) y quiero ampliar mi plan de torneos (actualmente tengo ${maxTorneos}).`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" /> Ampliar Plan (3, 6 o 6+ Torneos)
              </a>
            ) : (
              <button
                onClick={() => setShowNewModal(true)}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Crear Nuevo Torneo
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {misTorneos.map((t) => (
            <div
              key={t.slug}
              className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-emerald-500/40 transition p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                    {t.identidad?.logoUrl ? (
                      <img src={t.identidad.logoUrl} alt="" className="w-11 h-11 rounded-xl object-cover" />
                    ) : (
                      <Trophy className="w-5 h-5" />
                    )}
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-bold uppercase">
                    {t.configuracionDeportiva?.modalidadFutbol?.replace("_", " ") || "banquitas"} ·{" "}
                    {t.configuracionDeportiva?.categoria || "unica"}
                  </span>
                </div>

                <div>
                  <h2 className="text-base font-black text-white">{t.identidad?.nombreTorneo}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {t.ciudad || "Bogotá"} {t.sedes?.[0]?.nombre ? `· ${t.sedes[0].nombre}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-300 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-emerald-400" /> {t.equipos?.length || 0} equipos
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-cyan-400" /> {t.partidos?.length || 0} partidos
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-slate-800">
                <button
                  onClick={() => {
                    sessionStorage.setItem(`torneosts_auth_${t.slug}`, "true");
                    onOpenTournament(t.slug);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5"
                >
                  <Settings className="w-3.5 h-3.5" /> Gestionar Torneo
                </button>
                <a
                  href={`/?torneo=${t.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
                  title="Ver vista pública"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </main>

      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCrearTorneo}
            className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-black text-white">Crear Nuevo Campeonato</h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="text-xs text-slate-400 hover:text-white font-bold"
              >
                ✕ Cerrar
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Nombre del Torneo *</label>
                <input
                  required
                  type="text"
                  placeholder="Ej. Copa Relámpago Sub-20"
                  value={newForm.nombreTorneo}
                  onChange={(e) => setNewForm({ ...newForm, nombreTorneo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Ciudad</label>
                  <input
                    type="text"
                    value={newForm.ciudad}
                    onChange={(e) => setNewForm({ ...newForm, ciudad: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Cancha Principal</label>
                  <input
                    type="text"
                    placeholder="Ej. Cancha Central"
                    value={newForm.cancha}
                    onChange={(e) => setNewForm({ ...newForm, cancha: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Modalidad</label>
                  <select
                    value={newForm.modalidadFutbol}
                    onChange={(e) => setNewForm({ ...newForm, modalidadFutbol: e.target.value })}
                    className="w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="banquitas">Banquitas</option>
                    <option value="microfutbol">Microfútbol</option>
                    <option value="futbol_5">Fútbol 5</option>
                    <option value="futbol_7">Fútbol 7</option>
                    <option value="futbol_8">Fútbol 8</option>
                    <option value="futbol_11">Fútbol 11</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Categoría</label>
                  <select
                    value={newForm.categoria}
                    onChange={(e) => setNewForm({ ...newForm, categoria: e.target.value })}
                    className="w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="unica">Única</option>
                    <option value="infantil">Infantil</option>
                    <option value="juvenil">Juvenil</option>
                    <option value="master">Máster</option>
                    <option value="senior">Senior</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Rama</label>
                  <select
                    value={newForm.rama}
                    onChange={(e) => setNewForm({ ...newForm, rama: e.target.value })}
                    className="w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="Masculino">Masculino</option>
                    <option value="Femenino">Femenino</option>
                    <option value="Mixto">Mixto</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-slate-200 font-bold pt-1">
                <input
                  type="checkbox"
                  checked={newForm.penaltisEnEmpate}
                  onChange={(e) => setNewForm({ ...newForm, penaltisEnEmpate: e.target.checked })}
                />
                Definición por penaltis en empates (+1 pt)
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black"
              >
                {saving ? "Creando..." : "Crear y Administrar →"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
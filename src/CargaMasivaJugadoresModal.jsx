import React, { useMemo, useState } from "react";
import { Upload, Check, AlertTriangle, Lock, X, FileSpreadsheet } from "lucide-react";
import { EPS_COLOMBIA } from "./TournamentProModules";

const TIPOS_DOC_VALIDOS = ["CC", "TI", "CE", "PPT"];

const normalizar = (txt = "") =>
  String(txt)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const TODAS_EPS = [
  ...(EPS_COLOMBIA?.contributivo || []),
  ...(EPS_COLOMBIA?.subsidiado || []),
  ...(EPS_COLOMBIA?.especiales || []),
];

const resolverEpsOficial = (valor) => {
  const limpio = normalizar(valor);
  if (!limpio) return null;
  const exacta = TODAS_EPS.find((e) => normalizar(e) === limpio);
  if (exacta) return exacta;
  const parciales = TODAS_EPS.filter(
    (e) => normalizar(e).includes(limpio) || limpio.includes(normalizar(e))
  );
  return parciales.length === 1 ? parciales[0] : null;
};

const parsearLinea = (linea) => {
  const sep = linea.includes("\t") ? "\t" : linea.includes(";") ? ";" : ",";
  return linea.split(sep).map((c) => c.replace(/^"|"$/g, "").trim());
};

export default function CargaMasivaJugadoresModal({
  torneo,
  equipo,
  maxJugadoresEquipo,
  esDelegado,
  onClose,
  onConfirmarCarga,
}) {
  const [textoPlanilla, setTextoPlanilla] = useState("");
  const [confirmadoDelegado, setConfirmadoDelegado] = useState(false);
  const [mostrarListaEps, setMostrarListaEps] = useState(false);

  const jugadoresActuales = equipo?.jugadores || [];
  const cuposDisponibles = Math.max(0, maxJugadoresEquipo - jugadoresActuales.length);

  // Mapa de documentos ya inscritos en cualquier equipo del torneo
  const docsExistentesTorneo = useMemo(() => {
    const mapa = new Map();
    (torneo?.equipos || []).forEach((eq) => {
      (eq.jugadores || []).forEach((jug) => {
        const docLimpio = String(jug.documento || "").replace(/\D/g, "");
        if (docLimpio) {
          mapa.set(docLimpio, eq.nombre || "otro equipo");
        }
      });
    });
    return mapa;
  }, [torneo]);

  const analisis = useMemo(() => {
    const lineas = textoPlanilla
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lineas.length === 0) return [];

    // Omitir encabezado si la primera línea parece título de columnas
    const primeraNorm = normalizar(lineas[0]);
    const inicio =
      primeraNorm.includes("nombre") &&
      (primeraNorm.includes("doc") || primeraNorm.includes("eps") || primeraNorm.includes("cel"))
        ? 1
        : 0;

    const docsEnLote = new Set();

    return lineas.slice(inicio).map((linea, idx) => {
      const cols = parsearLinea(linea);
      const nombreRaw = cols[0] || "";
      const tipoRaw = (cols[1] || "CC").toUpperCase();
      const docRaw = cols[2] || "";
      const celRaw = cols[3] || "";
      const epsRaw = cols[4] || "";
      const dorsalRaw = cols[5] || "";

      const errores = [];

      // 1. Nombre (solo letras y espacios, mínimo 2 palabras)
      const nombreLimpio = nombreRaw.replace(/\s+/g, " ").trim();
      const palabras = nombreLimpio.split(" ").filter((p) => p.length >= 2);
      if (!nombreLimpio || !/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]+$/.test(nombreLimpio)) {
        errores.push("Nombre inválido (solo letras y espacios)");
      } else if (palabras.length < 2 || nombreLimpio.replace(/\s/g, "").length < 4) {
        errores.push("Ingresa nombre y apellido");
      }

      // 2. Tipo y número de documento
      const tipoDoc = TIPOS_DOC_VALIDOS.includes(tipoRaw) ? tipoRaw : "";
      if (!tipoDoc) {
        errores.push("Tipo doc inválido (usa CC, TI, CE o PPT)");
      }
      const docDigitos = docRaw.replace(/\D/g, "");
      const maxLenDoc = tipoDoc === "CE" || tipoDoc === "PPT" ? 12 : 10;
      if (!docDigitos || docDigitos.length < 6 || docDigitos.length > maxLenDoc) {
        errores.push(`Documento debe tener 6 a ${maxLenDoc} dígitos`);
      } else if (/^(\d)\1+$/.test(docDigitos) || docDigitos === "123456" || docDigitos === "12345678") {
        errores.push("Número de documento no válido");
      } else if (docsExistentesTorneo.has(docDigitos)) {
        const club = docsExistentesTorneo.get(docDigitos);
        errores.push(
          esDelegado
            ? "Documento ya registrado en este torneo"
            : `Documento ya inscrito en ${club}`
        );
      } else if (docsEnLote.has(docDigitos)) {
        errores.push("Documento duplicado dentro de la planilla");
      } else {
        docsEnLote.add(docDigitos);
      }

      // 3. Celular colombiano (10 dígitos iniciando en 3)
      const celDigitos = celRaw.replace(/\D/g, "");
      if (celDigitos && !/^3\d{9}$/.test(celDigitos)) {
        errores.push("Celular inválido (si lo ingresas, debe tener 10 dígitos iniciando en 3)");
      }

      // 4. EPS oficial Colombia
      const epsOficial = resolverEpsOficial(epsRaw);
      if (!epsOficial) {
        errores.push("EPS no reconocida (usa el listado oficial)");
      }

      // 5. Dorsal opcional
      const dorsalLimpio = dorsalRaw.replace(/\D/g, "").slice(0, 3);

      return {
        fila: idx + 1,
        valido: errores.length === 0,
        errores,
        datos: {
          nombre: nombreLimpio,
          tipoDoc: tipoDoc || "CC",
          documento: docDigitos,
          celular: celDigitos,
          eps: epsOficial || epsRaw,
          dorsal: dorsalLimpio,
        },
      };
    });
  }, [textoPlanilla, docsExistentesTorneo, esDelegado]);

  const filasValidas = analisis.filter((r) => r.valido);
  const filasConError = analisis.filter((r) => !r.valido);
  const excedeCupo = filasValidas.length > cuposDisponibles;

  const descargarPlantillaCsv = () => {
    const contenido =
      "\uFEFFNombre Completo;Tipo Doc;Numero Documento;Celular;EPS;Dorsal\r\n" +
      "Juan Carlos Perez;CC;1023456789;3001234567;EPS Sura;10\r\n";
    const blob = new Blob([contenido], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `plantilla_jugadores_${(equipo?.nombre || "equipo").replace(/\s+/g, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleArchivo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setTextoPlanilla(String(ev.target?.result || ""));
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  };

  const handleGuardarMasivo = () => {
    if (filasValidas.length === 0 || filasConError.length > 0 || excedeCupo) return;
    if (esDelegado && !confirmadoDelegado) {
      alert("Debes confirmar la verificación de datos antes de inscribir la planilla.");
      return;
    }

    const baseTime = Date.now();
    const nuevosJugadores = filasValidas.map((item, idx) => ({
      id: `jug_${baseTime}_${idx}`,
      nombre: item.datos.nombre,
      tipoDocumento: item.datos.tipoDoc,
      documento: item.datos.documento,
      eps: item.datos.eps,
      celular: item.datos.celular,
      dorsal: item.datos.dorsal || String(jugadoresActuales.length + idx + 1),
      fotoUrl: "",
      bloqueado: true,
    }));

    onConfirmarCarga(equipo.id, nuevosJugadores);
  };

  if (!equipo) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-4 sm:p-6 space-y-4 my-auto max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="font-black text-white text-base flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
              Inscripción Masiva desde Planilla · {equipo.nombre}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Cupos disponibles:{" "}
              <span className="font-black text-emerald-400">
                {cuposDisponibles} de {maxJugadoresEquipo}
              </span>{" "}
              (actualmente {jugadoresActuales.length} inscritos).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Acciones de plantilla y carga */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={descargarPlantillaCsv}
            className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
          >
            1. Descargar Plantilla Excel (.csv)
          </button>

          <label className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            2. Subir Archivo (.csv / .txt)
            <input type="file" accept=".csv,.txt" onChange={handleArchivo} className="hidden" />
          </label>

          <button
            type="button"
            onClick={() => setMostrarListaEps((v) => !v)}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
          >
            {mostrarListaEps ? "Ocultar EPS válidas" : "Ver EPS válidas"}
          </button>
        </div>

        {mostrarListaEps && (
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-[11px] text-slate-300 max-h-36 overflow-y-auto">
            <p className="font-bold text-emerald-400 mb-1">EPS activas aceptadas en Colombia:</p>
            <p className="leading-relaxed">{TODAS_EPS.join(" · ")}</p>
          </div>
        )}

        {/* Área de pegado directo */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-300">
            O pega directamente las filas desde Excel / Google Sheets:
          </label>
          <p className="text-[11px] text-slate-400">
            Orden de columnas:{" "}
            <span className="text-slate-200 font-mono">
              Nombre Completo | Tipo Doc (CC/TI/CE/PPT) | Documento | Celular (opcional) | EPS | Dorsal (opcional)
            </span>
          </p>
          <textarea
            rows={5}
            value={textoPlanilla}
            onChange={(e) => setTextoPlanilla(e.target.value)}
            placeholder="Ejemplo:&#10;Juan Carlos Perez;CC;1023456789;3001234567;EPS Sura;10&#10;Andres Felipe Gomez;CC;1098765432;3112223344;EPS Sanitas;7"
            className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono"
          />
        </div>

        {/* Resumen de validación */}
        {analisis.length > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 font-bold">
                Válidos: {filasValidas.length}
              </span>
              {filasConError.length > 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 font-bold">
                  Con errores: {filasConError.length}
                </span>
              )}
              {excedeCupo && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Supera los {cuposDisponibles} cupos disponibles
                </span>
              )}
            </div>

            <div className="rounded-xl border border-slate-800 overflow-x-auto max-h-56 overflow-y-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-950 text-slate-400 sticky top-0">
                  <tr>
                    <th className="px-2.5 py-2">#</th>
                    <th className="px-2.5 py-2">Nombre</th>
                    <th className="px-2.5 py-2">Doc</th>
                    <th className="px-2.5 py-2">Celular</th>
                    <th className="px-2.5 py-2">EPS</th>
                    <th className="px-2.5 py-2">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {analisis.map((r) => (
                    <tr key={r.fila} className={r.valido ? "bg-slate-900" : "bg-rose-950/30"}>
                      <td className="px-2.5 py-1.5 text-slate-500">{r.fila}</td>
                      <td className="px-2.5 py-1.5 text-white font-semibold">{r.datos.nombre || "-"}</td>
                      <td className="px-2.5 py-1.5 text-slate-300 font-mono">
                        {r.datos.tipoDoc} {r.datos.documento || "-"}
                      </td>
                      <td className="px-2.5 py-1.5 text-slate-300 font-mono">{r.datos.celular || "-"}</td>
                      <td className="px-2.5 py-1.5 text-slate-300">{r.datos.eps || "-"}</td>
                      <td className="px-2.5 py-1.5">
                        {r.valido ? (
                          <span className="text-emerald-400 font-bold inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> OK
                          </span>
                        ) : (
                          <span className="text-rose-300 font-semibold">{r.errores.join(" · ")}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Advertencia obligatoria para vista delegado */}
        {esDelegado && (
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmadoDelegado}
              onChange={(e) => setConfirmadoDelegado(e.target.checked)}
              className="mt-0.5 accent-amber-500 w-4 h-4"
            />
            <span>
              <strong className="text-amber-300 inline-flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" /> Verificación obligatoria:
              </strong>{" "}
              Confirmo que revisé todos los nombres, documentos, celulares y EPS. Entiendo que una vez
              guardados quedarán bloqueados y no podrán modificarse ni eliminarse.
            </span>
          </label>
        )}

        {/* Botones finales */}
        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={
              filasValidas.length === 0 ||
              filasConError.length > 0 ||
              excedeCupo ||
              (esDelegado && !confirmadoDelegado)
            }
            onClick={handleGuardarMasivo}
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-black shadow-lg"
          >
            Inscribir {filasValidas.length} Jugador(es)
          </button>
        </div>
      </div>
    </div>
  );
}
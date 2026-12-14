export function generarSlug9Letras(nombre, deporte = "futbol", existentes = []) {
  const limpiar = (txt) =>
    (txt || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");

  const prefijoDeporte = (limpiar(deporte) || "fut").slice(0, 3).padEnd(3, "x");
  const palabras = (nombre || "")
    .trim()
    .split(/\s+/)
    .map(limpiar)
    .filter(Boolean);

  let parteTorneo = "";
  if (palabras.length >= 2) {
    parteTorneo = (palabras[0].slice(0, 3) + palabras[1].slice(0, 3)).padEnd(6, "x");
  } else if (palabras.length === 1) {
    parteTorneo = palabras[0].slice(0, 6).padEnd(6, "x");
  } else {
    parteTorneo = "torxxx";
  }

  const base = `${prefijoDeporte}${parteTorneo}`;
  const lista = Array.isArray(existentes) ? existentes : [];
  if (!lista.includes(base)) return base;
  return `${base}-${Math.floor(10 + Math.random() * 89)}`;
}
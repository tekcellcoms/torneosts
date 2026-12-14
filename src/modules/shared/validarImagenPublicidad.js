export const ESPECIFICACIONES_BANNER = {
  banner_horizontal: {
    ancho: 1920,
    alto: 220,
    etiqueta: "Banner Horizontal (1920 × 220 px)",
    formatos: ["image/jpeg", "image/png", "image/webp"],
    formatosTexto: "JPG, PNG o WEBP",
    maxMB: 1
  },
  banner_vertical: {
    ancho: 400,
    alto: 600,
    etiqueta: "Banner Vertical / Lateral (400 × 600 px)",
    formatos: ["image/jpeg", "image/png", "image/webp"],
    formatosTexto: "JPG, PNG o WEBP",
    maxMB: 1
  }
};

export function validarImagenPublicidad(file, tipo = "banner_horizontal") {
  const spec = ESPECIFICACIONES_BANNER[tipo] || ESPECIFICACIONES_BANNER.banner_horizontal;
  return new Promise((resolve) => {
    if (!file) {
      resolve({ ok: false, error: "No se seleccionó ningún archivo." });
      return;
    }
    if (!spec.formatos.includes(file.type)) {
      resolve({
        ok: false,
        error: `Formato no permitido (${file.type || "desconocido"}). Solo se aceptan imágenes en ${spec.formatosTexto}.`
      });
      return;
    }
    if (file.size > spec.maxMB * 1024 * 1024) {
      resolve({
        ok: false,
        error: `La imagen pesa ${(file.size / (1024 * 1024)).toFixed(2)} MB y supera el máximo permitido de ${spec.maxMB} MB.`
      });
      return;
    }
    const urlObj = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      URL.revokeObjectURL(urlObj);
      if (w !== spec.ancho || h !== spec.alto) {
        resolve({
          ok: false,
          error: `Medidas incorrectas: tu imagen mide ${w} × ${h} px, pero este espacio exige exactamente ${spec.ancho} × ${spec.alto} px (${spec.formatosTexto}).`
        });
        return;
      }
      resolve({ ok: true, ancho: w, alto: h });
    };
    img.onerror = () => {
      URL.revokeObjectURL(urlObj);
      resolve({ ok: false, error: "No se pudo leer la imagen seleccionada." });
    };
    img.src = urlObj;
  });
}
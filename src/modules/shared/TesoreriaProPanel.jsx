import React, { useMemo, useState } from "react";
import { DollarSign, Plus, Trash2, MessageCircle, TrendingUp, TrendingDown, Wallet, Settings } from "lucide-react";

const fmtCOP = (val) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(Number(val || 0));

const MEDIOS_PAGO = ["Efectivo", "Nequi", "Bre-B", "Daviplata", "Otros"];

export default function TesoreriaProPanel({ torneo, guardarTorneo, slugActivo = "" }) {
  const deporte = String(torneo?.deporte || torneo?.identidad?.deporte || "futbol").toLowerCase();
  const esFutbol = deporte === "futbol";
  const etqEntidad = deporte === "raqueta" ? "Jugador / Pareja" : "Equipo";
  const cobroTarjetas = esFutbol && (torneo?.reglasJuego?.cobroTarjetasHabilitado ?? true);

  const tarifas = useMemo(() => {
    const t = torneo?.reglasJuego?.tarifasTesoreria || {};
    const legacyInsc = torneo?.tesoreriaPro?.valorInscripcion;
    return {
      valorInscripcion: Number(t.valorInscripcion ?? legacyInsc ?? (esFutbol ? 350000 : 0)),
      valorArbitraje: Number(t.valorArbitraje ?? (esFutbol ? 70000 : 0)),
      multaAmarilla: Number(t.multaAmarilla ?? 5000),
      multaAzul: Number(t.multaAzul ?? 10000),
      multaRoja: Number(t.multaRoja ?? 15000)
    };
  }, [torneo, esFutbol]);

  const movimientos = useMemo(() => {
    const base = Array.isArray(torneo?.movimientosTesoreria) ? torneo.movimientosTesoreria : [];
    const legacyPagos = Array.isArray(torneo?.tesoreriaPro?.pagos)
      ? torneo.tesoreriaPro.pagos.map((p) => ({
          id: p.id || `leg_p_${p.fecha}_${p.monto}`,
          tipo: "ingreso",
          equipoId: p.equipoId || "",
          concepto: "anticipo_inscripcion",
          monto: Number(p.monto || 0),
          medioPago: p.metodo || "Efectivo",
          nota: p.nota || p.concepto || "Pago registrado",
          fecha: p.fecha || ""
        }))
      : [];
    const legacyEgresos = Array.isArray(torneo?.tesoreriaPro?.egresos)
      ? torneo.tesoreriaPro.egresos.map((e) => ({
          id: e.id || `leg_e_${e.fecha}_${e.monto}`,
          tipo: "egreso",
          equipoId: "",
          concepto: e.categoria || "egreso_general",
          monto: Number(e.monto || 0),
          medioPago: "Efectivo",
          nota: e.concepto || "Egreso",
          fecha: e.fecha || ""
        }))
      : [];
    const ids = new Set(base.map((m) => m.id));
    return [...base, ...legacyPagos.filter((x) => !ids.has(x.id)), ...legacyEgresos.filter((x) => !ids.has(x.id))];
  }, [torneo]);

  const equipos = torneo?.equipos || [];
  const partidosJugados = useMemo(
    () => (torneo?.partidos || []).filter((p) => p.estado === "jugado"),
    [torneo]
  );

  const [formMov, setFormMov] = useState({
    equipoId: "",
    concepto: "anticipo_inscripcion",
    monto: "",
    medioPago: "Efectivo",
    nota: ""
  });

  const [formEgreso, setFormEgreso] = useState({
    concepto: "",
    categoria: "Arbitraje / Planillaje",
    monto: "",
    medioPago: "Efectivo"
  });

  const actualizarTarifa = (campo, valor) => {
    guardarTorneo({
      ...torneo,
      reglasJuego: {
        ...(torneo?.reglasJuego || {}),
        tarifasTesoreria: {
          ...tarifas,
          [campo]: Number(valor) || 0
        }
      }
    });
  };

  const estadosCuenta = useMemo(() => {
    return equipos.map((eq) => {
      const movsEq = movimientos.filter((m) => m.equipoId === eq.id);
      const inscripcionPactada = Number(eq.valorInscripcionEquipo ?? tarifas.valorInscripcion);
      const anticiposInsc =
        Number(eq.abonoInscripcion || 0) +
        movsEq
          .filter((m) => m.tipo === "ingreso" && m.concepto === "anticipo_inscripcion")
          .reduce((acc, m) => acc + Number(m.monto || 0), 0);

      const pjEq = partidosJugados.filter((p) => p.localId === eq.id || p.visitanteId === eq.id);
      const arbitrajeAutoPartidos = pjEq.length * tarifas.valorArbitraje;
      const cargosArbitrajeManual = movsEq
        .filter((m) => m.tipo === "cargo" && m.concepto === "cargo_arbitraje")
        .reduce((acc, m) => acc + Number(m.monto || 0), 0);
      const totalArbitrajeCausado = arbitrajeAutoPartidos + cargosArbitrajeManual;
      const pagosArbitraje = movsEq
        .filter((m) => m.tipo === "ingreso" && m.concepto === "pago_arbitraje")
        .reduce((acc, m) => acc + Number(m.monto || 0), 0);

      let tarjetasAutoPartidosMonto = 0;
      if (cobroTarjetas) {
        pjEq.forEach((p) => {
          (p.eventos || []).forEach((ev) => {
            if (ev.equipoId !== eq.id) return;
            if (ev.tipo === "amarilla") tarjetasAutoPartidosMonto += tarifas.multaAmarilla;
            else if (ev.tipo === "azul" && torneo?.configuracionDeportiva?.modalidadFutbol !== "futbol_11") {
              tarjetasAutoPartidosMonto += tarifas.multaAzul;
            } else if (ev.tipo === "roja") tarjetasAutoPartidosMonto += tarifas.multaRoja;
          });
        });
      }
      const cargosTarjetasManual = cobroTarjetas
        ? movsEq
            .filter((m) => m.tipo === "cargo" && String(m.concepto || "").startsWith("tarjeta_"))
            .reduce((acc, m) => acc + Number(m.monto || 0), 0)
        : 0;
      const cargosTarjetas = cobroTarjetas ? tarjetasAutoPartidosMonto + cargosTarjetasManual : 0;
      const pagosTarjetas = cobroTarjetas
        ? movsEq
            .filter((m) => m.tipo === "ingreso" && m.concepto === "pago_multa_tarjeta")
            .reduce((acc, m) => acc + Number(m.monto || 0), 0)
        : 0;

      const cargosAdmin = movsEq
        .filter((m) => m.tipo === "cargo" && m.concepto === "multa_administrativa")
        .reduce((acc, m) => acc + Number(m.monto || 0), 0);
      const pagosAdmin = movsEq
        .filter((m) => m.tipo === "ingreso" && m.concepto === "pago_multa_administrativa")
        .reduce((acc, m) => acc + Number(m.monto || 0), 0);

      const saldoInscripcion = Math.max(0, inscripcionPactada - anticiposInsc);
      const saldoArbitraje = Math.max(0, totalArbitrajeCausado - pagosArbitraje);
      const saldoTarjetas = cobroTarjetas ? Math.max(0, cargosTarjetas - pagosTarjetas) : 0;
      const saldoAdmin = Math.max(0, cargosAdmin - pagosAdmin);
      const saldoTotal = saldoInscripcion + saldoArbitraje + saldoTarjetas + saldoAdmin;
      const totalPagadoEquipo = anticiposInsc + pagosArbitraje + pagosTarjetas + pagosAdmin;

      return {
        eq,
        inscripcionPactada,
        anticiposInsc,
        totalArbitrajeCausado,
        pagosArbitraje,
        cargosTarjetas,
        pagosTarjetas,
        cargosAdmin,
        pagosAdmin,
        saldoInscripcion,
        saldoArbitraje,
        saldoTarjetas,
        saldoAdmin,
        saldoTotal,
        totalPagadoEquipo
      };
    });
  }, [equipos, movimientos, partidosJugados, tarifas, cobroTarjetas, torneo]);

  const totalRecaudado = useMemo(
    () =>
      movimientos
        .filter((m) => m.tipo === "ingreso")
        .reduce((acc, m) => acc + Number(m.monto || 0), 0) +
      equipos.reduce((acc, eq) => acc + Number(eq.abonoInscripcion || 0), 0),
    [movimientos, equipos]
  );

  const totalEgresos = useMemo(
    () =>
      movimientos
        .filter((m) => m.tipo === "egreso")
        .reduce((acc, m) => acc + Number(m.monto || 0), 0),
    [movimientos]
  );

  const totalPendienteGlobal = useMemo(
    () => estadosCuenta.reduce((s, e) => s + e.saldoTotal, 0),
    [estadosCuenta]
  );

  const registrarMovimiento = (e) => {
    e.preventDefault();
    if (!formMov.equipoId || !Number(formMov.monto)) return;
    const esCargo = formMov.concepto === "multa_administrativa" || formMov.concepto === "cargo_arbitraje";
    const nuevo = {
      id: `mov_${Date.now()}`,
      tipo: esCargo ? "cargo" : "ingreso",
      equipoId: formMov.equipoId,
      concepto: formMov.concepto,
      monto: Number(formMov.monto),
      medioPago: esCargo ? "Cargo Administrativo" : formMov.medioPago,
      nota: formMov.nota.trim(),
      fecha: new Date().toISOString().split("T")[0]
    };
    const actuales = Array.isArray(torneo?.movimientosTesoreria) ? torneo.movimientosTesoreria : [];
    guardarTorneo({ ...torneo, movimientosTesoreria: [nuevo, ...actuales] });
    setFormMov({ ...formMov, monto: "", nota: "" });
  };

  const registrarEgreso = (e) => {
    e.preventDefault();
    if (!formEgreso.concepto.trim() || !Number(formEgreso.monto)) return;
    const nuevo = {
      id: `egr_${Date.now()}`,
      tipo: "egreso",
      equipoId: "",
      concepto: formEgreso.categoria,
      monto: Number(formEgreso.monto),
      medioPago: formEgreso.medioPago,
      nota: formEgreso.concepto.trim(),
      fecha: new Date().toISOString().split("T")[0]
    };
    const actuales = Array.isArray(torneo?.movimientosTesoreria) ? torneo.movimientosTesoreria : [];
    guardarTorneo({ ...torneo, movimientosTesoreria: [nuevo, ...actuales] });
    setFormEgreso({ ...formEgreso, concepto: "", monto: "" });
  };

  const eliminarMovimiento = (mov) => {
    if (!confirm("¿Eliminar este registro de tesorería?")) return;
    const actuales = Array.isArray(torneo?.movimientosTesoreria) ? torneo.movimientosTesoreria : [];
    guardarTorneo({
      ...torneo,
      movimientosTesoreria: actuales.filter((x) => x.id !== mov.id)
    });
  };

  const enviarCobroWA = (ec) => {
    const tel = String(ec.eq?.telefonoDelegado || ec.eq?.telefono || "").replace(/\D/g, "");
    const nombreTorneo = torneo?.identidad?.nombreTorneo || torneo?.identidad?.nombre || "TorneosTS";
    const slug = slugActivo || torneo?.slug || "";
    let msg = `🏆 *${nombreTorneo}*\n`;
    msg += `Hola *${ec.eq.nombre}*, te compartimos tu estado de cuenta:\n\n`;
    msg += `• Valor Inscripción: ${fmtCOP(ec.inscripcionPactada)}\n`;
    msg += `• Saldo Inscripción: *${fmtCOP(ec.saldoInscripcion)}*\n`;
    if (ec.totalArbitrajeCausado > 0) {
      msg += `• Arbitraje Causado: ${fmtCOP(ec.totalArbitrajeCausado)} (Pagado: ${fmtCOP(ec.pagosArbitraje)})\n`;
      msg += `• Saldo Arbitrajes: *${fmtCOP(ec.saldoArbitraje)}*\n`;
    }
    if (cobroTarjetas && ec.cargosTarjetas > 0) {
      msg += `• Multas Tarjetas: ${fmtCOP(ec.cargosTarjetas)} (Saldo: *${fmtCOP(ec.saldoTarjetas)}*)\n`;
    }
    if (ec.saldoAdmin > 0) {
      msg += `• Multas Administrativas: *${fmtCOP(ec.saldoAdmin)}*\n`;
    }
    msg += `\n💰 *TOTAL SALDO PENDIENTE A PAGAR: ${fmtCOP(ec.saldoTotal)}*\n`;
    msg += `\nMedios de pago: Efectivo, Nequi, Bre-B o Daviplata.`;
    if (slug) msg += `\nConsulta resultados en vivo: https://torneo.live/?torneo=${slug}`;
    const url = tel
      ? `https://wa.me/57${tel.slice(-10)}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-4">
          <p className="text-[10px] font-black uppercase text-emerald-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Total Recaudado
          </p>
          <p className="text-xl font-black text-white mt-1">{fmtCOP(totalRecaudado)}</p>
        </div>
        <div className="rounded-2xl bg-slate-900 border border-amber-500/30 p-4">
          <p className="text-[10px] font-black uppercase text-amber-400 flex items-center gap-1">
            <DollarSign className="w-3.5 h-3.5" /> Por Cobrar (Saldos)
          </p>
          <p className="text-xl font-black text-white mt-1">{fmtCOP(totalPendienteGlobal)}</p>
        </div>
        <div className="rounded-2xl bg-slate-900 border border-rose-500/30 p-4">
          <p className="text-[10px] font-black uppercase text-rose-400 flex items-center gap-1">
            <TrendingDown className="w-3.5 h-3.5" /> Egresos / Gastos
          </p>
          <p className="text-xl font-black text-white mt-1">{fmtCOP(totalEgresos)}</p>
        </div>
        <div className="rounded-2xl bg-slate-900 border border-cyan-500/30 p-4">
          <p className="text-[10px] font-black uppercase text-cyan-400 flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5" /> Balance Neto en Caja
          </p>
          <p className="text-xl font-black text-white mt-1">{fmtCOP(totalRecaudado - totalEgresos)}</p>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
        <h3 className="text-xs font-black uppercase text-slate-300 flex items-center gap-1.5">
          <Settings className="w-4 h-4 text-emerald-400" /> Tarifas Oficiales del Torneo
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <div>
            <label className="text-[10px] text-slate-400 block mb-1">Inscripción Base</label>
            <input
              type="number"
              value={tarifas.valorInscripcion}
              onChange={(e) => actualizarTarifa("valorInscripcion", e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 block mb-1">Arbitraje x Partido</label>
            <input
              type="number"
              value={tarifas.valorArbitraje}
              onChange={(e) => actualizarTarifa("valorArbitraje", e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          {cobroTarjetas && (
            <>
              <div>
                <label className="text-[10px] text-amber-300 block mb-1">Multa Amarilla</label>
                <input
                  type="number"
                  value={tarifas.multaAmarilla}
                  onChange={(e) => actualizarTarifa("multaAmarilla", e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-cyan-300 block mb-1">Multa Azul</label>
                <input
                  type="number"
                  value={tarifas.multaAzul}
                  onChange={(e) => actualizarTarifa("multaAzul", e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-rose-400 block mb-1">Multa Roja</label>
                <input
                  type="number"
                  value={tarifas.multaRoja}
                  onChange={(e) => actualizarTarifa("multaRoja", e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form onSubmit={registrarMovimiento} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <h3 className="text-xs font-black uppercase text-emerald-400 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Registrar Abono o Cargo a {etqEntidad}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              required
              value={formMov.equipoId}
              onChange={(e) => setFormMov({ ...formMov, equipoId: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              <option value="">Selecciona {etqEntidad}...</option>
              {equipos.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.nombre}
                </option>
              ))}
            </select>
            <select
              value={formMov.concepto}
              onChange={(e) => setFormMov({ ...formMov, concepto: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              <option value="anticipo_inscripcion">Anticipo / Abono Inscripción</option>
              <option value="pago_arbitraje">Pago de Arbitraje</option>
              {cobroTarjetas && <option value="pago_multa_tarjeta">Pago Multa de Tarjeta</option>}
              <option value="multa_administrativa">+ Cargo / Multa Administrativa (Deuda)</option>
              <option value="pago_multa_administrativa">Pago Multa Administrativa</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="number"
              required
              placeholder="Monto (COP) *"
              value={formMov.monto}
              onChange={(e) => setFormMov({ ...formMov, monto: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <select
              value={formMov.medioPago}
              onChange={(e) => setFormMov({ ...formMov, medioPago: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              {MEDIOS_PAGO.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Nota o referencia"
              value={formMov.nota}
              onChange={(e) => setFormMov({ ...formMov, nota: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
          >
            Guardar Movimiento
          </button>
        </form>

        <form onSubmit={registrarEgreso} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <h3 className="text-xs font-black uppercase text-rose-400 flex items-center gap-1.5">
            <TrendingDown className="w-4 h-4" /> Registrar Egreso / Gasto del Torneo
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              required
              placeholder="Concepto del gasto *"
              value={formEgreso.concepto}
              onChange={(e) => setFormEgreso({ ...formEgreso, concepto: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <select
              value={formEgreso.categoria}
              onChange={(e) => setFormEgreso({ ...formEgreso, categoria: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              <option value="Arbitraje / Planillaje">Arbitraje / Planillaje</option>
              <option value="Alquiler Escenario">Alquiler Escenario</option>
              <option value="Premiación / Trofeos">Premiación / Trofeos</option>
              <option value="Logística / Hidratación">Logística / Hidratación</option>
              <option value="Otros Gastos">Otros Gastos</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="number"
              required
              placeholder="Monto (COP) *"
              value={formEgreso.monto}
              onChange={(e) => setFormEgreso({ ...formEgreso, monto: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <select
              value={formEgreso.medioPago}
              onChange={(e) => setFormEgreso({ ...formEgreso, medioPago: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              {MEDIOS_PAGO.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="w-full py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-black"
          >
            Registrar Egreso
          </button>
        </form>
      </div>

      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-xs font-black uppercase text-white">Estado de Cuenta por {etqEntidad}</h3>
          <span className="text-[11px] text-slate-400">{estadosCuenta.length} registrados</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-950 text-[10px] uppercase text-slate-400">
              <tr>
                <th className="py-2.5 px-3">{etqEntidad}</th>
                <th className="py-2.5 px-3 text-right">Inscripción</th>
                <th className="py-2.5 px-3 text-right">Arbitraje</th>
                {cobroTarjetas && <th className="py-2.5 px-3 text-right">Tarjetas</th>}
                <th className="py-2.5 px-3 text-right">Pagado</th>
                <th className="py-2.5 px-3 text-right">Saldo Pendiente</th>
                <th className="py-2.5 px-3 text-center">Cobro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {estadosCuenta.map((ec) => (
                <tr key={ec.eq.id} className="hover:bg-slate-800/30">
                  <td className="py-2.5 px-3 font-bold text-white">{ec.eq.nombre}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-300">{fmtCOP(ec.saldoInscripcion)}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-300">{fmtCOP(ec.saldoArbitraje)}</td>
                  {cobroTarjetas && (
                    <td className="py-2.5 px-3 text-right font-mono text-amber-300">{fmtCOP(ec.saldoTarjetas)}</td>
                  )}
                  <td className="py-2.5 px-3 text-right font-mono text-emerald-400">{fmtCOP(ec.totalPagadoEquipo)}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-black text-amber-400">
                    {fmtCOP(ec.saldoTotal)}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => enviarCobroWA(ec)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WA
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-xs font-black uppercase text-white">Historial de Movimientos ({movimientos.length})</h3>
        </div>
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-left">
            <thead className="bg-slate-950 text-[10px] uppercase text-slate-400">
              <tr>
                <th className="py-2 px-3">Fecha</th>
                <th className="py-2 px-3">Detalle</th>
                <th className="py-2 px-3">Medio</th>
                <th className="py-2 px-3 text-right">Monto</th>
                <th className="py-2 px-3 text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {movimientos.map((m) => {
                const eqNom = equipos.find((x) => x.id === m.equipoId)?.nombre;
                return (
                  <tr key={m.id} className="hover:bg-slate-800/30">
                    <td className="py-2 px-3 font-mono text-slate-400">{m.fecha || "—"}</td>
                    <td className="py-2 px-3">
                      <span className="font-bold text-white">{eqNom ? `${eqNom} · ` : ""}{m.concepto}</span>
                      {m.nota && <span className="block text-[10px] text-slate-400">{m.nota}</span>}
                    </td>
                    <td className="py-2 px-3 text-slate-300">{m.medioPago || "—"}</td>
                    <td
                      className={`py-2 px-3 text-right font-mono font-bold ${
                        m.tipo === "ingreso"
                          ? "text-emerald-400"
                          : m.tipo === "egreso"
                          ? "text-rose-400"
                          : "text-amber-400"
                      }`}
                    >
                      {m.tipo === "ingreso" ? "+" : "-"}
                      {fmtCOP(m.monto)}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => eliminarMovimiento(m)}
                        className="p-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                        title="Eliminar movimiento"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
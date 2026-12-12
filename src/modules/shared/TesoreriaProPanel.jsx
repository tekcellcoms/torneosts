import React, { useMemo, useState } from "react";
import { DollarSign, Plus, Trash2, MessageCircle, TrendingUp, TrendingDown, Wallet } from "lucide-react";

const fmtCOP = (val) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(Number(val || 0));

export default function TesoreriaProPanel({ torneo, guardarTorneo }) {
  const deporte = String(torneo?.deporte || torneo?.identidad?.deporte || "futbol").toLowerCase();
  const etqEntidad = deporte === "raqueta" ? "Jugador / Pareja" : "Equipo";

  const tes = torneo?.tesoreriaPro || {
    valorInscripcion: 0,
    pagos: [],
    egresos: [],
    cargosExtra: {}
  };

  const equipos = torneo?.equipos || [];
  const pagos = Array.isArray(tes.pagos) ? tes.pagos : [];
  const egresos = Array.isArray(tes.egresos) ? tes.egresos : [];
  const cargosExtra = tes.cargosExtra || {};

  const [nuevoPago, setNuevoPago] = useState({
    equipoId: "",
    concepto: "Inscripción",
    monto: "",
    metodo: "Nequi / Daviplata",
    nota: ""
  });

  const [nuevoEgreso, setNuevoEgreso] = useState({
    concepto: "",
    categoria: "Arbitraje / Planillaje",
    monto: ""
  });

  const resumenPorEquipo = useMemo(() => {
    const inscBase = Number(tes.valorInscripcion || 0);
    return equipos.map((eq) => {
      const extra = Number(cargosExtra[eq.id] || 0);
      const totalDeber = inscBase + extra;
      const abonado = pagos
        .filter((p) => p.equipoId === eq.id)
        .reduce((acc, p) => acc + Number(p.monto || 0), 0);
      const saldo = Math.max(0, totalDeber - abonado);
      return { eq, totalDeber, abonado, saldo, extra };
    });
  }, [equipos, tes.valorInscripcion, cargosExtra, pagos]);

  if (!torneo) return null;

  const totalIngresos = pagos.reduce((acc, p) => acc + Number(p.monto || 0), 0);
  const totalEgresos = egresos.reduce((acc, e) => acc + Number(e.monto || 0), 0);
  const totalPendiente = resumenPorEquipo.reduce((acc, r) => acc + r.saldo, 0);
  const balanceNeto = totalIngresos - totalEgresos;

  const actualizarTes = (patch) => {
    guardarTorneo({
      ...torneo,
      tesoreriaPro: { ...tes, ...patch }
    });
  };

  const registrarPago = (e) => {
    e.preventDefault();
    if (!nuevoPago.equipoId || !Number(nuevoPago.monto)) return;
    const item = {
      id: `pag_${Date.now()}`,
      equipoId: nuevoPago.equipoId,
      concepto: nuevoPago.concepto,
      monto: Number(nuevoPago.monto),
      metodo: nuevoPago.metodo,
      nota: nuevoPago.nota.trim(),
      fecha: new Date().toISOString().split("T")[0]
    };
    actualizarTes({ pagos: [item, ...pagos] });
    setNuevoPago({ equipoId: nuevoPago.equipoId, concepto: "Inscripción", monto: "", metodo: "Nequi / Daviplata", nota: "" });
  };

  const registrarEgreso = (e) => {
    e.preventDefault();
    if (!nuevoEgreso.concepto.trim() || !Number(nuevoEgreso.monto)) return;
    const item = {
      id: `egr_${Date.now()}`,
      concepto: nuevoEgreso.concepto.trim(),
      categoria: nuevoEgreso.categoria,
      monto: Number(nuevoEgreso.monto),
      fecha: new Date().toISOString().split("T")[0]
    };
    actualizarTes({ egresos: [item, ...egresos] });
    setNuevoEgreso({ concepto: "", categoria: "Arbitraje / Planillaje", monto: "" });
  };

  const enviarCobroWhatsApp = (row) => {
    const cel = String(row.eq.celular || "").replace(/\D/g, "");
    const tel = cel.length === 10 ? `57${cel}` : cel;
    const msg = `Hola ${row.eq.delegado || row.eq.nombre}, te saludamos de la organización de *${
      torneo.identidad?.nombre || "TorneosTS"
    }*. Tu estado de cuenta actual registra un abonado de ${fmtCOP(row.abonado)} y un saldo pendiente de *${fmtCOP(
      row.saldo
    )}*. ¡Gracias por tu apoyo!`;
    const url = tel
      ? `https://wa.me/${tel}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-6 text-xs">
      {/* 1. TARJETAS KPI FINANCIERAS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-4">
          <p className="text-[10px] font-black uppercase text-emerald-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Total Recaudado
          </p>
          <p className="text-xl font-black text-white mt-1">{fmtCOP(totalIngresos)}</p>
        </div>
        <div className="rounded-2xl bg-slate-900 border border-amber-500/30 p-4">
          <p className="text-[10px] font-black uppercase text-amber-400 flex items-center gap-1">
            <DollarSign className="w-3.5 h-3.5" /> Cartera Pendiente
          </p>
          <p className="text-xl font-black text-white mt-1">{fmtCOP(totalPendiente)}</p>
        </div>
        <div className="rounded-2xl bg-slate-900 border border-red-500/30 p-4">
          <p className="text-[10px] font-black uppercase text-red-400 flex items-center gap-1">
            <TrendingDown className="w-3.5 h-3.5" /> Total Egresos
          </p>
          <p className="text-xl font-black text-white mt-1">{fmtCOP(totalEgresos)}</p>
        </div>
        <div className="rounded-2xl bg-slate-900 border border-cyan-500/30 p-4">
          <p className="text-[10px] font-black uppercase text-cyan-400 flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5" /> Balance Neto en Caja
          </p>
          <p className={`text-xl font-black mt-1 ${balanceNeto >= 0 ? "text-cyan-300" : "text-red-400"}`}>
            {fmtCOP(balanceNeto)}
          </p>
        </div>
      </div>

      {/* 2. CONFIGURACIÓN TARIFA BASE + REGISTRAR ABONO */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <h3 className="text-xs font-black uppercase text-cyan-400">Tarifa Base de Inscripción</h3>
          <p className="text-[11px] text-slate-400">
            Valor estándar por {etqEntidad.toLowerCase()} para calcular saldos automáticamente.
          </p>
          <input
            type="number"
            min={0}
            step={1000}
            value={tes.valorInscripcion || 0}
            onChange={(e) => actualizarTes({ valorInscripcion: Number(e.target.value || 0) })}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-sm"
          />
        </div>

        <form onSubmit={registrarPago} className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <h3 className="text-xs font-black uppercase text-emerald-400 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Registrar Abono / Pago de {etqEntidad}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            <select
              required
              value={nuevoPago.equipoId}
              onChange={(e) => setNuevoPago({ ...nuevoPago, equipoId: e.target.value })}
              className="lg:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              <option value="">Seleccionar {etqEntidad} *</option>
              {equipos.map((eq) => (
                <option key={eq.id} value={eq.id}>{eq.nombre}</option>
              ))}
            </select>
            <select
              value={nuevoPago.concepto}
              onChange={(e) => setNuevoPago({ ...nuevoPago, concepto: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              <option value="Inscripción">Inscripción</option>
              <option value="Arbitraje / Mesa">Arbitraje / Mesa</option>
              <option value="Multa / Sanción">Multa / Sanción</option>
              <option value="Otro">Otro</option>
            </select>
            <input
              type="number"
              required
              min={1}
              placeholder="Monto COP *"
              value={nuevoPago.monto}
              onChange={(e) => setNuevoPago({ ...nuevoPago, monto: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <select
              value={nuevoPago.metodo}
              onChange={(e) => setNuevoPago({ ...nuevoPago, metodo: e.target.value })}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            >
              <option value="Nequi / Daviplata">Nequi / Daviplata</option>
              <option value="Efectivo">Efectivo</option>
              <option value="Transferencia">Transferencia</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              placeholder="Nota o referencia de comprobante (opcional)"
              value={nuevoPago.nota}
              onChange={(e) => setNuevoPago({ ...nuevoPago, nota: e.target.value })}
              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
            >
              + Registrar Pago
            </button>
          </div>
        </form>
      </div>

      {/* 3. ESTADO DE CUENTA POR EQUIPO */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
        <h3 className="text-sm font-black text-white">Estado de Cuenta por {etqEntidad}</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                <th className="py-2 px-2">{etqEntidad}</th>
                <th className="py-2 px-2">Cargos Extra (Multas/Arb.)</th>
                <th className="py-2 px-2">Total a Pagar</th>
                <th className="py-2 px-2">Abonado</th>
                <th className="py-2 px-2">Saldo</th>
                <th className="py-2 px-2 text-right">Cobro WA</th>
              </tr>
            </thead>
            <tbody>
              {resumenPorEquipo.map((row) => (
                <tr key={row.eq.id} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                  <td className="py-2 px-2 font-bold text-white">{row.eq.nombre}</td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={row.extra}
                      onChange={(e) =>
                        actualizarTes({
                          cargosExtra: { ...cargosExtra, [row.eq.id]: Number(e.target.value || 0) }
                        })
                      }
                      className="w-28 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </td>
                  <td className="py-2 px-2 font-mono text-slate-200">{fmtCOP(row.totalDeber)}</td>
                  <td className="py-2 px-2 font-mono text-emerald-400 font-bold">{fmtCOP(row.abonado)}</td>
                  <td className={`py-2 px-2 font-mono font-black ${row.saldo > 0 ? "text-amber-300" : "text-emerald-400"}`}>
                    {row.saldo > 0 ? fmtCOP(row.saldo) : "PAZ Y SALVO"}
                  </td>
                  <td className="py-2 px-2 text-right">
                    {row.saldo > 0 && (
                      <button
                        type="button"
                        onClick={() => enviarCobroWhatsApp(row)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-bold inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3 h-3" /> Cobrar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. HISTORIAL DE PAGOS Y EGRESOS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <h3 className="text-xs font-black uppercase text-emerald-400">Últimos Ingresos ({pagos.length})</h3>
          {pagos.length === 0 ? (
            <p className="text-slate-500 italic">Sin pagos registrados aún.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {pagos.map((p) => {
                const eq = equipos.find((x) => x.id === p.equipoId);
                return (
                  <div key={p.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <div>
                      <p className="font-bold text-white">
                        {eq?.nombre || "Equipo"} · <span className="text-emerald-400">{fmtCOP(p.monto)}</span>
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {p.fecha} · {p.concepto} ({p.metodo}){p.nota ? ` · ${p.nota}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => actualizarTes({ pagos: pagos.filter((x) => x.id !== p.id) })}
                      className="p-1.5 rounded-lg bg-red-500/15 text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <h3 className="text-xs font-black uppercase text-red-400">Gastos / Egresos del Torneo ({egresos.length})</h3>
          <form onSubmit={registrarEgreso} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              placeholder="Descripción gasto *"
              value={nuevoEgreso.concepto}
              onChange={(e) => setNuevoEgreso({ ...nuevoEgreso, concepto: e.target.value })}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <input
              type="number"
              required
              min={1}
              placeholder="Monto COP *"
              value={nuevoEgreso.monto}
              onChange={(e) => setNuevoEgreso({ ...nuevoEgreso, monto: e.target.value })}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 font-black"
            >
              + Registrar Gasto
            </button>
          </form>
          {egresos.length > 0 && (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {egresos.map((eg) => (
                <div key={eg.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div>
                    <p className="font-bold text-white">
                      {eg.concepto} · <span className="text-red-400">-{fmtCOP(eg.monto)}</span>
                    </p>
                    <p className="text-[10px] text-slate-400">{eg.fecha} · {eg.categoria}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => actualizarTes({ egresos: egresos.filter((x) => x.id !== eg.id) })}
                    className="p-1.5 rounded-lg bg-red-500/15 text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
// Fuente de verdad: comprobantes_ventas. ventas_clientes es la tabla manual anterior
// (no la escribe el registro de comprobantes, así que no se duplica).
export function movimientosDeCuenta(comprobantes = [], antiguas = []) {
  return [
    ...comprobantes.map((c) => ({ cliente: c.cliente_id, fecha: c.creado_en, total: Number(c.total || 0), abonado: Number(c.abonado || 0) })),
    ...antiguas.map((v) => ({ cliente: v.cliente_id, fecha: v.fecha || v.creado_en, total: Number(v.monto || 0), abonado: 0 })),
  ];
}

export const saldoDe = (movs) => movs.reduce((s, m) => s + Math.max(0, m.total - m.abonado), 0);

export function porMes(movs) {
  const meses = {};
  for (const m of movs) {
    const d = new Date(m.fecha);
    const clave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    meses[clave] = (meses[clave] || 0) + m.total;
  }
  return Object.entries(meses).sort(([a], [b]) => b.localeCompare(a));
}

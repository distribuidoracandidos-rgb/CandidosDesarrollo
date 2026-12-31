
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../services/supabaseClient";
import AdminHeader from "../components/AdminHeader";
import "../styles/AdminDashboard.css";

const pesos = (n) =>
  `$ ${Number(n || 0).toLocaleString("es-AR", {
    maximumFractionDigits: 0,
  })}`;

const fechaCorta = (d) =>
  new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
  }).format(d);

const inicioDia = (d = new Date()) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

export default function AdminDashboard() {
  const [ventas, setVentas] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [actualizado, setActualizado] = useState(null);
  const [mesSeleccionado, setMesSeleccionado] = useState(
    new Date().toISOString().slice(0, 7)
  );

  useEffect(() => {
    let activo = true;

    async function cargar() {
      setCargando(true);
      setError("");

      const [v, p, i] = await Promise.all([
        supabase
          .from("comprobantes_ventas")
          .select(`
            id,
            total,
            subtotal,
            abonado,
            saldo,
            creado_en,
            cliente_id,
            numero,
            forma_pago,
            comprobantes_ventas_items(
              producto,
              formato,
              cantidad,
              subtotal,
              costo_unitario,
              cantidad_costo_pendiente
            )
          `)
          .order("creado_en", { ascending: false }),

        supabase
          .from("pedidos")
          .select("id,creado_en,total,estado")
          .order("creado_en", { ascending: false }),

        supabase
          .from("comprobantes_ventas_items")
          .select("producto,cantidad,subtotal"),
      ]);

      if (!activo) return;

      if (v.error || p.error || i.error) {
        const problemas = [v.error, p.error, i.error]
          .filter(Boolean)
          .map((e) => e.message);

        setError(
          `No se pudieron cargar todos los indicadores: ${problemas.join(" · ")}`
        );
      }

      setVentas(v.data || []);
      setPedidos(p.data || []);
      setItems(i.data || []);
      setActualizado(new Date());
      setCargando(false);
    }

    cargar();

    return () => {
      activo = false;
    };
  }, []);

  const ahora = new Date();
  const hoy = inicioDia(ahora);

  const inicioSemana = new Date(hoy);
  inicioSemana.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));

  const [anioSel, mesSel] = mesSeleccionado.split("-").map(Number);

  const inicioMes = new Date(anioSel, mesSel - 1, 1);
  const finMes = new Date(anioSel, mesSel, 1);

  const total = (lista) =>
    lista.reduce((s, v) => s + Number(v.total || 0), 0);

  const ventasHoy = ventas.filter(
    (v) => new Date(v.creado_en) >= hoy
  );

  const ventasSemana = ventas.filter(
    (v) => new Date(v.creado_en) >= inicioSemana
  );

  const ventasMes = ventas.filter(
    (v) =>
      new Date(v.creado_en) >= inicioMes &&
      new Date(v.creado_en) < finMes
  );

  const totalMes = total(ventasMes);

  const cobradoMes = ventasMes.reduce(
    (s, v) => s + Number(v.abonado || 0),
    0
  );

  const pendienteMes = ventasMes.reduce(
    (s, v) =>
      s + Math.max(0, Number(v.total || 0) - Number(v.abonado || 0)),
    0
  );

  const mesAnteriorInicio = new Date(anioSel, mesSel - 2, 1);

  const ventasMesAnterior = ventas.filter(
    (v) =>
      new Date(v.creado_en) >= mesAnteriorInicio &&
      new Date(v.creado_en) < inicioMes
  );

  const totalMesAnterior = total(ventasMesAnterior);

  const variacion =
    totalMesAnterior > 0
      ? (totalMes - totalMesAnterior) / totalMesAnterior
      : null;

  const proyeccion =
    totalMesAnterior > 0
      ? Math.max(
          0,
          totalMes *
            (1 + Math.max(-0.5, Math.min(0.5, variacion)))
        )
      : totalMes;

  const porcentajeCobro =
    totalMes > 0 ? cobradoMes / totalMes : 0;

  // RENTABILIDAD: se utilizan los costos guardados en cada ítem
  // del comprobante, no los costos actuales del catálogo.

  let ventaConCosto = 0;
  let costoReal = 0;
  let unidadesConCosto = 0;
  let unidadesPendientesCosto = 0;

  ventasMes.forEach((v) => {
    const productos = v.comprobantes_ventas_items || [];

    productos.forEach((item) => {
      const cantidad = Math.max(0, Number(item.cantidad || 0));
      const pendiente = Math.min(
        cantidad,
        Math.max(0, Number(item.cantidad_costo_pendiente || 0))
      );

      const costeadas = Math.max(0, cantidad - pendiente);
      const costoUnitario =
        item.costo_unitario === null ||
        item.costo_unitario === undefined
          ? null
          : Number(item.costo_unitario);

      unidadesPendientesCosto += pendiente;

      if (
        costeadas <= 0 ||
        costoUnitario === null ||
        !Number.isFinite(costoUnitario)
      ) {
        return;
      }

      // Se distribuye proporcionalmente el descuento del comprobante.
      const factor =
        Number(v.subtotal) > 0
          ? Number(v.total) / Number(v.subtotal)
          : 1;

      const subtotalItem = Number(item.subtotal || 0);
      const ventaCosteada =
        cantidad > 0
          ? (subtotalItem / cantidad) * costeadas * factor
          : 0;

      ventaConCosto += ventaCosteada;
      costoReal += costoUnitario * costeadas;
      unidadesConCosto += costeadas;
    });
  });

  const hayCostos = unidadesConCosto > 0 && ventaConCosto > 0;

  const gananciaEstimada = hayCostos
    ? ventaConCosto - costoReal
    : null;

  const costoEstimado = hayCostos ? costoReal : null;

  const roiEstimado =
    hayCostos && costoReal > 0
      ? (gananciaEstimada / costoReal) * 100
      : null;

  const margenReal =
    hayCostos && ventaConCosto > 0
      ? (gananciaEstimada / ventaConCosto) * 100
      : null;

  const notaCostos = hayCostos
    ? `Margen ${margenReal.toFixed(1)}% · costos asignados a ${unidadesConCosto.toLocaleString("es-AR")} unidades`
    : "Sin datos suficientes de costos para calcular rentabilidad";

  const roasDisponible = false;

  const cobradoTotal = ventas.reduce(
    (s, v) => s + Number(v.abonado || 0),
    0
  );

  const pendienteTotal = ventas.reduce(
    (s, v) =>
      s + Math.max(0, Number(v.total || 0) - Number(v.abonado || 0)),
    0
  );

  const pendientes = pedidos.filter(
    (p) =>
      !["completado", "entregado", "cancelado"].includes(
        String(p.estado || "").toLowerCase()
      )
  );

  const recomendaciones = [
    pendienteMes > 0
      ? `Revisar saldos pendientes del período: ${pesos(pendienteMes)}. Contactar primero a clientes con mayor deuda.`
      : "No hay saldos pendientes registrados en los comprobantes.",

    porcentajeCobro < 0.8
      ? "Mejorar el seguimiento de cobros: el porcentaje cobrado del período es inferior al 80%."
      : "Mantener el seguimiento de cobros: el nivel de cobro del período es favorable.",

    ventasMes.length < ventasMesAnterior.length
      ? "La cantidad de operaciones cayó frente al mes anterior. Reforzar la comunicación de ofertas a clientes activos."
      : "Sostener la frecuencia de pedidos y trabajar la recompra de clientes habituales.",

    unidadesPendientesCosto > 0
      ? `Hay ${unidadesPendientesCosto.toLocaleString("es-AR")} unidades con costo pendiente de asignar. Revisar los movimientos de inventario.`
      : "Los ítems del período no registran unidades pendientes de asignación de costo.",
  ];

  const topProductos = useMemo(() => {
    const mapa = new Map();

    items.forEach((i) => {
      const nombre = i.producto || "Producto";

      mapa.set(
        nombre,
        (mapa.get(nombre) || 0) + Number(i.cantidad || 0)
      );
    });

    return [...mapa.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [items]);

  const maxProducto = Math.max(
    1,
    ...topProductos.map((x) => x[1])
  );

  const dias = useMemo(
    () =>
      Array.from({ length: 7 }, (_, idx) => {
        const d = new Date(inicioSemana);
        d.setDate(d.getDate() + idx);

        const monto = ventas
          .filter(
            (v) =>
              inicioDia(new Date(v.creado_en)).getTime() === d.getTime()
          )
          .reduce((s, v) => s + Number(v.total || 0), 0);

        return { fecha: d, monto };
      }),
    [ventas, inicioSemana.getTime()]
  );

  const maxDia = Math.max(1, ...dias.map((d) => d.monto));

  const nombreMes = new Intl.DateTimeFormat("es-AR", {
    month: "long",
    year: "numeric",
  }).format(inicioMes);

  function exportarExcel() {
    const tasaProyeccion =
      variacion === null
        ? 0
        : Math.max(-0.5, Math.min(0.5, variacion));

    const filas = [
      [
        "Mes",
        "Ventas registradas",
        "Comprobantes",
        "Dinero cobrado",
        "Pendiente de cobro",
        "Ganancia bruta",
        "Costo asignado",
        "ROI",
        "Margen",
        "Unidades con costo",
        "Unidades con costo pendiente",
        "ROAS",
        "Variación vs mes anterior",
        "Proyección próximo mes",
        "Proyección +2 meses",
        "Proyección +3 meses",
      ],
      [
        nombreMes,
        totalMes,
        ventasMes.length,
        cobradoMes,
        pendienteMes,
        gananciaEstimada === null ? "Sin datos" : gananciaEstimada,
        costoEstimado === null ? "Sin datos" : costoEstimado,
        roiEstimado === null ? "Sin datos" : `${roiEstimado.toFixed(2)}%`,
        margenReal === null ? "Sin datos" : `${margenReal.toFixed(2)}%`,
        unidadesConCosto,
        unidadesPendientesCosto,
        "Sin conectar Meta Ads",
        variacion === null
          ? "Sin base"
          : `${(variacion * 100).toFixed(1)}%`,
        proyeccion,
        proyeccion * (1 + tasaProyeccion),
        proyeccion * Math.pow(1 + tasaProyeccion, 2),
      ],
      [],
      [
        "Comprobante",
        "Fecha",
        "Cliente ID",
        "Total",
        "Cobrado",
        "Saldo",
        "Forma de pago",
      ],
    ];

    ventasMes.forEach((v) =>
      filas.push([
        v.numero || v.id,
        new Date(v.creado_en).toLocaleDateString("es-AR"),
        v.cliente_id || "",
        Number(v.total || 0),
        Number(v.abonado || 0),
        Math.max(
          0,
          Number(v.total || 0) - Number(v.abonado || 0)
        ),
        v.forma_pago || "",
      ])
    );

    filas.push([], ["Recomendaciones"]);

    recomendaciones.forEach((r) => filas.push([r]));

    filas.push(
      [],
      ["Criterio de cálculo"],
      [
        "La rentabilidad se calcula con el costo unitario registrado en los ítems de cada comprobante y las unidades que tienen costo asignado.",
      ],
      [
        "Las unidades con costo pendiente no se incluyen en el cálculo de rentabilidad.",
      ],
      [
        "La ganancia bruta no descuenta gastos operativos, impuestos, fletes ni comisiones.",
      ]
    );

    const xmlEscape = (v) =>
      String(v ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");

    const sheet = filas
      .map(
        (row) =>
          `<Row>${row
            .map(
              (v) =>
                `<Cell><Data ss:Type="${
                  typeof v === "number" ? "Number" : "String"
                }">${xmlEscape(v)}</Data></Cell>`
            )
            .join("")}</Row>`
      )
      .join("");

    const workbook = `<?xml version="1.0"?>
      <Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
      xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
      <Worksheet ss:Name="Resultados">
      <Table>${sheet}</Table>
      </Worksheet>
      </Workbook>`;

    const blob = new Blob([workbook], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = `Candido-resultados-${mesSeleccionado}.xls`;
    a.click();

    URL.revokeObjectURL(url);
  }

  function exportarPdf() {
    const w = window.open("", "_blank");

    if (!w) {
      setError(
        "Permití las ventanas emergentes para generar el informe PDF."
      );
      return;
    }

    const gananciaPdf =
      gananciaEstimada === null
        ? "Sin datos suficientes"
        : pesos(gananciaEstimada);

    const costoPdf =
      costoEstimado === null
        ? "Sin datos suficientes"
        : pesos(costoEstimado);

    const roiPdf =
      roiEstimado === null
        ? "Sin datos suficientes"
        : `${roiEstimado.toFixed(2)}%`;

    const margenPdf =
      margenReal === null
        ? "Sin datos suficientes"
        : `${margenReal.toFixed(2)}%`;

    w.document.write(`
      <!doctype html>
      <html lang="es">
      <head>
        <meta charset="utf-8">
        <title>Informe ${nombreMes}</title>
        <style>
          body {
            font: 14px Arial, sans-serif;
            color: #222;
            margin: 36px;
          }
          h1 { color: #a77d12; }
          h2 {
            margin-top: 28px;
            border-bottom: 1px solid #ddd;
            padding-bottom: 8px;
          }
          .kpis {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
          }
          .kpi {
            border: 1px solid #ddd;
            padding: 14px;
            border-radius: 8px;
          }
          .kpi b {
            display: block;
            font-size: 20px;
            margin-top: 6px;
          }
          li { margin: 10px 0; line-height: 1.5; }
          .nota {
            color: #666;
            font-size: 12px;
            margin-top: 30px;
          }
          @media print {
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <h1>Candido’s · Informe mensual</h1>
        <p><b>Período:</b> ${nombreMes}</p>

        <div class="kpis">
          <div class="kpi">
            Ventas registradas
            <b>${pesos(totalMes)}</b>
          </div>
          <div class="kpi">
            Comprobantes
            <b>${ventasMes.length}</b>
          </div>
          <div class="kpi">
            Dinero cobrado
            <b>${pesos(cobradoMes)}</b>
          </div>
          <div class="kpi">
            Pendiente de cobro
            <b>${pesos(pendienteMes)}</b>
          </div>
          <div class="kpi">
            Ganancia bruta
            <b>${gananciaPdf}</b>
          </div>
          <div class="kpi">
            Costo asignado
            <b>${costoPdf}</b>
          </div>
          <div class="kpi">
            ROI
            <b>${roiPdf}</b>
          </div>
          <div class="kpi">
            Margen bruto
            <b>${margenPdf}</b>
          </div>
          <div class="kpi">
            ROAS
            <b>Sin conectar Meta Ads</b>
          </div>
        </div>

        <h2>Lectura de resultados</h2>

        <p>
          Las ventas registradas representan el total de comprobantes
          emitidos durante el período. El dinero cobrado refleja los
          importes cargados como abonados. El pendiente es la diferencia
          entre el total y lo abonado.
        </p>

        <p>
          Variación respecto del mes anterior:
          <b>
            ${
              variacion === null
                ? "No hay datos comparables"
                : `${(variacion * 100).toFixed(1)}%`
            }
          </b>.
        </p>

        <p>
          La rentabilidad se calcula utilizando los costos unitarios
          guardados en los ítems de los comprobantes y las unidades
          que tienen costo asignado. No se utilizan los costos actuales
          del catálogo para recalcular ventas anteriores.
        </p>

        <p>
          Unidades con costo asignado:
          <b>${unidadesConCosto}</b>.
          Unidades con costo pendiente:
          <b>${unidadesPendientesCosto}</b>.
        </p>

        <p>
          La ganancia bruta no descuenta gastos operativos, impuestos,
          fletes ni comisiones. Por lo tanto, no representa utilidad neta.
        </p>

        <p>
          ROAS: <b>Sin conectar</b>. Para calcularlo hacen falta el gasto
          publicitario y las ventas atribuidas a anuncios de Meta.
        </p>

        <p>
          Proyección para el próximo mes:
          <b>${pesos(proyeccion)}</b>.
          Es una estimación simple basada en la variación entre los
          dos períodos y no representa ventas confirmadas.
        </p>

        <h2>Oportunidades de mejora</h2>
        <ul>
          ${recomendaciones.map((r) => `<li>${r}</li>`).join("")}
        </ul>

        <p class="nota">
          Informe interno generado a partir de los comprobantes cargados
          en Candido’s. No incluye operaciones que no estén registradas
          en el sistema.
        </p>

        <script>
          window.onload = () => window.print();
        <\/script>
      </body>
      </html>
    `);

    w.document.close();
  }

  return (
    <div className="admin-dashboard-page">
      <AdminHeader titulo="Candido’s · Administración" />

      <main className="admin-dashboard-content">
        <section className="admin-welcome">
          <div>
            <span className="admin-eyebrow">
              CENTRO DE CONTROL · DISTRIBUIDORA MAYORISTA
            </span>
            <h2>Resumen del negocio</h2>
            <p>
              Un vistazo a tus ventas, pedidos y movimiento comercial.
            </p>
          </div>

          <div className="admin-welcome-side">
            <span className="admin-live-dot" />
            <span>
              {actualizado
                ? `Actualizado ${actualizado.toLocaleTimeString("es-AR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}`
                : "Conectando datos"}
            </span>
            <Link to="/" className="admin-site-link">
              Ver tienda ↗
            </Link>
          </div>
        </section>

        {error && (
          <div className="admin-dashboard-error">{error}</div>
        )}

        <section className="admin-dashboard-section">
          <div className="admin-section-heading">
            <div>
              <span>ACCESOS DIRECTOS</span>
              <h3>Gestión diaria</h3>
            </div>
            <p>Entrá al área que necesitás administrar.</p>
          </div>

          <div className="admin-management-grid">
            <Link
              to="/pedidos-recibidos"
              className="admin-management-card orders-card"
            >
              <div className="admin-management-icon">▤</div>
              <div className="admin-management-copy">
                <span>OPERACIÓN WEB</span>
                <strong>Pedidos recibidos</strong>
                <small>
                  Revisá pedidos de la tienda y generá el comprobante
                  con sus productos cargados.
                </small>
              </div>
              <div className="admin-management-count">
                <strong>{cargando ? "—" : pendientes.length}</strong>
                <small>por gestionar</small>
              </div>
              <span className="admin-management-arrow">↗</span>
            </Link>

            <Link
              to="/admin/clientes"
              className="admin-management-card customers-card"
            >
              <div className="admin-management-icon">♙</div>
              <div className="admin-management-copy">
                <span>GESTIÓN COMERCIAL</span>
                <strong>Clientes y ventas</strong>
                <small>
                  Administrá clientes, registrá ventas y consultá el
                  historial de comprobantes.
                </small>
              </div>
              <div className="admin-management-count">
                <strong>{cargando ? "—" : ventas.length}</strong>
                <small>comprobantes</small>
              </div>
              <span className="admin-management-arrow">↗</span>
            </Link>

            <Link
              to="/admin/comprobantes"
              className="admin-management-card receipts-card"
            >
              <div className="admin-management-icon">▧</div>
              <div className="admin-management-copy">
                <span>SEGUIMIENTO</span>
                <strong>Comprobantes</strong>
                <small>
                  Consultá todas las ventas emitidas y controlá cuáles
                  fueron enviadas.
                </small>
              </div>
              <div className="admin-management-count">
                <strong>{cargando ? "—" : ventas.length}</strong>
                <small>emitidos</small>
              </div>
              <span className="admin-management-arrow">↗</span>
            </Link>

            <Link
              to="/admin/inventario"
              className="admin-management-card inventory-card"
            >
              <div className="admin-management-icon">▦</div>
              <div className="admin-management-copy">
                <span>DEPÓSITO</span>
                <strong>Inventario y stock</strong>
                <small>
                  Registrá compras, revisá existencias y detectá
                  productos para reponer.
                </small>
              </div>
              <div className="admin-management-count">
                <strong>↗</strong>
                <small>control</small>
              </div>
              <span className="admin-management-arrow">↗</span>
            </Link>
          </div>
        </section>

        <section className="admin-dashboard-section">
          <div className="admin-section-heading">
            <div>
              <span>INDICADORES PRINCIPALES</span>
              <h3>Rendimiento comercial</h3>
            </div>
            <p>Importes calculados sobre comprobantes emitidos.</p>
          </div>

          {cargando ? (
            <div className="admin-loading">
              Cargando indicadores...
            </div>
          ) : (
            <div className="admin-kpi-grid">
              <article className="admin-kpi admin-kpi-primary">
                <div className="admin-kpi-top">
                  <span>Ventas registradas del mes</span>
                  <i>↗</i>
                </div>
                <strong>{pesos(totalMes)}</strong>
                <small>
                  {ventasMes.length} operaciones registradas
                </small>
              </article>

              <article className="admin-kpi">
                <div className="admin-kpi-top">
                  <span>Registrado hoy</span>
                  <i>◷</i>
                </div>
                <strong>{pesos(total(ventasHoy))}</strong>
                <small>
                  {ventasHoy.length} comprobantes registrados
                </small>
              </article>

              <article className="admin-kpi">
                <div className="admin-kpi-top">
                  <span>Registrado esta semana</span>
                  <i>▥</i>
                </div>
                <strong>{pesos(total(ventasSemana))}</strong>
                <small>
                  {ventasSemana.length} operaciones registradas desde
                  el lunes
                </small>
              </article>

              <article className="admin-kpi">
                <div className="admin-kpi-top">
                  <span>Dinero cobrado</span>
                  <i>✓</i>
                </div>
                <strong>{pesos(cobradoTotal)}</strong>
                <small>Importe efectivamente recibido</small>
              </article>

              <article className="admin-kpi">
                <div className="admin-kpi-top">
                  <span>Pendiente de cobro</span>
                  <i>◷</i>
                </div>
                <strong>{pesos(pendienteTotal)}</strong>
                <small>Saldo que todavía falta ingresar</small>
              </article>

              <article className="admin-kpi admin-kpi-estimate">
                <div className="admin-kpi-top">
                  <span>Ganancia bruta</span>
                  <i>≈</i>
                </div>
                <strong>
                  {gananciaEstimada === null
                    ? "Sin datos"
                    : pesos(gananciaEstimada)}
                </strong>
                <small>{notaCostos}</small>
              </article>

              <article className="admin-kpi admin-kpi-estimate">
                <div className="admin-kpi-top">
                  <span>ROI</span>
                  <i>↗</i>
                </div>
                <strong>
                  {roiEstimado === null
                    ? "Sin datos"
                    : `${roiEstimado.toFixed(2)}%`}
                </strong>
                <small>
                  {roiEstimado === null
                    ? "Se necesita costo asignado para calcularlo"
                    : "Ganancia bruta ÷ costo asignado"}
                </small>
              </article>

              <article className="admin-kpi admin-kpi-unavailable">
                <div className="admin-kpi-top">
                  <span>ROAS de publicidad</span>
                  <i>◎</i>
                </div>
                <strong>Sin conectar</strong>
                <small>
                  Requiere Meta Ads y ventas atribuidas a campañas
                </small>
              </article>
            </div>
          )}

          <p className="admin-kpi-disclaimer">
            La rentabilidad utiliza los costos registrados en los ítems
            de cada comprobante. Las unidades sin costo asignado no se
            incluyen en el cálculo. La ganancia bruta no descuenta gastos,
            impuestos, fletes ni comisiones. El ROAS requiere conectar
            Meta Ads y disponer de ventas atribuidas a anuncios.
          </p>
        </section>

        <section className="admin-dashboard-lower">
          <article className="admin-insight-panel admin-week-panel">
            <div className="admin-panel-heading">
              <div>
                <span>ÚLTIMOS 7 DÍAS</span>
                <h3>Movimiento de ventas</h3>
              </div>
              <b>{pesos(total(ventasSemana))}</b>
            </div>

            <div
              className="admin-week-chart"
              aria-label="Facturación diaria de la semana"
            >
              {dias.map((d, idx) => (
                <div
                  className="admin-week-column"
                  key={d.fecha.toISOString()}
                  title={`${fechaCorta(d.fecha)}: ${pesos(d.monto)}`}
                >
                  <div className="admin-week-bar-track">
                    <div
                      className={`admin-week-bar ${
                        idx === ( (ahora.getDay() + 6) % 7 )
                          ? "today"
                          : ""
                      }`}
                      style={{
                        height: `${Math.max(
                          d.monto ? 7 : 3,
                          (d.monto / maxDia) * 100
                        )}%`,
                      }}
                    />
                  </div>
                  <small>
                    {new Intl.DateTimeFormat("es-AR", {
                      weekday: "short",
                    })
                      .format(d.fecha)
                      .replace(".", "")}
                  </small>
                </div>
              ))}
            </div>

            <p className="admin-panel-footnote">
              La evolución se calcula con los comprobantes emitidos y
              registrados en el sistema.
            </p>
          </article>

          <article className="admin-insight-panel admin-products-panel">
            <div className="admin-panel-heading">
              <div>
                <span>RANKING</span>
                <h3>Productos más vendidos</h3>
              </div>
              <span className="admin-panel-pill">Top 5</span>
            </div>

            {topProductos.length ? (
              <div className="admin-product-ranking">
                {topProductos.map(([nombre, cantidad], idx) => (
                  <div className="admin-product-rank" key={nombre}>
                    <span className="admin-product-position">
                      0{idx + 1}
                    </span>
                    <div className="admin-product-info">
                      <div>
                        <strong>{nombre}</strong>
                        <small>
                          {cantidad.toLocaleString("es-AR")} unidades
                        </small>
                      </div>
                      <div className="admin-product-track">
                        <i
                          style={{
                            width: `${(cantidad / maxProducto) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="admin-empty-insight">
                Todavía no hay productos registrados en comprobantes.
              </p>
            )}
          </article>
        </section>

        <section className="admin-report-tools">
          <div className="admin-report-heading">
            <div>
              <span>ANÁLISIS Y EXPORTACIÓN</span>
              <h3>Informe mensual</h3>
              <p>
                Incluye resultados, lectura del período y oportunidades
                de mejora.
              </p>
            </div>

            <input
              aria-label="Mes del informe"
              type="month"
              value={mesSeleccionado}
              onChange={(e) => setMesSeleccionado(e.target.value)}
            />
          </div>

          <div className="admin-report-summary">
            <div>
              <span>Variación mensual</span>
              <strong>
                {variacion === null
                  ? "Sin base"
                  : `${variacion >= 0 ? "+" : ""}${(
                      variacion * 100
                    ).toFixed(1)}%`}
              </strong>
            </div>

            <div>
              <span>Proyección próximo mes</span>
              <strong>{pesos(proyeccion)}</strong>
            </div>

            <div>
              <span>Operaciones del período</span>
              <strong>{ventasMes.length}</strong>
            </div>
          </div>

          <ul className="admin-report-recommendations">
            {recomendaciones.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>

          <div className="admin-report-actions">
            <button type="button" onClick={exportarPdf}>
              Exportar informe PDF
            </button>
            <button type="button" onClick={exportarExcel}>
              Exportar Excel (.xls)
            </button>
          </div>
        </section>

        <section className="admin-dashboard-footer-stats">
          <div>
            <span>Pedidos recibidos</span>
            <strong>{cargando ? "—" : pedidos.length}</strong>
          </div>
          <div>
            <span>Por gestionar</span>
            <strong>{cargando ? "—" : pendientes.length}</strong>
          </div>
          <div>
            <span>Comprobantes emitidos</span>
            <strong>{cargando ? "—" : ventas.length}</strong>
          </div>
          <div>
            <span>Ventas registradas</span>
            <strong>
              {cargando ? "—" : pesos(total(ventas))}
            </strong>
          </div>
          <div>
            <span>Dinero cobrado</span>
            <strong>
              {cargando ? "—" : pesos(cobradoTotal)}
            </strong>
          </div>
          <div>
            <span>Pendiente de cobro</span>
            <strong>
              {cargando ? "—" : pesos(pendienteTotal)}
            </strong>
          </div>
        </section>

        <footer className="admin-dashboard-footer">
          CANDIDO’S <span>·</span> Acompañamos el crecimiento de tu negocio.
        </footer>
      </main>
    </div>
  );
}



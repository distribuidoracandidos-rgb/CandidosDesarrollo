import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../services/supabaseClient";
import AdminHeader from "../components/AdminHeader";
import "../styles/Orders.css";
import "../styles/AdminOrders.css";

const pesos = (n) => `$ ${Number(n || 0).toLocaleString("es-AR", { maximumFractionDigits: 2 })}`;
const fecha = (v) => v ? new Date(v).toLocaleString("es-AR", { dateStyle:"short", timeStyle:"short" }) : "Fecha no disponible";

function crearImagenTicket(datos) {
  const ancho = 900, margen = 54, altoLinea = 43;
  const alto = 760 + datos.items.length * altoLinea;
  const canvas = document.createElement("canvas"); canvas.width = ancho; canvas.height = alto;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0,0,ancho,alto);
  ctx.fillStyle = "#151515"; ctx.textAlign = "center"; ctx.font = "bold 42px Arial"; ctx.fillText("CANDIDO'S", ancho/2, 75);
  ctx.font = "bold 17px Arial"; ctx.fillText("DISTRIBUIDORA MAYORISTA", ancho/2, 108);
  ctx.fillStyle = "#a17b00"; ctx.font = "bold 15px Arial"; ctx.fillText("Acompañamos el crecimiento de tu negocio.", ancho/2, 140);
  ctx.strokeStyle = "#dedede"; ctx.beginPath(); ctx.moveTo(margen,175); ctx.lineTo(ancho-margen,175); ctx.stroke();
  ctx.textAlign = "left"; ctx.fillStyle = "#222"; ctx.font = "20px Arial";
  ctx.fillText(`Comprobante N° ${datos.numero}`, margen, 220);
  ctx.fillText(`Fecha: ${fecha(datos.creado_en)}`, margen, 255);
  ctx.fillText(`Cliente: ${datos.cliente}`, margen, 290);
  if(datos.telefono) ctx.fillText(`Teléfono: ${datos.telefono}`, margen, 325);
  let y = datos.telefono ? 385 : 350;
  ctx.fillStyle="#f4b400"; ctx.fillRect(margen,y-27,ancho-margen*2,39);
  ctx.fillStyle="#171717"; ctx.font="bold 16px Arial"; ctx.fillText("PRODUCTO",margen+12,y);
  ctx.textAlign="right"; ctx.fillText("CANT.",ancho-330,y); ctx.fillText("PRECIO",ancho-190,y); ctx.fillText("IMPORTE",ancho-margen-10,y);
  y += 48; ctx.font="16px Arial"; ctx.textAlign="left";
  datos.items.forEach(it=>{ctx.fillStyle="#222";ctx.fillText(`${it.nombre}${it.formato ? ` · ${it.formato}` : ""}`.slice(0,42),margen+12,y);ctx.textAlign="right";ctx.fillText(String(it.cantidad),ancho-330,y);ctx.fillText(pesos(it.precio_unitario),ancho-190,y);ctx.fillText(pesos(it.cantidad*it.precio_unitario),ancho-margen-10,y);ctx.textAlign="left";y+=altoLinea;});
  y+=15;ctx.strokeStyle="#ddd";ctx.beginPath();ctx.moveTo(margen,y);ctx.lineTo(ancho-margen,y);ctx.stroke();y+=43;
  const filas=[["Subtotal",datos.subtotal],["Descuento",datos.descuento],["TOTAL",datos.total],["Forma de pago",datos.forma_pago],["Abonado",datos.abonado],["Saldo pendiente",datos.saldo]];
  filas.forEach(([label,val])=>{ctx.textAlign="left";ctx.font=label==="TOTAL"?"bold 25px Arial":"18px Arial";ctx.fillStyle="#222";ctx.fillText(label,margen+12,y);ctx.textAlign="right";ctx.fillText(typeof val==="number"?pesos(val):String(val),ancho-margen-12,y);y+=38;});
  y+=20;ctx.textAlign="center";ctx.font="bold 19px Arial";ctx.fillText("¡Gracias por confiar en Candido's!",ancho/2,y);y+=30;ctx.font="14px Arial";ctx.fillStyle="#777";ctx.fillText("Paraná, Entre Ríos · Comprobante interno no fiscal",ancho/2,y);
  return new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.82));
}

export default function Orders() {
  const [pedidos,setPedidos]=useState([]); const [items,setItems]=useState([]);
  const [cargando,setCargando]=useState(true); const [abierto,setAbierto]=useState(null);
  const [cliente,setCliente]=useState({nombre:"",telefono:""}); const [formaPago,setFormaPago]=useState("Efectivo");
  const [abonado,setAbonado]=useState(""); const [descuento,setDescuento]=useState("0"); const [notas,setNotas]=useState("");
  const [guardando,setGuardando]=useState(false); const [error,setError]=useState(""); const [aviso,setAviso]=useState("");

  async function cargar(){setCargando(true);const [p,i]=await Promise.all([supabase.from("pedidos").select("*").order("creado_en",{ascending:false}),supabase.from("pedido_items").select("*")]);setPedidos(p.data||[]);setItems(i.data||[]);if(p.error||i.error)setError(p.error?.message||i.error?.message);setCargando(false);}
  useEffect(()=>{cargar();},[]);
  const seleccionado=pedidos.find(p=>p.id===abierto);
  const lineas=useMemo(()=>seleccionado?items.filter(i=>i.pedido_id===seleccionado.id):[],[items,seleccionado]);
  const subtotal=lineas.reduce((s,i)=>s+Number(i.precio_unitario||0)*Number(i.cantidad||0),0);
  const total=Math.max(0,subtotal-Math.max(0,Number(descuento)||0));
  const abonadoNum=abonado===""?total:Math.max(0,Number(abonado)||0);

  async function emitir(e){
    e.preventDefault();setError("");setAviso("");
    if(!cliente.nombre.trim()){setError("Ingresá el nombre del cliente para identificar el comprobante.");return;}
    if(!lineas.length){setError("Este pedido no tiene productos asociados.");return;}
    if(Number(descuento)>subtotal){setError("El descuento no puede superar el subtotal de los productos.");return;}
    if(abonadoNum>total){setError("El monto abonado no puede superar el total.");return;}
    setGuardando(true);
    const { data: comprobanteExistente, error: errorVinculo } = await supabase
      .from("comprobantes_ventas")
      .select("id,numero")
      .eq("pedido_id", seleccionado.id)
      .maybeSingle();
    if (errorVinculo) {
      setGuardando(false);
      setError("Antes de emitir desde un pedido, ejecutá en Supabase la migración 202612280002_vincular_pedidos_comprobantes.sql. Detalle: " + errorVinculo.message);
      return;
    }
    if (comprobanteExistente) {
      setGuardando(false);
      setError(`Este pedido ya tiene asociado el comprobante ${comprobanteExistente.numero}. No se puede emitir otro desde el mismo pedido.`);
      return;
    }
    let clienteId=null;
    if(cliente.telefono.trim()){
      const existente=await supabase.from("clientes").select("id").eq("telefono",cliente.telefono.trim()).maybeSingle();
      if(existente.data)clienteId=existente.data.id;
    }
    if(!clienteId){
      const porNombre=await supabase.from("clientes").select("id").eq("nombre",cliente.nombre.trim()).maybeSingle();
      if(porNombre.error){setGuardando(false);setError(`No se pudo buscar el cliente: ${porNombre.error.message}`);return;}
      if(porNombre.data) clienteId=porNombre.data.id;
      else {
        const nuevo=await supabase.from("clientes").insert({nombre:cliente.nombre.trim(),telefono:cliente.telefono.trim()||null}).select("id").single();
        if(nuevo.error){setGuardando(false);setError(`No se pudo crear el cliente: ${nuevo.error.message}`);return;} clienteId=nuevo.data.id;
      }
    }
    const itemsVenta=lineas.map(i=>({nombre:i.producto_nombre,formato:i.tipo||"Unidad",cantidad:Number(i.cantidad),precio_unitario:Number(i.precio_unitario)}));
    const {data,error:rpcError}=await supabase.rpc("registrar_comprobante_venta",{p_cliente_id:clienteId,p_items:itemsVenta,p_descuento:Number(descuento)||0,p_forma_pago:formaPago,p_abonado:abonadoNum,p_notas:[notas.trim(),`Generado desde pedido ${seleccionado.id}`].filter(Boolean).join(" · ")});
    if(rpcError){setGuardando(false);setError(`No se pudo emitir el comprobante: ${rpcError.message}`);return;}
    const nuevo=Array.isArray(data)?data[0]:data;
    const relacion=await supabase.from("comprobantes_ventas").update({pedido_id:seleccionado.id}).eq("id",nuevo.id);
    const ticket={numero:nuevo.numero,creado_en:nuevo.creado_en,cliente:cliente.nombre,telefono:cliente.telefono,items:itemsVenta,subtotal,descuento:Number(descuento)||0,total,forma_pago:formaPago,abonado:abonadoNum,saldo:Math.max(0,total-abonadoNum)};
    const blob=await crearImagenTicket(ticket);
    const file=new File([blob],`Candido-comprobante-${nuevo.numero}.jpg`,{type:"image/jpeg"});
    setGuardando(false);
    if(relacion.error)setAviso("El comprobante se emitió, pero falta aplicar la migración de vinculación de pedidos para asociarlo automáticamente.");
    else setAviso(`Comprobante ${nuevo.numero} emitido y vinculado al pedido.`);
    try { if(navigator.share && navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:`Comprobante ${nuevo.numero}`,text:`Comprobante de Candido's para ${cliente.nombre}`});} else {const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=file.name;a.click();URL.revokeObjectURL(url);window.open(`https://wa.me/?text=${encodeURIComponent(`Te envío el comprobante ${nuevo.numero} de Candido's.`)}`,"_blank","noopener,noreferrer");} } catch(e){if(e.name!=="AbortError")setError("El comprobante quedó guardado. No se pudo abrir la opción de compartir; podés descargarlo desde el aviso.");}
    setCliente({nombre:"",telefono:""});setAbierto(null);setDescuento("0");setAbonado("");setNotas("");await cargar();
  }

  return <div className="admin-page admin-orders-page"><AdminHeader titulo="Pedidos recibidos" />
    <main className="admin-orders-content"><div className="admin-orders-heading"><div><Link to="/admin" className="admin-orders-back">← Panel de gestión</Link><h2>Pedidos recibidos</h2><p>Revisá cada pedido y emití su comprobante sin volver a cargar los productos.</p></div><span>{pedidos.length} pedidos</span></div>
      {error&&<p className="admin-alerta">{error}</p>}{aviso&&<p className="admin-orders-notice">{aviso}</p>}
      {cargando?<p className="admin-vacio">Cargando pedidos...</p>:!pedidos.length?<div className="admin-orders-empty">Todavía no hay pedidos recibidos.</div>:<div className="admin-orders-layout"><section className="admin-orders-list">{pedidos.map(p=>{const its=items.filter(i=>i.pedido_id===p.id);const active=abierto===p.id;return <button type="button" key={p.id} className={`admin-order-row ${active?"active":""}`} onClick={()=>{setAbierto(active?null:p.id);setError("");setAviso("");if(!active){const sub=items.filter(i=>i.pedido_id===p.id).reduce((s,i)=>s+Number(i.precio_unitario||0)*Number(i.cantidad||0),0);setDescuento(Math.max(0,sub-Number(p.total||sub)).toFixed(2));const nombre=p.cliente_nombre||p.nombre_cliente||p.nombre||p.comercio||((typeof p.cliente==="string")?p.cliente:"")||"Cliente web";const telefono=p.cliente_telefono||p.telefono||p.whatsapp||"";setCliente({nombre,telefono});setAbonado("");setNotas("");}}}><span className="admin-order-date">{fecha(p.creado_en)}</span><strong>{pesos(p.total)}</strong><span className="admin-order-meta">{its.length} artículo(s) · {p.estado||"Recibido"}</span><span className="admin-order-arrow">{active?"−":"+"}</span></button>;})}</section>
      <section className="admin-order-detail">{!seleccionado?<div className="admin-order-placeholder"><span>↖</span><strong>Seleccioná un pedido</strong><p>Acá vas a ver el detalle y vas a poder emitir el comprobante.</p></div>:<><div className="admin-order-detail-title"><div><small>DETALLE DEL PEDIDO</small><h3>Pedido #{String(seleccionado.id).slice(0,8)}</h3><p>{fecha(seleccionado.creado_en)}</p></div><strong>{pesos(seleccionado.total)}</strong></div><div className="admin-order-items">{lineas.map((i,index)=><div className="admin-order-item" key={i.id||index}><div><strong>{i.producto_nombre}</strong><small>{i.tipo||"Unidad"} · Cantidad: {i.cantidad}</small></div><b>{pesos(Number(i.precio_unitario)*Number(i.cantidad))}</b></div>)}</div><div className="admin-order-total"><span>Total del pedido</span><strong>{pesos(seleccionado.total??subtotal)}</strong></div>
      <form className="admin-order-form" onSubmit={emitir}><h4>Datos para el comprobante</h4><p>Los productos, cantidades y precios se cargan automáticamente. Si el pedido no trae datos personales, se usa “Cliente web”; podés reemplazarlo por el nombre real antes de emitir.</p><label>Nombre del cliente<input value={cliente.nombre} onChange={e=>setCliente({...cliente,nombre:e.target.value})} required placeholder="Nombre y apellido o nombre del comercio" /></label><label>Teléfono / WhatsApp<input value={cliente.telefono} onChange={e=>setCliente({...cliente,telefono:e.target.value})} placeholder="Para asociarlo a un cliente existente" /></label><div className="admin-order-form-grid"><label>Descuento ($)<input type="number" min="0" max={subtotal} step="0.01" value={descuento} onChange={e=>setDescuento(e.target.value)} /></label><label>Forma de pago<select value={formaPago} onChange={e=>setFormaPago(e.target.value)}><option>Efectivo</option><option>Transferencia</option><option>Mercado Pago</option><option>Tarjeta</option><option>Cuenta corriente</option><option>Mixto</option></select></label></div><label>Abonado ($)<input type="number" min="0" max={total} step="0.01" placeholder={pesos(total)} value={abonado} onChange={e=>setAbonado(e.target.value)} /></label><label>Observaciones<textarea value={notas} onChange={e=>setNotas(e.target.value)} placeholder="Opcional" rows="2" /></label><div className="admin-order-total"><span>Importe del comprobante</span><strong>{pesos(total)}</strong></div><button className="admin-order-submit" type="submit" disabled={guardando}>{guardando?"Generando comprobante...":"Generar comprobante automático y compartir"}</button></form></>}</section></div>}
    </main>
  </div>;
}

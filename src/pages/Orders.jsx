import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../services/supabaseClient";
import AdminHeader from "../components/AdminHeader";
import "../styles/Orders.css";
import "../styles/AdminOrders.css";

const pesos = (n) => `$ ${Number(n || 0).toLocaleString("es-AR", { maximumFractionDigits: 2 })}`;
const fecha = (v) => v ? new Date(v).toLocaleString("es-AR", { dateStyle:"short", timeStyle:"short" }) : "Fecha no disponible";

function cargarImagen(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function crearImagenTicket(datos) {
  const ancho = 900, margen = 54, altoLinea = 43;
  const alto = 1000 + datos.items.length * altoLinea;
  const canvas = document.createElement("canvas"); canvas.width = ancho; canvas.height = alto;
  const ctx = canvas.getContext("2d");
  const [logo, qr] = await Promise.all([cargarImagen("/candido-logo.jpg"), cargarImagen("/instagram-qr.jpg")]);
  ctx.fillStyle = "#fff"; ctx.fillRect(0,0,ancho,alto);

  // Encabezado: logo original alineado a la izquierda y datos de la empresa.
  if (logo) {
    const maxW = 220, maxH = 145, ratio = Math.min(maxW / logo.width, maxH / logo.height);
    const w = logo.width * ratio, h = logo.height * ratio;
    ctx.drawImage(logo, margen, 35, w, h);
  }
  ctx.textAlign = "right"; ctx.fillStyle = "#171717"; ctx.font = "bold 34px Arial";
  ctx.fillText("CANDIDO'S", ancho-margen, 70);
  ctx.font = "bold 17px Arial"; ctx.fillText("DISTRIBUIDORA MAYORISTA", ancho-margen, 101);
  ctx.fillStyle = "#9a7200"; ctx.font = "bold 15px Arial";
  ctx.fillText("Acompañamos el crecimiento de tu negocio.", ancho-margen, 132);
  ctx.textAlign = "left"; ctx.fillStyle = "#222"; ctx.font = "20px Arial";
  ctx.fillText(`Comprobante N° ${datos.numero}`, margen, 215);
  ctx.fillText(`Fecha: ${fecha(datos.creado_en)}`, margen, 250);
  ctx.fillText(`Cliente: ${datos.cliente}`, margen, 285);
  if(datos.telefono) ctx.fillText(`Teléfono: ${datos.telefono}`, margen, 320);
  let y = datos.telefono ? 380 : 345;
  ctx.fillStyle="#f4b400"; ctx.fillRect(margen,y-27,ancho-margen*2,39);
  ctx.fillStyle="#171717"; ctx.font="bold 16px Arial"; ctx.textAlign="left"; ctx.fillText("PRODUCTO",margen+12,y);
  ctx.textAlign="right"; ctx.fillText("CANT.",ancho-330,y); ctx.fillText("PRECIO",ancho-190,y); ctx.fillText("IMPORTE",ancho-margen-10,y);
  y += 48; ctx.font="16px Arial"; ctx.textAlign="left";
  datos.items.forEach(it=>{ctx.fillStyle="#222";ctx.fillText(`${it.nombre}${it.formato ? ` · ${it.formato}` : ""}`.slice(0,42),margen+12,y);ctx.textAlign="right";ctx.fillText(String(it.cantidad),ancho-330,y);ctx.fillText(pesos(it.precio_unitario),ancho-190,y);ctx.fillText(pesos(it.cantidad*it.precio_unitario),ancho-margen-10,y);ctx.textAlign="left";y+=altoLinea;});
  y+=15;ctx.strokeStyle="#ddd";ctx.beginPath();ctx.moveTo(margen,y);ctx.lineTo(ancho-margen,y);ctx.stroke();y+=43;
  const filas=[["Subtotal",datos.subtotal],["Descuento",datos.descuento],["TOTAL",datos.total],["Forma de pago",datos.forma_pago],["Abonado",datos.abonado],["Saldo pendiente",datos.saldo]];
  filas.forEach(([label,val])=>{ctx.textAlign="left";ctx.font=label==="TOTAL"?"bold 25px Arial":"18px Arial";ctx.fillStyle=label==="TOTAL"?"#111":"#222";if(label==="TOTAL")ctx.fillRect(margen,y-24,ancho-margen*2,38);if(label==="TOTAL")ctx.fillStyle="#f4b400";ctx.fillText(label,margen+12,y);ctx.textAlign="right";ctx.fillText(typeof val==="number"?pesos(val):String(val),ancho-margen-12,y);y+=38;});
  y+=25; ctx.strokeStyle="#ddd";ctx.beginPath();ctx.moveTo(margen,y);ctx.lineTo(ancho-margen,y);ctx.stroke();y+=42;
  ctx.textAlign="left";ctx.fillStyle="#171717";ctx.font="bold 19px Arial";ctx.fillText("¡Gracias por confiar en Candido's!",margen,y);y+=30;
  ctx.font="14px Arial";ctx.fillStyle="#555";ctx.fillText("Visitá nuestra página web:",margen,y);y+=24;
  const linkTop = y - 16; const linkBottom = y + 5;
  ctx.font="bold 16px Arial";ctx.fillStyle="#1759a5";ctx.fillText("https://candidos-desarrollo.vercel.app/",margen,y);
  const linkRight = margen + ctx.measureText("https://candidos-desarrollo.vercel.app/").width;
  ctx.strokeStyle="#1759a5";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(margen,y+4);ctx.lineTo(linkRight,y+4);ctx.stroke();
  ctx.font="13px Arial";ctx.fillStyle="#777";ctx.fillText("Paraná, Entre Ríos · Comprobante interno no fiscal",margen,y+34);
  if (qr) {
    const size = 150, qx = ancho - margen - size, qy = Math.max(y - 45, alto - size - 45);
    ctx.fillStyle="#fff";ctx.fillRect(qx-8,qy-8,size+16,size+36);ctx.drawImage(qr,qx,qy,size,size);
    ctx.textAlign="center";ctx.font="bold 13px Arial";ctx.fillStyle="#222";ctx.fillText("Seguinos en Instagram",qx+size/2,qy+size+22);
  }
  return new Promise(resolve=>canvas.toBlob(blob=>resolve({blob, linkRect:{left:margen,top:linkTop,right:linkRight,bottom:linkBottom},canvasWidth:ancho,canvasHeight:alto}),"image/jpeg",0.9));
}

function crearPdfDesdeJpeg(ticketImage) {
  return new Promise((resolve,reject)=>{
    const blob=ticketImage.blob;
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error("No se pudo preparar el PDF."));
    reader.onload=()=>{
      try {
        const base64=String(reader.result).split(",")[1]; const binary=atob(base64); const jpg=new Uint8Array(binary.length);
        for(let i=0;i<binary.length;i++) jpg[i]=binary.charCodeAt(i);
        const image=new Image(); const url=URL.createObjectURL(blob);
        image.onload=()=>{
          URL.revokeObjectURL(url);
          const pageW=595.28, drawW=pageW-40, scale=drawW/image.width, drawH=image.height*scale, pageH=Math.max(842,drawH+40);
          const r=ticketImage.linkRect;
          const rect=[20+r.left*scale, pageH-20-r.bottom*scale, 20+r.right*scale, pageH-20-r.top*scale];
          const enc=new TextEncoder(), chunks=[];let offset=0;const offsets=[];
          const add=v=>{const b=typeof v==="string"?enc.encode(v):v;chunks.push(b);offset+=b.length;};
          add("%PDF-1.4\n%âãÏÓ\n");
          const objects=[
            `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`,
            `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`,
            `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R /Annots [6 0 R] >>\nendobj\n`,
            `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`
          ];
          objects.forEach((o,i)=>{offsets[i+1]=offset;add(o);if(i===3){add(jpg);add("\nendstream\nendobj\n");}});
          const stream=`q\n${drawW} 0 0 ${drawH} 20 ${pageH-drawH-20} cm\n/Im0 Do\nQ\n`;
          offsets[5]=offset;add(`5 0 obj\n<< /Length ${enc.encode(stream).length} >>\nstream\n${stream}endstream\nendobj\n`);
          offsets[6]=offset;add(`6 0 obj\n<< /Type /Annot /Subtype /Link /Rect [${rect.join(" ")}] /Border [0 0 0] /A << /S /URI /URI (https://candidos-desarrollo.vercel.app/) >> >>\nendobj\n`);
          const xref=offset;add("xref\n0 7\n0000000000 65535 f \n");for(let i=1;i<=6;i++)add(`${String(offsets[i]).padStart(10,"0")} 00000 n \n`);
          add(`trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
          resolve(new Blob(chunks,{type:"application/pdf"}));
        };
        image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("No se pudo leer la imagen del comprobante."));};image.src=url;
      }catch(e){reject(e);}
    };
    reader.readAsDataURL(blob);
  });
}

export default function Orders() {
  const [pedidos,setPedidos]=useState([]); const [items,setItems]=useState([]); const [comprobantes,setComprobantes]=useState([]); const [itemsComprobantes,setItemsComprobantes]=useState([]); const [clientes,setClientes]=useState([]);
  const [cargando,setCargando]=useState(true); const [abierto,setAbierto]=useState(null);
  const [cliente,setCliente]=useState({nombre:"",telefono:"",direccion:""}); const [clienteIdSeleccionado,setClienteIdSeleccionado]=useState(""); const [formaPago,setFormaPago]=useState("Efectivo");
  const [abonado,setAbonado]=useState("0"); const [descuento,setDescuento]=useState("0"); const [notas,setNotas]=useState("");
  const [tipoDesc, setTipoDesc] = useState("%");
  const [valorDesc, setValorDesc] = useState("");
  const [guardando,setGuardando]=useState(false); const [error,setError]=useState(""); const [aviso,setAviso]=useState("");

  async function cargar(){setCargando(true);const [p,i,c,ci,cl]=await Promise.all([supabase.from("pedidos").select("*").order("creado_en",{ascending:false}),supabase.from("pedido_items").select("*"),supabase.from("comprobantes_ventas").select("id,numero,pedido_id,creado_en,enviado_en,envio_medio,subtotal,descuento,total,forma_pago,abonado,saldo,cliente_id"),supabase.from("comprobantes_ventas_items").select("*"),supabase.from("clientes").select("id,nombre,telefono,direccion")]);setPedidos(p.data||[]);setItems(i.data||[]);setComprobantes(c.data||[]);setItemsComprobantes(ci.data||[]);setClientes(cl.data||[]);if(p.error||i.error||c.error||ci.error||cl.error)setError(p.error?.message||i.error?.message||c.error?.message||ci.error?.message||cl.error?.message);setCargando(false);}
  useEffect(()=>{cargar();},[]);
  const seleccionado=pedidos.find(p=>p.id===abierto);
  const lineas=useMemo(()=>seleccionado?items.filter(i=>i.pedido_id===seleccionado.id):[],[items,seleccionado]);
  const subtotal=lineas.reduce((s,i)=>s+Number(i.precio_unitario||0)*Number(i.cantidad||0),0);
  const descuentoAutomatico=tipoDesc === "%" ? Math.round(subtotal * Math.min(100, Math.max(0, Number(valorDesc) || 0))) / 100 : Math.min(subtotal, Math.max(0, Number(valorDesc) || 0));
  const total=Math.max(0,subtotal-descuentoAutomatico);
  const abonadoNum=abonado===""?0:Math.max(0,Number(abonado)||0);

  async function emitir(e){
    e.preventDefault();setError("");setAviso("");
    if(!cliente.nombre.trim()){setError("Ingresá el nombre del cliente para identificar el comprobante.");return;}
    if(!lineas.length){setError("Este pedido no tiene productos asociados.");return;}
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
    let clienteId=clienteIdSeleccionado||null;
    if(!clienteId && cliente.telefono.trim()){
      const existente=await supabase.from("clientes").select("id").eq("telefono",cliente.telefono.trim()).maybeSingle();
      if(existente.data)clienteId=existente.data.id;
    }
    if(!clienteId){
      const porNombre=await supabase.from("clientes").select("id").eq("nombre",cliente.nombre.trim()).maybeSingle();
      if(porNombre.error){setGuardando(false);setError(`No se pudo buscar el cliente: ${porNombre.error.message}`);return;}
      if(porNombre.data) clienteId=porNombre.data.id;
      else {
        const nuevo=await supabase.from("clientes").insert({nombre:cliente.nombre.trim(),telefono:cliente.telefono.trim()||null,direccion:cliente.direccion.trim()||null}).select("id").single();
        if(nuevo.error){setGuardando(false);setError(`No se pudo crear el cliente: ${nuevo.error.message}`);return;} clienteId=nuevo.data.id;
      }
    }
    if(clienteId){
      const actualizarCliente=await supabase.from("clientes").update({nombre:cliente.nombre.trim(),telefono:cliente.telefono.trim()||null,direccion:cliente.direccion.trim()||null}).eq("id",clienteId);
      if(actualizarCliente.error){setGuardando(false);setError(`No se pudieron guardar los datos del cliente: ${actualizarCliente.error.message}`);return;}
    }
    const itemsVenta=lineas.map(i=>({nombre:i.producto_nombre,formato:i.tipo||"Unidad",cantidad:Number(i.cantidad),precio_unitario:Number(i.precio_unitario)}));
    const {data,error:rpcError}=await supabase.rpc("registrar_comprobante_venta",{p_cliente_id:clienteId,p_items:itemsVenta,p_descuento:descuentoAutomatico,p_forma_pago:formaPago,p_abonado:abonadoNum,p_notas:[notas.trim(),`Generado desde pedido ${seleccionado.id}`].filter(Boolean).join(" · ")});
    if(rpcError){setGuardando(false);setError(`No se pudo emitir el comprobante: ${rpcError.message}`);return;}
    const nuevo=Array.isArray(data)?data[0]:data;
    const relacion=await supabase.from("comprobantes_ventas").update({pedido_id:seleccionado.id}).eq("id",nuevo.id);
    const vincularPedido=await supabase.from("pedidos").update({cliente_id:clienteId}).eq("id",seleccionado.id);
    const ticket={numero:nuevo.numero,creado_en:nuevo.creado_en,cliente:cliente.nombre,telefono:cliente.telefono,items:itemsVenta,subtotal,descuento:descuentoAutomatico,total,forma_pago:formaPago,abonado:abonadoNum,saldo:Math.max(0,total-abonadoNum)};
    const ticketImage=await crearImagenTicket(ticket);
    const blob=await crearPdfDesdeJpeg(ticketImage);
    const file=new File([blob],`Candido-comprobante-${nuevo.numero}.pdf`,{type:"application/pdf"});
    setGuardando(false);
    if(relacion.error||vincularPedido.error)setAviso("El comprobante se emitió. No se pudo guardar toda la vinculación; revisá que estén aplicadas las migraciones 002 y 006.");
    else setAviso(`Comprobante ${nuevo.numero} emitido y vinculado al pedido y al cliente.`);
    try { if(navigator.share && navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:`Comprobante ${nuevo.numero}`,text:`Comprobante de Candido's para ${cliente.nombre}`});} else {const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=file.name;a.click();URL.revokeObjectURL(url);window.open(`https://wa.me/?text=${encodeURIComponent(`Te envío el comprobante ${nuevo.numero} de Candido's.`)}`,"_blank","noopener,noreferrer");} } catch(e){if(e.name!=="AbortError")setError("El comprobante quedó guardado. No se pudo abrir la opción de compartir; podés descargarlo desde el aviso.");}
    setCliente({nombre:"",telefono:"",direccion:""});setClienteIdSeleccionado("");setAbierto(null);setDescuento("0");setValorDesc("");setAbonado("0");setNotas("");await cargar();
  }

  const comprobantePorPedido=(pedidoId)=>comprobantes.find(c=>c.pedido_id===pedidoId);

  async function compartirComprobante(pedidoId, formato) {
    const c=comprobantePorPedido(pedidoId);
    if(!c){setError("Primero generá el comprobante de este pedido.");return;}
    const pedido=pedidos.find(p=>p.id===pedidoId);
    const clienteGuardado=clientes.find(cl=>cl.id===c.cliente_id);
    const clienteNombre=clienteGuardado?.nombre||pedido?.cliente_nombre||pedido?.nombre_cliente||pedido?.nombre||pedido?.comercio||"Cliente";
    const telefono=clienteGuardado?.telefono||pedido?.cliente_telefono||pedido?.telefono||pedido?.whatsapp||"";
    const its=itemsComprobantes.filter(i=>i.comprobante_id===c.id);
    const ticket={numero:String(c.numero).padStart(7,"0"),creado_en:c.creado_en,cliente:clienteNombre,telefono,items:its.map(i=>({nombre:i.producto,formato:i.formato,cantidad:Number(i.cantidad),precio_unitario:Number(i.precio_unitario)})),subtotal:Number(c.subtotal),descuento:Number(c.descuento),total:Number(c.total),forma_pago:c.forma_pago,abonado:Number(c.abonado),saldo:Number(c.saldo)};
    try {
      const ticketImage=await crearImagenTicket(ticket);
      const blob=formato==="pdf"?await crearPdfDesdeJpeg(ticketImage):ticketImage.blob;
      const ext=formato==="pdf"?"pdf":"jpg"; const mime=formato==="pdf"?"application/pdf":"image/jpeg";
      const file=new File([blob],`Candido-comprobante-${ticket.numero}.${ext}`,{type:mime});
      if(navigator.share&&navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file],title:`Comprobante ${ticket.numero}`,text:`Comprobante de Candido's para ${clienteNombre}`});
        setAviso("Se abrió el menú para compartir. Cuando termines de enviarlo por WhatsApp, marcá el pedido como enviado.");
      } else {
        const url=URL.createObjectURL(blob); const a=document.createElement("a");a.href=url;a.download=file.name;a.click();
        window.setTimeout(()=>URL.revokeObjectURL(url),1500);
        const texto=`Te envío el comprobante ${ticket.numero} de Candido's.`;
        window.open(`https://wa.me/${String(telefono).replace(/\D/g,"")}?text=${encodeURIComponent(texto)}`,"_blank","noopener,noreferrer");
        setAviso(`Se descargó el comprobante ${ext.toUpperCase()}. Adjuntalo en WhatsApp y después marcá el pedido como enviado.`);
      }
    } catch(e){if(e.name!=="AbortError")setError(`No se pudo preparar el comprobante: ${e.message||e}`);}
  }

  async function marcarComprobanteEnviado(pedidoId) {
    const c=comprobantePorPedido(pedidoId); if(!c)return;
    const respuesta=window.prompt("¿Cómo lo enviaste? Escribí Foto o PDF.", c.envio_medio||"Foto");
    if(respuesta===null)return;
    const medio=respuesta.trim().toLowerCase();
    if(!["foto","pdf"].includes(medio)){setError("Indicá Foto o PDF para registrar el envío.");return;}
    const medioFinal=medio==="pdf"?"PDF":"Foto";
    const {error:e}=await supabase.from("comprobantes_ventas").update({enviado_en:new Date().toISOString(),envio_medio:medioFinal}).eq("id",c.id);
    if(e){setError(`No se pudo actualizar el estado: ${e.message}`);return;}
    setAviso("Comprobante marcado como enviado."); await cargar();
  }

  async function eliminarPedido(pedido) {
    const asociado = await supabase.from("comprobantes_ventas").select("id,numero").eq("pedido_id", pedido.id).maybeSingle();
    const avisoComprobante = asociado.data ? ` El comprobante ${asociado.data.numero} se conservará.` : "";
    if (!window.confirm(`¿Eliminar definitivamente el pedido web #${String(pedido.id).slice(0,8)}?${avisoComprobante}`)) return;
    setGuardando(true); setError("");
    const borrarItems = await supabase.from("pedido_items").delete().eq("pedido_id", pedido.id);
    if (borrarItems.error) { setGuardando(false); setError(`No se pudieron eliminar los artículos: ${borrarItems.error.message}`); return; }
    const borrarPedido = await supabase.from("pedidos").delete().eq("id", pedido.id);
    setGuardando(false);
    if (borrarPedido.error) { setError(`No se pudo eliminar el pedido: ${borrarPedido.error.message}`); return; }
    if (abierto === pedido.id) setAbierto(null);
    setAviso("Pedido eliminado. El comprobante asociado, si existía, se conservó.");
    await cargar();
  }

  return <div className="admin-page admin-orders-page"><AdminHeader titulo="Pedidos recibidos" />
    <main className="admin-orders-content"><div className="admin-orders-heading"><div><Link to="/admin" className="admin-orders-back">← Panel de gestión</Link><h2>Pedidos recibidos</h2><p>Revisá cada pedido y emití su comprobante sin volver a cargar los productos.</p></div><span>{pedidos.length} pedidos</span></div>
      {error&&<p className="admin-alerta">{error}</p>}{aviso&&<p className="admin-orders-notice">{aviso}</p>}
      {cargando?<p className="admin-vacio">Cargando pedidos...</p>:!pedidos.length?<div className="admin-orders-empty">Todavía no hay pedidos recibidos.</div>:<div className="admin-orders-layout"><section className="admin-orders-list">{pedidos.map(p=>{const its=items.filter(i=>i.pedido_id===p.id);const active=abierto===p.id;const comp=comprobantePorPedido(p.id);return <div className={`admin-order-row-wrap ${active?"active":""} ${comp?.enviado_en?"receipt-sent":comp?"receipt-pending":"receipt-no-receipt"}`} key={p.id}><button type="button" className={`admin-order-row ${active?"active":""}`} onClick={()=>{setAbierto(active?null:p.id);setError("");setAviso("");if(!active){const sub=items.filter(i=>i.pedido_id===p.id).reduce((s,i)=>s+Number(i.precio_unitario||0)*Number(i.cantidad||0),0);setDescuento(Math.max(0,sub-Number(p.total||sub)).toFixed(2));const nombre=p.cliente_nombre||p.nombre_cliente||p.nombre||p.comercio||((typeof p.cliente==="string")?p.cliente:"")||"Cliente web";const telefono=p.cliente_telefono||p.telefono||p.whatsapp||"";setCliente({nombre,telefono,direccion:p.direccion||p.cliente_direccion||""});setClienteIdSeleccionado(p.cliente_id||comprobantes.find(c=>c.pedido_id===p.id)?.cliente_id||"");setAbonado("0");setNotas("");}}}><span className="admin-order-date">{fecha(p.creado_en)}</span><strong>{pesos(p.total)}</strong><span className="admin-order-meta">{its.length} artículo(s) · {p.estado||"Recibido"}</span><span className={`admin-order-receipt-status ${comp?.enviado_en?"sent":"pending"}`}>{comp?.enviado_en?`Comprobante enviado · ${comp.envio_medio||""}`:comp?"Comprobante listo · pendiente de envío":"Sin comprobante"}</span><span className="admin-order-arrow">{active?"−":"+"}</span></button><button type="button" className="admin-order-delete" onClick={()=>eliminarPedido(p)}>Eliminar</button></div>;})}</section>
      <section className="admin-order-detail">{!seleccionado?<div className="admin-order-placeholder"><span>↖</span><strong>Seleccioná un pedido</strong><p>Acá vas a ver el detalle y vas a poder emitir el comprobante.</p></div>:<><div className="admin-order-detail-title"><div><small>DETALLE DEL PEDIDO</small><h3>Pedido #{String(seleccionado.id).slice(0,8)}</h3><p>{fecha(seleccionado.creado_en)}</p></div><strong>{pesos(seleccionado.total)}</strong></div><div className="admin-order-items">{lineas.map((i,index)=><div className="admin-order-item" key={i.id||index}><div><strong>{i.producto_nombre}</strong><small>{i.tipo||"Unidad"} · Cantidad: {i.cantidad}</small></div><b>{pesos(Number(i.precio_unitario)*Number(i.cantidad))}</b></div>)}</div><div className="admin-order-total"><span>Total del pedido</span><strong>{pesos(seleccionado.total??subtotal)}</strong></div>
      {comprobantePorPedido(seleccionado.id)&&<section className="admin-order-receipt-box"><div><strong>Comprobante #{String(comprobantePorPedido(seleccionado.id).numero).padStart(7,"0")}</strong><span className={comprobantePorPedido(seleccionado.id).enviado_en?"sent":"pending"}>{comprobantePorPedido(seleccionado.id).enviado_en?`Enviado por ${comprobantePorPedido(seleccionado.id).envio_medio||"WhatsApp"} · ${new Date(comprobantePorPedido(seleccionado.id).enviado_en).toLocaleString("es-AR")}`:"Pendiente de envío"}</span></div><p>Prepará el archivo y compartilo por WhatsApp. El estado se actualiza cuando confirmes que lo enviaste.</p><div className="admin-order-share-actions"><button type="button" onClick={()=>compartirComprobante(seleccionado.id,"foto")}>Enviar como foto</button><button type="button" onClick={()=>compartirComprobante(seleccionado.id,"pdf")}>Enviar como PDF</button><button type="button" className="mark-sent" onClick={()=>marcarComprobanteEnviado(seleccionado.id)}>Marcar como enviado</button></div></section>}
      <form className="admin-order-form" onSubmit={emitir}><div className="admin-pago-grid"><label>Descuento mayorista<select value={tipoDesc} onChange={(e) => setTipoDesc(e.target.value)}><option value="%">Porcentaje (%)</option><option value="$">Monto fijo ($)</option></select></label><label>Valor del descuento<input type="number" min="0" step="0.01" value={valorDesc} onChange={(e) => setValorDesc(e.target.value)} /></label></div><h4>Datos para el comprobante</h4><p>Los productos, cantidades y precios se cargan automáticamente. Si el pedido no trae datos personales, se usa “Cliente web”; podés reemplazarlo por el nombre real antes de emitir.</p><label>Nombre del cliente<input value={cliente.nombre} onChange={e=>setCliente({...cliente,nombre:e.target.value})} required placeholder="Nombre y apellido o nombre del comercio" /></label><label>Teléfono / WhatsApp<input value={cliente.telefono} onChange={e=>setCliente({...cliente,telefono:e.target.value})} placeholder="Teléfono de contacto" /></label><label>Dirección<input value={cliente.direccion} onChange={e=>setCliente({...cliente,direccion:e.target.value})} placeholder="Dirección del cliente" /></label><label>Vincular con cliente existente<select value={clienteIdSeleccionado} onChange={e=>{const id=e.target.value;setClienteIdSeleccionado(id);const elegido=clientes.find(c=>c.id===id);if(elegido)setCliente({nombre:elegido.nombre,telefono:elegido.telefono||"",direccion:elegido.direccion||""});}}><option value="">Crear o buscar automáticamente por teléfono/nombre</option>{clientes.map(c=><option key={c.id} value={c.id}>{c.nombre}{c.telefono?` · ${c.telefono}`:""}</option>)}</select></label><div className="admin-order-form-grid"><label>Forma de pago<select value={formaPago} onChange={e=>setFormaPago(e.target.value)}><option>Efectivo</option><option>Transferencia</option><option>Mercado Pago</option><option>Tarjeta</option><option>Cuenta corriente</option><option>Mixto</option></select></label><label>Descuento automático<input value={`${formaPago==="Efectivo"?"10% · ":"0% · "}${pesos(descuentoAutomatico)}`} readOnly /></label></div><label>Monto cobrado hasta ahora ($)<input type="number" min="0" max={total} step="0.01" value={abonado} onChange={e=>setAbonado(e.target.value)} /></label><label>Observaciones<textarea value={notas} onChange={e=>setNotas(e.target.value)} placeholder="Opcional" rows="2" /></label><div className="admin-order-total"><span>Subtotal · Descuento {formaPago==="Efectivo"?"10% por efectivo":"sin descuento"} · Total</span><strong>{pesos(total)}</strong></div><button className="admin-order-submit" type="submit" disabled={guardando}>{guardando?"Generando comprobante...":"Generar comprobante automático y compartir"}</button></form></>}</section></div>}
    </main>
  </div>;
}

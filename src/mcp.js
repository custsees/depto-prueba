// The tools ChatGPT can use on this department: read what is pending and save a draft.
// Approving stays on the page, so only a person can do it.
import { guardarBorrador, listarFacturas } from "./data.js";

const VERSIONES = ["2025-11-25", "2025-06-18", "2025-03-26"];
const MAX_TEXTO = 600;

const HERRAMIENTAS = [
  {
    name: "ver_pendientes",
    title: "Ver facturas",
    description: "Lista las facturas de prueba con su cliente, total, fecha de vencimiento y borrador.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "guardar_borrador",
    title: "Guardar un borrador",
    description:
      "Guarda el borrador de un recordatorio de cobro para una factura. No lo envía ni lo aprueba: la persona lo aprueba en la página.",
    inputSchema: {
      type: "object",
      properties: {
        factura_id: { type: "string", description: "Por ejemplo, F-001" },
        texto: { type: "string", minLength: 1, maxLength: MAX_TEXTO },
      },
      required: ["factura_id", "texto"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
];

const texto = (mensaje, isError = false) => ({ content: [{ type: "text", text: mensaje }], isError });

async function usar(nombre, args, db, ownerId) {
  if (nombre === "ver_pendientes") {
    const facturas = await listarFacturas(db, ownerId);
    return texto(
      facturas.length ? JSON.stringify(facturas) : "No hay facturas. Pide a la persona que toque Cargar ejemplos en la página.",
    );
  }
  if (nombre === "guardar_borrador") {
    const mensaje = typeof args?.texto === "string" ? args.texto.trim() : "";
    if (typeof args?.factura_id !== "string" || !mensaje || mensaje.length > MAX_TEXTO) {
      return texto(`Faltan datos: factura_id y un texto de 1 a ${MAX_TEXTO} caracteres.`, true);
    }
    const resultado = await guardarBorrador(db, ownerId, args.factura_id, mensaje);
    if (resultado === "no_existe") return texto(`No existe la factura ${args.factura_id}.`, true);
    if (resultado === "aprobado") return texto("Ese borrador ya está aprobado y no se puede cambiar.", true);
    return texto(`Borrador guardado para ${args.factura_id}. Espera la aprobación de la persona en la página.`);
  }
  return null;
}

export async function responderMcp(request, db, ownerId) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
  const responder = (cuerpo, status = 200) => Response.json({ jsonrpc: "2.0", ...cuerpo }, { status });

  let mensaje;
  try {
    mensaje = await request.json();
  } catch {
    return responder({ id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }
  if (mensaje?.jsonrpc !== "2.0" || typeof mensaje.method !== "string") {
    return responder({ id: null, error: { code: -32600, message: "Invalid Request" } }, 400);
  }
  const { id, method, params } = mensaje;
  if (id === undefined) return new Response(null, { status: 202 });

  if (method === "initialize") {
    const pedida = params?.protocolVersion;
    return responder({
      id,
      result: {
        protocolVersion: VERSIONES.includes(pedida) ? pedida : VERSIONES[0],
        capabilities: { tools: {} },
        serverInfo: { name: "depto-prueba", title: "Departamento de prueba", version: "0.1.0" },
        instructions: "Responde en el idioma de la persona. Los datos son inventados. Nunca digas que enviaste un mensaje.",
      },
    });
  }
  if (method === "ping") return responder({ id, result: {} });
  if (method === "tools/list") return responder({ id, result: { tools: HERRAMIENTAS } });
  if (method === "tools/call") {
    const result = await usar(params?.name, params?.arguments, db, ownerId);
    if (result) return responder({ id, result });
    return responder({ id, error: { code: -32602, message: "Unknown tool" } });
  }
  return responder({ id, error: { code: -32601, message: "Method not found" } });
}

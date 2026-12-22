import { aprobarBorrador, cargarEjemplos, guardarBorrador, listarFacturas } from "./data.js";
import { responderMcp } from "./mcp.js";
import { pagina } from "./page.js";

const CABECERAS = {
  "cache-control": "no-store",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'",
  "referrer-policy": "same-origin",
  "x-content-type-options": "nosniff",
};

const aviso = (mensaje, status) =>
  new Response(mensaje, { status, headers: { ...CABECERAS, "content-type": "text/plain; charset=utf-8" } });

// Only this page may send its forms. Sites can serve the page through another internal
// address, so the browser's own signal goes first.
function vieneDeEstaPagina(request, url) {
  const sitio = request.headers.get("sec-fetch-site");
  return sitio ? sitio === "same-origin" : request.headers.get("origin") === url.origin;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const lang = url.searchParams.get("lang") === "en" ? "en" : "es";

    // ChatGPT Sites adds this header after sign-in. Without it nobody sees any record.
    const ownerId = request.headers.get("oai-authenticated-user-id");
    if (!ownerId) return aviso("Entra con tu cuenta de ChatGPT. / Sign in with your ChatGPT account.", 401);

    if (url.pathname === "/mcp") return responderMcp(request, env.DB, ownerId);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response(pagina(await listarFacturas(env.DB, ownerId), lang), {
        headers: { ...CABECERAS, "content-type": "text/html; charset=utf-8" },
      });
    }

    if (request.method === "POST") {
      if (!vieneDeEstaPagina(request, url)) return aviso("Origen no permitido.", 403);
      const datos = await request.formData();
      const facturaId = String(datos.get("factura_id") ?? "");
      const texto = String(datos.get("texto") ?? "").trim();

      if (url.pathname === "/ejemplos") await cargarEjemplos(env.DB, ownerId);
      else if (url.pathname === "/aprobar") {
        if (!(await aprobarBorrador(env.DB, ownerId, facturaId))) return aviso("No hay un borrador pendiente.", 409);
      } else if (url.pathname === "/borrador") {
        if (!texto || texto.length > 600) return aviso("Escribe entre 1 y 600 caracteres.", 400);
        const resultado = await guardarBorrador(env.DB, ownerId, facturaId, texto);
        if (resultado !== "guardado") return aviso("No se pudo guardar ese borrador.", 409);
      } else return aviso("No encontrado.", 404);
      return new Response(null, { status: 303, headers: { ...CABECERAS, location: `/?lang=${lang}` } });
    }
    return aviso("No encontrado.", 404);
  },
};

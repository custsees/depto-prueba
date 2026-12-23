import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, test } from "node:test";

import worker from "../src/index.js";

// A small stand-in for the D1 methods the department uses.
function crearDb() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(readFileSync("drizzle/0000_inicio.sql", "utf8").replaceAll("--> statement-breakpoint", ""));
  const prepare = (sql) => ({
    bind: (...args) => ({
      all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
      first: async () => sqlite.prepare(sql).get(...args) ?? null,
      run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } }),
    }),
  });
  return { prepare, batch: (consultas) => Promise.all(consultas.map((c) => c.run())) };
}

const SITIO = "https://prueba.example";
let env;
beforeEach(() => {
  env = { DB: crearDb() };
});

const ver = (usuario = "ana", ruta = "/") =>
  worker.fetch(new Request(SITIO + ruta, { headers: usuario ? { "oai-authenticated-user-id": usuario } : {} }), env);
const enviar = (ruta, datos = {}, { usuario = "ana", origen = { origin: SITIO } } = {}) =>
  worker.fetch(
    new Request(SITIO + ruta, {
      method: "POST",
      headers: { "oai-authenticated-user-id": usuario, ...origen },
      body: new URLSearchParams(datos),
    }),
    env,
  );
const mcp = async (method, params, usuario = "ana", cabeceras = {}) => {
  const headers = { "content-type": "application/json", ...cabeceras };
  if (usuario) headers["oai-authenticated-user-id"] = usuario;
  const respuesta = await worker.fetch(
    new Request(SITIO + "/mcp", { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }),
    env,
  );
  return { status: respuesta.status, cuerpo: respuesta.status === 401 ? null : await respuesta.json() };
};
const guardar = (factura_id, texto) => mcp("tools/call", { name: "guardar_borrador", arguments: { factura_id, texto } });

test("a signed-out visitor sees nothing, on the page or through the tools", async () => {
  assert.equal((await ver(null)).status, 401);
  assert.equal((await mcp("tools/list", {}, null)).status, 401);
});

test("examples load once and stay private to their owner", async () => {
  assert.equal((await enviar("/ejemplos")).status, 303);
  await enviar("/ejemplos");
  assert.equal((await (await ver()).text()).split("<article>").length - 1, 3);
  assert.doesNotMatch(await (await ver("beto")).text(), /F-001/);
});

test("the page works in English", async () => {
  await enviar("/ejemplos");
  assert.match(await (await ver("ana", "/?lang=en")).text(), /Test department[\s\S]*\$185\.00/);
});

test("another website cannot send the forms", async () => {
  const desde = async (origen) => (await enviar("/ejemplos", {}, { origen })).status;
  assert.equal(await desde({ origin: "https://otro.example" }), 403);
  assert.equal(await desde({ origin: SITIO, "sec-fetch-site": "cross-site" }), 403);
  assert.equal(await desde({}), 403);
  assert.equal(await desde({ origin: "https://interno.example", "sec-fetch-site": "same-origin" }), 303);
});

test("the agent reads invoices and saves a draft that waits for a person", async () => {
  await enviar("/ejemplos");
  const inicio = await mcp("initialize", { protocolVersion: "2025-06-18" });
  assert.equal(inicio.cuerpo.result.protocolVersion, "2025-06-18");
  assert.equal((await mcp("tools/list")).cuerpo.result.tools.length, 2);
  assert.match((await mcp("tools/call", { name: "ver_pendientes" })).cuerpo.result.content[0].text, /F-002/);
  assert.equal((await guardar("F-001", "Hola, su factura venció.")).cuerpo.result.isError, false);
  assert.match(await (await ver()).text(), /Necesita tu decisión[\s\S]*Hola, su factura venció\./);
});

test("the agent also works with the 2026-07-28 protocol", async () => {
  await enviar("/ejemplos");
  const pedir = (method, params = {}, version = "2026-07-28", cabeceras = {}) =>
    mcp(
      method,
      { ...params, _meta: { "io.modelcontextprotocol/protocolVersion": version, "io.modelcontextprotocol/clientCapabilities": {} } },
      "ana",
      { "mcp-protocol-version": version, "mcp-method": method, ...(params.name && { "mcp-name": params.name }), ...cabeceras },
    );
  const inicio = (await pedir("server/discover")).cuerpo.result;
  assert.deepEqual(inicio.supportedVersions, ["2026-07-28"]);
  const lista = (await pedir("tools/list")).cuerpo.result;
  assert.equal(lista.tools.length, 2);
  for (const r of [inicio, lista]) assert.deepEqual([r.resultType, r.ttlMs, r.cacheScope], ["complete", 0, "private"]);
  const borrador = await pedir("tools/call", { name: "guardar_borrador", arguments: { factura_id: "F-002", texto: "Hola" } });
  assert.deepEqual([borrador.cuerpo.result.resultType, borrador.cuerpo.result.isError], ["complete", false]);
  assert.match(await (await ver()).text(), /Necesita tu decisión[\s\S]*Hola/);

  const vieja = await pedir("tools/list", {}, "2099-01-01");
  assert.deepEqual([vieja.status, vieja.cuerpo.error.code, vieja.cuerpo.error.data.supported], [400, -32022, ["2026-07-28"]]);
  const contraria = await pedir("tools/list", {}, "2026-07-28", { "mcp-method": "tools/call" });
  assert.deepEqual([contraria.status, contraria.cuerpo.error.code], [400, -32020]);
  assert.equal((await pedir("no/existe")).status, 404);
});

test("an approved draft cannot change", async () => {
  await enviar("/ejemplos");
  await guardar("F-001", "Primero");
  assert.equal((await enviar("/aprobar", { factura_id: "F-001" })).status, 303);
  assert.equal((await guardar("F-001", "Segundo")).cuerpo.result.isError, true);
  assert.equal((await enviar("/borrador", { factura_id: "F-001", texto: "Tercero" })).status, 409);
  assert.match(await (await ver()).text(), /Aprobado por ti<\/p><p>Primero/);
});

test("bad tool requests are refused", async () => {
  await enviar("/ejemplos");
  assert.equal((await guardar("F-999", "Hola")).cuerpo.result.isError, true);
  assert.equal((await guardar("F-001", "x".repeat(601))).cuerpo.result.isError, true);
  assert.equal((await mcp("tools/call", { name: "borrar_todo" })).cuerpo.error.code, -32602);
});

test("draft text is shown as text, never as page code", async () => {
  await enviar("/ejemplos");
  await guardar("F-001", "<script>alert(1)</script>");
  const html = await (await ver()).text();
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

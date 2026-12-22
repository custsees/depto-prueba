// Every query is limited to the signed-in owner. Nothing here deletes records.
export const EJEMPLOS = [
  { factura_id: "F-001", cliente: "Panadería Ejemplo", total_centavos: 18500, vence: "2026-12-01" },
  { factura_id: "F-002", cliente: "Taller Ficticio", total_centavos: 42000, vence: "2026-12-15" },
  { factura_id: "F-003", cliente: "Jardines de Prueba", total_centavos: 9900, vence: "2027-01-10" },
];

export async function cargarEjemplos(db, ownerId) {
  await db.batch(
    EJEMPLOS.map((f) =>
      db
        .prepare(
          "INSERT OR IGNORE INTO facturas (owner_id, factura_id, cliente, total_centavos, vence) VALUES (?, ?, ?, ?, ?)",
        )
        .bind(ownerId, f.factura_id, f.cliente, f.total_centavos, f.vence),
    ),
  );
}

export async function listarFacturas(db, ownerId) {
  const { results } = await db
    .prepare(
      `SELECT f.factura_id, f.cliente, f.total_centavos, f.vence, b.texto AS borrador, b.estado
       FROM facturas f
       LEFT JOIN borradores b ON b.owner_id = f.owner_id AND b.factura_id = f.factura_id
       WHERE f.owner_id = ? ORDER BY f.vence`,
    )
    .bind(ownerId)
    .all();
  return results;
}

// Returns "guardado", "no_existe" or "aprobado" (an approved draft is never changed).
export async function guardarBorrador(db, ownerId, facturaId, texto, ahora = new Date()) {
  const factura = await db
    .prepare("SELECT factura_id FROM facturas WHERE owner_id = ? AND factura_id = ?")
    .bind(ownerId, facturaId)
    .first();
  if (!factura) return "no_existe";
  const { meta } = await db
    .prepare(
      `INSERT INTO borradores (owner_id, factura_id, texto, estado, creado) VALUES (?, ?, ?, 'pendiente', ?)
       ON CONFLICT (owner_id, factura_id) DO UPDATE SET texto = excluded.texto, creado = excluded.creado
       WHERE borradores.estado = 'pendiente'`,
    )
    .bind(ownerId, facturaId, texto, ahora.toISOString())
    .run();
  return meta.changes === 0 ? "aprobado" : "guardado";
}

export async function aprobarBorrador(db, ownerId, facturaId) {
  const { meta } = await db
    .prepare("UPDATE borradores SET estado = 'aprobado' WHERE owner_id = ? AND factura_id = ? AND estado = 'pendiente'")
    .bind(ownerId, facturaId)
    .run();
  return meta.changes > 0;
}

import pool from "../config/db.js";

export const listar = async ({ buscar = "", pagina = 1, limite = 5 }) => {
  const texto = buscar.trim();
  const condiciones = ["h.activo = 1"];
  const valores = [];

  if (texto) {
    condiciones.push("(h.numero LIKE ? OR h.vista LIKE ? OR h.estado LIKE ? OR h.descripcion LIKE ? OR t.nombre LIKE ?)");
    const patron = `%${texto}%`;
    valores.push(patron, patron, patron, patron, patron);
  }

  const where = `WHERE ${condiciones.join(" AND ")}`;
  const offset = (pagina - 1) * limite;

  const [conteo] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM sti_g04_habitaciones h
     INNER JOIN sti_g04_tipos_habitacion t ON t.id = h.tipo_id
     ${where}`,
    valores
  );

  const total = conteo[0].total;
  const totalPaginas = Math.ceil(total / limite) || 1;

  const [datos] = await pool.query(
    `SELECT h.id, h.numero, h.tipo_id, t.codigo AS tipo_codigo, t.nombre AS tipo_nombre,
            h.piso, h.precio_noche, h.estado, h.vista, h.descripcion, h.activo
     FROM sti_g04_habitaciones h
     INNER JOIN sti_g04_tipos_habitacion t ON t.id = h.tipo_id
     ${where}
     ORDER BY h.piso ASC, h.numero ASC
     LIMIT ? OFFSET ?`,
    [...valores, limite, offset]
  );

  return { pagina, limite, total, totalPaginas, datos };
};

export const listarResumen = async () => {
  const [filas] = await pool.query(
    `SELECT h.id, h.numero, h.estado, h.descripcion, t.nombre AS tipo_nombre
     FROM sti_g04_habitaciones h
     INNER JOIN sti_g04_tipos_habitacion t ON t.id = h.tipo_id
     WHERE h.activo = 1
     ORDER BY h.numero ASC`
  );
  return filas;
};

export const obtenerPorId = async (id) => {
  const [filas] = await pool.execute(
    `SELECT h.id, h.numero, h.tipo_id, t.codigo AS tipo_codigo, t.nombre AS tipo_nombre,
            h.piso, h.precio_noche, h.estado, h.vista, h.descripcion, h.activo
     FROM sti_g04_habitaciones h
     INNER JOIN sti_g04_tipos_habitacion t ON t.id = h.tipo_id
     WHERE h.id = ? AND h.activo = 1`,
    [id]
  );
  return filas[0] ?? null;
};

export const crear = async ({ numero, tipo_id, piso, precio_noche, estado = "DISPONIBLE", vista, descripcion = null }) => {
  const [resultado] = await pool.execute(
    `INSERT INTO sti_g04_habitaciones (numero, tipo_id, piso, precio_noche, estado, vista, descripcion)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [numero.trim(), Number(tipo_id), Number(piso), Number(precio_noche), estado, vista.trim(), descripcion ? descripcion.trim() : null]
  );
  return resultado.insertId;
};

export const actualizar = async (id, { numero, tipo_id, piso, precio_noche, estado = "DISPONIBLE", vista, descripcion = null }) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_habitaciones
     SET numero = ?, tipo_id = ?, piso = ?, precio_noche = ?, estado = ?, vista = ?, descripcion = ?
     WHERE id = ? AND activo = 1`,
    [numero.trim(), Number(tipo_id), Number(piso), Number(precio_noche), estado, vista.trim(), descripcion ? descripcion.trim() : null, id]
  );
  return resultado.affectedRows;
};

export const actualizarParcial = async (id, camposValores) => {
  const asignaciones = camposValores.map(([campo]) => `${campo} = ?`).join(", ");
  const valores = camposValores.map(([, valor]) => valor);

  const [resultado] = await pool.execute(
    `UPDATE sti_g04_habitaciones
     SET ${asignaciones}
     WHERE id = ? AND activo = 1`,
    [...valores, id]
  );
  return resultado.affectedRows;
};

export const eliminarLogico = async (id) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_habitaciones
     SET activo = 0
     WHERE id = ? AND activo = 1`,
    [id]
  );
  return resultado.affectedRows;
};

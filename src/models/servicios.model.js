import pool from "../config/db.js";

export const listar = async ({ buscar = "", pagina = 1, limite = 5 }) => {
  const texto = buscar.trim();
  const condiciones = ["activo = 1"];
  const valores = [];

  if (texto) {
    condiciones.push("(codigo LIKE ? OR nombre LIKE ? OR categoria LIKE ? OR horario LIKE ? OR descripcion LIKE ?)");
    const patron = `%${texto}%`;
    valores.push(patron, patron, patron, patron, patron);
  }

  const where = `WHERE ${condiciones.join(" AND ")}`;
  const offset = (pagina - 1) * limite;

  const [conteo] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM sti_g04_servicios
     ${where}`,
    valores
  );

  const total = conteo[0].total;
  const totalPaginas = Math.ceil(total / limite) || 1;

  const [datos] = await pool.query(
    `SELECT id, codigo, nombre, categoria, precio, horario, descripcion, activo
     FROM sti_g04_servicios
     ${where}
     ORDER BY codigo ASC
     LIMIT ? OFFSET ?`,
    [...valores, limite, offset]
  );

  return { pagina, limite, total, totalPaginas, datos };
};

export const listarResumen = async () => {
  const [filas] = await pool.query(
    `SELECT id, codigo, nombre, categoria, precio, horario
     FROM sti_g04_servicios
     WHERE activo = 1
     ORDER BY nombre ASC`
  );
  return filas;
};

export const obtenerPorId = async (id) => {
  const [filas] = await pool.execute(
    `SELECT id, codigo, nombre, categoria, precio, horario, descripcion, activo
     FROM sti_g04_servicios
     WHERE id = ? AND activo = 1`,
    [id]
  );
  return filas[0] ?? null;
};

export const crear = async ({ codigo, nombre, categoria, precio, horario, descripcion }) => {
  const [resultado] = await pool.execute(
    `INSERT INTO sti_g04_servicios (codigo, nombre, categoria, precio, horario, descripcion)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [codigo.trim(), nombre.trim(), categoria.trim(), Number(precio), horario.trim(), descripcion.trim()]
  );
  return resultado.insertId;
};

export const actualizar = async (id, { codigo, nombre, categoria, precio, horario, descripcion }) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_servicios
     SET codigo = ?, nombre = ?, categoria = ?, precio = ?, horario = ?, descripcion = ?
     WHERE id = ? AND activo = 1`,
    [codigo.trim(), nombre.trim(), categoria.trim(), Number(precio), horario.trim(), descripcion.trim(), id]
  );
  return resultado.affectedRows;
};

export const actualizarParcial = async (id, camposValores) => {
  const asignaciones = camposValores.map(([campo]) => `${campo} = ?`).join(", ");
  const valores = camposValores.map(([, valor]) => valor);

  const [resultado] = await pool.execute(
    `UPDATE sti_g04_servicios
     SET ${asignaciones}
     WHERE id = ? AND activo = 1`,
    [...valores, id]
  );
  return resultado.affectedRows;
};

export const eliminarLogico = async (id) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_servicios
     SET activo = 0
     WHERE id = ? AND activo = 1`,
    [id]
  );
  return resultado.affectedRows;
};

import pool from "../config/db.js";

export const listar = async ({ buscar = "", pagina = 1, limite = 5 }) => {
  const texto = buscar.trim();
  const condiciones = ["activo = 1"];
  const valores = [];

  if (texto) {
    condiciones.push("(codigo LIKE ? OR nombre LIKE ? OR descripcion LIKE ?)");
    const patron = `%${texto}%`;
    valores.push(patron, patron, patron);
  }

  const where = `WHERE ${condiciones.join(" AND ")}`;
  const offset = (pagina - 1) * limite;

  const [conteo] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM sti_g04_tipos_habitacion
     ${where}`,
    valores
  );

  const total = conteo[0].total;
  const totalPaginas = Math.ceil(total / limite) || 1;

  const [datos] = await pool.query(
    `SELECT id, codigo, nombre, descripcion, capacidad_maxima, tarifa_base, activo
     FROM sti_g04_tipos_habitacion
     ${where}
     ORDER BY id ASC
     LIMIT ? OFFSET ?`,
    [...valores, limite, offset]
  );

  return { pagina, limite, total, totalPaginas, datos };
};

export const listarResumen = async () => {
  const [filas] = await pool.query(
    `SELECT id, codigo, nombre, capacidad_maxima, tarifa_base
     FROM sti_g04_tipos_habitacion
     WHERE activo = 1
     ORDER BY nombre ASC`
  );
  return filas;
};

export const obtenerPorId = async (id) => {
  const [filas] = await pool.execute(
    `SELECT id, codigo, nombre, descripcion, capacidad_maxima, tarifa_base, activo
     FROM sti_g04_tipos_habitacion
     WHERE id = ? AND activo = 1`,
    [id]
  );
  return filas[0] ?? null;
};

export const crear = async ({ codigo, nombre, descripcion, capacidad_maxima, tarifa_base }) => {
  const [resultado] = await pool.execute(
    `INSERT INTO sti_g04_tipos_habitacion (codigo, nombre, descripcion, capacidad_maxima, tarifa_base)
     VALUES (?, ?, ?, ?, ?)`,
    [
      codigo.trim(),
      nombre.trim(),
      descripcion.trim(),
      Number(capacidad_maxima),
      Number(tarifa_base)
    ]
  );
  return resultado.insertId;
};

export const actualizar = async (id, { codigo, nombre, descripcion, capacidad_maxima, tarifa_base }) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_tipos_habitacion
     SET codigo = ?, nombre = ?, descripcion = ?, capacidad_maxima = ?, tarifa_base = ?
     WHERE id = ? AND activo = 1`,
    [
      codigo.trim(),
      nombre.trim(),
      descripcion.trim(),
      Number(capacidad_maxima),
      Number(tarifa_base),
      id
    ]
  );
  return resultado.affectedRows;
};

export const actualizarParcial = async (id, camposValores) => {
  const asignaciones = camposValores.map(([campo]) => `${campo} = ?`).join(", ");
  const valores = camposValores.map(([, valor]) => valor);

  const [resultado] = await pool.execute(
    `UPDATE sti_g04_tipos_habitacion
     SET ${asignaciones}
     WHERE id = ? AND activo = 1`,
    [...valores, id]
  );
  return resultado.affectedRows;
};

export const eliminarLogico = async (id) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_tipos_habitacion
     SET activo = 0
     WHERE id = ? AND activo = 1`,
    [id]
  );
  return resultado.affectedRows;
};

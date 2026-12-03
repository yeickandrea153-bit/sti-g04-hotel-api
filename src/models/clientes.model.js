import pool from "../config/db.js";

export const listar = async ({ buscar = "", pagina = 1, limite = 5 }) => {
  const texto = buscar.trim();
  const condiciones = ["activo = 1"];
  const valores = [];

  if (texto) {
    condiciones.push("(documento LIKE ? OR nombres LIKE ? OR apellidos LIKE ? OR telefono LIKE ? OR correo LIKE ? OR nacionalidad LIKE ?)");
    const patron = `%${texto}%`;
    valores.push(patron, patron, patron, patron, patron, patron);
  }

  const where = `WHERE ${condiciones.join(" AND ")}`;
  const offset = (pagina - 1) * limite;

  const [conteo] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM sti_g04_clientes
     ${where}`,
    valores
  );

  const total = conteo[0].total;
  const totalPaginas = Math.ceil(total / limite) || 1;

  const [datos] = await pool.query(
    `SELECT id, documento, nombres, apellidos, telefono, correo, nacionalidad, activo
     FROM sti_g04_clientes
     ${where}
     ORDER BY apellidos ASC, nombres ASC
     LIMIT ? OFFSET ?`,
    [...valores, limite, offset]
  );

  return { pagina, limite, total, totalPaginas, datos };
};

export const listarResumen = async () => {
  const [filas] = await pool.query(
    `SELECT id, documento, nombres, apellidos
     FROM sti_g04_clientes
     WHERE activo = 1
     ORDER BY apellidos ASC, nombres ASC`
  );
  return filas;
};

export const obtenerPorId = async (id) => {
  const [filas] = await pool.execute(
    `SELECT id, documento, nombres, apellidos, telefono, correo, nacionalidad, activo
     FROM sti_g04_clientes
     WHERE id = ? AND activo = 1`,
    [id]
  );
  return filas[0] ?? null;
};

export const crear = async ({ documento, nombres, apellidos, telefono, correo, nacionalidad }) => {
  const [resultado] = await pool.execute(
    `INSERT INTO sti_g04_clientes (documento, nombres, apellidos, telefono, correo, nacionalidad)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      documento.trim(),
      nombres.trim(),
      apellidos.trim(),
      telefono.trim(),
      correo.trim(),
      nacionalidad.trim()
    ]
  );
  return resultado.insertId;
};

export const actualizar = async (id, { documento, nombres, apellidos, telefono, correo, nacionalidad }) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_clientes
     SET documento = ?, nombres = ?, apellidos = ?, telefono = ?, correo = ?, nacionalidad = ?
     WHERE id = ? AND activo = 1`,
    [
      documento.trim(),
      nombres.trim(),
      apellidos.trim(),
      telefono.trim(),
      correo.trim(),
      nacionalidad.trim(),
      id
    ]
  );
  return resultado.affectedRows;
};

export const actualizarParcial = async (id, camposValores) => {
  const asignaciones = camposValores.map(([campo]) => `${campo} = ?`).join(", ");
  const valores = camposValores.map(([, valor]) => valor);

  const [resultado] = await pool.execute(
    `UPDATE sti_g04_clientes
     SET ${asignaciones}
     WHERE id = ? AND activo = 1`,
    [...valores, id]
  );
  return resultado.affectedRows;
};

export const eliminarLogico = async (id) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_clientes
     SET activo = 0
     WHERE id = ? AND activo = 1`,
    [id]
  );
  return resultado.affectedRows;
};

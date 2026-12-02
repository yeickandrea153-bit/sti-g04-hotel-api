const ESTADOS_VALIDOS = ["DISPONIBLE", "OCUPADA", "MANTENIMIENTO", "LIMPIEZA"];

export const validarHabitacion = (req, res, next) => {
  const { numero, tipo_id, piso, precio_noche, estado, vista, descripcion } = req.body ?? {};
  const errores = [];

  if (typeof numero !== "string" || !numero.trim()) {
    errores.push("El número de habitación es obligatorio");
  } else if (numero.trim().length > 10) {
    errores.push("El número de habitación admite máximo 10 caracteres");
  }

  const tipoNum = Number(tipo_id);
  if (!Number.isInteger(tipoNum) || tipoNum <= 0) {
    errores.push("tipo_id debe ser un entero positivo");
  }

  const pisoNum = Number(piso);
  if (!Number.isInteger(pisoNum) || pisoNum <= 0 || pisoNum > 50) {
    errores.push("piso debe ser un entero positivo entre 1 y 50");
  }

  const precioNum = Number(precio_noche);
  if (precio_noche === undefined || precio_noche === null || precio_noche === "" || Number.isNaN(precioNum) || precioNum <= 0) {
    errores.push("precio_noche debe ser un número mayor a 0");
  }

  if (estado !== undefined && !ESTADOS_VALIDOS.includes(estado)) {
    errores.push(`estado debe ser uno de: ${ESTADOS_VALIDOS.join(", ")}`);
  }

  if (typeof vista !== "string" || !vista.trim()) {
    errores.push("vista es obligatoria");
  } else if (vista.trim().length > 60) {
    errores.push("vista admite máximo 60 caracteres");
  }

  if (descripcion !== undefined && descripcion !== null) {
    if (typeof descripcion !== "string") {
      errores.push("descripcion debe ser texto");
    } else if (descripcion.trim().length > 255) {
      errores.push("descripcion admite máximo 255 caracteres");
    }
  }

  if (errores.length > 0) {
    return res.status(400).json({ mensaje: "Datos inválidos", errores });
  }

  next();
};

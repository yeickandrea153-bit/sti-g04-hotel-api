export const validarTipoHabitacion = (req, res, next) => {
  const { codigo, nombre, descripcion, capacidad_maxima, tarifa_base } = req.body ?? {};
  const errores = [];

  if (typeof codigo !== "string" || !codigo.trim()) {
    errores.push("El código de tipo de habitación es obligatorio");
  } else if (codigo.trim().length > 20) {
    errores.push("El código admite máximo 20 caracteres");
  }

  if (typeof nombre !== "string" || !nombre.trim()) {
    errores.push("El nombre es obligatorio");
  } else if (nombre.trim().length > 100) {
    errores.push("El nombre admite máximo 100 caracteres");
  }

  if (typeof descripcion !== "string" || !descripcion.trim()) {
    errores.push("La descripción es obligatoria");
  } else if (descripcion.trim().length > 255) {
    errores.push("descripcion admite máximo 255 caracteres");
  }

  const capNum = Number(capacidad_maxima);
  if (!Number.isInteger(capNum) || capNum <= 0 || capNum > 20) {
    errores.push("capacidad_maxima debe ser un entero positivo entre 1 y 20");
  }

  const tarifaNum = Number(tarifa_base);
  if (
    tarifa_base === undefined ||
    tarifa_base === null ||
    tarifa_base === "" ||
    Number.isNaN(tarifaNum) ||
    tarifaNum <= 0
  ) {
    errores.push("tarifa_base debe ser un número mayor a 0");
  }

  if (errores.length > 0) {
    return res.status(400).json({ mensaje: "Datos inválidos", errores });
  }

  next();
};

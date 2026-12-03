export const validarServicio = (req, res, next) => {
  const { codigo, nombre, categoria, precio, horario, descripcion } = req.body ?? {};
  const errores = [];

  if (typeof codigo !== "string" || !codigo.trim()) {
    errores.push("El código del servicio es obligatorio");
  } else if (codigo.trim().length > 20) {
    errores.push("El código del servicio admite máximo 20 caracteres");
  }

  if (typeof nombre !== "string" || !nombre.trim()) {
    errores.push("El nombre del servicio es obligatorio");
  } else if (nombre.trim().length > 100) {
    errores.push("El nombre del servicio admite máximo 100 caracteres");
  }

  if (typeof categoria !== "string" || !categoria.trim()) {
    errores.push("La categoría es obligatoria");
  } else if (categoria.trim().length > 50) {
    errores.push("La categoría admite máximo 50 caracteres");
  }

  const precioNum = Number(precio);
  if (precio === undefined || precio === null || precio === "" || Number.isNaN(precioNum) || precioNum <= 0) {
    errores.push("precio debe ser un número mayor a 0");
  }

  if (typeof horario !== "string" || !horario.trim()) {
    errores.push("El horario es obligatorio");
  } else if (horario.trim().length > 80) {
    errores.push("El horario admite máximo 80 caracteres");
  }

  if (typeof descripcion !== "string" || !descripcion.trim()) {
    errores.push("La descripción es obligatoria");
  } else if (descripcion.trim().length > 255) {
    errores.push("La descripción admite máximo 255 caracteres");
  }

  if (errores.length > 0) {
    return res.status(400).json({ mensaje: "Datos inválidos", errores });
  }

  next();
};

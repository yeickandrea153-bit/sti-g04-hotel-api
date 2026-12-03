const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validarCliente = (req, res, next) => {
  const { documento, nombres, apellidos, telefono, correo, nacionalidad } = req.body ?? {};
  const errores = [];

  if (typeof documento !== "string" || !documento.trim()) {
    errores.push("El documento es obligatorio");
  } else if (documento.trim().length > 20) {
    errores.push("El documento admite máximo 20 caracteres");
  }

  if (typeof nombres !== "string" || !nombres.trim()) {
    errores.push("Los nombres son obligatorios");
  } else if (nombres.trim().length > 100) {
    errores.push("Los nombres admiten máximo 100 caracteres");
  }

  if (typeof apellidos !== "string" || !apellidos.trim()) {
    errores.push("Los apellidos son obligatorios");
  } else if (apellidos.trim().length > 100) {
    errores.push("Los apellidos admiten máximo 100 caracteres");
  }

  if (typeof telefono !== "string" || !telefono.trim()) {
    errores.push("El teléfono es obligatorio");
  } else if (telefono.trim().length > 20) {
    errores.push("El teléfono admite máximo 20 caracteres");
  }

  if (typeof correo !== "string" || !correo.trim()) {
    errores.push("El correo es obligatorio");
  } else if (correo.trim().length > 120) {
    errores.push("El correo admite máximo 120 caracteres");
  } else if (!EMAIL_REGEX.test(correo.trim())) {
    errores.push("El correo no tiene un formato válido");
  }

  if (typeof nacionalidad !== "string" || !nacionalidad.trim()) {
    errores.push("La nacionalidad es obligatoria");
  } else if (nacionalidad.trim().length > 60) {
    errores.push("La nacionalidad admite máximo 60 caracteres");
  }

  if (errores.length > 0) {
    return res.status(400).json({ mensaje: "Datos inválidos", errores });
  }

  next();
};

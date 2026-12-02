export const noEncontrado = (req, res) => {
  return res.status(404).json({
    mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
  });
};

export const manejadorErrores = (err, req, res, next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      mensaje: "El cuerpo JSON enviado está mal formado"
    });
  }

  console.error("Error no controlado:", err);
  return res.status(500).json({
    mensaje: "Error interno del servidor"
  });
};

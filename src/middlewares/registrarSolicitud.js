export const registrarSolicitud = (req, res, next) => {
  const hora = new Date().toISOString();
  console.log(`[${hora}] ${req.method} ${req.originalUrl}`);
  next();
};

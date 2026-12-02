import jwt from "jsonwebtoken";

export const verificarToken = (req, res, next) => {
  const encabezado = req.headers.authorization;
  if (!encabezado || !encabezado.startsWith("Bearer ")) {
    return res.status(401).json({
      mensaje: "Token requerido. Envía Authorization: Bearer <token>"
    });
  }

  const token = encabezado.slice(7).trim();
  if (!token) {
    return res.status(401).json({ mensaje: "Token vacío" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = payload; // { id, usuario, rol }
    next();
  } catch (error) {
    return res.status(401).json({
      mensaje: "Token inválido o expirado"
    });
  }
};

export const autorizar = (...rolesPermitidos) => {
  return (req, res, next) => {
    const rolUsuario = req.usuario?.rol;
    if (!rolUsuario || !rolesPermitidos.includes(rolUsuario)) {
      return res.status(403).json({
        mensaje: `Acceso denegado. Se requiere rol: ${rolesPermitidos.join(" o ")}`
      });
    }
    next();
  };
};

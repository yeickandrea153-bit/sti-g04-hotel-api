import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";

export const login = async (req, res, next) => {
  try {
    const { nombre_usuario, password } = req.body ?? {};

    if (
      typeof nombre_usuario !== "string" ||
      typeof password !== "string" ||
      !nombre_usuario.trim() ||
      !password.trim()
    ) {
      return res.status(400).json({
        mensaje: "nombre_usuario y password son obligatorios y no pueden estar vacíos"
      });
    }

    const [filas] = await pool.execute(
      `SELECT u.id, u.nombre_usuario, u.nombres, u.apellidos, u.password_hash, u.activo,
              r.codigo AS rol
       FROM sti_g04_usuarios u
       INNER JOIN sti_g04_roles r ON r.id = u.rol_id
       WHERE u.nombre_usuario = ? AND u.activo = 1`,
      [nombre_usuario.trim()]
    );

    const usuario = filas[0];
    if (!usuario || !(await bcrypt.compare(password, usuario.password_hash))) {
      return res.status(401).json({ mensaje: "Credenciales incorrectas" });
    }

    const payload = {
      id: usuario.id,
      usuario: usuario.nombre_usuario,
      rol: usuario.rol
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES || "2h"
    });

    return res.status(200).json({
      token,
      usuario: usuario.nombre_usuario,
      nombre_completo: `${usuario.nombres} ${usuario.apellidos}`,
      rol: usuario.rol
    });
  } catch (error) {
    next(error);
  }
};

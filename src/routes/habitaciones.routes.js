import { Router } from "express";
import {
  listarHabitaciones,
  resumenHabitaciones,
  obtenerHabitacion,
  registrarHabitacion,
  actualizarHabitacion,
  actualizarParcialHabitacion,
  eliminarHabitacion
} from "../controllers/habitaciones.controller.js";
import { verificarToken, autorizar } from "../middlewares/auth.js";
import { validarHabitacion } from "../middlewares/validarHabitacion.js";

const router = Router();

// 1. Listar habitaciones activas con búsqueda y paginación
router.get("/", verificarToken, listarHabitaciones);

// 2. Resumen de habitaciones activas (SIEMPRE ANTES DE /:id)
router.get("/resumen", verificarToken, resumenHabitaciones);

// 3. Consultar habitación por ID
router.get("/:id", verificarToken, obtenerHabitacion);

// 4. Registrar nueva habitación (solo ADMIN)
router.post("/", verificarToken, autorizar("ADMIN"), validarHabitacion, registrarHabitacion);

// 5. Actualizar habitación completa (solo ADMIN)
router.put("/:id", verificarToken, autorizar("ADMIN"), validarHabitacion, actualizarHabitacion);

// 6. Actualizar habitación parcialmente (ADMIN u OPERADOR)
router.patch("/:id", verificarToken, autorizar("ADMIN", "OPERADOR"), actualizarParcialHabitacion);

// 7. Eliminación lógica de habitación (solo ADMIN)
router.delete("/:id", verificarToken, autorizar("ADMIN"), eliminarHabitacion);

export default router;

import { Router } from "express";
import {
  listarTiposHabitacion,
  resumenTiposHabitacion,
  obtenerTipoHabitacion,
  registrarTipoHabitacion,
  actualizarTipoHabitacion,
  actualizarParcialTipoHabitacion,
  eliminarTipoHabitacion
} from "../controllers/tiposHabitacion.controller.js";
import { verificarToken, autorizar } from "../middlewares/auth.js";
import { validarTipoHabitacion } from "../middlewares/validarTipoHabitacion.js";

const router = Router();

// 1. Listar tipos de habitación activos con búsqueda y paginación
router.get("/", verificarToken, listarTiposHabitacion);

// 2. Resumen de tipos de habitación activos (SIEMPRE ANTES DE /:id)
router.get("/resumen", verificarToken, resumenTiposHabitacion);

// 3. Consultar tipo de habitación por ID
router.get("/:id", verificarToken, obtenerTipoHabitacion);

// 4. Registrar nuevo tipo de habitación (solo ADMIN)
router.post("/", verificarToken, autorizar("ADMIN"), validarTipoHabitacion, registrarTipoHabitacion);

// 5. Actualizar tipo de habitación completo (solo ADMIN)
router.put("/:id", verificarToken, autorizar("ADMIN"), validarTipoHabitacion, actualizarTipoHabitacion);

// 6. Actualizar tipo de habitación parcialmente (ADMIN u OPERADOR)
router.patch("/:id", verificarToken, autorizar("ADMIN", "OPERADOR"), actualizarParcialTipoHabitacion);

// 7. Eliminación lógica de tipo de habitación (solo ADMIN)
router.delete("/:id", verificarToken, autorizar("ADMIN"), eliminarTipoHabitacion);

export default router;

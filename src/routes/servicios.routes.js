import { Router } from "express";
import {
  listarServicios,
  resumenServicios,
  obtenerServicio,
  registrarServicio,
  actualizarServicio,
  actualizarParcialServicio,
  eliminarServicio
} from "../controllers/servicios.controller.js";
import { verificarToken, autorizar } from "../middlewares/auth.js";
import { validarServicio } from "../middlewares/validarServicio.js";

const router = Router();

// 1. Listar servicios activos con búsqueda y paginación
router.get("/", verificarToken, listarServicios);

// 2. Resumen de servicios activos (SIEMPRE ANTES DE /:id)
router.get("/resumen", verificarToken, resumenServicios);

// 3. Consultar servicio por ID
router.get("/:id", verificarToken, obtenerServicio);

// 4. Registrar nuevo servicio (solo ADMIN)
router.post("/", verificarToken, autorizar("ADMIN"), validarServicio, registrarServicio);

// 5. Actualizar servicio completo (solo ADMIN)
router.put("/:id", verificarToken, autorizar("ADMIN"), validarServicio, actualizarServicio);

// 6. Actualizar servicio parcialmente (ADMIN u OPERADOR)
router.patch("/:id", verificarToken, autorizar("ADMIN", "OPERADOR"), actualizarParcialServicio);

// 7. Eliminación lógica de servicio (solo ADMIN)
router.delete("/:id", verificarToken, autorizar("ADMIN"), eliminarServicio);

export default router;

import { Router } from "express";
import {
  listarClientes,
  resumenClientes,
  obtenerCliente,
  registrarCliente,
  actualizarCliente,
  actualizarParcialCliente,
  eliminarCliente
} from "../controllers/clientes.controller.js";
import { verificarToken, autorizar } from "../middlewares/auth.js";
import { validarCliente } from "../middlewares/validarCliente.js";

const router = Router();

// 1. Listar clientes activos con búsqueda y paginación
router.get("/", verificarToken, listarClientes);

// 2. Resumen de clientes activos (SIEMPRE ANTES DE /:id)
router.get("/resumen", verificarToken, resumenClientes);

// 3. Consultar cliente por ID
router.get("/:id", verificarToken, obtenerCliente);

// 4. Registrar nuevo cliente (solo ADMIN)
router.post("/", verificarToken, autorizar("ADMIN"), validarCliente, registrarCliente);

// 5. Actualizar cliente completo (solo ADMIN)
router.put("/:id", verificarToken, autorizar("ADMIN"), validarCliente, actualizarCliente);

// 6. Actualizar cliente parcialmente (ADMIN u OPERADOR)
router.patch("/:id", verificarToken, autorizar("ADMIN", "OPERADOR"), actualizarParcialCliente);

// 7. Eliminación lógica de cliente (solo ADMIN)
router.delete("/:id", verificarToken, autorizar("ADMIN"), eliminarCliente);

export default router;

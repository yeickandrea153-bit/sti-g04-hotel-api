import "dotenv/config";
import path from "node:path";
import express from "express";
import cors from "cors";
import { registrarSolicitud } from "./middlewares/registrarSolicitud.js";
import { noEncontrado, manejadorErrores } from "./middlewares/errores.js";
import authRoutes from "./routes/auth.routes.js";
import habitacionesRoutes from "./routes/habitaciones.routes.js";

import clientesRoutes from "./routes/clientes.routes.js";


import serviciosRoutes from "./routes/servicios.routes.js";

import tiposHabitacionRoutes from "./routes/tiposHabitacion.routes.js";


import docsRoutes from "./routes/docs.routes.js";

const app = express();
const PORT = Number(process.env.PORT || 3000);

// 1. Log de solicitudes
app.use(registrarSolicitud);

// 2. CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// 3. Parsear JSON
app.use(express.json());

// 4. Rutas de negocio y documentación
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/habitaciones", habitacionesRoutes);

app.use("/api/v1/clientes", clientesRoutes);
// (Los demás integrantes agregarán aquí: /api/v1/tipos_habitacion, /api/v1/servicios)


app.use("/api/v1/servicios", serviciosRoutes);

app.use("/api/v1/tipos_habitacion", tiposHabitacionRoutes);

// (Los integrantes agregarán aquí: /api/v1/tipos_habitacion, /api/v1/servicios, /api/v1/clientes)

app.use("/api-docs", docsRoutes);
app.use("/web", express.static(path.resolve("web")));

// 5. Ruta inexistente (404)
app.use(noEncontrado);

// 6. Errores globales (JSON)
app.use(manejadorErrores);

// 7. Iniciar servidor
app.listen(PORT, () => {
  console.log(`API Hotel Punta Azul (G04) escuchando en http://localhost:${PORT}`);
  console.log(`Swagger UI disponible en http://localhost:${PORT}/api-docs`);
});

import * as HabitacionesModel from "../models/habitaciones.model.js";

const LIMITE_MAXIMO = 50;
const ESTADOS_VALIDOS = ["DISPONIBLE", "OCUPADA", "MANTENIMIENTO", "LIMPIEZA"];

const enteroPositivo = (valor, porDefecto) => {
  if (valor === undefined) return porDefecto;
  if (typeof valor !== "string") return null;
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
};

const validarIdParam = (rawId) => {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

export const listarHabitaciones = async (req, res, next) => {
  try {
    const { buscar } = req.query;
    const pagina = enteroPositivo(req.query.pagina, 1);
    const limite = enteroPositivo(req.query.limite, 5);

    if (pagina === null || limite === null || limite > LIMITE_MAXIMO) {
      return res.status(400).json({
        mensaje: `pagina y limite deben ser enteros positivos (limite máximo ${LIMITE_MAXIMO})`
      });
    }

    if (buscar !== undefined && typeof buscar !== "string") {
      return res.status(400).json({ mensaje: "buscar debe ser un texto" });
    }

    const resultado = await HabitacionesModel.listar({
      buscar: buscar ?? "",
      pagina,
      limite
    });

    return res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
};

export const resumenHabitaciones = async (req, res, next) => {
  try {
    const datos = await HabitacionesModel.listarResumen();
    return res.status(200).json({ datos });
  } catch (error) {
    next(error);
  }
};

export const obtenerHabitacion = async (req, res, next) => {
  try {
    const id = validarIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ mensaje: "ID inválido" });
    }

    const habitacion = await HabitacionesModel.obtenerPorId(id);
    if (!habitacion) {
      return res.status(404).json({ mensaje: "Habitación no encontrada" });
    }

    return res.status(200).json(habitacion);
  } catch (error) {
    next(error);
  }
};

export const registrarHabitacion = async (req, res, next) => {
  try {
    const id = await HabitacionesModel.crear(req.body);
    return res.status(201).json({
      mensaje: "Habitación registrada correctamente",
      id
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El número de habitación ya existe" });
    }
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ mensaje: "El tipo_id especificado no existe" });
    }
    next(error);
  }
};

export const actualizarHabitacion = async (req, res, next) => {
  try {
    const id = validarIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ mensaje: "ID inválido" });
    }

    const afectadas = await HabitacionesModel.actualizar(id, req.body);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Habitación no encontrada" });
    }

    return res.status(200).json({ mensaje: "Habitación actualizada correctamente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El número de habitación ya existe" });
    }
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ mensaje: "El tipo_id especificado no existe" });
    }
    next(error);
  }
};

export const actualizarParcialHabitacion = async (req, res, next) => {
  try {
    const id = validarIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ mensaje: "ID inválido" });
    }

    const datos = req.body;
    const permitidos = ["numero", "tipo_id", "piso", "precio_noche", "estado", "vista", "descripcion"];

    if (
      !datos ||
      typeof datos !== "object" ||
      Array.isArray(datos) ||
      Object.keys(datos).length === 0
    ) {
      return res.status(400).json({ mensaje: "Envía al menos un campo permitido para actualizar" });
    }

    const camposInvalidos = Object.keys(datos).filter((c) => !permitidos.includes(c));
    if (camposInvalidos.length > 0) {
      return res.status(400).json({
        mensaje: `Campos no permitidos: ${camposInvalidos.join(", ")}`
      });
    }

    const errores = [];
    const cambios = [];

    for (const [campo, valor] of Object.entries(datos)) {
      if (campo === "numero") {
        if (typeof valor !== "string" || !valor.trim() || valor.trim().length > 10) {
          errores.push("numero debe ser un texto entre 1 y 10 caracteres");
        } else {
          cambios.push([campo, valor.trim()]);
        }
      } else if (campo === "tipo_id") {
        const n = Number(valor);
        if (!Number.isInteger(n) || n <= 0) {
          errores.push("tipo_id debe ser un entero positivo");
        } else {
          cambios.push([campo, n]);
        }
      } else if (campo === "piso") {
        const n = Number(valor);
        if (!Number.isInteger(n) || n <= 0 || n > 50) {
          errores.push("piso debe ser un entero positivo entre 1 y 50");
        } else {
          cambios.push([campo, n]);
        }
      } else if (campo === "precio_noche") {
        const n = Number(valor);
        if (valor === "" || valor === null || Number.isNaN(n) || n <= 0) {
          errores.push("precio_noche debe ser un número mayor a 0");
        } else {
          cambios.push([campo, n]);
        }
      } else if (campo === "estado") {
        if (!ESTADOS_VALIDOS.includes(valor)) {
          errores.push(`estado debe ser uno de: ${ESTADOS_VALIDOS.join(", ")}`);
        } else {
          cambios.push([campo, valor]);
        }
      } else if (campo === "vista") {
        if (typeof valor !== "string" || !valor.trim() || valor.trim().length > 60) {
          errores.push("vista debe ser un texto entre 1 y 60 caracteres");
        } else {
          cambios.push([campo, valor.trim()]);
        }
      } else if (campo === "descripcion") {
        if (valor !== null && (typeof valor !== "string" || valor.trim().length > 255)) {
          errores.push("descripcion debe ser texto de máximo 255 caracteres");
        } else {
          cambios.push([campo, valor === null ? null : valor.trim()]);
        }
      }
    }

    if (errores.length > 0) {
      return res.status(400).json({ mensaje: "Datos inválidos", errores });
    }

    const afectadas = await HabitacionesModel.actualizarParcial(id, cambios);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Habitación no encontrada" });
    }

    return res.status(200).json({ mensaje: "Habitación actualizada parcialmente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El número de habitación ya existe" });
    }
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ mensaje: "El tipo_id especificado no existe" });
    }
    next(error);
  }
};

export const eliminarHabitacion = async (req, res, next) => {
  try {
    const id = validarIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ mensaje: "ID inválido" });
    }

    const afectadas = await HabitacionesModel.eliminarLogico(id);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Habitación no encontrada" });
    }

    return res.status(200).json({ mensaje: "Habitación eliminada correctamente" });
  } catch (error) {
    next(error);
  }
};

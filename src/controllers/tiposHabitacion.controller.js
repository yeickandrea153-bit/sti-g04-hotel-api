import * as TiposHabitacionModel from "../models/tiposHabitacion.model.js";

const LIMITE_MAXIMO = 50;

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

export const listarTiposHabitacion = async (req, res, next) => {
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

    const resultado = await TiposHabitacionModel.listar({
      buscar: buscar ?? "",
      pagina,
      limite
    });

    return res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
};

export const resumenTiposHabitacion = async (req, res, next) => {
  try {
    const datos = await TiposHabitacionModel.listarResumen();
    return res.status(200).json({ datos });
  } catch (error) {
    next(error);
  }
};

export const obtenerTipoHabitacion = async (req, res, next) => {
  try {
    const id = validarIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ mensaje: "ID inválido" });
    }

    const tipo = await TiposHabitacionModel.obtenerPorId(id);
    if (!tipo) {
      return res.status(404).json({ mensaje: "Tipo de habitación no encontrado" });
    }

    return res.status(200).json(tipo);
  } catch (error) {
    next(error);
  }
};

export const registrarTipoHabitacion = async (req, res, next) => {
  try {
    const id = await TiposHabitacionModel.crear(req.body);
    return res.status(201).json({
      mensaje: "Tipo de habitación registrado correctamente",
      id
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El código de tipo de habitación ya existe" });
    }
    next(error);
  }
};

export const actualizarTipoHabitacion = async (req, res, next) => {
  try {
    const id = validarIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ mensaje: "ID inválido" });
    }

    const afectadas = await TiposHabitacionModel.actualizar(id, req.body);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Tipo de habitación no encontrado" });
    }

    return res.status(200).json({ mensaje: "Tipo de habitación actualizado correctamente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El código de tipo de habitación ya existe" });
    }
    next(error);
  }
};

export const actualizarParcialTipoHabitacion = async (req, res, next) => {
  try {
    const id = validarIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ mensaje: "ID inválido" });
    }

    const datos = req.body;
    const permitidos = ["codigo", "nombre", "descripcion", "capacidad_maxima", "tarifa_base"];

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
      if (campo === "codigo") {
        if (typeof valor !== "string" || !valor.trim() || valor.trim().length > 20) {
          errores.push("codigo debe ser un texto entre 1 y 20 caracteres");
        } else {
          cambios.push([campo, valor.trim()]);
        }
      } else if (campo === "nombre") {
        if (typeof valor !== "string" || !valor.trim() || valor.trim().length > 100) {
          errores.push("nombre debe ser un texto entre 1 y 100 caracteres");
        } else {
          cambios.push([campo, valor.trim()]);
        }
      } else if (campo === "descripcion") {
        if (typeof valor !== "string" || !valor.trim() || valor.trim().length > 255) {
          errores.push("descripcion debe ser texto entre 1 y 255 caracteres");
        } else {
          cambios.push([campo, valor.trim()]);
        }
      } else if (campo === "capacidad_maxima") {
        const n = Number(valor);
        if (!Number.isInteger(n) || n <= 0 || n > 20) {
          errores.push("capacidad_maxima debe ser un entero positivo entre 1 y 20");
        } else {
          cambios.push([campo, n]);
        }
      } else if (campo === "tarifa_base") {
        const n = Number(valor);
        if (valor === "" || valor === null || Number.isNaN(n) || n <= 0) {
          errores.push("tarifa_base debe ser un número mayor a 0");
        } else {
          cambios.push([campo, n]);
        }
      }
    }

    if (errores.length > 0) {
      return res.status(400).json({ mensaje: "Datos inválidos", errores });
    }

    const afectadas = await TiposHabitacionModel.actualizarParcial(id, cambios);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Tipo de habitación no encontrado" });
    }

    return res.status(200).json({ mensaje: "Tipo de habitación actualizado parcialmente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El código de tipo de habitación ya existe" });
    }
    next(error);
  }
};

export const eliminarTipoHabitacion = async (req, res, next) => {
  try {
    const id = validarIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ mensaje: "ID inválido" });
    }

    const afectadas = await TiposHabitacionModel.eliminarLogico(id);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Tipo de habitación no encontrado" });
    }

    return res.status(200).json({ mensaje: "Tipo de habitación eliminado correctamente" });
  } catch (error) {
    next(error);
  }
};

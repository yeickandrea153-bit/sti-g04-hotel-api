import * as ClientesModel from "../models/clientes.model.js";

const LIMITE_MAXIMO = 50;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export const listarClientes = async (req, res, next) => {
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

    const resultado = await ClientesModel.listar({
      buscar: buscar ?? "",
      pagina,
      limite
    });

    return res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
};

export const resumenClientes = async (req, res, next) => {
  try {
    const datos = await ClientesModel.listarResumen();
    return res.status(200).json({ datos });
  } catch (error) {
    next(error);
  }
};

export const obtenerCliente = async (req, res, next) => {
  try {
    const id = validarIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ mensaje: "ID inválido" });
    }

    const cliente = await ClientesModel.obtenerPorId(id);
    if (!cliente) {
      return res.status(404).json({ mensaje: "Cliente no encontrado" });
    }

    return res.status(200).json(cliente);
  } catch (error) {
    next(error);
  }
};

export const registrarCliente = async (req, res, next) => {
  try {
    const id = await ClientesModel.crear(req.body);
    return res.status(201).json({
      mensaje: "Cliente registrado correctamente",
      id
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El documento del cliente ya existe" });
    }
    next(error);
  }
};

export const actualizarCliente = async (req, res, next) => {
  try {
    const id = validarIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ mensaje: "ID inválido" });
    }

    const afectadas = await ClientesModel.actualizar(id, req.body);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Cliente no encontrado" });
    }

    return res.status(200).json({ mensaje: "Cliente actualizado correctamente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El documento del cliente ya existe" });
    }
    next(error);
  }
};

export const actualizarParcialCliente = async (req, res, next) => {
  try {
    const id = validarIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ mensaje: "ID inválido" });
    }

    const datos = req.body;
    const permitidos = ["documento", "nombres", "apellidos", "telefono", "correo", "nacionalidad"];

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
    const limites = {
      documento: 20,
      nombres: 100,
      apellidos: 100,
      telefono: 20,
      correo: 120,
      nacionalidad: 60
    };

    for (const [campo, valor] of Object.entries(datos)) {
      if (typeof valor !== "string" || !valor.trim() || valor.trim().length > limites[campo]) {
        errores.push(`${campo} debe ser un texto entre 1 y ${limites[campo]} caracteres`);
      } else if (campo === "correo" && !EMAIL_REGEX.test(valor.trim())) {
        errores.push("correo no tiene un formato válido");
      } else {
        cambios.push([campo, valor.trim()]);
      }
    }

    if (errores.length > 0) {
      return res.status(400).json({ mensaje: "Datos inválidos", errores });
    }

    const afectadas = await ClientesModel.actualizarParcial(id, cambios);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Cliente no encontrado" });
    }

    return res.status(200).json({ mensaje: "Cliente actualizado parcialmente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El documento del cliente ya existe" });
    }
    next(error);
  }
};

export const eliminarCliente = async (req, res, next) => {
  try {
    const id = validarIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ mensaje: "ID inválido" });
    }

    const afectadas = await ClientesModel.eliminarLogico(id);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Cliente no encontrado" });
    }

    return res.status(200).json({ mensaje: "Cliente eliminado correctamente" });
  } catch (error) {
    next(error);
  }
};

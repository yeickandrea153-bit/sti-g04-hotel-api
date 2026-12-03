// ============================================================================
// Página Web de Pruebas — Sistema de Gestión Hotelera "Hotel Punta Azul" (G04)
// Consume los 4 recursos de la API REST con fetch, JSON y JWT en sessionStorage.
// ============================================================================

const API_BASE =
  window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost"
    ? "http://localhost:3000/api/v1"
    : `${window.location.origin}/api/v1`;
const LIMITE_POR_PAGINA = 5;

// Estado de paginación y búsqueda por módulo
let paginaActual = 1, totalPaginas = 1, busquedaActual = "";
let paginaActualTipos = 1, totalPaginasTipos = 1, busquedaActualTipos = "";
let paginaServicios = 1, totalPaginasServicios = 1, busquedaServicios = "";
let paginaClientes = 1, totalPaginasClientes = 1, busquedaClientes = "";

const TIPOS_RESPALDO = [
  { id: 1, codigo: "IND-EST", nombre: "Individual Estándar" },
  { id: 2, codigo: "DOB-EST", nombre: "Doble Estándar" },
  { id: 3, codigo: "MAT-SUP", nombre: "Matrimonial Superior" },
  { id: 4, codigo: "TRI-FAM", nombre: "Triple Familiar" },
  { id: 5, codigo: "CUA-FAM", nombre: "Cuádruple Familiar" },
  { id: 6, codigo: "JNR-SUI", nombre: "Junior Suite" },
  { id: 7, codigo: "EJE-COR", nombre: "Ejecutiva Corporativa" },
  { id: 8, codigo: "SUI-MAR", nombre: "Suite Frente al Mar" },
  { id: 9, codigo: "BUN-JAR", nombre: "Bungalow Jardín" },
  { id: 10, codigo: "SUI-PRE", nombre: "Suite Presidencial Punta Azul" }
];

// --------------------- Utilidades de UI y Sesión ---------------------

function estaEnLogin() {
  return !document.querySelector("#vista-login").classList.contains("d-none");
}

function mostrarAlerta(codigo, mensaje, tipo = "info") {
  const texto = codigo ? `[HTTP ${codigo}] ${mensaje}` : mensaje;
  const alertaLogin = document.querySelector("#alerta-login");
  const alertaPanel = document.querySelector("#alerta");

  if (estaEnLogin()) {
    alertaLogin.className = `alert hotel-alert-inline alert-${tipo} mb-3`;
    alertaLogin.textContent = texto;
  } else {
    alertaPanel.className = `alert hotel-alert alert-${tipo}`;
    alertaPanel.textContent = texto;
  }
}

function ocultarAlerta() {
  const alertaLogin = document.querySelector("#alerta-login");
  const alertaPanel = document.querySelector("#alerta");
  alertaLogin.className = "alert hotel-alert-inline d-none mb-3";
  alertaLogin.textContent = "";
  alertaPanel.className = "alert hotel-alert d-none";
  alertaPanel.textContent = "";
}

function obtenerRol() {
  return sessionStorage.getItem("rol") || "";
}

function esAdmin() {
  return obtenerRol() === "ADMIN";
}

function encabezadosAuth() {
  const headers = { "Content-Type": "application/json" };
  const token = sessionStorage.getItem("token");
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function cerrarSesion(mensaje = null, codigo = null) {
  sessionStorage.clear();
  document.querySelector("#barra-principal").classList.add("d-none");
  document.querySelector("#contenedor-panel").classList.add("d-none");
  document.querySelector("#barra-usuario").classList.add("d-none");
  document.querySelector("#barra-usuario").classList.remove("d-flex");
  document.querySelector("#vista-login").classList.remove("d-none");
  document.querySelector("#form-login").reset();
  if (mensaje) mostrarAlerta(codigo, mensaje, "warning");
}

function aplicarPermisosPorRol() {
  const pares = [
    ["#bloque-form-habitacion", "#bloque-tabla-habitaciones"],
    ["#bloque-form-tipo", "#bloque-tabla-tipos"],
    ["#bloque-form-servicio", "#bloque-tabla-servicios"],
    ["#bloque-form-cliente", "#bloque-tabla-clientes"]
  ];

  for (const [selForm, selTabla] of pares) {
    const bloqueForm = document.querySelector(selForm);
    const bloqueTabla = document.querySelector(selTabla);
    if (!bloqueForm || !bloqueTabla) continue;

    if (esAdmin()) {
      bloqueForm.classList.remove("d-none");
      bloqueTabla.className = "col-lg-8";
    } else {
      bloqueForm.classList.add("d-none");
      bloqueTabla.className = "col-12";
    }
  }
}

async function mostrarPanel() {
  const usuario = sessionStorage.getItem("usuario");
  const rol = obtenerRol();

  document.querySelector("#vista-login").classList.add("d-none");
  document.querySelector("#barra-principal").classList.remove("d-none");
  document.querySelector("#contenedor-panel").classList.remove("d-none");
  document.querySelector("#barra-usuario").classList.remove("d-none");
  document.querySelector("#barra-usuario").classList.add("d-flex");
  document.querySelector("#info-usuario").textContent = `Usuario: ${usuario} | Rol: ${rol}`;

  aplicarPermisosPorRol();
  await cargarTiposHabitacion();
  await cargarHabitaciones();
  await cargarTiposHabitacionTabla();
  await cargarResumenServicios();
  await cargarServicios();
  await cargarResumenClientes();
  await cargarClientes(true);
}

// Helper centralizado para detectar 401 automáticamente en cualquier fetch
async function fetchApi(ruta, opciones = {}) {
  const respuesta = await fetch(`${API_BASE}${ruta}`, {
    ...opciones,
    headers: encabezadosAuth()
  });

  let datos = {};
  try {
    datos = await respuesta.json();
  } catch {
    datos = { mensaje: "Respuesta sin contenido JSON" };
  }

  if (respuesta.status === 401) {
    cerrarSesion(datos.mensaje || "Sesión expirada. Vuelve a iniciar sesión.", 401);
    return null;
  }

  return { status: respuesta.status, ok: respuesta.ok, datos };
}

function formatearError(datos) {
  return Array.isArray(datos.errores)
    ? `${datos.mensaje}: ${datos.errores.join(" | ")}`
    : datos.mensaje;
}

// --------------------- Autenticación (Login) ---------------------

async function iniciarSesion(evento) {
  evento.preventDefault();
  ocultarAlerta();

  const cuerpo = {
    nombre_usuario: document.querySelector("#login-usuario").value.trim(),
    password: document.querySelector("#login-password").value
  };

  try {
    const respuesta = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo)
    });
    const datos = await respuesta.json();

    if (!respuesta.ok) {
      mostrarAlerta(respuesta.status, datos.mensaje || "Error al iniciar sesión", "danger");
      return;
    }

    sessionStorage.setItem("token", datos.token);
    sessionStorage.setItem("usuario", datos.usuario);
    sessionStorage.setItem("rol", datos.rol);

    await mostrarPanel();
    mostrarAlerta(respuesta.status, `Bienvenido ${datos.nombre_completo} (${datos.rol})`, "success");
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "No se pudo conectar con la API. Verifica que Node esté ejecutándose y CORS configurado.", "danger");
  }
}

// ============================================================================
// 1. MÓDULO HABITACIONES (Marco Antonio Aroata Coaquira)
// ============================================================================

function poblarSelectTipos(lista) {
  const selectHab = document.querySelector("#hab-tipo");
  const selectResumen = document.querySelector("#select-resumen-tipos");

  selectHab.innerHTML = "";
  if (selectResumen) {
    selectResumen.innerHTML = "";
    const optResumen = document.createElement("option");
    optResumen.value = "";
    optResumen.textContent = `Resumen (/resumen): ${lista.length} tipos activos`;
    selectResumen.append(optResumen);
  }

  for (const tipo of lista) {
    const opt = document.createElement("option");
    opt.value = tipo.id;
    opt.textContent = `${tipo.codigo ? tipo.codigo + " - " : ""}${tipo.nombre}`;
    selectHab.append(opt);

    if (selectResumen) {
      selectResumen.append(opt.cloneNode(true));
    }
  }
}

async function cargarTiposHabitacion() {
  try {
    const res = await fetchApi("/tipos_habitacion/resumen");
    if (!res) return;
    if (res.ok && Array.isArray(res.datos.datos)) {
      poblarSelectTipos(res.datos.datos);
      return;
    }
  } catch (error) {
    console.warn("Usando respaldo local para /tipos_habitacion/resumen.", error);
  }
  poblarSelectTipos(TIPOS_RESPALDO);
}

function claseEstado(estado) {
  if (estado === "DISPONIBLE") return "estado-disponible";
  if (estado === "OCUPADA") return "estado-ocupada";
  if (estado === "LIMPIEZA") return "estado-limpieza";
  return "estado-mantenimiento";
}

function pintarTablaHabitaciones(habitaciones) {
  const tbody = document.querySelector("#tabla-habitaciones tbody");
  tbody.innerHTML = "";

  if (habitaciones.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    td.className = "text-center text-body-secondary py-4";
    td.textContent = "No se encontraron habitaciones.";
    tr.append(td);
    tbody.append(tr);
    return;
  }

  habitaciones.forEach((h, indice) => {
    const tr = document.createElement("tr");
    tr.style.animationDelay = `${indice * 40}ms`;

    const tdNum = document.createElement("td");
    tdNum.className = "fw-bold text-ocean";
    tdNum.textContent = `#${h.numero}`;

    const tdTipo = document.createElement("td");
    tdTipo.textContent = h.tipo_nombre || `Tipo #${h.tipo_id}`;

    const tdPiso = document.createElement("td");
    tdPiso.textContent = `Piso ${h.piso}`;

    const tdPrecio = document.createElement("td");
    tdPrecio.className = "fw-semibold";
    tdPrecio.textContent = `S/ ${Number(h.precio_noche).toFixed(2)}`;

    const tdEstado = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `badge-estado ${claseEstado(h.estado)}`;
    badge.textContent = h.estado;
    tdEstado.append(badge);

    const tdVista = document.createElement("td");
    tdVista.textContent = h.vista;

    const tdAcciones = document.createElement("td");
    tdAcciones.className = "acciones-celda";

    const btnPatch = document.createElement("button");
    btnPatch.type = "button";
    btnPatch.className = "btn btn-outline-warning btn-sm me-1";
    btnPatch.textContent = "Estado/Precio";
    btnPatch.addEventListener("click", () => cambiarRapidoHabitacion(h));
    tdAcciones.append(btnPatch);

    if (esAdmin()) {
      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "btn btn-outline-primary btn-sm me-1";
      btnEditar.textContent = "Editar";
      btnEditar.addEventListener("click", () => cargarEnFormulario(h));

      const btnEliminar = document.createElement("button");
      btnEliminar.type = "button";
      btnEliminar.className = "btn btn-outline-danger btn-sm";
      btnEliminar.textContent = "Eliminar";
      btnEliminar.addEventListener("click", () => eliminarHabitacion(h));

      tdAcciones.append(btnEditar, btnEliminar);
    }

    tr.append(tdNum, tdTipo, tdPiso, tdPrecio, tdEstado, tdVista, tdAcciones);
    tbody.append(tr);
  });
}

async function cargarHabitaciones() {
  try {
    const query = `?buscar=${encodeURIComponent(busquedaActual)}&pagina=${paginaActual}&limite=${LIMITE_POR_PAGINA}`;
    const res = await fetchApi(`/habitaciones${query}`);
    if (!res) return;

    if (!res.ok) {
      mostrarAlerta(res.status, res.datos.mensaje || "Error al listar habitaciones", "danger");
      return;
    }

    totalPaginas = res.datos.totalPaginas || 1;
    pintarTablaHabitaciones(res.datos.datos || []);

    document.querySelector("#badge-total-hab").textContent = `${res.datos.total} registros`;
    document.querySelector("#info-pagina-hab").textContent = `Página ${res.datos.pagina} de ${totalPaginas}`;
    document.querySelector("#btn-anterior-hab").disabled = paginaActual <= 1;
    document.querySelector("#btn-siguiente-hab").disabled = paginaActual >= totalPaginas;
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al consultar habitaciones", "danger");
  }
}

function cargarEnFormulario(h) {
  document.querySelector("#hab-id").value = h.id;
  document.querySelector("#hab-numero").value = h.numero;
  document.querySelector("#hab-tipo").value = h.tipo_id;
  document.querySelector("#hab-piso").value = h.piso;
  document.querySelector("#hab-precio").value = h.precio_noche;
  document.querySelector("#hab-estado").value = h.estado;
  document.querySelector("#hab-vista").value = h.vista;
  document.querySelector("#hab-descripcion").value = h.descripcion || "";

  document.querySelector("#titulo-form-hab").textContent = `Editar habitación #${h.numero} (PUT)`;
  document.querySelector("#btn-guardar-hab").textContent = "Actualizar habitación";
  document.querySelector("#btn-guardar-hab").className = "btn btn-hotel-primary btn-sm w-100 py-2";
  document.querySelector("#btn-cancelar-edicion").classList.remove("d-none");
}

function resetFormularioHabitacion() {
  document.querySelector("#form-habitacion").reset();
  document.querySelector("#hab-id").value = "";
  document.querySelector("#titulo-form-hab").textContent = "Registrar habitación";
  document.querySelector("#btn-guardar-hab").textContent = "Guardar habitación";
  document.querySelector("#btn-guardar-hab").className = "btn btn-hotel-success btn-sm w-100 py-2";
  document.querySelector("#btn-cancelar-edicion").classList.add("d-none");
}

async function guardarHabitacion(evento) {
  evento.preventDefault();
  const id = document.querySelector("#hab-id").value;
  const cuerpo = {
    numero: document.querySelector("#hab-numero").value.trim(),
    tipo_id: Number(document.querySelector("#hab-tipo").value),
    piso: Number(document.querySelector("#hab-piso").value),
    precio_noche: Number(document.querySelector("#hab-precio").value),
    estado: document.querySelector("#hab-estado").value,
    vista: document.querySelector("#hab-vista").value.trim(),
    descripcion: document.querySelector("#hab-descripcion").value.trim() || null
  };

  try {
    const res = await fetchApi(id ? `/habitaciones/${id}` : "/habitaciones", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(cuerpo)
    });
    if (!res) return;

    if (res.ok) {
      resetFormularioHabitacion();
      await cargarHabitaciones();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      mostrarAlerta(res.status, formatearError(res.datos), "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al guardar habitación", "danger");
  }
}

async function cambiarRapidoHabitacion(h) {
  const nuevoEstado = prompt(
    `Cambio rápido (PATCH) para habitación ${h.numero}.\nEstado (DISPONIBLE, OCUPADA, LIMPIEZA, MANTENIMIENTO):`,
    h.estado
  );
  if (nuevoEstado === null) return;

  const nuevoPrecioStr = prompt(
    `Nuevo precio por noche para habitación ${h.numero} (deja igual si no cambia):`,
    String(h.precio_noche)
  );
  if (nuevoPrecioStr === null) return;

  try {
    const res = await fetchApi(`/habitaciones/${h.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        estado: nuevoEstado.trim().toUpperCase(),
        precio_noche: Number(nuevoPrecioStr)
      })
    });
    if (!res) return;

    if (res.ok) {
      await cargarHabitaciones();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      mostrarAlerta(res.status, formatearError(res.datos), "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al actualizar habitación", "danger");
  }
}

async function eliminarHabitacion(h) {
  if (!confirm(`¿Seguro que deseas eliminar lógicamente la habitación ${h.numero}?`)) return;
  try {
    const res = await fetchApi(`/habitaciones/${h.id}`, { method: "DELETE" });
    if (!res) return;
    if (res.ok) {
      await cargarHabitaciones();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      mostrarAlerta(res.status, res.datos.mensaje, "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al eliminar habitación", "danger");
  }
}

// ============================================================================
// 2. MÓDULO TIPOS DE HABITACIÓN (Jhoel Cristian Huanacuni Chura)
// ============================================================================

function pintarTablaTipos(tipos) {
  const tbody = document.querySelector("#tabla-tipos tbody");
  tbody.innerHTML = "";

  if (tipos.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.className = "text-center text-body-secondary py-4";
    td.textContent = "No se encontraron tipos de habitación.";
    tr.append(td);
    tbody.append(tr);
    return;
  }

  tipos.forEach((t, indice) => {
    const tr = document.createElement("tr");
    tr.style.animationDelay = `${indice * 40}ms`;

    const tdCodigo = document.createElement("td");
    tdCodigo.className = "fw-bold text-ocean";
    tdCodigo.textContent = t.codigo;

    const tdNombre = document.createElement("td");
    tdNombre.textContent = t.nombre;

    const tdCapacidad = document.createElement("td");
    tdCapacidad.textContent = `${t.capacidad_maxima} pers.`;

    const tdTarifa = document.createElement("td");
    tdTarifa.className = "fw-semibold";
    tdTarifa.textContent = `S/ ${Number(t.tarifa_base).toFixed(2)}`;

    const tdDesc = document.createElement("td");
    tdDesc.textContent = t.descripcion;

    const tdAcciones = document.createElement("td");
    tdAcciones.className = "acciones-celda";

    const btnPatch = document.createElement("button");
    btnPatch.type = "button";
    btnPatch.className = "btn btn-outline-warning btn-sm me-1";
    btnPatch.textContent = "Tarifa/Cap.";
    btnPatch.addEventListener("click", () => cambiarRapidoTipo(t));
    tdAcciones.append(btnPatch);

    if (esAdmin()) {
      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "btn btn-outline-primary btn-sm me-1";
      btnEditar.textContent = "Editar";
      btnEditar.addEventListener("click", () => cargarTipoEnFormulario(t));

      const btnEliminar = document.createElement("button");
      btnEliminar.type = "button";
      btnEliminar.className = "btn btn-outline-danger btn-sm";
      btnEliminar.textContent = "Eliminar";
      btnEliminar.addEventListener("click", () => eliminarTipoHabitacion(t));

      tdAcciones.append(btnEditar, btnEliminar);
    }

    tr.append(tdCodigo, tdNombre, tdCapacidad, tdTarifa, tdDesc, tdAcciones);
    tbody.append(tr);
  });
}

async function cargarTiposHabitacionTabla() {
  try {
    const query = `?buscar=${encodeURIComponent(busquedaActualTipos)}&pagina=${paginaActualTipos}&limite=${LIMITE_POR_PAGINA}`;
    const res = await fetchApi(`/tipos_habitacion${query}`);
    if (!res) return;

    if (!res.ok) {
      mostrarAlerta(res.status, res.datos.mensaje || "Error al listar tipos de habitación", "danger");
      return;
    }

    totalPaginasTipos = res.datos.totalPaginas || 1;
    pintarTablaTipos(res.datos.datos || []);

    document.querySelector("#badge-total-tipos").textContent = `${res.datos.total} registros`;
    document.querySelector("#info-pagina-tipo").textContent = `Página ${res.datos.pagina} de ${totalPaginasTipos}`;
    document.querySelector("#btn-anterior-tipo").disabled = paginaActualTipos <= 1;
    document.querySelector("#btn-siguiente-tipo").disabled = paginaActualTipos >= totalPaginasTipos;
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al consultar tipos de habitación", "danger");
  }
}

function cargarTipoEnFormulario(t) {
  document.querySelector("#tipo-id").value = t.id;
  document.querySelector("#tipo-codigo").value = t.codigo;
  document.querySelector("#tipo-nombre").value = t.nombre;
  document.querySelector("#tipo-capacidad").value = t.capacidad_maxima;
  document.querySelector("#tipo-tarifa").value = t.tarifa_base;
  document.querySelector("#tipo-descripcion").value = t.descripcion || "";

  document.querySelector("#titulo-form-tipo").textContent = `Editar tipo ${t.codigo} (PUT)`;
  document.querySelector("#btn-guardar-tipo").textContent = "Actualizar tipo de habitación";
  document.querySelector("#btn-guardar-tipo").className = "btn btn-hotel-primary btn-sm w-100 py-2";
  document.querySelector("#btn-cancelar-edicion-tipo").classList.remove("d-none");
}

function resetFormularioTipo() {
  document.querySelector("#form-tipo").reset();
  document.querySelector("#tipo-id").value = "";
  document.querySelector("#titulo-form-tipo").textContent = "Registrar tipo de habitación";
  document.querySelector("#btn-guardar-tipo").textContent = "Guardar tipo de habitación";
  document.querySelector("#btn-guardar-tipo").className = "btn btn-hotel-success btn-sm w-100 py-2";
  document.querySelector("#btn-cancelar-edicion-tipo").classList.add("d-none");
}

async function guardarTipoHabitacion(evento) {
  evento.preventDefault();
  const id = document.querySelector("#tipo-id").value;
  const cuerpo = {
    codigo: document.querySelector("#tipo-codigo").value.trim(),
    nombre: document.querySelector("#tipo-nombre").value.trim(),
    capacidad_maxima: Number(document.querySelector("#tipo-capacidad").value),
    tarifa_base: Number(document.querySelector("#tipo-tarifa").value),
    descripcion: document.querySelector("#tipo-descripcion").value.trim()
  };

  try {
    const res = await fetchApi(id ? `/tipos_habitacion/${id}` : "/tipos_habitacion", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(cuerpo)
    });
    if (!res) return;

    if (res.ok) {
      resetFormularioTipo();
      await cargarTiposHabitacion();
      await cargarTiposHabitacionTabla();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      mostrarAlerta(res.status, formatearError(res.datos), "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al guardar tipo de habitación", "danger");
  }
}

async function cambiarRapidoTipo(t) {
  const nuevaTarifaStr = prompt(
    `Cambio rápido (PATCH) para ${t.codigo} (${t.nombre}).\nNueva tarifa base en S/:`,
    String(t.tarifa_base)
  );
  if (nuevaTarifaStr === null) return;

  const nuevaCapStr = prompt(
    `Nueva capacidad máxima para ${t.codigo} (1 a 20):`,
    String(t.capacidad_maxima)
  );
  if (nuevaCapStr === null) return;

  try {
    const res = await fetchApi(`/tipos_habitacion/${t.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        tarifa_base: Number(nuevaTarifaStr),
        capacidad_maxima: Number(nuevaCapStr)
      })
    });
    if (!res) return;

    if (res.ok) {
      await cargarTiposHabitacion();
      await cargarTiposHabitacionTabla();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      mostrarAlerta(res.status, formatearError(res.datos), "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al actualizar tipo de habitación", "danger");
  }
}

async function eliminarTipoHabitacion(t) {
  if (!confirm(`¿Seguro que deseas eliminar lógicamente el tipo ${t.codigo} (${t.nombre})?`)) return;
  try {
    const res = await fetchApi(`/tipos_habitacion/${t.id}`, { method: "DELETE" });
    if (!res) return;
    if (res.ok) {
      await cargarTiposHabitacion();
      await cargarTiposHabitacionTabla();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      mostrarAlerta(res.status, res.datos.mensaje, "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al eliminar tipo de habitación", "danger");
  }
}

// ============================================================================
// 3. MÓDULO SERVICIOS (Joseph Daniel Cuito Mendoza)
// ============================================================================

async function cargarResumenServicios() {
  try {
    const res = await fetchApi("/servicios/resumen");
    if (!res) return;
    const select = document.querySelector("#select-resumen-srv");
    select.innerHTML = "";
    if (!res.ok || !Array.isArray(res.datos.datos)) return;

    for (const s of res.datos.datos) {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `${s.codigo} - ${s.nombre} (S/ ${Number(s.precio).toFixed(2)})`;
      select.append(opt);
    }
  } catch (error) {
    console.error(error);
  }
}

async function verDetalleServicio() {
  const id = document.querySelector("#select-resumen-srv").value;
  if (!id) return;
  try {
    const res = await fetchApi(`/servicios/${id}`);
    if (!res) return;
    if (res.ok) {
      const s = res.datos;
      mostrarAlerta(
        res.status,
        `${s.nombre} | ${s.categoria} | S/ ${Number(s.precio).toFixed(2)} | ${s.horario} — ${s.descripcion}`,
        "info"
      );
    } else {
      mostrarAlerta(res.status, res.datos.mensaje || "No se pudo consultar el servicio", "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al consultar servicio", "danger");
  }
}

function pintarTablaServicios(servicios) {
  const tbody = document.querySelector("#tabla-servicios tbody");
  tbody.innerHTML = "";

  if (servicios.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.className = "text-center text-body-secondary py-4";
    td.textContent = "No se encontraron servicios.";
    tr.append(td);
    tbody.append(tr);
    return;
  }

  servicios.forEach((s, indice) => {
    const tr = document.createElement("tr");
    tr.style.animationDelay = `${indice * 40}ms`;

    const tdCod = document.createElement("td");
    tdCod.className = "fw-bold text-ocean";
    tdCod.textContent = s.codigo;

    const tdNom = document.createElement("td");
    tdNom.textContent = s.nombre;

    const tdCat = document.createElement("td");
    tdCat.textContent = s.categoria;

    const tdPrecio = document.createElement("td");
    tdPrecio.className = "fw-semibold";
    tdPrecio.textContent = `S/ ${Number(s.precio).toFixed(2)}`;

    const tdHorario = document.createElement("td");
    tdHorario.textContent = s.horario;

    const tdAcciones = document.createElement("td");
    tdAcciones.className = "acciones-celda";

    const btnPatch = document.createElement("button");
    btnPatch.type = "button";
    btnPatch.className = "btn btn-outline-warning btn-sm me-1";
    btnPatch.textContent = "Precio/Horario";
    btnPatch.addEventListener("click", () => cambiarRapidoServicio(s));
    tdAcciones.append(btnPatch);

    if (esAdmin()) {
      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "btn btn-outline-primary btn-sm me-1";
      btnEditar.textContent = "Editar";
      btnEditar.addEventListener("click", () => cargarServicioEnFormulario(s));

      const btnEliminar = document.createElement("button");
      btnEliminar.type = "button";
      btnEliminar.className = "btn btn-outline-danger btn-sm";
      btnEliminar.textContent = "Eliminar";
      btnEliminar.addEventListener("click", () => eliminarServicio(s));

      tdAcciones.append(btnEditar, btnEliminar);
    }

    tr.append(tdCod, tdNom, tdCat, tdPrecio, tdHorario, tdAcciones);
    tbody.append(tr);
  });
}

async function cargarServicios() {
  try {
    const query = `?buscar=${encodeURIComponent(busquedaServicios)}&pagina=${paginaServicios}&limite=${LIMITE_POR_PAGINA}`;
    const res = await fetchApi(`/servicios${query}`);
    if (!res) return;

    if (!res.ok) {
      mostrarAlerta(res.status, res.datos.mensaje || "Error al listar servicios", "danger");
      return;
    }

    totalPaginasServicios = res.datos.totalPaginas || 1;
    pintarTablaServicios(res.datos.datos || []);

    document.querySelector("#badge-total-srv").textContent = `${res.datos.total} registros`;
    document.querySelector("#info-pagina-srv").textContent = `Página ${res.datos.pagina} de ${totalPaginasServicios}`;
    document.querySelector("#btn-anterior-srv").disabled = paginaServicios <= 1;
    document.querySelector("#btn-siguiente-srv").disabled = paginaServicios >= totalPaginasServicios;
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al consultar servicios", "danger");
  }
}

function cargarServicioEnFormulario(s) {
  document.querySelector("#srv-id").value = s.id;
  document.querySelector("#srv-codigo").value = s.codigo;
  document.querySelector("#srv-nombre").value = s.nombre;
  document.querySelector("#srv-categoria").value = s.categoria;
  document.querySelector("#srv-precio").value = s.precio;
  document.querySelector("#srv-horario").value = s.horario;
  document.querySelector("#srv-descripcion").value = s.descripcion || "";

  document.querySelector("#titulo-form-srv").textContent = `Editar servicio ${s.codigo} (PUT)`;
  document.querySelector("#btn-guardar-srv").textContent = "Actualizar servicio";
  document.querySelector("#btn-guardar-srv").className = "btn btn-hotel-primary btn-sm w-100 py-2";
  document.querySelector("#btn-cancelar-edicion-srv").classList.remove("d-none");
}

function resetFormularioServicio() {
  document.querySelector("#form-servicio").reset();
  document.querySelector("#srv-id").value = "";
  document.querySelector("#titulo-form-srv").textContent = "Registrar servicio";
  document.querySelector("#btn-guardar-srv").textContent = "Guardar servicio";
  document.querySelector("#btn-guardar-srv").className = "btn btn-hotel-success btn-sm w-100 py-2";
  document.querySelector("#btn-cancelar-edicion-srv").classList.add("d-none");
}

async function guardarServicio(evento) {
  evento.preventDefault();
  const id = document.querySelector("#srv-id").value;
  const cuerpo = {
    codigo: document.querySelector("#srv-codigo").value.trim(),
    nombre: document.querySelector("#srv-nombre").value.trim(),
    categoria: document.querySelector("#srv-categoria").value.trim(),
    precio: Number(document.querySelector("#srv-precio").value),
    horario: document.querySelector("#srv-horario").value.trim(),
    descripcion: document.querySelector("#srv-descripcion").value.trim()
  };

  try {
    const res = await fetchApi(id ? `/servicios/${id}` : "/servicios", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(cuerpo)
    });
    if (!res) return;

    if (res.ok) {
      resetFormularioServicio();
      await cargarResumenServicios();
      await cargarServicios();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      mostrarAlerta(res.status, formatearError(res.datos), "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al guardar servicio", "danger");
  }
}

async function cambiarRapidoServicio(s) {
  const nuevoPrecioStr = prompt(
    `Cambio rápido (PATCH) para servicio ${s.codigo} (${s.nombre}).\nNuevo precio (S/):`,
    String(s.precio)
  );
  if (nuevoPrecioStr === null) return;

  const nuevoHorario = prompt(
    `Nuevo horario para servicio ${s.codigo} (deja igual si no cambia):`,
    s.horario
  );
  if (nuevoHorario === null) return;

  try {
    const res = await fetchApi(`/servicios/${s.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        precio: Number(nuevoPrecioStr),
        horario: nuevoHorario.trim()
      })
    });
    if (!res) return;

    if (res.ok) {
      await cargarResumenServicios();
      await cargarServicios();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      mostrarAlerta(res.status, formatearError(res.datos), "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al actualizar servicio", "danger");
  }
}

async function eliminarServicio(s) {
  if (!confirm(`¿Seguro que deseas eliminar lógicamente el servicio ${s.codigo} (${s.nombre})?`)) return;
  try {
    const res = await fetchApi(`/servicios/${s.id}`, { method: "DELETE" });
    if (!res) return;
    if (res.ok) {
      await cargarResumenServicios();
      await cargarServicios();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      mostrarAlerta(res.status, res.datos.mensaje, "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al eliminar servicio", "danger");
  }
}

// ============================================================================
// 4. MÓDULO CLIENTES / HUÉSPEDES (Ricardo Jesús Vargas Muñoz)
// ============================================================================

async function cargarResumenClientes() {
  try {
    const res = await fetchApi("/clientes/resumen");
    if (!res) return;
    const select = document.querySelector("#cli-resumen-select");
    select.innerHTML = "";
    const optDefault = document.createElement("option");
    optDefault.value = "";
    if (!res.ok || !Array.isArray(res.datos.datos)) {
      optDefault.textContent = "Pendiente de fusionar rama recurso-clientes";
      select.append(optDefault);
      return;
    }

    optDefault.textContent = `Resumen (/resumen): ${res.datos.datos.length} clientes activos`;
    select.append(optDefault);
    for (const c of res.datos.datos) {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = `${c.documento} - ${c.nombre_completo || (c.nombres + " " + c.apellidos)}`;
      select.append(opt);
    }
  } catch (error) {
    console.warn("Endpoint /clientes/resumen aún no fusionado en main.", error);
  }
}

function pintarTablaClientes(clientes, mensajeVacio = "No se encontraron clientes.") {
  const tbody = document.querySelector("#tabla-clientes tbody");
  tbody.innerHTML = "";

  if (clientes.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.className = "text-center text-body-secondary py-4";
    td.textContent = mensajeVacio;
    tr.append(td);
    tbody.append(tr);
    return;
  }

  clientes.forEach((c, indice) => {
    const tr = document.createElement("tr");
    tr.style.animationDelay = `${indice * 40}ms`;

    const tdDoc = document.createElement("td");
    tdDoc.className = "fw-bold text-ocean";
    tdDoc.textContent = c.documento;

    const tdNom = document.createElement("td");
    tdNom.textContent = `${c.nombres} ${c.apellidos}`;

    const tdTel = document.createElement("td");
    tdTel.textContent = c.telefono;

    const tdCorreo = document.createElement("td");
    tdCorreo.textContent = c.correo;

    const tdNac = document.createElement("td");
    tdNac.textContent = c.nacionalidad;

    const tdAcciones = document.createElement("td");
    tdAcciones.className = "acciones-celda";

    const btnPatch = document.createElement("button");
    btnPatch.type = "button";
    btnPatch.className = "btn btn-outline-warning btn-sm me-1";
    btnPatch.textContent = "Tel./Correo";
    btnPatch.addEventListener("click", () => cambiarRapidoCliente(c));
    tdAcciones.append(btnPatch);

    if (esAdmin()) {
      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "btn btn-outline-primary btn-sm me-1";
      btnEditar.textContent = "Editar";
      btnEditar.addEventListener("click", () => cargarClienteEnFormulario(c));

      const btnEliminar = document.createElement("button");
      btnEliminar.type = "button";
      btnEliminar.className = "btn btn-outline-danger btn-sm";
      btnEliminar.textContent = "Eliminar";
      btnEliminar.addEventListener("click", () => eliminarCliente(c));

      tdAcciones.append(btnEditar, btnEliminar);
    }

    tr.append(tdDoc, tdNom, tdTel, tdCorreo, tdNac, tdAcciones);
    tbody.append(tr);
  });
}

async function cargarClientes(silencioso = false) {
  try {
    const query = `?buscar=${encodeURIComponent(busquedaClientes)}&pagina=${paginaClientes}&limite=${LIMITE_POR_PAGINA}`;
    const res = await fetchApi(`/clientes${query}`);
    if (!res) return;

    if (!res.ok) {
      if (res.status === 404) {
        pintarTablaClientes([], "Ruta /api/v1/clientes pendiente de fusionar (rama recurso-clientes).");
        document.querySelector("#badge-total-cli").textContent = "Pendiente PR";
        return;
      }
      if (!silencioso) mostrarAlerta(res.status, res.datos.mensaje || "Error al listar clientes", "danger");
      return;
    }

    totalPaginasClientes = res.datos.totalPaginas || 1;
    pintarTablaClientes(res.datos.datos || []);

    document.querySelector("#badge-total-cli").textContent = `${res.datos.total} registros`;
    document.querySelector("#info-pagina-cli").textContent = `Página ${res.datos.pagina} de ${totalPaginasClientes}`;
    document.querySelector("#btn-anterior-cli").disabled = paginaClientes <= 1;
    document.querySelector("#btn-siguiente-cli").disabled = paginaClientes >= totalPaginasClientes;
  } catch (error) {
    console.error(error);
    if (!silencioso) mostrarAlerta(null, "Error de conexión al consultar clientes", "danger");
  }
}

function cargarClienteEnFormulario(c) {
  document.querySelector("#cli-id").value = c.id;
  document.querySelector("#cli-documento").value = c.documento;
  document.querySelector("#cli-nombres").value = c.nombres;
  document.querySelector("#cli-apellidos").value = c.apellidos;
  document.querySelector("#cli-telefono").value = c.telefono;
  document.querySelector("#cli-correo").value = c.correo;
  document.querySelector("#cli-nacionalidad").value = c.nacionalidad;

  document.querySelector("#titulo-form-cli").textContent = `Editar cliente ${c.documento} (PUT)`;
  document.querySelector("#btn-guardar-cli").textContent = "Actualizar cliente";
  document.querySelector("#btn-guardar-cli").className = "btn btn-hotel-primary btn-sm w-100 py-2";
  document.querySelector("#btn-cancelar-edicion-cli").classList.remove("d-none");
}

function resetFormularioCliente() {
  document.querySelector("#form-cliente").reset();
  document.querySelector("#cli-id").value = "";
  document.querySelector("#titulo-form-cli").textContent = "Registrar cliente";
  document.querySelector("#btn-guardar-cli").textContent = "Guardar cliente";
  document.querySelector("#btn-guardar-cli").className = "btn btn-hotel-success btn-sm w-100 py-2";
  document.querySelector("#btn-cancelar-edicion-cli").classList.add("d-none");
}

async function guardarCliente(evento) {
  evento.preventDefault();
  const id = document.querySelector("#cli-id").value;
  const cuerpo = {
    documento: document.querySelector("#cli-documento").value.trim(),
    nombres: document.querySelector("#cli-nombres").value.trim(),
    apellidos: document.querySelector("#cli-apellidos").value.trim(),
    telefono: document.querySelector("#cli-telefono").value.trim(),
    correo: document.querySelector("#cli-correo").value.trim(),
    nacionalidad: document.querySelector("#cli-nacionalidad").value.trim()
  };

  try {
    const res = await fetchApi(id ? `/clientes/${id}` : "/clientes", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(cuerpo)
    });
    if (!res) return;

    if (res.ok) {
      resetFormularioCliente();
      await cargarResumenClientes();
      await cargarClientes();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      mostrarAlerta(res.status, formatearError(res.datos), "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al guardar cliente", "danger");
  }
}

async function cambiarRapidoCliente(c) {
  const nuevoTel = prompt(
    `Cambio rápido (PATCH) para ${c.nombres} ${c.apellidos}.\nNuevo teléfono:`,
    c.telefono
  );
  if (nuevoTel === null) return;

  const nuevoCorreo = prompt(
    `Nuevo correo electrónico para ${c.nombres} ${c.apellidos}:`,
    c.correo
  );
  if (nuevoCorreo === null) return;

  try {
    const res = await fetchApi(`/clientes/${c.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        telefono: nuevoTel.trim(),
        correo: nuevoCorreo.trim()
      })
    });
    if (!res) return;

    if (res.ok) {
      await cargarResumenClientes();
      await cargarClientes();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      mostrarAlerta(res.status, formatearError(res.datos), "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al actualizar cliente", "danger");
  }
}

async function eliminarCliente(c) {
  if (!confirm(`¿Seguro que deseas eliminar lógicamente al cliente ${c.nombres} ${c.apellidos}?`)) return;
  try {
    const res = await fetchApi(`/clientes/${c.id}`, { method: "DELETE" });
    if (!res) return;
    if (res.ok) {
      await cargarResumenClientes();
      await cargarClientes();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      mostrarAlerta(res.status, res.datos.mensaje, "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al eliminar cliente", "danger");
  }
}

// --------------------- Navegación de Pestañas y Eventos ---------------------

document.querySelectorAll("#menu-pestanas .nav-link").forEach((boton) => {
  boton.addEventListener("click", () => {
    ocultarAlerta();
    document.querySelectorAll("#menu-pestanas .nav-link").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".panel-tab").forEach((p) => p.classList.add("d-none"));

    boton.classList.add("active");
    document.querySelector(`#${boton.dataset.tab}`).classList.remove("d-none");
  });
});

// Login y utilidades
document.querySelector("#btn-toggle-pass")?.addEventListener("click", () => {
  const input = document.querySelector("#login-password");
  const icon = document.querySelector("#btn-toggle-pass i");
  const esPassword = input.type === "password";
  input.type = esPassword ? "text" : "password";
  icon.className = esPassword ? "bi bi-eye-slash" : "bi bi-eye";
});

document.querySelector("#link-olvide")?.addEventListener("click", (e) => {
  e.preventDefault();
  mostrarAlerta(null, "Para restablecer tu clave, comunícate con el administrador del Hotel Punta Azul.", "info");
});

document.querySelector("#form-login").addEventListener("submit", iniciarSesion);
document.querySelector("#btn-logout").addEventListener("click", () => cerrarSesion("Sesión cerrada correctamente."));

// Helper para conectar buscador con clic + Enter
function conectarBuscador(selInput, selBtn, selLimpiar, onBuscar) {
  const input = document.querySelector(selInput);
  document.querySelector(selBtn).addEventListener("click", () => onBuscar(input.value.trim()));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onBuscar(input.value.trim());
    }
  });
  document.querySelector(selLimpiar).addEventListener("click", () => {
    input.value = "";
    onBuscar("");
  });
}

// Eventos Habitaciones
document.querySelector("#form-habitacion").addEventListener("submit", guardarHabitacion);
document.querySelector("#btn-cancelar-edicion").addEventListener("click", resetFormularioHabitacion);
conectarBuscador("#buscar-hab", "#btn-buscar-hab", "#btn-limpiar-hab", (txt) => {
  busquedaActual = txt;
  paginaActual = 1;
  cargarHabitaciones();
});
document.querySelector("#btn-anterior-hab").addEventListener("click", () => {
  if (paginaActual > 1) { paginaActual--; cargarHabitaciones(); }
});
document.querySelector("#btn-siguiente-hab").addEventListener("click", () => {
  if (paginaActual < totalPaginas) { paginaActual++; cargarHabitaciones(); }
});

// Eventos Tipos de Habitación
document.querySelector("#form-tipo").addEventListener("submit", guardarTipoHabitacion);
document.querySelector("#btn-cancelar-edicion-tipo").addEventListener("click", resetFormularioTipo);
conectarBuscador("#buscar-tipo", "#btn-buscar-tipo", "#btn-limpiar-tipo", (txt) => {
  busquedaActualTipos = txt;
  paginaActualTipos = 1;
  cargarTiposHabitacionTabla();
});
document.querySelector("#btn-anterior-tipo").addEventListener("click", () => {
  if (paginaActualTipos > 1) { paginaActualTipos--; cargarTiposHabitacionTabla(); }
});
document.querySelector("#btn-siguiente-tipo").addEventListener("click", () => {
  if (paginaActualTipos < totalPaginasTipos) { paginaActualTipos++; cargarTiposHabitacionTabla(); }
});

// Eventos Servicios
document.querySelector("#form-servicio").addEventListener("submit", guardarServicio);
document.querySelector("#btn-cancelar-edicion-srv").addEventListener("click", resetFormularioServicio);
document.querySelector("#btn-ver-srv").addEventListener("click", verDetalleServicio);
conectarBuscador("#buscar-srv", "#btn-buscar-srv", "#btn-limpiar-srv", (txt) => {
  busquedaServicios = txt;
  paginaServicios = 1;
  cargarServicios();
});
document.querySelector("#btn-anterior-srv").addEventListener("click", () => {
  if (paginaServicios > 1) { paginaServicios--; cargarServicios(); }
});
document.querySelector("#btn-siguiente-srv").addEventListener("click", () => {
  if (paginaServicios < totalPaginasServicios) { paginaServicios++; cargarServicios(); }
});

// Eventos Clientes
document.querySelector("#form-cliente").addEventListener("submit", guardarCliente);
document.querySelector("#btn-cancelar-edicion-cli").addEventListener("click", resetFormularioCliente);
conectarBuscador("#buscar-cli", "#btn-buscar-cli", "#btn-limpiar-cli", (txt) => {
  busquedaClientes = txt;
  paginaClientes = 1;
  cargarClientes();
});
document.querySelector("#btn-anterior-cli").addEventListener("click", () => {
  if (paginaClientes > 1) { paginaClientes--; cargarClientes(); }
});
document.querySelector("#btn-siguiente-cli").addEventListener("click", () => {
  if (paginaClientes < totalPaginasClientes) { paginaClientes++; cargarClientes(); }
});

// Inicializar según si ya existe sesión guardada
if (sessionStorage.getItem("token")) {
  mostrarPanel();
}

// ============================================================================
// Página Web de Pruebas Base — Hotel Punta Azul (Grupo 04)
// Consume la API REST con fetch, JSON y autenticación JWT en sessionStorage.
// ============================================================================

const API_BASE = "http://localhost:3000/api/v1";
const LIMITE_POR_PAGINA = 5;

let paginaActual = 1;
let totalPaginas = 1;
let busquedaActual = "";

let paginaActualTipos = 1;
let totalPaginasTipos = 1;
let busquedaActualTipos = "";

// Respaldo temporal de tipos mientras se integra /api/v1/tipos_habitacion/resumen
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

function mostrarAlerta(codigo, mensaje, tipo = "info") {
  const alerta = document.querySelector("#alerta");
  alerta.className = `alert alert-${tipo}`;
  alerta.textContent = codigo ? `[HTTP ${codigo}] ${mensaje}` : mensaje;
}

function ocultarAlerta() {
  const alerta = document.querySelector("#alerta");
  alerta.className = "alert d-none";
  alerta.textContent = "";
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
  document.querySelector("#vista-panel").classList.add("d-none");
  document.querySelector("#barra-usuario").classList.add("d-none");
  document.querySelector("#barra-usuario").classList.remove("d-flex");
  document.querySelector("#vista-login").classList.remove("d-none");
  document.querySelector("#form-login").reset();
  if (mensaje) mostrarAlerta(codigo, mensaje, "warning");
}

function aplicarPermisosPorRol() {
  const bloqueForm = document.querySelector("#bloque-form-habitacion");
  const bloqueTabla = document.querySelector("#bloque-tabla-habitaciones");
  const bloqueFormTipo = document.querySelector("#bloque-form-tipo");
  const bloqueTablaTipos = document.querySelector("#bloque-tabla-tipos");

  if (esAdmin()) {
    bloqueForm.classList.remove("d-none");
    bloqueTabla.className = "col-lg-8";
    bloqueFormTipo.classList.remove("d-none");
    bloqueTablaTipos.className = "col-lg-8";
  } else {
    bloqueForm.classList.add("d-none");
    bloqueTabla.className = "col-12";
    bloqueFormTipo.classList.add("d-none");
    bloqueTablaTipos.className = "col-12";
  }
}

async function mostrarPanel() {
  const usuario = sessionStorage.getItem("usuario");
  const rol = obtenerRol();

  document.querySelector("#vista-login").classList.add("d-none");
  document.querySelector("#vista-panel").classList.remove("d-none");
  document.querySelector("#barra-usuario").classList.remove("d-none");
  document.querySelector("#barra-usuario").classList.add("d-flex");
  document.querySelector("#info-usuario").textContent = `Usuario: ${usuario} | Rol: ${rol}`;

  aplicarPermisosPorRol();
  await cargarTiposHabitacion();
  await cargarHabitaciones();
  await cargarTiposHabitacionTabla();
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

    mostrarAlerta(respuesta.status, `Bienvenido ${datos.nombre_completo} (${datos.rol})`, "success");
    await mostrarPanel();
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "No se pudo conectar con la API. Verifica que Node esté ejecutándose y CORS configurado.", "danger");
  }
}

// --------------------- Tipos de Habitación (<select>) ---------------------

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
      const opt2 = opt.cloneNode(true);
      selectResumen.append(opt2);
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
    console.warn("Endpoint /tipos_habitacion/resumen aún no integrado, usando respaldo local.", error);
  }
  poblarSelectTipos(TIPOS_RESPALDO);
}

// --------------------- CRUD Habitaciones ---------------------

function claseEstado(estado) {
  if (estado === "DISPONIBLE") return "text-bg-success";
  if (estado === "OCUPADA") return "text-bg-danger";
  if (estado === "LIMPIEZA") return "text-bg-warning";
  return "text-bg-secondary";
}

function pintarTablaHabitaciones(habitaciones) {
  const tbody = document.querySelector("#tabla-habitaciones tbody");
  tbody.innerHTML = "";

  if (habitaciones.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    td.className = "text-center text-body-secondary py-3";
    td.textContent = "No se encontraron habitaciones.";
    tr.append(td);
    tbody.append(tr);
    return;
  }

  for (const h of habitaciones) {
    const tr = document.createElement("tr");

    const tdNum = document.createElement("td");
    tdNum.className = "fw-semibold";
    tdNum.textContent = h.numero;

    const tdTipo = document.createElement("td");
    tdTipo.textContent = h.tipo_nombre || `Tipo #${h.tipo_id}`;

    const tdPiso = document.createElement("td");
    tdPiso.textContent = h.piso;

    const tdPrecio = document.createElement("td");
    tdPrecio.textContent = Number(h.precio_noche).toFixed(2);

    const tdEstado = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `badge badge-estado ${claseEstado(h.estado)}`;
    badge.textContent = h.estado;
    tdEstado.append(badge);

    const tdVista = document.createElement("td");
    tdVista.textContent = h.vista;

    const tdAcciones = document.createElement("td");
    tdAcciones.className = "acciones-celda";

    // Botón PATCH rápido (disponible para ADMIN y OPERADOR)
    const btnPatch = document.createElement("button");
    btnPatch.type = "button";
    btnPatch.className = "btn btn-outline-warning btn-sm me-1";
    btnPatch.textContent = "Estado/Precio";
    btnPatch.addEventListener("click", () => cambiarRapidoHabitacion(h));
    tdAcciones.append(btnPatch);

    // Botones PUT y DELETE solo visibles para ADMIN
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
  }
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
  document.querySelector("#btn-guardar-hab").className = "btn btn-primary btn-sm w-100";
  document.querySelector("#btn-cancelar-edicion").classList.remove("d-none");
}

function resetFormularioHabitacion() {
  document.querySelector("#form-habitacion").reset();
  document.querySelector("#hab-id").value = "";
  document.querySelector("#titulo-form-hab").textContent = "Registrar habitación";
  document.querySelector("#btn-guardar-hab").textContent = "Guardar habitación";
  document.querySelector("#btn-guardar-hab").className = "btn btn-success btn-sm w-100";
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

  const metodo = id ? "PUT" : "POST";
  const ruta = id ? `/habitaciones/${id}` : "/habitaciones";

  try {
    const res = await fetchApi(ruta, {
      method: metodo,
      body: JSON.stringify(cuerpo)
    });
    if (!res) return;

    if (res.ok) {
      resetFormularioHabitacion();
      await cargarHabitaciones();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      const detalle = Array.isArray(res.datos.errores)
        ? `${res.datos.mensaje}: ${res.datos.errores.join(" | ")}`
        : res.datos.mensaje;
      mostrarAlerta(res.status, detalle, "danger");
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

  const cuerpo = {
    estado: nuevoEstado.trim().toUpperCase(),
    precio_noche: Number(nuevoPrecioStr)
  };

  try {
    const res = await fetchApi(`/habitaciones/${h.id}`, {
      method: "PATCH",
      body: JSON.stringify(cuerpo)
    });
    if (!res) return;

    if (res.ok) {
      await cargarHabitaciones();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      const detalle = Array.isArray(res.datos.errores)
        ? `${res.datos.mensaje}: ${res.datos.errores.join(" | ")}`
        : res.datos.mensaje;
      mostrarAlerta(res.status, detalle, "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al actualizar habitación", "danger");
  }
}

async function eliminarHabitacion(h) {
  if (!confirm(`¿Seguro que deseas eliminar lógicamente la habitación ${h.numero}?`)) {
    return;
  }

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

// --------------------- CRUD Tipos de Habitación (Jhoel) ---------------------

function pintarTablaTipos(tipos) {
  const tbody = document.querySelector("#tabla-tipos tbody");
  tbody.innerHTML = "";

  if (tipos.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.className = "text-center text-body-secondary py-3";
    td.textContent = "No se encontraron tipos de habitación.";
    tr.append(td);
    tbody.append(tr);
    return;
  }

  for (const t of tipos) {
    const tr = document.createElement("tr");

    const tdCodigo = document.createElement("td");
    tdCodigo.className = "fw-semibold";
    tdCodigo.textContent = t.codigo;

    const tdNombre = document.createElement("td");
    tdNombre.textContent = t.nombre;

    const tdCapacidad = document.createElement("td");
    tdCapacidad.textContent = `${t.capacidad_maxima} pers.`;

    const tdTarifa = document.createElement("td");
    tdTarifa.textContent = Number(t.tarifa_base).toFixed(2);

    const tdDesc = document.createElement("td");
    tdDesc.textContent = t.descripcion;

    const tdAcciones = document.createElement("td");
    tdAcciones.className = "acciones-celda";

    // Botón PATCH rápido (disponible para ADMIN y OPERADOR)
    const btnPatch = document.createElement("button");
    btnPatch.type = "button";
    btnPatch.className = "btn btn-outline-warning btn-sm me-1";
    btnPatch.textContent = "Tarifa/Cap.";
    btnPatch.addEventListener("click", () => cambiarRapidoTipo(t));
    tdAcciones.append(btnPatch);

    // Botones PUT y DELETE solo visibles para ADMIN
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
  }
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
  document.querySelector("#btn-guardar-tipo").className = "btn btn-primary btn-sm w-100";
  document.querySelector("#btn-cancelar-edicion-tipo").classList.remove("d-none");
}

function resetFormularioTipo() {
  document.querySelector("#form-tipo").reset();
  document.querySelector("#tipo-id").value = "";
  document.querySelector("#titulo-form-tipo").textContent = "Registrar tipo de habitación";
  document.querySelector("#btn-guardar-tipo").textContent = "Guardar tipo de habitación";
  document.querySelector("#btn-guardar-tipo").className = "btn btn-success btn-sm w-100";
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

  const metodo = id ? "PUT" : "POST";
  const ruta = id ? `/tipos_habitacion/${id}` : "/tipos_habitacion";

  try {
    const res = await fetchApi(ruta, {
      method: metodo,
      body: JSON.stringify(cuerpo)
    });
    if (!res) return;

    if (res.ok) {
      resetFormularioTipo();
      await cargarTiposHabitacion();
      await cargarTiposHabitacionTabla();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      const detalle = Array.isArray(res.datos.errores)
        ? `${res.datos.mensaje}: ${res.datos.errores.join(" | ")}`
        : res.datos.mensaje;
      mostrarAlerta(res.status, detalle, "danger");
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

  const cuerpo = {
    tarifa_base: Number(nuevaTarifaStr),
    capacidad_maxima: Number(nuevaCapStr)
  };

  try {
    const res = await fetchApi(`/tipos_habitacion/${t.id}`, {
      method: "PATCH",
      body: JSON.stringify(cuerpo)
    });
    if (!res) return;

    if (res.ok) {
      await cargarTiposHabitacion();
      await cargarTiposHabitacionTabla();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      const detalle = Array.isArray(res.datos.errores)
        ? `${res.datos.mensaje}: ${res.datos.errores.join(" | ")}`
        : res.datos.mensaje;
      mostrarAlerta(res.status, detalle, "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al actualizar tipo de habitación", "danger");
  }
}

async function eliminarTipoHabitacion(t) {
  if (!confirm(`¿Seguro que deseas eliminar lógicamente el tipo ${t.codigo} (${t.nombre})?`)) {
    return;
  }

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

// --------------------- Navegación de Pestañas y Eventos ---------------------

document.querySelectorAll("#menu-pestanas .nav-link").forEach((boton) => {
  boton.addEventListener("click", () => {
    document.querySelectorAll("#menu-pestanas .nav-link").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".panel-tab").forEach((p) => p.classList.add("d-none"));

    boton.classList.add("active");
    document.querySelector(`#${boton.dataset.tab}`).classList.remove("d-none");
  });
});

document.querySelector("#form-login").addEventListener("submit", iniciarSesion);
document.querySelector("#btn-logout").addEventListener("click", () => cerrarSesion("Sesión cerrada correctamente."));
document.querySelector("#form-habitacion").addEventListener("submit", guardarHabitacion);
document.querySelector("#btn-cancelar-edicion").addEventListener("click", resetFormularioHabitacion);

document.querySelector("#btn-buscar-hab").addEventListener("click", () => {
  busquedaActual = document.querySelector("#buscar-hab").value.trim();
  paginaActual = 1;
  cargarHabitaciones();
});

document.querySelector("#btn-limpiar-hab").addEventListener("click", () => {
  document.querySelector("#buscar-hab").value = "";
  busquedaActual = "";
  paginaActual = 1;
  cargarHabitaciones();
});

document.querySelector("#btn-anterior-hab").addEventListener("click", () => {
  if (paginaActual > 1) {
    paginaActual--;
    cargarHabitaciones();
  }
});

document.querySelector("#btn-siguiente-hab").addEventListener("click", () => {
  if (paginaActual < totalPaginas) {
    paginaActual++;
    cargarHabitaciones();
  }
});

document.querySelector("#form-tipo").addEventListener("submit", guardarTipoHabitacion);
document.querySelector("#btn-cancelar-edicion-tipo").addEventListener("click", resetFormularioTipo);

document.querySelector("#btn-buscar-tipo").addEventListener("click", () => {
  busquedaActualTipos = document.querySelector("#buscar-tipo").value.trim();
  paginaActualTipos = 1;
  cargarTiposHabitacionTabla();
});

document.querySelector("#btn-limpiar-tipo").addEventListener("click", () => {
  document.querySelector("#buscar-tipo").value = "";
  busquedaActualTipos = "";
  paginaActualTipos = 1;
  cargarTiposHabitacionTabla();
});

document.querySelector("#btn-anterior-tipo").addEventListener("click", () => {
  if (paginaActualTipos > 1) {
    paginaActualTipos--;
    cargarTiposHabitacionTabla();
  }
});

document.querySelector("#btn-siguiente-tipo").addEventListener("click", () => {
  if (paginaActualTipos < totalPaginasTipos) {
    paginaActualTipos++;
    cargarTiposHabitacionTabla();
  }
});

// Inicializar según si ya existe sesión guardada
if (sessionStorage.getItem("token")) {
  mostrarPanel();
}

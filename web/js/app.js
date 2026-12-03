// ============================================================================
// Página Web de Pruebas Base — Hotel Punta Azul (Grupo 04)
// Consume la API REST con fetch, JSON y autenticación JWT en sessionStorage.
// ============================================================================

const API_BASE = "http://localhost:3000/api/v1";
const LIMITE_POR_PAGINA = 5;

let paginaActual = 1;
let totalPaginas = 1;
let busquedaActual = "";

let paginaServicios = 1;
let totalPaginasServicios = 1;
let busquedaServicios = "";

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
  const bloqueFormCli = document.querySelector("#bloque-form-cliente");
  const bloqueTablaCli = document.querySelector("#bloque-tabla-clientes");

  const bloqueFormSrv = document.querySelector("#bloque-form-servicio");
  const bloqueTablaSrv = document.querySelector("#bloque-tabla-servicios");

  const bloqueFormTipo = document.querySelector("#bloque-form-tipo");
  const bloqueTablaTipos = document.querySelector("#bloque-tabla-tipos");

  if (esAdmin()) {
    bloqueForm.classList.remove("d-none");
    bloqueTabla.className = "col-lg-8";

    if (bloqueFormCli && bloqueTablaCli) {
      bloqueFormCli.classList.remove("d-none");
      bloqueTablaCli.className = "col-lg-8";
    }
  } else {
    bloqueForm.classList.add("d-none");
    bloqueTabla.className = "col-12";
    if (bloqueFormCli && bloqueTablaCli) {
      bloqueFormCli.classList.add("d-none");
      bloqueTablaCli.className = "col-12";
    }


    bloqueFormSrv.classList.remove("d-none");
    bloqueTablaSrv.className = "col-lg-8";

    bloqueFormTipo.classList.remove("d-none");
    bloqueTablaTipos.className = "col-lg-8";
  } else {
    bloqueForm.classList.add("d-none");
    bloqueTabla.className = "col-12";

    bloqueFormSrv.classList.add("d-none");
    bloqueTablaSrv.className = "col-12";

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

  await cargarResumenClientes();
  await cargarClientes();


  await cargarResumenServicios();
  await cargarServicios();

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

// --------------------- CRUD Servicios (Joseph Daniel Cuito Mendoza) ---------------------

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
        null,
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
    td.className = "text-center text-body-secondary py-3";
    td.textContent = "No se encontraron servicios.";
    tr.append(td);
    tbody.append(tr);
    return;
  }

  for (const s of servicios) {
    const tr = document.createElement("tr");

    const tdCod = document.createElement("td");
    tdCod.className = "fw-semibold";
    tdCod.textContent = s.codigo;

    const tdNom = document.createElement("td");
    tdNom.textContent = s.nombre;

    const tdCat = document.createElement("td");
    tdCat.textContent = s.categoria;

    const tdPrecio = document.createElement("td");
    tdPrecio.textContent = Number(s.precio).toFixed(2);

    const tdHorario = document.createElement("td");
    tdHorario.textContent = s.horario;

    const tdAcciones = document.createElement("td");
    tdAcciones.className = "acciones-celda";

    // Botón PATCH rápido (disponible para ADMIN y OPERADOR)
    const btnPatch = document.createElement("button");
    btnPatch.type = "button";
    btnPatch.className = "btn btn-outline-warning btn-sm me-1";
    btnPatch.textContent = "Precio/Horario";
    btnPatch.addEventListener("click", () => cambiarRapidoServicio(s));
    tdAcciones.append(btnPatch);

    // Botones PUT y DELETE solo visibles para ADMIN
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
  }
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
  document.querySelector("#btn-guardar-srv").className = "btn btn-primary btn-sm w-100";
  document.querySelector("#btn-cancelar-edicion-srv").classList.remove("d-none");
}

function resetFormularioServicio() {
  document.querySelector("#form-servicio").reset();
  document.querySelector("#srv-id").value = "";
  document.querySelector("#titulo-form-srv").textContent = "Registrar servicio";
  document.querySelector("#btn-guardar-srv").textContent = "Guardar servicio";
  document.querySelector("#btn-guardar-srv").className = "btn btn-success btn-sm w-100";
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

  const metodo = id ? "PUT" : "POST";
  const ruta = id ? `/servicios/${id}` : "/servicios";

  try {
    const res = await fetchApi(ruta, {
      method: metodo,
      body: JSON.stringify(cuerpo)
    });
    if (!res) return;

    if (res.ok) {
      resetFormularioServicio();
      await cargarResumenServicios();
      await cargarServicios();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      const detalle = Array.isArray(res.datos.errores)
        ? `${res.datos.mensaje}: ${res.datos.errores.join(" | ")}`
        : res.datos.mensaje;
      mostrarAlerta(res.status, detalle, "danger");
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

  const cuerpo = {
    precio: Number(nuevoPrecioStr),
    horario: nuevoHorario.trim()
  };

  try {
    const res = await fetchApi(`/servicios/${s.id}`, {
      method: "PATCH",
      body: JSON.stringify(cuerpo)
    });
    if (!res) return;

    if (res.ok) {
      await cargarResumenServicios();
      await cargarServicios();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      const detalle = Array.isArray(res.datos.errores)
        ? `${res.datos.mensaje}: ${res.datos.errores.join(" | ")}`
        : res.datos.mensaje;
      mostrarAlerta(res.status, detalle, "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al actualizar servicio", "danger");
  }
}

async function eliminarServicio(s) {
  if (!confirm(`¿Seguro que deseas eliminar lógicamente el servicio ${s.codigo} (${s.nombre})?`)) {
    return;
  }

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
    ocultarAlerta();
    document.querySelectorAll("#menu-pestanas .nav-link").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".panel-tab").forEach((p) => p.classList.add("d-none"));

    boton.classList.add("active");
    document.querySelector(`#${boton.dataset.tab}`).classList.remove("d-none");
  });
});

document.querySelector("#form-login").addEventListener("submit", iniciarSesion);
document.querySelector("#btn-logout").addEventListener("click", () => cerrarSesion("Sesión cerrada correctamente."));

// Habitaciones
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


// --------------------- Recurso Clientes (Ricardo Jesús Vargas Muñoz) ---------------------

let paginaActualCli = 1;
let totalPaginasCli = 1;
let busquedaActualCli = "";

async function cargarResumenClientes() {
  const select = document.querySelector("#cli-resumen-select");
  if (!select) return;
  try {
    const res = await fetchApi("/clientes/resumen");
    if (!res || !res.ok) return;
    select.innerHTML = `<option value="">Resumen rápido (${res.datos.datos.length} clientes)...</option>`;
    for (const c of res.datos.datos) {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = `${c.documento} — ${c.apellidos}, ${c.nombres}`;
      select.appendChild(opt);
    }
  } catch (error) {
    console.error("Error al cargar resumen de clientes:", error);
  }
}

async function cargarClientes() {
  const tbody = document.querySelector("#tabla-clientes tbody");
  if (!tbody) return;

  const params = new URLSearchParams({
    pagina: String(paginaActualCli),
    limite: String(LIMITE_POR_PAGINA)
  });
  if (busquedaActualCli) params.set("buscar", busquedaActualCli);

  try {
    const res = await fetchApi(`/clientes?${params.toString()}`);
    if (!res) return;

    if (!res.ok) {
      mostrarAlerta(res.status, res.datos.mensaje || "Error al cargar clientes", "danger");
      return;
    }

    const { pagina, total, totalPaginas: totPags, datos } = res.datos;
    paginaActualCli = pagina;
    totalPaginasCli = totPags;

    document.querySelector("#badge-total-cli").textContent = `${total} registros`;
    document.querySelector("#info-pagina-cli").textContent = `Página ${pagina} de ${totPags}`;
    document.querySelector("#btn-anterior-cli").disabled = pagina <= 1;
    document.querySelector("#btn-siguiente-cli").disabled = pagina >= totPags;

    tbody.innerHTML = "";
    if (datos.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 6;
      td.className = "text-center text-body-secondary";
      td.textContent = "No se encontraron clientes.";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    for (const c of datos) {
      const tr = document.createElement("tr");

      const tdDoc = document.createElement("td");
      tdDoc.textContent = c.documento;
      tr.appendChild(tdDoc);

      const tdNombre = document.createElement("td");
      tdNombre.textContent = `${c.apellidos}, ${c.nombres}`;
      tr.appendChild(tdNombre);

      const tdTel = document.createElement("td");
      tdTel.textContent = c.telefono;
      tr.appendChild(tdTel);

      const tdCorreo = document.createElement("td");
      tdCorreo.textContent = c.correo;
      tr.appendChild(tdCorreo);

      const tdNac = document.createElement("td");
      tdNac.textContent = c.nacionalidad;
      tr.appendChild(tdNac);

      const tdAcc = document.createElement("td");
      tdAcc.className = "d-flex gap-1";

      if (esAdmin()) {
        const btnEditar = document.createElement("button");
        btnEditar.type = "button";
        btnEditar.className = "btn btn-outline-primary btn-sm";
        btnEditar.textContent = "Editar";
        btnEditar.addEventListener("click", () => cargarClienteEnFormulario(c));
        tdAcc.appendChild(btnEditar);
      }

      const btnRapido = document.createElement("button");
      btnRapido.type = "button";
      btnRapido.className = "btn btn-outline-warning btn-sm";
      btnRapido.textContent = "Rápido";
      btnRapido.addEventListener("click", () => cambiarRapidoCliente(c));
      tdAcc.appendChild(btnRapido);

      if (esAdmin()) {
        const btnEliminar = document.createElement("button");
        btnEliminar.type = "button";
        btnEliminar.className = "btn btn-outline-danger btn-sm";
        btnEliminar.textContent = "Eliminar";
        btnEliminar.addEventListener("click", () => eliminarCliente(c));
        tdAcc.appendChild(btnEliminar);
      }

      tr.appendChild(tdAcc);
      tbody.appendChild(tr);
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al listar clientes", "danger");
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

  document.querySelector("#titulo-form-cli").textContent = `Editando cliente (${c.documento})`;
  document.querySelector("#btn-guardar-cli").textContent = "Actualizar cliente";
  document.querySelector("#btn-cancelar-cli").classList.remove("d-none");
}

function resetFormularioCliente() {
  document.querySelector("#form-cliente").reset();
  document.querySelector("#cli-id").value = "";
  document.querySelector("#titulo-form-cli").textContent = "Registrar cliente";
  document.querySelector("#btn-guardar-cli").textContent = "Guardar cliente";
  document.querySelector("#btn-cancelar-cli").classList.add("d-none");
}

async function guardarCliente(evento) {
  evento.preventDefault();
  ocultarAlerta();

  const id = document.querySelector("#cli-id").value;
  const cuerpo = {
    documento: document.querySelector("#cli-documento").value,
    nombres: document.querySelector("#cli-nombres").value,
    apellidos: document.querySelector("#cli-apellidos").value,
    telefono: document.querySelector("#cli-telefono").value,
    correo: document.querySelector("#cli-correo").value,
    nacionalidad: document.querySelector("#cli-nacionalidad").value
  };

  const ruta = id ? `/clientes/${id}` : "/clientes";
  const metodo = id ? "PUT" : "POST";

  try {
    const res = await fetchApi(ruta, {
      method: metodo,
      body: JSON.stringify(cuerpo)
    });
    if (!res) return;

    if (res.ok) {
      resetFormularioCliente();
      await cargarResumenClientes();
      await cargarClientes();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      const detalle = Array.isArray(res.datos.errores)
        ? `${res.datos.mensaje}: ${res.datos.errores.join(" | ")}`
        : res.datos.mensaje;
      mostrarAlerta(res.status, detalle, "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al guardar cliente", "danger");
  }
}

async function cambiarRapidoCliente(c) {
  const nuevoTelefono = prompt(
    `Cambio rápido (PATCH) para ${c.nombres} ${c.apellidos}.\nNuevo teléfono:`,
    c.telefono
  );
  if (nuevoTelefono === null) return;

  const nuevoCorreo = prompt(
    `Nuevo correo para ${c.nombres} ${c.apellidos}:`,
    c.correo
  );
  if (nuevoCorreo === null) return;

  try {
    const res = await fetchApi(`/clientes/${c.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        telefono: nuevoTelefono.trim(),
        correo: nuevoCorreo.trim()
      })
    });
    if (!res) return;

    if (res.ok) {
      await cargarClientes();
      mostrarAlerta(res.status, res.datos.mensaje, "success");
    } else {
      const detalle = Array.isArray(res.datos.errores)
        ? `${res.datos.mensaje}: ${res.datos.errores.join(" | ")}`
        : res.datos.mensaje;
      mostrarAlerta(res.status, detalle, "danger");
    }
  } catch (error) {
    console.error(error);
    mostrarAlerta(null, "Error de conexión al actualizar cliente", "danger");
  }
}

async function eliminarCliente(c) {
  if (!confirm(`¿Seguro que deseas eliminar lógicamente al cliente ${c.nombres} ${c.apellidos}?`)) {
    return;
  }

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

document.querySelector("#form-cliente")?.addEventListener("submit", guardarCliente);
document.querySelector("#btn-cancelar-cli")?.addEventListener("click", resetFormularioCliente);

document.querySelector("#btn-buscar-cli")?.addEventListener("click", () => {
  busquedaActualCli = document.querySelector("#buscar-cli").value.trim();
  paginaActualCli = 1;
  cargarClientes();
});

document.querySelector("#btn-limpiar-cli")?.addEventListener("click", () => {
  document.querySelector("#buscar-cli").value = "";
  busquedaActualCli = "";
  paginaActualCli = 1;
  cargarClientes();
});

document.querySelector("#btn-anterior-cli")?.addEventListener("click", () => {
  if (paginaActualCli > 1) {
    paginaActualCli--;
    cargarClientes();
  }
});

document.querySelector("#btn-siguiente-cli")?.addEventListener("click", () => {
  if (paginaActualCli < totalPaginasCli) {
    paginaActualCli++;
    cargarClientes();

// Servicios
document.querySelector("#form-servicio").addEventListener("submit", guardarServicio);
document.querySelector("#btn-cancelar-edicion-srv").addEventListener("click", resetFormularioServicio);
document.querySelector("#btn-ver-srv").addEventListener("click", verDetalleServicio);

document.querySelector("#btn-buscar-srv").addEventListener("click", () => {
  busquedaServicios = document.querySelector("#buscar-srv").value.trim();
  paginaServicios = 1;
  cargarServicios();
});

document.querySelector("#btn-limpiar-srv").addEventListener("click", () => {
  document.querySelector("#buscar-srv").value = "";
  busquedaServicios = "";
  paginaServicios = 1;
  cargarServicios();
});

document.querySelector("#btn-anterior-srv").addEventListener("click", () => {
  if (paginaServicios > 1) {
    paginaServicios--;
    cargarServicios();
  }
});

document.querySelector("#btn-siguiente-srv").addEventListener("click", () => {
  if (paginaServicios < totalPaginasServicios) {
    paginaServicios++;
    cargarServicios();
  }
});

// Tipos de habitación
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
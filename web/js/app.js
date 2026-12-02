// ============================================================================
// Página Web de Pruebas Base — Hotel Punta Azul (Grupo 04)
// Consume la API REST con fetch, JSON y autenticación JWT en sessionStorage.
// ============================================================================

const API_BASE = "http://localhost:3000/api/v1";
const LIMITE_POR_PAGINA = 5;

let paginaActual = 1;
let totalPaginas = 1;
let busquedaActual = "";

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
  const select = document.querySelector("#hab-tipo");
  select.innerHTML = "";
  for (const tipo of lista) {
    const opt = document.createElement("option");
    opt.value = tipo.id;
    opt.textContent = `${tipo.codigo ? tipo.codigo + " - " : ""}${tipo.nombre}`;
    select.append(opt);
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
  }
});

// Inicializar según si ya existe sesión guardada
if (sessionStorage.getItem("token")) {
  mostrarPanel();
}

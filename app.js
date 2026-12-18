const API_BASE = window.location.protocol === "file:" ? "http://127.0.0.1:8000" : "";

const currencyFormatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("es-MX", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const state = {
  movimientos: [],
  editingId: null,
  pendingDelete: null,
  filters: {
    buscar: "",
    tipo: "",
    categoria: "",
  },
};

const els = {
  countPill: document.getElementById("movimientos-count"),
  globalError: document.getElementById("global-error"),
  globalErrorText: document.getElementById("global-error-text"),
  retryBtn: document.getElementById("retry-btn"),

  saldoActual: document.getElementById("saldo-actual"),
  saldoNota: document.getElementById("saldo-nota"),
  totalIngresos: document.getElementById("total-ingresos"),
  totalGastos: document.getElementById("total-gastos"),

  formHeading: document.getElementById("form-heading"),
  formSubtitle: document.getElementById("form-subtitle"),
  form: document.getElementById("movimiento-form"),
  idInput: document.getElementById("movimiento-id"),
  categoriaInput: document.getElementById("categoria"),
  descripcionInput: document.getElementById("descripcion"),
  montoInput: document.getElementById("monto"),
  fechaInput: document.getElementById("fecha"),
  formFeedback: document.getElementById("form-feedback"),
  submitBtn: document.getElementById("submit-btn"),
  cancelEditBtn: document.getElementById("cancel-edit-btn"),

  filtroBuscar: document.getElementById("filtro-buscar"),
  filtroTipo: document.getElementById("filtro-tipo"),
  filtroCategoria: document.getElementById("filtro-categoria"),

  loadingState: document.getElementById("loading-state"),
  emptyState: document.getElementById("empty-state"),
  emptyTitle: document.getElementById("empty-title"),
  emptySubtitle: document.getElementById("empty-subtitle"),
  tableWrap: document.getElementById("table-wrap"),
  tbody: document.getElementById("movimientos-tbody"),

  deleteDialog: document.getElementById("delete-dialog"),
  dialogMessage: document.getElementById("dialog-message"),
  dialogCancelBtn: document.getElementById("dialog-cancel-btn"),
  dialogConfirmBtn: document.getElementById("dialog-confirm-btn"),
};

function getTodayIso() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatMoney(amount) {
  return currencyFormatter.format(Number(amount) || 0);
}

function formatDate(isoDate) {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return dateFormatter.format(parsed);
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Error ${response.status}`;
    try {
      const errorData = await response.json();
      if (typeof errorData.detail === "string") {
        message = errorData.detail;
      } else if (Array.isArray(errorData.detail) && errorData.detail[0]?.msg) {
        message = errorData.detail[0].msg;
      }
    } catch {
      // Mantener mensaje por defecto si la respuesta no es JSON
    }
    throw new Error(message);
  }

  return response.json();
}

function showGlobalError(message) {
  els.globalErrorText.textContent = message;
  els.globalError.hidden = false;
}

function hideGlobalError() {
  els.globalError.hidden = true;
}

function showFormFeedback(message, variant = "error") {
  els.formFeedback.textContent = message;
  els.formFeedback.className = `form-feedback form-feedback--${variant}`;
  els.formFeedback.hidden = false;
}

function clearFormFeedback() {
  els.formFeedback.hidden = true;
  els.formFeedback.textContent = "";
}

function renderResumen(resumen) {
  const saldo = Number(resumen.saldo_actual) || 0;
  els.saldoActual.textContent = formatMoney(saldo);
  els.saldoActual.classList.remove("summary-value--income", "summary-value--expense");
  if (saldo > 0) {
    els.saldoActual.classList.add("summary-value--income");
    els.saldoNota.textContent = "Balance positivo";
  } else if (saldo < 0) {
    els.saldoActual.classList.add("summary-value--expense");
    els.saldoNota.textContent = "Gastos superiores a ingresos";
  } else {
    els.saldoNota.textContent = "Balance neutro acumulado";
  }

  els.totalIngresos.textContent = formatMoney(resumen.total_ingresos);
  els.totalGastos.textContent = formatMoney(resumen.total_gastos);

  const count = Number(resumen.total_movimientos) || 0;
  els.countPill.textContent = count === 1 ? "1 movimiento" : `${count} movimientos`;
}

function updateCategoryFilterOptions(movimientos) {
  const previousValue = els.filtroCategoria.value;
  const uniqueCategories = Array.from(
    new Set(movimientos.map((item) => item.categoria.trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, "es"));

  els.filtroCategoria.innerHTML = "";
  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = "Todas las categorías";
  els.filtroCategoria.appendChild(defaultOption);

  uniqueCategories.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    els.filtroCategoria.appendChild(option);
  });

  if (uniqueCategories.includes(previousValue)) {
    els.filtroCategoria.value = previousValue;
  } else {
    els.filtroCategoria.value = "";
    state.filters.categoria = "";
  }
}

function getFilteredMovimientos() {
  const query = state.filters.buscar.trim().toLowerCase();
  const tipo = state.filters.tipo;
  const categoria = state.filters.categoria.toLowerCase();

  return state.movimientos.filter((item) => {
    if (tipo && item.tipo !== tipo) return false;
    if (categoria && item.categoria.toLowerCase() !== categoria) return false;
    if (query) {
      const matchesDesc = item.descripcion.toLowerCase().includes(query);
      const matchesCat = item.categoria.toLowerCase().includes(query);
      if (!matchesDesc && !matchesCat) return false;
    }
    return true;
  });
}

function renderMovimientos() {
  const filtered = getFilteredMovimientos();
  els.loadingState.hidden = true;
  els.tbody.innerHTML = "";

  if (filtered.length === 0) {
    els.tableWrap.hidden = true;
    els.emptyState.hidden = false;

    const hasFilters = Boolean(
      state.filters.buscar.trim() || state.filters.tipo || state.filters.categoria
    );
    if (state.movimientos.length > 0 && hasFilters) {
      els.emptyTitle.textContent = "No hay coincidencias con los filtros";
      els.emptySubtitle.textContent = "Prueba limpiando la búsqueda o seleccionando otro filtro.";
    } else {
      els.emptyTitle.textContent = "Aún no hay movimientos registrados";
      els.emptySubtitle.textContent =
        "Usa el formulario para agregar tu primer ingreso o gasto.";
    }
    return;
  }

  els.emptyState.hidden = true;
  els.tableWrap.hidden = false;

  const fragment = document.createDocumentFragment();

  filtered.forEach((item) => {
    const tr = document.createElement("tr");

    const tdFecha = document.createElement("td");
    tdFecha.className = "cell-date tabular-nums";
    tdFecha.dataset.label = "Fecha";
    tdFecha.textContent = formatDate(item.fecha);

    const tdDesc = document.createElement("td");
    tdDesc.className = "cell-description";
    tdDesc.dataset.label = "Descripción";
    tdDesc.textContent = item.descripcion;

    const tdTipo = document.createElement("td");
    tdTipo.dataset.label = "Tipo";
    const tipoBadge = document.createElement("span");
    tipoBadge.className = `badge badge--${item.tipo}`;
    tipoBadge.textContent = item.tipo === "ingreso" ? "Ingreso" : "Gasto";
    tdTipo.appendChild(tipoBadge);

    const tdCategoria = document.createElement("td");
    tdCategoria.dataset.label = "Categoría";
    const catBadge = document.createElement("span");
    catBadge.className = "badge badge--categoria";
    catBadge.textContent = item.categoria;
    tdCategoria.appendChild(catBadge);

    const tdMonto = document.createElement("td");
    tdMonto.className = `cell-amount cell-amount--${item.tipo} tabular-nums`;
    tdMonto.dataset.label = "Monto";
    const sign = item.tipo === "ingreso" ? "+" : "-";
    tdMonto.textContent = `${sign}${formatMoney(item.monto)}`;

    const tdActions = document.createElement("td");
    tdActions.className = "cell-actions";
    tdActions.dataset.label = "Acciones";

    const actionsWrap = document.createElement("div");
    actionsWrap.className = "row-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "action-btn";
    editBtn.textContent = "Editar";
    editBtn.addEventListener("click", () => startEditing(item));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "action-btn action-btn--delete";
    deleteBtn.textContent = "Eliminar";
    deleteBtn.addEventListener("click", () => openDeleteDialog(item));

    actionsWrap.append(editBtn, deleteBtn);
    tdActions.appendChild(actionsWrap);

    tr.append(tdFecha, tdDesc, tdTipo, tdCategoria, tdMonto, tdActions);
    fragment.appendChild(tr);
  });

  els.tbody.appendChild(fragment);
}

function setSelectedTipo(tipo) {
  const radio = els.form.querySelector(`input[name="tipo"][value="${tipo}"]`);
  if (radio) {
    radio.checked = true;
  }
}

function getSelectedTipo() {
  const checked = els.form.querySelector('input[name="tipo"]:checked');
  return checked ? checked.value : "gasto";
}

function startEditing(item) {
  state.editingId = item.id;
  els.idInput.value = String(item.id);
  setSelectedTipo(item.tipo);
  els.categoriaInput.value = item.categoria;
  els.descripcionInput.value = item.descripcion;
  els.montoInput.value = Number(item.monto).toFixed(2);
  els.fechaInput.value = item.fecha;

  els.formHeading.textContent = "Editar movimiento";
  els.formSubtitle.textContent = `Editando registro #${item.id}`;
  els.submitBtn.textContent = "Guardar cambios";
  els.cancelEditBtn.hidden = false;
  clearFormFeedback();

  els.descripcionInput.focus();
  els.form.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function resetForm() {
  state.editingId = null;
  els.form.reset();
  els.idInput.value = "";
  setSelectedTipo("gasto");
  els.fechaInput.value = getTodayIso();

  els.formHeading.textContent = "Nuevo movimiento";
  els.formSubtitle.textContent = "Registra un ingreso o un gasto";
  els.submitBtn.textContent = "Agregar movimiento";
  els.cancelEditBtn.hidden = true;
}

function openDeleteDialog(item) {
  state.pendingDelete = item;
  els.dialogMessage.textContent = `Vas a eliminar "${item.descripcion}" (${formatMoney(item.monto)}). Esta acción no se puede deshacer.`;
  if (typeof els.deleteDialog.showModal === "function") {
    els.deleteDialog.showModal();
  } else if (window.confirm(els.dialogMessage.textContent)) {
    confirmDelete();
  }
}

function closeDeleteDialog() {
  state.pendingDelete = null;
  if (els.deleteDialog.open) {
    els.deleteDialog.close();
  }
}

async function confirmDelete() {
  if (!state.pendingDelete) return;
  const target = state.pendingDelete;
  els.dialogConfirmBtn.disabled = true;

  try {
    await apiRequest(`/api/movimientos/${target.id}`, { method: "DELETE" });
    if (state.editingId === target.id) {
      resetForm();
    }
    closeDeleteDialog();
    await loadDashboard();
    showFormFeedback("Movimiento eliminado correctamente.", "success");
  } catch (error) {
    closeDeleteDialog();
    showGlobalError(error.message || "Error al eliminar el movimiento.");
  } finally {
    els.dialogConfirmBtn.disabled = false;
  }
}

async function loadDashboard() {
  hideGlobalError();
  els.loadingState.hidden = false;
  els.emptyState.hidden = true;
  els.tableWrap.hidden = true;

  try {
    const [resumen, movimientos] = await Promise.all([
      apiRequest("/api/resumen"),
      apiRequest("/api/movimientos"),
    ]);
    state.movimientos = movimientos;
    renderResumen(resumen);
    updateCategoryFilterOptions(movimientos);
    renderMovimientos();
  } catch (error) {
    els.loadingState.hidden = true;
    showGlobalError(
      error.message || "Verifica que el servidor FastAPI esté ejecutándose en http://127.0.0.1:8000."
    );
  }
}

async function handleFormSubmit(event) {
  event.preventDefault();
  clearFormFeedback();

  const payload = {
    tipo: getSelectedTipo(),
    categoria: els.categoriaInput.value.trim(),
    descripcion: els.descripcionInput.value.trim(),
    monto: Number(els.montoInput.value),
    fecha: els.fechaInput.value,
  };

  if (!payload.categoria) {
    showFormFeedback("Ingresa una categoría.");
    els.categoriaInput.focus();
    return;
  }
  if (!payload.descripcion) {
    showFormFeedback("Ingresa una descripción.");
    els.descripcionInput.focus();
    return;
  }
  if (!Number.isFinite(payload.monto) || payload.monto <= 0) {
    showFormFeedback("Ingresa un monto válido mayor a 0.");
    els.montoInput.focus();
    return;
  }
  if (!payload.fecha) {
    showFormFeedback("Selecciona una fecha.");
    els.fechaInput.focus();
    return;
  }

  els.submitBtn.disabled = true;
  const isEditing = state.editingId !== null;

  try {
    if (isEditing) {
      await apiRequest(`/api/movimientos/${state.editingId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    } else {
      await apiRequest("/api/movimientos", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    }

    resetForm();
    await loadDashboard();
    showFormFeedback(
      isEditing ? "Movimiento actualizado correctamente." : "Movimiento registrado correctamente.",
      "success"
    );
  } catch (error) {
    showFormFeedback(error.message || "No se pudo guardar el movimiento.", "error");
  } finally {
    els.submitBtn.disabled = false;
  }
}

function initEvents() {
  els.form.addEventListener("submit", handleFormSubmit);
  els.cancelEditBtn.addEventListener("click", () => {
    resetForm();
    clearFormFeedback();
  });

  els.retryBtn.addEventListener("click", loadDashboard);

  els.filtroBuscar.addEventListener("input", (event) => {
    state.filters.buscar = event.target.value;
    renderMovimientos();
  });

  els.filtroTipo.addEventListener("change", (event) => {
    state.filters.tipo = event.target.value;
    renderMovimientos();
  });

  els.filtroCategoria.addEventListener("change", (event) => {
    state.filters.categoria = event.target.value;
    renderMovimientos();
  });

  els.dialogCancelBtn.addEventListener("click", closeDeleteDialog);
  els.dialogConfirmBtn.addEventListener("click", confirmDelete);
  els.deleteDialog.addEventListener("cancel", () => {
    state.pendingDelete = null;
  });
}

document.addEventListener("DOMContentLoaded", () => {
  els.fechaInput.value = getTodayIso();
  initEvents();
  loadDashboard();
});

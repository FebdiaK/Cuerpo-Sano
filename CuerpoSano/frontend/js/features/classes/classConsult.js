import { ClassAPI } from "../../api/classes.js";
import { MembersAPI } from "../../api/members.js";

function refreshIcons(container = document) {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons({ root: container });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const btnSearch = document.getElementById("btnSearch");
    const inputId = document.getElementById("classId");
    const classDataDiv = document.getElementById("classData");

    let currentClass = null;

    function formatDateTime(dateString) {
        if (!dateString) return "-";
        const date = new Date(dateString);
        if (isNaN(date)) return "-";
        return date.toLocaleString("es-AR", {
            day: "2-digit", month: "2-digit", year: "numeric",
            hour: "2-digit", minute: "2-digit"
        });
    }

    function toLocalISOString(fecha, hora) {
        return `${fecha}T${hora}:00`;
    }

    function redondearHora30Minutos(date) {
        const ms = 1000 * 60 * 30;
        return new Date(Math.round(date.getTime() / ms) * ms);
    }

    btnSearch.addEventListener("click", async () => {
        const id = parseInt(inputId.value.trim());
        if (!id || isNaN(id)) {
            showAlert("Ingrese un ID válido.", "warning", "Dato inválido");
            return;
        }

        try {
            const clase = await ClassAPI.getById(id);
            if (!clase) return showAlert("Clase no encontrada. Ingrese un ID correcto.", "warning", "Clase no encontrada");
            displayClass(clase);
        } catch (error) {
            console.error(error);
            showError("No se pudo obtener la clase: " + error.message);
        }
    });

    function displayClass(clase) {
        currentClass = clase;
        classDataDiv.classList.remove("hidden");

        classDataDiv.innerHTML = `
            <h3>Información de la Clase: ${clase.nombre || "-"}</h3>

            <section class="class-section class-info">
                <div class="class-section-header">
                    <h4 style="display:inline-flex;align-items:center;gap:6px;margin:0;">
                        <i data-lucide="clipboard-list" class="icon-inline"></i>
                        <span>Detalles de la Clase</span>
                    </h4>
                    <button id="btnEditClass" type="button" class="btn-edit">
                        <i data-lucide="pencil" class="icon-inline"></i>
                        <span>Editar</span>
                    </button>
                </div>
                <p><strong>ID:</strong> ${clase.id}</p>
                <p><strong>Nombre:</strong> ${clase.nombre || "-"}</p>
                <p><strong>Hora Inicio:</strong> ${formatDateTime(clase.horaInicio)}</p>
                <p><strong>Hora Fin:</strong> ${formatDateTime(clase.horaFin)}</p>
                <p><strong>Cupo:</strong> ${clase.cupo}</p>
                <p><strong>Fecha Creación:</strong> ${formatDateTime(clase.fechaCreacion)}</p>
            </section>

            <section class="class-section activity-info">
                <h4 style="display:inline-flex;align-items:center;gap:6px;">
                    <i data-lucide="activity" class="icon-inline"></i>
                    <span>Actividad</span>
                </h4>
                <p><strong>ID:</strong> ${clase.actividadId}</p>
                <p><strong>Nombre:</strong> ${clase.actividadNombre || "-"}</p>
            </section>

            <section class="class-section trainer-info">
                <h4 style="display:inline-flex;align-items:center;gap:6px;">
                    <i data-lucide="dumbbell" class="icon-inline"></i>
                    <span>Entrenador</span>
                </h4>
                <p><strong>ID:</strong> ${clase.entrenadorId || "-"}</p>
                <p><strong>Nombre:</strong> ${clase.entrenadorNombre || "No asignado"}</p>
            </section>

            <section class="class-section inscritos-info">
                <div class="class-section-header" style="flex-wrap:wrap;gap:10px;">
                    <h4 style="display:inline-flex;align-items:center;gap:6px;margin:0;">
                        <i data-lucide="users" class="icon-inline"></i>
                        <span>Inscriptos</span>
                    </h4>
                    <div style="display:flex;flex-wrap:wrap;gap:8px;">
                        <button id="btnEnrollMember" type="button" class="btn-edit">
                            <i data-lucide="user-plus" class="icon-inline"></i>
                            <span>Inscribir Miembro</span>
                        </button>
                        <button id="btnUnenrollMember" type="button" class="btn-delete">
                            <i data-lucide="user-minus" class="icon-inline"></i>
                            <span>Desinscribir Miembro</span>
                        </button>
                    </div>
                </div>
                <p><strong>Total inscritos:</strong> ${clase.inscriptosCount}</p>
            </section>
        `;

        refreshIcons(classDataDiv);

        document.getElementById("btnEditClass").addEventListener("click", () => {
            showEditClassModal(clase);
        });

        document.getElementById("btnEnrollMember").addEventListener("click", () => {
            if (currentClass.inscriptosCount >= currentClass.cupo) {
                showAlert("El cupo de esta clase ya está completo.", "warning", "Clase llena");
                return;
            }
            showEnrollModal();
        });

        document.getElementById("btnUnenrollMember").addEventListener("click", async () => {
            try {
                const inscriptos = await ClassAPI.getMiembros(currentClass.id);

                if (!inscriptos.length) {
                    showAlert("No hay miembros inscriptos en esta clase.", "info", "Sin inscriptos");
                    return;
                }

                const optionsHTML = inscriptos.map(m => `
                    <div class="miembro-opcion" data-id="${m.id}"
                         style="display:flex;justify-content:space-between;
                                align-items:center;padding:10px 14px;
                                border:1px solid #cbd5e1;border-radius:8px;
                                margin-bottom:6px;cursor:pointer;
                                background:#ffffff;transition:0.2s;">
                        <span style="font-weight:600;color:#1e293b;">${m.nombre}</span>
                        <span style="color:#475569;">DNI: ${m.dni}</span>
                    </div>
                `).join("");

                Swal.fire({
                    title: "Desinscribir Miembro",
                    html: `
                        <div id="listaDesinscribir" style="max-height:300px;overflow-y:auto;">
                            ${optionsHTML}
                        </div>
                    `,
                    showCancelButton: true,
                    showConfirmButton: false,
                    cancelButtonText: "Cancelar",
                    background: "#f8fafc",
                    color: "#1e293b",
                    width: "410px",
                    didOpen: (popup) => {
                        const titleEl = popup.querySelector(".swal2-title");
                        if (titleEl && !titleEl.querySelector("[data-lucide]")) {
                            titleEl.insertAdjacentHTML(
                                "afterbegin",
                                `<i data-lucide="user-minus" class="icon-inline" style="margin-right:8px;vertical-align:middle;"></i>`
                            );
                            refreshIcons(titleEl);
                        }

                        document.querySelectorAll(".miembro-opcion").forEach(div => {
                            div.addEventListener("click", async () => {
                                const memberId = parseInt(div.dataset.id);

                                const confirm = await Swal.fire({
                                    title: "¿Desinscribir miembro?",
                                    text: "Esta acción eliminará la inscripción del miembro en esta clase.",
                                    icon: "warning",
                                    showCancelButton: true,
                                    confirmButtonText: "Sí, desinscribir",
                                    cancelButtonText: "Cancelar",
                                    confirmButtonColor: "#d32f2f",
                                    cancelButtonColor: "#94a3b8",
                                });

                                if (confirm.isConfirmed) {
                                    try {
                                        await ClassAPI.desinscribirMiembro(currentClass.id, memberId);
                                        currentClass.inscriptosCount--;
                                        displayClass(currentClass);
                                        Swal.close();
                                        showSuccess("Miembro desinscripto correctamente.");
                                    } catch (err) {
                                        console.error(err);
                                        showError("Error al desinscribir miembro.");
                                    }
                                }
                            });
                            div.addEventListener("mouseenter", () => div.style.background = "#fee2e2");
                            div.addEventListener("mouseleave", () => div.style.background = "#ffffff");
                        });
                    }
                });
            } catch (err) {
                console.error(err);
                showError("Error al obtener miembros inscriptos.");
            }
        });
    }

    // ====== MODAL: EDITAR CLASE ======
    function showEditClassModal(clase) {
        const inicio = new Date(clase.horaInicio);
        const fin = new Date(clase.horaFin);
        const hoy = new Date().toISOString().split("T")[0];
        const inicioRedondeado = redondearHora30Minutos(inicio);
        const finRedondeado = redondearHora30Minutos(fin);

        Swal.fire({
            title: "Editar Clase",
            html: `
                <div style="display:flex !important;flex-direction:column;gap:16px;margin-top:8px;padding:10px 6px;">
                    <div>
                        <label style="display:block;font-weight:600;margin-bottom:6px;color:#1e293b;font-size:0.95rem;">Nombre de la clase</label>
                        <input id="swal-nombre" class="swal2-input"
                               placeholder="Ej: Funcional Avanzado"
                               value="${clase.nombre || ""}"
                               pattern="[A-Za-z0-9ÁÉÍÓÚáéíóúÑñ\\s]+"
                               title="Solo letras y números"
                               style="width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.95rem;">
                    </div>

                    <div>
                        <label style="display:block;font-weight:600;margin-bottom:6px;color:#1e293b;font-size:0.95rem;">Fecha</label>
                        <input id="swal-fecha" type="date" class="swal2-input"
                               min="${hoy}"
                               value="${inicio.toISOString().split("T")[0]}"
                               style="width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.95rem;">
                    </div>

                    <div style="display:flex;gap:14px;">
                        <div style="flex:1;">
                            <label style="display:block;font-weight:600;margin-bottom:6px;color:#1e293b;font-size:0.95rem;">Hora inicio</label>
                            <input id="swal-horaInicio" type="time" class="swal2-input"
                                   min="07:00" max="21:00"
                                   step="1800"
                                   value="${inicioRedondeado.toTimeString().slice(0, 5)}"
                                   style="width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.95rem;">
                        </div>
                        <div style="flex:1;">
                            <label style="display:block;font-weight:600;margin-bottom:6px;color:#1e293b;font-size:0.95rem;">Hora fin</label>
                            <input id="swal-horaFin" type="time" class="swal2-input"
                                   min="07:00" max="21:00"
                                   step="1800"
                                   value="${finRedondeado.toTimeString().slice(0, 5)}"
                                   style="width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.95rem;">
                        </div>
                    </div>

                    <div>
                        <label style="display:block;font-weight:600;margin-bottom:6px;color:#1e293b;font-size:0.95rem;">Cupo máximo</label>
                        <input id="swal-cupo" type="number" class="swal2-input" min="1"
                               value="${clase.cupo || 1}"
                               style="width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.95rem;">
                    </div>
                </div>
            `,
            confirmButtonText: "Guardar cambios",
            cancelButtonText: "Cancelar",
            showCancelButton: true,
            confirmButtonColor: "#1976d2",
            cancelButtonColor: "#94a3b8",
            background: "#ffffff",
            color: "#1e293b",
            width: "410px",
            focusConfirm: false,

            didOpen: (popup) => {
                const titleEl = popup.querySelector(".swal2-title");
                if (titleEl && !titleEl.querySelector("[data-lucide]")) {
                    titleEl.insertAdjacentHTML(
                        "afterbegin",
                        `<i data-lucide="pencil" class="icon-inline" style="margin-right:8px;vertical-align:middle;"></i>`
                    );
                    refreshIcons(titleEl);
                }

                const confirmBtn = popup.querySelector(".swal2-confirm");
                if (confirmBtn && !confirmBtn.querySelector("[data-lucide]")) {
                    confirmBtn.insertAdjacentHTML(
                        "afterbegin",
                        `<i data-lucide="save" class="icon-inline" style="margin-right:6px;"></i>`
                    );
                    refreshIcons(confirmBtn);
                }

                const nombreInput = document.getElementById("swal-nombre");
                const horaInicioInput = document.getElementById("swal-horaInicio");
                const horaFinInput = document.getElementById("swal-horaFin");

                nombreInput.addEventListener("input", () => {
                    nombreInput.value = nombreInput.value.replace(/[^A-Za-z0-9ÁÉÍÓÚáéíóúÑñ\s]/g, "");
                });

                [horaInicioInput, horaFinInput].forEach(input => {
                    input.addEventListener("input", () => {
                        if (input.value < "07:00") input.value = "07:00";
                        if (input.value > "21:00") input.value = "21:00";
                    });
                });

                horaInicioInput.addEventListener("change", () => {
                    const [h, m] = horaInicioInput.value.split(":").map(Number);
                    const minFin = new Date();
                    minFin.setHours(h + 1, m, 0, 0);
                    horaFinInput.min = minFin.toTimeString().slice(0, 5);

                    if (horaFinInput.value < horaFinInput.min) {
                        horaFinInput.value = horaFinInput.min;
                    }
                });
            },

            preConfirm: () => {
                const nombre = document.getElementById("swal-nombre").value.trim();
                const fecha = document.getElementById("swal-fecha").value;
                const horaInicio = document.getElementById("swal-horaInicio").value;
                const horaFin = document.getElementById("swal-horaFin").value;
                const cupo = parseInt(document.getElementById("swal-cupo").value);

                const hoyISO = new Date().toISOString().split("T")[0];
                const [h1, m1] = horaInicio.split(":").map(Number);
                const [h2, m2] = horaFin.split(":").map(Number);
                const diffHoras = (h2 + m2 / 60) - (h1 + m1 / 60);

                if (!nombre || !fecha || !horaInicio || !horaFin || !cupo) {
                    Swal.showValidationMessage("Complete todos los campos antes de guardar");
                    return false;
                }
                if (!/^[A-Za-z0-9ÁÉÍÓÚáéíóúÑñ\s]+$/.test(nombre) || nombre.trim().length === 0) {
                    Swal.showValidationMessage("El nombre solo puede contener letras, números y espacios (no puede estar vacío)");
                    return false;
                }
                if (fecha < hoyISO) {
                    Swal.showValidationMessage("La fecha no puede ser anterior a hoy");
                    return false;
                }
                if (horaInicio < "07:00" || horaFin > "21:00") {
                    Swal.showValidationMessage("Los horarios deben estar entre 07:00 y 21:00");
                    return false;
                }
                if (![0, 30].includes(m1) || ![0, 30].includes(m2)) {
                    Swal.showValidationMessage("Las horas deben estar en intervalos de 30 minutos (por ejemplo, 07:00, 07:30, 08:00)");
                    return false;
                }
                if (diffHoras < 1) {
                    Swal.showValidationMessage("La clase debe durar al menos 1 hora");
                    return false;
                }
                if (cupo < clase.inscriptosCount) {
                    Swal.showValidationMessage(
                        `El cupo no puede ser menor a la cantidad de inscriptos actuales (${clase.inscriptosCount})`
                    );
                    return false;
                }

                return { nombre, fecha, horaInicio, horaFin, cupo };
            }
        }).then(async (result) => {
            if (result.isConfirmed) {
                const { nombre, fecha, horaInicio, horaFin, cupo } = result.value;

                const horaInicioISO = toLocalISOString(fecha, horaInicio);
                const horaFinISO = toLocalISOString(fecha, horaFin);

                const updatedData = {
                    nombre,
                    horaInicio: horaInicioISO,
                    horaFin: horaFinISO,
                    cupo
                };

                try {
                    await ClassAPI.update(clase.id, updatedData);
                    currentClass = { ...clase, ...updatedData };
                    displayClass(currentClass);
                    showSuccess("Clase actualizada correctamente.");
                } catch (err) {
                    console.error(err);
                    showError("Error al actualizar la clase.");
                }
            }
        });
    }

    // ====== MODAL: INSCRIBIR MIEMBRO ======
    async function showEnrollModal() {
        try {
            const allMembers = await MembersAPI.getAll();
            if (allMembers.length === 0) return showAlert("No hay miembros registrados. Registre uno primero.", "warning", "Sin miembros");

            const inscriptos = await ClassAPI.getMiembros(currentClass.id);
            const inscriptosIds = new Set(inscriptos.map(m => m.id));
            const hoy = new Date();

            const disponibles = allMembers.filter(m => {
                if (inscriptosIds.has(m.id)) return false;
                const vencimiento = m.fechaVencimientoMembresia ? new Date(m.fechaVencimientoMembresia) : null;
                return !m.estaPausada && vencimiento && vencimiento >= hoy;
            });

            if (!disponibles.length) {
                showAlert("No hay miembros con membresía activa disponibles para inscribir.", "info", "Sin miembros activos");
                return;
            }

            const optionsHTML = disponibles.map(m => `
                <div class="miembro-opcion" data-id="${m.id}"
                     style="display:flex;justify-content:space-between;
                            align-items:center;padding:10px 14px;
                            border:1px solid #cbd5e1;border-radius:8px;
                            margin-bottom:6px;cursor:pointer;
                            background:#ffffff;transition:0.2s;">
                    <span style="font-weight:600;color:#1e293b;">${m.nombre}</span>
                    <span style="color:#475569;">DNI: ${m.dni}</span>
                </div>
            `).join("");

            Swal.fire({
                title: "Inscribir Miembro",
                html: `
                    <div id="listaMiembros" style="max-height:300px;overflow-y:auto;">
                        ${optionsHTML}
                    </div>
                `,
                showCancelButton: true,
                showConfirmButton: false,
                cancelButtonText: "Cancelar",
                background: "#f8fafc",
                color: "#1e293b",
                width: "410px",
                didOpen: (popup) => {
                    const titleEl = popup.querySelector(".swal2-title");
                    if (titleEl && !titleEl.querySelector("[data-lucide]")) {
                        titleEl.insertAdjacentHTML(
                            "afterbegin",
                            `<i data-lucide="user-plus" class="icon-inline" style="margin-right:8px;vertical-align:middle;"></i>`
                        );
                        refreshIcons(titleEl);
                    }

                    document.querySelectorAll(".miembro-opcion").forEach(div => {
                        div.addEventListener("click", async () => {
                            const memberId = parseInt(div.dataset.id);
                            try {
                                await ClassAPI.inscribirMiembro(currentClass.id, memberId);
                                currentClass.inscriptosCount++;
                                displayClass(currentClass);
                                Swal.close();
                                showSuccess("Miembro inscripto correctamente.");
                            } catch (err) {
                                console.error(err);
                                showError("Error al inscribir miembro.");
                            }
                        });
                        div.addEventListener("mouseenter", () => div.style.background = "#dcfce7");
                        div.addEventListener("mouseleave", () => div.style.background = "#ffffff");
                    });
                }
            });
        } catch (err) {
            console.error(err);
            showError("Error al cargar miembros.");
        }
    }
});
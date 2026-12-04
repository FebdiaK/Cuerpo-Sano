// activityList.js
import { ActivityAPI } from "../../api/activities.js";

function refreshIcons(container = document) {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons({ root: container });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadActivities();
});

async function loadActivities() {
    const tableBody = document.querySelector("#activitiesTable tbody");
    tableBody.innerHTML = "";

    try {
        const activities = await ActivityAPI.getAll();

        if (!activities.length) {
            tableBody.innerHTML = `<tr><td colspan="4">No hay actividades registradas.</td></tr>`;
            return;
        }

        activities.forEach(activity => {
            const row = document.createElement("tr");

            const estadoBadge = activity.activa
                ? `<span style="display:inline-flex;align-items:center;gap:5px;color:#15803d;font-weight:600;background:#f0fdf4;border:1px solid #bbf7d0;padding:3px 8px;border-radius:6px;">
                       <i data-lucide="check-circle" class="icon-inline" style="width:15px;height:15px;"></i>
                       <span>Activa</span>
                   </span>`
                : `<span style="display:inline-flex;align-items:center;gap:5px;color:#b91c1c;font-weight:600;background:#fef2f2;border:1px solid #fecaca;padding:3px 8px;border-radius:6px;">
                       <i data-lucide="x-circle" class="icon-inline" style="width:15px;height:15px;"></i>
                       <span>Inactiva</span>
                   </span>`;

            row.innerHTML = `
                <td>${activity.id}</td>
                <td>${activity.nombre}</td>
                <td>${estadoBadge}</td>
                <td>
                    <div style="display:inline-flex;flex-wrap:wrap;justify-content:center;gap:6px;">
                        <button type="button" class="btn-edit btn-view-classes" data-id="${activity.id}" style="padding:7px 12px;font-size:0.88rem;">
                            <i data-lucide="calendar" class="icon-inline"></i>
                            <span>Ver Clases</span>
                        </button>
                        <button type="button" class="btn-delete-activity" data-id="${activity.id}"
                            style="display:inline-flex;align-items:center;gap:6px;padding:7px 12px;font-size:0.88rem;background-color:#d32f2f;color:white;border:none;border-radius:6px;cursor:pointer;">
                            <i data-lucide="trash-2" class="icon-inline"></i>
                            <span>Eliminar</span>
                        </button>
                    </div>
                </td>
            `;

            tableBody.appendChild(row);
        });

        refreshIcons(tableBody);

        document.querySelectorAll("#activitiesTable .btn-view-classes").forEach(btn => {
            btn.addEventListener("click", async (e) => {
                const activityId = e.currentTarget.dataset.id;
                await showClassesModal(activityId);
            });
        });

        document.querySelectorAll("#activitiesTable .btn-delete-activity").forEach(btn => {
            btn.addEventListener("click", (e) => {
                const id = e.currentTarget.dataset.id;
                showConfirmDelete(
                    "¿Seguro que deseas eliminar esta actividad? Esta acción no se puede deshacer.",
                    async () => {
                        try {
                            await ActivityAPI.delete(id);
                            showSuccess("Actividad eliminada correctamente.");
                            await loadActivities();
                        } catch (err) {
                            console.error(err);
                            showError("Error al eliminar la actividad: " + err.message);
                        }
                    }
                );
            });
        });
    } catch (err) {
        console.error(err);
        showError("Error al cargar las actividades: " + err.message);
        tableBody.innerHTML = `
            <tr>
                <td colspan="4" style="color:#b91c1c;font-weight:500;">
                    <span style="display:inline-flex;align-items:center;gap:6px;">
                        <i data-lucide="alert-triangle" class="icon-inline"></i>
                        <span>Error al cargar actividades.</span>
                    </span>
                </td>
            </tr>`;
        refreshIcons(tableBody);
    }
}

// ---------- Mostrar clases en modal ----------
async function showClassesModal(activityId) {
    try {
        const activity = await ActivityAPI.getById(activityId);

        if (!activity || !activity.clases || activity.clases.length === 0) {
            showAlert("No hay clases asignadas a esta actividad.", "info", "Sin clases");
            return;
        }

        let html = `
            <div class="table-wrapper">
                <table id="modalClassesTable" class="swal2-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Nombre</th>
                            <th>Cupo</th>
                            <th>Hora Inicio</th>
                            <th>Hora Fin</th>
                            <th>Fecha Creación</th>
                            <th>Entrenador</th>
                            <th>Inscriptos</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        activity.clases.forEach(clase => {
            const horaInicio = new Date(clase.horaInicio).toLocaleString("es-AR", {
                day: "2-digit", month: "2-digit", year: "numeric",
                hour: "2-digit", minute: "2-digit", hour12: false
            });
            const horaFin = new Date(clase.horaFin).toLocaleString("es-AR", {
                day: "2-digit", month: "2-digit", year: "numeric",
                hour: "2-digit", minute: "2-digit", hour12: false
            });

            html += `
                <tr>
                    <td>${clase.id}</td>
                    <td>${clase.nombre}</td>
                    <td>${clase.cupo}</td>
                    <td>${horaInicio}</td>
                    <td>${horaFin}</td>
                    <td>${new Date(clase.fechaCreacion).toLocaleDateString("es-AR")}</td>
                    <td>${clase.entrenadorNombre}</td>
                    <td>${clase.inscriptosCount}</td>
                </tr>
            `;
        });

        html += `</tbody></table></div>`;

        Swal.fire({
            title: `Clases de ${activity.nombre}`,
            html: `<div class="custom-modal-scroll">${html}</div>`,
            width: "90%",
            background: "#f8fafc",
            color: "#1e293b",
            confirmButtonText: "Cerrar",
            confirmButtonColor: "#1976d2",
            customClass: {
                popup: 'custom-swal-popup',
            },
            didOpen: (popup) => {
                const titleEl = popup.querySelector(".swal2-title");
                if (titleEl && !titleEl.querySelector("[data-lucide]")) {
                    titleEl.insertAdjacentHTML(
                        "afterbegin",
                        `<i data-lucide="calendar" class="icon-inline" style="margin-right:8px;vertical-align:middle;"></i>`
                    );
                    refreshIcons(titleEl);
                }
            }
        });
    } catch (err) {
        console.error(err);
        showError("Error al obtener las clases: " + err.message);
    }
}
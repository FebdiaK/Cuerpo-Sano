import { ClassAPI } from "../../api/classes.js";

function refreshIcons(container = document) {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons({ root: container });
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    const tableBody = document.querySelector("#attendanceTable tbody");
    const monthSelect = document.getElementById("monthSelect");

    let asistenciasTotales = [];

    try {
        const clases = await ClassAPI.getAll();

        for (const clase of clases) {
            try {
                const datos = await ClassAPI.getAsistencias(clase.id);

                if (datos.entrenador) {
                    asistenciasTotales.push({
                        tipo: "Entrenador",
                        nombre: datos.entrenador.nombre,
                        clase: datos.claseNombre,
                        fecha: datos.fecha,
                        asistio: datos.entrenador.asistio
                    });
                }

                for (const m of datos.miembros) {
                    asistenciasTotales.push({
                        tipo: "Miembro",
                        nombre: m.nombre,
                        clase: datos.claseNombre,
                        fecha: datos.fecha,
                        asistio: m.asistio
                    });
                }
            } catch (error) {
                console.warn(`Error obteniendo asistencias de clase ${clase.id}:`, error);
            }
        }

        renderTable(asistenciasTotales);
    } catch (error) {
        console.error("Error al cargar las clases o asistencias:", error);
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="color:#b91c1c;font-weight:500;">
                    <span style="display:inline-flex;align-items:center;gap:6px;">
                        <i data-lucide="alert-triangle" class="icon-inline"></i>
                        <span>Error al cargar los datos.</span>
                    </span>
                </td>
            </tr>`;
        refreshIcons(tableBody);
    }

    function renderTable(data) {
        tableBody.innerHTML = "";
        if (!data.length) {
            tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No hay registros disponibles</td></tr>`;
            return;
        }

        data.forEach((a, i) => {
            const fecha = new Date(a.fecha).toLocaleDateString("es-AR");
            const estadoBadge = a.asistio
                ? `<span style="display:inline-flex;align-items:center;gap:5px;color:#15803d;font-weight:600;background:#f0fdf4;border:1px solid #bbf7d0;padding:3px 8px;border-radius:6px;">
                       <i data-lucide="check-circle" class="icon-inline" style="width:15px;height:15px;"></i>
                       <span>Asistió</span>
                   </span>`
                : `<span style="display:inline-flex;align-items:center;gap:5px;color:#b91c1c;font-weight:600;background:#fef2f2;border:1px solid #fecaca;padding:3px 8px;border-radius:6px;">
                       <i data-lucide="x-circle" class="icon-inline" style="width:15px;height:15px;"></i>
                       <span>No asistió</span>
                   </span>`;

            const row = `
                <tr>
                    <td>${i + 1}</td>
                    <td>${a.tipo}</td>
                    <td>${a.nombre}</td>
                    <td>${a.clase}</td>
                    <td>${fecha}</td>
                    <td>${estadoBadge}</td>
                </tr>`;
            tableBody.insertAdjacentHTML("beforeend", row);
        });

        refreshIcons(tableBody);
    }

    if (monthSelect) {
        monthSelect.addEventListener("change", () => {
            const month = monthSelect.value;
            const filtradas =
                month === "all"
                    ? asistenciasTotales
                    : asistenciasTotales.filter(a => new Date(a.fecha).getMonth() + 1 == month);

            renderTable(filtradas);
        });
    }

    const monthNames = [
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];

    function updatePrintMonth() {
        const month = monthSelect.value;
        const printMonthDiv = document.getElementById("printMonth");

        if (month === "all") {
            printMonthDiv.textContent = "Mes: Todos los meses";
        } else {
            printMonthDiv.textContent = `Mes: ${monthNames[month - 1]}`;
        }
    }

    updatePrintMonth();
    monthSelect.addEventListener("change", updatePrintMonth);
});
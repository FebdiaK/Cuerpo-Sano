import { MembershipsAPI } from "../../api/memberships.js";

function refreshIcons(container = document) {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons({ root: container });
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    await loadMembershipList();
});

export async function loadMembershipList() {
    const tbody = document.querySelector("#membershipsTable tbody");
    const messageBox = document.getElementById("membershipsMessage");

    try {
        tbody.innerHTML = "";
        messageBox.textContent = "Cargando membresías...";

        const memberships = await MembershipsAPI.getAll();

        if (!memberships || memberships.length === 0) {
            messageBox.textContent = "No hay membresías registradas.";
            return;
        }

        messageBox.textContent = "";

        memberships.forEach((m) => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${m.id}</td>
                <td>${m.nombre || "-"}</td>
                <td>${m.dni || "-"}</td>
                <td>${m.tipo || "-"}</td>
                <td>$${m.costo?.toFixed(2) || "-"}</td>
                <td>${m.fechaEmision ? new Date(m.fechaEmision).toLocaleDateString("es-AR") : "-"}</td>
                <td>${m.fechaVencimiento ? new Date(m.fechaVencimiento).toLocaleDateString("es-AR") : "-"}</td>
                <td>${m.fechaPausaInicio ? new Date(m.fechaPausaInicio).toLocaleDateString("es-AR") : "-"}</td>
                <td>${m.fechaPausaFin ? new Date(m.fechaPausaFin).toLocaleDateString("es-AR") : "-"}</td>
                <td>
                    <button type="button" class="btn-delete" data-id="${m.id}">
                        <i data-lucide="trash-2" class="icon-inline"></i>
                        <span>Eliminar</span>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });

        refreshIcons(tbody);

        document.querySelectorAll("#membershipsTable .btn-delete").forEach((btn) => {
            btn.addEventListener("click", async (e) => {
                const id = e.currentTarget.dataset.id;
                showConfirmDelete(
                    "¿Seguro que deseas eliminar esta membresía? Esta acción no se puede deshacer.",
                    async () => {
                        await deleteMembership(id);
                        await loadMembershipList();
                    }
                );
            });
        });
    } catch (err) {
        console.error(err);
        messageBox.textContent = "";
        showError("Error al cargar membresías.");
    }
}

async function deleteMembership(id) {
    try {
        await MembershipsAPI.delete(id);
        showSuccess("Membresía eliminada correctamente.");
    } catch (error) {
        showError("Error al eliminar membresía: " + error.message);
    }
}
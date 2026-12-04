import { MembersAPI } from "../../api/members.js";

function refreshIcons(container = document) {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons({ root: container });
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    await loadMemberList();
});

export async function loadMemberList() {
    const tableBody = document.querySelector("#membersTable tbody");
    const messageBox = document.getElementById("membersMessage");

    try {
        tableBody.innerHTML = "";
        messageBox.textContent = "Cargando miembros...";

        const members = await MembersAPI.getAll();

        if (!members || members.length === 0) {
            messageBox.textContent = "No hay miembros registrados.";
            return;
        }

        messageBox.textContent = "";

        members.forEach((m) => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${m.id}</td>
                <td>${m.nombre}</td>
                <td>${m.dni}</td>
                <td>${m.telefono}</td>
                <td>${m.correo || "-"}</td>
                <td>${m.tipoMembresia || "Sin membresía"}</td>
                <td>${m.codigoCarnet || "-"}</td>
                <td>
                    <button type="button" class="btn-delete" data-id="${m.id}">
                        <i data-lucide="trash-2" class="icon-inline"></i>
                        <span>Eliminar</span>
                    </button>
                </td>
            `;
            tableBody.appendChild(row);
        });

        refreshIcons(tableBody);

        document.querySelectorAll("#membersTable .btn-delete").forEach((btn) => {
            btn.addEventListener("click", async (e) => {
                const id = e.currentTarget.dataset.id;
                showConfirmDelete(
                    "¿Seguro que deseas eliminar este miembro? Esta acción no se puede deshacer.",
                    async () => {
                        await deleteMember(id);
                        await loadMemberList();
                    }
                );
            });
        });
    } catch (error) {
        console.error(error);
        messageBox.textContent = "";
        showError("Error al cargar miembros: " + error.message);
    }
}

async function deleteMember(id) {
    try {
        await MembersAPI.delete(id);
        showSuccess("Miembro eliminado correctamente.");
    } catch (error) {
        showError("Error al eliminar miembro: " + error.message);
    }
}
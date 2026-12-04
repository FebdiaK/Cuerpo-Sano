// ===============================
//   auth.js — CuerpoSano System
// ===============================

function refreshAuthIcons(container = document) {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons({ root: container });
    }
}

function updateRoleBadge(userRole) {
    const roleEl = document.getElementById("userRole");
    if (!roleEl) return;

    const labelSpan = roleEl.querySelector("span");
    if (labelSpan) {
        labelSpan.textContent = userRole;
    } else {
        roleEl.innerHTML = `<i data-lucide="user" class="icon-inline"></i><span>${userRole}</span>`;
    }
    refreshAuthIcons(roleEl);
}

// Verificación de sesión
(function () {
    const userRole = localStorage.getItem("userRole");

    if (!userRole) {
        const isInsidePages = window.location.pathname.includes("/pages/");

        const loginUrl = isInsidePages
            ? "./login.html"
            : "./pages/login.html";

        window.location.replace(loginUrl);
    } else {
        document.addEventListener("DOMContentLoaded", () => {
            document.body.style.display = "flex";
            updateRoleBadge(userRole);
        });
    }
})();

// Cargar SweetAlert2 dinámicamente
(function loadSweetAlert() {
    const existing = document.querySelector('script[src*="sweetalert2"]');
    if (!existing) {
        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/sweetalert2@11";
        script.defer = true;
        document.head.appendChild(script);
    }
})();

// ==== Funciones globales de alerta con SweetAlert2 ====

window.showAlert = (msg, icon = "info", title = "Aviso") => {
    Swal.fire({
        title: title,
        text: msg,
        icon: icon,
        confirmButtonText: "Aceptar",
        confirmButtonColor: "#1976d2",
        background: "#f8fafc",
        color: "#1e293b",
    });
};

window.showCloseSession = (msg, icon = "info", title = "Aviso") => {
    Swal.fire({
        title: title,
        text: msg,
        icon: icon,
        background: "#f8fafc",
        color: "#1e293b",
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
        allowOutsideClick: false,
        allowEscapeKey: false,
    });
};

window.showConfirm = (msg, onConfirm, title = "¿Estás seguro?") => {
    Swal.fire({
        title: title,
        text: msg,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Confirmar",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#1976d2",
        cancelButtonColor: "#94a3b8",
        background: "#f8fafc",
        color: "#1e293b",
    }).then((result) => {
        if (result.isConfirmed && typeof onConfirm === "function") {
            onConfirm();
        }
    });
};

window.showConfirmDelete = (msg, onConfirm, title = "Atención") => {
    Swal.fire({
        title: title,
        text: msg,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, eliminar",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#d32f2f",
        cancelButtonColor: "#94a3b8",
        background: "#f8fafc",
        color: "#1e293b",
    }).then((result) => {
        if (result.isConfirmed && typeof onConfirm === "function") {
            onConfirm();
        }
    });
};

window.showError = (msg, title = "Error") => {
    Swal.fire({
        title: title,
        text: msg,
        icon: "error",
        confirmButtonText: "Entendido",
        confirmButtonColor: "#d32f2f",
        background: "#fef2f2",
        color: "#1e293b",
    });
};

window.showSuccess = (msg, title = "Éxito") => {
    Swal.fire({
        title: title,
        text: msg,
        icon: "success",
        confirmButtonText: "Genial",
        confirmButtonColor: "#16a34a",
        background: "#f0fdf4",
        color: "#1e293b",
        timer: 4500,
        timerProgressBar: true,
    });
};
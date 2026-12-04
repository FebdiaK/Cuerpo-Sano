import { MembersAPI } from "../../api/members.js";
import { TrainerAPI } from "../../api/trainers.js";
import { PaymentAPI } from "../../api/payments.js";

function refreshIcons(container = document) {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons({ root: container });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const btnSearch = document.getElementById("btnSearch");
    const inputDni = document.getElementById("memberDni");
    const memberDataDiv = document.getElementById("memberData");

    let currentMember = null;

    btnSearch.addEventListener("click", async () => {
        const dni = inputDni.value.trim();
        if (!dni) {
            showAlert("Ingrese un DNI válido", "warning");
            return;
        }

        try {
            const member = await MembersAPI.getByDni(dni);

            if (!member) {
                showError(`No se encontró ningún miembro con DNI ${dni}`);
                memberDataDiv.classList.add("hidden");
                return;
            }

            displayMember(member);
        } catch (error) {
            console.error(error);

            if (error.message?.includes("404")) {
                showError(`No se encontró ningún miembro con DNI ${dni}`);
            } else {
                showError("Error al buscar el miembro. Intente nuevamente.");
            }

            memberDataDiv.classList.add("hidden");
        }
    });

    // === Mostrar comprobante de pago ===
    async function showPaymentReceiptModal(payment, member) {
        await Swal.fire({
            html: `
                <div style="
                    background: #ffffff;
                    width: 380px;
                    border-radius: 12px;
                    padding: 20px;
                    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.14);
                    text-align: left;
                    color: #1e293b;
                    font-family: 'Inter', 'Segoe UI', sans-serif;
                ">
                    <h2 style="text-align:center; margin:0 0 6px; font-size:1.25rem; color:#1976d2;">Su Mejor Peso</h2>
                    <p style="text-align:center; margin:0; color:#475569; font-size:0.9rem;">Centro de Entrenamiento</p>
                    <hr style="margin:14px 0; border:0; border-top:1px solid #e2e8f0;">
                    <p style="margin:6px 0;"><strong>Cliente:</strong> ${member.nombre}</p>
                    <p style="margin:6px 0;"><strong>DNI:</strong> ${member.dni}</p>
                    <p style="margin:6px 0;"><strong>Tipo de Membresía:</strong> ${member.tipoMembresia || "-"}</p>
                    <p style="margin:6px 0;"><strong>Fecha de Pago:</strong> ${formatDate(payment.fechaPago)}</p>
                    <p style="margin:6px 0;"><strong>Monto:</strong> $${payment.monto.toLocaleString("es-AR")}</p>
                    <p style="margin:6px 0;"><strong>Método de Pago:</strong> ${payment.metodoPago}</p>
                    <p style="margin:6px 0;"><strong>ID de Pago:</strong> #${payment.id}</p>
                    <hr style="margin:14px 0; border:0; border-top:1px solid #e2e8f0;">
                    <p style="text-align:center; font-size:0.85rem; color:#475569; margin:0; display:flex; align-items:center; justify-content:center; gap:6px;">
                        <i data-lucide="heart-handshake" class="icon-inline"></i>
                        <span>Gracias por su pago</span>
                    </p>
                </div>
            `,
            showConfirmButton: true,
            confirmButtonText: "Descargar PDF",
            confirmButtonColor: "#1976d2",
            background: "#f3f6fb",
            width: "auto",
            customClass: {
                popup: "no-default-swal-width"
            },
            didOpen: (popup) => {
                refreshIcons(popup);
                const confirmBtn = popup.querySelector(".swal2-confirm");
                if (confirmBtn && !confirmBtn.querySelector("[data-lucide]")) {
                    confirmBtn.insertAdjacentHTML(
                        "afterbegin",
                        `<i data-lucide="file-text" class="icon-inline" style="margin-right:6px;"></i>`
                    );
                    refreshIcons(confirmBtn);
                }
            },
            preConfirm: async () => {
                await generatePaymentPDF(payment, member);
            }
        });
    }

    // === Genera el PDF ===
    async function generatePaymentPDF(payment, member) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({
            orientation: "portrait",
            unit: "mm",
            format: "a4"
        });

        const marginLeft = 20;
        let y = 25;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text("Comprobante de Pago", 105, y, { align: "center" });

        y += 12;
        doc.setFontSize(14);
        doc.setFont("helvetica", "normal");
        doc.text("Su Mejor Peso - Centro de Entrenamiento", 105, y, { align: "center" });

        y += 12;
        doc.setFontSize(11);
        doc.text("Fecha de emisión: " + new Date().toLocaleDateString("es-AR"), marginLeft, y);

        y += 6;
        doc.setDrawColor(200, 200, 200);
        doc.line(marginLeft, y, 190, y);

        y += 12;
        doc.setFont("helvetica", "bold");
        doc.text("Datos del Cliente:", marginLeft, y);
        doc.setFont("helvetica", "normal");
        y += 8;
        doc.text(`Nombre: ${member.nombre}`, marginLeft, y);
        y += 6;
        doc.text(`DNI: ${member.dni}`, marginLeft, y);
        y += 6;
        doc.text(`Tipo de Membresía: ${member.tipoMembresia || "-"}`, marginLeft, y);

        y += 12;
        doc.setFont("helvetica", "bold");
        doc.text("Detalles del Pago:", marginLeft, y);
        doc.setFont("helvetica", "normal");
        y += 8;
        doc.text(`Fecha de Pago: ${formatDate(payment.fechaPago)}`, marginLeft, y);
        y += 6;
        doc.text(`Monto: $${payment.monto.toLocaleString("es-AR")}`, marginLeft, y);
        y += 6;
        doc.text(`Método de Pago: ${payment.metodoPago}`, marginLeft, y);
        y += 6;
        doc.text(`ID de Pago: #${payment.id}`, marginLeft, y);

        y += 12;
        doc.setDrawColor(200, 200, 200);
        doc.line(marginLeft, y, 190, y);

        y += 18;
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text("Gracias por confiar en nosotros", 105, y, { align: "center" });
        y += 6;
        doc.text("Este documento es válido como comprobante de pago.", 105, y, { align: "center" });

        const pdfBlob = doc.output("blob");
        const pdfUrl = URL.createObjectURL(pdfBlob);
        window.open(pdfUrl, "_blank");
    }

    // === Mostrar carnet ===
    async function showCarnetModal(member) {
        await Swal.fire({
            html: `
                <div id="carnet-card" style="
                    width: 400px;
                    background: linear-gradient(135deg, #1565c0 0%, #1976d2 55%, #0288d1 100%);
                    border-radius: 12px;
                    color: #ffffff;
                    padding: 20px;
                    box-shadow: 0 6px 14px rgba(15, 23, 42, 0.2);
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    align-items: center;
                    gap: 8px;
                ">
                    <div style="text-align:center;">
                        <h2 style="margin:0;font-size:1.2rem;display:flex;align-items:center;justify-content:center;gap:6px;">
                            <i data-lucide="dumbbell" class="icon-inline"></i>
                            <span>Su Mejor Peso</span>
                        </h2>
                        <p style="margin:2px 0 0;font-size:0.9rem;opacity:0.92;">Centro de Entrenamiento</p>
                    </div>
                    <div style="text-align:center;">
                        <h3 style="margin:6px 0 2px;">${member.nombre}</h3>
                        <p style="margin:0;font-size:0.92rem;">DNI: ${member.dni}</p>
                    </div>
                    <div style="width: 80%; margin-top: 6px; background:#ffffff; padding:6px; border-radius:8px;">
                        <svg id="barcode"></svg>
                    </div>
                    <p style="font-size:0.78rem; opacity:0.92; margin:2px 0 0;">${member.codigoCarnet || member.id}</p>
                    <p style="margin:0;font-size:0.8rem;opacity:0.9;">Emitido: ${formatDate(member.fechaEmisionCarnet)}</p>
                </div>
            `,
            showConfirmButton: false,
            width: "auto",
            background: "#f3f6fb",
            customClass: {
                popup: "no-default-swal-width"
            },
            didOpen: (popup) => {
                refreshIcons(popup);
                const code = member.codigoCarnet || member.id || "0000000000";
                JsBarcode("#barcode", code, {
                    format: "CODE128",
                    lineColor: "#0f172a",
                    width: 0.65,
                    height: 40,
                    displayValue: false
                });
            }
        });
    }

    function formatDate(dateString) {
        if (!dateString) return "-";
        const date = new Date(dateString);
        return isNaN(date) ? "-" : date.toLocaleDateString("es-AR");
    }

    function getEstadoMembresia(member) {
        if (!member.tipoMembresia) return "-";

        const hoy = new Date();
        const fechaVencimiento = member.fechaVencimientoMembresia ? new Date(member.fechaVencimientoMembresia) : null;

        if (fechaVencimiento && fechaVencimiento < hoy) {
            return `<span style="
                color: #b91c1c;
                font-weight: 600;
                background: #fef2f2;
                border: 1px solid #fecaca;
                padding: 3px 8px;
                border-radius: 6px;
                margin-left: 3px;
                display: inline-flex;
                align-items: center;
                gap: 4px;
            "><i data-lucide="alert-circle" class="icon-inline" style="width:15px;height:15px;"></i><span>Vencida. Debe renovar.</span></span>`;
        }

        if (member.estaPausada) {
            return `<span style="
                color: #b45309;
                font-weight: 600;
                background: #fffbeb;
                border: 1px solid #fde68a;
                padding: 3px 8px;
                border-radius: 6px;
                margin-left: 3px;
                display: inline-flex;
                align-items: center;
                gap: 4px;
            "><i data-lucide="pause-circle" class="icon-inline" style="width:15px;height:15px;"></i><span>Pausada</span></span>`;
        }

        return `<span style="
            color: #15803d;
            font-weight: 600;
            background: #f0fdf4;
            border: 1px solid #bbf7d0;
            padding: 3px 8px;
            border-radius: 6px;
            margin-left: 3px;
            display: inline-flex;
            align-items: center;
            gap: 4px;
        "><i data-lucide="check-circle" class="icon-inline" style="width:15px;height:15px;"></i><span>Activa</span></span>`;
    }

    async function displayMember(member) {
        currentMember = member;
        const container = document.getElementById("memberData");
        container.classList.remove("hidden");

        let paymentForMembership = null;
        try {
            const payments = await PaymentAPI.getAll();
            paymentForMembership = payments.find(p => p.membresiaId === member.membresiaId);
        } catch (err) {
            console.error("Error al cargar pagos:", err);
        }

        let assignedTrainer = null;
        if (member.entrenadorId) {
            try {
                assignedTrainer = await TrainerAPI.getById(member.entrenadorId);
            } catch {
                console.error("Error al cargar entrenador asignado");
            }
        }

        container.innerHTML = `
            <h3>Información de ${member.nombre || "-"}</h3>

            <!-- Datos personales -->
            <section class="member-section personal-info">
                <div class="member-section-header">
                    <h4 style="display:inline-flex;align-items:center;gap:6px;">
                        <i data-lucide="user" class="icon-inline"></i>
                        <span>Datos Personales</span>
                    </h4>
                    <button id="btnEditMember" type="button" class="btn-edit" style="display:inline-flex;align-items:center;gap:6px;">
                        <i data-lucide="pencil" class="icon-inline"></i>
                        <span>Editar</span>
                    </button>
                </div>
                <p><strong>ID:</strong> ${member.id || "-"}</p>
                <p><strong>DNI:</strong> ${member.dni || "-"}</p>
                <p><strong>Dirección:</strong> ${member.direccion || "-"}</p>
                <p><strong>Teléfono:</strong> ${member.telefono || "-"}</p>
                <p><strong>Correo:</strong> ${member.correo || "-"}</p>
                <p><strong>Fecha de Nacimiento:</strong> ${formatDate(member.fechaNacimiento)}</p>
            </section>

            <!-- Datos del carnet -->
            <section class="member-section carnet-info">
                <div class="member-section-header">
                    <h4 style="display:inline-flex;align-items:center;gap:6px;">
                        <i data-lucide="id-card" class="icon-inline"></i>
                        <span>Carnet</span>
                    </h4>
                    <button id="btnViewCard" type="button" class="btn-edit" style="display:inline-flex;align-items:center;gap:6px;">
                        <i data-lucide="id-card" class="icon-inline"></i>
                        <span>Ver carnet</span>
                    </button>
                </div>
                <p><strong>Código:</strong> ${member.codigoCarnet || "No asignado"}</p>
                <p><strong>Fecha de Emisión:</strong> ${formatDate(member.fechaEmisionCarnet)}</p>
            </section>

            <!-- Datos de la membresía -->
            <section class="member-section membership-info">
                <div class="member-section-header">
                    <h4 style="display:inline-flex;align-items:center;gap:6px;">
                        <i data-lucide="credit-card" class="icon-inline"></i>
                        <span>Membresía</span>
                    </h4>
                    <button id="btnPaymentReceipt" type="button" class="btn-edit" style="display:inline-flex;align-items:center;gap:6px;" ${!paymentForMembership ? "disabled style='opacity:0.5;cursor:not-allowed;'" : ""}>
                        <i data-lucide="receipt" class="icon-inline"></i>
                        <span>Comprobante de Pago</span>
                    </button>
                </div>

                <p><strong>Tipo:</strong> ${member.tipoMembresia || "No asignada"}</p>
                <p><strong>Fecha de Emisión:</strong> ${formatDate(member.fechaEmisionMembresia)}</p>
                <p><strong>Fecha de Vencimiento:</strong> ${formatDate(member.fechaVencimientoMembresia)}</p>
                <p><strong>Costo:</strong> ${member.costoMembresia != null ? `$${member.costoMembresia}` : "-"}</p>
                <p style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;"><strong>Estado:</strong> ${getEstadoMembresia(member)}</p>
            </section>

            <!-- Entrenador asignado -->
            <section class="member-section trainer-info" id="assignedTrainerSection">
                <div class="member-section-header">
                    <h4 style="display:inline-flex;align-items:center;gap:6px;">
                        <i data-lucide="dumbbell" class="icon-inline"></i>
                        <span>Entrenador Asignado</span>
                    </h4>
                    <button id="btnAddTrainer" type="button" class="btn-edit" style="display:inline-flex;align-items:center;gap:6px;">
                        <i data-lucide="user-plus" class="icon-inline"></i>
                        <span>Agregar Entrenador</span>
                    </button>
                </div>
                ${assignedTrainer
                    ? `
                        <p><strong>Nombre:</strong> ${assignedTrainer.nombre}</p>
                        <p><strong>DNI:</strong> ${assignedTrainer.dni}</p>
                        <p><strong>Teléfono:</strong> ${assignedTrainer.telefono || "-"}</p>
                    `
                    : `<p>No hay entrenador asignado</p>`
                }
            </section>
        `;

        refreshIcons(container);

        document.getElementById("btnEditMember").addEventListener("click", async () => {
            const result = await showEditMemberModal(member);

            if (result.isConfirmed) {
                const updatedData = result.value;

                try {
                    await MembersAPI.update(member.id, updatedData);
                    showSuccess("Miembro actualizado correctamente");

                    const updatedMember = { ...member, ...updatedData };
                    displayMember(updatedMember);
                } catch (err) {
                    console.error(err);
                    showError("Error al actualizar el miembro");
                }
            }
        });

        document.getElementById("btnViewCard").addEventListener("click", () => {
            showCarnetModal(member);
        });

        const btnReceipt = document.getElementById("btnPaymentReceipt");
        if (paymentForMembership && btnReceipt) {
            btnReceipt.addEventListener("click", () => showPaymentReceiptModal(paymentForMembership, member));
        }

        document.getElementById("btnAddTrainer").addEventListener("click", async () => {
            try {
                const trainers = await TrainerAPI.getAll();
                const { value: selectedTrainerId } = await Swal.fire({
                    title: "Asignar Entrenador",
                    html: `
                        <div class="trainer-select-modal">
                            <div class="trainer-list">
                                <label class="trainer-item none-option">
                                    <input type="radio" name="trainerRadio" value="" ${!currentMember.entrenadorId ? "checked" : ""}>
                                    <div class="trainer-card">
                                        <div class="trainer-info">
                                            <h4 style="display:inline-flex;align-items:center;gap:6px;">
                                                <i data-lucide="user-x" class="icon-inline"></i>
                                                <span>Sin entrenador</span>
                                            </h4>
                                            <p>Quitar asignación actual</p>
                                        </div>
                                    </div>
                                </label>
                                ${trainers.map(tr => `
                                    <label class="trainer-item">
                                        <input type="radio" name="trainerRadio" value="${tr.id}" ${currentMember.entrenadorId === tr.id ? "checked" : ""}>
                                        <div class="trainer-card">
                                            <div class="trainer-info">
                                                <h4>${tr.nombre}</h4>
                                                <p>DNI: ${tr.dni}</p>
                                                <p>Teléfono: ${tr.telefono || "-"}</p>
                                            </div>
                                        </div>
                                    </label>
                                `).join("")}
                            </div>
                        </div>
                    `,
                    background: "#f8fafc",
                    color: "#1e293b",
                    width: 650,
                    showCancelButton: true,
                    confirmButtonText: "Guardar",
                    cancelButtonText: "Cancelar",
                    confirmButtonColor: "#1976d2",
                    cancelButtonColor: "#94a3b8",
                    customClass: {
                        popup: "no-default-swal-width-trainer shadow-xl rounded-2xl",
                        title: "text-lg font-semibold text-gray-800"
                    },
                    didOpen: (popup) => {
                        refreshIcons(popup);
                        const titleEl = popup.querySelector(".swal2-title");
                        if (titleEl && !titleEl.querySelector("[data-lucide]")) {
                            titleEl.insertAdjacentHTML(
                                "afterbegin",
                                `<i data-lucide="dumbbell" class="icon-inline" style="margin-right:8px;vertical-align:middle;"></i>`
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
                    },
                    preConfirm: () => {
                        const checked = document.querySelector('input[name="trainerRadio"]:checked');
                        return checked ? checked.value || null : null;
                    }
                });

                if (selectedTrainerId === undefined) return;

                await MembersAPI.assignTrainer(currentMember.dni, selectedTrainerId || null);

                if (selectedTrainerId) {
                    const assignedTrainer = await TrainerAPI.getById(selectedTrainerId);
                    document.getElementById("assignedTrainerSection").innerHTML = `
                        <div class="member-section-header">
                            <h4 style="display:inline-flex;align-items:center;gap:6px;">
                                <i data-lucide="dumbbell" class="icon-inline"></i>
                                <span>Entrenador Asignado</span>
                            </h4>
                            <button id="btnAddTrainer" type="button" class="btn-edit" style="display:inline-flex;align-items:center;gap:6px;">
                                <i data-lucide="user-plus" class="icon-inline"></i>
                                <span>Agregar Entrenador</span>
                            </button>
                        </div>
                        <p><strong>Nombre:</strong> ${assignedTrainer.nombre}</p>
                        <p><strong>DNI:</strong> ${assignedTrainer.dni}</p>
                        <p><strong>Teléfono:</strong> ${assignedTrainer.telefono || "-"}</p>
                    `;
                    showSuccess("Entrenador asignado");
                } else {
                    document.getElementById("assignedTrainerSection").innerHTML = `
                        <div class="member-section-header">
                            <h4 style="display:inline-flex;align-items:center;gap:6px;">
                                <i data-lucide="dumbbell" class="icon-inline"></i>
                                <span>Entrenador Asignado</span>
                            </h4>
                            <button id="btnAddTrainer" type="button" class="btn-edit" style="display:inline-flex;align-items:center;gap:6px;">
                                <i data-lucide="user-plus" class="icon-inline"></i>
                                <span>Agregar Entrenador</span>
                            </button>
                        </div>
                        <p>No hay entrenador asignado</p>
                    `;
                    showSuccess("Entrenador desasignado");
                }

                currentMember.entrenadorId = selectedTrainerId ? parseInt(selectedTrainerId) : null;
                displayMember(currentMember);
            } catch (err) {
                console.error(err);
                showError("Error al asignar entrenador");
            }
        });
    }

    // ====== MODAL: EDITAR MIEMBRO ======
    async function showEditMemberModal(member) {
        return Swal.fire({
            title: "Editar Miembro",
            html: `
                <div style="
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                    margin-top: 8px;
                    padding: 8px 4px;
                ">
                    <div>
                        <label style="display:flex;font-weight:600;margin-bottom:6px;color:#1e293b;font-size:0.95rem;">Nombre</label>
                        <input id="swal-nombre" class="swal2-input" value="${member.nombre || ""}" placeholder="Nombre del miembro" style="width:100%;">
                    </div>

                    <div>
                        <label style="display:flex;font-weight:600;margin-bottom:6px;color:#1e293b;font-size:0.95rem;">Dirección</label>
                        <input id="swal-direccion" class="swal2-input" value="${member.direccion || ""}" placeholder="Dirección" style="width:100%;">
                    </div>

                    <div>
                        <label style="display:flex;font-weight:600;margin-bottom:6px;color:#1e293b;font-size:0.95rem;">Teléfono</label>
                        <input id="swal-telefono" class="swal2-input" value="${member.telefono || ""}" type="number" placeholder="Teléfono" style="width:100%;">
                    </div>

                    <div>
                        <label style="display:flex;font-weight:600;margin-bottom:6px;color:#1e293b;font-size:0.95rem;">Correo</label>
                        <input id="swal-correo" class="swal2-input" value="${member.correo || ""}" type="email" placeholder="Correo electrónico" style="width:100%;">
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
            width: "390px",
            customClass: {
                popup: "shadow-xl rounded-2xl",
                title: "text-lg font-semibold text-gray-800",
                confirmButton: "text-white font-medium py-2 px-4 rounded-lg",
                cancelButton: "font-medium py-2 px-4 rounded-lg"
            },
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
            },
            preConfirm: () => {
                const nombre = document.getElementById("swal-nombre").value.trim();
                const direccion = document.getElementById("swal-direccion").value.trim();
                const telefono = document.getElementById("swal-telefono").value.trim();
                const correo = document.getElementById("swal-correo").value.trim();

                if (!nombre || !direccion || !telefono || !correo) {
                    Swal.showValidationMessage("Complete todos los campos antes de guardar");
                    return false;
                }

                return { nombre, direccion, telefono: parseInt(telefono), correo };
            }
        });
    }
});
import { MembershipsAPI } from "../../api/memberships.js";
import { MembersAPI } from "../../api/members.js";
import { PaymentAPI } from "../../api/payments.js";

function refreshIcons(container = document) {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons({ root: container });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const btnSearch = document.getElementById("btnSearch");
    const inputDni = document.getElementById("memberDni");
    const memberDataDiv = document.getElementById("membershipData");

    let currentMembership = null;
    let paymentForMembership = null;

    btnSearch.addEventListener("click", async () => {
        const dni = inputDni.value.trim();
        if (!dni) {
            showAlert("Ingrese un DNI válido.", "warning");
            return;
        }

        try {
            const member = await MembersAPI.getByDni(dni);
            if (!member) {
                showError("No se encontró ningún miembro con ese DNI. Regístrelo primero.");
                return;
            }

            const membership = await MembershipsAPI.getById(member.membresiaId);
            currentMembership = membership;

            try {
                const payments = await PaymentAPI.getAll();
                paymentForMembership = payments.find(p => p.membresiaId === membership.id);
            } catch (err) {
                console.error("Error al cargar pagos:", err);
                paymentForMembership = null;
            }

            displayMembership(member, membership);
        } catch (error) {
            console.error(error);
            memberDataDiv.innerHTML = `<p style="color:#b91c1c;text-align:center;font-weight:500;">El miembro con DNI: ${dni} no tiene una membresía asociada.</p>`;
            memberDataDiv.classList.remove("hidden");
        }
    });

    function formatDate(dateString) {
        if (!dateString) return "-";
        const date = new Date(dateString);
        if (isNaN(date)) return "-";
        return date.toLocaleDateString("es-AR");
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
            display: inline-flex;
            align-items: center;
            gap: 4px;
        "><i data-lucide="check-circle" class="icon-inline" style="width:15px;height:15px;"></i><span>Activa</span></span>`;
    }

    // === Modal comprobante de pago ===
    async function showPaymentReceiptModal(payment, member, membership) {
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
                    <p style="margin:6px 0;"><strong>Tipo de Membresía:</strong> ${membership.tipo || "-"}</p>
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
                await generatePaymentPDF(payment, member, membership);
            }
        });
    }

    async function generatePaymentPDF(payment, member, membership) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

        let y = 25;
        const marginLeft = 20;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text("Comprobante de Pago", 105, y, { align: "center" });

        y += 12;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(14);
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
        y += 8;
        doc.setFont("helvetica", "normal");
        doc.text(`Nombre: ${member.nombre}`, marginLeft, y);
        y += 6;
        doc.text(`DNI: ${member.dni}`, marginLeft, y);
        y += 6;
        doc.text(`Tipo de Membresía: ${membership.tipo || "-"}`, marginLeft, y);

        y += 12;
        doc.setFont("helvetica", "bold");
        doc.text("Detalles del Pago:", marginLeft, y);
        y += 8;
        doc.setFont("helvetica", "normal");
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

    function displayMembership(member, membership) {
        const container = memberDataDiv;
        container.classList.remove("hidden");

        container.innerHTML = `
            <h3>Información de la membresía de ${member.nombre || "-"}</h3>

            <section class="membership-section membership-info">
                <div class="membership-section-header" style="flex-wrap:wrap;gap:10px;">
                    <h4 style="display:inline-flex;align-items:center;gap:6px;margin:0;">
                        <i data-lucide="credit-card" class="icon-inline"></i>
                        <span>Membresía</span>
                    </h4>
                    <div class="btns-container" style="display:inline-flex;flex-wrap:wrap;gap:8px;">
                        <button id="btnPaymentReceipt" type="button" class="btn-edit" style="display:inline-flex;align-items:center;gap:6px;" ${!paymentForMembership ? "disabled style='opacity:0.5;cursor:not-allowed;'" : ""}>
                            <i data-lucide="receipt" class="icon-inline"></i>
                            <span>Comprobante de Pago</span>
                        </button>
                        <button id="btnPauseMembership" type="button" class="btn-edit btn-pause" style="display:inline-flex;align-items:center;gap:6px;">
                            <i data-lucide="pause" class="icon-inline"></i>
                            <span>Pausar</span>
                        </button>
                        <button id="btnUnpauseMembership" type="button" class="btn-edit btn-unpause" style="display:inline-flex;align-items:center;gap:6px;">
                            <i data-lucide="play" class="icon-inline"></i>
                            <span>Reanudar</span>
                        </button>
                    </div>
                </div>
                <p><strong>ID:</strong> ${membership.id || "-"}</p>
                <p><strong>Tipo:</strong> ${membership.tipo || "No asignada"}</p>
                <p><strong>Costo Final:</strong> ${membership.costo != null ? `$${membership.costo}` : "-"}</p>
                <p><strong>Fecha de Emisión:</strong> ${formatDate(membership.fechaEmision)}</p>
                <p><strong>Fecha de Vencimiento:</strong> ${formatDate(membership.fechaVencimiento)}</p>
                <p style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;"><strong>Estado:</strong> ${getEstadoMembresia(member)}</p>
            </section>

            <section class="membership-section personal-info">
                <h4 style="display:inline-flex;align-items:center;gap:6px;">
                    <i data-lucide="user" class="icon-inline"></i>
                    <span>Datos Personales del miembro</span>
                </h4>
                <p><strong>ID:</strong> ${member.id || "-"}</p>
                <p><strong>DNI:</strong> ${member.dni || "-"}</p>
                <p><strong>Dirección:</strong> ${member.direccion || "-"}</p>
                <p><strong>Teléfono:</strong> ${member.telefono || "-"}</p>
                <p><strong>Correo:</strong> ${member.correo || "-"}</p>
                <p><strong>Fecha de Nacimiento:</strong> ${formatDate(member.fechaNacimiento)}</p>
            </section>
        `;

        refreshIcons(container);
        configureMembershipButtons(member, membership);
    }

    function configureMembershipButtons(member, membership) {
        const btnPause = document.getElementById("btnPauseMembership");
        const btnUnpause = document.getElementById("btnUnpauseMembership");
        const btnReceipt = document.getElementById("btnPaymentReceipt");

        const hoy = new Date();
        const fechaVencimiento = member.fechaVencimientoMembresia
            ? new Date(member.fechaVencimientoMembresia)
            : null;

        const estaVencida = fechaVencimiento && fechaVencimiento < hoy;

        if (estaVencida) {
            btnPause.disabled = true;
            btnPause.style.opacity = 0.5;
            btnPause.style.cursor = "not-allowed";

            btnUnpause.disabled = true;
            btnUnpause.style.opacity = 0.5;
            btnUnpause.style.cursor = "not-allowed";
        } else if (member.estaPausada) {
            btnPause.disabled = true;
            btnPause.style.opacity = 0.5;
            btnPause.style.cursor = "not-allowed";

            btnUnpause.disabled = false;
            btnUnpause.style.opacity = 1;
            btnUnpause.style.cursor = "pointer";
        } else {
            btnPause.disabled = false;
            btnPause.style.opacity = 1;
            btnPause.style.cursor = "pointer";

            btnUnpause.disabled = true;
            btnUnpause.style.opacity = 0.5;
            btnUnpause.style.cursor = "not-allowed";
        }

        btnPause.onclick = async () => {
            showConfirm("¿Deseas pausar esta membresía?", async () => {
                try {
                    const inicioPausa = new Date().toISOString();
                    await MembershipsAPI.pause(membership.id, inicioPausa);
                    const newMember = await MembersAPI.getByDni(member.dni);
                    const refreshed = await MembershipsAPI.getById(membership.id);
                    currentMembership = refreshed;
                    displayMembership(newMember, refreshed);
                    showSuccess("Membresía pausada correctamente.");
                } catch (err) {
                    console.error(err);
                    showError("Error al pausar la membresía.");
                }
            });
        };

        btnUnpause.onclick = async () => {
            showConfirm("¿Deseas reanudar esta membresía?", async () => {
                try {
                    await MembershipsAPI.unpause(membership.id);
                    const refreshed = await MembershipsAPI.getById(membership.id);
                    const newMember = await MembersAPI.getByDni(member.dni);
                    currentMembership = refreshed;
                    displayMembership(newMember, refreshed);
                    showSuccess("Membresía reanudada correctamente.");
                } catch (err) {
                    console.error(err);
                    showError("Error al reanudar la membresía.");
                }
            });
        };

        if (btnReceipt && paymentForMembership) {
            btnReceipt.onclick = () => showPaymentReceiptModal(paymentForMembership, member, membership);
        }
    }
});
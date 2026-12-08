// ============================================================
// ADMIN DASHBOARD
// ============================================================
let adminRoomBookings = [];

function initAdminDashboard() {
  const dashboardRoot = document.getElementById("adminDashboardRoot");
  if (!dashboardRoot) return;

  authReady.then(async (user) => {
    if (!user) {
      renderLoginRequired(dashboardRoot, "Silakan login sebagai admin.");
      return;
    }
    if (user.email !== ADMIN_EMAIL) {
      renderLoginRequired(dashboardRoot, "Akun ini tidak memiliki akses dashboard admin.");
      return;
    }

    const adminName = document.getElementById("adminName");
    const adminAvatar = document.getElementById("adminAvatar");
    if (adminName) adminName.textContent = user.displayName || "Administrator";
    if (adminAvatar) adminAvatar.src = user.photoURL || "https://via.placeholder.com/42";

    await loadAdminDashboard();
  });

  document.querySelectorAll(".admin-nav button").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".admin-nav button").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      document.querySelectorAll(".admin-view").forEach((view) => view.classList.remove("active"));
      document.getElementById(button.dataset.view)?.classList.add("active");
      document.getElementById("adminPageTitle").textContent = button.textContent.trim();
      document.getElementById("adminSidebar")?.classList.remove("open");
    });
  });

  document.getElementById("adminMobileToggle")?.addEventListener("click", () => {
    document.getElementById("adminSidebar")?.classList.toggle("open");
  });

  document.getElementById("adminLogout")?.addEventListener("click", logoutUser);
}

async function loadAdminDashboard() {
  let usersSnapshot;
  let bookingsSnapshot;
  let ballroomSnapshot;
  try {
    [usersSnapshot, bookingsSnapshot, ballroomSnapshot] = await Promise.all([
      db.collection("users").get(),
      db.collection("bookings").get(),
      db.collection("ballroomReservations").get(),
    ]);
  } catch (error) {
    Swal.fire({
      icon: "error",
      title: "Data tidak dapat dimuat",
      text: error.message,
      confirmButtonColor: "#c9a227",
    });
    return;
  }

  const users = usersSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  const bookings = bookingsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  const ballroom = ballroomSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

  const totalRevenue = bookings.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
  const ballroomRevenue = ballroom
    .filter((item) => item.paymentStatus === "Sudah Dibayar")
    .reduce((sum, item) => sum + (item.finalPrice || item.estimatedTotal || 0), 0);

  document.getElementById("adminStatCustomers").textContent = users.length.toLocaleString("id-ID");
  document.getElementById("adminStatBookings").textContent = bookings.length.toLocaleString("id-ID");
  document.getElementById("adminStatBallroom").textContent = ballroom.length.toLocaleString("id-ID");
  document.getElementById("adminStatRevenue").textContent = formatCurrency(totalRevenue + ballroomRevenue);

  renderAdminRecentBookings(bookings);
  renderAdminBallroomRequests(ballroom);
  renderAdminCustomers(users);
  renderAdminRooms(bookings);

  bindAdminSearch();
}

function renderAdminRecentBookings(bookings) {
  const recent = [...bookings].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || ""))).slice(0, 8);
  const target = document.getElementById("adminRecentBookings");
  if (!target) return;
  target.innerHTML = recent.length
    ? recent.map((item) => `
      <tr>
        <td>${item.bookingCode || item.id}</td>
        <td>${item.name || "-"}</td>
        <td>${item.roomType || "-"}</td>
        <td>${item.checkin || "-"} s/d ${item.checkout || "-"}</td>
        <td>${formatCurrency(item.totalPrice || 0)}</td>
        <td><span class="status-pill confirmed">Confirmed</span></td>
      </tr>
    `).join("")
    : '<tr><td colspan="6" class="admin-empty">Belum ada reservasi kamar.</td></tr>';

  const allTarget = document.getElementById("adminAllBookings");
  if (allTarget) {
    allTarget.innerHTML = recent.length
      ? recent.map((item) => `
        <tr data-search="${`${item.bookingCode} ${item.name} ${item.email} ${item.roomType}`.toLowerCase()}">
          <td>${item.bookingCode || item.id}</td>
          <td>${item.name || "-"}</td>
          <td>${item.email || "-"}</td>
          <td>${item.roomType || "-"}</td>
          <td>${item.roomNumber || "-"} / Lt. ${item.floor || "-"}</td>
          <td>${item.checkin || "-"} s/d ${item.checkout || "-"}</td>
          <td>${formatCurrency(item.totalPrice || 0)}</td>
          <td><span class="status-pill confirmed">Confirmed</span></td>
        </tr>
      `).join("")
      : '<tr><td colspan="8" class="admin-empty">Belum ada reservasi kamar.</td></tr>';
  }
}

function renderAdminBallroomRequests(requests) {
  const sorted = [...requests].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  const target = document.getElementById("adminBallroomRequests");
  if (!target) return;
  target.innerHTML = sorted.length
    ? sorted.map((item) => {
        const statusClass = item.paymentStatus === "Sudah Dibayar" ? "terkonfirmasi" : "pending";
        const emailStatusKnown = typeof item.adminEmailSent === "boolean";
        const emailStatusClass = !emailStatusKnown
          ? "pending"
          : item.adminEmailSent
          ? "active"
          : "cancelled";
        const emailStatusAt = item.adminEmailSent
          ? item.adminEmailSentAt
          : item.adminEmailLastAttemptAt;
        const emailTimestamp = emailStatusAt
          ? new Date(emailStatusAt).toLocaleString("id-ID", {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })
          : "";
        const emailStatusText = !emailStatusKnown
          ? "Belum dikirim"
          : item.adminEmailSent
          ? "Terkirim ke Gmail"
          : "Gagal dikirim";
        const emailError = item.adminEmailError?.text
          ? Validator.sanitize(item.adminEmailError.text)
          : "";
        return `
          <tr data-search="${`${item.code} ${item.name} ${item.email} ${item.ballroomName}`.toLowerCase()}">
            <td>${item.code}</td>
            <td>${item.name || "-"}</td>
            <td>${item.ballroomName || "-"}</td>
            <td>${item.eventDate || "-"}<br><small>${item.startTime || ""} - ${item.endTime || ""}</small></td>
            <td>${item.guests || 0} pax</td>
            <td>${formatCurrency(item.finalPrice || item.estimatedTotal || 0)}</td>
            <td><span class="status-pill ${statusClass}">${item.status || "Menunggu Konfirmasi"}</span></td>
            <td>
              <div class="email-status-card ${emailStatusClass}" ${emailError ? `title="${emailError}"` : ""}>
                <span class="email-status-icon">
                  <i class="fas ${!emailStatusKnown ? "fa-minus" : item.adminEmailSent ? "fa-check" : "fa-times"}"></i>
                </span>
                <span class="email-status-copy">
                  <strong>${emailStatusText}</strong>
                  ${emailTimestamp ? `<small>${emailTimestamp}</small>` : ""}
                  ${!item.adminEmailSent && item.adminEmailError?.status ? `<small>Error ${item.adminEmailError.status}</small>` : ""}
                </span>
              </div>
            </td>
            <td>
              <div class="admin-ballroom-actions">
              <button class="admin-action" data-ballroom-confirm-code="${item.code}" ${item.paymentStatus === "Sudah Dibayar" ? "disabled" : ""}>
                ${item.paymentStatus === "Sudah Dibayar" ? "Sudah Dibayar" : "Konfirmasi"}
              </button>
              <button type="button" class="admin-action admin-action-email" data-ballroom-resend-email="${item.code}">
                <i class="fas fa-envelope"></i> Kirim Ulang
              </button>
              </div>
            </td>
          </tr>
        `;
      }).join("")
    : '<tr><td colspan="9" class="admin-empty">Belum ada permintaan ballroom.</td></tr>';

  document.querySelectorAll("[data-ballroom-confirm-code]").forEach((button) => {
    button.addEventListener("click", () => openAdminBallroomModal(button.dataset.ballroomConfirmCode, requests));
  });
  document.querySelectorAll("[data-ballroom-resend-email]").forEach((button) => {
    button.addEventListener("click", () => {
      resendBallroomAdminEmail(button.dataset.ballroomResendEmail);
    });
  });
}

function openAdminBallroomModal(code, requests) {
  const request = requests.find((item) => item.code === code);
  if (!request) return;

  document.getElementById("adminBallroomCode").value = request.code;
  document.getElementById("adminBallroomName").value = request.name || "";
  document.getElementById("adminBallroomEmail").value = request.email || "";
  document.getElementById("adminBallroomDetail").value =
    `${request.ballroomName} - ${formatDateID(request.eventDate)} - ${request.guests} pax`;
  document.getElementById("adminBallroomFinalPrice").value =
    request.finalPrice || request.estimatedTotal || 0;
  document.getElementById("adminBallroomDeadline").value =
    request.paymentDeadline || "";
  document.getElementById("adminBallroomNote").value =
    request.adminNote || "Permintaan telah dikonfirmasi. Silakan lanjutkan pembayaran melalui Inbox Reservasi.";
  document.getElementById("adminBallroomModal").style.display = "block";
  const modal = new bootstrap.Modal(document.getElementById("adminBallroomModal"));
  modal.show();
}

async function submitAdminBallroomResponse(event) {
  event.preventDefault();
  const code = document.getElementById("adminBallroomCode").value;
  const finalPrice = parseInt(document.getElementById("adminBallroomFinalPrice").value, 10) || 0;
  const paymentDeadline = document.getElementById("adminBallroomDeadline").value;
  const adminNote = document.getElementById("adminBallroomNote").value.trim();

  Swal.fire({ title: "Memproses Jawaban...", allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  const ref = db.collection("ballroomReservations").doc(code);
  const snapshot = await ref.get();
  if (!snapshot.exists) {
    Swal.fire({ icon: "error", title: "Permintaan tidak ditemukan" });
    return;
  }
  const request = snapshot.data();
  const paymentUrl = getBallroomPaymentUrl(code);
  const updated = {
    ...request,
    finalPrice,
    paymentDeadline,
    adminNote,
    paymentUrl,
    status: "Menunggu Pembayaran",
    paymentStatus: "Menunggu Pembayaran",
    approvedAt: new Date().toISOString(),
  };

  await ref.set(updated, { merge: true });
  await db.collection("users").doc(request.userId).collection("ballroomReservations").doc(code).set(updated, { merge: true });

  const emailResult = await sendBallroomApprovalEmail(updated);
  Swal.close();

  bootstrap.Modal.getInstance(document.getElementById("adminBallroomModal"))?.hide();
  await Swal.fire({
    icon: emailResult.success ? "success" : "warning",
    title: "Reservasi Dikonfirmasi",
    text: emailResult.success
      ? "Link pembayaran sudah tersedia di Inbox akun pelanggan."
      : "Konfirmasi tersimpan. Link pembayaran tersedia di Inbox pelanggan, tetapi email notifikasi gagal dikirim.",
  });
  await loadAdminDashboard();
}

function renderAdminCustomers(users) {
  const target = document.getElementById("adminCustomers");
  if (!target) return;
  const sorted = [...users].sort((a, b) => (b.totalSpending || 0) - (a.totalSpending || 0));
  target.innerHTML = sorted.length
    ? sorted.map((item) => `
      <tr data-search="${`${item.displayName} ${item.email}`.toLowerCase()}">
        <td>${item.displayName || "-"}</td>
        <td>${item.email || "-"}</td>
        <td><span class="status-pill active">${item.tier || "bronze"}</span></td>
        <td>${(item.points || 0).toLocaleString("id-ID")}</td>
        <td>${item.totalBookings || 0}</td>
        <td>${formatCurrency(item.totalSpending || 0)}</td>
      </tr>
    `).join("")
    : '<tr><td colspan="6" class="admin-empty">Belum ada pelanggan.</td></tr>';
}

function renderAdminRooms(bookings = adminRoomBookings) {
  const target = document.getElementById("adminRoomStatus");
  if (!target) return;
  adminRoomBookings = bookings || [];

  const dateInput = document.getElementById("adminRoomDate");
  const statusFilter = document.getElementById("adminRoomStatusFilter");
  const typeFilter = document.getElementById("adminRoomTypeFilter");
  const searchInput = document.getElementById("adminRoomSearch");
  if (!dateInput || !statusFilter || !typeFilter || !searchInput) return;

  if (!dateInput.value) {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    dateInput.value = now.toISOString().slice(0, 10);
  }

  if (typeFilter.options.length === 1) {
    Object.keys(roomPrices).sort().forEach((roomType) => {
      const option = document.createElement("option");
      option.value = roomType;
      option.textContent = roomType;
      typeFilter.appendChild(option);
    });
  }

  if (!dateInput.dataset.roomFiltersBound) {
    [dateInput, statusFilter, typeFilter].forEach((input) => {
      input.addEventListener("change", () => renderAdminRooms());
    });
    searchInput.addEventListener("input", () => renderAdminRooms());
    dateInput.dataset.roomFiltersBound = "true";
  }

  const selectedDate = dateInput.value;
  const dayBookings = adminRoomBookings.filter((booking) => {
    const checkin = String(booking.checkin || "").slice(0, 10);
    const checkout = String(booking.checkout || "").slice(0, 10);
    const state = String(booking.status || "").toLowerCase();
    const isCancelled = ["cancelled", "canceled", "dibatalkan", "batal"].includes(state);
    return !isCancelled && checkin && checkout && checkin <= selectedDate && selectedDate < checkout;
  });
  const occupiedByRoom = new Map();
  dayBookings.forEach((booking) => {
    const key = `${booking.roomType}|${String(booking.roomNumber)}`;
    if (!occupiedByRoom.has(key)) occupiedByRoom.set(key, booking);
  });

  const inventory = Object.entries(availableRooms)
    .flatMap(([roomType, rooms]) => rooms.map((room) => ({ ...room, roomType })))
    .sort((a, b) => Number(a.nomor) - Number(b.nomor));
  const rooms = inventory.map((room) => ({
    ...room,
    booking: occupiedByRoom.get(`${room.roomType}|${String(room.nomor)}`) || null,
  }));
  const occupiedCount = rooms.filter((room) => room.booking).length;
  const availableCount = rooms.length - occupiedCount;

  document.getElementById("adminRoomTotalCount").textContent = rooms.length.toLocaleString("id-ID");
  document.getElementById("adminRoomAvailableCount").textContent = availableCount.toLocaleString("id-ID");
  document.getElementById("adminRoomOccupiedCount").textContent = occupiedCount.toLocaleString("id-ID");

  const roomType = typeFilter.value;
  const status = statusFilter.value;
  const query = searchInput.value.trim().toLowerCase();
  const filteredRooms = rooms.filter((room) => {
    const occupied = Boolean(room.booking);
    if (roomType !== "all" && room.roomType !== roomType) return false;
    if (status === "occupied" && !occupied) return false;
    if (status === "available" && occupied) return false;
    const searchable = [
      room.roomType,
      room.nomor,
      room.booking?.name,
      room.booking?.bookingCode,
    ].join(" ").toLowerCase();
    return !query || searchable.includes(query);
  });

  const displayDate = formatDateID(selectedDate);
  document.getElementById("adminRoomResults").textContent =
    `${filteredRooms.length} kamar · ${displayDate}`;
  target.innerHTML = filteredRooms.length
    ? filteredRooms.map((room) => {
        const booking = room.booking;
        const guestName = booking
          ? Validator.sanitize(booking.name || "Tamu")
          : "";
        const stayDates = booking
          ? `${formatDateShort(booking.checkin)} – ${formatDateShort(booking.checkout)}`
          : "";
        return `
          <article class="room-status-card ${booking ? "is-occupied" : "is-available"}">
            <div class="room-status-card-top">
              <div>
                <small>${Validator.sanitize(room.roomType)}</small>
                <strong>Kamar ${Validator.sanitize(room.nomor)}</strong>
              </div>
              <span class="room-status-badge">
                <i class="fas ${booking ? "fa-lock" : "fa-check"}"></i>
                ${booking ? "Terisi" : "Tersedia"}
              </span>
            </div>
            <div class="room-status-meta">
              <span>Lantai ${room.lantai}</span>
              <span>${formatCurrency(roomPrices[room.roomType])} / malam</span>
            </div>
            ${booking
              ? `<div class="room-status-booking"><strong>${guestName}</strong><small>${stayDates}</small></div>`
              : '<div class="room-status-booking room-status-booking-empty">Siap dipesan</div>'}
          </article>
        `;
      }).join("")
    : '<div class="admin-empty room-status-empty">Tidak ada kamar yang sesuai filter.</div>';
}

function bindAdminSearch() {
  document.querySelectorAll("[data-admin-search]").forEach((input) => {
    input.removeEventListener("input", input._adminSearchHandler);
    input._adminSearchHandler = () => {
      const value = input.value.toLowerCase();
      const target = document.querySelector(input.dataset.adminSearch);
      target?.querySelectorAll("tr[data-search]").forEach((row) => {
        row.style.display = row.dataset.search.includes(value) ? "" : "none";
      });
    };
    input.addEventListener("input", input._adminSearchHandler);
  });
}

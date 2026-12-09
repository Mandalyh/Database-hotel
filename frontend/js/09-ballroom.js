// BALLROOM RESERVATION FUNCTIONS
// ============================================================
const ballroomCatalog = {
  "grand-ballroom": {
    name: "Grand Ballroom",
    slug: "grand-ballroom",
    floor: "Lantai 1",
    size: "1.000 m²",
    capacity: 1000,
    basePrice: 25000000,
    image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&q=75&w=1200",
    description: "Ruang utama Hotel Liliath untuk pernikahan, gala dinner, konferensi, dan acara berskala besar.",
    facilities: ["Panggung utama", "Proyektor & layar LED", "Sound system", "Lighting panggung", "Ruang rias", "Backstage", "Catering area", "Parkir tamu"],
  },
  "crystal-ballroom": {
    name: "Crystal Ballroom",
    slug: "crystal-ballroom",
    floor: "Lantai 2",
    size: "500 m²",
    capacity: 500,
    basePrice: 15000000,
    image: "https://images.unsplash.com/photo-1507504031003-b417219a0fde?auto=format&q=75&w=1200",
    description: "Ballroom elegan untuk pernikahan intimate, ulang tahun premium, seminar, dan anniversary.",
    facilities: ["Panggung modular", "Sound system", "Lighting panggung", "Ruang rias", "Catering area", "Parkir tamu"],
  },
  "sky-ballroom": {
    name: "Sky Ballroom",
    slug: "sky-ballroom",
    floor: "Lantai 28",
    size: "350 m²",
    capacity: 300,
    basePrice: 12000000,
    image: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&q=75&w=1200",
    description: "Ballroom bertema skyline dengan pemandangan kota untuk acara eksklusif dan gathering premium.",
    facilities: ["Panggung modular", "Sound system", "LED screen", "Lighting dekoratif", "Ruang rias", "Private lounge"],
  },
};

function generateBallroomCode() {
  const date = new Date();
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  const random = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `BR-${stamp}-${random}`;
}

function buildBallroomEmailParams(request, toEmail, toName) {
  return {
    to_email: toEmail,
    to_name: toName,
    name: request.name,
    email: request.email,
    reply_to: request.email,
    phone: request.phone,
    bookingCode: request.code,
    roomType: request.ballroomName,
    roomNumber: "-",
    floor: request.floor,
    guests: request.guests,
    nights: "1 hari",
    addons: [
      request.packageName,
      request.decorationName,
      request.avName,
    ].filter(Boolean).join(", "),
    voucherCode: "Tidak ada",
    checkinFormatted: formatDateID(request.eventDate),
    checkoutFormatted: `${request.startTime} - ${request.endTime}`,
    totalFormatted: formatCurrency(request.estimatedTotal),
    specialRequest: request.specialRequest || "Tidak ada",
    from_name: "Hotel Liliath",
    subject: `Permintaan Ballroom Baru - ${request.code}`,
    message: `Permintaan ${request.ballroomName} untuk ${request.guests} tamu pada ${formatDateID(request.eventDate)}. Pemesan: ${request.name}, ${request.email}, ${request.phone}.`,
    bookingDate: request.createdAt
      ? new Date(request.createdAt).toLocaleString("id-ID", {
          dateStyle: "full",
          timeStyle: "short",
        })
      : new Date().toLocaleString("id-ID", {
          dateStyle: "full",
          timeStyle: "short",
        }),
  };
}

function buildBallroomAdminEmailData(request) {
  return {
    name: request.name,
    email: request.email,
    phone: request.phone,
    bookingCode: request.code,
    roomType: request.ballroomName,
    roomPreference: "Reservasi acara ballroom",
    bedType: "-",
    breakfastOption: "-",
    breakfastPrice: 0,
    roomNumber: "-",
    floor: request.floor,
    guests: request.guests,
    nights: "1 hari",
    addons: [
      request.packageName,
      request.decorationName,
      request.avName,
    ].filter(Boolean),
    voucherCode: "Tidak ada",
    checkin: request.eventDate,
    checkout: request.eventDate,
    totalPrice: request.estimatedTotal,
    specialRequest: request.specialRequest || "Tidak ada",
  };
}

function ballroomAdminEmailFields(request) {
  return {
    emailSubject: `Permintaan Ballroom Baru - ${request.code}`,
    badgeText: "✓ Permintaan Ballroom Baru Masuk",
    introText: "Ada permintaan reservasi ballroom yang menunggu konfirmasi.",
    detailTitle: "DETAIL RESERVASI BALLROOM",
    d1_label: "Jenis Acara",
    d1_value: request.eventType || "-",
    d2_label: "Ruangan",
    d2_value: request.ballroomName,
    d3_label: "Lantai",
    d3_value: request.floor,
    d4_label: "Paket Catering",
    d4_value: request.packageName,
    d5_label: "Dekorasi",
    d5_value: request.decorationName || "-",
    d6_label: "Audio & Visual",
    d6_value: request.avName || "-",
    dateStartLabel: "TANGGAL ACARA",
    dateStartValue: formatDateID(request.eventDate),
    dateEndLabel: "WAKTU ACARA",
    dateEndValue: `${request.startTime} - ${request.endTime}`,
    guests: `${request.guests} pax`,
    totalLabel: "Estimasi Total",
    totalFormatted: formatCurrency(request.estimatedTotal),
  };
}

async function sendBallroomRequestEmails(request) {
  if (typeof emailjs === "undefined") {
    console.error("EmailJS tidak tersedia; email ballroom tidak dikirim.");
    return { customer: { success: false }, admin: { success: false } };
  }
  if (!emailJSInitialized) initEmailJS();

  const customerParams = buildBallroomEmailParams(
    request,
    request.email,
    request.name
  );
  const results = {};
  try {
    const response = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_CUSTOMER,
      customerParams
    );
    results.customer = { success: true, response };
  } catch (error) {
    console.error(
      "EmailJS customer gagal:",
      error.status,
      error.text || error.message
    );
    results.customer = { success: false, error };
  }
  results.admin = await sendAdminEmail(
    buildBallroomAdminEmailData(request),
    ballroomAdminEmailFields(request)
  );
  return results;
}

async function resendBallroomAdminEmail(code) {
  const user = await authReady;
  if (!user || user.email !== ADMIN_EMAIL) {
    await Swal.fire({
      icon: "error",
      title: "Akses ditolak",
      text: "Hanya admin Hotel Liliath yang dapat mengirim ulang email.",
    });
    return;
  }
  if (typeof emailjs === "undefined") {
    await Swal.fire({
      icon: "error",
      title: "EmailJS belum dimuat",
      text: "Muat ulang dashboard lalu coba lagi.",
    });
    return;
  }
  if (!emailJSInitialized) initEmailJS();

  Swal.fire({
    title: "Mengirim ulang email...",
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading(),
  });

  const ref = db.collection("ballroomReservations").doc(code);
  let request;
  let emailJsAccepted = false;
  try {
    const snapshot = await ref.get();
    if (!snapshot.exists) throw new Error("Reservasi ballroom tidak ditemukan.");
    request = snapshot.data();

    const result = await sendAdminEmail(
      buildBallroomAdminEmailData(request),
      ballroomAdminEmailFields(request)
    );
    if (!result.success) {
      throw typeof result.error === "string"
        ? new Error(result.error)
        : result.error || new Error("Email admin gagal dikirim.");
    }
    const response = result.response;
    if (response.status !== 200) {
      throw new Error(`EmailJS mengembalikan status ${response.status}.`);
    }
    emailJsAccepted = true;

    const sentAt = new Date().toISOString();
    const emailStatus = {
      adminEmailSent: true,
      adminEmailSentAt: sentAt,
      adminEmailProviderStatus: response.status,
      adminEmailProviderText: response.text || "",
      adminEmailError: null,
      adminEmailLastAttemptAt: sentAt,
    };
    await ref.set(emailStatus, { merge: true });
    if (request.userId) {
      await db.collection("users").doc(request.userId)
        .collection("ballroomReservations").doc(code)
        .set(emailStatus, { merge: true });
    }

    Swal.close();
    await Swal.fire({
      icon: "info",
      title: "Terkirim ke Gmail Admin",
      text: `Notifikasi ballroom dikirim ke ${ADMIN_EMAIL}.`,
      confirmButtonColor: "#c9a227",
    });
    await loadAdminDashboard();
  } catch (error) {
    console.error(
      "Kirim ulang email ballroom gagal:",
      error.status,
      error.text || error.message
    );
    if (emailJsAccepted) {
      Swal.close();
      await Swal.fire({
        icon: "warning",
        title: "Status belum diperbarui",
        text: error.message || "EmailJS sudah menerima permintaan, tetapi status Firestore gagal diperbarui.",
        confirmButtonColor: "#c9a227",
      });
      return;
    }

    const emailStatus = {
      adminEmailSent: false,
      adminEmailProviderStatus: error.status || null,
      adminEmailProviderText: error.text || "",
      adminEmailError: {
        status: error.status || null,
        text: error.text || error.message || "EmailJS gagal mengirim email.",
      },
      adminEmailLastAttemptAt: new Date().toISOString(),
    };
    if (request) {
      try {
        await ref.set(emailStatus, { merge: true });
        if (request.userId) {
          await db.collection("users").doc(request.userId)
            .collection("ballroomReservations").doc(code)
            .set(emailStatus, { merge: true });
        }
      } catch (saveError) {
        console.error("Gagal menyimpan status email ballroom:", saveError);
      }
    }
    Swal.close();
    await Swal.fire({
      icon: "error",
      title: "Email gagal dikirim",
      text: error.text || error.message || "Periksa pengaturan EmailJS.",
      confirmButtonColor: "#c9a227",
    });
    await loadAdminDashboard();
  }
}

async function sendBallroomApprovalEmail(request) {
  if (typeof emailjs === "undefined") return { success: false };
  if (!emailJSInitialized) initEmailJS();

  const paymentUrl = getBallroomPaymentUrl(request.code);
  const params = {
    to_email: request.email,
    to_name: request.name,
    name: request.name,
    email: request.email,
    phone: request.phone,
    bookingCode: request.code,
    roomType: request.ballroomName,
    floor: request.floor,
    guests: request.guests,
    checkinFormatted: formatDateID(request.eventDate),
    checkoutFormatted: `${request.startTime} - ${request.endTime}`,
    totalFormatted: formatCurrency(request.finalPrice),
    specialRequest: request.adminNote || "Silakan lakukan pembayaran sebelum tenggat waktu.",
    paymentUrl,
    subject: `Jawaban Reservasi Ballroom - ${request.code}`,
    message: `Permintaan Anda telah dikonfirmasi. Harga final ${formatCurrency(request.finalPrice)}. Silakan bayar melalui: ${paymentUrl}`,
    paymentDeadline: request.paymentDeadline
      ? new Date(request.paymentDeadline).toLocaleString("id-ID", {
          dateStyle: "full",
          timeStyle: "short",
        })
      : "-",
    from_name: "Hotel Liliath",
  };

  try {
    const response = await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_CUSTOMER, params);
    return { success: true, response, paymentUrl };
  } catch (error) {
    return { success: false, error, paymentUrl };
  }
}

function getBallroomPaymentUrl(code) {
  const paymentUrl = new URL("ballroom-payment.html", window.location.href);
  paymentUrl.searchParams.set("code", code);
  return paymentUrl.href;
}

async function initCustomerInboxPage() {
  const inboxRoot = document.getElementById("customerInboxRoot");
  if (!inboxRoot) return;

  const user = await authReady;
  if (!user) {
    renderLoginRequired(inboxRoot, "Login untuk melihat pesan dan link pembayaran reservasi.");
    return;
  }

  inboxRoot.innerHTML = `
    <div class="inbox-loading">
      <span class="spinner-border text-warning" role="status"></span>
      <p>Memuat inbox...</p>
    </div>`;

  try {
    const snapshot = await db.collection("users").doc(user.uid)
      .collection("ballroomReservations").get();
    const approvals = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter((item) => item.finalPrice > 0 && (
        item.paymentUrl ||
        item.status === "Menunggu Pembayaran" ||
        item.paymentStatus === "Menunggu Pembayaran" ||
        item.paymentStatus === "Sudah Dibayar"
      ))
      .sort((a, b) => String(b.approvedAt || "").localeCompare(String(a.approvedAt || "")));

    if (!approvals.length) {
      inboxRoot.innerHTML = `
        <div class="inbox-empty">
          <span class="inbox-empty-icon"><i class="fas fa-envelope-open-text"></i></span>
          <h2>Belum ada pesan</h2>
          <p>Pesan konfirmasi dan link pembayaran ballroom akan muncul di sini.</p>
          <a class="btn btn-luxury" href="ballroom.html">Lihat Ballroom</a>
        </div>`;
      return;
    }

    inboxRoot.innerHTML = approvals.map((item) => {
      const code = item.code || item.id;
      const isPaid = item.paymentStatus === "Sudah Dibayar";
      const deadline = item.paymentDeadline
        ? new Date(item.paymentDeadline).toLocaleString("id-ID", {
            dateStyle: "medium",
            timeStyle: "short",
          })
        : "-";
      return `
        <article class="inbox-message-card ${isPaid ? "is-paid" : ""}">
          <div class="inbox-message-heading">
            <span class="inbox-message-icon"><i class="fas ${isPaid ? "fa-check" : "fa-credit-card"}"></i></span>
            <div>
              <span class="inbox-message-kicker">${isPaid ? "Pembayaran diterima" : "Reservasi disetujui"}</span>
              <h2>${Validator.sanitize(item.ballroomName || "Reservasi Ballroom")}</h2>
            </div>
            <span class="inbox-message-status">${isPaid ? "Lunas" : "Menunggu pembayaran"}</span>
          </div>
          <div class="inbox-message-details">
            <div><span>Kode reservasi</span><strong>${Validator.sanitize(code)}</strong></div>
            <div><span>Tanggal acara</span><strong>${formatDateID(item.eventDate)}</strong></div>
            <div><span>Waktu</span><strong>${Validator.sanitize(item.startTime || "-")} - ${Validator.sanitize(item.endTime || "-")}</strong></div>
            <div><span>Total pembayaran</span><strong>${formatCurrency(item.finalPrice)}</strong></div>
            <div><span>Batas pembayaran</span><strong>${deadline}</strong></div>
          </div>
          ${item.adminNote ? `<p class="inbox-admin-note">${Validator.sanitize(item.adminNote)}</p>` : ""}
          ${isPaid
            ? '<div class="inbox-paid-note"><i class="fas fa-check-circle"></i> Pembayaran Anda sudah terkonfirmasi.</div>'
            : `<a class="btn btn-luxury inbox-pay-button" href="ballroom-payment.html?code=${encodeURIComponent(code)}"><i class="fas fa-lock me-2"></i>Lanjutkan Pembayaran</a>`}
        </article>`;
    }).join("");
  } catch (error) {
    console.error("Gagal memuat inbox pelanggan:", error);
    inboxRoot.innerHTML = `
      <div class="inbox-error">
        <h2>Inbox tidak dapat dimuat</h2>
        <p>${Validator.sanitize(error.message || "Periksa koneksi dan izin akun Anda.")}</p>
        <button class="btn btn-luxury" type="button" onclick="initCustomerInboxPage()">Coba Lagi</button>
      </div>`;
  }
}

function initBallroomPage() {
  const ballroomRoot = document.getElementById("ballroomReservationRoot");
  if (!ballroomRoot) return;

  authReady.then((user) => {
    if (!user) return;
    const nameInput = document.getElementById("ballroomGuestName");
    const emailInput = document.getElementById("ballroomGuestEmail");
    if (nameInput && !nameInput.value) nameInput.value = user.displayName || "";
    if (emailInput && !emailInput.value) emailInput.value = user.email || "";
  });

  const cardsContainer = document.getElementById("ballroomCards");
  const ballroomSelect = document.getElementById("ballroomType");
  if (cardsContainer) {
    cardsContainer.innerHTML = Object.values(ballroomCatalog).map((room) => `
      <div class="col-lg-4" data-aos="fade-up">
        <article class="ballroom-card">
          <img src="${room.image}" alt="${room.name}" />
          <div class="ballroom-card-content">
            <span class="ballroom-category">${room.floor}</span>
            <h3>${room.name}</h3>
            <p>${room.description}</p>
            <div class="ballroom-specs">
              <span><i class="fas fa-ruler-combined"></i>${room.size}</span>
              <span><i class="fas fa-users"></i>Hingga ${room.capacity.toLocaleString("id-ID")} pax</span>
            </div>
            <button type="button" class="btn btn-luxury w-100" data-ballroom="${room.slug}">
              Pilih Ruangan
            </button>
          </div>
        </article>
      </div>
    `).join("");
  }

  if (ballroomSelect) {
    Object.values(ballroomCatalog).forEach((room) => {
      const option = document.createElement("option");
      option.value = room.slug;
      option.textContent = `${room.name} - Rp ${room.basePrice.toLocaleString("id-ID")}`;
      ballroomSelect.appendChild(option);
    });
  }

  document.querySelectorAll("[data-ballroom]").forEach((button) => {
    button.addEventListener("click", () => {
      const room = ballroomCatalog[button.dataset.ballroom];
      if (!room) return;
      ballroomSelect.value = room.slug;
      updateBallroomPrice();
      document.getElementById("ballroomFormSection")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  const eventDate = document.getElementById("ballroomEventDate");
  if (eventDate) eventDate.min = new Date().toISOString().split("T")[0];

  ["ballroomType", "ballroomPackage", "ballroomGuests", "ballroomDecoration", "ballroomAv"].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", updateBallroomPrice);
  });
  document.getElementById("ballroomGuests")?.addEventListener("input", updateBallroomPrice);

  document.getElementById("ballroomReservationForm")?.addEventListener("submit", submitBallroomReservation);
  updateBallroomPrice();
}

function updateBallroomPrice() {
  const roomSlug = document.getElementById("ballroomType")?.value;
  const room = ballroomCatalog[roomSlug];
  if (!room) return;

  const guestCount = Math.max(1, parseInt(document.getElementById("ballroomGuests")?.value, 10) || 1);
  const packageName = document.getElementById("ballroomPackage")?.value || "basic";
  const cateringPrices = { basic: 350000, premium: 550000, luxury: 850000 };
  const cateringPrice = (cateringPrices[packageName] || 350000) * guestCount;
  const decorationPrice = document.getElementById("ballroomDecoration")?.value === "exclusive" ? 12000000 : document.getElementById("ballroomDecoration")?.value === "premium" ? 6500000 : 2500000;
  const avPrice = document.getElementById("ballroomAv")?.value === "complete" ? 8000000 : document.getElementById("ballroomAv")?.value === "standard" ? 3500000 : 0;
  const total = room.basePrice + cateringPrice + decorationPrice + avPrice;

  document.getElementById("ballroomRoomPrice").textContent = formatCurrency(room.basePrice);
  document.getElementById("ballroomCateringPrice").textContent = formatCurrency(cateringPrice);
  document.getElementById("ballroomDecorationPrice").textContent = formatCurrency(decorationPrice);
  document.getElementById("ballroomAvPrice").textContent = formatCurrency(avPrice);
  document.getElementById("ballroomTotalPrice").textContent = formatCurrency(total);
}

let isBallroomReservationSubmitting = false;

async function submitBallroomReservation(event) {
  event.preventDefault();
  if (isBallroomReservationSubmitting) return;
  if (!currentUser) {
    localStorage.setItem("pendingBallroomReservation", "true");
    Swal.fire({
      icon: "info",
      title: "Login Diperlukan",
      text: "Login terlebih dahulu untuk mengirim permintaan reservasi ballroom.",
      confirmButtonText: "Login",
      confirmButtonColor: "#c9a227",
    }).then((result) => { if (result.isConfirmed) showLoginModal(); });
    return;
  }

  const roomSlug = document.getElementById("ballroomType").value;
  const room = ballroomCatalog[roomSlug];
  if (!room) return;
  const guestCount = parseInt(document.getElementById("ballroomGuests").value, 10) || 0;
  if (guestCount > room.capacity) {
    Swal.fire({ icon: "warning", title: "Jumlah Tamu Terlampaui", text: `${room.name} maksimal menampung ${room.capacity.toLocaleString("id-ID")} tamu.` });
    return;
  }

  isBallroomReservationSubmitting = true;
  const submitButton = event.currentTarget.querySelector('button[type="submit"]');
  if (submitButton) submitButton.disabled = true;

  const guestCountInput = guestCount;
  const packageSelect = document.getElementById("ballroomPackage");
  const cateringPrices = { basic: 350000, premium: 550000, luxury: 850000 };
  const cateringPrice = (cateringPrices[packageSelect.value] || 350000) * guestCountInput;
  const decorationSelect = document.getElementById("ballroomDecoration");
  const decorationPrice = decorationSelect.value === "exclusive" ? 12000000 : decorationSelect.value === "premium" ? 6500000 : 2500000;
  const avSelect = document.getElementById("ballroomAv");
  const avPrice = avSelect.value === "complete" ? 8000000 : avSelect.value === "standard" ? 3500000 : 0;

  const request = {
    code: generateBallroomCode(),
    userId: currentUser.uid,
    name: document.getElementById("ballroomGuestName").value.trim(),
    email: document.getElementById("ballroomGuestEmail").value.trim(),
    phone: document.getElementById("ballroomGuestPhone").value.trim(),
    ballroomSlug: room.slug,
    ballroomName: room.name,
    floor: room.floor,
    size: room.size,
    capacity: room.capacity,
    eventType: document.getElementById("ballroomEventType").value,
    eventDate: document.getElementById("ballroomEventDate").value,
    startTime: document.getElementById("ballroomStartTime").value,
    endTime: document.getElementById("ballroomEndTime").value,
    guests: guestCountInput,
    packageName: packageSelect.options[packageSelect.selectedIndex].text,
    decorationName: decorationSelect.options[decorationSelect.selectedIndex].text,
    avName: avSelect.options[avSelect.selectedIndex].text,
    specialRequest: document.getElementById("ballroomSpecialRequest").value.trim(),
    roomPrice: room.basePrice,
    cateringPrice,
    decorationPrice,
    avPrice,
    estimatedTotal: room.basePrice + cateringPrice + decorationPrice + avPrice,
    finalPrice: 0,
    status: "Menunggu Konfirmasi Admin",
    paymentStatus: "Belum Dibayar",
    createdAt: new Date().toISOString(),
  };

  Swal.fire({ title: "Mengirim Permintaan...", allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  let reservationSaved = false;
  try {
    const reservationRef = db.collection("ballroomReservations").doc(request.code);
    const userReservationRef = db.collection("users").doc(currentUser.uid)
      .collection("ballroomReservations").doc(request.code);
    const reservationBatch = db.batch();
    reservationBatch.set(reservationRef, request);
    reservationBatch.set(userReservationRef, request);
    await reservationBatch.commit();
    reservationSaved = true;

    try {
      localStorage.setItem("lastBallroomRequest", JSON.stringify(request));
    } catch (error) {
      console.warn("Permintaan tersimpan, tetapi tidak dapat disimpan di browser:", error);
    }

    const emailResults = await sendBallroomRequestEmails(request);
    const adminEmailSent = emailResults.admin?.success === true &&
      emailResults.admin.response?.status === 200;
    const customerEmailSent = emailResults.customer?.success === true &&
      emailResults.customer.response?.status === 200;
    const adminEmailError = emailResults.admin?.error
      ? {
          status: emailResults.admin.error.status || null,
          text: emailResults.admin.error.text ||
            emailResults.admin.error.message ||
            "EmailJS gagal mengirim email admin.",
        }
      : adminEmailSent
      ? null
      : {
          status: emailResults.admin?.response?.status || null,
          text: emailResults.admin?.response?.text ||
            "EmailJS tidak mengonfirmasi pengiriman email admin.",
        };
    const emailDelivery = {
      adminEmailSent,
      customerEmailSent,
      adminEmailError,
      adminEmailProviderStatus: emailResults.admin?.response?.status || null,
      adminEmailProviderText: emailResults.admin?.response?.text || "",
      adminEmailSentAt: adminEmailSent ? new Date().toISOString() : null,
      adminEmailLastAttemptAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    let emailStatusSaved = true;
    try {
      const emailStatusBatch = db.batch();
      emailStatusBatch.set(reservationRef, emailDelivery, { merge: true });
      emailStatusBatch.set(userReservationRef, emailDelivery, { merge: true });
      await emailStatusBatch.commit();
    } catch (error) {
      emailStatusSaved = false;
      console.error("Permintaan tersimpan, tetapi status email gagal diperbarui:", error);
    }

    Object.assign(request, emailDelivery);
    try {
      localStorage.setItem("lastBallroomRequest", JSON.stringify(request));
    } catch (error) {
      console.warn("Status email tidak dapat disimpan di browser:", error);
    }
    Swal.close();
    await Swal.fire({
      icon: adminEmailSent && emailStatusSaved ? "success" : "warning",
      title: "Permintaan Tersimpan",
      html: `
        <p>Kode Permintaan: <strong>${request.code}</strong></p>
        ${adminEmailSent
          ? `<p>Notifikasi ballroom dikirim ke Gmail admin (${ADMIN_EMAIL}).${emailStatusSaved ? "" : " Status pengiriman belum tersimpan."}</p>`
          : `<p style="color:#b45309">Data tersimpan, tetapi notifikasi email admin gagal. Admin tetap dapat melihatnya di dashboard.</p><p><strong>Detail:</strong> ${Validator.sanitize(adminEmailError?.text || "Periksa konfigurasi EmailJS.")}${adminEmailError?.status ? ` (HTTP ${adminEmailError.status})` : ""}</p>`}
      `,
      confirmButtonColor: "#c9a227",
    });
    window.location.href = `ballroom-confirmation.html?code=${encodeURIComponent(request.code)}`;
  } catch (error) {
    console.error(
      reservationSaved
        ? "Ballroom reservation saved, but follow-up processing failed:"
        : "Ballroom reservation save failed:",
      error
    );
    Swal.close();
    if (reservationSaved) {
      await Swal.fire({
        icon: "warning",
        title: "Permintaan Sudah Tersimpan",
        html: `<p>Kode Permintaan: <strong>${request.code}</strong></p><p>Pemesanan sudah tercatat, tetapi ada langkah lanjutan yang gagal. Kamu tetap bisa membuka halaman konfirmasi.</p>`,
        confirmButtonText: "Lihat Konfirmasi",
        confirmButtonColor: "#c9a227",
      });
      window.location.href = `ballroom-confirmation.html?code=${encodeURIComponent(request.code)}`;
      return;
    }
    await Swal.fire({
      icon: "error",
      title: "Reservasi Belum Tersimpan",
      text: error.message || "Terjadi masalah saat menyimpan permintaan. Silakan coba kembali.",
      confirmButtonColor: "#c9a227",
    });
  } finally {
    isBallroomReservationSubmitting = false;
    if (submitButton) submitButton.disabled = false;
  }
}

async function initBallroomAdminPage() {
  const adminRoot = document.getElementById("ballroomAdminRoot");
  if (!adminRoot) return;

  const user = await authReady;
  if (!user || user.email !== ADMIN_EMAIL) {
    renderLoginRequired(
      adminRoot,
      user ? "Akun ini bukan admin." : "Halaman ini hanya untuk admin."
    );
    return;
  }

  const list = document.getElementById("ballroomAdminList");
  const snapshot = await db.collection("ballroomReservations").orderBy("createdAt", "desc").limit(30).get();
  const requests = snapshot.docs.map((doc) => doc.data());
  if (requests.length === 0) {
    list.innerHTML = '<div class="empty-state">Belum ada permintaan ballroom.</div>';
    return;
  }

  list.innerHTML = requests.map((request) => `
    <button type="button" class="admin-request-card" data-code="${request.code}">
      <span><strong>${request.code}</strong><small>${request.name} - ${request.ballroomName}</small></span>
      <span class="status-badge">${request.status}</span>
    </button>
  `).join("");

  document.querySelectorAll(".admin-request-card").forEach((card) => {
    card.addEventListener("click", async () => {
      const request = requests.find((item) => item.code === card.dataset.code);
      if (!request) return;
      document.getElementById("adminCode").value = request.code;
      document.getElementById("adminName").value = request.name;
      document.getElementById("adminEmail").value = request.email;
      document.getElementById("adminBallroom").value = `${request.ballroomName} - ${formatDateID(request.eventDate)}`;
      document.getElementById("adminFinalPrice").value = request.estimatedTotal;
      document.getElementById("adminNote").value = request.adminNote || "";
      document.getElementById("ballroomAdminForm").style.display = "block";
    });
  });

  document.getElementById("ballroomAdminForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const code = document.getElementById("adminCode").value;
    const finalPrice = parseInt(document.getElementById("adminFinalPrice").value, 10) || 0;
    const adminNote = document.getElementById("adminNote").value.trim();
    const paymentDeadline = document.getElementById("adminDeadline").value;

    Swal.fire({ title: "Memproses Jawaban...", allowOutsideClick: false, didOpen: () => Swal.showLoading() });
    const ref = db.collection("ballroomReservations").doc(code);
    const snapshot = await ref.get();
    const request = snapshot.data();
    const paymentUrl = getBallroomPaymentUrl(code);
    const updated = {
      ...request,
      finalPrice,
      adminNote,
      paymentDeadline,
      paymentUrl,
      status: "Menunggu Pembayaran",
      paymentStatus: "Menunggu Pembayaran",
      approvedAt: new Date().toISOString(),
    };
    await ref.set(updated, { merge: true });
    await db.collection("users").doc(request.userId).collection("ballroomReservations").doc(code).set(updated, { merge: true });
    const emailResult = await sendBallroomApprovalEmail(updated);
    Swal.close();
    Swal.fire({
      icon: emailResult.success ? "success" : "warning",
      title: "Reservasi Dikonfirmasi",
      text: emailResult.success
        ? "Link pembayaran sudah tersedia di Inbox akun pelanggan."
        : "Konfirmasi tersimpan. Link pembayaran tersedia di Inbox pelanggan, tetapi email notifikasi gagal dikirim.",
    });
  });
}

async function initBallroomPaymentPage() {
  const paymentRoot = document.getElementById("ballroomPaymentRoot");
  if (!paymentRoot) return;

  const user = await authReady;
  if (!user) {
    renderLoginRequired(
      paymentRoot,
      "Login dengan akun yang dipakai saat reservasi untuk melanjutkan pembayaran."
    );
    return;
  }

  const code = new URLSearchParams(window.location.search).get("code");
  if (!code) {
    paymentRoot.innerHTML = '<div class="empty-state">Kode pembayaran tidak ditemukan.</div>';
    return;
  }
  db.collection("ballroomReservations").doc(code).get().then((doc) => {
    if (!doc.exists) {
      paymentRoot.innerHTML = '<div class="empty-state">Reservasi ballroom tidak ditemukan.</div>';
      return;
    }
    const request = doc.data();
    if (request.userId !== user.uid) {
      paymentRoot.innerHTML =
        '<div class="empty-state">Anda tidak punya akses ke reservasi ini. Pastikan login dengan akun pemesan.</div>';
      return;
    }
    paymentRoot.innerHTML = `
      <div class="payment-card">
        <span class="payment-code">${request.code}</span>
        <h1>${request.ballroomName}</h1>
        <p>${formatDateID(request.eventDate)} • ${request.startTime} - ${request.endTime}</p>
        <div class="payment-total">${formatCurrency(request.finalPrice || request.estimatedTotal)}</div>
        <p>Pilih metode untuk melihat nomor/kode pembayaran simulasi, petunjuk, dan batas waktunya.</p>
        <button type="button" id="dummyPayButton" class="btn btn-luxury w-100 mt-3">Pilih Metode &amp; Bayar</button>
      </div>
    `;

    document.getElementById("dummyPayButton").addEventListener("click", async () => {
      const button = document.getElementById("dummyPayButton");
      button.disabled = true;
      try {
        const paymentDetails = await showPaymentDialog(
          request.finalPrice || request.estimatedTotal,
          { deadline: request.paymentDeadline }
        );
        if (!paymentDetails) {
          button.disabled = false;
          return;
        }
        const updated = {
          ...request,
          status: "Terkonfirmasi",
          paymentStatus: "Sudah Dibayar",
          paymentMethod: paymentDetails.method,
          paymentProvider: paymentDetails.provider,
          paymentReference: paymentDetails.reference,
          paymentDeadline: paymentDetails.deadline,
          paidAt: new Date().toISOString(),
        };
        await db.collection("ballroomReservations").doc(code).set(updated, { merge: true });
        if (request.userId) {
          await db.collection("users").doc(request.userId).collection("ballroomReservations").doc(code).set(updated, { merge: true });
        }
        localStorage.setItem("lastBallroomPayment", JSON.stringify(updated));
        window.location.href = `ballroom-confirmation.html?code=${encodeURIComponent(code)}&paid=true`;
      } catch (error) {
        console.error("Ballroom payment error:", error);
        button.disabled = false;
        Swal.fire({
          icon: "error",
          title: "Pembayaran Gagal",
          text: error.message || "Tidak dapat menyimpan pembayaran saat ini.",
        });
      }
    });
  }).catch(() => {
    paymentRoot.innerHTML =
      '<div class="empty-state">Anda tidak punya akses ke reservasi ini. Pastikan login dengan akun pemesan.</div>';
  });
}

async function initBallroomConfirmationPage() {
  const confirmationRoot = document.getElementById("ballroomConfirmationRoot");
  if (!confirmationRoot) return;
  const params = new URLSearchParams(window.location.search);
  const user = await authReady;
  if (!user) {
    renderLoginRequired(
      confirmationRoot,
      "Silakan login untuk melihat detail reservasi."
    );
    return;
  }
  let request = params.get("code") ? null : JSON.parse(localStorage.getItem("lastBallroomRequest") || "null");

  if (params.get("code") && params.get("paid") === "true") {
    const doc = await db.collection("ballroomReservations").doc(params.get("code")).get();
    if (doc.exists) request = doc.data();
  } else if (params.get("code")) {
    const doc = await db.collection("ballroomReservations").doc(params.get("code")).get();
    if (doc.exists) request = doc.data();
  }

  if (!request) {
    confirmationRoot.innerHTML = '<div class="empty-state">Data reservasi tidak ditemukan.</div>';
    return;
  }

  if (request.userId !== user.uid && user.email !== ADMIN_EMAIL) {
    confirmationRoot.innerHTML =
      '<div class="empty-state">Anda tidak punya akses ke reservasi ini.</div>';
    return;
  }

  const paid = request.paymentStatus === "Sudah Dibayar";
  confirmationRoot.innerHTML = `
    <div class="confirmation-card">
      <div class="confirmation-icon ${paid ? "paid" : ""}"><i class="fas ${paid ? "fa-check" : "fa-envelope"}"></i></div>
      <h1>${paid ? "Pembayaran Berhasil" : "Permintaan Terkirim"}</h1>
      <p>${paid ? "Reservasi ballroom Anda telah terkonfirmasi." : "Permintaan Anda sedang menunggu konfirmasi admin."}</p>
      <div class="confirmation-grid">
        <div><small>Kode</small><strong>${request.code}</strong></div>
        <div><small>Ruangan</small><strong>${request.ballroomName}</strong></div>
        <div><small>Tanggal</small><strong>${formatDateID(request.eventDate)}</strong></div>
        <div><small>Waktu</small><strong>${request.startTime} - ${request.endTime}</strong></div>
        <div><small>Tamu</small><strong>${request.guests} pax</strong></div>
        <div><small>Status</small><strong>${Validator.sanitize(request.status || "-")}</strong></div>
        ${paid ? `<div><small>Metode</small><strong>${Validator.sanitize(request.paymentMethod || "-")} - ${Validator.sanitize(request.paymentProvider || "-")}</strong></div>` : ""}
        ${paid && request.paymentReference ? `<div><small>Kode pembayaran</small><strong>${Validator.sanitize(request.paymentReference)}</strong></div>` : ""}
        ${paid && request.paymentDeadline ? `<div><small>Batas waktu</small><strong>${Validator.sanitize(new Date(request.paymentDeadline).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" }))} WIB</strong></div>` : ""}
      </div>
      <div class="confirmation-total">${formatCurrency(paid ? request.finalPrice : request.estimatedTotal)}</div>
      ${paid ? '<p class="payment-security-note">Pembayaran ini merupakan simulasi dan tidak memproses transaksi sungguhan.</p>' : ""}
      <a href="index.html" class="btn btn-luxury">Kembali ke Beranda</a>
    </div>
  `;
}

// ============================================================

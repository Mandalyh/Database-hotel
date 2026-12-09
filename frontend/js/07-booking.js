// UPDATE TOTAL PRICE
// ============================================================
function getBreakfastRate(roomType) {
  return BREAKFAST_PRICE_PER_PERSON_PER_NIGHT[roomType] || 150000;
}

function calculateBreakfastPrice(roomType, guestCount, nights) {
  const guests = Math.max(1, parseInt(guestCount, 10) || 1);
  return guests * nights * getBreakfastRate(roomType);
}

function updateTotalPrice() {
  const roomType = DOM.get("roomType")?.value;
  const checkin = DOM.get("checkinDate")?.value;
  const checkout = DOM.get("checkoutDate")?.value;
  const breakfastPricingHint = DOM.get("breakfastPricingHint");

  if (breakfastPricingHint) {
    breakfastPricingHint.textContent = roomType
      ? `${formatCurrency(getBreakfastRate(roomType))} / orang / malam · 2 tamu ${formatCurrency(getBreakfastRate(roomType) * 2)} / malam`
      : "Pilih tipe kamar untuk melihat harga sarapan.";
  }

  if (!roomType || !checkin || !checkout) {
    DOM.setText("roomPriceDisplay", "Rp 0");
    DOM.setText("breakfastPrice", "Rp 0");
    DOM.setDisplay("breakfastRow", "none");
    DOM.setDisplay("addonsRow", "none");
    DOM.setDisplay("eventsRow", "none");
    DOM.setDisplay("discountRow", "none");
    DOM.setDisplay("rewardDiscountRow", "none");
    DOM.setText("nightsInfo", "(0 malam)");
    DOM.setText("totalPrice", "Rp 0");
    DOM.setText("pointsEarned", "+0 Poin");
    currentTotalPrice = 0;
    return;
  }

  const checkinDate = new Date(checkin);
  const checkoutDate = new Date(checkout);

  if (checkoutDate <= checkinDate) {
    DOM.setText("nightsInfo", "(Tanggal tidak valid)");
    DOM.setText("breakfastPrice", "Rp 0");
    DOM.setDisplay("breakfastRow", "none");
    DOM.setText("totalPrice", "Rp 0");
    currentTotalPrice = 0;
    return;
  }

  const nights = Math.ceil(
    (checkoutDate - checkinDate) / (1000 * 60 * 60 * 24)
  );
  const basePrice = (roomPrices[roomType] || 0) * nights;
  const breakfastPrice =
    DOM.get("breakfastOption")?.value === "dengan-sarapan"
      ? calculateBreakfastPrice(roomType, DOM.get("guestCount")?.value, nights)
      : 0;

  let experiencePrice = 0;
  document.querySelectorAll(".addon-checkbox:checked").forEach((cb) => {
    experiencePrice += parseInt(cb.value) || 0;
  });

  let eventPrice = 0;
  document.querySelectorAll(".event-addon-checkbox:checked").forEach((cb) => {
    const baseValue = parseInt(cb.value) || 0;
    const isPerPerson = cb.dataset.perperson === "true";

    if (isPerPerson) {
      const parentItem = cb.closest(".event-addon-item");
      const qtyInput = parentItem?.querySelector(".event-qty-input");
      const qty = qtyInput ? parseInt(qtyInput.value) || 1 : 1;
      eventPrice += baseValue * qty;
    } else {
      eventPrice += baseValue;
    }
  });

  const subtotal = basePrice + breakfastPrice + experiencePrice + eventPrice;

  DOM.setText("roomPriceDisplay", formatCurrency(basePrice));

  if (breakfastPrice > 0) {
    DOM.setDisplay("breakfastRow", "flex");
    DOM.setText("breakfastPrice", formatCurrency(breakfastPrice));
  } else {
    DOM.setDisplay("breakfastRow", "none");
  }

  if (experiencePrice > 0) {
    DOM.setDisplay("addonsRow", "flex");
    DOM.setText("addonsPrice", formatCurrency(experiencePrice));
  } else {
    DOM.setDisplay("addonsRow", "none");
  }

  if (eventPrice > 0) {
    DOM.setDisplay("eventsRow", "flex");
    DOM.setText("eventsPrice", formatCurrency(eventPrice));
  } else {
    DOM.setDisplay("eventsRow", "none");
  }

  let voucherDiscountValue = 0;
  if (appliedVoucher) {
    voucherDiscountValue =
      appliedVoucher.type === "percent"
        ? subtotal * appliedVoucher.discount
        : Math.min(appliedVoucher.discount, subtotal);

    DOM.setDisplay("discountRow", "flex");
    DOM.setText("discountLabel", `Diskon (${appliedVoucher.code})`);
    DOM.setText(
      "discountAmount",
      "- " + formatCurrency(Math.round(voucherDiscountValue))
    );
  } else {
    DOM.setDisplay("discountRow", "none");
  }

  let rewardDiscountValue = 0;
  const subtotalAfterVoucher = subtotal - voucherDiscountValue;
  const rewardData = calculateRewardDiscount(subtotalAfterVoucher);
  rewardDiscountValue = rewardData.totalDiscount;

  if (rewardDiscountValue > 0) {
    DOM.setDisplay("rewardDiscountRow", "flex");
    DOM.setHTML(
      "rewardDiscountLabel",
      '<i class="fas fa-gift me-1"></i>Reward'
    );
    DOM.setText(
      "rewardDiscountAmount",
      "- " + formatCurrency(Math.round(rewardDiscountValue))
    );
  } else {
    DOM.setDisplay("rewardDiscountRow", "none");
  }

  const totalDiscount = voucherDiscountValue + rewardDiscountValue;
  const total = Math.max(0, Math.round(subtotal - totalDiscount));

  DOM.setText("nightsInfo", `(${nights} malam)`);
  DOM.setText("totalPrice", formatCurrency(total));
  currentTotalPrice = total;

  if (currentUser && userData) {
    const points = calculatePoints(total);
    DOM.setText("pointsEarned", "+" + points.toLocaleString("id-ID") + " Poin");
  } else {
    DOM.setText("pointsEarned", "+0 Poin");
  }
}

// ============================================================
// SELECT ROOM FUNCTION
// ============================================================
function selectRoom(roomType) {
  const roomSelect = DOM.get("roomType");
  if (roomSelect) {
    roomSelect.value = roomType;
    updateTotalPrice();
  }
  setTimeout(() => {
    document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
  }, 100);
}

function selectEvent(eventId) {
  const mapping = {
    newyear: "eventNewyear",
    christmas: "eventChristmasCheck",
    jazz: "eventJazzCheck",
    wine: "eventWineCheck",
    spa: "eventSpaPkgCheck",
    staycation: "eventStaycationCheck",
    wellness: "eventWellnessCheck",
    valentine: "eventValentineCheck",
  };
  const checkbox = document.getElementById(mapping[eventId]);
  if (checkbox) {
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event("change"));
  }
  setTimeout(() => {
    document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
  }, 100);
}

function showEventDetails(eventId) {
  const eventDetails = {
    newyear: {
      title: "New Year's Eve Gala Dinner 2027",
      date: "31 Desember 2026, 19:00-01:00 WIB",
      description:
        "Gala dinner eksklusif dengan hidangan internasional, live entertainment, unlimited beverages, dan pesta kembang api dari rooftop.",
      price: "Rp 2.500.000/orang",
      location: "Grand Ballroom & Rooftop",
    },
    christmas: {
      title: "Christmas Celebration Brunch & Dinner",
      date: "25 Desember 2026, 12:00-22:00 WIB",
      description:
        "Brunch dan dinner buffet Natal dengan sajian spesial, dekorasi meriah, hiburan musikal, serta Santa Claus untuk anak-anak.",
      price: "Rp 750.000/orang",
      location: "Liliath Restaurant",
    },
    jazz: {
      title: "Weekend Jazz Night",
      date: "Setiap Sabtu, mulai pukul 20:00 WIB",
      description: "Nikmati live jazz dari musisi pilihan, suasana Sky Bar yang intim, dan dua cocktail pilihan dalam satu paket.",
      price: "Rp 350.000/orang",
      location: "Sky Bar",
    },
    wine: {
      title: "Premium Wine Tasting Night",
      date: "20 Desember 2026, pukul 19:00 WIB",
      description: "Sesi pencicipan delapan wine premium bersama sommelier profesional, disertai penjelasan aroma dan food pairing.",
      price: "Rp 1.200.000/orang",
      location: "Wine Lounge",
    },
    spa: {
      title: "Holiday Spa Retreat Package",
      date: "1-31 Desember 2026",
      description: "Paket perawatan spa lengkap untuk relaksasi liburan, termasuk treatment pilihan, aromaterapi, dan akses fasilitas wellness.",
      price: "Rp 1.400.000/paket",
      location: "Liliath Spa",
    },
    staycation: {
      title: "New Year Staycation Package",
      date: "30 Desember 2026 sampai 2 Januari 2027",
      description: "Menginap dua malam di Executive Suite dengan sarapan, akses New Year's Eve Party, dan late checkout hingga pukul 16.00.",
      price: "Rp 5.500.000/paket",
      location: "Executive Suite",
    },
    wellness: {
      title: "January Wellness Detox Program",
      date: "Januari 2027",
      description: "Program three days two nights berisi healthy meals, yoga, sesi mindfulness, dan berbagai pilihan treatment spa.",
      price: "Rp 8.500.000/paket",
      location: "Liliath Wellness Center",
    },
    valentine: {
      title: "Valentine's Day Special 2027",
      date: "14 Februari 2027",
      description: "Paket romantis untuk pasangan berisi romantic dinner, couple spa, dekorasi bunga, dan rose petal turndown service.",
      price: "Rp 3.500.000/couple",
      location: "Grand Ballroom & Restaurant",
    },
  };
  const event = eventDetails[eventId];
  if (!event || typeof Swal === "undefined") return;
  Swal.fire({
    title: event.title,
    html: `<p>${event.description}</p><p><i class="fas fa-calendar me-1"></i>${event.date}</p><p><i class="fas fa-tag me-1"></i>${event.price}</p><p><i class="fas fa-map-marker-alt me-1"></i>${event.location}</p>`,
    confirmButtonColor: "#c9a227",
    confirmButtonText: "Reservasi",
  }).then((result) => {
    if (result.isConfirmed) selectEvent(eventId);
  });
}

function bookRoom(type) {
  if (!currentUser) {
    localStorage.setItem("pendingRoomBooking", type);
    Swal.fire({
      icon: "info",
      title: "Login Diperlukan",
      text: "Silakan login sebelum melanjutkan pemesanan kamar.",
      confirmButtonText: "Login",
      confirmButtonColor: "#c9a227",
    }).then((result) => {
      if (result.isConfirmed) showLoginModal();
    });
    return;
  }

  localStorage.removeItem("pendingRoomBooking");
  localStorage.setItem("pendingRoomType", type);
  window.location.href = `index.html#booking`;
}

// ============================================================
// RESET BOOKING FORM
// ============================================================
function resetBookingForm() {
  const form =
    document.getElementById("reservationForm") ||
    document.getElementById("bookingForm");
  if (form) form.reset();

  appliedVoucher = null;
  currentTotalPrice = 0;

  document
    .querySelectorAll(
      ".addon-checkbox, .event-addon-checkbox, input[name='selectedRewards']"
    )
    .forEach((cb) => {
      cb.checked = false;
    });

  document.querySelectorAll(".event-addon-qty").forEach((el) => {
    el.style.display = "none";
  });

  const voucherStatus = DOM.get("voucherStatus");
  const voucherInput = DOM.get("voucherInput");
  if (voucherStatus) voucherStatus.innerHTML = "";
  if (voucherInput) voucherInput.value = "";

  const rewardPreview = DOM.get("selectedRewardsPreview");
  if (rewardPreview) rewardPreview.style.display = "none";

  if (currentUser) {
    const guestName = DOM.get("guestName");
    const guestEmail = DOM.get("guestEmail");
    if (guestName) guestName.value = currentUser.displayName || "";
    if (guestEmail) guestEmail.value = currentUser.email || "";
  }

  updateTotalPrice();

  if (currentUser) {
    renderAvailableRewardsInForm();
  }
}

// ============================================================
// HANDLE RESERVATION SUBMIT - FIXED VERSION
// ============================================================
async function handleReservationSubmit(e) {
  e.preventDefault();

  if (!currentUser) {
    Swal.fire({
      icon: "info",
      title: "Login Diperlukan",
      text: "Silakan login terlebih dahulu sebelum menyelesaikan reservasi.",
      confirmButtonText: "Login",
      confirmButtonColor: "#c9a227",
    }).then((result) => {
      if (result.isConfirmed) showLoginModal();
    });
    return;
  }

  // Prevent double submission
  if (isProcessingBooking) {
    showNotification("Reservasi sedang diproses...", "warning");
    return;
  }

  console.log("📝 Starting reservation process...");

  // Get form values
  const formData = {
    name: Validator.sanitize(DOM.get("guestName")?.value?.trim() || ""),
    email: DOM.get("guestEmail")?.value?.trim() || "",
    phone: DOM.get("guestPhone")?.value?.trim() || "",
    roomType: DOM.get("roomType")?.value || "",
    checkin: DOM.get("checkinDate")?.value || "",
    checkout: DOM.get("checkoutDate")?.value || "",
    guestCount: DOM.get("guestCount")?.value || "1",
    roomPreference: DOM.get("roomPreference")?.value || "Bebas Merokok",
    bedType: DOM.get("bedType")?.value || "Double Bed",
    breakfastOption: DOM.get("breakfastOption")?.value || "tanpa-sarapan",
    specialRequest: Validator.sanitize(
      DOM.get("specialRequest")?.value?.trim() || ""
    ),
  };

  console.log("📋 Form data:", formData);

  // Validate
  const errors = Validator.validateBooking(formData);
  if (errors.length > 0) {
    Swal.fire({
      icon: "warning",
      title: "Data Belum Lengkap",
      html: errors.map((err) => `<p>• ${err}</p>`).join(""),
      confirmButtonColor: "#c9a227",
    });
    return;
  }

  // Validate dates
  const checkinDate = new Date(formData.checkin);
  const checkoutDate = new Date(formData.checkout);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (checkinDate < today) {
    Swal.fire({
      icon: "warning",
      title: "Tanggal Tidak Valid",
      text: "Tanggal check-in tidak boleh di masa lalu",
      confirmButtonColor: "#c9a227",
    });
    return;
  }

  if (checkoutDate <= checkinDate) {
    Swal.fire({
      icon: "warning",
      title: "Tanggal Tidak Valid",
      text: "Tanggal check-out harus setelah tanggal check-in",
      confirmButtonColor: "#c9a227",
    });
    return;
  }

  // Set processing flag
  isProcessingBooking = true;

  const nights = Math.ceil(
    (checkoutDate - checkinDate) / (1000 * 60 * 60 * 24)
  );
  const guestCount = Math.max(1, parseInt(formData.guestCount, 10) || 1);
  const breakfastPrice =
    formData.breakfastOption === "dengan-sarapan"
      ? calculateBreakfastPrice(formData.roomType, guestCount, nights)
      : 0;

  // Get add-ons
  const addons = [];
  let addonsTotalPrice = 0;
  document.querySelectorAll(".addon-checkbox:checked").forEach((cb) => {
    const addonName =
      cb.dataset.name ||
      cb.nextElementSibling?.querySelector(".addon-name")?.textContent ||
      "Add-on";
    addons.push(addonName);
    addonsTotalPrice += parseInt(cb.value) || 0;
  });

  // Get events
  const events = [];
  let eventTotalPrice = 0;
  document.querySelectorAll(".event-addon-checkbox:checked").forEach((cb) => {
    const eventName = cb.dataset.name || "Event";
    const baseValue = parseInt(cb.value) || 0;
    const isPerPerson = cb.dataset.perperson === "true";

    let qty = 1;
    let eventPrice = baseValue;

    if (isPerPerson) {
      const qtyInput = cb
        .closest(".event-addon-item")
        ?.querySelector(".event-qty-input");
      qty = qtyInput ? parseInt(qtyInput.value) || 1 : 1;
      eventPrice = baseValue * qty;
    }

    events.push({ name: eventName, quantity: qty, price: eventPrice });
    eventTotalPrice += eventPrice;
  });

  // Get selected rewards - FIXED: Validasi ulang
  const selectedRewards = getSelectedRewardsData();
  let rewardDiscountValue = 0;

  if (selectedRewards.length > 0) {
    const subtotal =
      (roomPrices[formData.roomType] || 0) * nights +
      breakfastPrice +
      addonsTotalPrice +
      eventTotalPrice;
    let subtotalAfterVoucher = subtotal;

    if (appliedVoucher) {
      const voucherDiscount =
        appliedVoucher.type === "percent"
          ? subtotal * appliedVoucher.discount
          : appliedVoucher.discount;
      subtotalAfterVoucher = subtotal - voucherDiscount;
    }

    const rewardCalc = calculateRewardDiscount(subtotalAfterVoucher);
    rewardDiscountValue = rewardCalc.totalDiscount;
  }

  // Generate booking data
  const bookingCode = generateBookingCode();
  const assigned = getAvailableRoom(formData.roomType);
  const pointsEarnedValue = currentUser
    ? calculatePoints(currentTotalPrice)
    : 0;

  let voucherDiscountAmount = 0;
  if (appliedVoucher) {
    const subtotal =
      (roomPrices[formData.roomType] || 0) * nights +
      breakfastPrice +
      addonsTotalPrice +
      eventTotalPrice;
    voucherDiscountAmount =
      appliedVoucher.type === "percent"
        ? subtotal * appliedVoucher.discount
        : Math.min(appliedVoucher.discount, subtotal);
  }

  const bookingData = {
    bookingCode,
    name: formData.name,
    email: formData.email,
    phone: formData.phone,
    roomType: formData.roomType,
    roomPreference: formData.roomPreference,
    bedType: formData.bedType,
    breakfastOption: formData.breakfastOption,
    breakfastPrice,
    roomNumber: assigned.nomor,
    floor: assigned.lantai,
    checkin: formData.checkin,
    checkout: formData.checkout,
    nights,
    guests: guestCount,
    totalPrice: currentTotalPrice,
    specialRequest: formData.specialRequest,
    addons,
    addonsTotalPrice,
    events,
    eventTotalPrice,
    voucherCode: appliedVoucher?.code || null,
    voucherDiscount: appliedVoucher?.discount || 0,
    voucherDiscountAmount: Math.round(voucherDiscountAmount),
    usedRewards: selectedRewards.map((r) => ({
      id: r.id,
      name: r.name,
      value: r.value,
      discountPercent: r.discountPercent,
      isDiscount: r.isDiscount,
      isUpgrade: r.isUpgrade,
      isFreeNight: r.isFreeNight,
    })),
    rewardDiscountAmount: Math.round(rewardDiscountValue),
    pointsEarned: pointsEarnedValue,
    createdAt: new Date().toISOString(),
    status: "confirmed",
    userId: currentUser?.uid || null,
  };

  try {
    const paymentDetails = await showPaymentDialog(currentTotalPrice);
    if (!paymentDetails) return;

    Object.assign(bookingData, {
      paymentStatus: "Sudah Dibayar",
      paymentMethod: paymentDetails.method,
      paymentProvider: paymentDetails.provider,
      paymentReference: paymentDetails.reference,
      paymentDeadline: paymentDetails.deadline,
      paidAt: new Date().toISOString(),
    });

    console.log("📝 Booking data:", bookingData);

    // Show loading
    Swal.fire({
      title: "Memproses Reservasi...",
      html: `
      <div class="d-flex flex-column align-items-center">
        <div class="spinner-border text-warning mb-3" role="status">
          <span class="visually-hidden">Loading...</span>
        </div>
        <p>Menyimpan data dan mengirim konfirmasi...</p>
      </div>
    `,
      allowOutsideClick: false,
      showConfirmButton: false,
    });

    let unlockedVouchers = [];

    // If logged in, update user data
    if (currentUser && userData) {
      console.log("👤 Updating user data...");

      await db
        .collection("users")
        .doc(currentUser.uid)
        .update({
          bookingHistory: firebase.firestore.FieldValue.arrayUnion(bookingData),
        });

      await addPointsToUser(
        pointsEarnedValue,
        `Booking ${formData.roomType} - ${bookingCode}`
      );
      unlockedVouchers = await addSpendingToUser(currentTotalPrice);

      const isReusableTierVoucher = Boolean(appliedVoucher?.minTier);
      if (
        appliedVoucher &&
        appliedVoucher.memberOnly &&
        !isReusableTierVoucher
      ) {
        await db
          .collection("users")
          .doc(currentUser.uid)
          .update({
            usedVouchers: firebase.firestore.FieldValue.arrayUnion(
              appliedVoucher.code
            ),
          });
      }

      // FIXED: Mark rewards as used BEFORE saving booking
      if (selectedRewards.length > 0) {
        const rewardIds = selectedRewards.map((r) => r.id);
        console.log("🎁 Marking rewards as used:", rewardIds);
        await markRewardsAsUsed(rewardIds, bookingCode);
      }
    }

    // Save booking to Firestore
    console.log("💾 Saving booking to Firestore...");
    await db.collection("bookings").add(bookingData);
    console.log("✅ Booking saved successfully!");

    // Send emails - FIXED: Await untuk memastikan terkirim
    console.log("📧 Sending confirmation emails...");
    const emailResults = await sendAllEmails(bookingData);
    console.log("📧 Email results:", emailResults);

    // Close loading
    Swal.close();

    // Prepare reservation detail
    const pricePerNight = roomPrices[bookingData.roomType] || 0;

    const reservationForDetail = {
      bookingId: bookingData.bookingCode,
      guestName: bookingData.name,
      email: bookingData.email,
      phone: bookingData.phone,
      roomType: bookingData.roomType,
      roomNumber: bookingData.roomNumber,
      floor: bookingData.floor,
      pricePerNight: pricePerNight,
      checkinDate: bookingData.checkin,
      checkoutDate: bookingData.checkout,
      nights: bookingData.nights,
      guests: bookingData.guests,
      specialRequests: bookingData.specialRequest,
      experiences: bookingData.addons,
      experiencePrice: bookingData.addonsTotalPrice,
      events: bookingData.events.map((e) => `${e.name} (${e.quantity} orang)`),
      eventPrice: bookingData.eventTotalPrice,
      basePrice: pricePerNight * bookingData.nights,
      voucherCode: bookingData.voucherCode,
      voucherDiscountAmount: bookingData.voucherDiscountAmount,
      usedRewards: bookingData.usedRewards,
      rewardDiscountAmount: bookingData.rewardDiscountAmount,
      paymentStatus: bookingData.paymentStatus,
      paymentMethod: bookingData.paymentMethod,
      paymentProvider: bookingData.paymentProvider,
      paymentReference: bookingData.paymentReference,
      paymentDeadline: bookingData.paymentDeadline,
      paidAt: bookingData.paidAt,
      totalPrice: bookingData.totalPrice,
      pointsEarned: bookingData.pointsEarned,
      unlockedVouchers: unlockedVouchers,
      createdAt: bookingData.createdAt,
      status: "confirmed",
      emailSent: emailResults.customer?.success || false,
    };

    // Save to localStorage
    localStorage.setItem(
      "lastReservation",
      JSON.stringify(reservationForDetail)
    );

    // Reset form
    resetBookingForm();

    // Show success message with email status
    const emailStatus = emailResults.customer?.success
      ? "Email konfirmasi telah dikirim ke " + bookingData.email
      : "Catatan: Email konfirmasi mungkin memerlukan waktu beberapa menit";

    await Swal.fire({
      icon: "success",
      title: "Reservasi Berhasil!",
      html: `
        <p>Kode Booking: <strong>${bookingCode}</strong></p>
        <p>Pembayaran simulasi: <strong>${bookingData.paymentMethod} - ${bookingData.paymentProvider}</strong></p>
        <p>${emailStatus}</p>
      `,
      confirmButtonColor: "#c9a227",
      confirmButtonText: "Lihat Detail Reservasi",
    });

    // Redirect to reservation detail page
    window.location.href = "reservation-detail.html";
  } catch (error) {
    console.error("❌ Booking error:", error);
    Swal.fire({
      icon: "error",
      title: "Gagal",
      text: "Terjadi kesalahan: " + error.message,
      confirmButtonColor: "#c9a227",
    });
  } finally {
    isProcessingBooking = false;
  }
}

// ============================================================

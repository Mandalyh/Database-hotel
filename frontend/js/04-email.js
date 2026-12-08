// EMAIL FUNCTIONS - FIXED VERSION
// ============================================================
async function sendCustomerEmail(bookingData) {
  // Pastikan EmailJS sudah diinisialisasi
  if (!emailJSInitialized) {
    initEmailJS();
  }

  if (typeof emailjs === "undefined") {
    console.error("❌ EmailJS library not loaded!");
    return { success: false, error: "EmailJS not loaded" };
  }

  const templateParams = {
    to_email: bookingData.email,
    to_name: bookingData.name,
    name: bookingData.name,
    email: bookingData.email,
    phone: bookingData.phone,
    bookingCode: bookingData.bookingCode,
    roomType: bookingData.roomType,
    roomPreference: bookingData.roomPreference,
    bedType: bookingData.bedType,
    breakfastOption: bookingData.breakfastOption,
    breakfastPrice: bookingData.breakfastPrice,
    roomNumber: bookingData.roomNumber,
    floor: bookingData.floor,
    guests: bookingData.guests,
    nights: bookingData.nights,
    addons:
      bookingData.addons && bookingData.addons.length > 0
        ? bookingData.addons.join(", ")
        : "Tidak ada",
    voucherCode: bookingData.voucherCode || "Tidak ada",
    checkinFormatted: formatDateID(bookingData.checkin),
    checkoutFormatted: formatDateID(bookingData.checkout),
    totalFormatted: formatCurrency(bookingData.totalPrice),
    reply_to: bookingData.email,
    from_name: "Hotel Liliath",
  };

  console.log("📧 Sending customer email to:", bookingData.email);
  console.log("📧 Template params:", templateParams);

  try {
    const response = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_CUSTOMER,
      templateParams
    );
    console.log(
      "✅ Email konfirmasi pelanggan terkirim!",
      response.status,
      response.text
    );
    return { success: true, response };
  } catch (error) {
    console.error("❌ Gagal kirim email pelanggan:");
    console.error("   - Error:", error);
    console.error("   - Error text:", error.text || "No text");
    return { success: false, error };
  }
}

async function sendAdminEmail(bookingData, extraTemplateParams = {}) {
  if (!emailJSInitialized) {
    initEmailJS();
  }

  if (typeof emailjs === "undefined") {
    console.warn("EmailJS not loaded");
    return { success: false, error: "EmailJS not loaded" };
  }

  const templateParams = {
    to_email: ADMIN_EMAIL,
    admin_name: "Admin Hotel Liliath",
    name: bookingData.name,
    email: bookingData.email,
    phone: bookingData.phone,
    bookingCode: bookingData.bookingCode,
    roomType: bookingData.roomType,
    roomPreference: bookingData.roomPreference,
    bedType: bookingData.bedType,
    breakfastOption: bookingData.breakfastOption,
    breakfastPrice: bookingData.breakfastPrice,
    roomNumber: bookingData.roomNumber,
    floor: bookingData.floor,
    guests: bookingData.guests,
    nights: bookingData.nights,
    addons:
      bookingData.addons && bookingData.addons.length > 0
        ? bookingData.addons.join(", ")
        : "Tidak ada",
    voucherCode: bookingData.voucherCode || "Tidak ada",
    checkinFormatted: formatDateID(bookingData.checkin),
    checkoutFormatted: formatDateID(bookingData.checkout),
    totalFormatted: formatCurrency(bookingData.totalPrice),
    specialRequest: bookingData.specialRequest || "Tidak ada",
    emailSubject: `Reservasi Kamar Baru - ${bookingData.bookingCode}`,
    badgeText: "✓ Reservasi Kamar Baru Masuk",
    introText: "Ada reservasi kamar baru dalam sistem.",
    detailTitle: "DETAIL RESERVASI KAMAR",
    d1_label: "Tipe Kamar",
    d1_value: bookingData.roomType,
    d2_label: "Nomor Kamar",
    d2_value: bookingData.roomNumber,
    d3_label: "Lantai",
    d3_value: bookingData.floor,
    d4_label: "Jumlah Malam",
    d4_value: bookingData.nights,
    d5_label: "Tambahan",
    d5_value:
      bookingData.addons && bookingData.addons.length > 0
        ? bookingData.addons.join(", ")
        : "Tidak ada",
    d6_label: "Voucher",
    d6_value: bookingData.voucherCode || "Tidak ada",
    dateStartLabel: "CHECK-IN",
    dateStartValue: formatDateID(bookingData.checkin),
    dateEndLabel: "CHECK-OUT",
    dateEndValue: formatDateID(bookingData.checkout),
    totalLabel: "Total Pembayaran",
    bookingDate: new Date().toLocaleString("id-ID", {
      dateStyle: "full",
      timeStyle: "short",
    }),
    ...extraTemplateParams,
  };

  try {
    const response = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ADMIN,
      templateParams
    );
    if (Number(response.status) !== 200) {
      const error = {
        status: response.status,
        text: response.text || "EmailJS tidak mengonfirmasi penerimaan email admin.",
      };
      console.error("Email admin tidak terkonfirmasi:", {
        recipient: templateParams.to_email,
        templateId: EMAILJS_TEMPLATE_ADMIN,
        response,
      });
      return { success: false, error, response };
    }

    console.info("EmailJS menerima email admin untuk diteruskan:", {
      recipient: templateParams.to_email,
      templateId: EMAILJS_TEMPLATE_ADMIN,
      status: response.status,
      text: response.text,
    });
    return { success: true, response };
  } catch (error) {
    console.error("❌ Gagal kirim email admin:", error);
    return { success: false, error };
  }
}

async function sendAllEmails(bookingData) {
  const results = { customer: null, admin: null };

  console.log("📬 Starting email sending process...");

  try {
    // Kirim email customer
    results.customer = await sendCustomerEmail(bookingData);

    // Kirim email admin
    if (EMAILJS_TEMPLATE_ADMIN) {
      results.admin = await sendAdminEmail(bookingData);
    }

    console.log("📬 Email sending results:", {
      customerSuccess: results.customer?.success,
      adminSuccess: results.admin?.success,
    });
  } catch (error) {
    console.error("❌ Email sending error:", error);
  }

  return results;
}

// ============================================================

// UTILITY FUNCTIONS
// ============================================================
function generateBookingCode() {
  const prefix = "LIL";
  const date = new Date();
  const dateStr = date.toISOString().slice(2, 10).replace(/-/g, "");
  const timeStr = date.getTime().toString(36).slice(-4).toUpperCase();
  const random = Math.random().toString(36).substr(2, 4).toUpperCase();
  return `${prefix}${dateStr}${timeStr}${random}`;
}

function getAvailableRoom(type) {
  const rooms = availableRooms[type];
  if (!rooms || rooms.length === 0) return { nomor: "TBD", lantai: 0 };
  return rooms[Math.floor(Math.random() * rooms.length)];
}

function formatDateID(dateStr) {
  if (!dateStr) return "-";
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "-";
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDateShort(dateString) {
  if (!dateString) return "-";
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "-";
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "Mei",
      "Jun",
      "Jul",
      "Agu",
      "Sep",
      "Okt",
      "Nov",
      "Des",
    ];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  } catch (e) {
    return "-";
  }
}

function formatCurrency(amount) {
  return "Rp " + (amount || 0).toLocaleString("id-ID");
}

function showNotification(message, type = "success") {
  const existing = document.querySelector(".notification-toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = `notification-toast ${type}`;

  const icon =
    type === "success"
      ? "check-circle"
      : type === "error"
      ? "exclamation-circle"
      : "exclamation-triangle";

  toast.innerHTML = `<i class="fas fa-${icon}"></i><span>${Validator.sanitize(
    message
  )}</span>`;
  document.body.appendChild(toast);

  setTimeout(() => toast.classList.add("show"), 100);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

async function showPaymentDialog(amount, options = {}) {
  const paymentTypes = {
    virtualAccount: {
      label: "Virtual Account",
      providers: [
        { name: "BCA", prefix: "014" },
        { name: "Mandiri", prefix: "008" },
        { name: "BNI", prefix: "009" },
        { name: "BRI", prefix: "002" },
      ],
    },
    ewallet: {
      label: "E-Wallet",
      providers: ["GoPay", "OVO", "DANA", "ShopeePay", "LinkAja"].map(
        (name) => ({ name })
      ),
    },
    creditCard: {
      label: "Kartu Kredit",
      providers: ["Visa", "Mastercard", "JCB"].map((name) => ({ name })),
    },
  };
  const identifiers = {};
  const requestedDeadline = options.deadline ? new Date(options.deadline) : null;
  const deadline =
    requestedDeadline && requestedDeadline.getTime() > Date.now()
      ? requestedDeadline
      : new Date(Date.now() + 24 * 60 * 60 * 1000);
  const formatPaymentDate = (date) =>
    date.toLocaleString("id-ID", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }) + " WIB";
  const randomDigits = (length) => {
    const values = new Uint32Array(length);
    if (window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(values);
    } else {
      values.forEach((value, index) => {
        values[index] = Math.floor(Math.random() * 10);
      });
    }
    return Array.from(values, (value) => String(value % 10)).join("");
  };
  const getIdentifier = (type, provider) => {
    const key = `${type}:${provider.name}`;
    if (!identifiers[key]) {
      identifiers[key] =
        type === "virtualAccount"
          ? `${provider.prefix}${randomDigits(13)}`
          : `LIL${randomDigits(10)}`;
    }
    return identifiers[key];
  };

  const result = await Swal.fire({
    title: "Pilih Metode Pembayaran",
    html: `
      <div class="payment-dialog-content">
        <div class="payment-demo-note"><i class="fas fa-circle-info"></i> Ini adalah simulasi pembayaran. Nomor/kode tidak terhubung ke bank atau penyedia pembayaran dan tidak akan menagih dana.</div>
        <div class="payment-type-list" role="group" aria-label="Metode pembayaran">
          <button type="button" class="payment-type-option active" data-payment-type="virtualAccount"><i class="fas fa-building-columns"></i><span>Virtual Account</span></button>
          <button type="button" class="payment-type-option" data-payment-type="ewallet"><i class="fas fa-wallet"></i><span>E-Wallet</span></button>
          <button type="button" class="payment-type-option" data-payment-type="creditCard"><i class="far fa-credit-card"></i><span>Kartu Kredit</span></button>
        </div>
        <div class="payment-provider-wrap">
          <label for="paymentProvider">Pilih bank</label>
          <select id="paymentProvider" class="form-select"></select>
        </div>
        <div id="paymentCardChoices" class="payment-card-choices" style="display:none"></div>
        <div id="paymentInstructions" class="payment-instructions"></div>
        <p class="payment-amount">Total pembayaran <strong>${formatCurrency(amount)}</strong></p>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: "Simulasikan Pembayaran",
    cancelButtonText: "Batal",
    confirmButtonColor: "#c9a227",
    allowOutsideClick: false,
    customClass: { popup: "payment-dialog" },
    didOpen: (popup) => {
      const providerSelect = popup.querySelector("#paymentProvider");
      const providerWrap = popup.querySelector(".payment-provider-wrap");
      const cardChoices = popup.querySelector("#paymentCardChoices");
      const instructions = popup.querySelector("#paymentInstructions");
      let selectedType = "virtualAccount";
      let selectedProvider = paymentTypes.virtualAccount.providers[0];

      const renderInstructions = () => {
        const identifier = getIdentifier(selectedType, selectedProvider);
        const formattedDeadline = formatPaymentDate(deadline);
        const providerName = selectedProvider.name;

        if (selectedType === "virtualAccount") {
          instructions.innerHTML = `
            <h4>Virtual Account ${providerName}</h4>
            <p class="payment-reference-label">Nomor Virtual Account</p>
            <strong class="payment-reference">${identifier}</strong>
            <p class="payment-deadline"><i class="far fa-clock"></i> Batas waktu simulasi: ${formattedDeadline}</p>
            <ol><li>Buka aplikasi atau ATM ${providerName}.</li><li>Pilih menu transfer dan Virtual Account.</li><li>Masukkan nomor di atas, pastikan nominal sesuai, lalu konfirmasi.</li></ol>
          `;
        } else if (selectedType === "ewallet") {
          instructions.innerHTML = `
            <h4>Bayar dengan ${providerName}</h4>
            <p class="payment-reference-label">Kode pembayaran simulasi</p>
            <strong class="payment-reference">${identifier}</strong>
            <p class="payment-deadline"><i class="far fa-clock"></i> Batas waktu simulasi: ${formattedDeadline}</p>
            <ol><li>Buka aplikasi ${providerName} dan masuk ke menu pembayaran.</li><li>Pilih metode pembayaran/merchant, lalu masukkan kode simulasi di atas.</li><li>Periksa total pembayaran dan ikuti konfirmasi di aplikasi.</li></ol>
          `;
        } else {
          instructions.innerHTML = `
            <h4>Kartu Kredit ${providerName}</h4>
            <p>Di pembayaran sungguhan, lanjutkan ke halaman payment gateway resmi, masukkan detail kartu di sana, lalu selesaikan verifikasi OTP/3-D Secure.</p>
            <p class="payment-deadline"><i class="far fa-clock"></i> Selesaikan simulasi sebelum: ${formattedDeadline}</p>
            <p class="payment-security-note">Demo ini tidak meminta atau menyimpan nomor kartu, CVV, maupun OTP.</p>
          `;
        }
      };

      const renderProviderChoices = () => {
        const providers = paymentTypes[selectedType].providers;
        if (selectedType === "creditCard") {
          providerWrap.style.display = "none";
          cardChoices.style.display = "grid";
          cardChoices.innerHTML = providers
            .map(
              (provider) => `
                <button type="button" class="payment-brand-choice ${provider.name === selectedProvider.name ? "active" : ""}" data-brand="${provider.name}" aria-pressed="${provider.name === selectedProvider.name}">
                  <span class="payment-card-visual ${provider.name.toLowerCase()}"><span class="payment-card-chip"></span><strong>${provider.name}</strong></span>
                  <span>${provider.name}</span>
                </button>
              `
            )
            .join("");
        } else {
          providerWrap.style.display = "block";
          cardChoices.style.display = "none";
          providerSelect.innerHTML = providers
            .map(
              (provider) =>
                `<option value="${provider.name}">${provider.name}</option>`
            )
            .join("");
          selectedProvider = providers[0];
        }
        renderInstructions();
      };

      popup.querySelectorAll("[data-payment-type]").forEach((button) => {
        button.addEventListener("click", () => {
          selectedType = button.dataset.paymentType;
          selectedProvider = paymentTypes[selectedType].providers[0];
          popup
            .querySelectorAll("[data-payment-type]")
            .forEach((item) => item.classList.toggle("active", item === button));
          renderProviderChoices();
        });
      });

      providerSelect.addEventListener("change", () => {
        selectedProvider = paymentTypes[selectedType].providers.find(
          (provider) => provider.name === providerSelect.value
        );
        renderInstructions();
      });

      cardChoices.addEventListener("click", (event) => {
        const button = event.target.closest("[data-brand]");
        if (!button) return;
        selectedProvider = paymentTypes.creditCard.providers.find(
          (provider) => provider.name === button.dataset.brand
        );
        cardChoices.querySelectorAll("[data-brand]").forEach((item) => {
          const isActive = item === button;
          item.classList.toggle("active", isActive);
          item.setAttribute("aria-pressed", String(isActive));
        });
        renderInstructions();
      });

      renderProviderChoices();
    },
    preConfirm: () => {
      const activeType = Swal.getPopup().querySelector(
        "[data-payment-type].active"
      ).dataset.paymentType;
      const activeProvider =
        activeType === "creditCard"
          ? Swal.getPopup().querySelector("[data-brand].active").dataset.brand
          : Swal.getPopup().querySelector("#paymentProvider").value;
      const provider = paymentTypes[activeType].providers.find(
        (item) => item.name === activeProvider
      );
      return {
        method: paymentTypes[activeType].label,
        provider: provider.name,
        reference:
          activeType === "creditCard"
            ? ""
            : getIdentifier(activeType, provider),
        deadline: deadline.toISOString(),
      };
    },
  });

  return result.isConfirmed ? result.value : null;
}

// ============================================================
// CONNECTION MANAGER
// ============================================================
const ConnectionManager = {
  isOnline: navigator.onLine,

  init() {
    window.addEventListener("online", () => {
      this.isOnline = true;
      showNotification("Koneksi kembali tersedia", "success");
    });

    window.addEventListener("offline", () => {
      this.isOnline = false;
      showNotification("Anda sedang offline", "warning");
    });
  },
};

// ============================================================

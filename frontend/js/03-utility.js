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

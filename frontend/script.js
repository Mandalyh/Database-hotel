// ============================================================
// HOTEL LILIATH - COMPLETE JAVASCRIPT (FIXED VERSION v2)
// ============================================================

// ============================================================
// FIREBASE CONFIGURATION
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyBfOtcBW-aU_AhpKwtM61IhqARQUOgbLtA",
  authDomain: "hotel-liliath.firebaseapp.com",
  projectId: "hotel-liliath",
  storageBucket: "hotel-liliath.firebasestorage.app",
  messagingSenderId: "953048586376",
  appId: "1:953048586376:web:2486cfc17e7165fc92673d",
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Enable Firestore offline persistence
db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
  if (err.code === "failed-precondition") {
    console.warn("Firestore persistence failed: Multiple tabs open");
  } else if (err.code === "unimplemented") {
    console.warn("Firestore persistence not supported");
  }
});

// ============================================================
// EMAILJS CONFIGURATION
// ============================================================
const EMAILJS_PUBLIC_KEY = "xg6q4AIu7ByX39I1Y";
const EMAILJS_SERVICE_ID = "hotel_lili";
const EMAILJS_TEMPLATE_CUSTOMER = "template_qd3annl";
const EMAILJS_TEMPLATE_ADMIN = "template_5jvvj7r";
const ADMIN_EMAIL = "ahonoinu@gmail.com";

// Initialize EmailJS
(function () {
  if (typeof emailjs !== "undefined") {
    emailjs.init(EMAILJS_PUBLIC_KEY);
  }
})();

// ============================================================
// GLOBAL VARIABLES
// ============================================================
let currentUser = null;
let userData = null;
let currentTotalPrice = 0;
let appliedVoucher = null;
let isProcessingBooking = false;

// ============================================================
// DOM CACHE UTILITY
// ============================================================
const DOM = {
  cache: {},

  get(id) {
    if (!this.cache[id]) {
      this.cache[id] = document.getElementById(id);
    }
    return this.cache[id];
  },

  setText(id, text) {
    const el = this.get(id);
    if (el) el.textContent = text;
    return el;
  },

  setHTML(id, html) {
    const el = this.get(id);
    if (el) el.innerHTML = html;
    return el;
  },

  setStyle(id, prop, value) {
    const el = this.get(id);
    if (el) el.style[prop] = value;
    return el;
  },

  setDisplay(id, display) {
    const el = this.get(id);
    if (el) el.style.display = display;
    return el;
  },

  clearCache() {
    this.cache = {};
  },
};

// ============================================================
// INPUT VALIDATION UTILITY
// ============================================================
const Validator = {
  email(value) {
    if (!value) return false;
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(value.trim());
  },

  phone(value) {
    if (!value) return false;
    const cleaned = value.replace(/[\s\-\(\)]/g, "");
    const regex = /^(\+62|62|0)8[1-9][0-9]{7,11}$/;
    return regex.test(cleaned);
  },

  name(value) {
    if (!value) return false;
    const trimmed = value.trim();
    return trimmed.length >= 2 && trimmed.length <= 100;
  },

  sanitize(value) {
    if (!value) return "";
    return value
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#x27;")
      .replace(/\//g, "&#x2F;");
  },

  validateBooking(data) {
    const errors = [];

    if (!this.name(data.name)) {
      errors.push("Nama harus 2-100 karakter");
    }
    if (!this.email(data.email)) {
      errors.push("Format email tidak valid");
    }
    if (!this.phone(data.phone)) {
      errors.push(
        "Format nomor telepon tidak valid (gunakan format Indonesia)"
      );
    }
    if (!data.roomType) {
      errors.push("Pilih tipe kamar");
    }
    if (!data.checkin || !data.checkout) {
      errors.push("Lengkapi tanggal check-in dan check-out");
    }

    return errors;
  },
};

// ============================================================
// DEBOUNCE UTILITY
// ============================================================
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// ============================================================
// ROOM DATA
// ============================================================
const roomPrices = {
  "Deluxe Room": 850000,
  "Deluxe Twin": 900000,
  "Superior Deluxe": 1100000,
  "Executive Suite": 1500000,
  "Executive Family": 2200000,
  "Junior Suite": 1800000,
  "Honeymoon Suite": 2800000,
  "Presidential Suite": 3500000,
  "Royal Presidential": 5500000,
  "Ambassador Suite": 4500000,
  "Sky Penthouse": 15000000,
  "Royal Penthouse": 35000000,
};

const availableRooms = {
  "Deluxe Room": [
    { nomor: "501", lantai: 5 },
    { nomor: "502", lantai: 5 },
    { nomor: "503", lantai: 5 },
    { nomor: "601", lantai: 6 },
    { nomor: "602", lantai: 6 },
    { nomor: "603", lantai: 6 },
    { nomor: "701", lantai: 7 },
    { nomor: "702", lantai: 7 },
    { nomor: "703", lantai: 7 },
    { nomor: "801", lantai: 8 },
    { nomor: "802", lantai: 8 },
    { nomor: "803", lantai: 8 },
    { nomor: "901", lantai: 9 },
    { nomor: "902", lantai: 9 },
    { nomor: "903", lantai: 9 },
    { nomor: "1001", lantai: 10 },
    { nomor: "1002", lantai: 10 },
    { nomor: "1003", lantai: 10 },
  ],
  "Deluxe Twin": [
    { nomor: "504", lantai: 5 },
    { nomor: "505", lantai: 5 },
    { nomor: "604", lantai: 6 },
    { nomor: "605", lantai: 6 },
    { nomor: "704", lantai: 7 },
    { nomor: "705", lantai: 7 },
    { nomor: "804", lantai: 8 },
    { nomor: "805", lantai: 8 },
  ],
  "Superior Deluxe": [
    { nomor: "806", lantai: 8 },
    { nomor: "807", lantai: 8 },
    { nomor: "906", lantai: 9 },
    { nomor: "907", lantai: 9 },
    { nomor: "1004", lantai: 10 },
    { nomor: "1005", lantai: 10 },
    { nomor: "1101", lantai: 11 },
    { nomor: "1102", lantai: 11 },
    { nomor: "1201", lantai: 12 },
    { nomor: "1202", lantai: 12 },
  ],
  "Executive Suite": [
    { nomor: "1301", lantai: 13 },
    { nomor: "1302", lantai: 13 },
    { nomor: "1401", lantai: 14 },
    { nomor: "1402", lantai: 14 },
    { nomor: "1501", lantai: 15 },
    { nomor: "1502", lantai: 15 },
    { nomor: "1601", lantai: 16 },
    { nomor: "1602", lantai: 16 },
    { nomor: "1701", lantai: 17 },
    { nomor: "1702", lantai: 17 },
    { nomor: "1801", lantai: 18 },
    { nomor: "1802", lantai: 18 },
  ],
  "Executive Family": [
    { nomor: "1303", lantai: 13 },
    { nomor: "1403", lantai: 14 },
    { nomor: "1503", lantai: 15 },
    { nomor: "1603", lantai: 16 },
    { nomor: "1703", lantai: 17 },
    { nomor: "1803", lantai: 18 },
  ],
  "Junior Suite": [
    { nomor: "1504", lantai: 15 },
    { nomor: "1505", lantai: 15 },
    { nomor: "1604", lantai: 16 },
    { nomor: "1605", lantai: 16 },
    { nomor: "1704", lantai: 17 },
    { nomor: "1705", lantai: 17 },
    { nomor: "1804", lantai: 18 },
    { nomor: "1805", lantai: 18 },
  ],
  "Honeymoon Suite": [
    { nomor: "1806", lantai: 18 },
    { nomor: "1807", lantai: 18 },
    { nomor: "1901", lantai: 19 },
    { nomor: "1902", lantai: 19 },
    { nomor: "2001", lantai: 20 },
    { nomor: "2002", lantai: 20 },
  ],
  "Presidential Suite": [
    { nomor: "2101", lantai: 21 },
    { nomor: "2102", lantai: 21 },
    { nomor: "2201", lantai: 22 },
    { nomor: "2202", lantai: 22 },
    { nomor: "2301", lantai: 23 },
    { nomor: "2302", lantai: 23 },
    { nomor: "2401", lantai: 24 },
    { nomor: "2402", lantai: 24 },
  ],
  "Royal Presidential": [
    { nomor: "2203", lantai: 22 },
    { nomor: "2303", lantai: 23 },
    { nomor: "2403", lantai: 24 },
    { nomor: "2501", lantai: 25 },
  ],
  "Ambassador Suite": [
    { nomor: "2103", lantai: 21 },
    { nomor: "2104", lantai: 21 },
    { nomor: "2204", lantai: 22 },
    { nomor: "2304", lantai: 23 },
    { nomor: "2404", lantai: 24 },
    { nomor: "2502", lantai: 25 },
  ],
  "Sky Penthouse": [
    { nomor: "2801", lantai: 28 },
    { nomor: "2901", lantai: 29 },
  ],
  "Royal Penthouse": [{ nomor: "3001", lantai: 30 }],
};

// ============================================================
// VOUCHER SYSTEM
// ============================================================
const masterVouchers = {
  FLASH10: {
    discount: 0.1,
    type: "percent",
    message: "Flash Sale 10% berhasil!",
    minSpending: 0,
    requireLogin: false,
    description: "Diskon 10% untuk semua kamar",
  },
  NEWYEAR2025: {
    discount: 0.12,
    type: "percent",
    message: "Happy New Year! Diskon 12%!",
    minSpending: 0,
    requireLogin: false,
    expiry: "2025-01-31",
    description: "Promo Tahun Baru 2025",
  },
  WELCOME5: {
    discount: 0.05,
    type: "percent",
    message: "Welcome Voucher 5% berhasil!",
    minSpending: 0,
    requireLogin: true,
    memberOnly: true,
    description: "Voucher selamat datang untuk member baru",
  },
  MEMBER10: {
    discount: 0.1,
    type: "percent",
    message: "Member Discount 10%!",
    minSpending: 0,
    requireLogin: true,
    memberOnly: true,
    minTier: "silver",
    description: "Diskon khusus Silver Member ke atas",
  },
  GOLD15: {
    discount: 0.15,
    type: "percent",
    message: "Gold Member Exclusive 15%!",
    minSpending: 0,
    requireLogin: true,
    memberOnly: true,
    minTier: "gold",
    description: "Diskon khusus Gold Member ke atas",
  },
  PLATINUM20: {
    discount: 0.2,
    type: "percent",
    message: "Platinum VIP 20%!",
    minSpending: 0,
    requireLogin: true,
    memberOnly: true,
    minTier: "platinum",
    description: "Diskon khusus Platinum Member",
  },
  LOYAL15: {
    discount: 0.15,
    type: "percent",
    message: "Loyal Customer 15%!",
    minSpending: 5000000,
    requireLogin: true,
    memberOnly: true,
    description: "Diskon 15% setelah spending Rp 5 Juta",
  },
  VIP20: {
    discount: 0.2,
    type: "percent",
    message: "VIP Customer 20%!",
    minSpending: 10000000,
    requireLogin: true,
    memberOnly: true,
    description: "Diskon 20% setelah spending Rp 10 Juta",
  },
  ELITE25: {
    discount: 0.25,
    type: "percent",
    message: "Elite Customer 25%!",
    minSpending: 25000000,
    requireLogin: true,
    memberOnly: true,
    description: "Diskon 25% setelah spending Rp 25 Juta",
  },
  SUPREME30: {
    discount: 0.3,
    type: "percent",
    message: "Supreme Customer 30%!",
    minSpending: 50000000,
    requireLogin: true,
    memberOnly: true,
    description: "Diskon 30% setelah spending Rp 50 Juta",
  },
  CASHBACK100K: {
    discount: 100000,
    type: "fixed",
    message: "Cashback Rp 100.000!",
    minSpending: 2000000,
    requireLogin: true,
    memberOnly: true,
    minBookingAmount: 2000000,
    description: "Potongan Rp 100.000 (min. booking Rp 2 Juta)",
  },
};

// ============================================================
// MEMBERSHIP TIERS - Menggunakan lifetimePoints
// ============================================================
const membershipTiers = {
  bronze: { min: 0, max: 999, multiplier: 1, name: "Bronze", color: "#cd7f32" },
  silver: {
    min: 1000,
    max: 4999,
    multiplier: 1.5,
    name: "Silver",
    color: "#c0c0c0",
  },
  gold: {
    min: 5000,
    max: 14999,
    multiplier: 2,
    name: "Gold",
    color: "#ffd700",
  },
  platinum: {
    min: 15000,
    max: Infinity,
    multiplier: 3,
    name: "Platinum",
    color: "#e5e4e2",
  },
};

// Urutan tier untuk perbandingan
const TIER_ORDER = ["bronze", "silver", "gold", "platinum"];

// ============================================================
// REWARDS CATALOG
// ============================================================
const rewardsCatalog = {
  "spa-basic": {
    name: "Spa Treatment Basic",
    points: 2500,
    description: "60 menit relaxing massage",
    icon: "fa-spa",
    value: 500000,
    category: "wellness",
  },
  "spa-premium": {
    name: "Spa Treatment Premium",
    points: 5000,
    description: "120 menit full body treatment",
    icon: "fa-spa",
    value: 1000000,
    category: "wellness",
  },
  "room-upgrade": {
    name: "Room Upgrade",
    points: 7500,
    description: "Upgrade ke tipe kamar lebih tinggi",
    icon: "fa-arrow-up",
    value: 0,
    isUpgrade: true,
    category: "room",
  },
  "dinner-couple": {
    name: "Romantic Dinner for 2",
    points: 4000,
    description: "Candlelight dinner di restoran utama",
    icon: "fa-utensils",
    value: 800000,
    category: "dining",
  },
  "breakfast-free": {
    name: "Free Breakfast (2 Pax)",
    points: 1500,
    description: "Sarapan gratis untuk 2 orang",
    icon: "fa-coffee",
    value: 300000,
    category: "dining",
  },
  "late-checkout": {
    name: "Late Checkout (+ 4 Jam)",
    points: 2000,
    description: "Check-out diperpanjang hingga jam 16:00",
    icon: "fa-clock",
    value: 400000,
    category: "service",
  },
  "airport-transfer": {
    name: "Airport Transfer",
    points: 3000,
    description: "Antar-jemput bandara gratis",
    icon: "fa-car",
    value: 600000,
    category: "service",
  },
  "minibar-free": {
    name: "Free Minibar",
    points: 1000,
    description: "Minibar gratis selama menginap",
    icon: "fa-wine-bottle",
    value: 250000,
    category: "room",
  },
  "discount-10": {
    name: "Diskon 10%",
    points: 5000,
    description: "Potongan 10% untuk total reservasi",
    icon: "fa-percent",
    value: 0,
    isDiscount: true,
    discountPercent: 10,
    category: "discount",
  },
  "discount-15": {
    name: "Diskon 15%",
    points: 8000,
    description: "Potongan 15% untuk total reservasi",
    icon: "fa-percent",
    value: 0,
    isDiscount: true,
    discountPercent: 15,
    category: "discount",
  },
  "free-night": {
    name: "Free 1 Night Stay",
    points: 15000,
    description: "Gratis 1 malam menginap (max Deluxe)",
    icon: "fa-moon",
    value: 850000,
    isFreeNight: true,
    category: "room",
  },
};

// ============================================================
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

  setTimeout(() => {
    toast.style.animation = "slideInRight 0.3s ease reverse";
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
// EMAIL FUNCTIONS
// ============================================================
async function sendCustomerEmail(bookingData) {
  if (typeof emailjs === "undefined") {
    console.warn("EmailJS not loaded");
    return { success: false, error: "EmailJS not loaded" };
  }

  const templateParams = {
    name: bookingData.name,
    email: bookingData.email,
    phone: bookingData.phone,
    bookingCode: bookingData.bookingCode,
    roomType: bookingData.roomType,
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
    to_email: bookingData.email,
  };

  try {
    const response = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_CUSTOMER,
      templateParams
    );
    console.log("✅ Email konfirmasi pelanggan terkirim!", response.status);
    return { success: true, response };
  } catch (error) {
    console.error("❌ Gagal kirim email pelanggan:", error);
    return { success: false, error };
  }
}

async function sendAdminEmail(bookingData) {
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
    bookingDate: new Date().toLocaleString("id-ID", {
      dateStyle: "full",
      timeStyle: "short",
    }),
  };

  try {
    const response = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ADMIN,
      templateParams
    );
    console.log("✅ Email notifikasi admin terkirim!", response.status);
    return { success: true, response };
  } catch (error) {
    console.error("❌ Gagal kirim email admin:", error);
    return { success: false, error };
  }
}

async function sendAllEmails(bookingData) {
  const results = { customer: null, admin: null };

  try {
    results.customer = await sendCustomerEmail(bookingData);
    if (EMAILJS_TEMPLATE_ADMIN) {
      results.admin = await sendAdminEmail(bookingData);
    }
  } catch (error) {
    console.error("Email sending error:", error);
  }

  return results;
}

// ============================================================
// AUTHENTICATION
// ============================================================
function showLoginModal() {
  const modalEl = document.getElementById("loginModal");
  if (!modalEl) {
    console.warn("Login modal not found");
    return;
  }
  const modal = new bootstrap.Modal(modalEl);
  modal.show();
}

async function loginWithGoogle() {
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    const result = await auth.signInWithPopup(provider);
    const user = result.user;

    const userDoc = await db.collection("users").doc(user.uid).get();

    if (!userDoc.exists) {
      // User baru - buat data awal dengan lifetimePoints
      const newUserData = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        points: 0,
        lifetimePoints: 0, // PERBAIKAN: Tambahkan field lifetimePoints
        totalSpending: 0,
        totalBookings: 0,
        tier: "bronze",
        vouchers: ["WELCOME5"],
        usedVouchers: [],
        bookingHistory: [],
        pointsHistory: [],
        redeemedRewards: [],
      };

      await db.collection("users").doc(user.uid).set(newUserData);
      userData = newUserData;

      Swal.fire({
        icon: "success",
        title: "Selamat Datang!",
        html: `
          <p>Hai <strong>${Validator.sanitize(user.displayName)}</strong>!</p>
          <p>Anda mendapatkan voucher <strong>WELCOME5</strong> (Diskon 5%)</p>
          <p>Mulai kumpulkan poin dan dapatkan lebih banyak keuntungan!</p>
        `,
        confirmButtonColor: "#c9a227",
      });

      if (typeof confetti !== "undefined") {
        confetti({ particleCount: 150, spread: 90 });
      }
    } else {
      userData = userDoc.data();

      // MIGRASI: Pastikan redeemedRewards dan lifetimePoints ada
      let needsUpdate = false;
      const updateData = {};

      if (!userData.redeemedRewards) {
        userData.redeemedRewards = [];
        updateData.redeemedRewards = [];
        needsUpdate = true;
      }

      if (userData.lifetimePoints === undefined) {
        // Hitung lifetimePoints dari history
        let calculatedLifetime = 0;
        if (userData.pointsHistory && userData.pointsHistory.length > 0) {
          userData.pointsHistory.forEach((entry) => {
            if (entry.type === "earn") {
              calculatedLifetime += entry.amount || 0;
            }
          });
        }
        // Fallback ke points saat ini jika tidak ada history
        if (calculatedLifetime === 0) {
          calculatedLifetime = userData.points || 0;
        }
        userData.lifetimePoints = calculatedLifetime;
        updateData.lifetimePoints = calculatedLifetime;
        needsUpdate = true;
        console.log("✅ Migrasi lifetimePoints:", calculatedLifetime);
      }

      if (needsUpdate) {
        await db.collection("users").doc(user.uid).update(updateData);
      }

      Swal.fire({
        icon: "success",
        title: "Selamat Datang Kembali!",
        text: `Hai ${userData.displayName}! Anda memiliki ${(
          userData.points || 0
        ).toLocaleString("id-ID")} poin.`,
        timer: 2000,
        showConfirmButton: false,
      });
    }

    currentUser = user;
    updateUIForLoggedInUser();

    const loginModalEl = document.getElementById("loginModal");
    if (loginModalEl) {
      const loginModal = bootstrap.Modal.getInstance(loginModalEl);
      if (loginModal) loginModal.hide();
    }
  } catch (error) {
    console.error("Login error:", error);
    Swal.fire({
      icon: "error",
      title: "Login Gagal",
      text: error.message,
    });
  }
}

function logoutUser() {
  Swal.fire({
    title: "Logout?",
    text: "Apakah Anda yakin ingin keluar?",
    icon: "question",
    showCancelButton: true,
    confirmButtonColor: "#c9a227",
    cancelButtonColor: "#6c757d",
    confirmButtonText: "Ya, Logout",
    cancelButtonText: "Batal",
  }).then((result) => {
    if (result.isConfirmed) {
      auth
        .signOut()
        .then(() => {
          currentUser = null;
          userData = null;
          updateUIForGuest();
          Swal.fire({
            icon: "success",
            title: "Berhasil Logout",
            timer: 1500,
            showConfirmButton: false,
          });
        })
        .catch((error) => {
          console.error("Logout error:", error);
          showNotification("Gagal logout", "error");
        });
    }
  });
}

// ============================================================
// AUTH STATE OBSERVER - DIPERBAIKI dengan migrasi lifetimePoints
// ============================================================
auth.onAuthStateChanged(async (user) => {
  if (user) {
    currentUser = user;
    try {
      const userDoc = await db.collection("users").doc(user.uid).get();
      if (userDoc.exists) {
        userData = userDoc.data();

        // MIGRASI: Pastikan field-field penting ada
        let needsUpdate = false;
        const updateData = {};

        // Pastikan redeemedRewards ada
        if (!userData.redeemedRewards) {
          userData.redeemedRewards = [];
          updateData.redeemedRewards = [];
          needsUpdate = true;
        }

        // PERBAIKAN: Migrasi lifetimePoints jika belum ada
        if (userData.lifetimePoints === undefined) {
          let calculatedLifetime = 0;

          // Hitung dari pointsHistory
          if (userData.pointsHistory && userData.pointsHistory.length > 0) {
            userData.pointsHistory.forEach((entry) => {
              if (entry.type === "earn") {
                calculatedLifetime += entry.amount || 0;
              }
            });
          }

          // Fallback: gunakan points saat ini jika tidak ada history
          if (calculatedLifetime === 0) {
            calculatedLifetime = userData.points || 0;
          }

          userData.lifetimePoints = calculatedLifetime;
          updateData.lifetimePoints = calculatedLifetime;
          needsUpdate = true;
          console.log("✅ Migrasi lifetimePoints:", calculatedLifetime);
        }

        // Update Firestore jika ada perubahan
        if (needsUpdate) {
          await db.collection("users").doc(user.uid).update(updateData);
        }

        await checkAndUnlockVouchers();
        updateUIForLoggedInUser();
        renderAvailableRewardsInForm();
      } else {
        // User ada di Auth tapi tidak di Firestore, buat document baru
        const newUserData = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          points: 0,
          lifetimePoints: 0,
          totalSpending: 0,
          totalBookings: 0,
          tier: "bronze",
          vouchers: ["WELCOME5"],
          usedVouchers: [],
          bookingHistory: [],
          pointsHistory: [],
          redeemedRewards: [],
        };
        await db.collection("users").doc(user.uid).set(newUserData);
        userData = newUserData;
        updateUIForLoggedInUser();
        renderAvailableRewardsInForm();
      }
    } catch (error) {
      console.error("Error loading user data:", error);
      showNotification("Gagal memuat data pengguna", "error");
    }
  } else {
    currentUser = null;
    userData = null;
    updateUIForGuest();
    renderAvailableRewardsInForm();
  }
});

// ============================================================
// UI UPDATES
// ============================================================
function updateUIForLoggedInUser() {
  if (!currentUser) return;

  DOM.setDisplay("guestMenu", "none");
  DOM.setDisplay("userMenu", "block");

  const userAvatar = DOM.get("userAvatar");
  const userName = DOM.get("userName");
  const navTierBadge = DOM.get("navTierBadge");
  const navPoints = DOM.get("navPoints");

  if (userAvatar) {
    userAvatar.src = currentUser.photoURL || "https://via.placeholder.com/32";
    userAvatar.onerror = function () {
      this.src = "https://via.placeholder.com/32";
    };
  }
  if (userName) {
    userName.textContent = currentUser.displayName?.split(" ")[0] || "User";
  }

  const tier = getUserTier();
  if (navTierBadge) {
    navTierBadge.textContent = membershipTiers[tier].name;
    navTierBadge.className = "user-tier-badge ms-2 " + tier;
  }
  if (navPoints) {
    navPoints.textContent = (userData?.points || 0).toLocaleString("id-ID");
  }

  DOM.setDisplay("loginReminder", "none");
  DOM.setDisplay("memberCTA", "none");
  DOM.setDisplay("joinNowBtn", "none");
  DOM.setDisplay("pointsPreviewSection", "block");

  showAvailableVouchers();

  // Auto-fill form jika kosong
  const guestName = DOM.get("guestName");
  const guestEmail = DOM.get("guestEmail");
  if (guestName && !guestName.value) {
    guestName.value = currentUser.displayName || "";
  }
  if (guestEmail && !guestEmail.value) {
    guestEmail.value = currentUser.email || "";
  }

  const pointsMultiplier = DOM.get("pointsMultiplier");
  const userTierDisplay = DOM.get("userTierDisplay");
  if (pointsMultiplier) {
    pointsMultiplier.textContent = membershipTiers[tier].multiplier + "x";
  }
  if (userTierDisplay) {
    userTierDisplay.textContent = membershipTiers[tier].name;
  }

  updateTotalPrice();
  renderAvailableRewardsInForm();
}

function updateUIForGuest() {
  DOM.setDisplay("guestMenu", "block");
  DOM.setDisplay("userMenu", "none");
  DOM.setDisplay("loginReminder", "block");
  DOM.setDisplay("memberCTA", "inline-block");
  DOM.setDisplay("pointsPreviewSection", "none");
  DOM.setDisplay("availableVouchersSection", "none");

  renderAvailableRewardsInForm();
}

function showAvailableVouchers() {
  if (!userData) return;

  const section = DOM.get("availableVouchersSection");
  const list = DOM.get("availableVouchersList");
  if (!section || !list) return;

  const tier = getUserTier();
  const now = new Date();

  let availableVouchers = [...(userData.vouchers || [])];

  // Add tier-based vouchers
  if (TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf("silver")) {
    availableVouchers.push("MEMBER10");
  }
  if (TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf("gold")) {
    availableVouchers.push("GOLD15");
  }
  if (TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf("platinum")) {
    availableVouchers.push("PLATINUM20");
  }

  // Filter: unique, not used, not expired
  availableVouchers = [...new Set(availableVouchers)].filter((code) => {
    if ((userData.usedVouchers || []).includes(code)) return false;

    const voucher = masterVouchers[code];
    if (!voucher) return false;

    // Check expiry
    if (voucher.expiry && new Date(voucher.expiry) < now) return false;

    return true;
  });

  if (availableVouchers.length === 0) {
    section.style.display = "none";
    return;
  }

  section.style.display = "block";
  list.innerHTML = "";

  availableVouchers.forEach((code) => {
    const voucher = masterVouchers[code];
    if (!voucher) return;

    const badge = document.createElement("button");
    badge.type = "button";
    badge.className = "btn btn-sm btn-outline-gold voucher-badge";
    badge.innerHTML = `<i class="fas fa-ticket-alt me-1"></i>${code}`;
    badge.title = voucher.description;

    badge.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();

      const voucherInput = DOM.get("voucherInput");
      if (voucherInput) {
        voucherInput.value = code;
        applyVoucher();
      }
    });

    list.appendChild(badge);
  });
}

// ============================================================
// MEMBERSHIP & POINTS - DIPERBAIKI
// ============================================================

/**
 * PERBAIKAN UTAMA: getUserTier() sekarang menggunakan lifetimePoints
 * lifetimePoints = total poin yang pernah didapat (tidak berkurang saat redeem)
 * points = saldo poin saat ini (berkurang saat redeem)
 */
function getUserTier() {
  if (!userData) return "bronze";

  // PERBAIKAN: Gunakan lifetimePoints untuk menentukan tier
  const lifetimePoints = userData.lifetimePoints || 0;

  if (lifetimePoints >= membershipTiers.platinum.min) return "platinum";
  if (lifetimePoints >= membershipTiers.gold.min) return "gold";
  if (lifetimePoints >= membershipTiers.silver.min) return "silver";
  return "bronze";
}

function calculatePoints(amount) {
  if (!amount || amount <= 0) return 0;
  const basePoints = Math.floor(amount / 10000);
  const tier = getUserTier();
  const multiplier = membershipTiers[tier].multiplier;
  return Math.floor(basePoints * multiplier);
}

/**
 * PERBAIKAN: addPointsToUser sekarang juga menambah lifetimePoints
 */
async function addPointsToUser(points, description) {
  if (!currentUser || !userData || points <= 0) return { success: false };

  try {
    const pointsEntry = {
      amount: points,
      description: description,
      date: new Date().toISOString(),
      type: "earn",
    };

    await db
      .collection("users")
      .doc(currentUser.uid)
      .update({
        points: firebase.firestore.FieldValue.increment(points),
        // PERBAIKAN: Tambahkan ke lifetimePoints juga (tidak pernah berkurang)
        lifetimePoints: firebase.firestore.FieldValue.increment(points),
        pointsHistory: firebase.firestore.FieldValue.arrayUnion(pointsEntry),
      });

    // Refresh user data
    const userDoc = await db.collection("users").doc(currentUser.uid).get();
    userData = userDoc.data();

    await checkTierUpgrade();
    return { success: true, newPoints: userData.points };
  } catch (error) {
    console.error("addPointsToUser error:", error);
    return { success: false, error: error.message };
  }
}

async function addSpendingToUser(amount) {
  if (!currentUser || !userData || amount <= 0) return [];

  try {
    const previousSpending = userData.totalSpending || 0;

    await db
      .collection("users")
      .doc(currentUser.uid)
      .update({
        totalSpending: firebase.firestore.FieldValue.increment(amount),
        totalBookings: firebase.firestore.FieldValue.increment(1),
      });

    // Refresh user data
    const userDoc = await db.collection("users").doc(currentUser.uid).get();
    userData = userDoc.data();

    return checkAndUnlockVouchers(previousSpending, userData.totalSpending);
  } catch (error) {
    console.error("addSpendingToUser error:", error);
    return [];
  }
}

async function checkAndUnlockVouchers(
  previousSpending = 0,
  newSpending = null
) {
  if (!currentUser || !userData) return [];

  const spending = newSpending || userData.totalSpending || 0;
  const currentVouchers = [...(userData.vouchers || [])];
  const unlockedVouchers = [];

  const milestones = [
    { threshold: 5000000, voucher: "LOYAL15" },
    { threshold: 10000000, voucher: "VIP20" },
    { threshold: 25000000, voucher: "ELITE25" },
    { threshold: 50000000, voucher: "SUPREME30" },
  ];

  for (const milestone of milestones) {
    if (
      spending >= milestone.threshold &&
      previousSpending < milestone.threshold
    ) {
      if (!currentVouchers.includes(milestone.voucher)) {
        currentVouchers.push(milestone.voucher);
        unlockedVouchers.push({
          code: milestone.voucher,
          ...masterVouchers[milestone.voucher],
        });
      }
    }
  }

  if (unlockedVouchers.length > 0) {
    try {
      await db.collection("users").doc(currentUser.uid).update({
        vouchers: currentVouchers,
      });

      // Refresh user data
      const userDoc = await db.collection("users").doc(currentUser.uid).get();
      userData = userDoc.data();
    } catch (error) {
      console.error("Error updating vouchers:", error);
    }
  }

  return unlockedVouchers;
}

/**
 * PERBAIKAN: checkTierUpgrade sekarang memastikan tier HANYA NAIK, tidak pernah turun
 */
async function checkTierUpgrade() {
  if (!currentUser || !userData) return;

  const currentTier = userData.tier || "bronze";
  const newTier = getUserTier(); // Sekarang menggunakan lifetimePoints

  const currentTierIndex = TIER_ORDER.indexOf(currentTier);
  const newTierIndex = TIER_ORDER.indexOf(newTier);

  // PERBAIKAN: Tier hanya bisa NAIK, tidak pernah turun
  if (newTierIndex > currentTierIndex) {
    try {
      await db.collection("users").doc(currentUser.uid).update({
        tier: newTier,
      });

      // Refresh user data
      const userDoc = await db.collection("users").doc(currentUser.uid).get();
      userData = userDoc.data();

      Swal.fire({
        icon: "success",
        title: "🎉 Selamat! Tier Naik!",
        html: `
          <p>Anda telah naik ke tier <strong>${membershipTiers[newTier].name}</strong>!</p>
          <p>Nikmati multiplier poin <strong>${membershipTiers[newTier].multiplier}x</strong>!</p>
        `,
        confirmButtonColor: "#c9a227",
      });

      if (typeof confetti !== "undefined") {
        confetti({ particleCount: 200, spread: 100 });
      }
      showAvailableVouchers();
    } catch (error) {
      console.error("Error updating tier:", error);
    }
  }
  // Jika newTierIndex <= currentTierIndex, TIDAK melakukan apa-apa (tier tidak turun)
}

// ============================================================
// VOUCHER SYSTEM
// ============================================================
function applyVoucher() {
  const voucherInput = DOM.get("voucherInput");
  const status = DOM.get("voucherStatus");
  const input = voucherInput?.value?.trim().toUpperCase();

  if (!input) {
    if (status) {
      status.innerHTML =
        '<span class="text-warning">Masukkan kode voucher</span>';
    }
    appliedVoucher = null;
    updateTotalPrice();
    return;
  }

  const voucher = masterVouchers[input];

  if (!voucher) {
    if (status) {
      status.innerHTML =
        '<span class="text-danger"><i class="fas fa-times-circle me-1"></i>Kode voucher tidak valid</span>';
    }
    appliedVoucher = null;
    updateTotalPrice();
    return;
  }

  // Check login requirement
  if (voucher.requireLogin && !currentUser) {
    if (status) {
      status.innerHTML =
        '<span class="text-warning"><i class="fas fa-lock me-1"></i>Login untuk menggunakan voucher ini</span>';
    }
    appliedVoucher = null;
    updateTotalPrice();
    return;
  }

  // Check member-only vouchers
  if (voucher.memberOnly && userData) {
    const hasVoucher = (userData.vouchers || []).includes(input);
    const tier = getUserTier();
    const hasTierAccess = voucher.minTier
      ? TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf(voucher.minTier)
      : true;

    if (!hasVoucher && !hasTierAccess) {
      const spending = userData.totalSpending || 0;
      if (voucher.minSpending > 0 && spending < voucher.minSpending) {
        const remaining = voucher.minSpending - spending;
        if (status) {
          status.innerHTML = `<span class="text-warning"><i class="fas fa-lock me-1"></i>Voucher terkunci. Belanja ${formatCurrency(
            remaining
          )} lagi untuk unlock!</span>`;
        }
        appliedVoucher = null;
        updateTotalPrice();
        return;
      }
    }

    // Check if already used
    if ((userData.usedVouchers || []).includes(input)) {
      if (status) {
        status.innerHTML =
          '<span class="text-danger"><i class="fas fa-times-circle me-1"></i>Voucher sudah pernah digunakan</span>';
      }
      appliedVoucher = null;
      updateTotalPrice();
      return;
    }
  }

  // Check expiry
  if (voucher.expiry && new Date(voucher.expiry) < new Date()) {
    if (status) {
      status.innerHTML =
        '<span class="text-danger"><i class="fas fa-times-circle me-1"></i>Voucher sudah kadaluarsa</span>';
    }
    appliedVoucher = null;
    updateTotalPrice();
    return;
  }

  // Check minimum booking amount for CASHBACK vouchers
  if (
    voucher.minBookingAmount &&
    currentTotalPrice < voucher.minBookingAmount
  ) {
    if (status) {
      status.innerHTML = `<span class="text-warning"><i class="fas fa-info-circle me-1"></i>Minimum booking ${formatCurrency(
        voucher.minBookingAmount
      )} untuk voucher ini</span>`;
    }
    appliedVoucher = null;
    updateTotalPrice();
    return;
  }

  // Voucher valid!
  appliedVoucher = { code: input, ...voucher };
  const discountText =
    voucher.type === "percent"
      ? `${voucher.discount * 100}%`
      : formatCurrency(voucher.discount);

  if (status) {
    status.innerHTML = `<span class="text-success"><i class="fas fa-check-circle me-1"></i>${voucher.message} (${discountText})</span>`;
  }

  if (typeof confetti !== "undefined") {
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
  }

  updateTotalPrice();
}

// ============================================================
// REWARDS SYSTEM
// ============================================================
function getUserRewards() {
  if (currentUser && userData && userData.redeemedRewards) {
    return userData.redeemedRewards;
  }
  try {
    const rewards = localStorage.getItem("userRewards");
    return rewards ? JSON.parse(rewards) : [];
  } catch (e) {
    return [];
  }
}

async function saveUserRewards(rewards) {
  try {
    localStorage.setItem("userRewards", JSON.stringify(rewards));

    if (currentUser) {
      await db.collection("users").doc(currentUser.uid).update({
        redeemedRewards: rewards,
      });
      userData.redeemedRewards = rewards;
    }
  } catch (error) {
    console.error("Error saving rewards:", error);
  }
}

function getAvailableRewards() {
  const rewards = getUserRewards();
  const now = new Date();

  return rewards.filter((reward) => {
    if (reward.isUsed) return false;
    if (reward.expiresAt && new Date(reward.expiresAt) < now) return false;
    return true;
  });
}

function getSelectedRewardsData() {
  const checkboxes = document.querySelectorAll(
    'input[name="selectedRewards"]:checked'
  );

  if (!checkboxes || checkboxes.length === 0) {
    return [];
  }

  const selectedRewards = [];

  checkboxes.forEach((cb) => {
    selectedRewards.push({
      id: cb.value,
      name: cb.dataset.name || "",
      value: parseFloat(cb.dataset.value) || 0,
      discountPercent: parseFloat(cb.dataset.discount) || 0,
      isDiscount: cb.dataset.isDiscount === "true",
      isUpgrade: cb.dataset.isUpgrade === "true",
      isFreeNight: cb.dataset.isFreenight === "true",
    });
  });

  return selectedRewards;
}

function calculateRewardDiscount(subtotal) {
  const selectedRewards = getSelectedRewardsData();

  if (!selectedRewards || selectedRewards.length === 0) {
    return {
      totalDiscount: 0,
      discountPercent: 0,
      rewardValue: 0,
      selectedRewards: [],
    };
  }

  let totalDiscount = 0;
  let totalValue = 0;
  let discountPercent = 0;

  selectedRewards.forEach((reward) => {
    if (reward.isDiscount) {
      discountPercent += reward.discountPercent;
    } else if (!reward.isUpgrade) {
      totalValue += reward.value;
    }
  });

  if (discountPercent > 0) {
    totalDiscount += (subtotal * discountPercent) / 100;
  }

  totalDiscount += totalValue;

  return {
    totalDiscount: Math.min(totalDiscount, subtotal),
    discountPercent: discountPercent,
    rewardValue: totalValue,
    selectedRewards: selectedRewards,
  };
}

/**
 * PERBAIKAN: redeemReward hanya mengurangi points, TIDAK mengurangi lifetimePoints
 */
async function redeemReward(rewardId, pointsCost) {
  if (!currentUser || !userData) {
    Swal.fire({
      icon: "warning",
      title: "Login Diperlukan",
      text: "Silakan login untuk menukar poin.",
      confirmButtonColor: "#c9a227",
    });
    return;
  }

  const reward = rewardsCatalog[rewardId];
  if (!reward) {
    showNotification("Reward tidak ditemukan", "error");
    return;
  }

  if ((userData.points || 0) < pointsCost) {
    Swal.fire({
      icon: "warning",
      title: "Poin Tidak Cukup",
      html: `
        <p>Anda membutuhkan <strong>${pointsCost.toLocaleString(
          "id-ID"
        )} poin</strong></p>
        <p>Poin Anda saat ini: <strong>${(userData.points || 0).toLocaleString(
          "id-ID"
        )} poin</strong></p>
      `,
      confirmButtonColor: "#c9a227",
    });
    return;
  }

  const result = await Swal.fire({
    icon: "question",
    title: "Tukar Poin?",
    html: `
      <div style="text-align: center;">
        <div style="font-size: 3rem; margin-bottom: 15px;">
          <i class="fas ${reward.icon}" style="color: #c9a961;"></i>
        </div>
        <h4 style="margin-bottom: 10px;">${Validator.sanitize(reward.name)}</h4>
        <p style="color: #666; margin-bottom: 15px;">${Validator.sanitize(
          reward.description
        )}</p>
        <hr>
        <p>Tukar <strong>${pointsCost.toLocaleString(
          "id-ID"
        )} poin</strong>?</p>
        <p style="font-size: 0.85rem; color: #888;">Sisa poin: ${(
          (userData.points || 0) - pointsCost
        ).toLocaleString("id-ID")}</p>
        <p style="font-size: 0.75rem; color: #28a745;"><i class="fas fa-info-circle me-1"></i>Tier membership Anda tidak akan turun</p>
      </div>
    `,
    showCancelButton: true,
    confirmButtonColor: "#c9a227",
    cancelButtonColor: "#6c757d",
    confirmButtonText: '<i class="fas fa-exchange-alt me-2"></i>Ya, Tukar',
    cancelButtonText: "Batal",
  });

  if (!result.isConfirmed) return;

  try {
    Swal.fire({
      title: "Memproses...",
      allowOutsideClick: false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading(),
    });

    // Buat reward baru
    const newReward = {
      id: `RWD-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 5)
        .toUpperCase()}`,
      rewardId: rewardId,
      name: reward.name,
      description: reward.description,
      icon: reward.icon,
      pointsCost: pointsCost,
      value: reward.value || 0,
      isDiscount: reward.isDiscount || false,
      discountPercent: reward.discountPercent || 0,
      isUpgrade: reward.isUpgrade || false,
      isFreeNight: reward.isFreeNight || false,
      redeemedAt: new Date().toISOString(),
      isUsed: false,
      usedInBooking: null,
      usedAt: null,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    };

    // Points history entry
    const pointsEntry = {
      amount: pointsCost,
      description: `Redeem: ${reward.name}`,
      date: new Date().toISOString(),
      type: "redeem",
    };

    // Ambil data terbaru dari Firestore
    const freshDoc = await db.collection("users").doc(currentUser.uid).get();
    const freshData = freshDoc.data();

    // Ambil redeemedRewards yang sudah ada
    const existingRewards = freshData.redeemedRewards || [];
    const updatedRewards = [...existingRewards, newReward];

    // PERBAIKAN: Update Firestore - HANYA kurangi points, TIDAK kurangi lifetimePoints
    await db
      .collection("users")
      .doc(currentUser.uid)
      .update({
        points: firebase.firestore.FieldValue.increment(-pointsCost),
        // lifetimePoints TIDAK dikurangi - tier tidak akan turun
        pointsHistory: firebase.firestore.FieldValue.arrayUnion(pointsEntry),
        redeemedRewards: updatedRewards,
      });

    // Simpan ke localStorage sebagai backup
    localStorage.setItem("userRewards", JSON.stringify(updatedRewards));

    // Refresh userData dari Firestore
    const userDoc = await db.collection("users").doc(currentUser.uid).get();
    userData = userDoc.data();

    if (!userData.redeemedRewards) {
      userData.redeemedRewards = updatedRewards;
    }

    console.log("✅ Reward saved:", newReward);
    console.log("✅ Points after redeem:", userData.points);
    console.log("✅ Lifetime points (unchanged):", userData.lifetimePoints);

    Swal.fire({
      icon: "success",
      title: "Berhasil Ditukar!",
      html: `
        <div style="text-align: center;">
          <div style="font-size: 3rem; margin-bottom: 15px; color: #28a745;">
            <i class="fas fa-check-circle"></i>
          </div>
          <h4>${Validator.sanitize(reward.name)}</h4>
          <p style="color: #666;">Reward dapat digunakan saat reservasi</p>
          <p style="font-size: 0.85rem; color: #888;">Berlaku hingga 90 hari ke depan</p>
          <hr>
          <p style="font-size: 0.85rem;">Sisa poin: <strong>${(
            userData.points || 0
          ).toLocaleString("id-ID")}</strong></p>
          <p style="font-size: 0.75rem; color: #28a745;">Tier Anda tetap: <strong>${
            membershipTiers[getUserTier()].name
          }</strong></p>
        </div>
      `,
      confirmButtonColor: "#c9a227",
    });

    if (typeof confetti !== "undefined") {
      confetti({ particleCount: 100, spread: 70 });
    }

    // Update UI
    updateUIForLoggedInUser();
    renderAvailableRewardsInForm();
    updateRewardBadgeCount();

    // Refresh modal jika masih terbuka
    const pointsModal = document.getElementById("pointsModal");
    if (pointsModal && pointsModal.classList.contains("show")) {
      showPointsModal();
    }
  } catch (error) {
    console.error("❌ Redeem error:", error);
    Swal.fire({
      icon: "error",
      title: "Gagal",
      text: "Terjadi kesalahan: " + error.message,
      confirmButtonColor: "#c9a227",
    });
  }
}

function renderAvailableRewardsInForm() {
  const container = DOM.get("availableRewardsContainer");
  if (!container) return;

  if (!currentUser || !userData) {
    container.innerHTML = `
      <div class="rewards-login-prompt">
        <div class="rewards-login-icon">
          <i class="fas fa-gift"></i>
        </div>
        <p>Login untuk menggunakan reward dari poin Anda</p>
        <button type="button" class="btn btn-outline-gold btn-sm" onclick="showLoginModal()">
          <i class="fas fa-sign-in-alt me-2"></i>Login Sekarang
        </button>
      </div>
    `;
    return;
  }

  const availableRewards = getAvailableRewards();

  if (availableRewards.length === 0) {
    container.innerHTML = `
      <div class="no-rewards-message">
        <div class="no-rewards-icon">
          <i class="fas fa-gift"></i>
        </div>
        <p>Belum ada reward yang siap digunakan</p>
        <small>Tukarkan poin Anda di menu <a href="#" onclick="showPointsModal(); return false;">Poin Saya</a></small>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="rewards-selection-section">
      <div class="rewards-selection-header">
        <h6><i class="fas fa-gift me-2"></i>Gunakan Reward Anda</h6>
        <span class="badge bg-gold">${availableRewards.length} tersedia</span>
      </div>
      <p class="rewards-hint">Pilih reward yang ingin digunakan untuk reservasi ini (opsional)</p>
      <div class="rewards-checkbox-list">
        ${availableRewards
          .map(
            (reward) => `
          <label class="reward-checkbox-item ${
            reward.isDiscount ? "is-discount" : ""
          } ${reward.isUpgrade ? "is-upgrade" : ""}">
            <input type="checkbox" 
                   name="selectedRewards" 
                   value="${Validator.sanitize(reward.id)}"
                   data-name="${Validator.sanitize(reward.name)}"
                   data-value="${reward.value || 0}"
                   data-discount="${reward.discountPercent || 0}"
                   data-is-discount="${reward.isDiscount || false}"
                   data-is-upgrade="${reward.isUpgrade || false}"
                   data-is-freenight="${reward.isFreeNight || false}"
                   onchange="handleRewardSelectionChange()">
            <div class="reward-checkbox-content">
              <div class="reward-checkbox-icon">
                <i class="fas ${reward.icon}"></i>
              </div>
              <div class="reward-checkbox-info">
                <span class="reward-checkbox-name">${Validator.sanitize(
                  reward.name
                )}</span>
                <span class="reward-checkbox-desc">${Validator.sanitize(
                  reward.description
                )}</span>
                <span class="reward-checkbox-expiry">
                  <i class="fas fa-clock"></i> Berlaku hingga ${formatDateShort(
                    reward.expiresAt
                  )}
                </span>
              </div>
              <div class="reward-checkbox-value">
                ${
                  reward.isDiscount
                    ? `<span class="badge-discount">-${reward.discountPercent}%</span>`
                    : reward.value > 0
                    ? `<span class="badge-value">${formatCurrency(
                        reward.value
                      )}</span>`
                    : `<span class="badge-special"><i class="fas fa-star"></i></span>`
                }
              </div>
            </div>
          </label>
        `
          )
          .join("")}
      </div>
      <div class="selected-rewards-preview" id="selectedRewardsPreview" style="display: none;">
        <div class="preview-header">
          <i class="fas fa-check-circle text-success"></i>
          <span>Reward dipilih:</span>
        </div>
        <div class="preview-list" id="selectedRewardsList"></div>
        <div class="preview-savings" id="rewardSavingsPreview"></div>
      </div>
    </div>
  `;
}

function handleRewardSelectionChange() {
  const checkboxes = document.querySelectorAll(
    'input[name="selectedRewards"]:checked'
  );
  const previewContainer = DOM.get("selectedRewardsPreview");
  const previewList = DOM.get("selectedRewardsList");
  const savingsPreview = DOM.get("rewardSavingsPreview");

  if (checkboxes.length === 0) {
    if (previewContainer) previewContainer.style.display = "none";
    updateTotalPrice();
    return;
  }

  if (previewContainer) previewContainer.style.display = "block";

  let selectedNames = [];
  let totalValue = 0;
  let totalDiscountPercent = 0;
  let hasUpgrade = false;
  let hasFreeNight = false;

  checkboxes.forEach((cb) => {
    selectedNames.push(cb.dataset.name);

    if (cb.dataset.isDiscount === "true") {
      totalDiscountPercent += parseFloat(cb.dataset.discount) || 0;
    } else {
      totalValue += parseFloat(cb.dataset.value) || 0;
    }

    if (cb.dataset.isUpgrade === "true") hasUpgrade = true;
    if (cb.dataset.isFreenight === "true") hasFreeNight = true;
  });

  if (previewList) {
    previewList.innerHTML = selectedNames
      .map(
        (name) =>
          `<span class="preview-item"><i class="fas fa-check"></i> ${Validator.sanitize(
            name
          )}</span>`
      )
      .join("");
  }

  if (savingsPreview) {
    let savingsHtml = [];
    if (totalValue > 0) {
      savingsHtml.push(`<span>Nilai: ${formatCurrency(totalValue)}</span>`);
    }
    if (totalDiscountPercent > 0) {
      savingsHtml.push(`<span>Diskon: ${totalDiscountPercent}%</span>`);
    }
    if (hasUpgrade) {
      savingsHtml.push(`<span><i class="fas fa-arrow-up"></i> Upgrade</span>`);
    }
    if (hasFreeNight) {
      savingsHtml.push(`<span><i class="fas fa-moon"></i> Free Night</span>`);
    }
    savingsPreview.innerHTML = savingsHtml.join(" | ");
  }

  updateTotalPrice();
}

async function markRewardsAsUsed(rewardIds, bookingId) {
  if (!rewardIds || rewardIds.length === 0) return;

  const rewards = getUserRewards();
  let updated = false;

  rewards.forEach((reward) => {
    if (rewardIds.includes(reward.id)) {
      reward.isUsed = true;
      reward.usedInBooking = bookingId;
      reward.usedAt = new Date().toISOString();
      updated = true;
    }
  });

  if (updated) {
    await saveUserRewards(rewards);
  }
}

// ============================================================
// UPDATE TOTAL PRICE
// ============================================================
const debouncedUpdateTotalPrice = debounce(updateTotalPrice, 100);

function updateTotalPrice() {
  const roomType = DOM.get("roomType")?.value;
  const checkin = DOM.get("checkinDate")?.value;
  const checkout = DOM.get("checkoutDate")?.value;

  // Reset if data incomplete
  if (!roomType || !checkin || !checkout) {
    DOM.setText("roomPriceDisplay", "Rp 0");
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
    DOM.setText("totalPrice", "Rp 0");
    currentTotalPrice = 0;
    return;
  }

  const nights = Math.ceil(
    (checkoutDate - checkinDate) / (1000 * 60 * 60 * 24)
  );
  const basePrice = (roomPrices[roomType] || 0) * nights;

  // Calculate experience add-ons
  let experiencePrice = 0;
  document.querySelectorAll(".addon-checkbox:checked").forEach((cb) => {
    experiencePrice += parseInt(cb.value) || 0;
  });

  // Calculate event add-ons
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

  const subtotal = basePrice + experiencePrice + eventPrice;

  // Display room price
  DOM.setText("roomPriceDisplay", formatCurrency(basePrice));

  // Display experience add-ons
  if (experiencePrice > 0) {
    DOM.setDisplay("addonsRow", "flex");
    DOM.setText("addonsPrice", formatCurrency(experiencePrice));
  } else {
    DOM.setDisplay("addonsRow", "none");
  }

  // Display event add-ons
  if (eventPrice > 0) {
    DOM.setDisplay("eventsRow", "flex");
    DOM.setText("eventsPrice", formatCurrency(eventPrice));
  } else {
    DOM.setDisplay("eventsRow", "none");
  }

  // Calculate voucher discount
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

  // Calculate reward discount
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

  // Calculate points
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

function bookRoom(type) {
  if (window.location.pathname.includes("rooms.html")) {
    window.location.href = `index.html#booking?room=${encodeURIComponent(
      type
    )}`;
  } else {
    const roomSelect = DOM.get("roomType");
    if (roomSelect) {
      roomSelect.value = type;
      document
        .getElementById("booking")
        ?.scrollIntoView({ behavior: "smooth" });
      updateTotalPrice();
    }
  }
}

// ============================================================
// SELECT EVENT FUNCTION
// ============================================================
function selectEvent(eventType) {
  const eventMap = {
    newyear: "eventNewyear",
    christmas: "eventChristmasCheck",
    jazz: "eventJazzCheck",
    wine: "eventWineCheck",
    spa: "eventSpaPkgCheck",
    staycation: "eventNewyear",
    wellness: null,
    valentine: "eventValentineCheck",
  };

  const checkboxId = eventMap[eventType];
  if (checkboxId) {
    const checkbox = document.getElementById(checkboxId);
    if (checkbox && !checkbox.checked) {
      checkbox.checked = true;
      updateTotalPrice();
    }
  }

  setTimeout(() => {
    document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
  }, 100);
}

// ============================================================
// FACILITIES SCROLL FUNCTION
// ============================================================
function scrollFacilities(direction) {
  const container = DOM.get("facilitiesScroll");
  if (!container) return;

  const scrollAmount = 350;
  container.scrollBy({
    left: direction * scrollAmount,
    behavior: "smooth",
  });
}

function initFacilitiesDots() {
  const container = DOM.get("facilitiesScroll");
  const dotsContainer = DOM.get("facilitiesDots");

  if (!container || !dotsContainer) return;

  const cards = container.querySelectorAll(".facility-card-new");
  const totalDots = Math.ceil(cards.length / 3);

  dotsContainer.innerHTML = "";

  for (let i = 0; i < totalDots; i++) {
    const dot = document.createElement("div");
    dot.className = "facility-dot" + (i === 0 ? " active" : "");
    dot.onclick = () => {
      container.scrollTo({
        left: i * (350 * 3),
        behavior: "smooth",
      });
    };
    dotsContainer.appendChild(dot);
  }

  container.addEventListener("scroll", () => {
    const scrollPos = container.scrollLeft;
    const cardWidth = 350;
    const activeIndex = Math.round(scrollPos / (cardWidth * 3));

    document.querySelectorAll(".facility-dot").forEach((dot, index) => {
      dot.classList.toggle("active", index === activeIndex);
    });
  });
}

function initTouchScroll() {
  const container = DOM.get("facilitiesScroll");
  if (!container) return;

  let isDown = false;
  let startX;
  let scrollLeft;

  container.addEventListener("mousedown", (e) => {
    isDown = true;
    container.style.cursor = "grabbing";
    startX = e.pageX - container.offsetLeft;
    scrollLeft = container.scrollLeft;
  });

  container.addEventListener("mouseleave", () => {
    isDown = false;
    container.style.cursor = "grab";
  });

  container.addEventListener("mouseup", () => {
    isDown = false;
    container.style.cursor = "grab";
  });

  container.addEventListener("mousemove", (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - container.offsetLeft;
    const walk = (x - startX) * 2;
    container.scrollLeft = scrollLeft - walk;
  });
}

// ============================================================
// SHOW EVENT DETAILS MODAL
// ============================================================
function showEventDetails(eventType) {
  const eventDetails = {
    newyear: {
      title: "New Year's Eve Gala Dinner 2026",
      content: `
        <h5>Rayakan Pergantian Tahun dengan Kemewahan!</h5>
        <p>Nikmati malam terspesial di tahun ini dengan New Year's Eve Gala Dinner di Hotel Liliath.</p>
        
        <h6 class="mt-4 text-gold">Yang Termasuk:</h6>
        <ul>
          <li>Welcome drink dan canapés</li>
          <li>6-course gala dinner oleh Executive Chef</li>
          <li>Unlimited champagne, wine, dan cocktails</li>
          <li>Live entertainment dari band ternama</li>
          <li>Countdown party dengan DJ</li>
          <li>Akses ke rooftop untuk fireworks viewing</li>
          <li>Party favors dan lucky draw berhadiah</li>
        </ul>
        
        <h6 class="mt-4 text-gold">Paket Harga:</h6>
        <ul>
          <li><strong>Regular Seating:</strong> Rp 2.500.000/orang</li>
          <li><strong>VIP Table (8 pax):</strong> Rp 25.000.000</li>
          <li><strong>VVIP with Bottle Service:</strong> Rp 35.000.000</li>
        </ul>
        
        <p class="mt-4"><strong>Dress Code:</strong> Formal / Black Tie</p>
      `,
    },
    christmas: {
      title: "Christmas Celebration 2025",
      content: `
        <h5>🎄 Rayakan Natal Bersama Keluarga</h5>
        <p>Nikmati suasana Natal yang hangat dengan hidangan spesial dan kegiatan seru untuk seluruh keluarga.</p>
        
        <h6 class="mt-4 text-gold">Christmas Brunch (12:00 - 15:00):</h6>
        <ul>
          <li>Buffet internasional dengan menu Natal spesial</li>
          <li>Roasted turkey dan ham station</li>
          <li>Free flow of soft drinks dan coffee/tea</li>
          <li>Kunjungan Santa Claus dengan hadiah untuk anak</li>
          <li>Live Christmas caroling</li>
        </ul>
        <p><strong>Harga:</strong> Rp 750.000/dewasa | Rp 375.000/anak (4-12 tahun)</p>
        
        <h6 class="mt-4 text-gold">Christmas Dinner (18:00 - 22:00):</h6>
        <ul>
          <li>5-course set dinner</li>
          <li>Pilihan main course: Turkey, Prime Rib, atau Salmon</li>
          <li>Glass of champagne</li>
          <li>Christmas dessert platter</li>
        </ul>
        <p><strong>Harga:</strong> Rp 950.000/orang</p>
      `,
    },
  };

  const event = eventDetails[eventType];
  if (!event) return;

  Swal.fire({
    title: event.title,
    html: event.content,
    width: 700,
    showCloseButton: true,
    showConfirmButton: true,
    confirmButtonText: "Reservasi Sekarang",
    confirmButtonColor: "#c9a227",
    customClass: {
      popup: "event-detail-modal",
    },
  }).then((result) => {
    if (result.isConfirmed) {
      document
        .getElementById("booking")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  });
}

// ============================================================
// ROOM FILTER
// ============================================================
function initRoomFilter() {
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", function () {
      const filter = this.dataset.filter;

      document
        .querySelectorAll(".filter-btn")
        .forEach((b) => b.classList.remove("active"));
      this.classList.add("active");

      document.querySelectorAll("#roomsContainer > div").forEach((card) => {
        const category = card.dataset.category;
        if (filter === "all" || category === filter) {
          card.style.display = "block";
          card.style.animation = "fadeInUp 0.5s ease";
        } else {
          card.style.display = "none";
        }
      });
    });
  });
}

// ============================================================
// RESET BOOKING FORM
// ============================================================
function resetBookingForm() {
  const form =
    document.getElementById("reservationForm") ||
    document.getElementById("bookingForm");
  if (form) form.reset();

  // Reset global state
  appliedVoucher = null;
  currentTotalPrice = 0;

  // Reset all checkboxes
  document
    .querySelectorAll(
      ".addon-checkbox, .event-addon-checkbox, input[name='selectedRewards']"
    )
    .forEach((cb) => {
      cb.checked = false;
    });

  // Hide all qty containers
  document.querySelectorAll(".event-addon-qty").forEach((el) => {
    el.style.display = "none";
  });

  // Reset voucher UI
  const voucherStatus = DOM.get("voucherStatus");
  const voucherInput = DOM.get("voucherInput");
  if (voucherStatus) voucherStatus.innerHTML = "";
  if (voucherInput) voucherInput.value = "";

  // Reset reward preview
  const rewardPreview = DOM.get("selectedRewardsPreview");
  if (rewardPreview) rewardPreview.style.display = "none";

  // Re-fill user data if logged in
  if (currentUser) {
    const guestName = DOM.get("guestName");
    const guestEmail = DOM.get("guestEmail");
    if (guestName) guestName.value = currentUser.displayName || "";
    if (guestEmail) guestEmail.value = currentUser.email || "";
  }

  // Update price display
  updateTotalPrice();

  // Re-render rewards if logged in
  if (currentUser) {
    renderAvailableRewardsInForm();
  }
}

// ============================================================
// HANDLE RESERVATION SUBMIT
// ============================================================
async function handleReservationSubmit(e) {
  e.preventDefault();

  // Prevent double submission
  if (isProcessingBooking) {
    showNotification("Reservasi sedang diproses...", "warning");
    return;
  }

  // Get form values with sanitization
  const formData = {
    name: Validator.sanitize(DOM.get("guestName")?.value?.trim() || ""),
    email: DOM.get("guestEmail")?.value?.trim() || "",
    phone: DOM.get("guestPhone")?.value?.trim() || "",
    roomType: DOM.get("roomType")?.value || "",
    checkin: DOM.get("checkinDate")?.value || "",
    checkout: DOM.get("checkoutDate")?.value || "",
    guestCount: DOM.get("guestCount")?.value || "1",
    specialRequest: Validator.sanitize(
      DOM.get("specialRequest")?.value?.trim() || ""
    ),
  };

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

  isProcessingBooking = true;

  const nights = Math.ceil(
    (checkoutDate - checkinDate) / (1000 * 60 * 60 * 24)
  );

  // Get experience add-ons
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

  // Get event add-ons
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

    events.push({
      name: eventName,
      quantity: qty,
      price: eventPrice,
    });
    eventTotalPrice += eventPrice;
  });

  // Get selected rewards
  const selectedRewards = getSelectedRewardsData();
  let rewardDiscountValue = 0;

  if (selectedRewards.length > 0) {
    const subtotal =
      (roomPrices[formData.roomType] || 0) * nights +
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

  // Generate booking code and get room
  const bookingCode = generateBookingCode();
  const assigned = getAvailableRoom(formData.roomType);

  // Calculate points
  const pointsEarnedValue = currentUser
    ? calculatePoints(currentTotalPrice)
    : 0;

  // Calculate voucher discount amount
  let voucherDiscountAmount = 0;
  if (appliedVoucher) {
    const subtotal =
      (roomPrices[formData.roomType] || 0) * nights +
      addonsTotalPrice +
      eventTotalPrice;
    voucherDiscountAmount =
      appliedVoucher.type === "percent"
        ? subtotal * appliedVoucher.discount
        : Math.min(appliedVoucher.discount, subtotal);
  }

  // Create booking data object
  const bookingData = {
    bookingCode,
    name: formData.name,
    email: formData.email,
    phone: formData.phone,
    roomType: formData.roomType,
    roomNumber: assigned.nomor,
    floor: assigned.lantai,
    checkin: formData.checkin,
    checkout: formData.checkout,
    nights,
    guests: formData.guestCount,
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

  try {
    let unlockedVouchers = [];

    // If logged in, update user data
    if (currentUser && userData) {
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

      if (appliedVoucher && appliedVoucher.memberOnly) {
        await db
          .collection("users")
          .doc(currentUser.uid)
          .update({
            usedVouchers: firebase.firestore.FieldValue.arrayUnion(
              appliedVoucher.code
            ),
          });
      }

      // Mark rewards as used
      if (selectedRewards.length > 0) {
        const rewardIds = selectedRewards.map((r) => r.id);
        await markRewardsAsUsed(rewardIds, bookingCode);
      }
    }

    // Save booking to Firestore
    await db.collection("bookings").add(bookingData);

    // Send emails (non-blocking)
    sendAllEmails(bookingData).catch((err) =>
      console.error("Email sending error:", err)
    );

    // Close loading
    Swal.close();

    // Prepare data for reservation detail page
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
      totalPrice: bookingData.totalPrice,
      pointsEarned: bookingData.pointsEarned,
      unlockedVouchers: unlockedVouchers,
      createdAt: bookingData.createdAt,
      status: "confirmed",
    };

    // Save to localStorage
    localStorage.setItem(
      "lastReservation",
      JSON.stringify(reservationForDetail)
    );

    // Reset form
    resetBookingForm();

    // Redirect to reservation detail page
    window.location.href = "reservation-detail.html";
  } catch (error) {
    console.error("Booking error:", error);
    Swal.fire({
      icon: "error",
      title: "Gagal",
      text: "Terjadi kesalahan. Silakan coba lagi.",
      confirmButtonColor: "#c9a227",
    });
  } finally {
    isProcessingBooking = false;
  }
}

// ============================================================
// MEMBERSHIP PAGE FUNCTIONS
// ============================================================
function updateMembershipPageUI() {
  if (!currentUser || !userData) return;

  const statusSection = DOM.get("userStatusSection");
  if (statusSection) {
    statusSection.style.display = "block";

    const statusAvatar = DOM.get("statusAvatar");
    const statusName = DOM.get("statusName");
    const statusPoints = DOM.get("statusPoints");
    const statusBookings = DOM.get("statusBookings");
    const statusSpending = DOM.get("statusSpending");
    const statusTierBadge = DOM.get("statusTierBadge");

    if (statusAvatar) {
      statusAvatar.src =
        currentUser.photoURL || "https://via.placeholder.com/80";
    }
    if (statusName) {
      statusName.textContent = currentUser.displayName || "User";
    }
    if (statusPoints) {
      statusPoints.textContent = (userData.points || 0).toLocaleString("id-ID");
    }
    if (statusBookings) {
      statusBookings.textContent = userData.totalBookings || 0;
    }
    if (statusSpending) {
      statusSpending.textContent = formatCurrency(userData.totalSpending || 0);
    }

    const tier = getUserTier();
    if (statusTierBadge) {
      statusTierBadge.textContent = membershipTiers[tier].name;
      statusTierBadge.className = "member-tier-badge " + tier;
    }
  }

  DOM.setDisplay("ctaLoginBtn", "none");
  DOM.setDisplay("ctaBookBtn", "inline-block");

  highlightCurrentTier();
}

function highlightCurrentTier() {
  if (!userData) return;

  const tier = getUserTier();

  document.querySelectorAll(".tier-card").forEach((card) => {
    card.classList.remove("current-tier");
  });

  const tierCard = document.querySelector(`.tier-card.${tier}`);
  if (tierCard) {
    tierCard.classList.add("current-tier");
  }
}

function showPointsCalculator() {
  const tier = currentUser && userData ? getUserTier() : "bronze";
  const multiplier = membershipTiers[tier].multiplier;

  Swal.fire({
    title: '<i class="fas fa-calculator me-2"></i>Kalkulator Poin',
    html: `
      <div class="points-calculator">
        <div class="mb-4">
          <label class="form-label fw-bold">Estimasi Total Booking (Rp)</label>
          <input type="number" id="calcAmount" class="form-control form-control-lg" 
                 placeholder="Contoh: 1500000" min="0" step="100000">
        </div>
        
        <div class="calculator-info mb-3">
          <div class="d-flex justify-content-between">
            <span>Tier Anda:</span>
            <span class="fw-bold">${membershipTiers[tier].name}</span>
          </div>
          <div class="d-flex justify-content-between">
            <span>Multiplier:</span>
            <span class="fw-bold text-gold">${multiplier}x</span>
          </div>
        </div>

        <div class="alert alert-dark" id="calcResult" style="display: none;">
          <div class="d-flex justify-content-between align-items-center">
            <span>Poin yang akan didapat:</span>
            <span class="fs-4 fw-bold text-gold" id="calcPoints">0</span>
          </div>
        </div>

        <div class="mt-3 text-muted small">
          <i class="fas fa-info-circle me-1"></i>
          Formula: (Total / 10.000) × ${multiplier} = Poin
        </div>
      </div>
    `,
    showCloseButton: true,
    showConfirmButton: false,
    width: 450,
    didOpen: () => {
      const input = document.getElementById("calcAmount");
      const result = document.getElementById("calcResult");
      const pointsDisplay = document.getElementById("calcPoints");

      if (input) {
        input.addEventListener("input", function () {
          const amount = parseInt(this.value) || 0;
          if (amount > 0) {
            const basePoints = Math.floor(amount / 10000);
            const totalPoints = Math.floor(basePoints * multiplier);
            if (pointsDisplay) {
              pointsDisplay.textContent =
                "+" + totalPoints.toLocaleString("id-ID");
            }
            if (result) result.style.display = "block";
          } else {
            if (result) result.style.display = "none";
          }
        });
      }
    },
  });
}

function showTierDetails(tierName) {
  const tierInfo = {
    bronze: {
      name: "Bronze",
      range: "0 - 999 Lifetime Poin",
      multiplier: "1x",
      benefits: [
        "Voucher Welcome 5% (WELCOME5)",
        "Birthday Surprise",
        "Newsletter Eksklusif",
        "Akses ke promo Flash Sale",
      ],
      color: "#cd7f32",
    },
    silver: {
      name: "Silver",
      range: "1,000 - 4,999 Lifetime Poin",
      multiplier: "1.5x",
      benefits: [
        "Semua benefit Bronze",
        "Voucher MEMBER10 (10%)",
        "Free Late Checkout (subject to availability)",
        "Priority Email Support",
        "Early Access ke promo spesial",
      ],
      color: "#c0c0c0",
    },
    gold: {
      name: "Gold",
      range: "5,000 - 14,999 Lifetime Poin",
      multiplier: "2x",
      benefits: [
        "Semua benefit Silver",
        "Voucher GOLD15 (15%)",
        "Free Room Upgrade (subject to availability)",
        "Priority Booking",
        "Executive Lounge Access",
        "Welcome Fruit Basket",
      ],
      color: "#ffd700",
    },
    platinum: {
      name: "Platinum",
      range: "15,000+ Lifetime Poin",
      multiplier: "3x",
      benefits: [
        "Semua benefit Gold",
        "Voucher PLATINUM20 (20%)",
        "Guaranteed Room Upgrade",
        "Free Airport Transfer",
        "Personal Concierge",
        "Suite Upgrade (subject to availability)",
        "Exclusive Events Invitation",
        "Complimentary Spa Treatment",
      ],
      color: "#e5e4e2",
    },
  };

  const tier = tierInfo[tierName];
  if (!tier) return;

  Swal.fire({
    title: `<span style="color: ${tier.color}">${tier.name} Member</span>`,
    html: `
      <div class="tier-details text-start">
        <div class="tier-info-row mb-3">
          <span class="text-muted">Requirement:</span>
          <strong>${tier.range}</strong>
        </div>
        <div class="tier-info-row mb-3">
          <span class="text-muted">Poin Multiplier:</span>
          <strong class="text-gold">${tier.multiplier}</strong>
        </div>
        <hr>
        <h6 class="mb-3">Benefits:</h6>
        <ul class="tier-benefits-list">
          ${tier.benefits
            .map(
              (b) =>
                `<li><i class="fas fa-check text-success me-2"></i>${Validator.sanitize(
                  b
                )}</li>`
            )
            .join("")}
        </ul>
        <hr>
        <p class="text-muted small"><i class="fas fa-info-circle me-1"></i>Tier ditentukan berdasarkan total poin yang pernah dikumpulkan (lifetime), bukan saldo saat ini. Tier tidak akan turun meskipun poin ditukar dengan reward.</p>
      </div>
    `,
    confirmButtonColor: "#c9a227",
    confirmButtonText: "Mengerti",
  });
}

// ============================================================
// MODAL FUNCTIONS
// ============================================================
function showProfileModal() {
  if (!currentUser || !userData) return;

  const modalEl = document.getElementById("profileModal");
  if (!modalEl) return;

  const modal = new bootstrap.Modal(modalEl);

  const profileAvatar = document.getElementById("profileAvatar");
  const profileName = document.getElementById("profileName");
  const profileEmail = document.getElementById("profileEmail");
  const profilePoints = document.getElementById("profilePoints");
  const profileBookings = document.getElementById("profileBookings");
  const profileSpending = document.getElementById("profileSpending");
  const profileTierBadge = document.getElementById("profileTierBadge");

  if (profileAvatar) {
    profileAvatar.src =
      currentUser.photoURL || "https://via.placeholder.com/120";
  }
  if (profileName) {
    profileName.textContent = currentUser.displayName || "User";
  }
  if (profileEmail) {
    profileEmail.textContent = currentUser.email;
  }
  if (profilePoints) {
    profilePoints.textContent = (userData.points || 0).toLocaleString("id-ID");
  }
  if (profileBookings) {
    profileBookings.textContent = userData.totalBookings || 0;
  }
  if (profileSpending) {
    profileSpending.textContent = formatCurrency(userData.totalSpending || 0);
  }

  const tier = getUserTier();
  if (profileTierBadge) {
    profileTierBadge.textContent = membershipTiers[tier].name;
    profileTierBadge.className = "member-tier-badge " + tier;
  }

  // PERBAIKAN: Gunakan lifetimePoints untuk progress tier
  const lifetimePoints = userData.lifetimePoints || 0;
  let progress = 100;
  let progressText = "Tier maksimal tercapai!";

  if (tier === "bronze") {
    progress = (lifetimePoints / membershipTiers.silver.min) * 100;
    progressText = `${lifetimePoints.toLocaleString(
      "id-ID"
    )} / ${membershipTiers.silver.min.toLocaleString(
      "id-ID"
    )} lifetime poin untuk Silver`;
  } else if (tier === "silver") {
    progress =
      ((lifetimePoints - membershipTiers.silver.min) /
        (membershipTiers.gold.min - membershipTiers.silver.min)) *
      100;
    progressText = `${lifetimePoints.toLocaleString(
      "id-ID"
    )} / ${membershipTiers.gold.min.toLocaleString(
      "id-ID"
    )} lifetime poin untuk Gold`;
  } else if (tier === "gold") {
    progress =
      ((lifetimePoints - membershipTiers.gold.min) /
        (membershipTiers.platinum.min - membershipTiers.gold.min)) *
      100;
    progressText = `${lifetimePoints.toLocaleString(
      "id-ID"
    )} / ${membershipTiers.platinum.min.toLocaleString(
      "id-ID"
    )} lifetime poin untuk Platinum`;
  }

  const tierProgressBar = document.getElementById("tierProgressBar");
  const tierProgressText = document.getElementById("tierProgressText");
  if (tierProgressBar) {
    tierProgressBar.style.width = Math.min(progress, 100) + "%";
  }
  if (tierProgressText) {
    tierProgressText.textContent = progressText;
  }

  const spending = userData.totalSpending || 0;
  let spendingProgress = 0;
  let spendingText = "";

  if (spending < 5000000) {
    spendingProgress = (spending / 5000000) * 100;
    spendingText = `${formatCurrency(
      spending
    )} / Rp 5.000.000 untuk voucher LOYAL15`;
  } else if (spending < 10000000) {
    spendingProgress = (spending / 10000000) * 100;
    spendingText = `${formatCurrency(
      spending
    )} / Rp 10.000.000 untuk voucher VIP20`;
  } else if (spending < 25000000) {
    spendingProgress = (spending / 25000000) * 100;
    spendingText = `${formatCurrency(
      spending
    )} / Rp 25.000.000 untuk voucher ELITE25`;
  } else if (spending < 50000000) {
    spendingProgress = (spending / 50000000) * 100;
    spendingText = `${formatCurrency(
      spending
    )} / Rp 50.000.000 untuk voucher SUPREME30`;
  } else {
    spendingProgress = 100;
    spendingText = "Semua voucher spending sudah terbuka!";
  }

  const spendingProgressBar = document.getElementById("spendingProgressBar");
  const spendingProgressText = document.getElementById("spendingProgressText");
  if (spendingProgressBar) {
    spendingProgressBar.style.width = Math.min(spendingProgress, 100) + "%";
  }
  if (spendingProgressText) {
    spendingProgressText.textContent = spendingText;
  }

  modal.show();
}

function showMyVouchersModal() {
  if (!currentUser || !userData) return;

  const modalEl = document.getElementById("myVouchersModal");
  if (!modalEl) return;

  const modal = new bootstrap.Modal(modalEl);
  const list = document.getElementById("vouchersList");
  if (!list) return;

  const tier = getUserTier();
  const spending = userData.totalSpending || 0;
  const usedVouchers = userData.usedVouchers || [];
  const now = new Date();

  const allVouchers = [];

  // User's vouchers
  (userData.vouchers || []).forEach((code) => {
    if (masterVouchers[code]) {
      const voucher = masterVouchers[code];
      const isExpired = voucher.expiry && new Date(voucher.expiry) < now;
      allVouchers.push({
        code,
        ...voucher,
        status: isExpired
          ? "expired"
          : usedVouchers.includes(code)
          ? "used"
          : "available",
      });
    }
  });

  // Tier vouchers
  const tierVouchers = [
    { code: "MEMBER10", minTier: "silver" },
    { code: "GOLD15", minTier: "gold" },
    { code: "PLATINUM20", minTier: "platinum" },
  ];

  tierVouchers.forEach((tv) => {
    if (TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf(tv.minTier)) {
      if (!allVouchers.find((v) => v.code === tv.code)) {
        allVouchers.push({
          code: tv.code,
          ...masterVouchers[tv.code],
          status: usedVouchers.includes(tv.code) ? "used" : "available",
        });
      }
    }
  });

  // Spending vouchers
  const spendingVouchers = [
    { code: "LOYAL15", threshold: 5000000 },
    { code: "VIP20", threshold: 10000000 },
    { code: "ELITE25", threshold: 25000000 },
    { code: "SUPREME30", threshold: 50000000 },
  ];

  spendingVouchers.forEach((sv) => {
    if (!allVouchers.find((v) => v.code === sv.code)) {
      const isUnlocked = spending >= sv.threshold;
      allVouchers.push({
        code: sv.code,
        ...masterVouchers[sv.code],
        status: isUnlocked
          ? usedVouchers.includes(sv.code)
            ? "used"
            : "available"
          : "locked",
        unlockAt: sv.threshold,
      });
    }
  });

  if (allVouchers.length === 0) {
    list.innerHTML =
      '<p class="text-center text-muted">Belum ada voucher tersedia</p>';
  } else {
    list.innerHTML = allVouchers
      .map((v) => {
        const discountText =
          v.type === "percent"
            ? `${v.discount * 100}%`
            : formatCurrency(v.discount);
        let statusClass = "voucher-" + v.status;
        let statusIcon = "";
        let statusText = "";

        if (v.status === "available") {
          statusIcon = '<i class="fas fa-check-circle text-success"></i>';
          statusText = "Tersedia";
        } else if (v.status === "used") {
          statusIcon = '<i class="fas fa-times-circle text-danger"></i>';
          statusText = "Sudah Digunakan";
        } else if (v.status === "expired") {
          statusIcon = '<i class="fas fa-clock text-secondary"></i>';
          statusText = "Kadaluarsa";
        } else {
          statusIcon = '<i class="fas fa-lock text-warning"></i>';
          statusText = `Unlock di ${formatCurrency(v.unlockAt)}`;
        }

        return `
          <div class="voucher-card ${statusClass}">
            <div class="voucher-header">
              <span class="voucher-code">${v.code}</span>
              ${statusIcon}
            </div>
            <div class="voucher-discount">Diskon ${discountText}</div>
            <p class="voucher-description">${Validator.sanitize(
              v.description
            )}</p>
            <small class="text-muted">${statusText}</small>
          </div>
        `;
      })
      .join("");
  }

  modal.show();
}

function showBookingHistoryModal() {
  if (!currentUser || !userData) return;

  const modalEl = document.getElementById("bookingHistoryModal");
  if (!modalEl) return;

  const modal = new bootstrap.Modal(modalEl);
  const list = document.getElementById("bookingHistoryList");
  if (!list) return;

  const history = userData.bookingHistory || [];

  if (history.length === 0) {
    list.innerHTML =
      '<p class="text-center text-muted py-4">Belum ada riwayat booking</p>';
  } else {
    const sorted = [...history].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    list.innerHTML = sorted
      .map(
        (booking) => `
          <div class="booking-history-card">
            <div class="booking-history-header">
              <span class="booking-code">${Validator.sanitize(
                booking.bookingCode
              )}</span>
              <span class="booking-date">${formatDateID(
                booking.createdAt?.split("T")[0]
              )}</span>
            </div>
            <div class="booking-history-body">
              <p><strong>Kamar:</strong> ${Validator.sanitize(
                booking.roomType
              )}</p>
              <p><strong>Nomor Kamar:</strong> ${booking.roomNumber} (Lt. ${
          booking.floor
        })</p>
              <p><strong>Check-in:</strong> ${formatDateID(booking.checkin)}</p>
              <p><strong>Check-out:</strong> ${formatDateID(
                booking.checkout
              )}</p>
              <p><strong>Total:</strong> ${formatCurrency(
                booking.totalPrice
              )}</p>
              ${
                booking.pointsEarned
                  ? `<p><strong>Poin Diperoleh:</strong> <span class="text-success">+${booking.pointsEarned.toLocaleString(
                      "id-ID"
                    )}</span></p>`
                  : ""
              }
            </div>
          </div>
        `
      )
      .join("");
  }

  modal.show();
}
// ============================================================
// SHOW POINTS MODAL - UNIFIED VERSION
// ============================================================
function showPointsModal() {
  if (!currentUser || !userData) {
    showNotification("Silakan login terlebih dahulu", "warning");
    showLoginModal();
    return;
  }

  const modalEl = document.getElementById("pointsModal");
  if (!modalEl) {
    console.error("Points modal not found");
    showNotification("Modal tidak tersedia", "error");
    return;
  }

  const modal = new bootstrap.Modal(modalEl);

  // Get user data
  const currentPoints = userData.points || 0;
  const lifetimePoints = userData.lifetimePoints || currentPoints;
  const tier = getUserTier();
  const tierConfig = membershipTiers[tier];

  // Update Saldo Poin
  const saldoPoin = document.getElementById("modalSaldoPoin");
  if (saldoPoin) saldoPoin.textContent = currentPoints.toLocaleString("id-ID");

  // Update Lifetime Poin
  const lifetimePoin = document.getElementById("modalLifetimePoin");
  if (lifetimePoin)
    lifetimePoin.textContent = lifetimePoints.toLocaleString("id-ID");

  // Update Tier Name
  const tierName = document.getElementById("modalTierName");
  if (tierName) {
    tierName.textContent = tier;
    // Update tier icon color
    const tierIcon = tierName.closest(".stat-row")?.querySelector(".stat-icon");
    if (tierIcon && tierConfig) {
      tierIcon.style.background = `rgba(${hexToRgb(tierConfig.color)}, 0.15)`;
      tierIcon.style.color = tierConfig.color;
    }
  }

  // Update Multiplier
  const multiplier = document.getElementById("modalMultiplier");
  if (multiplier) multiplier.textContent = `${tierConfig?.multiplier || 1}x`;

  // Render all tabs content
  renderRewardsCatalog();
  renderMyRewards();
  renderPointsHistory();
  updateRewardBadgeCount();

  modal.show();
}

// Helper: Convert hex to RGB
function hexToRgb(hex) {
  if (!hex) return "255, 255, 255";
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(
        result[3],
        16
      )}`
    : "255, 255, 255";
}

// ============================================================
// RENDER REWARDS CATALOG
// ============================================================
function renderRewardsCatalog() {
  const container = document.getElementById("rewardsCatalogContainer");
  if (!container || !userData) return;

  const userPoints = userData.points || 0;

  // Define categories
  const categories = {
    discount: { name: "Diskon", icon: "fa-percent", rewards: [] },
    dining: { name: "Kuliner", icon: "fa-utensils", rewards: [] },
    wellness: { name: "Spa & Wellness", icon: "fa-spa", rewards: [] },
    room: { name: "Kamar & Menginap", icon: "fa-bed", rewards: [] },
    service: { name: "Layanan", icon: "fa-concierge-bell", rewards: [] },
  };

  // Organize rewards
  if (typeof rewardsCatalog !== "undefined") {
    Object.entries(rewardsCatalog).forEach(([id, reward]) => {
      const category = reward.category || "service";
      if (categories[category]) {
        categories[category].rewards.push({ id, ...reward });
      }
    });
  }

  // Build HTML
  let html = "";

  Object.entries(categories).forEach(([key, category]) => {
    if (category.rewards.length === 0) return;

    category.rewards.sort((a, b) => a.points - b.points);

    html += `
      <div class="reward-category">
        <div class="reward-category-header">
          <i class="fas ${category.icon}"></i>
          <h6>${category.name}</h6>
        </div>
        <div class="reward-list">
          ${category.rewards
            .map((reward) => {
              const canRedeem = userPoints >= reward.points;
              const discountBadge = reward.isDiscount
                ? `<span class="reward-discount-badge">-${reward.discountPercent}%</span>`
                : "";

              return `
              <div class="reward-item ${!canRedeem ? "disabled" : ""}">
                <div class="reward-item-icon">
                  <i class="fas ${reward.icon}"></i>
                </div>
                <div class="reward-item-info">
                  <div class="reward-item-name">${reward.name}</div>
                  <div class="reward-item-desc">${reward.description}</div>
                  <div class="reward-item-meta">
                    <span class="reward-points-badge">
                      <i class="fas fa-coins"></i> ${reward.points.toLocaleString(
                        "id-ID"
                      )}
                    </span>
                    ${discountBadge}
                  </div>
                </div>
                <button 
                  class="btn-reward ${
                    canRedeem ? "btn-reward-active" : "btn-reward-locked"
                  }"
                  onclick="redeemReward('${reward.id}', ${reward.points})"
                  ${!canRedeem ? "disabled" : ""}>
                  ${
                    canRedeem
                      ? '<i class="fas fa-exchange-alt me-1"></i>Tukar'
                      : '<i class="fas fa-lock me-1"></i>Terkunci'
                  }
                </button>
              </div>
            `;
            })
            .join("")}
        </div>
      </div>
    `;
  });

  // Footer info
  html += `
    <div class="catalog-footer-info">
      <p><i class="fas fa-info-circle text-info me-2"></i>
        Menukar poin tidak akan menurunkan tier Anda. Tier berdasarkan lifetime poin: 
        <strong>${(userData.lifetimePoints || 0).toLocaleString(
          "id-ID"
        )}</strong> poin.
      </p>
    </div>
  `;

  container.innerHTML =
    html ||
    '<div class="empty-state"><i class="fas fa-gift"></i><p>Tidak ada reward</p></div>';
}

// ============================================================
// RENDER MY REWARDS
// ============================================================
function renderMyRewards() {
  const container = document.getElementById("myRewardsContainer");
  if (!container) return;

  const rewards = getAvailableRewards();

  if (rewards.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-box-open"></i>
        <p>Belum ada reward yang ditukar</p>
        <small>Tukarkan poin Anda di tab "Tukar Poin"</small>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="my-rewards-list">
      ${rewards
        .map(
          (reward) => `
        <div class="my-reward-item">
          <div class="my-reward-icon">
            <i class="fas ${reward.icon || "fa-gift"}"></i>
          </div>
          <div class="my-reward-info">
            <h6>${reward.name}</h6>
            <p>${reward.description}</p>
            <small><i class="fas fa-clock me-1"></i>Berlaku hingga ${formatDateShort(
              reward.expiresAt
            )}</small>
          </div>
          <span class="my-reward-status"><i class="fas fa-check me-1"></i>Siap Pakai</span>
        </div>
      `
        )
        .join("")}
    </div>
    <div class="catalog-footer-info mt-3">
      <p><i class="fas fa-lightbulb text-warning me-2"></i>Reward dapat digunakan saat melakukan reservasi.</p>
    </div>
  `;
}

// ============================================================
// RENDER POINTS HISTORY
// ============================================================
function renderPointsHistory() {
  const container = document.getElementById("pointsHistoryContainer");
  if (!container || !userData) return;

  const history = userData.pointsHistory || [];

  if (history.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-history"></i>
        <p>Belum ada riwayat poin</p>
        <small>Riwayat akan muncul setelah Anda mendapatkan atau menukar poin</small>
      </div>
    `;
    return;
  }

  const sorted = [...history]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 20);

  container.innerHTML = `
    <div class="history-list">
      ${sorted
        .map((item) => {
          const isEarn = item.type === "earn";
          const isRedeem = item.type === "redeem";
          const iconClass = isEarn ? "earn" : isRedeem ? "redeem" : "spend";
          const iconName = isEarn
            ? "fa-plus"
            : isRedeem
            ? "fa-gift"
            : "fa-minus";
          const amountClass = isEarn ? "positive" : "negative";
          const amountPrefix = isEarn ? "+" : "-";

          return `
          <div class="history-item">
            <div class="history-icon ${iconClass}">
              <i class="fas ${iconName}"></i>
            </div>
            <div class="history-info">
              <p>${item.description || "Transaksi poin"}</p>
              <small>${formatDateID(item.date?.split("T")[0])}</small>
            </div>
            <span class="history-amount ${amountClass}">
              ${amountPrefix}${(item.amount || 0).toLocaleString("id-ID")}
            </span>
          </div>
        `;
        })
        .join("")}
    </div>
  `;
}

// ============================================================
// UPDATE REWARD BADGE COUNT
// ============================================================
function updateRewardBadgeCount() {
  const rewards = getAvailableRewards();
  const badge = document.getElementById("rewardCountBadge");
  if (badge) {
    badge.textContent = rewards.length;
    badge.style.display = rewards.length > 0 ? "inline-block" : "none";
  }
}

// ============================================================
// GET AVAILABLE REWARDS
// ============================================================
function getAvailableRewards() {
  if (!userData || !userData.redeemedRewards) return [];
  const now = new Date();
  return userData.redeemedRewards.filter((r) => {
    if (r.used) return false;
    if (r.expiresAt && new Date(r.expiresAt) < now) return false;
    return true;
  });
}

// ============================================================
// FORMAT DATE SHORT
// ============================================================
function formatDateShort(dateStr) {
  if (!dateStr) return "-";
  try {
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

// ============================================================
// NEWSLETTER
// ============================================================
function initNewsletter() {
  document.querySelectorAll(".newsletter-form").forEach((form) => {
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const emailInput = this.querySelector('input[type="email"]');
      const email = emailInput?.value?.trim();

      if (!email || !Validator.email(email)) {
        showNotification("Masukkan email yang valid", "warning");
        return;
      }

      try {
        await db.collection("newsletter").add({
          email: email,
          subscribedAt: firebase.firestore.FieldValue.serverTimestamp(),
        });

        Swal.fire({
          icon: "success",
          title: "Berhasil!",
          text: "Terima kasih telah berlangganan newsletter kami.",
          timer: 2000,
          showConfirmButton: false,
        });

        emailInput.value = "";
      } catch (error) {
        console.error("Newsletter error:", error);
        Swal.fire({
          icon: "error",
          title: "Gagal",
          text: "Terjadi kesalahan. Silakan coba lagi.",
        });
      }
    });
  });
}

// ============================================================
// CONFIRMATION PAGE FUNCTIONS (FALLBACK)
// ============================================================
function printConfirmation() {
  window.print();
}

function backToHome() {
  const confirmationPage = document.getElementById("confirmationPage");
  const bookingSection = document.getElementById("booking");

  if (confirmationPage) confirmationPage.style.display = "none";
  if (bookingSection) bookingSection.style.display = "block";

  window.scrollTo({ top: 0, behavior: "smooth" });

  updateTotalPrice();
  if (currentUser) showAvailableVouchers();
}

// ============================================================
// SINGLE INITIALIZATION - DOMContentLoaded
// ============================================================
document.addEventListener("DOMContentLoaded", function () {
  console.log("🚀 Hotel Liliath Script Initialized (v2 - lifetimePoints Fix)");

  // Initialize AOS
  if (typeof AOS !== "undefined") {
    AOS.init({
      duration: 800,
      easing: "ease-in-out",
      once: true,
      offset: 100,
    });
  }

  // Set minimum dates for date inputs
  const today = new Date().toISOString().split("T")[0];
  const checkinInput = document.getElementById("checkinDate");
  const checkoutInput = document.getElementById("checkoutDate");

  if (checkinInput) checkinInput.min = today;
  if (checkoutInput) checkoutInput.min = today;

  // Date change listeners
  if (checkinInput) {
    checkinInput.addEventListener("change", function () {
      const checkin = new Date(this.value);
      checkin.setDate(checkin.getDate() + 1);
      if (checkoutInput) {
        checkoutInput.min = checkin.toISOString().split("T")[0];
        if (
          checkoutInput.value &&
          new Date(checkoutInput.value) <= new Date(this.value)
        ) {
          checkoutInput.value = "";
        }
      }
      updateTotalPrice();
    });
  }

  if (checkoutInput) {
    checkoutInput.addEventListener("change", updateTotalPrice);
  }

  // Room type change
  const roomTypeSelect = document.getElementById("roomType");
  if (roomTypeSelect) {
    roomTypeSelect.addEventListener("change", updateTotalPrice);
  }

  // Experience add-on checkboxes
  document.querySelectorAll(".addon-checkbox").forEach((cb) => {
    cb.addEventListener("change", updateTotalPrice);
  });

  // Event add-on checkboxes
  document.querySelectorAll(".event-addon-checkbox").forEach((cb) => {
    cb.addEventListener("change", function () {
      const qtyContainer =
        this.closest(".event-addon-item")?.querySelector(".event-addon-qty");
      if (qtyContainer) {
        qtyContainer.style.display = this.checked ? "flex" : "none";
      }
      updateTotalPrice();
    });
  });

  // Event quantity inputs
  document.querySelectorAll(".event-qty-input").forEach((input) => {
    input.addEventListener("change", updateTotalPrice);
    input.addEventListener("input", updateTotalPrice);
  });

  // Form submission - support both form IDs
  const reservationForm =
    document.getElementById("reservationForm") ||
    document.getElementById("bookingForm");
  if (reservationForm) {
    reservationForm.addEventListener("submit", handleReservationSubmit);
    console.log("✅ Form listener attached to:", reservationForm.id);
  }

  // Navbar scroll effect
  window.addEventListener("scroll", function () {
    const navbar = document.getElementById("mainNav");
    if (navbar) {
      navbar.classList.toggle("scrolled", window.scrollY > 100);
    }
  });

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      const targetId = this.getAttribute("href");
      if (targetId === "#") return;

      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        const navbarHeight =
          document.querySelector(".navbar")?.offsetHeight || 0;
        const targetPosition =
          target.getBoundingClientRect().top +
          window.pageYOffset -
          navbarHeight;
        window.scrollTo({ top: targetPosition, behavior: "smooth" });
      }
    });
  });

  // Initialize other modules
  initRoomFilter();
  initFacilitiesDots();
  initTouchScroll();
  initNewsletter();
  ConnectionManager.init();

  // Check for room parameter in URL
  const urlParams = new URLSearchParams(window.location.search);
  const roomParam = urlParams.get("room");
  if (roomParam && roomTypeSelect) {
    roomTypeSelect.value = decodeURIComponent(roomParam);
    updateTotalPrice();
  }

  // Initialize rewards in form (dengan delay untuk auth state ready)
  setTimeout(() => {
    renderAvailableRewardsInForm();
    console.log("✅ Rewards form initialized");
  }, 1500);

  console.log("✅ All event listeners initialized!");
});

// ============================================================
// END OF SCRIPT.JS - COMPLETE FIXED VERSION v2
// ============================================================

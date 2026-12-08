// ============================================================
// HOTEL LILIATH - COMPLETE JAVASCRIPT (FIXED VERSION v4)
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

// Initialize EmailJS - FIXED: Tambahkan pengecekan dan retry
let emailJSInitialized = false;

function initEmailJS() {
  if (typeof emailjs !== "undefined" && !emailJSInitialized) {
    try {
      emailjs.init(EMAILJS_PUBLIC_KEY);
      emailJSInitialized = true;
      console.log("✅ EmailJS initialized successfully");
    } catch (error) {
      console.error("❌ EmailJS initialization error:", error);
    }
  }
}

// Initialize on load
initEmailJS();

// Retry initialization after DOM loaded
document.addEventListener("DOMContentLoaded", function () {
  if (!emailJSInitialized) {
    setTimeout(initEmailJS, 1000);
  }
});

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
    return String(value)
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

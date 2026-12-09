// ADDITIONAL HELPER FUNCTIONS
// ============================================================
const roomCatalog = {
  "deluxe-room": {
    name: "Deluxe Room", category: "Deluxe", price: 850000, size: "45m²",
    beds: "1 King Bed", floors: "5-10", guests: "2 tamu",
    image: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&q=75&w=1200",
    description: "Kamar elegan dan nyaman dengan pencahayaan hangat, ruang istirahat yang lega, serta pemandangan kota. Cocok untuk wisata pribadi maupun perjalanan bisnis.",
    facilities: ["WiFi berkecepatan tinggi", "AC individual", "Smart TV 43 inci", "Coffee & tea maker", "Kulkas minibar", "Kamar mandi modern", "Meja kerja", "Lemari pakaian", "Brankas", "Room service"],
  },
  "deluxe-twin": {
    name: "Deluxe Twin", category: "Deluxe", price: 900000, size: "45m²",
    beds: "2 Single Beds", floors: "5-10", guests: "2 tamu",
    image: "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&q=75&w=1200",
    description: "Pilihan ideal untuk teman perjalanan atau rekan kerja dengan dua tempat tidur terpisah, pencahayaan nyaman, dan meja kerja fungsional.",
    facilities: ["WiFi berkecepatan tinggi", "AC individual", "2 Smart TV", "Coffee & tea maker", "Kulkas minibar", "Kamar mandi modern", "Meja kerja", "Brankas", "Room service"],
  },
  "superior-deluxe": {
    name: "Superior Deluxe", category: "Deluxe", price: 1100000, size: "55m²",
    beds: "1 King Bed", floors: "8-12", guests: "2 tamu",
    image: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&q=75&w=1200",
    description: "Deluxe yang lebih luas dengan pencahayaan natural, area duduk tambahan, bathtub modern, dan pemandangan kota pilihan.",
    facilities: ["WiFi berkecepatan tinggi", "AC individual", "Smart TV 50 inci", "Coffee & tea maker", "Minibar", "Bathtub", "Bath amenities", "Area duduk", "Meja kerja", "Brankas", "Room service"],
  },
  "executive-suite": {
    name: "Executive Suite", category: "Executive", price: 1500000, size: "75m²",
    beds: "1 King Bed", floors: "12-18", guests: "3 tamu",
    image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&q=75&w=1200",
    description: "Suite eksklusif dengan ruang tamu terpisah, interior premium, pemandangan kota spektakuler, dan layanan prioritas.",
    facilities: ["WiFi berkecepatan tinggi", "AC individual", "TV 55 inci", "Nespresso machine", "Minibar premium", "Bathtub", "Ruang tamu terpisah", "Layanan priority", "Meja kerja", "Brankas", "Bathrobe & sandal", "24-hour room service"],
  },
  "executive-family": {
    name: "Executive Family", category: "Executive", price: 2200000, size: "90m²",
    beds: "1 King + 2 Single", floors: "12-18", guests: "4 tamu",
    image: "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&q=75&w=1200",
    description: "Kamar luas khusus keluarga dengan zona tidur terpisah, ruang bermain kecil, fasilitas hiburan, dan ruang untuk berkumpul bersama.",
    facilities: ["WiFi berkecepatan tinggi", "AC individual", "2 Smart TV", "PlayStation", "Minibar", "Bathtub", "Ruang keluarga", "Extra bedding", "Coffee & tea maker", "Brankas", "Akses kolam renang", "24-hour room service"],
  },
  "junior-suite": {
    name: "Junior Suite", category: "Executive", price: 1800000, size: "65m²",
    beds: "1 King Bed", floors: "15-18", guests: "3 tamu",
    image: "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&q=75&w=1200",
    description: "Suite kompak dengan area lounge elegan, minibar lengkap, kamar mandi luas, dan city view memukau dari lantai tinggi.",
    facilities: ["WiFi berkecepatan tinggi", "AC individual", "Smart TV", "Nespresso machine", "Minibar", "Bathtub", "Area lounge", "Meja kerja", "Brankas", "Bathrobe", "Late checkout sesuai ketersediaan"],
  },
  "honeymoon-suite": {
    name: "Honeymoon Suite", category: "Honeymoon", price: 2800000, size: "85m²",
    beds: "1 Super King", floors: "18-20", guests: "2 tamu",
    image: "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&q=75&w=1200",
    description: "Suite romantis dengan suasana pribadi, setup bunga, welcome amenities, bathtub atau jacuzzi, dan pengalaman pasangan eksklusif.",
    facilities: ["WiFi berkecepatan tinggi", "AC individual", "Smart TV", "Jacuzzi", "Champagne welcome", "Romantic turndown", "Minibar premium", "Bath amenities", "Couple spa credit", "Dekorasi kamar", "Butler on request"],
  },
  "presidential-suite": {
    name: "Presidential Suite", category: "Presidential", price: 3500000, size: "150m²",
    beds: "2 King Beds", floors: "20-24", guests: "4 tamu",
    image: "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&q=75&w=1200",
    description: "Suite mewah dengan ruang tamu luas, jacuzzi pribadi, private bar, dua kamar tidur, dan layanan butler selama 24 jam.",
    facilities: ["WiFi berkecepatan tinggi", "2 Smart TV", "Jacuzzi pribadi", "Private bar", "Ruang tamu mewah", "Dining area", "Walk-in closet", "Brankas", "Nespresso machine", "Layanan butler 24 jam", "Airport transfer", "Executive lounge access"],
  },
  "royal-presidential": {
    name: "Royal Presidential", category: "Presidential", price: 5500000, size: "200m²",
    beds: "2 King Beds", floors: "22-25", guests: "6 tamu",
    image: "https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&q=75&w=1200",
    description: "Kemewahan royal dengan private dining room, panorama kota, sauna pribadi, ruang pertemuan, dan layanan personal lengkap.",
    facilities: ["WiFi berkecepatan tinggi", "Private dining room", "Jacuzzi", "Sauna pribadi", "Private bar", "Ruang tamu dan meeting", "2 kamar tidur utama", "Walk-in closet", "Layanan butler 24 jam", "Private chef", "Airport limousine", "Executive lounge access"],
  },
  "ambassador-suite": {
    name: "Ambassador Suite", category: "Presidential", price: 4500000, size: "180m²",
    beds: "1 Super King", floors: "20-24", guests: "4 tamu",
    image: "https://images.unsplash.com/photo-1560448204-603b3fc33ddc?auto=format&q=75&w=1200",
    description: "Suite diplomat dengan private terrace, ruang kerja dan meeting terpisah, serta privasi tinggi untuk tamu bisnis maupun keluarga.",
    facilities: ["WiFi berkecepatan tinggi", "Private terrace", "Meeting room", "Home office", "Jacuzzi", "Private bar", "Smart TV", "Walk-in closet", "Layanan butler", "Nespresso machine", "Airport transfer", "Executive lounge access"],
  },
  "sky-penthouse": {
    name: "Sky Penthouse", category: "Penthouse", price: 15000000, size: "350m²",
    beds: "3 King Beds", floors: "28-29", guests: "8 tamu",
    image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&q=75&w=1200",
    description: "Penthouse eksklusif berlantai ganda dengan private pool, rooftop lounge, private theater, dapur, dan 360° panorama kota.",
    facilities: ["Private infinity pool", "360° city view", "Private theater", "Dapur lengkap", "Private chef", "Jacuzzi", "Ruang tamu luas", "3 kamar tidur", "Lift privat", "Butler pribadi", "Luxury limousine", "Private spa session"],
  },
  "royal-penthouse": {
    name: "Royal Penthouse", category: "Penthouse", price: 35000000, size: "500m²",
    beds: "4 King Beds", floors: "30", guests: "12 tamu",
    image: "https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&q=75&w=1200",
    description: "Pengalaman tinggal paling eksklusif di Hotel Liliath dengan private pool, helipad access, spa pribadi, ballroom mini, dan tim staf personal 24 jam.",
    facilities: ["Private rooftop pool", "Helipad access", "Private spa", "Ballroom mini", "Private chef", "Wine cellar", "4 kamar tidur utama", "Home cinema", "Lift privat", "5 personal staff", "Security 24 jam", "Luxury limousine & airport fast track"],
  },
};

function showTierDetails(tier) {
  const tierDetails = {
    bronze: {
      title: "Bronze",
      text: "Level awal untuk setiap pengguna baru dengan voucher Welcome 20%, 1x poin, dan berbagai keuntungan dasar.",
    },
    silver: {
      title: "Silver",
      text: "Naik ke Silver melalui pencapaian 1.000 poin. Mendapat voucher MEMBER10 yang dapat dipakai berulang selama tetap Silver atau lebih tinggi.",
    },
    gold: {
      title: "Gold",
      text: "Naik ke Gold melalui pencapaian 5.000 poin. Mendapat 2x poin, voucher GOLD15 berulang, room upgrade, dan lounge access.",
    },
    platinum: {
      title: "Platinum",
      text: "Level tertinggi dari pencapaian 15.000 poin. Mendapat 3x poin, voucher PLATINUM20 berulang, concierge personal, dan suite upgrade.",
    },
  };
  const detail = tierDetails[tier];
  if (!detail || typeof Swal === "undefined") return;
  Swal.fire({
    title: `Level ${detail.title}`,
    text: detail.text,
    confirmButtonText: "Mengerti",
    confirmButtonColor: "#c9a227",
  });
}

function initRoomDetail() {
  const detailRoot = document.getElementById("roomDetailRoot");
  if (!detailRoot) return;

  const params = new URLSearchParams(window.location.search);
  const slug = params.get("room");
  const room = roomCatalog[slug];
  if (!room) {
    detailRoot.innerHTML = '<div class="container py-5 text-center"><h2>Kamar tidak ditemukan</h2><a class="btn btn-luxury mt-3" href="rooms.html">Kembali ke Daftar Kamar</a></div>';
    return;
  }

  document.title = `${room.name} - Hotel Liliath`;
  detailRoot.innerHTML = `
    <section class="room-detail-hero" style="background-image: linear-gradient(rgba(0,0,0,.45), rgba(0,0,0,.65)), url('${room.image}')">
      <div class="container">
        <a class="room-back-link" href="rooms.html"><i class="fas fa-arrow-left me-2"></i>Kembali ke Kamar</a>
        <div class="room-detail-hero-content">
          <span class="room-detail-category">${room.category}</span>
          <h1>${room.name}</h1>
          <p>Mulai ${formatCurrency(room.price)} / malam</p>
        </div>
      </div>
    </section>
    <section class="room-detail-section">
      <div class="container">
        <div class="row g-4">
          <div class="col-lg-8">
            <div class="room-detail-card">
              <h2>Tentang Kamar</h2>
              <p class="room-detail-description">${room.description}</p>
              <div class="room-detail-spec-grid">
                <div><i class="fas fa-bed"></i><span><small>Tempat Tidur</small><strong>${room.beds}</strong></span></div>
                <div><i class="fas fa-ruler-combined"></i><span><small>Ukuran</small><strong>${room.size}</strong></span></div>
                <div><i class="fas fa-users"></i><span><small>Kapasitas</small><strong>${room.guests}</strong></span></div>
                <div><i class="fas fa-building"></i><span><small>Lantai</small><strong>${room.floors}</strong></span></div>
              </div>
            </div>
            <div class="room-detail-card mt-4">
              <h2>Fasilitas Kamar</h2>
              <div class="room-facility-grid">
                ${room.facilities.map((facility) => `<div><i class="fas fa-check-circle"></i><span>${facility}</span></div>`).join("")}
              </div>
            </div>
          </div>
          <div class="col-lg-4">
            <aside class="room-booking-card">
              <span>Mulai dari</span>
              <div class="room-booking-price">${formatCurrency(room.price)} <small>/ malam</small></div>
              <ul>
                <li><i class="fas fa-check"></i>Pembatalan fleksibel sesuai syarat</li>
                <li><i class="fas fa-check"></i>Konfirmasi reservasi instan</li>
                <li><i class="fas fa-check"></i>Opsi sarapan dan preferensi kamar</li>
              </ul>
              <button class="btn btn-luxury w-100" onclick="bookRoom('${room.name}')">
                <i class="fas fa-calendar-check me-2"></i>Pesan Kamar
              </button>
            </aside>
          </div>
        </div>
      </div>
    </section>
  `;
}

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
        } else {
          card.style.display = "none";
        }
      });
    });
  });

  const slugByRoomName = {
    "Deluxe Room": "deluxe-room",
    "Deluxe Twin": "deluxe-twin",
    "Superior Deluxe": "superior-deluxe",
    "Executive Suite": "executive-suite",
    "Executive Family": "executive-family",
    "Junior Suite": "junior-suite",
    "Honeymoon Suite": "honeymoon-suite",
    "Presidential Suite": "presidential-suite",
    "Royal Presidential": "royal-presidential",
    "Ambassador Suite": "ambassador-suite",
    "Sky Penthouse": "sky-penthouse",
    "Royal Penthouse": "royal-penthouse",
  };

  document.querySelectorAll(".room-card").forEach((card) => {
    const title = card.querySelector(".room-title")?.textContent.trim();
    const slug = slugByRoomName[title];
    if (!slug) return;

    card.classList.add("room-card-clickable");
    card.addEventListener("click", (event) => {
      if (event.target.closest("button, a")) return;
      window.location.href = `room-detail.html?room=${slug}`;
    });

    const bookingButton = card.querySelector(".room-footer button");
    if (bookingButton) {
      const detailLink = document.createElement("a");
      detailLink.href = `room-detail.html?room=${slug}`;
      detailLink.className = bookingButton.className;
      detailLink.innerHTML = '<i class="fas fa-arrow-right me-2"></i>Lihat Detail';
      bookingButton.replaceWith(detailLink);
    }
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
      container.scrollTo({ left: i * (350 * 3), behavior: "smooth" });
    };
    dotsContainer.appendChild(dot);
  }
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

function scrollFacilities(direction) {
  const container = DOM.get("facilitiesScroll");
  if (!container) return;
  container.scrollBy({ left: direction * 350, behavior: "smooth" });
}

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
          timer: 2000,
          showConfirmButton: false,
        });
        emailInput.value = "";
      } catch (error) {
        Swal.fire({
          icon: "error",
          title: "Gagal",
          text: "Silakan coba lagi.",
        });
      }
    });
  });
}

function printConfirmation() {
  window.print();
}

function backToHome() {
  window.location.href = "index.html";
}

// ============================================================
// DOMContentLoaded INITIALIZATION
// ============================================================
document.addEventListener("DOMContentLoaded", function () {
  console.log("🚀 Hotel Liliath Script v4 Initialized");

  // Initialize AOS
  if (typeof AOS !== "undefined") {
    AOS.init({ duration: 800, once: true });
  }

  // Set date inputs
  const today = new Date().toISOString().split("T")[0];
  const checkinInput = document.getElementById("checkinDate");
  const checkoutInput = document.getElementById("checkoutDate");

  if (checkinInput) checkinInput.min = today;
  if (checkoutInput) checkoutInput.min = today;

  if (checkinInput) {
    checkinInput.addEventListener("change", function () {
      const checkin = new Date(this.value);
      checkin.setDate(checkin.getDate() + 1);
      if (checkoutInput)
        checkoutInput.min = checkin.toISOString().split("T")[0];
      updateTotalPrice();
    });
  }

  if (checkoutInput) {
    checkoutInput.addEventListener("change", updateTotalPrice);
  }

  const roomTypeSelect = document.getElementById("roomType");
  if (roomTypeSelect) {
    roomTypeSelect.addEventListener("change", updateTotalPrice);
    const pendingRoomType = localStorage.getItem("pendingRoomType");
    if (pendingRoomType) {
      const optionExists = Array.from(roomTypeSelect.options).some(
        (option) => option.value === pendingRoomType
      );
      if (optionExists) {
        roomTypeSelect.value = pendingRoomType;
        updateTotalPrice();
      }
      localStorage.removeItem("pendingRoomType");
    }
  }

  ["roomPreference", "bedType", "breakfastOption"].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", updateTotalPrice);
  });
  document.getElementById("guestCount")?.addEventListener("input", updateTotalPrice);
  document.getElementById("guestCount")?.addEventListener("change", updateTotalPrice);

  // Add-on listeners
  document.querySelectorAll(".addon-checkbox").forEach((cb) => {
    cb.addEventListener("change", updateTotalPrice);
  });

  document.querySelectorAll(".event-addon-checkbox").forEach((cb) => {
    cb.addEventListener("change", function () {
      const qtyContainer =
        this.closest(".event-addon-item")?.querySelector(".event-addon-qty");
      if (qtyContainer)
        qtyContainer.style.display = this.checked ? "flex" : "none";
      updateTotalPrice();
    });
  });

  document.querySelectorAll(".event-qty-input").forEach((input) => {
    input.addEventListener("change", updateTotalPrice);
    input.addEventListener("input", updateTotalPrice);
  });

  // Form submit handler
  const reservationForm =
    document.getElementById("reservationForm") ||
    document.getElementById("bookingForm");
  if (reservationForm) {
    reservationForm.addEventListener("submit", handleReservationSubmit);
  }

  // Navbar scroll effect
  window.addEventListener("scroll", function () {
    const navbar = document.getElementById("mainNav");
    if (navbar) navbar.classList.toggle("scrolled", window.scrollY > 100);
  });

  // Initialize other components
  initRoomFilter();
  initRoomDetail();
  initBallroomPage();
  initBallroomAdminPage();
  initBallroomPaymentPage();
  initBallroomConfirmationPage();
  initCustomerInboxPage();
  initAdminDashboard();
  initFacilitiesDots();
  initTouchScroll();
  initNewsletter();
  ConnectionManager.init();

  // Render rewards after a delay to ensure user data is loaded
  setTimeout(() => renderAvailableRewardsInForm(), 1500);

  console.log("✅ All components initialized!");
});

// ============================================================
// END OF SCRIPT.JS v4
// ============================================================

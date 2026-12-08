// MODAL FUNCTIONS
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
    return;
  }

  const modal = new bootstrap.Modal(modalEl);

  const currentPoints = userData.points || 0;
  const lifetimePoints = userData.lifetimePoints || currentPoints;
  const tier = getUserTier();
  const tierConfig = membershipTiers[tier];

  const saldoPoin = document.getElementById("modalSaldoPoin");
  if (saldoPoin) saldoPoin.textContent = currentPoints.toLocaleString("id-ID");

  const lifetimePoin = document.getElementById("modalLifetimePoin");
  if (lifetimePoin)
    lifetimePoin.textContent = lifetimePoints.toLocaleString("id-ID");

  const tierName = document.getElementById("modalTierName");
  if (tierName) tierName.textContent = tierConfig?.name || tier;

  const multiplier = document.getElementById("modalMultiplier");
  if (multiplier) multiplier.textContent = `${tierConfig?.multiplier || 1}x`;

  renderRewardsCatalog();
  renderMyRewards();
  renderPointsHistory();
  updateRewardBadgeCount();

  modal.show();
}

function renderRewardsCatalog() {
  const container = document.getElementById("rewardsCatalogContainer");
  if (!container || !userData) return;

  const userPoints = userData.points || 0;

  const categories = {
    discount: { name: "Diskon", icon: "fa-percent", rewards: [] },
    dining: { name: "Kuliner", icon: "fa-utensils", rewards: [] },
    wellness: { name: "Spa & Wellness", icon: "fa-spa", rewards: [] },
    room: { name: "Kamar & Menginap", icon: "fa-bed", rewards: [] },
    service: { name: "Layanan", icon: "fa-concierge-bell", rewards: [] },
  };

  Object.entries(rewardsCatalog).forEach(([id, reward]) => {
    const category = reward.category || "service";
    if (categories[category]) {
      categories[category].rewards.push({ id, ...reward });
    }
  });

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
              return `
              <div class="reward-item ${!canRedeem ? "disabled" : ""}">
                <div class="reward-item-icon"><i class="fas ${
                  reward.icon
                }"></i></div>
                <div class="reward-item-info">
                  <div class="reward-item-name">${reward.name}</div>
                  <div class="reward-item-desc">${reward.description}</div>
                  <span class="reward-points-badge">
                    <i class="fas fa-coins"></i> ${reward.points.toLocaleString(
                      "id-ID"
                    )}
                  </span>
                </div>
                <button class="btn-reward ${
                  canRedeem ? "btn-reward-active" : "btn-reward-locked"
                }"
                  onclick="redeemReward('${reward.id}', ${reward.points})" ${
                !canRedeem ? "disabled" : ""
              }>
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

  container.innerHTML =
    html || '<div class="empty-state"><p>Tidak ada reward</p></div>';
}

function renderMyRewards() {
  const container = document.getElementById("myRewardsContainer");
  if (!container) return;

  const rewards = getAvailableRewards();

  if (rewards.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-box-open"></i>
        <p>Belum ada reward yang siap digunakan</p>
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
          <div class="my-reward-icon"><i class="fas ${
            reward.icon || "fa-gift"
          }"></i></div>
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
  `;
}

function renderPointsHistory() {
  const container = document.getElementById("pointsHistoryContainer");
  if (!container || !userData) return;

  const history = userData.pointsHistory || [];

  if (history.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>Belum ada riwayat poin</p></div>`;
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
          return `
          <div class="history-item">
            <div class="history-icon ${isEarn ? "earn" : "redeem"}">
              <i class="fas ${isEarn ? "fa-plus" : "fa-gift"}"></i>
            </div>
            <div class="history-info">
              <p>${item.description || "Transaksi poin"}</p>
              <small>${formatDateID(item.date?.split("T")[0])}</small>
            </div>
            <span class="history-amount ${isEarn ? "positive" : "negative"}">
              ${isEarn ? "+" : "-"}${(item.amount || 0).toLocaleString("id-ID")}
            </span>
          </div>
        `;
        })
        .join("")}
    </div>
  `;
}

function updateRewardBadgeCount() {
  const rewards = getAvailableRewards();
  const badge = document.getElementById("rewardCountBadge");
  if (badge) {
    badge.textContent = rewards.length;
    badge.style.display = rewards.length > 0 ? "inline-block" : "none";
  }
}

// ============================================================
// PROFILE MODAL - FIXED dengan Progress Bar
// ============================================================
function showProfileModal() {
  if (!currentUser || !userData) return;

  const modalEl = document.getElementById("profileModal");
  if (!modalEl) return;

  const modal = new bootstrap.Modal(modalEl);

  // Update basic info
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
    profileAvatar.onerror = function () {
      this.src = "https://via.placeholder.com/120";
    };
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

  // Update tier badge
  const tier = getUserTier();
  if (profileTierBadge) {
    profileTierBadge.textContent = membershipTiers[tier].name;
    profileTierBadge.className = "member-tier-badge " + tier;
  }

  // ============================================================
  // TIER PROGRESS - Menggunakan lifetimePoints
  // ============================================================
  const lifetimePoints = userData.lifetimePoints || userData.points || 0;
  let tierProgress = 100;
  let tierProgressText = "🎉 Tier maksimal tercapai!";
  let nextTierName = "";
  let pointsNeeded = 0;

  if (tier === "bronze") {
    const target = membershipTiers.silver.min;
    tierProgress = Math.min((lifetimePoints / target) * 100, 100);
    pointsNeeded = target - lifetimePoints;
    nextTierName = "Silver";
    tierProgressText = `${lifetimePoints.toLocaleString(
      "id-ID"
    )} / ${target.toLocaleString("id-ID")} lifetime poin untuk ${nextTierName}`;
  } else if (tier === "silver") {
    const prevTarget = membershipTiers.silver.min;
    const target = membershipTiers.gold.min;
    tierProgress = Math.min(
      ((lifetimePoints - prevTarget) / (target - prevTarget)) * 100,
      100
    );
    pointsNeeded = target - lifetimePoints;
    nextTierName = "Gold";
    tierProgressText = `${lifetimePoints.toLocaleString(
      "id-ID"
    )} / ${target.toLocaleString("id-ID")} lifetime poin untuk ${nextTierName}`;
  } else if (tier === "gold") {
    const prevTarget = membershipTiers.gold.min;
    const target = membershipTiers.platinum.min;
    tierProgress = Math.min(
      ((lifetimePoints - prevTarget) / (target - prevTarget)) * 100,
      100
    );
    pointsNeeded = target - lifetimePoints;
    nextTierName = "Platinum";
    tierProgressText = `${lifetimePoints.toLocaleString(
      "id-ID"
    )} / ${target.toLocaleString("id-ID")} lifetime poin untuk ${nextTierName}`;
  }

  const tierProgressBar = document.getElementById("tierProgressBar");
  const tierProgressText_el = document.getElementById("tierProgressText");

  if (tierProgressBar) {
    tierProgressBar.style.width = tierProgress + "%";
    tierProgressBar.setAttribute("aria-valuenow", tierProgress);

    // Set warna berdasarkan tier
    tierProgressBar.className = "progress-bar";
    if (tier === "bronze") {
      tierProgressBar.style.backgroundColor = "#cd7f32";
    } else if (tier === "silver") {
      tierProgressBar.style.backgroundColor = "#c0c0c0";
    } else if (tier === "gold") {
      tierProgressBar.style.backgroundColor = "#ffd700";
    } else {
      tierProgressBar.style.backgroundColor = "#e5e4e2";
    }
  }

  if (tierProgressText_el) {
    tierProgressText_el.innerHTML = tierProgressText;
    if (pointsNeeded > 0) {
      tierProgressText_el.innerHTML += `<br><small class="text-muted">Butuh ${pointsNeeded.toLocaleString(
        "id-ID"
      )} poin lagi</small>`;
    }
  }

  // ============================================================
  // SPENDING PROGRESS - Untuk unlock voucher
  // ============================================================
  const spending = userData.totalSpending || 0;
  let spendingProgress = 0;
  let spendingProgressText = "";
  let nextVoucher = "";
  let spendingNeeded = 0;

  const spendingMilestones = [
    { threshold: 5000000, voucher: "LOYAL15", discount: "15%" },
    { threshold: 10000000, voucher: "VIP20", discount: "20%" },
    { threshold: 25000000, voucher: "ELITE25", discount: "25%" },
    { threshold: 50000000, voucher: "SUPREME30", discount: "30%" },
  ];

  // Cari milestone berikutnya
  let currentMilestone = null;
  let nextMilestone = null;

  for (let i = 0; i < spendingMilestones.length; i++) {
    if (spending < spendingMilestones[i].threshold) {
      nextMilestone = spendingMilestones[i];
      currentMilestone = i > 0 ? spendingMilestones[i - 1] : null;
      break;
    }
  }

  if (nextMilestone) {
    const prevThreshold = currentMilestone ? currentMilestone.threshold : 0;
    spendingProgress =
      ((spending - prevThreshold) / (nextMilestone.threshold - prevThreshold)) *
      100;
    spendingNeeded = nextMilestone.threshold - spending;
    nextVoucher = nextMilestone.voucher;
    spendingProgressText = `${formatCurrency(spending)} / ${formatCurrency(
      nextMilestone.threshold
    )}`;
  } else {
    spendingProgress = 100;
    spendingProgressText = "🎉 Semua voucher spending sudah terbuka!";
  }

  const spendingProgressBar = document.getElementById("spendingProgressBar");
  const spendingProgressText_el = document.getElementById(
    "spendingProgressText"
  );

  if (spendingProgressBar) {
    spendingProgressBar.style.width = Math.min(spendingProgress, 100) + "%";
    spendingProgressBar.setAttribute("aria-valuenow", spendingProgress);
  }

  if (spendingProgressText_el) {
    spendingProgressText_el.innerHTML = spendingProgressText;
    if (spendingNeeded > 0 && nextVoucher) {
      spendingProgressText_el.innerHTML += `<br><small class="text-muted">Belanja ${formatCurrency(
        spendingNeeded
      )} lagi untuk voucher <strong>${nextVoucher}</strong></small>`;
    }
  }

  modal.show();
}

// ============================================================
// VOUCHERS MODAL
// ============================================================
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

  (userData.vouchers || []).forEach((code) => {
    if (masterVouchers[code]) {
      const voucher = masterVouchers[code];
      const isExpired = voucher.expiry && new Date(voucher.expiry) < now;
      allVouchers.push({
        code,
        ...voucher,
        status: isExpired
          ? "expired"
          : voucher.minTier
          ? "available"
          : usedVouchers.includes(code)
          ? "used"
          : "available",
      });
    }
  });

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
          status: "available",
        });
      }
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
        } else {
          statusIcon = '<i class="fas fa-clock text-secondary"></i>';
          statusText = "Kadaluarsa";
        }

        return `
        <div class="voucher-card ${statusClass}">
          <div class="voucher-header">
            <span class="voucher-code">${v.code}</span>
            ${statusIcon}
          </div>
          <h6 class="voucher-name">${Validator.sanitize(v.name)}</h6>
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

// ============================================================
// BOOKING HISTORY MODAL
// ============================================================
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
          <p><strong>Kamar:</strong> ${Validator.sanitize(booking.roomType)}</p>
          <p><strong>Nomor Kamar:</strong> ${booking.roomNumber} (Lt. ${
          booking.floor
        })</p>
          <p><strong>Check-in:</strong> ${formatDateID(booking.checkin)}</p>
          <p><strong>Check-out:</strong> ${formatDateID(booking.checkout)}</p>
          <p><strong>Total:</strong> ${formatCurrency(booking.totalPrice)}</p>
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

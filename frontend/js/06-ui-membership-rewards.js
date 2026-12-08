// UI UPDATES
// ============================================================
function updateUIForLoggedInUser() {
  if (!currentUser) return;

  DOM.setDisplay("guestMenu", "none");
  DOM.setDisplay("userMenu", "block");

  const userDropdown = document.querySelector("#userMenu .dropdown-menu");
  if (userDropdown && !document.getElementById("customerInboxMenuItem")) {
    const inboxItem = document.createElement("li");
    inboxItem.id = "customerInboxMenuItem";
    inboxItem.innerHTML = `
      <a class="dropdown-item" href="customer-inbox.html">
        <i class="fas fa-inbox me-2"></i>Inbox Reservasi
      </a>`;
    const logoutItem = userDropdown.querySelector('a[onclick*="logoutUser"]')?.closest("li");
    if (logoutItem) {
      userDropdown.insertBefore(inboxItem, logoutItem);
    } else {
      userDropdown.appendChild(inboxItem);
    }
  }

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

  if (TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf("silver")) {
    availableVouchers.push("MEMBER10");
  }
  if (TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf("gold")) {
    availableVouchers.push("GOLD15");
  }
  if (TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf("platinum")) {
    availableVouchers.push("PLATINUM20");
  }

  availableVouchers = [...new Set(availableVouchers)].filter((code) => {
    const voucher = masterVouchers[code];
    if (!voucher) return false;
    if (voucher.minTier) {
      return TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf(voucher.minTier);
    }
    if ((userData.usedVouchers || []).includes(code)) return false;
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
    badge.innerHTML = `<i class="fas fa-ticket-alt me-1"></i>${voucher.name} - ${voucher.discount * 100}%`;
    badge.dataset.voucherCode = code;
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
// MEMBERSHIP & POINTS
// ============================================================
function getUserTier() {
  if (!userData) return "bronze";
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
        lifetimePoints: firebase.firestore.FieldValue.increment(points),
        pointsHistory: firebase.firestore.FieldValue.arrayUnion(pointsEntry),
      });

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
      const userDoc = await db.collection("users").doc(currentUser.uid).get();
      userData = userDoc.data();
    } catch (error) {
      console.error("Error updating vouchers:", error);
    }
  }

  return unlockedVouchers;
}

async function checkTierUpgrade() {
  if (!currentUser || !userData) return;

  const currentTier = userData.tier || "bronze";
  const newTier = getUserTier();

  const currentTierIndex = TIER_ORDER.indexOf(currentTier);
  const newTierIndex = TIER_ORDER.indexOf(newTier);

  if (newTierIndex > currentTierIndex) {
    try {
      await db.collection("users").doc(currentUser.uid).update({
        tier: newTier,
      });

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

  if (voucher.requireLogin && !currentUser) {
    if (status) {
      status.innerHTML =
        '<span class="text-warning"><i class="fas fa-lock me-1"></i>Login untuk menggunakan voucher ini</span>';
    }
    appliedVoucher = null;
    updateTotalPrice();
    return;
  }

  if (voucher.memberOnly && userData) {
    const tier = getUserTier();

    if (
      voucher.minTier &&
      TIER_ORDER.indexOf(tier) < TIER_ORDER.indexOf(voucher.minTier)
    ) {
      if (status) {
        status.innerHTML =
          '<span class="text-warning"><i class="fas fa-lock me-1"></i>Voucher ini hanya untuk tier yang memenuhi syarat</span>';
      }
      appliedVoucher = null;
      updateTotalPrice();
      return;
    }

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

    const isReusableTierVoucher = Boolean(voucher.minTier);
    if (!isReusableTierVoucher && (userData.usedVouchers || []).includes(input)) {
      if (status) {
        status.innerHTML =
          '<span class="text-danger"><i class="fas fa-times-circle me-1"></i>Voucher sudah pernah digunakan</span>';
      }
      appliedVoucher = null;
      updateTotalPrice();
      return;
    }
  }

  if (voucher.expiry && new Date(voucher.expiry) < new Date()) {
    if (status) {
      status.innerHTML =
        '<span class="text-danger"><i class="fas fa-times-circle me-1"></i>Voucher sudah kadaluarsa</span>';
    }
    appliedVoucher = null;
    updateTotalPrice();
    return;
  }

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
// REWARDS SYSTEM - FIXED: Reward hanya bisa dipakai sekali
// ============================================================

/**
 * Get user rewards dari Firestore atau localStorage
 */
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

/**
 * getAvailableRewards - FIXED: Filter reward yang belum dipakai
 */
function getAvailableRewards() {
  const rewards = getUserRewards();
  if (!rewards || rewards.length === 0) return [];

  const now = new Date();

  return rewards.filter((reward) => {
    // PENTING: Cek apakah reward sudah digunakan
    if (reward.isUsed === true) {
      console.log(`⛔ Reward ${reward.id} sudah digunakan`);
      return false;
    }
    // Cek apakah reward sudah expired
    if (reward.expiresAt && new Date(reward.expiresAt) < now) {
      console.log(`⛔ Reward ${reward.id} sudah expired`);
      return false;
    }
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
  const availableRewards = getAvailableRewards();

  checkboxes.forEach((cb) => {
    // FIXED: Verifikasi bahwa reward masih tersedia
    const rewardId = cb.value;
    const isStillAvailable = availableRewards.some((r) => r.id === rewardId);

    if (isStillAvailable) {
      selectedRewards.push({
        id: rewardId,
        name: cb.dataset.name || "",
        value: parseFloat(cb.dataset.value) || 0,
        discountPercent: parseFloat(cb.dataset.discount) || 0,
        isDiscount: cb.dataset.isDiscount === "true",
        isUpgrade: cb.dataset.isUpgrade === "true",
        isFreeNight: cb.dataset.isFreenight === "true",
      });
    } else {
      console.warn(`⚠️ Reward ${rewardId} tidak tersedia lagi`);
      cb.checked = false;
    }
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
 * redeemReward - Menukar poin dengan reward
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
      isUsed: false, // PENTING: Default belum digunakan
      usedInBooking: null,
      usedAt: null,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const pointsEntry = {
      amount: pointsCost,
      description: `Redeem: ${reward.name}`,
      date: new Date().toISOString(),
      type: "redeem",
    };

    const freshDoc = await db.collection("users").doc(currentUser.uid).get();
    const freshData = freshDoc.data();

    const existingRewards = freshData.redeemedRewards || [];
    const updatedRewards = [...existingRewards, newReward];

    await db
      .collection("users")
      .doc(currentUser.uid)
      .update({
        points: firebase.firestore.FieldValue.increment(-pointsCost),
        pointsHistory: firebase.firestore.FieldValue.arrayUnion(pointsEntry),
        redeemedRewards: updatedRewards,
      });

    localStorage.setItem("userRewards", JSON.stringify(updatedRewards));

    const userDoc = await db.collection("users").doc(currentUser.uid).get();
    userData = userDoc.data();

    if (!userData.redeemedRewards) {
      userData.redeemedRewards = updatedRewards;
    }

    console.log("✅ Reward saved:", newReward);

    Swal.fire({
      icon: "success",
      title: "Berhasil Ditukar!",
      html: `
        <div style="text-align: center;">
          <h4>${Validator.sanitize(reward.name)}</h4>
          <p style="color: #666;">Reward dapat digunakan saat reservasi</p>
          <p style="font-size: 0.85rem; color: #888;">Berlaku hingga 90 hari ke depan</p>
        </div>
      `,
      confirmButtonColor: "#c9a227",
    });

    if (typeof confetti !== "undefined") {
      confetti({ particleCount: 100, spread: 70 });
    }

    updateUIForLoggedInUser();
    renderAvailableRewardsInForm();
    updateRewardBadgeCount();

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
                <i class="fas ${reward.icon || "fa-gift"}"></i>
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

// ============================================================
// MARK REWARDS AS USED - FIXED: Pastikan reward ditandai sebagai sudah dipakai
// ============================================================
async function markRewardsAsUsed(rewardIds, bookingId) {
  if (!rewardIds || rewardIds.length === 0) return;
  if (!currentUser || !userData) return;

  console.log("📝 Marking rewards as used:", rewardIds);

  try {
    // Ambil data terbaru dari Firestore
    const userDoc = await db.collection("users").doc(currentUser.uid).get();
    const freshData = userDoc.data();

    let rewards = freshData.redeemedRewards || [];
    let updated = false;

    rewards = rewards.map((reward) => {
      if (rewardIds.includes(reward.id)) {
        // FIXED: Pastikan isUsed di-set menjadi true
        if (!reward.isUsed) {
          updated = true;
          console.log(`✅ Marking reward ${reward.id} as used`);
          return {
            ...reward,
            isUsed: true,
            usedInBooking: bookingId,
            usedAt: new Date().toISOString(),
          };
        }
      }
      return reward;
    });

    if (updated) {
      // Update ke Firestore
      await db.collection("users").doc(currentUser.uid).update({
        redeemedRewards: rewards,
      });

      // Update localStorage
      localStorage.setItem("userRewards", JSON.stringify(rewards));

      // Update userData lokal
      userData.redeemedRewards = rewards;

      // Re-render form rewards
      renderAvailableRewardsInForm();

      console.log("✅ Rewards marked as used successfully");
    }
  } catch (error) {
    console.error("❌ Error marking rewards as used:", error);
    throw error; // Re-throw untuk handling di caller
  }
}

// ============================================================

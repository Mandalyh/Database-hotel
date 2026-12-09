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

const userProfilePromises = new Map();

function initializeUserProfile(user) {
  const cachedPromise = userProfilePromises.get(user.uid);
  if (cachedPromise) return cachedPromise;

  const userRef = db.collection("users").doc(user.uid);
  const profilePromise = (async () => {
    const userDoc = await userRef.get();
    if (!userDoc.exists) {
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
        vouchers: ["WELCOME20"],
        usedVouchers: [],
        bookingHistory: [],
        pointsHistory: [],
        redeemedRewards: [],
      };
      await userRef.set(newUserData);
      return { data: newUserData, isNew: true };
    }

    const data = userDoc.data();
    const updateData = {};

    if ((data.vouchers || []).includes("WELCOME5")) {
      data.vouchers = data.vouchers
        .filter((code) => code !== "WELCOME5")
        .concat("WELCOME20");
      updateData.vouchers = [...new Set(data.vouchers)];
    }

    if (!data.redeemedRewards) {
      data.redeemedRewards = [];
      updateData.redeemedRewards = [];
    }

    if (data.lifetimePoints === undefined) {
      let calculatedLifetime = 0;
      if (data.pointsHistory && data.pointsHistory.length > 0) {
        data.pointsHistory.forEach((entry) => {
          if (entry.type === "earn") {
            calculatedLifetime += entry.amount || 0;
          }
        });
      }
      if (calculatedLifetime === 0) {
        calculatedLifetime = data.points || 0;
      }
      data.lifetimePoints = calculatedLifetime;
      updateData.lifetimePoints = calculatedLifetime;
    }

    if (Object.keys(updateData).length > 0) {
      await userRef.update(updateData);
    }

    return { data, isNew: false };
  })();

  userProfilePromises.set(user.uid, profilePromise);
  const clearProfilePromise = () => {
    if (userProfilePromises.get(user.uid) === profilePromise) {
      userProfilePromises.delete(user.uid);
    }
  };
  profilePromise.then(clearProfilePromise, clearProfilePromise);
  return profilePromise;
}

let isGoogleLoginInProgress = false;

async function loginWithGoogle() {
  if (isGoogleLoginInProgress) return;
  isGoogleLoginInProgress = true;

  const provider = new firebase.auth.GoogleAuthProvider();
  let user;
  try {
    const result = await auth.signInWithPopup(provider);
    user = result.user;
  } catch (error) {
    if (
      error.code === "auth/popup-blocked" ||
      error.code === "auth/operation-not-supported-in-this-environment"
    ) {
      try {
        await auth.signInWithRedirect(provider);
        isGoogleLoginInProgress = false;
        return;
      } catch (redirectError) {
        error = redirectError;
      }
    }

    console.error("Google sign-in failed:", error);
    const message =
      error.code === "auth/popup-closed-by-user"
        ? "Jendela login ditutup sebelum proses selesai."
        : error.message || "Silakan coba lagi.";
    await Swal.fire({
      icon: "error",
      title: "Login Gagal",
      text: message,
    });
    isGoogleLoginInProgress = false;
    return;
  }

  currentUser = user;
  try {
    const profile = await initializeUserProfile(user);
    userData = profile.data;

    if (profile.isNew) {
      Swal.fire({
        icon: "success",
        title: "Selamat Datang!",
        html: `
          <p>Hai <strong>${Validator.sanitize(user.displayName)}</strong>!</p>
          <p>Anda mendapatkan voucher <strong>WELCOME20</strong> (Diskon 20%)</p>
        `,
        confirmButtonColor: "#c9a227",
      });

      if (typeof confetti !== "undefined") {
        confetti({ particleCount: 150, spread: 90 });
      }
    } else {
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

    updateUIForLoggedInUser();

    if (
      user.email === ADMIN_EMAIL &&
      !window.location.pathname.includes("admin-dashboard.html") &&
      !window.location.pathname.includes("ballroom-admin.html") &&
      !window.location.pathname.includes("ballroom-payment.html")
    ) {
      window.location.href = "admin-dashboard.html";
      return;
    }

    const loginModalEl = document.getElementById("loginModal");
    if (loginModalEl) {
      const loginModal = bootstrap.Modal.getInstance(loginModalEl);
      if (loginModal) loginModal.hide();
    }

    if (localStorage.getItem("pendingBallroomReservation")) {
      localStorage.removeItem("pendingBallroomReservation");
      const ballroomForm = document.getElementById("ballroomFormSection");
      ballroomForm?.scrollIntoView({ behavior: "smooth" });
    }

    const ballroomName = document.getElementById("ballroomGuestName");
    const ballroomEmail = document.getElementById("ballroomGuestEmail");
    if (ballroomName && !ballroomName.value) {
      ballroomName.value = user.displayName || "";
    }
    if (ballroomEmail && !ballroomEmail.value) {
      ballroomEmail.value = user.email || "";
    }

    const pendingRoom = localStorage.getItem("pendingRoomBooking");
    if (pendingRoom) {
      localStorage.removeItem("pendingRoomBooking");
      localStorage.setItem("pendingRoomType", pendingRoom);
      window.location.href = "index.html#booking";
    }
  } catch (error) {
    console.error("Google sign-in succeeded, but profile initialization failed:", error);
    await Swal.fire({
      icon: "warning",
      title: "Login Berhasil, Profil Belum Dimuat",
      text: "Akun Google sudah masuk, tetapi data profil belum bisa dimuat. Periksa koneksi lalu muat ulang halaman.",
    });
  } finally {
    isGoogleLoginInProgress = false;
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
// AUTH STATE OBSERVER
// ============================================================

// Resolve once Firebase finishes restoring the login session.
const authReady = new Promise((resolve) => {
  let unsubscribe;
  unsubscribe = auth.onAuthStateChanged((user) => {
    if (unsubscribe) unsubscribe();
    resolve(user);
  });
});

function renderLoginRequired(root, message) {
  root.innerHTML = `
    <div class="container text-center py-5">
      <p>${message}</p>
      <button class="btn btn-luxury" id="loginRequiredBtn">Login dengan Google</button>
    </div>`;
  document.getElementById("loginRequiredBtn").onclick = async () => {
    await loginWithGoogle();
    if (currentUser) location.reload();
  };
}

document.addEventListener("DOMContentLoaded", () => {
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      currentUser = user;
      try {
        const profile = await initializeUserProfile(user);
        if (currentUser?.uid !== user.uid) return;
        userData = profile.data;
        await checkAndUnlockVouchers();
        updateUIForLoggedInUser();
        renderAvailableRewardsInForm();
        if (
          user.email === ADMIN_EMAIL &&
          !window.location.pathname.includes("admin-dashboard.html") &&
          !window.location.pathname.includes("ballroom-admin.html") &&
          !window.location.pathname.includes("ballroom-payment.html")
        ) {
          window.location.href = "admin-dashboard.html";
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
});

// ============================================================

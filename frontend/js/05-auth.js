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

      await db.collection("users").doc(user.uid).set(newUserData);
      userData = newUserData;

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
      userData = userDoc.data();

      let needsUpdate = false;
      const updateData = {};

      if (!userData.redeemedRewards) {
        userData.redeemedRewards = [];
        updateData.redeemedRewards = [];
        needsUpdate = true;
      }

      if (userData.lifetimePoints === undefined) {
        let calculatedLifetime = 0;
        if (userData.pointsHistory && userData.pointsHistory.length > 0) {
          userData.pointsHistory.forEach((entry) => {
            if (entry.type === "earn") {
              calculatedLifetime += entry.amount || 0;
            }
          });
        }
        if (calculatedLifetime === 0) {
          calculatedLifetime = userData.points || 0;
        }
        userData.lifetimePoints = calculatedLifetime;
        updateData.lifetimePoints = calculatedLifetime;
        needsUpdate = true;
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
    try {
      await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
      location.reload();
    } catch (error) {
      Swal.fire({ icon: "error", title: "Login Gagal", text: error.message });
    }
  };
}

auth.onAuthStateChanged(async (user) => {
  if (user) {
    currentUser = user;
    try {
      const userDoc = await db.collection("users").doc(user.uid).get();
      if (userDoc.exists) {
        userData = userDoc.data();
        if ((userData.vouchers || []).includes("WELCOME5")) {
          userData.vouchers = userData.vouchers
            .filter((code) => code !== "WELCOME5")
            .concat("WELCOME20");
          await db
            .collection("users")
            .doc(user.uid)
            .update({ vouchers: [...new Set(userData.vouchers)] });
        }

        let needsUpdate = false;
        const updateData = {};

        if (!userData.redeemedRewards) {
          userData.redeemedRewards = [];
          updateData.redeemedRewards = [];
          needsUpdate = true;
        }

        if (userData.lifetimePoints === undefined) {
          let calculatedLifetime = 0;
          if (userData.pointsHistory && userData.pointsHistory.length > 0) {
            userData.pointsHistory.forEach((entry) => {
              if (entry.type === "earn") {
                calculatedLifetime += entry.amount || 0;
              }
            });
          }
          if (calculatedLifetime === 0) {
            calculatedLifetime = userData.points || 0;
          }
          userData.lifetimePoints = calculatedLifetime;
          updateData.lifetimePoints = calculatedLifetime;
          needsUpdate = true;
        }

        if (needsUpdate) {
          await db.collection("users").doc(user.uid).update(updateData);
        }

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
      } else {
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
        await db.collection("users").doc(user.uid).set(newUserData);
        userData = newUserData;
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

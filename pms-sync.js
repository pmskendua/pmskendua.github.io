// pms-sync.js — Shared Firebase Firestore, Anonymous Auth & Role Bridge for PMS Kendua Web & APK
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyDw1Np--87IxYeTZz-1AbSW4nc5rNSVEAA",
    authDomain: "pms-hostel-odisha.firebaseapp.com",
    projectId: "pms-hostel-odisha",
    storageBucket: "pms-hostel-odisha.firebasestorage.app",
    messagingSenderId: "947524035934",
    appId: "1:947524035934:web:03425c28a1e9df9b8d5bcf"
  };

  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }

  const db = firebase.firestore();
  db.enablePersistence({ synchronizeTabs: true }).catch(() => {});

  // Establish anonymous Firebase Auth session so Firestore security rules (request.auth != null) pass
  const authReady = (typeof firebase.auth === "function")
    ? new Promise((resolve) => {
        const unsub = firebase.auth().onAuthStateChanged((user) => {
          if (user) {
            unsub();
            resolve(user);
          } else {
            firebase.auth().signInAnonymously().catch((err) => {
              console.warn("Anonymous auth warning:", err);
              unsub();
              resolve(null);
            });
          }
        });
      })
    : Promise.resolve(null);

  const passwords = {
    matron: "Matronkendua@101",
    asst_supdt: "Asstsupdt@101"
  };

  let remoteForceLogoutAt = null;

  authReady.then(() => {
    db.doc("schools/KENDUA/meta/auth").onSnapshot((snap) => {
      if (!snap.exists) return;
      const d = snap.data() || {};
      if (d.matronPassword) passwords.matron = d.matronPassword;
      if (d.asstPassword) passwords.asst_supdt = d.asstPassword;

      if (d.forceLogoutMatronAt) {
        if (remoteForceLogoutAt === null) {
          remoteForceLogoutAt = d.forceLogoutMatronAt;
          const loginTs = sessionStorage.getItem("pms_kendua_login_ts") || "";
          if (sessionStorage.getItem("pms_kendua_role") === "matron" && loginTs && loginTs < d.forceLogoutMatronAt) {
            forceMatronSignOut();
          }
        } else if (d.forceLogoutMatronAt !== remoteForceLogoutAt) {
          remoteForceLogoutAt = d.forceLogoutMatronAt;
          if (sessionStorage.getItem("pms_kendua_role") === "matron") {
            forceMatronSignOut();
          }
        }
      }
    }, (err) => console.warn("Auth doc listener warning:", err));
  });

  function forceMatronSignOut() {
    sessionStorage.removeItem("pms_kendua_role");
    sessionStorage.removeItem("pms_kendua_login_ts");
    injectRoleGate();
    const cancelBtn = document.getElementById("pmsRoleCancel");
    if (cancelBtn) cancelBtn.classList.add("hidden");
    const gate = document.getElementById("pmsRoleGate");
    if (gate) gate.classList.remove("hidden");
  }

  function injectRoleGate() {
    if (document.getElementById("pmsRoleGate")) return;
    const gateHtml = `
      <div id="pmsRoleGate" class="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 space-y-4">
          <div class="text-center">
            <h2 class="text-lg font-bold text-slate-900">Kendua Ashram School</h2>
            <p class="text-xs text-slate-500 mt-0.5">P.M.S. Hostel Portal &bull; Synced with Android APK</p>
          </div>
          <div class="space-y-3 text-xs">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Select Role</label>
              <select id="pmsRoleSelect" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold">
                <option value="matron">Matron (Attendance &amp; Odia Menu)</option>
                <option value="asst_supdt">Assistant Superintendent (Full Access)</option>
              </select>
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Password</label>
              <input type="password" id="pmsRolePwd" placeholder="Enter role password"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600" />
            </div>
            <p id="pmsRoleErr" class="text-rose-600 font-semibold hidden">Incorrect password. Please try again.</p>
            <div class="flex gap-2">
              <button type="button" id="pmsRoleCancel"
                class="hidden flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition">
                Cancel
              </button>
              <button type="button" id="pmsRoleSubmit"
                class="flex-1 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow transition">
                Go
              </button>
            </div>
          </div>
        </div>
      </div>`;
    document.body.insertAdjacentHTML("beforeend", gateHtml);

    const submitBtn = document.getElementById("pmsRoleSubmit");
    const cancelBtn = document.getElementById("pmsRoleCancel");
    const pwdInput = document.getElementById("pmsRolePwd");

    const tryLogin = () => {
      const role = document.getElementById("pmsRoleSelect").value;
      const entered = pwdInput.value.trim();
      if (entered === passwords[role]) {
        document.getElementById("pmsRoleErr").classList.add("hidden");
        pwdInput.value = "";
        sessionStorage.setItem("pms_kendua_login_ts", new Date().toISOString());
        applyRole(role);
      } else {
        document.getElementById("pmsRoleErr").classList.remove("hidden");
      }
    };

    cancelBtn.addEventListener("click", () => {
      const currentRole = sessionStorage.getItem("pms_kendua_role");
      if (currentRole) {
        document.getElementById("pmsRoleErr").classList.add("hidden");
        pwdInput.value = "";
        document.getElementById("pmsRoleGate").classList.add("hidden");
      }
    });

    submitBtn.addEventListener("click", tryLogin);
    pwdInput.addEventListener("keydown", (e) => { if (e.key === "Enter") tryLogin(); });
  }

  function applyRole(role) {
    sessionStorage.setItem("pms_kendua_role", role);
    const gate = document.getElementById("pmsRoleGate");
    if (gate) gate.classList.add("hidden");

    const isMatron = role === "matron";
    document.body.classList.toggle("matron-mode", isMatron);

    const rolePill = document.getElementById("headerRoleBadge");
    if (rolePill) {
      rolePill.textContent = isMatron ? "Matron • KENDUA" : "Asst. Supdt • KENDUA";
    }

    if (typeof window.onKenduaRoleApplied === "function") {
      window.onKenduaRoleApplied(role);
    }

    if (isMatron && location.pathname.endsWith("budget.html")) {
      location.href = "index.html";
    }
  }

  window.getKenduaRole = function () {
    return sessionStorage.getItem("pms_kendua_role") || "asst_supdt";
  };

  window.pmsLogout = function () {
    injectRoleGate();
    const currentRole = sessionStorage.getItem("pms_kendua_role");
    const gate = document.getElementById("pmsRoleGate");
    const cancelBtn = document.getElementById("pmsRoleCancel");
    const roleSelect = document.getElementById("pmsRoleSelect");
    const pwdInput = document.getElementById("pmsRolePwd");

    if (roleSelect && currentRole) {
      roleSelect.value = currentRole === "matron" ? "asst_supdt" : "matron";
    }
    if (cancelBtn) {
      cancelBtn.classList.toggle("hidden", !currentRole);
    }
    if (pwdInput) pwdInput.value = "";
    const errEl = document.getElementById("pmsRoleErr");
    if (errEl) errEl.classList.add("hidden");
    if (gate) gate.classList.remove("hidden");
  };

  window.updateKenduaPasswords = function (newMatronPwd, newAsstPwd) {
    return authReady.then(() => {
      const payload = { updatedAt: new Date().toISOString() };
      if (newMatronPwd) {
        passwords.matron = newMatronPwd;
        payload.matronPassword = newMatronPwd;
      }
      if (newAsstPwd) {
        passwords.asst_supdt = newAsstPwd;
        payload.asstPassword = newAsstPwd;
      }
      return db.doc("schools/KENDUA/meta/auth").set(payload, { merge: true });
    });
  };

  window.forceLogoutAllMatrons = function () {
    return authReady.then(() => {
      const ts = new Date().toISOString();
      remoteForceLogoutAt = ts;
      return db.doc("schools/KENDUA/meta/auth").set({ forceLogoutMatronAt: ts }, { merge: true });
    });
  };

  window.addEventListener("DOMContentLoaded", () => {
    injectRoleGate();
    const saved = sessionStorage.getItem("pms_kendua_role");
    if (saved && passwords[saved]) applyRole(saved);
  });

  // Two-Way Sync with schools/KENDUA/hostels/{girls|boys}/months/{YYYY-MM}
  let unsubMonth = null;
  let unsubExtra = null;
  let isRemote = false;

  window.syncKenduaMonth = function (hostelType, monthStr, onRemoteMonthDoc, onRemoteExtra) {
    if (unsubMonth) { unsubMonth(); unsubMonth = null; }
    if (unsubExtra) { unsubExtra(); unsubExtra = null; }
    const hostel = hostelType === "boys" ? "boys" : "girls";

    authReady.then(() => {
      const monthRef = db.doc(`schools/KENDUA/hostels/${hostel}/months/${monthStr}`);
      const extraRef = db.doc(`schools/KENDUA/hostels/${hostel}/months/${monthStr}/extra/web_state`);

      unsubMonth = monthRef.onSnapshot((snap) => {
        if (!snap.exists) return;
        isRemote = true;
        try {
          onRemoteMonthDoc(snap.data());
        } finally {
          isRemote = false;
        }
      }, (err) => console.warn("Month sync warning:", err));

      unsubExtra = extraRef.onSnapshot((snap) => {
        if (!snap.exists) return;
        isRemote = true;
        try {
          onRemoteExtra(snap.data());
        } finally {
          isRemote = false;
        }
      }, (err) => console.warn("Extra sync warning:", err));
    });
  };

  window.pushKenduaMonth = function (hostelType, monthStr, monthPayload, extraPayload) {
    if (isRemote) return;
    const hostel = hostelType === "boys" ? "boys" : "girls";

    authReady.then(() => {
      const monthRef = db.doc(`schools/KENDUA/hostels/${hostel}/months/${monthStr}`);
      const extraRef = db.doc(`schools/KENDUA/hostels/${hostel}/months/${monthStr}/extra/web_state`);

      if (monthPayload && typeof monthPayload === "object") {
        monthRef.set({
          ...monthPayload,
          updatedAt: new Date().toISOString(),
          updatedBy: sessionStorage.getItem("pms_kendua_role") || "web"
        }, { merge: true }).catch((err) => console.warn("Month push warning:", err));
      }
      if (extraPayload) {
        extraRef.set({
          ...extraPayload,
          updatedAt: new Date().toISOString(),
          updatedBy: sessionStorage.getItem("pms_kendua_role") || "web"
        }, { merge: true }).catch((err) => console.warn("Extra push warning:", err));
      }
    });
  };

  window.pullKenduaMonthOnce = function (hostelType, monthStr) {
    const hostel = hostelType === "boys" ? "boys" : "girls";
    return authReady.then(async () => {
      const monthSnap = await db.doc(`schools/KENDUA/hostels/${hostel}/months/${monthStr}`).get();
      const extraSnap = await db.doc(`schools/KENDUA/hostels/${hostel}/months/${monthStr}/extra/web_state`).get();
      return {
        monthDoc: monthSnap.exists ? monthSnap.data() : null,
        extraDoc: extraSnap.exists ? extraSnap.data() : null
      };
    });
  };
})();

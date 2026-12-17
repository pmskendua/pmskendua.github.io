// pms-sync.js (v7) — Shared Firebase Firestore, Anonymous Auth, Offline Mode, Role Access & APK-Parity Sync Bridge
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyDw1Np--87IxYeTZz-1AbSW4nc5rNSVEAA",
    authDomain: "pms-hostel-odisha.firebaseapp.com",
    projectId: "pms-hostel-odisha",
    storageBucket: "pms-hostel-odisha.firebasestorage.app",
    messagingSenderId: "947524035934",
    appId: "1:947524035934:web:03425c28a1e9df9b8d5bcf"
  };

  if (typeof firebase !== "undefined" && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }

  const db = typeof firebase !== "undefined" ? firebase.firestore() : null;
  if (db) {
    db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
  }

  const authReady = (typeof firebase !== "undefined" && typeof firebase.auth === "function")
    ? new Promise((resolve) => {
        const unsub = firebase.auth().onAuthStateChanged((user) => {
          if (user) {
            unsub();
            resolve(user);
          } else {
            firebase.auth().signInAnonymously().catch((err) => {
              console.warn("Anonymous auth failed:", err);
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
  let remoteMatronVersion = 1;
  window.pmsOfflineMode = false;

  if (db) {
    authReady.then(() => {
      db.doc("schools/KENDUA/meta/auth").onSnapshot((snap) => {
        if (!snap.exists) return;
        const d = snap.data();
        if (d.matronPassword) passwords.matron = d.matronPassword;
        if (d.asstPassword) passwords.asst_supdt = d.asstPassword;
        if (typeof d.matronSessionVersion === "number") {
          remoteMatronVersion = d.matronSessionVersion;
          const localVer = parseInt(sessionStorage.getItem("pms_matron_ver") || "1", 10);
          const role = sessionStorage.getItem("pms_kendua_role");
          if (role === "matron" && !window.pmsOfflineMode && localVer < remoteMatronVersion) {
            sessionStorage.removeItem("pms_kendua_role");
            window.pmsLogout(true);
          }
        }
      }, (err) => console.warn("Auth doc sync warning:", err));
    });
  }

  let unsubMonth = null;
  let unsubExtra = null;
  let isRemote = false;

  function stopCloudListeners() {
    if (unsubMonth) { unsubMonth(); unsubMonth = null; }
    if (unsubExtra) { unsubExtra(); unsubExtra = null; }
  }

  function injectRoleGate() {
    if (document.getElementById("pmsRoleGate")) return;
    const gateHtml = `
      <div id="pmsRoleGate" class="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 space-y-4">
          <div class="text-center">
            <div class="w-11 h-11 mx-auto mb-2 rounded-xl bg-teal-700 text-white flex items-center justify-center font-bold text-lg shadow">K</div>
            <h2 class="text-lg font-bold text-slate-900">Kendua Ashram School</h2>
            <p class="text-xs text-slate-500 mt-0.5">P.M.S. Hostel Portal &bull; Synced with Android APK</p>
          </div>
          <div class="space-y-3 text-xs">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Select Role</label>
              <select id="pmsRoleSelect" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800">
                <option value="matron">Matron (Attendance &amp; Odia Menu)</option>
                <option value="asst_supdt">Assistant Superintendent (Full Access)</option>
              </select>
            </div>
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Password</label>
              <input type="password" id="pmsRolePwd" placeholder="Enter role password"
                class="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600" />
            </div>
            <p id="pmsRoleErr" class="text-rose-600 font-semibold hidden">Incorrect password. Please try again.</p>
            <div class="flex gap-2 pt-1">
              <button type="button" id="pmsRoleCancel"
                class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition">
                Cancel
              </button>
              <button type="button" id="pmsRoleSubmit"
                class="flex-1 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow transition">
                Go
              </button>
            </div>
            <button type="button" id="pmsRoleOffline"
              class="w-full py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs transition">
              Work Offline (Local Storage Only)
            </button>
          </div>
        </div>
      </div>`;
    document.body.insertAdjacentHTML("beforeend", gateHtml);

    const submitBtn = document.getElementById("pmsRoleSubmit");
    const cancelBtn = document.getElementById("pmsRoleCancel");
    const offlineBtn = document.getElementById("pmsRoleOffline");
    const pwdInput = document.getElementById("pmsRolePwd");

    const tryLogin = () => {
      const role = document.getElementById("pmsRoleSelect").value;
      const entered = pwdInput.value.trim();
      if (entered === passwords[role]) {
        document.getElementById("pmsRoleErr").classList.add("hidden");
        pwdInput.value = "";
        if (role === "matron") {
          sessionStorage.setItem("pms_matron_ver", String(remoteMatronVersion));
        }
        applyRole(role, true);
      } else {
        document.getElementById("pmsRoleErr").classList.remove("hidden");
      }
    };

    const enterOffline = () => {
      document.getElementById("pmsRoleErr").classList.add("hidden");
      pwdInput.value = "";
      applyRole("offline", true);
    };

    cancelBtn.addEventListener("click", () => {
      const currentRole = sessionStorage.getItem("pms_kendua_role");
      document.getElementById("pmsRoleErr").classList.add("hidden");
      pwdInput.value = "";
      if (currentRole) {
        document.getElementById("pmsRoleGate").classList.add("hidden");
      } else {
        enterOffline();
      }
    });

    offlineBtn.addEventListener("click", enterOffline);
    submitBtn.addEventListener("click", tryLogin);
    pwdInput.addEventListener("keydown", (e) => { if (e.key === "Enter") tryLogin(); });
  }

  function applyRole(role, isFreshLogin) {
    sessionStorage.setItem("pms_kendua_role", role);
    const gate = document.getElementById("pmsRoleGate");
    if (gate) gate.classList.add("hidden");

    const isOffline = role === "offline";
    const isMatron = role === "matron";
    window.pmsOfflineMode = isOffline;
    if (isOffline) stopCloudListeners();

    document.body.classList.toggle("matron-mode", isMatron);
    document.body.classList.toggle("offline-mode", isOffline);

    const badge = document.getElementById("roleBadgeText");
    if (badge) {
      badge.textContent = isOffline ? "Offline Mode" : (isMatron ? "Matron • KENDUA" : "Asst. Supdt • KENDUA");
    }

    if (typeof window.onPmsRoleApplied === "function") {
      window.onPmsRoleApplied(role, Boolean(isFreshLogin));
    }
  }

  window.pmsLogout = function (forceClear) {
    injectRoleGate();
    if (forceClear) {
      sessionStorage.removeItem("pms_kendua_role");
    }
    const currentRole = sessionStorage.getItem("pms_kendua_role");
    const gate = document.getElementById("pmsRoleGate");
    const roleSelect = document.getElementById("pmsRoleSelect");
    const pwdInput = document.getElementById("pmsRolePwd");

    if (roleSelect && currentRole && currentRole !== "offline") {
      roleSelect.value = currentRole === "matron" ? "asst_supdt" : "matron";
    }
    if (pwdInput) pwdInput.value = "";
    const errEl = document.getElementById("pmsRoleErr");
    if (errEl) errEl.classList.add("hidden");
    if (gate) gate.classList.remove("hidden");
  };

  window.updateRolePasswords = function (newMatronPwd, newAsstPwd) {
    if (!db || window.pmsOfflineMode) return Promise.reject("Offline");
    const payload = { updatedAt: new Date().toISOString() };
    if (newMatronPwd) { payload.matronPassword = newMatronPwd; passwords.matron = newMatronPwd; }
    if (newAsstPwd) { payload.asstPassword = newAsstPwd; passwords.asst_supdt = newAsstPwd; }
    return authReady.then(() => db.doc("schools/KENDUA/meta/auth").set(payload, { merge: true }));
  };

  window.forceLogoutMatron = function (newMatronPwd) {
    if (!db || window.pmsOfflineMode) return Promise.reject("Offline");
    const nextVer = (remoteMatronVersion || 1) + 1;
    const payload = { matronSessionVersion: nextVer, updatedAt: new Date().toISOString() };
    if (newMatronPwd) { payload.matronPassword = newMatronPwd; passwords.matron = newMatronPwd; }
    return authReady.then(() => db.doc("schools/KENDUA/meta/auth").set(payload, { merge: true }));
  };

  window.addEventListener("DOMContentLoaded", () => {
    injectRoleGate();
    const saved = sessionStorage.getItem("pms_kendua_role");
    if (saved && (saved === "offline" || passwords[saved])) {
      applyRole(saved, false);
    }
  });

  // Two-Way Sync matching Android APK exact paths:
  //   schools/KENDUA/hostels/{girls|boys}/months/{YYYY-MM}
  //   schools/KENDUA/hostels/{girls|boys}/months/{YYYY-MM}/extra/fullState
  window.syncKenduaMonth = function (hostelType, monthStr, onRemoteMonthDoc, onRemoteExtra) {
    stopCloudListeners();
    if (!db || window.pmsOfflineMode) return;
    const h = hostelType === "boys" ? "boys" : "girls";

    authReady.then(() => {
      if (window.pmsOfflineMode) return;
      const monthRef = db.doc(`schools/KENDUA/hostels/${h}/months/${monthStr}`);
      const extraRef = db.doc(`schools/KENDUA/hostels/${h}/months/${monthStr}/extra/fullState`);

      unsubMonth = monthRef.onSnapshot((snap) => {
        if (!snap.exists || window.pmsOfflineMode) return;
        isRemote = true;
        onRemoteMonthDoc(snap.data());
        isRemote = false;
      }, (err) => console.warn("Month sync warning:", err));

      unsubExtra = extraRef.onSnapshot((snap) => {
        if (!snap.exists || window.pmsOfflineMode) return;
        isRemote = true;
        onRemoteExtra(snap.data());
        isRemote = false;
      }, (err) => console.warn("Extra sync warning:", err));
    });
  };

  window.pushKenduaMonth = function (hostelType, monthStr, monthPayload, extraPayload) {
    if (!db || isRemote || window.pmsOfflineMode) return Promise.resolve();
    const h = hostelType === "boys" ? "boys" : "girls";
    const role = sessionStorage.getItem("pms_kendua_role") || "asst_supdt";
    return authReady.then(() => {
      const monthRef = db.doc(`schools/KENDUA/hostels/${h}/months/${monthStr}`);
      const extraRef = db.doc(`schools/KENDUA/hostels/${h}/months/${monthStr}/extra/fullState`);
      const tasks = [];
      if (monthPayload && typeof monthPayload === "object") {
        tasks.push(monthRef.set({
          ...monthPayload,
          updatedAt: new Date().toISOString(),
          updatedBy: role
        }, { merge: true }).catch((err) => console.warn("Month push warning:", err)));
      }
      if (extraPayload && typeof extraPayload === "object") {
        tasks.push(extraRef.set({
          ...extraPayload,
          updatedAt: new Date().toISOString(),
          updatedBy: role
        }, { merge: true }).catch((err) => console.warn("Extra push warning:", err)));
      }
      return Promise.all(tasks);
    });
  };

  // APK-exact past-day permission helpers (pastDayApprovals map)
  window.requestPastDayPermissionCloud = function (hostelType, monthStr, dateStr) {
    if (!db || window.pmsOfflineMode) return Promise.resolve();
    const h = hostelType === "boys" ? "boys" : "girls";
    return authReady.then(() => {
      const monthRef = db.doc(`schools/KENDUA/hostels/${h}/months/${monthStr}`);
      return monthRef.set({
        pastDayApprovals: {
          [dateStr]: { dateStr, status: "requested", requestedAt: new Date().toISOString() }
        },
        updatedAt: new Date().toISOString(),
        updatedBy: "matron"
      }, { merge: true });
    });
  };

  window.setPastDayApprovalCloud = function (hostelType, monthStr, dateStr, approve) {
    if (!db || window.pmsOfflineMode) return Promise.resolve();
    const h = hostelType === "boys" ? "boys" : "girls";
    return authReady.then(() => {
      const monthRef = db.doc(`schools/KENDUA/hostels/${h}/months/${monthStr}`);
      if (approve) {
        return monthRef.set({
          pastDayApprovals: {
            [dateStr]: { dateStr, status: "approved", approvedAt: new Date().toISOString() }
          },
          updatedAt: new Date().toISOString(),
          updatedBy: "asst_supdt"
        }, { merge: true });
      }
      return monthRef.set({ updatedAt: new Date().toISOString(), updatedBy: "asst_supdt" }, { merge: true })
        .then(() => monthRef.update({
          [`pastDayApprovals.${dateStr}`]: firebase.firestore.FieldValue.delete()
        }).catch(() => {}));
    });
  };

  // Read-only server fetch for "Check Cloud Sync" modal & manual Pull
  window.pullKenduaMonthOnce = function (hostelType, monthStr) {
    const h = hostelType === "boys" ? "boys" : "girls";
    const path = `schools/KENDUA/hostels/${h}/months/${monthStr}`;
    if (!db || window.pmsOfflineMode) {
      return Promise.resolve({ path, monthDoc: null, extraDoc: null, offline: true });
    }
    return authReady.then(async () => {
      const [mSnap, eSnap] = await Promise.all([
        db.doc(path).get({ source: "server" }).catch(() => db.doc(path).get()),
        db.doc(`${path}/extra/fullState`).get({ source: "server" }).catch(() => db.doc(`${path}/extra/fullState`).get())
      ]);
      return {
        path,
        monthDoc: mSnap.exists ? mSnap.data() : null,
        extraDoc: eSnap.exists ? eSnap.data() : null,
        offline: false
      };
    });
  };
})();

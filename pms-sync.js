// pms-sync.js (v6) — Shared Firebase Firestore, Anonymous Auth, Role Access & Multi-Hostel Sync Bridge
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

  // Ensure anonymous Firebase session exists so Firestore rule (request.auth != null) passes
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

  // Live passwords & matron force-logout version synced from schools/KENDUA/meta/auth
  const passwords = {
    matron: "Matronkendua@101",
    asst_supdt: "Asstsupdt@101"
  };
  let remoteMatronVersion = 0;

  if (db) {
    authReady.then(() => {
      db.doc("schools/KENDUA/meta/auth").onSnapshot((snap) => {
        if (!snap.exists) return;
        const d = snap.data();
        if (d.matronPassword) passwords.matron = d.matronPassword;
        if (d.asstPassword) passwords.asst_supdt = d.asstPassword;
        if (typeof d.matronSessionVersion === "number") {
          remoteMatronVersion = d.matronSessionVersion;
          const localVer = parseInt(sessionStorage.getItem("pms_matron_ver") || "0", 10);
          const role = sessionStorage.getItem("pms_kendua_role");
          if (role === "matron" && localVer < remoteMatronVersion) {
            sessionStorage.removeItem("pms_kendua_role");
            window.pmsLogout(true);
          }
        }
      }, (err) => console.warn("Auth doc sync warning:", err));
    });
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
        if (role === "matron") {
          sessionStorage.setItem("pms_matron_ver", String(remoteMatronVersion));
        }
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

    const badge = document.getElementById("roleBadgeText");
    if (badge) badge.textContent = isMatron ? "Matron • KENDUA" : "Asst. Supdt • KENDUA";

    if (typeof window.onPmsRoleApplied === "function") {
      window.onPmsRoleApplied(role);
    }
  }

  window.pmsLogout = function (forceClear) {
    injectRoleGate();
    if (forceClear) {
      sessionStorage.removeItem("pms_kendua_role");
    }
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

  window.updateRolePasswords = function (newMatronPwd, newAsstPwd) {
    if (!db) return Promise.reject("Offline");
    const payload = { updatedAt: new Date().toISOString() };
    if (newMatronPwd) { payload.matronPassword = newMatronPwd; passwords.matron = newMatronPwd; }
    if (newAsstPwd) { payload.asstPassword = newAsstPwd; passwords.asst_supdt = newAsstPwd; }
    return authReady.then(() => db.doc("schools/KENDUA/meta/auth").set(payload, { merge: true }));
  };

  window.forceLogoutMatron = function (newMatronPwd) {
    if (!db) return Promise.reject("Offline");
    const nextVer = (remoteMatronVersion || 0) + 1;
    const payload = { matronSessionVersion: nextVer, updatedAt: new Date().toISOString() };
    if (newMatronPwd) { payload.matronPassword = newMatronPwd; passwords.matron = newMatronPwd; }
    return authReady.then(() => db.doc("schools/KENDUA/meta/auth").set(payload, { merge: true }));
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
    if (!db) return;
    if (unsubMonth) { unsubMonth(); unsubMonth = null; }
    if (unsubExtra) { unsubExtra(); unsubExtra = null; }
    const h = hostelType === "boys" ? "boys" : "girls";

    authReady.then(() => {
      const monthRef = db.doc(`schools/KENDUA/hostels/${h}/months/${monthStr}`);
      const extraRef = db.doc(`schools/KENDUA/hostels/${h}/months/${monthStr}/extra/web_state`);

      unsubMonth = monthRef.onSnapshot((snap) => {
        if (!snap.exists) return;
        isRemote = true;
        onRemoteMonthDoc(snap.data());
        isRemote = false;
      }, (err) => console.warn("Month sync warning:", err));

      unsubExtra = extraRef.onSnapshot((snap) => {
        if (!snap.exists) return;
        isRemote = true;
        onRemoteExtra(snap.data());
        isRemote = false;
      }, (err) => console.warn("Extra sync warning:", err));
    });
  };

  window.pushKenduaMonth = function (hostelType, monthStr, monthPayload, extraPayload) {
    if (!db || isRemote) return Promise.resolve();
    const h = hostelType === "boys" ? "boys" : "girls";
    return authReady.then(() => {
      const monthRef = db.doc(`schools/KENDUA/hostels/${h}/months/${monthStr}`);
      const extraRef = db.doc(`schools/KENDUA/hostels/${h}/months/${monthStr}/extra/web_state`);
      const tasks = [];
      if (monthPayload && typeof monthPayload === "object") {
        tasks.push(monthRef.set({
          ...monthPayload,
          updatedAt: new Date().toISOString(),
          updatedBy: sessionStorage.getItem("pms_kendua_role") || "web"
        }, { merge: true }).catch((err) => console.warn("Month push warning:", err)));
      }
      if (extraPayload) {
        tasks.push(extraRef.set({
          ...extraPayload,
          updatedAt: new Date().toISOString(),
          updatedBy: sessionStorage.getItem("pms_kendua_role") || "web"
        }, { merge: true }).catch((err) => console.warn("Extra push warning:", err)));
      }
      return Promise.all(tasks);
    });
  };

  // Read-only server fetch used by the "Check Cloud Sync" button & manual Pull
  window.pullKenduaMonthOnce = function (hostelType, monthStr) {
    const h = hostelType === "boys" ? "boys" : "girls";
    const path = `schools/KENDUA/hostels/${h}/months/${monthStr}`;
    if (!db) return Promise.resolve({ path, monthDoc: null, extraDoc: null, offline: true });
    return authReady.then(async () => {
      const [mSnap, eSnap] = await Promise.all([
        db.doc(path).get({ source: "server" }).catch(() => db.doc(path).get()),
        db.doc(`${path}/extra/web_state`).get({ source: "server" }).catch(() => db.doc(`${path}/extra/web_state`).get())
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

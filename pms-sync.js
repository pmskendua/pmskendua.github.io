// pms-sync.js — Shared Firebase Firestore, Anonymous Auth & Role Auth Bridge for PMS Kendua Web & APK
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

  // Ensure anonymous Firebase session exists so Firestore rule (request.auth != null) passes
  const authReady = (typeof firebase.auth === "function")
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

  // Live passwords synced from schools/KENDUA/meta/auth (with offline defaults)
  const passwords = {
    matron: "Matronkendua@101",
    asst_supdt: "Asstsupdt@101"
  };

  authReady.then(() => {
    db.doc("schools/KENDUA/meta/auth").onSnapshot((snap) => {
      if (!snap.exists) return;
      const d = snap.data();
      if (d.matronPassword) passwords.matron = d.matronPassword;
      if (d.asstPassword) passwords.asst_supdt = d.asstPassword;
    }, (err) => console.warn("Auth doc sync warning:", err));
  });

  // Inject Role Login Modal if not already present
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

    // Restrict Matron to Attendance Roll Call & Odia Menu
    document.querySelectorAll('[data-tab="abstract"], [data-tab="vouchers"], [data-tab="settings"], .asst-only').forEach((el) => {
      el.classList.toggle("hidden", isMatron);
    });

    // Rename first tab & sheet heading for Matron vs Asst. Supdt
    const firstTabLabel = document.querySelector('[data-tab="pms"] span');
    if (firstTabLabel) {
      firstTabLabel.textContent = isMatron ? "Attendance Roll Call" : "PMS Sheet";
    }
    const pmsTitle = document.getElementById("pmsPrintTitle");
    if (pmsTitle && isMatron) {
      pmsTitle.textContent = "HOSTEL BOARDERS ATTENDANCE ROLL CALL — KENDUA ASHRAM SCHOOL";
    }

    // Force Matron onto Attendance Roll Call if an Assistant Supdt tab was previously open
    if (isMatron) {
      const pmsTabBtn = document.querySelector('[data-tab="pms"]');
      if (pmsTabBtn) pmsTabBtn.click();
    }

    // Redirect Matron away from budget.html if opened directly
    if (isMatron && location.pathname.endsWith("budget.html")) {
      location.href = "index.html";
    }
  }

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
    document.getElementById("pmsRoleErr")?.classList.add("hidden");
    if (gate) gate.classList.remove("hidden");
  };

  window.addEventListener("DOMContentLoaded", () => {
    injectRoleGate();
    const saved = sessionStorage.getItem("pms_kendua_role");
    if (saved && passwords[saved]) applyRole(saved);
  });

  // Two-Way Sync with schools/KENDUA/hostels/girls/months/{YYYY-MM}
  let unsubMonth = null;
  let unsubExtra = null;
  let isRemote = false;

  window.syncKenduaMonth = function (monthStr, onRemoteBoarders, onRemoteExtra) {
    if (unsubMonth) { unsubMonth(); unsubMonth = null; }
    if (unsubExtra) { unsubExtra(); unsubExtra = null; }

    authReady.then(() => {
      const monthRef = db.doc(`schools/KENDUA/hostels/girls/months/${monthStr}`);
      const extraRef = db.doc(`schools/KENDUA/hostels/girls/months/${monthStr}/extra/web_state`);

      unsubMonth = monthRef.onSnapshot((snap) => {
        if (!snap.exists) return;
        const data = snap.data();
        if (Array.isArray(data.boarders)) {
          isRemote = true;
          onRemoteBoarders(data.boarders);
          isRemote = false;
        }
      }, (err) => console.warn("Month sync warning:", err));

      unsubExtra = extraRef.onSnapshot((snap) => {
        if (!snap.exists) return;
        isRemote = true;
        onRemoteExtra(snap.data());
        isRemote = false;
      }, (err) => console.warn("Extra sync warning:", err));
    });
  };

  window.pushKenduaMonth = function (monthStr, boardersArray, extraPayload) {
    if (isRemote) return;
    authReady.then(() => {
      const monthRef = db.doc(`schools/KENDUA/hostels/girls/months/${monthStr}`);
      const extraRef = db.doc(`schools/KENDUA/hostels/girls/months/${monthStr}/extra/web_state`);

      if (Array.isArray(boardersArray)) {
        monthRef.set({ boarders: boardersArray }, { merge: true }).catch((err) => console.warn("Boarders push warning:", err));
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
})();

import { auth, API_BASE_URL, PUBLIC_REVIEW_URL, getAuthHeaders } from './auth.js';
import { renderStallQr } from './qr.js';

let allStalls = [];

auth.onAuthStateChanged(user => {
  if (user) loadAll74Stalls();
});

export async function loadAll74Stalls() {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE_URL}/admin/stalls`, { headers });
  const data = await res.json();

  const dbMap = {};
  (data.stalls || []).forEach(s => { dbMap[s.stallId] = s; });

  allStalls = [];
  for (let i = 1; i <= 74; i++) {
    const id = `STALL-${String(i).padStart(3, "0")}`;
    allStalls.push(dbMap[id] || {
      stallId: id,
      stallName: "",
      category: "",
      teamName: "",
      description: "",
      active: true,
      qrUrl: `${PUBLIC_REVIEW_URL}?stall=${id}`
    });
  }
  renderStallsGrid();
}

function renderStallsGrid() {
  const search = (document.getElementById("stallSearchInput")?.value || "").toLowerCase();
  const statusFilter = document.getElementById("stallStatusFilter")?.value || "all";
  const grid = document.getElementById("stallsGrid");

  const filtered = allStalls.filter(s => {
    const matchesSearch =
      s.stallId.toLowerCase().includes(search) ||
      (s.stallName || "").toLowerCase().includes(search) ||
      (s.teamName || "").toLowerCase().includes(search);
    if (!matchesSearch) return false;
    if (statusFilter === "active") return s.active !== false;
    if (statusFilter === "inactive") return s.active === false;
    if (statusFilter === "configured") return Boolean(s.stallName);
    return true;
  });

  grid.innerHTML = "";
  filtered.forEach(stall => {
    const card = document.createElement("div");
    card.className = "stall-qr-card";
    const qrUrl = `${PUBLIC_REVIEW_URL}?stall=${stall.stallId}`;

    card.innerHTML = `
      <strong>${stall.stallId}</strong>
      <div class="muted">${stall.stallName || "<em>Unconfigured Stall Slot</em>"}</div>
      <div id="qr-${stall.stallId}" class="qr-canvas-box"></div>
      <small class="muted">${stall.category || "Bal Mela 2026"}</small>
      <div class="stall-card-actions">
        <button type="button" class="btn-outline edit-btn" data-id="${stall.stallId}">✏ Edit</button>
        <button type="button" class="btn-primary dl-qr-btn" data-id="${stall.stallId}">⬇ PNG</button>
      </div>
    `;
    grid.appendChild(card);
    renderStallQr(`qr-${stall.stallId}`, qrUrl);
  });

  document.querySelectorAll(".edit-btn").forEach(btn => {
    btn.addEventListener("click", () => openEditModal(btn.dataset.id));
  });
  document.querySelectorAll(".dl-qr-btn").forEach(btn => {
    btn.addEventListener("click", () => downloadSingleQrPng(btn.dataset.id));
  });
}

function openEditModal(stallId) {
  const stall = allStalls.find(s => s.stallId === stallId);
  if (!stall) return;
  document.getElementById("modalStallTitle").textContent = `Configure ${stallId}`;
  document.getElementById("editStallId").value = stallId;
  document.getElementById("editStallName").value = stall.stallName || "";
  document.getElementById("editStallCategory").value = stall.category || "";
  document.getElementById("editStallTeam").value = stall.teamName || "";
  document.getElementById("editStallDesc").value = stall.description || "";
  document.getElementById("editStallActive").checked = stall.active !== false;
  document.getElementById("editStallModal").classList.remove("hidden");
}

function downloadSingleQrPng(stallId) {
  const canvas = document.querySelector(`#qr-${stallId} canvas`);
  if (!canvas) return;
  const link = document.createElement("a");
  link.download = `${stallId}_BalMela2026_QR.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

document.getElementById("closeModalBtn")?.addEventListener("click", () => {
  document.getElementById("editStallModal").classList.add("hidden");
});

document.getElementById("editStallForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const stallId = document.getElementById("editStallId").value;
  const headers = await getAuthHeaders();

  await fetch(`${API_BASE_URL}/admin/stalls/${stallId}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      stallName: document.getElementById("editStallName").value,
      category: document.getElementById("editStallCategory").value,
      teamName: document.getElementById("editStallTeam").value,
      description: document.getElementById("editStallDesc").value,
      active: document.getElementById("editStallActive").checked,
      qrUrl: `${PUBLIC_REVIEW_URL}?stall=${stallId}`
    })
  });

  document.getElementById("editStallModal").classList.add("hidden");
  await loadAll74Stalls();
});

document.getElementById("stallSearchInput")?.addEventListener("input", renderStallsGrid);
document.getElementById("stallStatusFilter")?.addEventListener("change", renderStallsGrid);
document.getElementById("printA4SheetBtn")?.addEventListener("click", () => window.print());

document.getElementById("init74StallsBtn")?.addEventListener("click", async () => {
  const headers = await getAuthHeaders();
  for (let i = 1; i <= 74; i++) {
    const stallId = `STALL-${String(i).padStart(3, "0")}`;
    await fetch(`${API_BASE_URL}/admin/stalls`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        stallId,
        qrUrl: `${PUBLIC_REVIEW_URL}?stall=${stallId}`,
        active: true
      })
    });
  }
  await loadAll74Stalls();
});

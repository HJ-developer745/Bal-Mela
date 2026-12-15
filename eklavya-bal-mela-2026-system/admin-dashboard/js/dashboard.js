import { db, auth, API_BASE_URL, getAuthHeaders } from './auth.js';
import { collection, onSnapshot, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

let top10Chart = null;
let expDistChart = null;

auth.onAuthStateChanged(user => {
  if (!user) return;
  subscribeRealtimeDashboard();
});

function subscribeRealtimeDashboard() {
  const q = query(collection(db, "reviews"), orderBy("createdAt", "desc"));
  onSnapshot(q, async () => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${API_BASE_URL}/admin/dashboard`, { headers });
      const data = await res.json();
      if (!data.success) return;

      document.getElementById("kpiTotalStalls").textContent = data.kpis.totalStalls;
      document.getElementById("kpiActiveStalls").textContent = data.kpis.activeStalls;
      document.getElementById("kpiTotalReviews").textContent = data.kpis.totalReviews;
      document.getElementById("kpiAvgRating").textContent = `${data.kpis.overallAvgRating} / 10`;
      document.getElementById("kpiTodayReviews").textContent = data.kpis.feedbackToday;
      document.getElementById("kpiMostVoted").textContent =
        data.kpis.mostVotedStall ? `${data.kpis.mostVotedStall.stallId} (${data.kpis.mostVotedStall.totalVotes})` : "—";
      document.getElementById("kpiLowestVoted").textContent =
        data.kpis.lowestVotedStall ? `${data.kpis.lowestVotedStall.stallId} (${data.kpis.lowestVotedStall.totalVotes})` : "—";

      renderCharts(data);
      renderRecentReviews(data.recentReviews || []);
    } catch (err) {
      console.error("Dashboard sync error:", err);
    }
  });
}

function renderCharts(data) {
  const top10Ctx = document.getElementById("top10Chart");
  if (top10Ctx) {
    if (top10Chart) top10Chart.destroy();
    top10Chart = new Chart(top10Ctx, {
      type: "bar",
      data: {
        labels: data.top10Stalls.map(s => s.stallName ? `${s.stallId} (${s.stallName})` : s.stallId),
        datasets: [{
          label: "Total Parameter Nominations",
          data: data.top10Stalls.map(s => s.totalVotes),
          backgroundColor: "#d92638",
          borderRadius: 6
        }]
      },
      options: { responsive: true, plugins: { legend: { display: false } } }
    });
  }

  const distCtx = document.getElementById("expDistChart");
  if (distCtx) {
    if (expDistChart) expDistChart.destroy();
    const scores = [1,2,3,4,5,6,7,8,9,10];
    expDistChart = new Chart(distCtx, {
      type: "line",
      data: {
        labels: scores.map(s => `${s}/10`),
        datasets: [{
          label: "Visitor Count",
          data: scores.map(s => data.expDistribution[s] || 0),
          borderColor: "#f59e0b",
          backgroundColor: "rgba(245, 158, 11, 0.2)",
          fill: true,
          tension: 0.35
        }]
      },
      options: { responsive: true }
    });
  }
}

function renderRecentReviews(reviews) {
  const tbody = document.getElementById("recentReviewsBody");
  if (!reviews.length) {
    tbody.innerHTML = `<tr><td colspan="6">No reviews submitted yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = reviews.map(r => `
    <tr>
      <td><strong>${escapeHtml(r.fullName)}</strong></td>
      <td>${escapeHtml(r.mobileNumber)}</td>
      <td><strong>${r.overallExperience}/10</strong></td>
      <td>${r.scannedStallId || "Direct"}</td>
      <td>${escapeHtml(r.likedMost)}</td>
      <td>${r.createdAtIso ? new Date(r.createdAtIso).toLocaleTimeString("en-IN") : "Just now"}</td>
    </tr>
  `).join("");
}

document.getElementById("quickExportBtn")?.addEventListener("click", async () => {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE_URL}/admin/export`, { headers });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "EPS_Bal_Mela_2026_Complete_Report.xlsx";
  a.click();
});

function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, m => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

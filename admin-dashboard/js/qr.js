import { PUBLIC_REVIEW_URL } from './auth.js';

export function renderStallQr(containerId, url) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";
  new QRCode(container, {
    text: url,
    width: 150,
    height: 150,
    colorDark: "#0f172a",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });
}

document.getElementById("downloadAllZipBtn")?.addEventListener("click", async () => {
  const zip = new JSZip();
  const folder = zip.folder("EPS_BalMela_2026_74_Stall_QRs");

  const tempDiv = document.createElement("div");
  tempDiv.style.display = "none";
  document.body.appendChild(tempDiv);

  for (let i = 1; i <= 74; i++) {
    const stallId = `STALL-${String(i).padStart(3, "0")}`;
    const url = `${PUBLIC_REVIEW_URL}?stall=${stallId}`;
    tempDiv.innerHTML = "";
    new QRCode(tempDiv, {
      text: url,
      width: 400,
      height: 400,
      correctLevel: QRCode.CorrectLevel.H
    });
    const canvas = tempDiv.querySelector("canvas");
    if (canvas) {
      const base64Data = canvas.toDataURL("image/png").split(",")[1];
      folder.file(`${stallId}.png`, base64Data, { base64: true });
    }
  }

  document.body.removeChild(tempDiv);
  const blob = await zip.generateAsync({ type: "blob" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "EPS_BalMela_2026_All_74_QRs.zip";
  a.click();
});

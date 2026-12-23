// Numéro de version + fenêtre des nouveautés. Tout est lu dans CHANGELOG.md :
// le premier titre « ## x.y.z » donne la version affichée.
document.addEventListener("DOMContentLoaded", async () => {
  const KEY = "frienda_tracker_seen_version";
  let md;
  try {
    const res = await fetch("/CHANGELOG.md", { cache: "no-cache" });
    if (!res.ok) return;
    md = await res.text();
  } catch { return; }
  const version = md.match(/^##\s+(\d+\.\d+\.\d+)/m)?.[1];
  if (!version) return;

  const inline = (s) => s
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`(.+?)`/g, "<code>$1</code>");
  let html = "", list = false;
  md.split(/\r?\n/).forEach((line) => {
    const item = line.match(/^- (.*)/), head = line.match(/^(##+)\s+(.*)/);
    if (list && !item) { html += "</ul>"; list = false; }
    if (item) { if (!list) { html += "<ul>"; list = true; } html += `<li>${inline(item[1])}</li>`; }
    else if (head) html += `<h${head[1].length + 1}>${inline(head[2])}</h${head[1].length + 1}>`;
    else if (line.trim() && !line.startsWith("# ")) html += `<p>${inline(line)}</p>`;
  });
  if (list) html += "</ul>";

  const dialog = document.createElement("dialog");
  dialog.id = "changelog";
  dialog.setAttribute("aria-label", "Nouveautés");
  dialog.innerHTML = `<header><h2>Nouveautés</h2><button type="button" aria-label="Fermer">${window.icon("x", 18)}</button></header><div class="cl-body">${html}</div>`;
  document.body.appendChild(dialog);
  dialog.querySelector("button").onclick = () => dialog.close();
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };

  let seen;
  try { seen = localStorage.getItem(KEY); } catch { /* noop */ }
  if (seen !== version) document.body.classList.add("has-news");

  const open = () => {
    document.getElementById("close-menu-btn").click(); // ferme le panneau « Plus »
    dialog.showModal();
    dialog.querySelector(".cl-body").scrollTop = 0;
    document.body.classList.remove("has-news");
    try { localStorage.setItem(KEY, version); } catch { /* noop */ }
  };
  const button = (cls, text) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = cls; b.textContent = text; b.onclick = open;
    return b;
  };

  // PC : à côté de « Réduire ». Mobile : en bas du panneau « Plus ».
  const footer = document.getElementById("collapse-btn").parentElement;
  footer.classList.add("cl-footer");
  footer.appendChild(button("cl-version", "v" + version));
  document.getElementById("sidebar").appendChild(button("cl-version cl-mobile md:hidden", `Version ${version}, voir les nouveautés`));
});

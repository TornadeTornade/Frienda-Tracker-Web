window.PageChat = (() => {
  const PAGE_SIZE = 100;
  const TYPES = [
    { key: "all", label: "Tout" },
    { key: "chat", label: "Messages" },
    { key: "command", label: "Commandes" },
  ];

  let channel = null;
  let pollTimer = null;
  let searchTimer = null;
  let totalsTimer = null;
  let token = 0;
  let rows = []; // du plus récent au plus ancien
  let hasMore = false;
  let loading = false;
  let totals = null;
  let filters = { type: "all", player: "", q: "" };

  const likeEscape = (s) => s.replace(/[\\%_]/g, "\\$&");
  const showCommands = () => window.areChatCommandsShown?.() !== false;
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (iso) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

  function dayLabel(iso) {
    const d = new Date(iso);
    const diff = Math.round((startOfDay(new Date()) - startOfDay(d)) / 86400000);
    if (diff === 0) return "Aujourd'hui";
    if (diff === 1) return "Hier";
    return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }

  // ---------- Requêtes ----------
  function baseQuery() {
    let q = window.sb.from("chat_messages").select("*").order("id", { ascending: false });
    if (!showCommands()) q = q.eq("type", "chat");
    else if (filters.type !== "all") q = q.eq("type", filters.type);
    if (filters.player) q = q.ilike("username", `%${likeEscape(filters.player)}%`);
    if (filters.q) q = q.ilike("content", `%${likeEscape(filters.q)}%`);
    return q;
  }

  // Un message reçu en direct correspond-il aux filtres actifs ?
  function matches(r) {
    if (!showCommands() && r.type === "command") return false;
    if (filters.type !== "all" && r.type !== filters.type) return false;
    if (filters.player && !String(r.username).toLowerCase().includes(filters.player.toLowerCase())) return false;
    if (filters.q && !String(r.content).toLowerCase().includes(filters.q.toLowerCase())) return false;
    return true;
  }

  async function loadTotals() {
    try {
      const { data, error } = await window.sb
        .from("player_chat_stats")
        .select("uuid, username, chat_messages, commands_used, last_message_at");
      if (error) throw error;
      const list = data ?? [];
      totals = {
        messages: list.reduce((s, r) => s + Number(r.chat_messages ?? 0), 0),
        commands: list.reduce((s, r) => s + Number(r.commands_used ?? 0), 0),
        chatters: list.filter((r) => Number(r.chat_messages ?? 0) > 0).length,
        last: list.map((r) => r.last_message_at).filter(Boolean).sort().pop() ?? null,
        top: [...list].sort((a, b) => Number(b.chat_messages ?? 0) - Number(a.chat_messages ?? 0)).filter((r) => Number(r.chat_messages ?? 0) > 0).slice(0, 6),
      };
    } catch (e) {
      console.warn("[chat] totaux indisponibles", e);
      totals = { messages: 0, commands: 0, chatters: 0, last: null, top: [] };
    }
    renderKpis();
    renderTop();
  }

  function refreshTotalsSoon() {
    clearTimeout(totalsTimer);
    totalsTimer = setTimeout(loadTotals, 2000);
  }

  async function loadMore(reset = false) {
    if (loading) return;
    loading = true;
    const my = token;
    try {
      let q = baseQuery().limit(PAGE_SIZE);
      if (!reset && rows.length) q = q.lt("id", rows[rows.length - 1].id);
      const { data, error } = await q;
      if (my !== token) return;
      if (error) throw error;
      const batch = data ?? [];
      rows = reset ? batch : rows.concat(batch);
      hasMore = batch.length === PAGE_SIZE;
      renderList();
    } catch (e) {
      if (my !== token) return;
      console.error(e);
      const list = document.getElementById("chat-list");
      if (list) list.innerHTML = `<div class="p-5">${window.ui.errorMsg("Impossible de charger le tchat. La table chat_messages existe-t-elle bien dans Supabase ?")}</div>`;
    } finally {
      if (my === token) loading = false;
    }
  }

  // Messages arrivés (en direct ou par rafraîchissement régulier) : on les ajoute en haut.
  function mergeNew(list) {
    const known = new Set(rows.map((r) => r.id));
    const fresh = list.filter((r) => !known.has(r.id) && matches(r)).sort((a, b) => b.id - a.id);
    if (!fresh.length) return;
    rows = fresh.concat(rows);
    renderList();
    refreshTotalsSoon();
  }

  async function poll() {
    if (document.hidden) return;
    const my = token;
    try {
      let q = baseQuery().limit(PAGE_SIZE);
      if (rows.length) q = q.gt("id", rows[0].id);
      const { data, error } = await q;
      if (error || my !== token) return;
      mergeNew(data ?? []);
    } catch { /* on réessaiera au prochain tour */ }
  }

  function subscribeRealtime() {
    channel = window.sb
      .channel("chat_messages_stream")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, (payload) => mergeNew([payload.new]))
      .subscribe();
  }

  // ---------- Rendu ----------
  function rowHTML(r) {
    const isCmd = r.type === "command";
    const time = new Date(r.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    return `
      <div class="flex items-start gap-3 px-5 py-3" data-id="${r.id}">
        ${window.ui.avatar(r.uuid, 30)}
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2 flex-wrap">
            <a href="#profil?p=${encodeURIComponent(r.username)}" class="text-sm font-medium hover:underline">${window.esc(r.username)}</a>
            ${isCmd ? window.ui.badge("Commande", "solid", "terminal") : ""}
            <span class="text-[12px] text-dim" title="${window.esc(window.fmt.dateTime(r.created_at))}">${time}</span>
          </div>
          ${
            isCmd
              ? `<code class="font-mono text-[13px] text-muted bg-surface2 border border-border rounded-md px-2 py-1 mt-1.5 inline-block max-w-full break-all">${window.esc(r.content)}</code>`
              : `<p class="text-sm mt-0.5 break-words">${window.esc(r.content)}</p>`
          }
        </div>
      </div>`;
  }

  function listHTML() {
    if (!rows.length) {
      const filtered = filters.type !== "all" || filters.player || filters.q;
      return window.ui.empty(
        filtered ? "Aucun résultat avec ces filtres." : "Aucun message pour le moment. Ils apparaîtront ici dès qu'un joueur écrit dans le tchat.",
        "message-square"
      );
    }
    let html = "";
    let last = "";
    rows.forEach((r) => {
      const k = dayKey(r.created_at);
      if (k !== last) {
        html += `<div class="px-5 py-2 text-[12px] font-medium text-dim bg-surface capitalize">${dayLabel(r.created_at)}</div>`;
        last = k;
      }
      html += rowHTML(r);
    });
    return html;
  }

  function renderList() {
    const list = document.getElementById("chat-list");
    if (list) list.innerHTML = listHTML();
    const more = document.getElementById("chat-more");
    if (more) more.classList.toggle("hidden", !hasMore);
    const count = document.getElementById("chat-count");
    if (count) count.textContent = rows.length ? `${window.fmt.int(rows.length)} affiché(s)` : "";
  }

  function renderKpis() {
    const wrap = document.getElementById("chat-kpis");
    if (!wrap || !totals) return;
    wrap.innerHTML = [
      window.ui.kpi({ label: "Messages", value: window.fmt.int(totals.messages), icon: "message-square" }),
      showCommands() ? window.ui.kpi({ label: "Commandes", value: window.fmt.int(totals.commands), icon: "terminal" }) : "",
      window.ui.kpi({ label: "Joueurs au tchat", value: window.fmt.int(totals.chatters), icon: "users" }),
      window.ui.kpi({ label: "Dernier message", value: totals.last ? window.fmt.timeAgo(totals.last) : "–", icon: "clock" }),
    ].join("");
  }

  function renderTop() {
    const wrap = document.getElementById("chat-top");
    if (!wrap || !totals) return;
    if (!totals.top.length) {
      wrap.innerHTML = window.ui.empty("Pas encore de messages.", "message-square");
      return;
    }
    const max = Number(totals.top[0].chat_messages) || 1;
    wrap.innerHTML = totals.top
      .map(
        (t, i) => `
        <button type="button" data-player="${window.esc(t.username)}" class="player-row w-full flex items-center gap-3 py-2.5 text-left">
          ${window.ui.rankBadge(i)}
          ${window.ui.avatar(t.uuid, 24)}
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-medium truncate">${window.esc(t.username)}</span>
            <span class="block bar-track mt-1"><span class="bar-fill ${i === 0 ? "" : "soft"} block" style="width:${Math.max(4, Math.round((Number(t.chat_messages) / max) * 100))}%"></span></span>
          </span>
          <span class="font-mono text-sm font-semibold shrink-0">${window.fmt.int(t.chat_messages)}</span>
        </button>`
      )
      .join("");
  }

  function renderShell() {
    const root = document.getElementById("page-root");
    root.innerHTML = `
      ${window.ui.pageHeader(
        showCommands()
          ? "Tous les messages et commandes envoyés en jeu. Les messages privés et les commandes de connexion ne sont pas enregistrés."
          : "Tous les messages envoyés dans le tchat du serveur. Les messages privés ne sont pas enregistrés.",
        `<span class="badge badge-green"><span class="w-1.5 h-1.5 rounded-full bg-green live-dot"></span>En direct</span>`
      )}

      <div id="chat-kpis" class="grid grid-cols-2 ${showCommands() ? "lg:grid-cols-4" : "lg:grid-cols-3"} gap-3 sm:gap-4 mb-4">
        ${window.skeletonRows(4, "h-[112px]").replace(/mb-2/g, "")}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <section class="card lg:col-span-2 overflow-hidden">
          <div class="card-head">
            <div>
              <h3 class="card-title">Chat IG</h3>
              <p class="card-desc">Du plus récent au plus ancien. <span id="chat-count"></span></p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2 px-5 pt-1 pb-4 border-b border-border">
            ${showCommands() ? window.ui.segmented(TYPES, filters.type, "type", "chat-type") : ""}
            <input id="chat-player" class="field" style="width:170px" type="search" placeholder="Joueur…" value="${window.esc(filters.player)}" autocomplete="off" />
            <input id="chat-q" class="field" style="flex:1;min-width:170px" type="search" placeholder="Rechercher dans les messages…" value="${window.esc(filters.q)}" autocomplete="off" />
          </div>
          <div id="chat-list" class="divide-rows">${window.skeletonRows(6, "h-14")}</div>
          <div id="chat-more" class="hidden p-4 border-t border-border text-center">
            <button type="button" id="chat-more-btn" class="btn-outline">Charger plus</button>
          </div>
        </section>

        <div class="lg:sticky lg:top-[72px]">
          ${window.ui.panel({
            title: "Plus bavards",
            desc: "Nombre de messages, depuis toujours. Clique pour filtrer.",
            body: `<div id="chat-top" class="divide-rows -my-1">${window.skeletonRows(4, "h-12")}</div>`,
          })}
        </div>
      </div>
    `;
  }

  function reload() {
    token++;
    loading = false;
    rows = [];
    hasMore = false;
    const list = document.getElementById("chat-list");
    if (list) list.innerHTML = window.skeletonRows(6, "h-14");
    loadMore(true);
  }

  function bindEvents() {
    const typeWrap = document.getElementById("chat-type");
    typeWrap?.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-type]");
      if (!btn) return;
      filters.type = btn.dataset.type;
      typeWrap.querySelectorAll("button[data-type]").forEach((b) => b.classList.toggle("active", b === btn));
      reload();
    });

    const onText = () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        filters.player = document.getElementById("chat-player").value.trim();
        filters.q = document.getElementById("chat-q").value.trim();
        reload();
      }, 300);
    };
    document.getElementById("chat-player").addEventListener("input", onText);
    document.getElementById("chat-q").addEventListener("input", onText);

    document.getElementById("chat-more-btn").addEventListener("click", () => loadMore(false));

    document.getElementById("chat-top").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-player]");
      if (!btn) return;
      filters.player = btn.dataset.player;
      document.getElementById("chat-player").value = filters.player;
      reload();
    });
  }

  function playerFromHash() {
    const hash = location.hash || "";
    const i = hash.indexOf("?");
    return i === -1 ? "" : new URLSearchParams(hash.slice(i + 1)).get("p") || "";
  }

  async function render() {
    token++;
    rows = [];
    hasMore = false;
    loading = false;
    totals = null;
    filters = { type: "all", player: playerFromHash(), q: "" };

    renderShell();
    bindEvents();
    loadTotals();
    loadMore(true);
    subscribeRealtime();
    pollTimer = setInterval(poll, Math.min(window.APP_CONFIG.REFRESH_INTERVAL_MS || 15000, 15000));

    return () => {
      token++;
      if (channel) window.sb.removeChannel(channel);
      channel = null;
      clearInterval(pollTimer);
      clearTimeout(searchTimer);
      clearTimeout(totalsTimer);
    };
  }

  return { render };
})();
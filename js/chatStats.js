// ============================================================
// Statistiques du tchat : compteurs par joueur (messages / commandes),
// fusionnés dans les lignes de player_stats pour que TOUTES les pages
// (Classements, Podium, Comparateur, Profils, Statistiques) les voient
// comme n'importe quelle autre statistique.
// Source : vue Supabase `player_chat_stats` (voir chat_schema.sql).
// Si la vue n'existe pas encore, les compteurs valent 0 et le site continue de marcher.
// ============================================================
window.CHAT_KEYS = ["chat_messages", "commands_used"];

// Ajoute chat_messages et commands_used à une ligne (ou à un tableau de lignes) de player_stats.
window.attachChatStats = async (rows) => {
  const list = Array.isArray(rows) ? rows : rows ? [rows] : [];
  if (!list.length) return rows;
  try {
    const { data, error } = await window.sb
      .from("player_chat_stats")
      .select("uuid, chat_messages, commands_used");
    if (error) throw error;
    const byUuid = new Map((data ?? []).map((r) => [r.uuid, r]));
    list.forEach((p) => {
      const c = byUuid.get(p.uuid);
      p.chat_messages = Number(c?.chat_messages ?? 0);
      p.commands_used = Number(c?.commands_used ?? 0);
    });
  } catch (e) {
    console.warn("[chat] compteurs du tchat indisponibles (vue player_chat_stats ?)", e);
    list.forEach((p) => {
      p.chat_messages ??= 0;
      p.commands_used ??= 0;
    });
  }
  // Même point d'entrée pour les séries de connexion (js/streaks.js) : toutes les pages les reçoivent.
  await window.attachStreakStats?.(list);
  return rows;
};

// Messages/commandes d'une période, paginés (Supabase limite à 1000 lignes par requête).
window.fetchChatRows = async (sinceIso, untilIso, max = 20000) => {
  const PAGE = 1000;
  let all = [];
  for (let from = 0; from < max; from += PAGE) {
    let q = window.sb
      .from("chat_messages")
      .select("id, uuid, username, type, created_at")
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (sinceIso) q = q.gte("created_at", sinceIso);
    if (untilIso) q = q.lt("created_at", untilIso);
    const { data, error } = await q;
    if (error) throw error;
    all = all.concat(data ?? []);
    if (!data || data.length < PAGE) break;
  }
  return all;
};

// Historique cumulé d'un joueur, au même format que player_stats_history
// ([{ recorded_at, <key>: valeur cumulée }]) pour le graphique « Évolution » du profil.
window.fetchChatHistory = async (uuid, key) => {
  const type = key === "commands_used" ? "command" : "chat";
  const MAX = 5000;
  try {
    const [countRes, rowsRes] = await Promise.all([
      window.sb.from("chat_messages").select("id", { count: "exact", head: true }).eq("uuid", uuid).eq("type", type),
      window.sb.from("chat_messages").select("created_at").eq("uuid", uuid).eq("type", type).order("id", { ascending: false }).limit(MAX),
    ]);
    if (rowsRes.error) throw rowsRes.error;
    const rows = (rowsRes.data ?? []).reverse();
    const base = Math.max(0, (countRes.count ?? rows.length) - rows.length);
    // un point par heure (dernier cumul de l'heure) pour garder un graphique léger
    const byHour = new Map();
    rows.forEach((r, i) => {
      const d = new Date(r.created_at);
      d.setMinutes(0, 0, 0);
      byHour.set(d.getTime(), { recorded_at: r.created_at, [key]: base + i + 1 });
    });
    return [...byHour.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
  } catch (e) {
    console.warn("[chat] historique indisponible", e);
    return [];
  }
};
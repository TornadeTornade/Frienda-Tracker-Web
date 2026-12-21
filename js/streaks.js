// ============================================================
// Séries de connexion (flamme) : nombre de jours consécutifs où un joueur
// a joué au moins `minMinutesPerDay` minutes (réglable dans statsVisibility.js).
// Calculé à partir de la table player_sessions : rien à ajouter dans le mod.
// Les jours sont comptés à l'heure de Paris.
// Expose : attachStreakStats(rows), streakBadgeHTML(player), computeStreaks(...)
// ============================================================
window.STREAK_KEYS = ["streak_current", "streak_best"];

(() => {
  const CACHE_MS = 60_000;
  const PAGE = 1000;
  const MAX_ROWS = 50_000;
  const OPEN_SESSION_MAX_HOURS = 12; // une session « ouverte » plus vieille = serveur planté, on l'ignore

  const parisFmt = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
  });
  // Numéro de jour (heure de Paris) : deux jours consécutifs ont des numéros qui se suivent.
  const dayNumber = (date) => {
    const [y, m, d] = parisFmt.format(date).split("-").map(Number);
    return Math.round(Date.UTC(y, m - 1, d) / 86400000);
  };

  function sessionSeconds(s, now) {
    if (Number(s.session_seconds) > 0) return Number(s.session_seconds);
    const start = new Date(s.joined_at).getTime();
    if (s.left_at) return Math.max(0, (new Date(s.left_at).getTime() - start) / 1000);
    const age = (now.getTime() - start) / 1000;
    return age <= OPEN_SESSION_MAX_HOURS * 3600 ? age : 0;
  }

  // sessions : [{ uuid, joined_at, left_at, session_seconds }] -> Map(uuid -> { current, best })
  function computeStreaks(sessions, minSeconds, now = new Date()) {
    const perPlayer = new Map(); // uuid -> Map(jour -> secondes jouées ce jour-là)
    sessions.forEach((s) => {
      const secs = sessionSeconds(s, now);
      if (secs <= 0) return;
      const day = dayNumber(new Date(s.joined_at));
      if (!perPlayer.has(s.uuid)) perPlayer.set(s.uuid, new Map());
      const days = perPlayer.get(s.uuid);
      days.set(day, (days.get(day) ?? 0) + secs);
    });

    const today = dayNumber(now);
    const result = new Map();
    perPlayer.forEach((days, uuid) => {
      const played = [...days.entries()].filter(([, sec]) => sec >= minSeconds).map(([d]) => d).sort((a, b) => a - b);
      let best = 0, run = 0, prev = null;
      played.forEach((d) => {
        run = prev !== null && d === prev + 1 ? run + 1 : 1;
        if (run > best) best = run;
        prev = d;
      });
      // La série est « vivante » si le dernier jour joué est aujourd'hui ou hier.
      const last = played[played.length - 1];
      const current = last !== undefined && last >= today - 1 ? run : 0;
      result.set(uuid, { current, best });
    });
    return result;
  }
  window.computeStreaks = computeStreaks;

  async function fetchAllSessions() {
    let all = [];
    for (let from = 0; from < MAX_ROWS; from += PAGE) {
      const { data, error } = await window.sb
        .from("player_sessions")
        .select("uuid, joined_at, left_at, session_seconds")
        .order("joined_at", { ascending: true })
        .order("uuid", { ascending: true })
        .range(from, from + PAGE - 1);
      if (error) throw error;
      all = all.concat(data ?? []);
      if (!data || data.length < PAGE) break;
    }
    return all;
  }

  // Une seule récupération partagée entre toutes les pages (cache de 60 s).
  let cache = { at: 0, promise: null };
  function getStreakMap() {
    if (cache.promise && Date.now() - cache.at < CACHE_MS) return cache.promise;
    cache.at = Date.now();
    cache.promise = fetchAllSessions()
      .then((sessions) => {
        const minMinutes = window.STREAK_CONFIG?.minMinutesPerDay ?? 10;
        return computeStreaks(sessions, minMinutes * 60);
      })
      .catch((e) => {
        cache.promise = null;
        throw e;
      });
    return cache.promise;
  }

  // Ajoute streak_current et streak_best à une ligne (ou un tableau de lignes) de player_stats.
  window.attachStreakStats = async (rows) => {
    const list = Array.isArray(rows) ? rows : rows ? [rows] : [];
    if (!list.length) return rows;
    const zero = () => list.forEach((p) => { p.streak_current ??= 0; p.streak_best ??= 0; });
    if (window.STREAK_CONFIG?.enabled === false) {
      zero();
      return rows;
    }
    try {
      const map = await getStreakMap();
      list.forEach((p) => {
        const s = map.get(p.uuid);
        p.streak_current = s?.current ?? 0;
        p.streak_best = s?.best ?? 0;
      });
    } catch (e) {
      console.warn("[streaks] séries indisponibles", e);
      zero();
    }
    return rows;
  };

  // Badge flamme de l'en-tête du profil ("" si désactivé ou pas de série en cours).
  window.streakBadgeHTML = (p) => {
    const cfg = window.STREAK_CONFIG ?? {};
    if (cfg.enabled === false || cfg.profileBadge === false) return "";
    const cur = p?.streak_current ?? 0;
    if (cur < 1) return "";
    return window.ui.badge(`Série de ${cur} jour${cur > 1 ? "s" : ""}`, cur >= 7 ? "solid" : "", "flame");
  };
})();
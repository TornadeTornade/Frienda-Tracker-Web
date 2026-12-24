// ============================================================
// Visibilité des statistiques -- UN SEUL endroit pour masquer une stat.
//
// Pour cacher une stat : ajoute sa `key` (celle de STAT_CATEGORIES dans
// js/utils.js) dans la liste voulue ci-dessous. C'est tout.
//
// ⚠️ La stat reste dans STAT_CATEGORIES et dans la base : elle est juste
// masquée à l'affichage (les formats/labels via statByKey() fonctionnent
// toujours). Pour la réafficher, retire simplement la clé de la liste.
// ============================================================
window.STATS_VISIBILITY = {
  // Masquées PARTOUT (toutes les pages).
  hidden: ["diamond_ores_mined", "ancient_debris_mined"],

  // Masquées seulement sur UNE page (en plus de `hidden`).
  // Noms de pages : "classement" | "podium" | "comparateur" | "profil" | "serverStats"
  pages: {
    classement: [],
    podium: [],
    comparateur: [],
    profil: [],
    serverStats: [],
  },

  // Masquées uniquement du graphique « Évolution » du profil.
  evolution: ["xp_level","streak_current", "streak_best","commands_used","chat_messages"],
};

// ============================================================
// Tchat (« Chat IG ») -- ce qui s'affiche ou non.
// true = affiché, false = masqué. Rien d'autre à modifier ailleurs.
// ============================================================
window.CHAT_VISIBILITY = {
  // L'onglet « Chat IG » (sidebar, menu mobile et page).
  // false = l'onglet disparaît et l'adresse #chat renvoie au Classement.
  tab: false,

  // Les COMMANDES dans l'onglet « Chat IG » (liste, filtre « Commandes », compteur).
  // false = seuls les messages du tchat sont affichés (les commandes ne sont plus chargées).
  commands: false,

  // Les stats dans les AUTRES pages (Classements, Podium, Comparateur, Profils, Statistiques).
  // false = la stat disparaît de toutes ces pages d'un coup.
  // Pour la cacher sur UNE seule page, ajoute plutôt sa clé dans `pages` plus haut
  // (clés : "chat_messages" et "commands_used").
  stats: {
    chat_messages: true, // « Messages envoyés »
    commands_used: false, // « Commandes utilisées »
  },

  // La section « Tchat » de la page Statistiques (KPI + graphiques + top).
  serverStatsSection: true,
};

// ============================================================
// Séries de connexion (flamme) -- calculées à partir des sessions de jeu.
// ============================================================
window.STREAK_CONFIG = {
  // false = les séries disparaissent partout (classements, profils, badge...).
  enabled: true,

  // Minutes de jeu minimum dans la journée (heure de Paris) pour que le jour compte.
  // 1 = une simple connexion suffit ; 10 = il faut vraiment jouer un peu.
  minMinutesPerDay: 1,

  // La flamme « Série de X jours » dans l'en-tête du profil.
  profileBadge: true,

  // Les stats dans les Classements, Podium, Comparateur et Profils.
  stats: {
    streak_current: true, // « Série de connexion » (en cours)
    streak_best: true,    // « Meilleure série » (record personnel)
  },
};

window.isChatTabVisible = () => window.CHAT_VISIBILITY.tab !== false;
window.areChatCommandsShown = () => window.CHAT_VISIBILITY.commands !== false;
window.isChatSectionVisible = () => window.CHAT_VISIBILITY.serverStatsSection !== false;

// La stat `key` est-elle affichable sur cette page ?
window.isStatVisible = (key, page) => {
  const cfg = window.STATS_VISIBILITY;
  if (cfg.hidden.includes(key)) return false;
  if (window.CHAT_VISIBILITY.stats?.[key] === false) return false;
  if (window.STREAK_KEYS?.includes(key) && (window.STREAK_CONFIG.enabled === false || window.STREAK_CONFIG.stats?.[key] === false)) return false;
  if (page && (cfg.pages[page] ?? []).includes(key)) return false;
  return true;
};

// Équivalent de STAT_CATEGORIES, sans les stats masquées pour cette page.
window.visibleStats = (page) => window.STAT_CATEGORIES.filter((c) => window.isStatVisible(c.key, page));

// Pareil, mais sans les stats exclues du graphique « Évolution ».
window.evolutionStats = (page) =>
  window.visibleStats(page).filter((c) => !window.STATS_VISIBILITY.evolution.includes(c.key));

// Pour les listes de clés écrites en dur (ex. ["playtime_seconds", "jumps"]).
window.filterVisibleKeys = (keys, page) => keys.filter((k) => window.isStatVisible(k, page));

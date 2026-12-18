/* Presentation utilities and device-local display preferences; no match rules. */
globalThis.SFUI = (function uiFactory() {
  const KEY = "signalfall_display_v1";
  let prefs = { largeText: false, contrast: false, motion: false };
  try { const raw = JSON.parse(foundryStore.getItem(KEY) || "{}"); for (const k of Object.keys(prefs)) prefs[k] = raw[k] === true; } catch {}
  const icons = {
    home: '<path d="m3 10 9-7 9 7v10H3zM9 20v-7h6v7"/>',
    battle: '<path d="m4 3 15 15M15 18l3-3M3 4l1 5 5-5-5-1M20 3 5 18M6 15l3 3M20 4l-1 5-5-5 5-1"/>',
    cards: '<rect x="7" y="3" width="13" height="18" rx="2"/><path d="m5 6-3 1 3 14M11 8h5M11 12h5M11 16h3"/>',
    deck: '<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
    pack: '<path d="M5 3h14v18H5zM5 7h14M5 17h14m-10-5 3-3 3 3-3 3z"/>',
    route: '<circle cx="5" cy="18" r="3"/><circle cx="19" cy="5" r="3"/><path d="M8 18h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8"/>',
    training: '<path d="m2 8 10-5 10 5-10 5zM6 10v7l6 3 6-3v-7M22 8v9"/>',
    signal: '<path d="m14 2-9 12h7l-2 8 9-12h-7z"/>',
    people: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4M16 4a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v3"/>',
    trophy: '<path d="M7 3h10v5a5 5 0 0 1-10 0zM7 5H3v3a4 4 0 0 0 4 4M17 5h4v3a4 4 0 0 1-4 4M12 13v7M7 21h10"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.signal}</svg>`;
  function apply() {
    document.body.classList.toggle("ui-large", prefs.largeText);
    document.body.classList.toggle("ui-contrast", prefs.contrast);
    document.body.classList.toggle("ui-reduced", prefs.motion);
    for (const k of Object.keys(prefs)) {
      const e = document.querySelector(`[data-display="${k}"]`);
      if (e) e.checked = prefs[k];
    }
  }
  function set(k, value) {
    if (!(k in prefs)) return false;
    prefs[k] = !!value; apply();
    try { foundryStore.setItem(KEY, JSON.stringify(prefs)); return true; } catch { return false; }
  }
  function page(name) {
    document.body.dataset.screen = name;
    document.querySelector("#hub-nav").hidden = name === "battle";
    const active = name === "builder" || name === "decks" ? "decks" : name === "collection" ? "collection" : name === "packs" ? "packs" : "home";
    document.querySelectorAll("[data-hub]").forEach((el) => {
      if (el.dataset.hub === active) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
  }
  const keywords = [
    ["Taunt", "Enemies must target a Taunt creature before other defenders."],
    ["Armor", "Reduces each incoming hit by the card’s printed amount."],
    ["Corruption", "At 3 Corruption, spend the creature’s action to clear it with Glitch out."],
    ["Overclock", "Spend Signal for the card’s special ability, once per deployment."],
    ["Depth", "Gain Depth each turn, up to 3. Normal attacks gain 5 damage per Depth, then consume it."],
    ["Resonance", "Choir creatures gain 5 normal attack damage per other Choir ally."],
    ["shield", "Absorbs incoming damage before HP is lost."],
    ["Relic", "Stays in your permanent area and applies its printed effect."],
  ];
  function keywordHTML(text) {
    const found = keywords.filter(([word]) => new RegExp("\\b" + word + "\\b", "i").test(text));
    return found.length ? `<details class="keyword-help"><summary>Keyword guide · ${found.length}</summary><dl>${found.map(([word, rule]) => `<dt>${word[0].toUpperCase() + word.slice(1)}</dt><dd>${rule}</dd>`).join("")}</dl></details>` : "";
  }
  document.querySelectorAll("[data-icon]").forEach((e) => { e.innerHTML = icon(e.dataset.icon); });
  apply();
  return { icon, page, set, keywordHTML, get prefs() { return { ...prefs }; } };
})();

/* ============================================================
   app.js — صفحة الألعاب (الواجهة)
   بتقرأ الألعاب من جدول games في Supabase وبتعرضها كروت،
   مع بحث وتصنيفات واختيار أكتر من لعبة وإرسال الطلب على WhatsApp.
   ============================================================ */
(function () {
  var S = window.YousefStore;
  var ALL = "الكل";

  var state = {
    games: S.localList(), // نبدأ بالقائمة الأصلية، وأول ما الداتا توصل بنستبدلها
    search: "",
    category: ALL,
    selected: [],
    loading: false
  };

  var el = {
    grid: document.getElementById("gamesGrid"),
    filterBar: document.getElementById("filterBar"),
    resultsCount: document.getElementById("resultsCount"),
    heroCount: document.getElementById("heroCount"),
    emptyState: document.getElementById("emptyState"),
    searchDesktop: document.getElementById("searchInput"),
    searchMobile: document.getElementById("searchInputMobile"),
    clearDesktop: document.getElementById("clearSearch"),
    clearMobile: document.getElementById("clearSearchMobile"),
    floatingPanel: document.getElementById("floatingSearch"),
    mobileTrigger: document.getElementById("mobileSearchTrigger"),
    bulkBar: document.getElementById("bulkBar"),
    bulkCount: document.getElementById("bulkCount"),
    bulkOptions: document.getElementById("bulkOptions"),
    bulkOrderBtn: document.getElementById("bulkOrderBtn")
  };

  /* ---------- قراءة الألعاب ---------- */
  async function load() {
    if (state.loading) return;
    state.loading = true;
    try {
      var games = await S.fetchStorefront();
      if (games.length) state.games = games;
      renderAll();
    } catch (err) {
      console.error("Supabase games error:", err);
      renderAll();
    } finally {
      state.loading = false;
    }
  }

  /* ---------- العرض ---------- */
  function categories() {
    var out = [ALL];
    state.games.forEach(function (g) {
      if (g.category && out.indexOf(g.category) === -1) out.push(g.category);
    });
    return out;
  }

  function filtered() {
    var q = state.search.trim().toLowerCase();
    return state.games.filter(function (g) {
      var matchName = !q || String(g.name).toLowerCase().indexOf(q) !== -1;
      var matchCat = state.category === ALL || g.category === state.category;
      return matchName && matchCat;
    });
  }

  function renderFilters() {
    var cats = categories();
    if (state.category !== ALL && cats.indexOf(state.category) === -1) state.category = ALL;
    el.filterBar.innerHTML = "";
    cats.forEach(function (cat) {
      var btn = document.createElement("button");
      btn.className = "filter-btn" + (state.category === cat ? " active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(state.category === cat));
      btn.textContent = cat;
      btn.addEventListener("click", function () {
        state.category = cat;
        renderFilters();
        renderGrid();
      });
      el.filterBar.appendChild(btn);
    });
  }

  function isSelected(game) {
    return state.selected.some(function (g) { return String(g.id) === String(game.id); });
  }

  function card(game) {
    var article = document.createElement("article");
    article.className = "card";

    var imgWrap = document.createElement("div");
    imgWrap.className = "card-image";
    imgWrap.setAttribute("role", "button");
    imgWrap.setAttribute("tabindex", "0");
    imgWrap.setAttribute("aria-label", "تكبير صورة " + game.name);
    imgWrap.addEventListener("click", function () { openImage(game); });
    imgWrap.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openImage(game); }
    });

    var img = document.createElement("img");
    img.loading = "lazy";
    img.src = game.image;
    img.alt = game.name;
    imgWrap.appendChild(img);

    var overlay = document.createElement("div");
    overlay.className = "image-overlay";
    imgWrap.appendChild(overlay);
    article.appendChild(imgWrap);

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "game-select-btn" + (isSelected(game) ? " selected" : "");
    btn.setAttribute("aria-pressed", String(isSelected(game)));
    btn.setAttribute("aria-label", (isSelected(game) ? "إلغاء اختيار " : "اختيار ") + game.name);
    btn.dataset.gameId = String(game.id);
    var check = document.createElement("span");
    check.className = "game-select-check";
    check.textContent = isSelected(game) ? "✓" : "+";
    btn.appendChild(check);
    btn.appendChild(document.createTextNode(isSelected(game) ? "تم" : "اطلب"));
    btn.addEventListener("click", function () { toggleSelection(game); });
    article.appendChild(btn);

    var content = document.createElement("div");
    content.className = "card-content";
    var titleRow = document.createElement("div");
    titleRow.className = "card-title-row";
    var h2 = document.createElement("h2");
    h2.className = "game-title";
    h2.textContent = game.name;
    var cat = document.createElement("span");
    cat.className = "category";
    cat.textContent = game.category;
    titleRow.appendChild(h2);
    titleRow.appendChild(cat);
    var divider = document.createElement("div");
    divider.className = "card-divider";
    content.appendChild(titleRow);
    content.appendChild(divider);
    article.appendChild(content);

    return article;
  }

  function renderGrid() {
    var list = filtered();
    el.grid.innerHTML = "";
    list.forEach(function (game) { el.grid.appendChild(card(game)); });
    el.resultsCount.textContent = list.length + " لعبة";
    el.emptyState.hidden = list.length !== 0;
    el.heroCount.textContent = state.games.length + "+";
  }

  function renderAll() {
    renderFilters();
    renderGrid();
    renderBulk();
  }

  /* ---------- الاختيار والطلب ---------- */
  function syncCardButton(game) {
    var btn = el.grid.querySelector('.game-select-btn[data-game-id="' + String(game.id) + '"]');
    if (!btn) return;
    var sel = isSelected(game);
    btn.className = "game-select-btn" + (sel ? " selected" : "");
    btn.setAttribute("aria-pressed", String(sel));
    btn.setAttribute("aria-label", (sel ? "إلغاء اختيار " : "اختيار ") + game.name);
    btn.innerHTML = "";
    var check = document.createElement("span");
    check.className = "game-select-check";
    check.textContent = sel ? "✓" : "+";
    btn.appendChild(check);
    btn.appendChild(document.createTextNode(sel ? "تم" : "اطلب"));
  }

  function toggleSelection(game) {
    if (isSelected(game)) {
      state.selected = state.selected.filter(function (g) { return String(g.id) !== String(game.id); });
    } else {
      state.selected = state.selected.concat([game]);
    }
    syncCardButton(game);
    renderBulk();
  }

  function renderBulk() {
    var n = state.selected.length;
    el.bulkBar.hidden = n === 0;
    el.bulkCount.textContent = "🛒 " + n + " لعبة مختارة";
    if (n === 0) {
      el.bulkOptions.hidden = true;
      el.bulkOrderBtn.setAttribute("aria-expanded", "false");
    }
  }

  function sendOrder(person) {
    var phone = (S.config.WHATSAPP || {})[person];
    if (!phone || !state.selected.length) return;
    var lines = state.selected.map(function (g, i) { return (i + 1) + ". " + g.name; }).join("\n");
    var text = "السلام عليكم يا " + person + "،\nعايز أطلب الألعاب دي:\n" + lines;
    window.open("https://wa.me/" + phone + "?text=" + encodeURIComponent(text), "_blank", "noopener,noreferrer");
    el.bulkOptions.hidden = true;
    el.bulkOrderBtn.setAttribute("aria-expanded", "false");
  }

  /* ---------- تكبير الصورة ---------- */
  function openImage(game) {
    var modal = document.createElement("div");
    modal.className = "image-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "صورة " + game.name);
    var close = document.createElement("button");
    close.className = "image-modal-close";
    close.setAttribute("aria-label", "إغلاق الصورة");
    close.textContent = "×";
    var big = document.createElement("img");
    big.className = "image-modal-img";
    big.src = game.image;
    big.alt = game.name;
    modal.appendChild(close);
    modal.appendChild(big);
    function shut() { modal.remove(); }
    modal.addEventListener("click", shut);
    close.addEventListener("click", shut);
    big.addEventListener("click", function (e) { e.stopPropagation(); });
    document.body.appendChild(modal);
  }

  /* ---------- البحث ---------- */
  function setSearch(value) {
    state.search = value;
    el.searchDesktop.value = value;
    el.searchMobile.value = value;
    el.clearDesktop.hidden = !value;
    el.clearMobile.hidden = !value;
    renderGrid();
  }

  function bindSearch(input) {
    input.addEventListener("input", function () { setSearch(input.value); });
  }
  bindSearch(el.searchDesktop);
  bindSearch(el.searchMobile);
  el.clearDesktop.addEventListener("click", function () { setSearch(""); });
  el.clearMobile.addEventListener("click", function () { setSearch(""); });

  el.mobileTrigger.addEventListener("click", function () {
    var open = el.floatingPanel.hidden;
    el.floatingPanel.hidden = !open;
    el.mobileTrigger.setAttribute("aria-expanded", String(open));
    el.mobileTrigger.textContent = open ? "×" : "⌕";
    el.mobileTrigger.setAttribute("aria-label", open ? "إغلاق البحث" : "فتح البحث");
    if (open) el.searchMobile.focus();
  });

  /* ---------- أزرار عامة ---------- */
  function scrollToGames() {
    var section = document.getElementById("games");
    if (section) section.scrollIntoView({ behavior: "smooth" });
  }
  document.getElementById("navGames").addEventListener("click", scrollToGames);
  document.getElementById("browseBtn").addEventListener("click", scrollToGames);
  document.getElementById("brandBtn").addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.getElementById("showAllBtn").addEventListener("click", function () {
    setSearch("");
    state.category = ALL;
    renderFilters();
    renderGrid();
  });
  document.getElementById("scrollTop").addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.getElementById("bulkClear").addEventListener("click", function () {
    var old = state.selected;
    state.selected = [];
    old.forEach(syncCardButton);
    renderBulk();
  });
  el.bulkOrderBtn.addEventListener("click", function () {
    var open = el.bulkOptions.hidden;
    el.bulkOptions.hidden = !open;
    el.bulkOrderBtn.setAttribute("aria-expanded", String(open));
  });
  el.bulkOptions.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-person]");
    if (btn) sendOrder(btn.dataset.person);
  });

  /* ---------- التحديث التلقائي ---------- */
  renderAll();
  load();

  try {
    S.client
      .channel("storefront-games-updates")
      .on("postgres_changes", { event: "*", schema: "public", table: "games" }, load)
      .subscribe();
  } catch (e) {
    console.warn("realtime غير متاح:", e);
  }

  window.addEventListener("focus", load);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") load();
  });
  setInterval(function () {
    if (document.visibilityState === "visible") load();
  }, 10000);
})();

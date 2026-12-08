/* ============================================================
   admin.js — صفحة الإدارة (تعديل الألعاب)
   دخول بالإيميل والباسورد من Supabase Auth، وبعد كده تقدر:
   تضيف لعبة، تعدّل لعبة، تحذف، تغيّر الترتيب، ترفع صورة،
   وتظبط اختيارات واتساب لكل لعبة.
   ============================================================ */
(function () {
  var S = window.YousefStore;
  var client = S.client;
  var cfg = S.config || {};

  var state = {
    games: [],      // كل صفوف جدول games زي ما هي من قاعدة البيانات
    search: "",
    busy: false,
    editing: null   // اللعبة اللي بنعدّلها، أو null لو إضافة جديدة
  };

  var el = {
    loginScreen: document.getElementById("loginScreen"),
    dashboard: document.getElementById("dashboard"),
    loginForm: document.getElementById("loginForm"),
    email: document.getElementById("emailInput"),
    password: document.getElementById("passwordInput"),
    passwordToggle: document.getElementById("passwordToggle"),
    loginSubmit: document.getElementById("loginSubmit"),
    loginError: document.getElementById("loginError"),
    logoutBtn: document.getElementById("logoutBtn"),
    statGames: document.getElementById("statGames"),
    importBtn: document.getElementById("importBtn"),
    adminSearch: document.getElementById("adminSearch"),
    form: document.getElementById("gameForm"),
    formTitle: document.getElementById("formTitle"),
    name: document.getElementById("nameInput"),
    imageInput: document.getElementById("imageInput"),
    fileName: document.getElementById("fileName"),
    preview: document.getElementById("imagePreview"),
    platform: document.getElementById("platformInput"),
    category: document.getElementById("categoryInput"),
    whatsappBox: document.getElementById("whatsappOptionsBox"),
    order: document.getElementById("orderInput"),
    featured: document.getElementById("featuredInput"),
    visible: document.getElementById("visibleInput"),
    saveBtn: document.getElementById("saveBtn"),
    cancelEdit: document.getElementById("cancelEditBtn"),
    message: document.getElementById("adminMessage"),
    table: document.getElementById("gamesTable")
  };

  var EMPTY_FORM = { id: null, imageRaw: "", platform: "PS4", category: "أخرى", order: 0, featured: false, visible: true, options: [] };

  function say(text, isError) {
    el.message.hidden = !text;
    el.message.textContent = text || "";
    el.message.style.color = isError ? "#fca5a5" : "";
  }

  function setBusy(on) {
    state.busy = on;
    el.saveBtn.disabled = on;
    el.importBtn.disabled = on;
  }

  /* ---------- الدخول ---------- */
  async function showDashboard() {
    el.loginScreen.hidden = true;
    el.dashboard.hidden = false;
    await loadGames();
  }

  function showLogin() {
    el.dashboard.hidden = true;
    el.loginScreen.hidden = false;
  }

  el.loginForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    el.loginError.hidden = true;
    el.loginSubmit.disabled = true;
    el.loginSubmit.firstElementChild.textContent = "جاري التحقق...";
    try {
      var res = await client.auth.signInWithPassword({ email: el.email.value.trim(), password: el.password.value });
      if (res.error) throw new Error(res.error.message);
      await showDashboard();
    } catch (err) {
      el.loginError.hidden = false;
      el.loginError.textContent = "⚠️ " + err.message;
    } finally {
      el.loginSubmit.disabled = false;
      el.loginSubmit.firstElementChild.textContent = "دخول إلى لوحة التحكم";
    }
  });

  el.passwordToggle.addEventListener("click", function () {
    var showing = el.password.type === "text";
    el.password.type = showing ? "password" : "text";
    el.passwordToggle.textContent = showing ? "👁️" : "🙈";
  });

  el.logoutBtn.addEventListener("click", async function () {
    await client.auth.signOut();
    showLogin();
  });

  /* ---------- تحميل الألعاب ---------- */
  async function loadGames() {
    try {
      var rows = await S.fetchGames();
      state.games = rows;
      renderTable();
      renderWhatsappOptions();
      el.statGames.textContent = rows.length;
    } catch (err) {
      say("مش قادر أقرأ الألعاب من قاعدة البيانات: " + err.message, true);
    }
  }

  /* ---------- اختيارات واتساب ---------- */
  function collectWhatsappOptions() {
    var seen = new Map();
    state.games.forEach(function (g) {
      S.whatsappOptions(g).forEach(function (opt) {
        if (!opt || !opt.label || !opt.whatsapp) return;
        try {
          var phone = new URL(opt.whatsapp).pathname.replace(/^\/+/, "");
          if (!phone) return;
          var key = opt.label + "|" + phone;
          if (!seen.has(key)) seen.set(key, { label: opt.label, phone: phone });
        } catch (e) { /* رابط غير صالح، نتخطاه */ }
      });
    });
    return Array.from(seen.values());
  }

  function renderWhatsappOptions() {
    var options = collectWhatsappOptions();
    el.whatsappBox.innerHTML = "";
    if (!options.length) {
      var p = document.createElement("p");
      p.textContent = "مش لاقي اختيارات واتساب محفوظة في الألعاب. ضيف اختيار واتساب في بيانات لعبة موجودة الأول، وبعدها هيظهر هنا.";
      el.whatsappBox.appendChild(p);
      return;
    }
    options.forEach(function (opt) {
      var label = document.createElement("label");
      label.className = "check-row";
      var box = document.createElement("input");
      box.type = "checkbox";
      box.checked = state.editing ? state.editing.options.some(function (o) { return o.label === opt.label && o.phone === opt.phone; }) : false;
      box.addEventListener("change", function () {
        var current = state.editing ? state.editing.options : [];
        if (box.checked) {
          current = current.filter(function (o) { return !(o.label === opt.label && o.phone === opt.phone); }).concat([opt]);
        } else {
          current = current.filter(function (o) { return !(o.label === opt.label && o.phone === opt.phone); });
        }
        if (state.editing) state.editing.options = current;
      });
      label.appendChild(box);
      label.appendChild(document.createTextNode(opt.label));
      el.whatsappBox.appendChild(label);
    });
  }

  /* ---------- الجدول ---------- */
  function renderTable() {
    var q = state.search.trim().toLowerCase();
    var rows = S.sortGames(state.games).filter(function (g) {
      return !q || String(g.name || "").toLowerCase().indexOf(q) !== -1;
    });

    el.table.innerHTML = "";
    rows.forEach(function (game) {
      var tr = document.createElement("tr");

      var tdThumb = document.createElement("td");
      var thumb = document.createElement("img");
      thumb.className = "admin-thumb";
      thumb.src = S.resolveImage(game);
      thumb.alt = game.name;
      thumb.loading = "lazy";
      tdThumb.appendChild(thumb);
      tr.appendChild(tdThumb);

      var tdName = document.createElement("td");
      tdName.textContent = game.name;
      tr.appendChild(tdName);

      var tdPlatform = document.createElement("td");
      tdPlatform.textContent = game.platform || "";
      tr.appendChild(tdPlatform);

      var tdCategory = document.createElement("td");
      tdCategory.textContent = game.category || "";
      tr.appendChild(tdCategory);

      var tdOrder = document.createElement("td");
      var orderInput = document.createElement("input");
      orderInput.type = "number";
      orderInput.min = "1";
      orderInput.step = "1";
      orderInput.value = String(game.sort_order == null ? 0 : game.sort_order);
      orderInput.style.width = "85px";
      orderInput.setAttribute("aria-label", "ترتيب " + game.name);
      orderInput.addEventListener("change", function () {
        saveOrder(game, orderInput.value);
      });
      tdOrder.appendChild(orderInput);
      tr.appendChild(tdOrder);

      var tdActions = document.createElement("td");
      tdActions.className = "admin-actions";

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.textContent = "تعديل";
      editBtn.addEventListener("click", function () { startEdit(game); });
      tdActions.appendChild(editBtn);

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "danger";
      delBtn.textContent = "حذف";
      delBtn.addEventListener("click", function () { removeGame(game); });
      tdActions.appendChild(delBtn);

      tr.appendChild(tdActions);
      el.table.appendChild(tr);
    });
  }

  el.adminSearch.addEventListener("input", function () {
    state.search = el.adminSearch.value;
    renderTable();
  });

  /* ---------- ترتيب ---------- */
  async function saveOrder(game, value) {
    if (state.busy) return;
    var newOrder = Math.trunc(Number(value) || 0);
    if (newOrder === Number(game.sort_order)) return;
    setBusy(true);
    say("جاري حفظ الترتيب...");
    try {
      var res = await client.from("games").update({ sort_order: newOrder }).eq("id", game.id).select();
      if (res.error) throw new Error(res.error.message);
      say("تم حفظ الترتيب ✅");
      await loadGames();
    } catch (err) {
      say(err.message, true);
    } finally {
      setBusy(false);
    }
  }

  /* ---------- حذف ---------- */
  async function removeGame(game) {
    if (state.busy) return;
    if (!window.confirm("متأكد إنك عايز تحذف اللعبة؟")) return;
    setBusy(true);
    say("");
    try {
      var res = await client.from("games").delete().eq("id", game.id);
      if (res.error) throw new Error(res.error.message);
      say("تم الحذف ✅");
      if (state.editing && String(state.editing.id) === String(game.id)) resetForm();
      await loadGames();
    } catch (err) {
      say(err.message, true);
    } finally {
      setBusy(false);
    }
  }

  /* ---------- الفورم ---------- */
  function resetForm() {
    state.editing = null;
    el.form.reset();
    el.name.value = "";
    el.platform.value = "PS4";
    el.category.value = "أخرى";
    el.order.value = "0";
    el.featured.checked = false;
    el.visible.checked = true;
    el.preview.hidden = true;
    el.preview.removeAttribute("src");
    el.fileName.textContent = "PNG / JPG / WEBP — بحد أقصى 5MB";
    el.formTitle.textContent = "إضافة لعبة";
    el.saveBtn.textContent = "حفظ اللعبة";
    state.editing = Object.assign({}, EMPTY_FORM, { options: [] });
    renderWhatsappOptions();
  }

  function startEdit(game) {
    state.editing = {
      id: game.id,
      imageRaw: game.image || "",
      platform: game.platform || "PS4",
      category: game.category || "أخرى",
      order: Number(game.sort_order) || 0,
      featured: !!game.is_featured,
      visible: game.is_visible !== false,
      options: S.whatsappOptions(game).map(function (opt) {
        var phone = "";
        try { phone = new URL(opt.whatsapp).pathname.replace(/^\/+/, ""); } catch (e) { phone = ""; }
        return { label: opt.label, phone: phone };
      }).filter(function (o) { return o.label && o.phone; })
    };
    el.name.value = game.name || "";
    el.platform.value = game.platform || "PS4";
    el.category.value = game.category || "أخرى";
    el.order.value = String(Number(game.sort_order) || 0);
    el.featured.checked = !!game.is_featured;
    el.visible.checked = game.is_visible !== false;
    el.imageInput.value = "";
    el.fileName.textContent = "لو مش هتغيّر الصورة، سيبها زي ما هي";
    el.preview.hidden = false;
    el.preview.src = S.resolveImage(game);
    el.formTitle.textContent = "تعديل لعبة";
    el.saveBtn.textContent = "حفظ التعديلات";
    renderWhatsappOptions();
    el.form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  el.cancelEdit.addEventListener("click", function () {
    resetForm();
    say("");
  });

  el.imageInput.addEventListener("change", function () {
    var file = el.imageInput.files && el.imageInput.files[0];
    el.fileName.textContent = file ? file.name : "PNG / JPG / WEBP — بحد أقصى 5MB";
    if (file) {
      el.preview.hidden = false;
      el.preview.src = URL.createObjectURL(file);
    }
  });

  async function uploadImage(file) {
    if (!file) throw new Error("اختار صورة أولاً.");
    if (!file.type.startsWith("image/")) throw new Error("الملف لازم يكون صورة.");
    if (file.size > 5 * 1024 * 1024) throw new Error("حجم الصورة يجب ألا يتجاوز 5MB.");
    var ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    var path = Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
    var up = await client.storage.from(cfg.IMAGE_BUCKET || "game-images").upload(path, file, { upsert: false, contentType: file.type });
    if (up.error) throw new Error(up.error.message);
    var pub = client.storage.from(cfg.IMAGE_BUCKET || "game-images").getPublicUrl(path);
    return pub.data.publicUrl;
  }

  el.form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (state.busy) return;
    say("");

    var name = el.name.value.trim();
    if (!name) { say("اكتب اسم اللعبة.", true); return; }

    var file = el.imageInput.files && el.imageInput.files[0];
    var editing = state.editing || {};
    if (!file && !editing.imageRaw) { say("اختار صورة اللعبة.", true); return; }

    setBusy(true);
    try {
      var image = editing.imageRaw || "";
      if (file) image = await uploadImage(file);

      var options = (editing.options || []).map(function (opt) {
        return {
          label: opt.label,
          whatsapp: "https://wa.me/" + opt.phone + "?text=" + encodeURIComponent("أريد شراء لعبة " + name)
        };
      });

      var payload = {
        name: name,
        image: image,
        platform: el.platform.value.trim() || "PS4",
        category: el.category.value.trim() || "أخرى",
        whatsapp_options: options,
        sort_order: Number(el.order.value) || 0,
        is_featured: !!el.featured.checked,
        is_visible: !!el.visible.checked
      };

      var res;
      if (editing.id) {
        res = await client.from("games").update(payload).eq("id", editing.id).select();
      } else {
        payload.id = Date.now();
        res = await client.from("games").upsert(payload, { onConflict: "id" }).select();
      }
      if (res.error) throw new Error(res.error.message);

      say(editing.id ? "تم تعديل اللعبة بنجاح ✅" : "تم إضافة اللعبة ورفع الصورة ✅");
      resetForm();
      await loadGames();
    } catch (err) {
      say(err.message, true);
    } finally {
      setBusy(false);
    }
  });

  /* ---------- استيراد الألعاب الأصلية ---------- */
  el.importBtn.addEventListener("click", async function () {
    if (state.busy) return;
    setBusy(true);
    say("");
    try {
      var existing = await S.fetchGames();
      var have = new Set(existing.map(function (g) { return String(g.id); }));
      var missing = S.localList().filter(function (g) { return !have.has(String(g.id)); }).map(function (g) {
        return {
          id: g.id,
          name: g.name,
          image: g.image,
          platform: g.platform,
          category: g.category,
          whatsapp_options: g.whatsapp_options,
          sort_order: g.sort_order || Number(g.id),
          is_featured: !!g.is_featured,
          is_visible: true
        };
      });
      if (missing.length) {
        var res = await client.from("games").upsert(missing, { onConflict: "id" });
        if (res.error) throw new Error(res.error.message);
      }
      say(missing.length ? "تم استيراد " + missing.length + " لعبة جديدة ✅" : "كل الألعاب موجودة بالفعل ✅");
      await loadGames();
    } catch (err) {
      say(err.message, true);
    } finally {
      setBusy(false);
    }
  });

  /* ---------- البداية ---------- */
  async function init() {
    resetForm();
    var session = await client.auth.getSession();
    if (session && session.data && session.data.session) {
      await showDashboard();
    } else {
      showLogin();
    }
  }
  init();
})();

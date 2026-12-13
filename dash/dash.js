/* ============================================================
   dash.js — لوحة تحكم ألعاب Yousef Store
   نفس قاعدة البيانات (جدول games) ونفس الدخول بالإيميل والباسورد.
   تضيف لعبة، تحذف، تغيّر الاسم، ترتّب، تعدّل أرقام واتسابها وصورتها.
   ============================================================ */
(function () {
  var S = window.YousefStore;
  var client = S.client;
  var cfg = S.config || {};

  var state = {
    games: [],
    search: "",
    busy: false,
    editing: null,     // اللعبة اللي بنعدّلها أو null للإضافة
    imageUrl: "",      // الصورة الحالية في المحرّر
    file: null         // صورة جديدة اتختارت من الجهاز
  };

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    loginScreen: $("loginScreen"),
    app: $("app"),
    boot: $("boot"),
    topActs: $("topActs"),
    searchBox: $("searchBox"),
    loginForm: $("loginForm"),
    email: $("email"),
    password: $("password"),
    eye: $("eye"),
    inBtn: $("inBtn"),
    loginErr: $("loginErr"),
    outBtn: $("outBtn"),
    newBtn: $("newBtn"),
    q: $("q"),
    list: $("list"),
    empty: $("empty"),
    count: $("count"),
    stAll: $("stAll"),
    stVis: $("stVis"),
    stFeat: $("stFeat"),
    sheet: $("sheet"),
    sheetTitle: $("sheetTitle"),
    form: $("gameForm"),
    name: $("name"),
    category: $("category"),
    platform: $("platform"),
    order: $("order"),
    imgUrl: $("imgUrl"),
    file: $("file"),
    picImg: $("picImg"),
    picPh: $("picPh"),
    picHint: $("picHint"),
    waRows: $("waRows"),
    addWa: $("addWa"),
    featured: $("featured"),
    visible: $("visible"),
    saveBtn: $("saveBtn"),
    msg: $("msg"),
    toast: $("toast"),
    cats: $("cats")
  };

  /* ---------- أدوات ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  var toastT = null;
  function toast(text, bad) {
    el.toast.hidden = false;
    el.toast.textContent = text;
    el.toast.className = "d-toast" + (bad ? " bad" : "");
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.toast.hidden = true; }, 2600);
  }

  function say(text, kind) {
    el.msg.textContent = text || "";
    el.msg.className = "d-msg" + (kind ? " " + kind : "");
  }

  function setBusy(on) {
    state.busy = on;
    el.saveBtn.disabled = on;
    el.newBtn.disabled = on;
  }

  function digits(s) { return String(s || "").replace(/\D/g, ""); }

  // 01555371568 / +20 155 537 1568 / 201555371568  →  201555371568
  function normPhone(raw) {
    var d = digits(raw);
    if (!d) return "";
    if (d.indexOf("00") === 0) d = d.slice(2);
    if (d.charAt(0) === "0") d = "20" + d.slice(1);
    return d;
  }

  function phoneOf(url) {
    var d = digits(url);
    // الرابط فيه ?text=... بالعربي، فالأرقام اللي في الأول هي الرقم
    var m = String(url || "").match(/wa\.me\/(\d+)/);
    return m ? m[1] : d.slice(0, 15);
  }

  function waLink(phone, name) {
    return "https://wa.me/" + phone + "?text=" + encodeURIComponent("أريد شراء لعبة " + name);
  }

  function optionsOf(game) { return S.whatsappOptions(game) || []; }

  // المسارات في الداتا نسبية لجذر الموقع، والصفحة دي جوه /dash/ فبنتقدم خطوة لفوق
  function imgSrc(game) {
    var u = S.resolveImage(game) || "";
    if (!u) return "";
    if (/^(https?:)?\/\//i.test(u)) return u;
    if (u.charAt(0) === "/") return ".." + u;
    return "../" + u.replace(/^\.\//, "");
  }

  /* ---------- الدخول ---------- */
  function showApp() {
    el.loginScreen.hidden = true;
    el.app.hidden = false;
    el.topActs.hidden = false;
    if (el.searchBox) el.searchBox.hidden = false;
    el.boot.hidden = true;
    load();
  }

  function showLogin() {
    el.loginScreen.hidden = false;
    el.app.hidden = true;
    el.topActs.hidden = true;
    if (el.searchBox) el.searchBox.hidden = true;
    el.boot.hidden = true;
  }

  el.loginForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    el.loginErr.hidden = true;
    el.inBtn.disabled = true;
    el.inBtn.textContent = "جاري التحقق…";
    try {
      var res = await client.auth.signInWithPassword({ email: el.email.value.trim(), password: el.password.value });
      if (res.error) throw new Error(res.error.message);
      showApp();
    } catch (err) {
      el.loginErr.hidden = false;
      el.loginErr.textContent = "⚠️ " + (err.message || "مش قادر أدخل");
    } finally {
      el.inBtn.disabled = false;
      el.inBtn.textContent = "دخول";
    }
  });

  el.eye.addEventListener("click", function () {
    var showing = el.password.type === "text";
    el.password.type = showing ? "password" : "text";
    el.eye.textContent = showing ? "👁️" : "🙈";
  });

  el.outBtn.addEventListener("click", async function () {
    try { await client.auth.signOut(); } catch (e) { }
    showLogin();
  });

  /* ---------- تحميل وعرض ---------- */
  async function load() {
    try {
      state.games = await S.fetchGames();
      render();
    } catch (err) {
      toast("مش قادر أقرأ الألعاب: " + (err.message || ""), true);
    }
  }

  function sorted() { return S.sortGames(state.games); }

  function render() {
    var all = sorted();
    var q = state.search.trim().toLowerCase();
    var rows = all.filter(function (g) { return !q || String(g.name || "").toLowerCase().indexOf(q) >= 0; });

    el.stAll.textContent = all.length;
    el.stVis.textContent = all.filter(function (g) { return g.is_visible !== false; }).length;
    el.stFeat.textContent = all.filter(function (g) { return !!g.is_featured; }).length;
    el.count.textContent = rows.length + " لعبة";
    el.empty.hidden = !!rows.length;

    var cats = {};
    all.forEach(function (g) { if (g.category) cats[g.category] = 1; });
    el.cats.innerHTML = Object.keys(cats).map(function (c) { return '<option value="' + esc(c) + '"></option>'; }).join("");

    el.list.innerHTML = rows.map(function (g) {
      var i = all.indexOf(g);
      var img = imgSrc(g);
      var opts = optionsOf(g);
      var wa = opts.map(function (o) { return (o.label || "") + " · " + phoneOf(o.whatsapp); }).join("  |  ");
      return '<article class="g-card' + (g.is_visible === false ? " off" : "") + '" data-id="' + esc(g.id) + '">' +
        '<div class="g-pic">' +
          (img ? '<img src="' + esc(img) + '" alt="' + esc(g.name) + '" loading="lazy">' : '') +
          '<span class="g-ph">مفيش صورة</span>' +
          '<span class="g-ord">#' + (Number(g.sort_order) || 0) + '</span>' +
          (g.is_featured ? '<span class="g-star">⭐</span>' : '') +
        '</div>' +
        '<div class="g-body">' +
          '<div class="g-name">' + esc(g.name) + '</div>' +
          '<div class="g-chips"><span class="g-chip">' + esc(g.category || "أخرى") + '</span><span class="g-chip pu">' + esc(g.platform || "PS4") + '</span></div>' +
          (wa ? '<div class="g-wa">' + esc(wa) + '</div>' : '') +
        '</div>' +
        '<div class="g-acts">' +
          '<button class="ed" data-act="edit">تعديل</button>' +
          '<button class="mv" data-act="up" title="فوق"' + (i <= 0 ? ' disabled' : '') + '>↑</button>' +
          '<button class="mv" data-act="down" title="تحت"' + (i >= all.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '<button class="eye' + (g.is_visible !== false ? ' on' : '') + '" data-act="vis" title="' + (g.is_visible !== false ? 'إخفاء من الموقع' : 'إظهار على الموقع') + '">👁️</button>' +
          '<button class="del" data-act="del">حذف</button>' +
        '</div>' +
      '</article>';
    }).join("");

    Array.prototype.forEach.call(el.list.querySelectorAll(".g-pic img"), function (im) {
      if (im.complete && im.naturalWidth === 0) { im.style.display = "none"; return; }
      im.addEventListener("error", function () { im.style.display = "none"; });
    });

    Array.prototype.forEach.call(el.list.querySelectorAll("[data-act]"), function (b) {
      b.addEventListener("click", function () {
        var card = b.closest(".g-card");
        var game = byId(card.getAttribute("data-id"));
        if (!game) return;
        var act = b.getAttribute("data-act");
        if (act === "edit") openEditor(game);
        else if (act === "del") removeGame(game);
        else if (act === "up") move(game, -1);
        else if (act === "down") move(game, 1);
        else if (act === "vis") toggleVisible(game);
      });
    });
  }

  function byId(id) {
    return state.games.filter(function (g) { return String(g.id) === String(id); })[0] || null;
  }

  el.q.addEventListener("input", function () { state.search = el.q.value; render(); });

  /* ---------- ترتيب ---------- */
  async function move(game, dir) {
    if (state.busy) return;
    var all = sorted();
    var i = all.indexOf(game);
    var j = i + dir;
    if (i < 0 || j < 0 || j >= all.length) return;
    var other = all[j];
    var a = Number(game.sort_order) || 0;
    var b = Number(other.sort_order) || 0;
    if (a === b) { a = i + 1; b = j + 1; }
    setBusy(true);
    try {
      var r1 = await client.from("games").update({ sort_order: b }).eq("id", game.id).select();
      if (r1.error) throw new Error(r1.error.message);
      var r2 = await client.from("games").update({ sort_order: a }).eq("id", other.id).select();
      if (r2.error) throw new Error(r2.error.message);
      await load();
      toast("اتغيّر الترتيب ✅");
    } catch (err) {
      toast("الترتيب مش اتحفظ: " + (err.message || ""), true);
    } finally {
      setBusy(false);
    }
  }

  /* ---------- إظهار/إخفاء ---------- */
  async function toggleVisible(game) {
    if (state.busy) return;
    setBusy(true);
    try {
      var res = await client.from("games").update({ is_visible: game.is_visible === false }).eq("id", game.id).select();
      if (res.error) throw new Error(res.error.message);
      await load();
      toast(game.is_visible === false ? "اللعبة ظاهرة تاني ✅" : "اللعبة اتخفت من الموقع ✅");
    } catch (err) {
      toast("مش قادر أغيّر الحالة: " + (err.message || ""), true);
    } finally {
      setBusy(false);
    }
  }

  /* ---------- حذف ---------- */
  async function removeGame(game) {
    if (state.busy) return;
    if (!window.confirm("تحذف «" + (game.name || "") + "» من الموقع خالص؟")) return;
    setBusy(true);
    try {
      var res = await client.from("games").delete().eq("id", game.id);
      if (res.error) throw new Error(res.error.message);
      await load();
      toast("اتحذفت ✅");
    } catch (err) {
      toast("مش قادر أحذف: " + (err.message || ""), true);
    } finally {
      setBusy(false);
    }
  }

  /* ---------- المحرّر ---------- */
  function waRow(label, phone) {
    var row = document.createElement("div");
    row.className = "d-wa-row";
    row.innerHTML = '<input class="lb" placeholder="الاسم (يوسف)" value="' + esc(label || "") + '">' +
      '<input class="ph" placeholder="201555371568" inputmode="tel" value="' + esc(phone || "") + '">' +
      '<button class="rm" type="button" title="شيل">×</button>';
    row.querySelector(".rm").addEventListener("click", function () { row.remove(); });
    el.waRows.appendChild(row);
    return row;
  }

  el.addWa.addEventListener("click", function () { waRow("", "").querySelector(".ph").focus(); });

  function setPic(url) {
    state.imageUrl = url || "";
    if (url) {
      el.picImg.hidden = false;
      el.picImg.src = url;
      el.picPh.hidden = true;
    } else {
      el.picImg.hidden = true;
      el.picImg.removeAttribute("src");
      el.picPh.hidden = false;
    }
  }

  el.imgUrl.addEventListener("input", function () { setPic(el.imgUrl.value.trim()); });

  el.file.addEventListener("change", function () {
    var f = el.file.files && el.file.files[0];
    state.file = f || null;
    el.picHint.textContent = f ? f.name : "PNG / JPG / WEBP — حتى 5MB";
    if (f) setPic(URL.createObjectURL(f));
  });

  function openEditor(game) {
    state.editing = game || null;
    state.file = null;
    el.file.value = "";
    say("");
    el.picHint.textContent = "PNG / JPG / WEBP — حتى 5MB";
    el.sheetTitle.textContent = game ? "تعديل اللعبة" : "لعبة جديدة";
    el.name.value = game ? (game.name || "") : "";
    el.category.value = game ? (game.category || "") : "أكشن";
    el.platform.value = game ? (game.platform || "PS4") : "PS4";
    el.order.value = String(game ? (Number(game.sort_order) || 0) : nextOrder());
    el.featured.checked = game ? !!game.is_featured : false;
    el.visible.checked = game ? game.is_visible !== false : true;

    var url = game ? imgSrc(game) : "";
    el.imgUrl.value = game ? (game.image || "") : "";
    setPic(url);

    el.waRows.innerHTML = "";
    var opts = game ? optionsOf(game) : [];
    if (opts.length) {
      opts.forEach(function (o) { waRow(o.label || "", phoneOf(o.whatsapp)); });
    } else {
      var names = Object.keys(cfg.WHATSAPP || {});
      names.forEach(function (n) { waRow(n, cfg.WHATSAPP[n]); });
    }

    el.sheet.hidden = false;
    document.body.style.overflow = "hidden";
    el.name.focus();
  }

  function closeEditor() {
    el.sheet.hidden = true;
    state.editing = null;
    state.file = null;
    document.body.style.overflow = "";
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-close]"), function (b) {
    b.addEventListener("click", closeEditor);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !el.sheet.hidden) closeEditor(); });

  el.newBtn.addEventListener("click", function () { openEditor(null); });

  function nextOrder() {
    var max = 0;
    state.games.forEach(function (g) { max = Math.max(max, Number(g.sort_order) || 0); });
    return max + 1;
  }

  async function uploadImage(file) {
    if (!file.type || file.type.indexOf("image/") !== 0) throw new Error("الملف لازم يكون صورة.");
    if (file.size > 5 * 1024 * 1024) throw new Error("حجم الصورة أكبر من 5MB.");
    var ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    var path = Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
    var up = await client.storage.from(cfg.IMAGE_BUCKET || "game-images").upload(path, file, { upsert: false, contentType: file.type });
    if (up.error) throw new Error(up.error.message);
    return client.storage.from(cfg.IMAGE_BUCKET || "game-images").getPublicUrl(path).data.publicUrl;
  }

  el.form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (state.busy) return;
    say("");

    var name = el.name.value.trim();
    if (!name) { say("اكتب اسم اللعبة.", "bad"); return; }

    var editing = state.editing;
    if (!state.file && !state.imageUrl.trim()) { say("حط صورة للعبة (ارفعها أو الصق رابطها).", "bad"); return; }

    var options = [];
    Array.prototype.forEach.call(el.waRows.querySelectorAll(".d-wa-row"), function (row) {
      var label = row.querySelector(".lb").value.trim();
      var phone = normPhone(row.querySelector(".ph").value);
      if (!phone) return;
      options.push({ label: label || "واتساب", whatsapp: waLink(phone, name) });
    });
    if (!options.length) { say("ضيف رقم واتساب واحد على الأقل.", "bad"); return; }

    setBusy(true);
    try {
      var image = state.imageUrl.trim();
      if (state.file) image = await uploadImage(state.file);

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
      if (editing) {
        res = await client.from("games").update(payload).eq("id", editing.id).select();
      } else {
        payload.id = Date.now();
        res = await client.from("games").upsert(payload, { onConflict: "id" }).select();
      }
      if (res.error) throw new Error(res.error.message);

      closeEditor();
      await load();
      toast(editing ? "اتعدّلت ✅" : "اتضافت ✅");
    } catch (err) {
      say(err.message || "مش قادر أحفظ.", "bad");
    } finally {
      setBusy(false);
    }
  });

  /* ---------- البداية ---------- */
  (async function init() {
    try {
      var s = await client.auth.getSession();
      if (s && s.data && s.data.session) showApp();
      else showLogin();
    } catch (e) {
      showLogin();
    }
  })();
})();

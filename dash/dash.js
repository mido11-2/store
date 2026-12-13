/* ============================================================
   dash.js — لوحة تحكم ألعاب Yousef Store (نسخة كثيفة)
   نفس قاعدة البيانات (جدول games) ونفس الدخول بالإيميل والباسورد.
   إضافة لعبة، تعديل، حذف، ترتيب، إظهار/إخفاء، أرقام واتساب وصورة.
   ============================================================ */
(function () {
  var S = window.YousefStore;
  var client = S.client;
  var cfg = S.config || {};

  var state = {
    games: [],
    search: "",
    busy: false,
    editing: null,   // اللعبة اللي بنعدّلها أو null للإضافة
    imageUrl: "",    // رابط الصورة الحالي في الفورم
    file: null
  };

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    loginScreen: $("loginScreen"), app: $("app"), boot: $("boot"), topActs: $("topActs"),
    loginForm: $("loginForm"), email: $("email"), password: $("password"), eye: $("eye"),
    inBtn: $("inBtn"), loginErr: $("loginErr"), outBtn: $("outBtn"), newBtn: $("newBtn"),
    q: $("q"), rows: $("rows"), empty: $("empty"), count: $("count"),
    stAll: $("stAll"), stVis: $("stVis"), stFeat: $("stFeat"),
    form: $("gameForm"), sheetTitle: $("sheetTitle"), edClose: $("edClose"), edCancel: $("edCancel"),
    name: $("name"), category: $("category"), platform: $("platform"), order: $("order"),
    imgUrl: $("imgUrl"), file: $("file"), picImg: $("picImg"), picPh: $("picPh"), picHint: $("picHint"),
    waRows: $("waRows"), addWa: $("addWa"), featured: $("featured"), visible: $("visible"),
    saveBtn: $("saveBtn"), msg: $("msg"), toast: $("toast"), cats: $("cats")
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

  // 01555371568 / +20 155 537 1568 → 201555371568
  function normPhone(raw) {
    var d = digits(raw);
    if (!d) return "";
    if (d.indexOf("00") === 0) d = d.slice(2);
    if (d.charAt(0) === "0") d = "20" + d.slice(1);
    return d;
  }

  function phoneOf(url) {
    var m = String(url || "").match(/wa\.me\/(\d+)/);
    return m ? m[1] : digits(url).slice(0, 15);
  }

  function waLink(phone, name) {
    return "https://wa.me/" + phone + "?text=" + encodeURIComponent("أريد شراء لعبة " + name);
  }

  function optionsOf(game) { return S.whatsappOptions(game) || []; }

  // مسارات الداتا نسبية لجذر الموقع، والصفحة جوه /dash/ فبنطلع خطوة لفوق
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
    el.boot.hidden = true;
    load();
  }

  function showLogin() {
    el.loginScreen.hidden = false;
    el.app.hidden = true;
    el.topActs.hidden = true;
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

  /* ---------- تحميل ---------- */
  async function load() {
    try {
      state.games = await S.fetchGames();
      render();
    } catch (err) {
      toast("مش قادر أقرأ الألعاب: " + (err.message || ""), true);
    }
  }

  function sorted() { return S.sortGames(state.games); }
  function byId(id) { return state.games.filter(function (g) { return String(g.id) === String(id); })[0] || null; }

  /* ---------- الجدول ---------- */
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

    el.rows.innerHTML = rows.map(function (g) {
      var i = all.indexOf(g);
      var img = imgSrc(g);
      var opts = optionsOf(g);
      var wa = opts.map(function (o) { return (o.label || "") + " " + phoneOf(o.whatsapp); }).join(" · ");
      var vis = g.is_visible !== false;
      return '<tr data-id="' + esc(g.id) + '" class="' + (vis ? "" : "off") + '">' +
        '<td class="c-pic">' +
          (img ? '<img class="d-thumb" src="' + esc(img) + '" alt="" loading="lazy">' : '<span class="d-thumb-ph">مفيش</span>') +
        '</td>' +
        '<td><div class="d-name" title="' + esc(g.name) + '">' + esc(g.name) + '</div></td>' +
        '<td class="c-plat d-plat">' + esc(g.platform || "PS4") + '</td>' +
        '<td class="c-cat d-cat"><span>' + esc(g.category || "أخرى") + '</span></td>' +
        '<td class="c-ord"><span class="d-ord-n">#' + (Number(g.sort_order) || 0) + '</span></td>' +
        '<td class="c-wa d-wa-cell">' + esc(wa || "—") + '</td>' +
        '<td class="c-act"><div class="d-acts">' +
          '<button class="ed" data-act="edit">تعديل</button>' +
          '<button class="mv" data-act="up" title="فوق"' + (i <= 0 ? " disabled" : "") + '>↑</button>' +
          '<button class="mv" data-act="down" title="تحت"' + (i >= all.length - 1 ? " disabled" : "") + '>↓</button>' +
          '<button class="eye' + (vis ? " on" : "") + '" data-act="vis" title="' + (vis ? "إخفاء من الموقع" : "إظهار على الموقع") + '">👁️</button>' +
          '<button class="del" data-act="del">حذف</button>' +
        '</div></td>' +
      '</tr>';
    }).join("");

    Array.prototype.forEach.call(el.rows.querySelectorAll(".d-thumb"), function (im) {
      im.addEventListener("error", function () {
        var ph = document.createElement("span");
        ph.className = "d-thumb-ph";
        ph.textContent = "مفيش";
        im.replaceWith(ph);
      });
    });

    Array.prototype.forEach.call(el.rows.querySelectorAll("[data-act]"), function (b) {
      b.addEventListener("click", function () {
        var tr = b.closest("tr");
        var game = byId(tr.getAttribute("data-id"));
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
      toast("مش أقدر أحذف: " + (err.message || ""), true);
    } finally {
      setBusy(false);
    }
  }

  /* ---------- الفورم ---------- */
  function waRow(label, phone) {
    var row = document.createElement("div");
    row.className = "ed-wa-row";
    row.innerHTML = '<input class="lb" placeholder="الاسم" value="' + esc(label || "") + '">' +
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
    el.picHint.textContent = f ? f.name : "PNG / JPG / WEBP — 5MB";
    if (f) setPic(URL.createObjectURL(f));
  });

  function nextOrder() {
    var max = 0;
    state.games.forEach(function (g) { max = Math.max(max, Number(g.sort_order) || 0); });
    return max + 1;
  }

  function openEditor(game) {
    state.editing = game || null;
    state.file = null;
    el.file.value = "";
    say("");
    el.picHint.textContent = "PNG / JPG / WEBP — 5MB";
    el.sheetTitle.textContent = game ? "تعديل: " + (game.name || "") : "لعبة جديدة";
    el.name.value = game ? (game.name || "") : "";
    el.category.value = game ? (game.category || "") : "أكشن";
    el.platform.value = game ? (game.platform || "PS4") : "PS4";
    el.order.value = String(game ? (Number(game.sort_order) || 0) : nextOrder());
    el.featured.checked = game ? !!game.is_featured : false;
    el.visible.checked = game ? game.is_visible !== false : true;
    el.imgUrl.value = game ? (game.image || "") : "";
    setPic(game ? imgSrc(game) : "");

    el.waRows.innerHTML = "";
    var opts = game ? optionsOf(game) : [];
    if (opts.length) {
      opts.forEach(function (o) { waRow(o.label || "", phoneOf(o.whatsapp)); });
    } else {
      Object.keys(cfg.WHATSAPP || {}).forEach(function (n) { waRow(n, cfg.WHATSAPP[n]); });
    }

    el.form.hidden = false;
    el.form.scrollIntoView({ behavior: "smooth", block: "nearest" });
    el.name.focus();
  }

  function closeEditor() {
    el.form.hidden = true;
    state.editing = null;
    state.file = null;
    say("");
  }

  el.edClose.addEventListener("click", closeEditor);
  el.edCancel.addEventListener("click", closeEditor);
  el.newBtn.addEventListener("click", function () { openEditor(null); });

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
    Array.prototype.forEach.call(el.waRows.querySelectorAll(".ed-wa-row"), function (row) {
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

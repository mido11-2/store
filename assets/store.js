/* ============================================================
   store.js — كل الكلام المشترك بين صفحة الألعاب وصفحة الإدارة
   (الاتصال بـ Supabase + قراءة الألعاب + حل مسار الصورة)
   ============================================================ */
(function () {
  var cfg = window.YOUSEF_CONFIG || {};
  var localGames = window.YOUSEF_LOCAL_GAMES || [];

  var client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY);

  // فهرسة الألعاب الأصلية بالـ id وبالاسم، عشان نلاقي الصورة البديلة بسرعة
  var localById = new Map();
  var localByName = new Map();
  localGames.forEach(function (g) {
    localById.set(String(g.id), g);
    if (g.name) localByName.set(String(g.name).trim().toLowerCase(), g);
  });

  /* بعض الألعاب القديمة في قاعدة البيانات مسار صورتها مكسور
     (زي /src/assets/games/fc26.png) — هنا بنستبدله بصورة اللعبة
     الأصلية المرفوعة مع الموقع. لو الصورة رابط كامل بنسيبها زي ما هي. */
  function resolveImage(game) {
    var raw = (game && game.image) || "";
    if (/^https?:\/\//i.test(raw)) return raw;
    var local = localById.get(String(game.id)) || localByName.get(String(game.name || "").trim().toLowerCase());
    if (local && local.image) return local.image;
    return raw.replace(/^\/+/, ""); // مسار نسبي سليم (مش بيبدأ بـ /)
  }

  /* whatsapp_options جاية من قاعدة البيانات، whatsappOptions في القائمة الأصلية */
  function whatsappOptions(game) {
    return (game && (game.whatsapp_options || game.whatsappOptions)) || [];
  }

  function normalize(game) {
    return {
      id: game.id,
      name: game.name || "",
      image: resolveImage(game),
      platform: game.platform || "PS4",
      category: game.category || "أخرى",
      sort_order: Number(game.sort_order) || 0,
      is_featured: !!game.is_featured,
      is_visible: game.is_visible !== false,
      whatsapp_options: whatsappOptions(game)
    };
  }

  function sortGames(list) {
    return list.slice().sort(function (a, b) {
      return (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0) ||
        String(a.name || "").localeCompare(String(b.name || ""));
    });
  }

  // قراءة الألعاب من جدول games
  async function fetchGames() {
    var res = await client.from("games").select("*").order("sort_order", { ascending: true }).order("name", { ascending: true });
    if (res.error) throw new Error(res.error.message);
    return res.data || [];
  }

  // نفس الحاجة بس مع تطبيع البيانات (المستخدمة في العرض)
  async function fetchStorefront() {
    var rows = await fetchGames();
    return sortGames(rows.map(normalize)).filter(function (g) { return g.is_visible !== false; });
  }

  // كل الألعاب الأصلية (تُستخدم لو قاعدة البيانات مش متاحة، وفي زر الاستيراد)
  function localList() {
    return localGames.map(normalize);
  }

  window.YousefStore = {
    client: client,
    config: cfg,
    fetchGames: fetchGames,
    fetchStorefront: fetchStorefront,
    normalize: normalize,
    sortGames: sortGames,
    resolveImage: resolveImage,
    whatsappOptions: whatsappOptions,
    localList: localList
  };
})();

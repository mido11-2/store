/* الورشة — YOUSEF STORE
   كل البيانات محفوظة في المتصفح على الجهاز نفسه. مفيش سيرفر ومفيش حساب. */
'use strict';

var KEY = 'ys_workshop_v2';
var STATUSES = [
  { k: 'فحص',   cls: 'check', label: 'قيد الفحص' },
  { k: 'إصلاح', cls: 'fix',   label: 'في الإصلاح' },
  { k: 'جاهز',  cls: 'ready', label: 'جاهز للتسليم' },
  { k: 'تسليم', cls: 'done',  label: 'تم التسليم' }
];

var DEFAULT_PRICES = [
  { id: 'p1',  name: 'طقم جلد كامل (أنالوجات + R2/L2)', cat: 'جلود',    price: 60 },
  { id: 'p2',  name: 'جلدة أنالوج واحدة',                cat: 'جلود',    price: 20 },
  { id: 'p3',  name: 'ورقة بوردة (Flex)',                cat: 'بوردات',  price: 90 },
  { id: 'p4',  name: 'أنالوج كامل (وحدة)',               cat: 'بوردات',  price: 120 },
  { id: 'p5',  name: 'تريجر R2 / L2',                    cat: 'بوردات',  price: 60 },
  { id: 'p6',  name: 'سوكتة شحن',                        cat: 'بوردات',  price: 80 },
  { id: 'p7',  name: 'بطارية',                            cat: 'بوردات',  price: 110 },
  { id: 'p8',  name: 'لمبة لايت بار',                    cat: 'إضاءة',   price: 45 },
  { id: 'p9',  name: 'سبيكر / سماعة',                    cat: 'صوت',     price: 55 },
  { id: 'p10', name: 'تنظيف + صيانة (مصنعية)',           cat: 'مصنعية',  price: 50 },
  { id: 'p11', name: 'تغيير بوليجون',                    cat: 'مصنعية',  price: 40 },
  { id: 'p12', name: 'كابل USB',                          cat: 'أخرى',    price: 35 }
];

var state = null;

/* ---------- helpers ---------- */
function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6); }
function money(n) { n = Math.round((+n || 0) * 100) / 100; return n.toLocaleString('en-US'); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
function $ (sel, root) { return (root || document).querySelector(sel); }
function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function padTotal(p) {
  var parts = (p.parts || []).reduce(function (a, x) { return a + (+x.price || 0) * (+x.qty || 0); }, 0);
  return parts + (+p.labour || 0);
}
function custTotal(c) { return (c.pads || []).reduce(function (a, p) { return a + padTotal(p); }, 0); }
function statusOf(k) { for (var i = 0; i < STATUSES.length; i++) if (STATUSES[i].k === k) return STATUSES[i]; return STATUSES[0]; }
function chip(k) { var s = statusOf(k); return '<span class="chip ' + s.cls + '"><i></i>' + s.label + '</span>'; }
function dstr(ts) {
  var d = new Date(ts || Date.now());
  var months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
}
function dstrShort(ts) {
  var d = new Date(ts || Date.now());
  return d.getDate() + '/' + (d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2);
}
function toast(msg, err) {
  var t = $('#toast'); t.textContent = msg; t.className = 'toast on' + (err ? ' err' : '');
  clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = 'toast'; }, 1900);
}

/* ---------- storage ---------- */
function blank() {
  return { v: 2, prices: DEFAULT_PRICES.slice(), customers: [], meta: { created: Date.now(), updated: Date.now(), exported: 0 } };
}
function load() {
  try {
    var raw = localStorage.getItem(KEY);
    if (!raw) { state = blank(); save(); return; }
    var o = JSON.parse(raw);
    if (!o || !o.customers) { state = blank(); save(); return; }
    state = o;
    if (!state.prices || !state.prices.length) state.prices = DEFAULT_PRICES.slice();
    if (!state.meta) state.meta = { created: Date.now(), updated: Date.now(), exported: 0 };
    state.customers.forEach(function (c) { c.pads = c.pads || []; });
  } catch (e) {
    state = blank();
  }
}
function save() {
  state.meta.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { toast('مش قادر أحفظ — مساحة المتصفح مليانة', true); }
  paintHeader();
}

/* ---------- header / nav ---------- */
function paintHeader() {
  var open = 0, ready = 0, moneyMonth = 0, now = new Date(), m0 = now.getMonth(), y0 = now.getFullYear();
  state.customers.forEach(function (c) {
    c.pads.forEach(function (p) {
      if (p.status === 'جاهز') ready++;
      else if (p.status !== 'تسليم') open++;
      var d = new Date(p.updated || p.created || 0);
      if (d.getMonth() === m0 && d.getFullYear() === y0) moneyMonth += padTotal(p);
    });
  });
  $('#s-open').textContent = open;
  $('#s-ready').textContent = ready;
  $('#s-money').textContent = money(moneyMonth);
  $('#n-cust').textContent = state.customers.length;
  $('#n-price').textContent = state.prices.length;
  var route = (location.hash || '#/customers').replace('#/', '').split('/')[0];
  $$('#nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-r') === route); });
}

/* ---------- router ---------- */
function route() {
  var h = (location.hash || '#/customers').slice(2).split('/');
  var view = h[0] || 'customers';
  if (view === 'customer' && h[1]) return viewCustomer(h[1]);
  if (view === 'prices') return viewPrices();
  return viewCustomers();
}
window.addEventListener('hashchange', function () { closeModal(); route(); paintHeader(); });

/* ---------- customers list ---------- */
var searchQ = '';
function viewCustomers() {
  var v = $('#view');
  v.innerHTML =
    '<div class="toolbar">' +
      '<div class="search"><span class="ic"></span><input id="q" placeholder="دوّر بالاسم أو الموبايل أو السيريال…" value="' + esc(searchQ) + '"></div>' +
      '<button class="btn pri" id="btn-newcust">+ عميل جديد</button>' +
    '</div>' +
    '<section class="panel" style="flex:1">' +
      '<div class="ph"><h2>العملاء</h2><span class="tag" id="cnt"></span><span class="sp"></span>' +
        '<button class="btn sm ghost" id="btn-exp2">تصدير نسخة</button></div>' +
      '<div class="scroll"><table id="tbl"><thead><tr>' +
        '<th>العميل</th><th>الموبايل</th><th>دراعات</th><th>شغال</th><th>الإجمالي</th><th>آخر حركة</th><th></th>' +
      '</tr></thead><tbody id="tb"></tbody></table></div>' +
    '</section>';

  $('#q').addEventListener('input', function (e) { searchQ = e.target.value; paintRows(); });
  $('#btn-newcust').addEventListener('click', function () { openCustomer(null); });
  $('#btn-exp2').addEventListener('click', exportBackup);
  paintRows();
}

function matches(c, q) {
  if (!q) return true;
  q = q.trim().toLowerCase();
  if (!q) return true;
  if ((c.name || '').toLowerCase().indexOf(q) >= 0) return true;
  if ((c.phone || '').indexOf(q) >= 0) return true;
  return (c.pads || []).some(function (p) {
    return [p.type, p.serial, p.fault, p.label, p.notes].some(function (x) { return String(x || '').toLowerCase().indexOf(q) >= 0; });
  });
}

function paintRows() {
  var tb = $('#tb'); if (!tb) return;
  var list = state.customers.filter(function (c) { return matches(c, searchQ); })
    .sort(function (a, b) { return (b.updated || b.created || 0) - (a.updated || a.created || 0); });
  $('#cnt').textContent = list.length + ' من ' + state.customers.length;
  if (!list.length) {
    tb.innerHTML = '<tr><td colspan="7"><div class="empty"><b>' + (state.customers.length ? 'مفيش نتايج للبحث ده' : 'لسه مفيش عملاء') + '</b>' +
      (state.customers.length ? 'جرّب اسم تاني أو امسح البحث.' : 'دوس «+ عميل جديد» وابدأ تسجّل أول ذراع.') + '</div></td></tr>';
    return;
  }
  tb.innerHTML = list.map(function (c) {
    var open = c.pads.filter(function (p) { return p.status === 'فحص' || p.status === 'إصلاح'; }).length;
    return '<tr data-id="' + c.id + '">' +
      '<td><b>' + esc(c.name) + '</b></td>' +
      '<td class="n" style="direction:ltr;text-align:right">' + esc(c.phone || '—') + '</td>' +
      '<td class="n">' + c.pads.length + '</td>' +
      '<td class="n">' + (open ? '<span style="color:#ffb020">' + open + '</span>' : '<span class="mut">0</span>') + '</td>' +
      '<td class="n">' + money(custTotal(c)) + ' <span style="font-size:11px;color:#8f9bc4">ج.م</span></td>' +
      '<td class="mut">' + dstrShort(c.updated || c.created) + '</td>' +
      '<td class="right"><button class="btn sm ghost" data-open="' + c.id + '">افتح</button></td>' +
    '</tr>';
  }).join('');
  $$('#tb tr[data-id]').forEach(function (tr) {
    tr.addEventListener('click', function () { location.hash = '#/customer/' + tr.getAttribute('data-id'); });
  });
}

/* ---------- one customer ---------- */
function viewCustomer(id) {
  var c = state.customers.filter(function (x) { return x.id === id; })[0];
  if (!c) { location.hash = '#/customers'; return; }
  var v = $('#view');
  var open = c.pads.filter(function (p) { return p.status === 'فحص' || p.status === 'إصلاح'; }).length;
  v.innerHTML =
    '<section class="panel" style="flex:1">' +
      '<div class="chead">' +
        '<button class="btn sm ghost" id="btn-back">→ العملاء</button>' +
        '<div class="nm"><b>' + esc(c.name) + '</b><span>' + esc(c.phone || 'مفيش رقم') + '</span></div>' +
        '<button class="btn sm ghost" id="btn-editcust">تعديل البيانات</button>' +
        '<div class="tot"><b>' + money(custTotal(c)) + '</b><span>إجمالي ' + c.pads.length + ' ذراع · ' + open + ' شغال</span></div>' +
      '</div>' +
      '<div class="ph" style="padding-top:0"><h2>دراعات العميل</h2><span class="tag">' + c.pads.length + '</span><span class="sp"></span>' +
        '<button class="btn pri sm" id="btn-newpad">+ ذراع جديد</button></div>' +
      '<div class="scroll" style="padding-bottom:12px">' +
        (c.pads.length ? '<div class="pads">' + c.pads.map(padCard).join('') + '</div>'
          : '<div class="empty"><b>مفيش دراعات للعميل ده</b>دوس «+ ذراع جديد» وسجّل أول ذراع.</div>') +
      '</div>' +
    '</section>';

  $('#btn-back').addEventListener('click', function () { location.hash = '#/customers'; });
  $('#btn-editcust').addEventListener('click', function () { openCustomer(c); });
  $('#btn-newpad').addEventListener('click', function () { openPad(c.id, null); });
  $$('.pcard').forEach(function (el) {
    el.addEventListener('click', function () { openPad(c.id, el.getAttribute('data-pad')); });
  });
}

function padCard(p) {
  var n = (p.parts || []).length;
  return '<div class="pcard" data-pad="' + p.id + '">' +
    '<div class="t"><b>' + esc(p.type || 'ذراع') + '</b>' + chip(p.status) + '</div>' +
    '<div class="s">' + esc(p.serial || 'بدون سيريال') + '</div>' +
    '<div class="f">' + esc(p.fault || 'مفيش عطل متسجل') + '</div>' +
    '<div class="b"><span class="p">' + money(padTotal(p)) + '<i>ج.م</i></span>' +
      '<span style="font-size:11.5px;color:#8f9bc4">' + (n ? n + ' قطعة' : 'مفيش قطع') + '</span>' +
      '<span class="d">' + dstrShort(p.updated || p.created) + '</span></div>' +
  '</div>';
}

/* ---------- customer editor ---------- */
function openCustomer(c) {
  var isNew = !c;
  var data = c || { id: uid('c'), name: '', phone: '', note: '', created: Date.now(), pads: [] };
  showModal(
    '<div class="mh"><b>' + (isNew ? 'عميل جديد' : 'تعديل بيانات العميل') + '</b><span class="sp" style="flex:1"></span>' +
      '<button class="btn sm ghost" data-close="1">إغلاق</button></div>' +
    '<div class="mb" style="grid-template-columns:1fr">' +
      '<div>' +
        '<div class="row2">' +
          '<div class="field"><label>اسم العميل</label><input id="c-name" value="' + esc(data.name) + '" placeholder="مثال: أحمد سيد"></div>' +
          '<div class="field"><label>الموبايل</label><input id="c-phone" value="' + esc(data.phone) + '" placeholder="01xxxxxxxxx" inputmode="tel"></div>' +
        '</div>' +
        '<div class="field"><label>ملاحظة عن العميل (اختياري)</label><input id="c-note" value="' + esc(data.note) + '" placeholder="مثال: بيجيب دراعات كتير — بيحب يتصل قبل ما ييجي"></div>' +
        (isNew ? '' : '<div class="pnote" style="padding:0">الدراعات المسجلة: ' + data.pads.length + ' · إجمالي ' + money(custTotal(data)) + ' ج.م</div>') +
      '</div>' +
    '</div>' +
    '<div class="mf">' +
      (isNew ? '' : '<button class="btn danger sm" id="c-del">حذف العميل وكل دراعاته</button>') +
      '<span style="flex:1"></span>' +
      '<button class="btn ghost" data-close="1">إلغاء</button>' +
      '<button class="btn pri" id="c-save">حفظ</button>' +
    '</div>'
  );

  $('#c-save').addEventListener('click', function () {
    var name = $('#c-name').value.trim();
    if (!name) { toast('اكتب اسم العميل', true); $('#c-name').focus(); return; }
    data.name = name;
    data.phone = $('#c-phone').value.trim();
    data.note = $('#c-note').value.trim();
    data.updated = Date.now();
    if (isNew) { state.customers.unshift(data); }
    save(); closeModal(); paintHeader();
    if (isNew) location.hash = '#/customer/' + data.id;
    else route();
    toast(isNew ? 'العميل اتضاف — ضيف دراعاته دلوقتي' : 'البيانات اتحدثت');
  });

  if (!isNew) $('#c-del').addEventListener('click', function () {
    if (!confirm('تحذف «' + data.name + '» وكل دراعاته؟ مفيش رجوع.')) return;
    state.customers = state.customers.filter(function (x) { return x.id !== data.id; });
    save(); closeModal(); location.hash = '#/customers'; paintHeader(); route();
    toast('العميل اتحذف');
  });
}

/* ---------- pad editor ---------- */
var editing = null;

function openPad(custId, padId) {
  var c = state.customers.filter(function (x) { return x.id === custId; })[0];
  if (!c) return;
  var isNew = !padId;
  var p = isNew
    ? { id: uid('p'), type: 'DualShock 4', serial: '', fault: '', status: 'فحص', labour: 0, parts: [], notes: '', created: Date.now(), updated: Date.now() }
    : c.pads.filter(function (x) { return x.id === padId; })[0];
  if (!p) return;
  editing = { custId: c.id, pad: JSON.parse(JSON.stringify(p)), isNew: isNew };
  paintPadModal();
}

function paintPadModal() {
  var st = editing, p = st.pad;
  var partsHtml = (p.parts || []).map(function (x, i) {
    var ov = (+x.price !== +x.list);
    return '<div class="pr" data-i="' + i + '">' +
      '<span>' + esc(x.name) + (ov ? ' <span class="chip ov" style="height:18px;font-size:10.5px;padding:0 6px">معدّل</span>' : '') + '</span>' +
      '<input type="number" min="1" step="1" value="' + (+x.qty || 1) + '" data-f="qty">' +
      '<input type="number" min="0" step="5" value="' + (+x.price || 0) + '" data-f="price" class="' + (ov ? 'ov' : '') + '">' +
      '<span class="n" style="text-align:left;font-weight:800">' + money((+x.price || 0) * (+x.qty || 1)) + '</span>' +
      '<button class="x" data-del="' + i + '">×</button>' +
    '</div>';
  }).join('');

  var body =
    '<div class="mh"><b>' + (st.isNew ? 'ذراع جديد' : 'تعديل الذراع') + '</b>' +
      '<span style="font-size:13px;color:#8f9bc4">· ' + esc(custName(st.custId)) + '</span>' +
      '<span style="flex:1"></span>' +
      '<span style="font-size:12.5px;color:#8f9bc4">' + (st.isNew ? '' : 'آخر تعديل ' + dstr(p.updated)) + '</span>' +
      '<button class="btn sm ghost" data-close="1">إغلاق</button></div>' +
    '<div class="mb">' +
      '<div>' +
        '<div class="row3">' +
          '<div class="field"><label>نوع الذراع</label>' +
            '<select id="p-type">' + ['DualShock 4', 'DualSense', 'DualShock 3', 'أخرى'].map(function (t) {
              return '<option' + (p.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>السيريال / رقم مميز</label><input id="p-serial" value="' + esc(p.serial) + '" placeholder="SN 4C-9E21"></div>' +
          '<div class="field"><label>مصنعية الذراع ده (ج.م)</label><input id="p-labour" type="number" min="0" step="10" value="' + (+p.labour || 0) + '"></div>' +
        '</div>' +
        '<div class="field"><label>العطل زي ما قال العميل</label><textarea id="p-fault" style="min-height:56px">' + esc(p.fault) + '</textarea></div>' +
        '<div class="field"><label>الحالة</label><div class="steps" id="p-status">' +
          STATUSES.map(function (s) {
            return '<button class="step ' + (p.status === s.k ? 'on ' + s.cls : '') + '" data-st="' + s.k + '">' + s.label + '</button>';
          }).join('') + '</div></div>' +

        '<div class="field" style="margin-bottom:6px"><label>القطع المستبدلة — بتتسحب من قايمة الأسعار</label>' +
          '<div class="parts">' +
            '<div class="pr h"><span>القطعة</span><span style="text-align:center">العدد</span><span style="text-align:center">سعر القطعة</span><span style="text-align:left">الإجمالي</span><span></span></div>' +
            (partsHtml || '<div class="pr"><span style="grid-column:1/-1;color:#8f9bc4;font-size:13px">مفيش قطع لسه — اختار من تحت</span></div>') +
          '</div>' +
          '<div class="search" style="margin-top:8px;height:34px"><span class="ic"></span>' +
            '<input id="pick-q" placeholder="دوّر على القطعة في قايمة الأسعار…"></div>' +
          '<div class="picker" id="picker"></div>' +
        '</div>' +
      '</div>' +

      '<div>' +
        '<div class="field"><label>ملاحظات فنية (تتسجل مع الذراع)</label>' +
          '<textarea id="p-notes" style="min-height:96px">' + esc(p.notes) + '</textarea></div>' +
        '<div class="bill">' +
          '<div class="l"><span>قطع الغيار</span><b id="b-parts">0</b></div>' +
          '<div class="l"><span>المصنعية</span><b id="b-lab">0</b></div>' +
          '<div class="l tot"><span>إجمالي الذراع</span><b id="b-tot">0</b></div>' +
        '</div>' +
        '<div class="pnote" style="padding:10px 2px 0;line-height:1.6">السعر بيتحسب من القطع + المصنعية. لو غيّرت سعر قطعة هنا، بيتغيّر للذراع ده بس وبيفضل عليه علامة «معدّل».</div>' +
      '</div>' +
    '</div>' +
    '<div class="mf">' +
      (st.isNew ? '' : '<button class="btn danger sm" id="p-del">حذف الذراع</button>') +
      '<span style="flex:1"></span>' +
      '<button class="btn ghost" data-close="1">إلغاء</button>' +
      '<button class="btn pri" id="p-save">حفظ الذراع</button>' +
    '</div>';

  showModal(body, 'wide');
  bindPad();
}

function custName(id) { var c = state.customers.filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; }

function recalc() {
  var p = editing.pad;
  var parts = (p.parts || []).reduce(function (a, x) { return a + (+x.price || 0) * (+x.qty || 0); }, 0);
  $('#b-parts').textContent = money(parts);
  $('#b-lab').textContent = money(p.labour);
  $('#b-tot').textContent = money(parts + (+p.labour || 0));
}

function bindPad() {
  var p = editing.pad;

  $('#p-type').addEventListener('change', function (e) { p.type = e.target.value; });
  $('#p-serial').addEventListener('input', function (e) { p.serial = e.target.value; });
  $('#p-fault').addEventListener('input', function (e) { p.fault = e.target.value; });
  $('#p-notes').addEventListener('input', function (e) { p.notes = e.target.value; });
  $('#p-labour').addEventListener('input', function (e) { p.labour = +e.target.value || 0; recalc(); });

  $$('#p-status .step').forEach(function (b) {
    b.addEventListener('click', function () {
      p.status = b.getAttribute('data-st');
      $$('#p-status .step').forEach(function (x) {
        var s = statusOf(x.getAttribute('data-st'));
        x.className = 'step' + (x === b ? ' on ' + s.cls : '');
      });
    });
  });

  // parts rows
  $$('.parts .pr[data-i]').forEach(function (row) {
    var i = +row.getAttribute('data-i');
    $$('input', row).forEach(function (inp) {
      inp.addEventListener('input', function () {
        var f = inp.getAttribute('data-f');
        if (f === 'qty') p.parts[i].qty = Math.max(1, +inp.value || 1);
        if (f === 'price') p.parts[i].price = Math.max(0, +inp.value || 0);
        var tot = $('span.n', row);
        if (tot) tot.textContent = money((+p.parts[i].price || 0) * (+p.parts[i].qty || 1));
        inp.classList.toggle('ov', +p.parts[i].price !== +p.parts[i].list);
        recalc();
      });
      inp.addEventListener('change', function () { paintPadModal(); });
    });
    var del = $('[data-del]', row);
    if (del) del.addEventListener('click', function () { p.parts.splice(i, 1); paintPadModal(); });
  });

  // picker
  var pq = '';
  function paintPicker() {
    var box = $('#picker'); if (!box) return;
    var list = state.prices.filter(function (x) {
      return !pq || (x.name + ' ' + (x.cat || '')).toLowerCase().indexOf(pq.toLowerCase()) >= 0;
    });
    box.innerHTML = list.length ? list.map(function (x) {
      return '<div class="it" data-pid="' + x.id + '"><span>' + esc(x.name) + '</span>' +
        '<span class="c">' + esc(x.cat || '') + '</span><span class="p">' + money(x.price) + '</span></div>';
    }).join('') : '<div class="it" style="cursor:default;color:#8f9bc4">مفيش قطعة بالاسم ده — ضيفها في قايمة الأسعار</div>';
    $$('#picker .it[data-pid]').forEach(function (el) {
      el.addEventListener('click', function () {
        var pr = state.prices.filter(function (x) { return x.id === el.getAttribute('data-pid'); })[0];
        if (!pr) return;
        p.parts.push({ name: pr.name, list: pr.price, price: pr.price, qty: 1, pid: pr.id });
        paintPadModal();
      });
    });
  }
  $('#pick-q').addEventListener('input', function (e) { pq = e.target.value; paintPicker(); });
  paintPicker();
  recalc();

  $('#p-save').addEventListener('click', function () {
    var c = state.customers.filter(function (x) { return x.id === editing.custId; })[0];
    if (!c) return;
    p.updated = Date.now();
    if (!p.type) p.type = 'DualShock 4';
    if (editing.isNew) c.pads.unshift(p);
    else {
      for (var i = 0; i < c.pads.length; i++) if (c.pads[i].id === p.id) { c.pads[i] = p; break; }
    }
    c.updated = Date.now();
    save(); closeModal(); route(); paintHeader();
    toast(editing.isNew ? 'الذراع اتضاف للعميل' : 'الذراع اتحفظ');
  });

  if (!editing.isNew) $('#p-del').addEventListener('click', function () {
    if (!confirm('تحذف الذراع ده؟')) return;
    var c = state.customers.filter(function (x) { return x.id === editing.custId; })[0];
    c.pads = c.pads.filter(function (x) { return x.id !== p.id; });
    c.updated = Date.now();
    save(); closeModal(); route(); paintHeader();
    toast('الذراع اتحذف');
  });
}

/* ---------- price list ---------- */
function viewPrices() {
  var v = $('#view');
  v.innerHTML =
    '<div class="toolbar">' +
      '<div class="search"><span class="ic"></span><input id="pq" placeholder="دوّر على قطعة…"></div>' +
      '<button class="btn pri" id="add-price">+ قطعة جديدة</button>' +
      '<button class="btn ghost" id="btn-exp3">تصدير نسخة</button>' +
    '</div>' +
    '<section class="panel" style="flex:1">' +
      '<div class="ph"><h2>قايمة الأسعار</h2><span class="tag" id="pcnt"></span><span class="sp"></span>' +
        '<span class="tag">التعديل بيتحفظ لوحده</span></div>' +
      '<div class="scroll"><table class="tight"><thead><tr><th>القطعة</th><th>التصنيف</th><th style="width:140px">السعر (ج.م)</th><th style="width:160px"></th></tr></thead>' +
        '<tbody id="ptb"></tbody></table></div>' +
      '<div class="pnote">الترتيب اللي شايفه هنا هو ترتيب الأزرار في شاشة الورشة، والتصنيف بيجمع الأزرار تحت بعض. الأسعار دي اللي بتتسحب منها القطع في كل ذراع. لو غيّرت سعر هنا، الدراعات الجديدة بتاخده، والدراعات القديمة بتفضل بسعرها وقت ما اتسجلت.</div>' +
    '</section>';

  function paint() {
    var q = ($('#pq') ? $('#pq').value : '').toLowerCase();
    var list = state.prices.filter(function (x) { return !q || (x.name + ' ' + (x.cat || '')).toLowerCase().indexOf(q) >= 0; });
    $('#pcnt').textContent = list.length + ' قطعة';
    $('#ptb').innerHTML = list.map(function (x) {
      return '<tr data-pid="' + x.id + '">' +
        '<td><input class="pin" data-f="name" value="' + esc(x.name) + '" style="width:100%;border:1px solid transparent;background:transparent;color:#eaf0ff;font:inherit;font-size:14px;padding:4px 6px;border-radius:7px"></td>' +
        '<td><input class="pin" data-f="cat" value="' + esc(x.cat || '') + '" style="width:100%;border:1px solid transparent;background:transparent;color:#8f9bc4;font:inherit;font-size:13px;padding:4px 6px;border-radius:7px"></td>' +
        '<td><input class="pin" data-f="price" type="number" min="0" step="5" value="' + (+x.price || 0) + '" style="width:110px;border:1px solid #233063;border-radius:8px;background:rgba(8,14,36,.9);color:#eaf0ff;font:inherit;font-size:14px;font-weight:700;padding:5px 8px;text-align:center"></td>' +
        '<td class="right" style="white-space:nowrap"><button class="btn sm" data-up="' + x.id + '" title="فوق">▲</button> <button class="btn sm" data-dn="' + x.id + '" title="تحت">▼</button> <button class="btn sm danger" data-delp="' + x.id + '">حذف</button></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="4"><div class="empty">مفيش قطع</div></td></tr>';

    $$('#ptb .pin').forEach(function (inp) {
      inp.addEventListener('focus', function () { inp.style.borderColor = '#27d3ff'; inp.style.background = 'rgba(8,14,36,.9)'; });
      inp.addEventListener('blur', function () { inp.style.borderColor = 'transparent'; inp.style.background = 'transparent'; if (inp.getAttribute('data-f') !== 'price') return; });
      inp.addEventListener('input', function () {
        var tr = inp.closest('tr'); var id = tr.getAttribute('data-pid');
        var it = state.prices.filter(function (x) { return x.id === id; })[0]; if (!it) return;
        var f = inp.getAttribute('data-f');
        if (f === 'price') it.price = Math.max(0, +inp.value || 0); else it[f] = inp.value;
        save();
      });
    });
    $$('#ptb [data-up]').forEach(function (b) {
      b.addEventListener('click', function () { movePrice(b.getAttribute('data-up'), -1); });
    });
    $$('#ptb [data-dn]').forEach(function (b) {
      b.addEventListener('click', function () { movePrice(b.getAttribute('data-dn'), 1); });
    });
    $$('#ptb [data-delp]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-delp');
        var it = state.prices.filter(function (x) { return x.id === id; })[0];
        if (!confirm('تحذف «' + (it ? it.name : '') + '» من القايمة؟')) return;
        state.prices = state.prices.filter(function (x) { return x.id !== id; });
        save(); paint();
        toast('اتحذفت من القايمة');
      });
    });
  }

  function movePrice(id, dir) {
    var i = -1;
    for (var k = 0; k < state.prices.length; k++) { if (state.prices[k].id === id) { i = k; break; } }
    if (i < 0) return;
    var j = i + dir;
    if (j < 0 || j >= state.prices.length) return;
    var t = state.prices[i]; state.prices[i] = state.prices[j]; state.prices[j] = t;
    save(); paint();
  }

  $('#pq').addEventListener('input', paint);
  $('#add-price').addEventListener('click', function () {
    state.prices.push({ id: uid('pr'), name: 'قطعة جديدة', cat: 'أخرى', price: 0 });
    save(); paint();
    var rows = $$('#ptb tr'); var last = rows[rows.length - 1];
    var inp = last ? $('.pin', last) : null;
    if (inp) { inp.focus(); inp.select(); }
  });
  $('#btn-exp3').addEventListener('click', exportBackup);
  paint();
}

/* ---------- backup ---------- */
function backupModal() {
  var m = state.meta || {};
  showModal(
    '<div class="mh"><b>النسخة الاحتياطية</b><span style="flex:1"></span><button class="btn sm ghost" data-close="1">إغلاق</button></div>' +
    '<div class="mb" style="grid-template-columns:1fr">' +
      '<div>' +
        '<div class="pnote" style="padding:0 0 10px;font-size:13.5px;line-height:1.7">' +
          'كل حاجة محفوظة في المتصفح على الجهاز ده لوحده — مفيش سيرفر ومفيش حساب.<br>' +
          'نزّل نسخة كل فترة، وسيبها على فلاشة أو في مجلد على الجهاز، عشان لو المتصفح اتمسح البيانات ترجع تاني.' +
        '</div>' +
        '<div class="bill">' +
          '<div class="l"><span>عملاء</span><b>' + state.customers.length + '</b></div>' +
          '<div class="l"><span>دراعات</span><b>' + state.customers.reduce(function (a, c) { return a + c.pads.length; }, 0) + '</b></div>' +
          '<div class="l"><span>قطع في قايمة الأسعار</span><b>' + state.prices.length + '</b></div>' +
          '<div class="l"><span>آخر تعديل</span><b style="font-size:14px">' + (m.updated ? dstr(m.updated) : '—') + '</b></div>' +
          '<div class="l tot"><span>آخر نسخة نزلت</span><b style="font-size:16px;color:' + (m.exported ? '#2ee59d' : '#ffb020') + '">' +
            (m.exported ? dstr(m.exported) : 'لسه مفيش') + '</b></div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="mf"><span style="flex:1"></span>' +
      '<button class="btn ghost" id="b-import">استرجاع من ملف</button>' +
      '<button class="btn pri" id="b-export">تنزيل نسخة الآن</button></div>'
  );
  $('#b-export').addEventListener('click', function () { exportBackup(); closeModal(); });
  $('#b-import').addEventListener('click', function () { $('#filein').click(); });
}

function exportBackup() {
  var d = new Date();
  var name = 'yousef-workshop-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.json';
  var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  state.meta.exported = Date.now(); save();
  toast('نزلت نسخة: ' + name);
}

function importBackup(file) {
  var fr = new FileReader();
  fr.onload = function () {
    try {
      var o = JSON.parse(fr.result);
      if (!o || !o.customers) throw new Error('bad');
      if (!confirm('هيتم استبدال كل البيانات الحالية بالنسخة دي (' + o.customers.length + ' عميل). متأكد؟')) return;
      state = o;
      if (!state.prices || !state.prices.length) state.prices = DEFAULT_PRICES.slice();
      if (!state.meta) state.meta = { created: Date.now(), updated: Date.now(), exported: 0 };
      state.customers.forEach(function (c) { c.pads = c.pads || []; });
      save(); closeModal(); route(); paintHeader();
      toast('البيانات رجعت من النسخة');
    } catch (e) { toast('الملف مش نسخة صالحة', true); }
  };
  fr.readAsText(file);
}

/* ---------- modal plumbing ---------- */
function showModal(html, wide) {
  var m = $('#modal');
  m.innerHTML = '<div class="mask" data-mask="1"><div class="modal">' + html + '</div></div>';
  $$('[data-close]', m).forEach(function (b) { b.addEventListener('click', closeModal); });
  $('[data-mask]', m).addEventListener('click', function (e) { if (e.target.getAttribute('data-mask')) closeModal(); });
}
function closeModal() { $('#modal').innerHTML = ''; editing = null; }
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

/* ---------- boot ---------- */
function boot() {
  $('#btn-backup').addEventListener('click', backupModal);
  $('#filein').addEventListener('change', function (e) {
    if (e.target.files && e.target.files[0]) importBackup(e.target.files[0]);
    e.target.value = '';
  });
  load();
  paintHeader();
  route();
}

/* ---------- lock ---------- */
var lockMode = 'unlock';

function paintLock(mode) {
  lockMode = mode;
  document.body.classList.add('locked');
  var box = $('#lock');
  box.hidden = false;
  $('#lk-title').textContent = mode === 'set' ? 'اختار كود للورشة' : 'الورشة مقفولة';
  $('#lk-sub').textContent = mode === 'set'
    ? 'اكتب كود من اختيارك (4 أرقام على الأقل). بيتحفظ على الجهاز ده، ومش محتاج تبعته لحد.'
    : 'اكتب الكود بتاعك عشان تفتح الورشة.';
  $('#lk-pin2').hidden = mode !== 'set';
  $('#lk-go').textContent = mode === 'set' ? 'حفظ الكود وفتح' : 'فتح الورشة';
  $('#lk-msg').textContent = '';
  $('#lk-pin').value = '';
  $('#lk-pin2').value = '';
  setTimeout(function () { $('#lk-pin').focus(); }, 60);
}

function hideLock() {
  document.body.classList.remove('locked');
  $('#lock').hidden = true;
}

function lockNow() {
  closeModal();
  state = null;
  $('#view').innerHTML = '';
  ['#s-open', '#s-ready', '#s-money', '#n-cust', '#n-price'].forEach(function (s) { var e = $(s); if (e) e.textContent = '0'; });
  paintLock('unlock');
}

function tryLock() {
  var pin = $('#lk-pin').value.trim();
  var msg = $('#lk-msg');
  if (pin.length < 4) { msg.textContent = 'الكود لازم 4 أرقام على الأقل'; return; }
  if (lockMode === 'set') {
    if (pin !== $('#lk-pin2').value.trim()) { msg.textContent = 'الكودين مش زي بعض'; return; }
    WS_LOCK.set(pin);
    hideLock();
    boot();
    toast('الورشة اتقفلت بكودك');
    return;
  }
  if (WS_LOCK.verify(pin)) { hideLock(); boot(); toast('الورشة اتفتحت'); }
  else { msg.textContent = 'الكود غلط'; $('#lk-pin').value = ''; $('#lk-pin').focus(); }
}

$('#lk-go').addEventListener('click', tryLock);
$('#lk-pin').addEventListener('keydown', function (e) { if (e.key === 'Enter') tryLock(); });
$('#lk-pin2').addEventListener('keydown', function (e) { if (e.key === 'Enter') tryLock(); });
$('#btn-lock').addEventListener('click', lockNow);

if (WS_LOCK.has()) paintLock('unlock'); else paintLock('set');

(function(){
// Same public Supabase project as the original site (read-only list of games).
var SB='https://gxpwemtafortpwaxhhsy.supabase.co',KEY='sb_publishable_tYddfYjXG7XQ22rj0-sO3g_pLlq60pP';
var $=function(i){return document.getElementById(i)};
var games=[],cat='الكل',query='',sel=new Map(),io;
function norm(r){return{id:r.id,name:String(r.name||'').trim(),image:r.image,remote:r.remote,platform:r.platform||'PS4',category:r.category||'أخرى'}}
function load(){
  return fetch('games.json').then(function(r){return r.json()}).then(function(d){games=d.map(norm)}).catch(function(){})
   .then(function(){
    render();
    return fetch(SB+'/rest/v1/games?select=*&order=sort_order.asc&order=name.asc',{headers:{apikey:KEY}})
      .then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(rows){
        if(!Array.isArray(rows)||!rows.length)return;
        var local=new Map(games.map(function(g){return[String(g.id),g]}));
        games=rows.filter(function(r){return r.is_visible!==false}).map(function(r){
          var l=local.get(String(r.id)),img=r.image||'';
          if(l&&!/^https?:/i.test(img))img=l.image;
          else if(l&&l.image.indexOf('img/')===0)img=l.image;
          else if(l)img=l.image;
          
          return norm({id:r.id,name:r.name,image:img,platform:r.platform,category:r.category});
        });
        render();
      }).catch(function(){});
   });
}
function img(g){return (g&&g.image)||''}
function cats(){var s=['الكل'];games.forEach(function(g){if(g.category&&s.indexOf(g.category)<0)s.push(g.category)});return s}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function render(){
  var cs=cats();if(cs.indexOf(cat)<0)cat='الكل';
  $('chips').innerHTML=cs.map(function(c){return'<button class="chip'+(c===cat?' on':'')+'" role="tab" aria-selected="'+(c===cat)+'" data-c="'+esc(c)+'">'+esc(c)+'</button>'}).join('');
  var q=query.trim().toLowerCase();
  var list=games.filter(function(g){return(!q||g.name.toLowerCase().indexOf(q)>-1)&&(cat==='الكل'||g.category===cat)});
  $('result').textContent=list.length+' لعبة';
  $('empty').hidden=list.length>0;
  $('grid').innerHTML=list.map(function(g){var on=sel.has(String(g.id));
    return'<article class="card'+(on?' sel':'')+'" data-id="'+g.id+'"><a class="pic" role="button" tabindex="0" aria-label="تكبير صورة '+esc(g.name)+'"><img loading="lazy" src="'+esc(img(g))+'" alt="'+esc(g.name)+'"><span class="cat">'+esc(g.category)+'</span><span class="plat">'+esc(g.platform)+'</span></a><div class="body"><h3 class="title">'+esc(g.name)+'</h3><button class="pick" aria-pressed="'+on+'"><i>'+(on?'✓':'+')+'</i>'+(on?'تم':'اطلب')+'</button></div></article>'}).join('');
  observe();
  var hc=$('heroCount');hc.textContent=games.length+'+';
  if(!$('stack').children.length&&games.length)hero();
  if(!$('marq').children.length&&games.length)marq();
  cart();
}
function observe(){
  var cards=document.querySelectorAll('.card');
  if(!('IntersectionObserver'in window)){cards.forEach(function(c){c.classList.add('in')});return}
  if(io)io.disconnect();
  io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var d=(Array.prototype.indexOf.call(cards,e.target)%8)*45;setTimeout(function(){e.target.classList.add('in')},d);io.unobserve(e.target)}})},{rootMargin:'0px 0px -40px'});
  cards.forEach(function(c){io.observe(c)});
}
function hero(){
  var pick=['EA SPORTS FC 26','EA SPORTS FC 25','EA SPORTS FC 27'].map(function(n){return games.find(function(g){return g.name.toLowerCase()===n.toLowerCase()})}).filter(Boolean);
  if(pick.length<3)pick=games.slice(0,3);
  $('stack').innerHTML=pick.map(function(g){return'<img class="c" src="'+esc(img(g))+'" alt="">'}).join('');
}
function marq(){
  var n=games.slice(0,24).map(function(g){return'<span>'+esc(g.name)+'</span>'}).join('');
  $('marq').innerHTML=n+n;
}
function cart(){
  var n=sel.size;$('cart').hidden=!n;$('cnum').textContent=n;
  if(!n){$('who').hidden=true;$('cartList').hidden=true}
  $('cartList').innerHTML=Array.from(sel.values()).map(function(g){return'<div><span>'+esc(g.name)+'</span><button data-rm="'+g.id+'" aria-label="إزالة">×</button></div>'}).join('');
}
function send(p,name){
  if(!sel.size)return;
  var t='السلام عليكم يا '+name+'،\nعايز أطلب الألعاب دي:\n'+Array.from(sel.values()).map(function(g,i){return(i+1)+'. '+g.name}).join('\n');
  window.open('https://wa.me/'+p+'?text='+encodeURIComponent(t),'_blank','noopener,noreferrer');
  $('who').hidden=true;
}
function paint(c,on){
  if(!c)return;
  c.classList.toggle('sel',on);
  var b=c.querySelector('.pick');
  if(b){b.setAttribute('aria-pressed',on?'true':'false');b.innerHTML='<i>'+(on?'\u2713':'+')+'</i>'+(on?'\u062a\u0645':'\u0627\u0637\u0644\u0628')}
}
$('grid').addEventListener('click',function(e){
  var c=e.target.closest('.card');if(!c)return;
  var g=games.find(function(x){return String(x.id)===c.dataset.id});if(!g)return;
  if(e.target.closest('.pick')){var k=String(g.id),was=sel.has(k);
    if(was)sel.delete(k);else sel.set(k,g);
    paint(c,!was);cart();return}
  if(e.target.closest('.pic')){$('mimg').src=img(g);$('mimg').alt=g.name;$('mcap').textContent=g.name;$('modal').hidden=false}
});
$('grid').addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('pic')){e.preventDefault();e.target.click()}});
$('chips').addEventListener('click',function(e){var b=e.target.closest('.chip');if(b){cat=b.dataset.c;render()}});
$('q').addEventListener('input',function(e){query=e.target.value;$('clearQ').hidden=!query;render()});
$('clearQ').onclick=function(){$('q').value='';query='';this.hidden=true;render()};
$('reset').onclick=function(){$('q').value='';query='';cat='الكل';$('clearQ').hidden=true;render()};
$('cartClear').onclick=function(){sel.clear();render()};
$('cartSend').onclick=function(){$('who').hidden=!$('who').hidden};
$('cartToggle').onclick=function(){var l=$('cartList');l.hidden=!l.hidden;this.setAttribute('aria-expanded',!l.hidden)};
$('cartList').addEventListener('click',function(e){var b=e.target.closest('[data-rm]');
  if(b){var id=b.dataset.rm;sel.delete(id);
    var card=document.querySelector('.card[data-id="'+id+'"]');paint(card,false);cart()}});
$('who').addEventListener('click',function(e){var b=e.target.closest('button');if(b)send(b.dataset.p,b.dataset.n)});
$('modal').onclick=function(e){if(e.target!==$('mimg'))this.hidden=true};
document.addEventListener('keydown',function(e){if(e.key==='Escape')$('modal').hidden=true});
$('up').onclick=function(){window.scrollTo({top:0,behavior:'smooth'})};
window.addEventListener('scroll',function(){$('up').classList.toggle('show',scrollY>600)},{passive:true});
load();
})();
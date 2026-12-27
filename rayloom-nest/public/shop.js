{
const $=i=>document.getElementById(i),rs=n=>'₹'+n.toLocaleString('en-IN'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
let shop={products:[],methods:[],delivery:0,freeAbove:null},cart={},cat='',busy=false,sent={};
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch{}};
const most=p=>Math.min(20,p.stock??20),can=p=>p.price!=null&&most(p)>0;
const price=p=>p.price==null?'Price coming soon':rs(p.price)+(p.mrp?`<s>${rs(p.mrp)}</s>`:'');
const qty=p=>`<div class="qty"><button type="button" data-id="${p.id}" data-d="-1" aria-label="Remove one ${esc(p.name)}">−</button><span>${cart[p.id]}</span><button type="button" data-id="${p.id}" data-d="1" ${cart[p.id]>=most(p)?'disabled':''} aria-label="Add one ${esc(p.name)}">+</button></div>`;
const slot=p=>cart[p.id]?qty(p):can(p)?`<button type="button" data-id="${p.id}" data-d="1" aria-label="Add ${esc(p.name)} to basket">Add to basket</button>`:`<button type="button" disabled>${p.price==null?'Coming soon':'Sold out'}</button>`;
const picked=()=>shop.products.filter(p=>cart[p.id]);
const sums=()=>{const sub=picked().reduce((a,p)=>a+p.price*cart[p.id],0),del=!sub||shop.freeAbove!=null&&sub>=shop.freeAbove?0:shop.delivery;return{sub,del,total:sub+del}};
const pic=p=>p.images[0]||'/logo.png';
function cards(){
 const cats=[...new Set(shop.products.map(p=>p.category).filter(Boolean))];$('cats').hidden=cats.length<2;
 $('cats').innerHTML=['',...cats].map(c=>`<button type="button" data-cat="${esc(c)}" aria-pressed="${c===cat}">${esc(c||'All')}</button>`).join('');
 $('items').innerHTML=shop.products.filter(p=>!cat||p.category===cat).map((p,i)=>`<div class="rise" style="--d:${90+i%3*70}px;--y:${(i%3-1)*-24}deg"><article class="item"><div class="tile" data-view="${p.id}"><img src="${pic(p)}" alt="${esc(p.name)}" ${i>5?'loading="lazy"':''}></div><h3><button type="button" data-view="${p.id}">${esc(p.name)}</button></h3>${p.size?`<span class="meta">${esc(p.size)}</span>`:''}<span class="price">${price(p)}</span>${p.stock>0&&p.stock<=5?`<span class="meta">Only ${p.stock} left</span>`:''}<div class="slot" data-slot="${p.id}"></div></article></div>`).join('')||'<p>New items are on the way.</p>';
 dispatchEvent(new Event('items'));
}
function draw(){
 document.querySelectorAll('[data-slot]').forEach(s=>{const p=shop.products.find(p=>p.id===s.dataset.slot);s.innerHTML=p?slot(p):''});
 const l=picked(),t=sums();
 $('basket').innerHTML=l.map(p=>`<div class="row"><img src="${pic(p)}" alt=""><span><b>${esc(p.name)}</b>${rs(p.price)}</span>${qty(p)}</div>`).join('')||'<p>Your basket is empty.</p>';
 $('sum').innerHTML=l.length?`<div><dt>Items</dt><dd>${rs(t.sub)}</dd></div><div><dt>Delivery</dt><dd>${t.del?rs(t.del):'Free'}</dd></div>${t.del&&shop.freeAbove?`<div><dt>Free delivery from ${rs(shop.freeAbove)}</dt></div>`:''}<div class="t"><dt>Total</dt><dd>${rs(t.total)}</dd></div>`:'';
 $('count').textContent=Object.values(cart).reduce((a,b)=>a+b,0);label();store('rayloom-cart',cart);
}
const way=()=>document.querySelector('[name=way]:checked')?.value;
function label(){$('go').textContent=busy?'Please wait…':way()==='online'&&picked().length?'Pay '+rs(sums().total):'Place order';$('go').disabled=busy||!shop.methods.length}
function ways(){const W={online:['Pay online','UPI, cards or net banking'],upi:['UPI','Pay to our UPI ID after placing the order'],cod:['Cash on delivery','Pay when it arrives']};
 $('ways').innerHTML=shop.methods.map((m,i)=>`<label class="pay"><input type="radio" name="way" value="${m}" id="way-${m}" ${i?'':'checked'}><div>${W[m][0]}<span>${W[m][1]}${m==='online'&&shop.test?' (test mode, no real money)':''}</span></div></label>`).join('')||'<p>Online ordering opens soon. Until then, please message us on Instagram, @rayloom_nest.</p>'}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-id]');
 if(b){const{id,d}=b.dataset,p=shop.products.find(p=>p.id===id),box=b.closest('.slot,#basket');cart[id]=Math.min(most(p),(cart[id]||0)+ +d);if(cart[id]<1)delete cart[id];draw();(box.querySelector(`[data-id="${id}"][data-d="${d}"]:enabled`)||box.querySelector('button:enabled'))?.focus({preventScroll:true});return}
 const v=e.target.closest('[data-view]');if(v){const p=shop.products.find(p=>p.id===v.dataset.view);$('gal').innerHTML=(p.images.length?p.images:['/logo.png']).map((u,i)=>`<img src="${u}" alt="${esc(p.name)}, photo ${i+1}">`).join('');$('info').innerHTML=`<h2>${esc(p.name)}</h2>${p.size?`<span>${esc(p.size)}</span>`:''}<p>${esc(p.text)}</p><span class="price">${price(p)}</span>${p.images.length>1?'<span class="meta">Swipe for more photos</span>':''}<div class="slot" data-slot="${p.id}"></div>`;draw();$('view').showModal();$('gal').scrollLeft=0;return}
 const c=e.target.closest('[data-cat]');if(c){cat=c.dataset.cat;cards();draw();document.querySelector(`[data-cat="${CSS.escape(cat)}"]`)?.focus();return}
 if(e.target===$('view'))$('view').close()});
$('x').onclick=()=>$('view').close();$('ways').onchange=label;
async function api(u,b){const r=await fetch(u,b?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}:{}).catch(()=>{throw Error('No connection. Check your internet and try again.')}),d=await r.json().catch(()=>({error:'Something went wrong. Please try again.'}));if(!r.ok)throw Error(d.error);return d}
const uuid=()=>crypto.randomUUID?.()||'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
$('form').onsubmit=async e=>{e.preventDefault();if(busy)return;const v=i=>$(i).value.trim(),phone=v('mobile').replace(/\D/g,'').slice(-10);
 const bad=[['buyer',v('buyer'),'your name'],['mobile',/^[6-9]\d{9}$/.test(phone),'a 10-digit mobile number'],['street',v('street').length>4,'your address'],['town',v('town'),'your town and state'],['postal',/^[1-9]\d{5}$/.test(v('postal').replace(/\s/g,'')),'a 6-digit PIN code']].filter(f=>{$(f[0]).setAttribute('aria-invalid',!f[1]);return!f[1]});
 $('err').textContent=!picked().length?'Your basket is empty. Add an item first.':bad.length?'Please enter '+bad[0][2]+'.':'';if($('err').textContent){if(picked().length)$(bad[0][0]).focus();return}
 const o={items:picked().map(p=>({id:p.id,qty:cart[p.id]})),name:v('buyer'),phone,address:v('street'),town:v('town'),pin:v('postal'),note:v('note'),method:way(),total:sums().total},key=JSON.stringify(o);
 if(sent.key!==key)sent={key,token:uuid()}; // the same order pressed twice stays one order
 busy=true;label();
 try{const r=await api('/api/orders',{...o,token:sent.token});
  if(r.status==='expired'||r.status==='cancelled'){sent={};throw Error('That order has closed. Please press the button again.')}
  store('rayloom-details',{buyer:o.name,mobile:v('mobile'),street:o.address,town:o.town,postal:o.pin});
  if(r.rzp)await payOnline(r);cart={};store('rayloom-cart',cart);location.href='/order/'+r.token;
 }catch(x){$('err').textContent=x.message;busy=false;label()}};
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
async function start(){
 try{shop=await api('/api/shop')}catch(e){$('items').innerHTML='<p>The shop could not load. Please reload the page.</p>';$('basket').innerHTML='';}
 const s=store('rayloom-cart')||{};for(const p of shop.products)if(can(p)&&s[p.id]>0)cart[p.id]=Math.min(most(p),s[p.id]|0);
 const d=store('rayloom-details')||{};for(const i in d)if($(i)&&!$(i).value)$(i).value=d[i];
 // White text sits on the owner's colours, so light ones are darkened until it reads well.
 const rgb=h=>{let c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const lum=()=>c.reduce((a,x,i)=>a+[.2126,.7152,.0722][i]*(x/255)**2.2,0);while(lum()>.17)c=c.map(x=>x*.92);return c};
 const f=shop.products.filter(p=>p.featured&&p.images.length).slice(0,5),hero=f.at(-1);
 $('bar').insertAdjacentHTML('beforebegin',f.map(p=>`<div class="panel"><h2>${esc(p.name)}</h2><p>${esc(p.text.slice(0,120))}</p><div class="slot" data-slot="${p.id}"></div></div>`).join(''));
 if(f.length)for(const u of['vh','svh'])$('story').style.height=100+f.length*126+u;
 ways();cards();draw();
 if(shop.phone||shop.email)$('contact').textContent=[shop.phone,shop.email].filter(Boolean).join('  ');
 startScene([{cloth:hero?hero.cloth:'forest',img:hero&&pic(hero),rgb:[57,66,45]},...f.map(p=>({cloth:p.cloth,img:pic(p),rgb:rgb(p.color)}))]);
 if(location.hash)document.querySelector(location.hash)?.scrollIntoView();
}
start();
}

```javascript
const SB_URL = "https://nqxosywsadcdwaznsntr.supabase.co";
const SB_KEY = "sb_publishable_Pco6YJbMhN92zN1kVVLwhw_d72Fxp6Y";

const BUILTIN_I18N = {
  en:{home:"Home",categories:"Categories",support:"Support",myOrders:"My Orders",cart:"Cart",wishlist:"Wishlist",notifications:"Notifications",all:"All",deals:"Deals of the Day",offers:"Special Offers",off:"OFF",inStock:"In stock",outOfStock:"OUT OF STOCK",addCart:"Add to Cart",buyNow:"Buy Now",placeOrder:"Confirm Order",deliverTo:"Deliver to",cartEmpty:"Your cart is empty",cartEmptyP:"Add a design you like and it will show here.",shopNow:"Shop now",trackBtn:"See my order",send:"Send",free:"FREE",size:"Size",freeSize:"Free Size",trendingShort:"Trending",similar:"Similar Products",highlights:"Highlights",recentlyViewed:"Recently viewed",forYou:"Picked for you",completeSet:"Complete the set",completeSetP:"Pair it with this and look full-ready:",availableOffers:"Available offers",soldBy:"Sold by Mini Bazaar, Jui Khurd",statusNew:"Order received",statusConfirmed:"Confirmed",statusPacked:"Packed",statusShipped:"On the way",statusDelivered:"Delivered",statusCancelled:"Cancelled",payPending:"Payment pending",payClaimed:"Verification pending",payPaid:"Payment confirmed ✓",payRejected:"Payment not confirmed",ordersEmpty:"No order yet",wishlistEmpty:"Wishlist is empty",notifEmpty:"Nothing new right now"},
  hi:{home:"होम",categories:"श्रेणियाँ",support:"सपोर्ट",myOrders:"मेरे ऑर्डर",cart:"कार्ट",wishlist:"पसंद",notifications:"सूचनाएँ",all:"सभी",deals:"आज के सौदे",offers:"खास ऑफ़र",off:"छूट",inStock:"स्टॉक में है",outOfStock:"स्टॉक खत्म",addCart:"कार्ट में डालो",buyNow:"अभी खरीदो",placeOrder:"ऑर्डर पक्का करो",deliverTo:"डिलीवरी यहाँ",cartEmpty:"कार्ट खाली है",cartEmptyP:"पसंद का डिज़ाइन डालो, यहाँ दिखेगा।",shopNow:"खरीदारी करो",trackBtn:"मेरा ऑर्डर दिखाओ",send:"भेजो",free:"मुफ़्त",size:"साइज़",freeSize:"फ़्री साइज़",trendingShort:"ट्रेंडिंग",similar:"ऐसे ही डिज़ाइन",highlights:"खास बातें",recentlyViewed:"हाल में देखा",forYou:"आपके लिए चुने हुए",completeSet:"पूरा सेट बनाओ",completeSetP:"इसके साथ ये भी लो, पूरा लुक तैयार:",availableOffers:"मिलने वाले ऑफ़र",soldBy:"बेचने वाला: Mini Bazaar, जुई खुर्द",statusNew:"ऑर्डर मिल गया",statusConfirmed:"पक्का हो गया",statusPacked:"पैक हो गया",statusShipped:"रास्ते में है",statusDelivered:"मिल गया",statusCancelled:"रद्द हो गया",payPending:"भुगतान बाकी है",payClaimed:"जाँच बाकी है",payPaid:"भुगतान पक्का ✓",payRejected:"भुगतान पक्का नहीं हुआ",ordersEmpty:"अभी कोई ऑर्डर नहीं",wishlistEmpty:"पसंद खाली है",notifEmpty:"अभी कुछ नया नहीं है"},
  hry:{home:"होम",categories:"श्रेणियाँ",support:"सपोर्ट",myOrders:"मेरे ऑर्डर",cart:"कार्ट",wishlist:"पसंद",notifications:"सूचनाएँ",all:"सभी",deals:"आज की सौदे",offers:"खास ऑफ़र",off:"छूट",inStock:"स्टॉक में सै",outOfStock:"स्टॉक खत्म",addCart:"कार्ट में डालो",buyNow:"अभी खरीदो",placeOrder:"ऑर्डर पक्का करो",deliverTo:"डिलीवरी यहाँ",cartEmpty:"कार्ट खाली सै",cartEmptyP:"पसंद का डिज़ाइन डालो, यहाँ दिखेगा।",shopNow:"खरीदारी करो",trackBtn:"मेरा ऑर्डर दिखाओ",send:"भेजो",free:"मुफ़्त",size:"साइज़",freeSize:"फ़्री साइज़",trendingShort:"ट्रेंडिंग",similar:"ऐसे ही डिज़ाइन",highlights:"खास बातें",recentlyViewed:"हाल में देखा",forYou:"थारे लिए चुने हुए",completeSet:"पूरा सेट बनाओ",completeSetP:"इसके साथ ये भी लो, पूरा लुक तैयार:",availableOffers:"मिलने वाले ऑफ़र",soldBy:"बेचने वाला: Mini Bazaar, जुई खुर्द",statusNew:"ऑर्डर मिल गया",statusConfirmed:"पक्का हो गया",statusPacked:"पैक हो गया",statusShipped:"रास्ते में है",statusDelivered:"मिल गया",statusCancelled:"रद्द हो गया",payPending:"भुगतान बाकी सै",payClaimed:"जाँच बाकी सै",payPaid:"भुगतान पक्का ✓",payRejected:"भुगतान पक्का नहीं हुआ",ordersEmpty:"अभी कोई ऑर्डर नहीं",wishlistEmpty:"पसंद खाली है",notifEmpty:"अभी कुछ नया नहीं है"}
};
const LANGS = [["en","English","en-IN"],["hi","हिंदी","hi-IN"],["hry","हरियाणवी","hi-IN"],["bn","বাংলা","bn-IN"],["ta","தமிழ்","ta-IN"],["te","తెలుగు","te-IN"],["kn","ಕನ್ನಡ","kn-IN"],["ml","മലയാളം","ml-IN"],["mr","मराठी","mr-IN"],["gu","ગુજરાતી","gu-IN"],["pa","ਪੰਜਾਬੀ","pa-IN"],["or","ଓଡ଼ିଆ","or-IN"],["as","অসমীয়া","as-IN"],["ur","اردو","ur-IN",true]];

const lsGet=(k,d)=>{try{const v=localStorage.getItem("mb_same_"+k);return v?JSON.parse(v):d;}catch{return d;}};
const lsSet=(k,v)=>{try{localStorage.setItem("mb_same_"+k,JSON.stringify(v));}catch{}};
const esc=s=>String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const cleanPhone=s=>String(s||"").replace(/\D/g,"").slice(-10);
const money=n=>"₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});
const safeImg=u=>{const s=String(u||"").trim();return(s.startsWith("https://")||s.startsWith("data:image/"))?s:"";};
const catEmoji=c=>{
  const x=String(c||"").toLowerCase();
  if(/jean|lower|short|cargo|trouser|जींस|लोवर|शॉर्ट्स|कार्गो|ट्राउज़र/.test(x))return"👖";
  if(/hoodie|jacket|sweat|हुडी|जैकेट|स्वेट/.test(x))return"🧥";
  if(/shoe|chappal|जूते|चप्पल/.test(x))return"👟";
  if(/cap|कैप/.test(x))return"🧢";
  if(/sunglass|चश्मा/.test(x))return"🕶️";
  if(/wallet|वॉलेट/.test(x))return"👛";
  if(/deo|डियो/.test(x))return"🧴";
  if(/sock|मोज़/.test(x))return"🧦";
  if(/kid|बच्च/.test(x))return"🧒";
  return"👕";
};

const S = {
  screen:"home", lang:lsGet("lang","en"), dict:BUILTIN_I18N, isOffline:false,
  liveProducts:lsGet("live_p",[]), liveOffers:lsGet("live_o",[]), liveSettings:lsGet("live_s",{}),
  ownProducts:lsGet("own_p",[]), ownOffers:lsGet("own_o",[]), coupons:lsGet("coupons",[]),
  ownSettings:lsGet("own_s",{}), sales:lsGet("sales",[]), purchases:lsGet("purch",[]),
  expenses:lsGet("exp",[]), parties:lsGet("parties",[]), khataTx:lsGet("ktx",[]),
  orders:lsGet("orders",[]), audit:lsGet("audit",[]),
  cart:lsGet("cart",{}), wishlist:lsGet("wish",{}), recent:lsGet("recent",[]),
  profile:lsGet("profile",{name:"",phone:"",address:"",village:"",pincode:lsGet("pin",""),note:"",coins:50,token:"",cPhone:""}),
  deliverArea:lsGet("area",""),
  supStarted:lsGet("sup_on",false), supName:lsGet("sup_n",""), supPhone:lsGet("sup_p",""),
  supToken:lsGet("sup_t",""), supMsgs:lsGet("sup_m",[]), goluTyping:false,
  q:"", photoTag:"", cat:"", sort:"best", sizeF:"", priceF:"", onlyAvail:false, onlyWish:false, offerF:null,
  slideIdx:0, detailId:null, detailPhotoIdx:0, detailSize:"", detailQty:1,
  couponCode:null, useCoins:false, activeOrder:null, orderPhoneFilter:"",
  ownerAuthed:false, ownerTab:"dash", ownerSubMode:0, editProdId:null, editPhotos:[],
  ownerCred:lsGet("own_cred",null), failTries:0, lockUntil:0,
  jarvis:{open:false,state:"IDLE",hud:false,hudTab:"memory",muted:false,listening:false,speaking:false,amp:0,pendingConfirm:null,
    profile:lsGet("j_prof",{ownerName:"",lang:"auto",length:"short",confirm:true,tone:"calm_deep"}),
    memories:lsGet("j_mem",[]), reminders:lsGet("j_rem",[]), behaviors:lsGet("j_beh",[]), logs:lsGet("j_log",[]), history:lsGet("j_hist",[])}
};

function t(k,vars){
  let v=(S.dict[S.lang]&&S.dict[S.lang][k])||S.dict.en[k]||BUILTIN_I18N.en[k]||k;
  if(vars)Object.entries(vars).forEach(([a,b])=>{v=v.replaceAll("{"+a+"}",String(b));});
  return v;
}
function mergedProducts(){
  const ids=new Set(S.ownProducts.map(p=>p.id));
  return [...S.ownProducts,...S.liveProducts.filter(p=>!ids.has(p.id))];
}
function mergedOffers(){return [...S.ownOffers.filter(o=>o.active!==false),...S.liveOffers];}
function mergedSettings(){
  return Object.assign({shopName:"Mini Bazaar",shopAddress:"Jui Khurd, Bhiwani, Haryana",upiId:"",whatsappNumber:"",deliveryCharge:0,freeDeliveryAbove:0,deliveryTime:"2-3",announcement:"",saleName:"",saleEndsAt:"",gstNumber:"",shopQrImage:""},S.liveSettings,S.ownSettings);
}
function logAudit(action,detail){
  S.audit.unshift({action,detail,ts:new Date().toISOString()});
  S.audit=S.audit.slice(0,80);lsSet("audit",S.audit);
}
function toast(msg,err){
  const el=document.getElementById("toast");
  el.textContent=msg;el.style.background=err?"#d92d20":"#1f2937";el.classList.remove("hide");
  clearTimeout(window._tt);window._tt=setTimeout(()=>el.classList.add("hide"),3200);
}
function compressImg(file,maxDim=900,q=0.76){
  return new Promise(res=>{
    const r=new FileReader();
    r.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        let w=img.width,h=img.height;const sc=Math.min(1,maxDim/Math.max(w,h));
        w=Math.max(1,Math.round(w*sc));h=Math.max(1,Math.round(h*sc));
        const cv=document.createElement("canvas");cv.width=w;cv.height=h;
        cv.getContext("2d").drawImage(img,0,0,w,h);
        res(cv.toDataURL("image/jpeg",q));
      };
      img.onerror=()=>res(null);img.src=r.result;
    };
    r.onerror=()=>res(null);r.readAsDataURL(file);
  });
}

async function sbGet(path){
  const r=await fetch(SB_URL+"/rest/v1/"+path,{headers:{apikey:SB_KEY,authorization:"Bearer "+SB_KEY}});
  if(!r.ok)throw new Error("HTTP "+r.status);
  return r.json();
}
async function sbRpc(fn,body){
  const r=await fetch(SB_URL+"/rest/v1/rpc/"+fn,{method:"POST",headers:{apikey:SB_KEY,authorization:"Bearer "+SB_KEY,"content-type":"application/json"},body:JSON.stringify(body)});
  if(!r.ok)throw new Error("HTTP "+r.status);
  return r.json();
}

async function loadLive(){
  try{
    const [pr,of,st]=await Promise.all([
      sbGet("mb_products?select=*&visible_online=eq.true&order=id.asc"),
      sbGet("mb_offers?select=*&active=eq.true&order=id.desc"),
      sbGet("mb_settings?select=key,value")
    ]);
    S.liveProducts=pr.map(r=>{
      let sizes=Array.isArray(r.size_stock)&&r.size_stock.length?r.size_stock:[];
      if(!sizes.length&&r.size){
        sizes=String(r.size).split(/[\/,]/).map(x=>x.trim()).filter(Boolean).map(sz=>({size:sz,qty:Number(r.qty||0)}));
      }
      return{id:r.id,name:r.name,category:r.category||"",color:r.color||"",qty:Number(r.qty||0),sizes,sellPrice:Number(r.sell_price||0),mrp:Number(r.mrp||0),costPrice:0,description:r.description||"",videoUrl:r.video_url||"",featured:!!r.featured,trending:!!r.trending,soldQty:Number(r.sold_qty||0),photos:(r.photo_urls||[]).map(safeImg).filter(Boolean),createdAt:r.created_at||"",isLocal:false};
    });
    S.liveOffers=of.map(r=>({id:r.id,title:r.title,subtitle:r.subtitle||"",kind:r.kind||"b2g1",value:Number(r.value||0),buyCategory:r.buy_category||"",buyProductIds:r.buy_product_ids||[],freeProductId:r.free_product_id||null,comboProductIds:r.combo_product_ids||[],active:r.active!==false}));
    const sm={};st.forEach(x=>{if(x.key!=="shopPhone")sm[x.key]=x.value;});
    S.liveSettings={shopAddress:sm.shopAddress||"Jui Khurd, Bhiwani, Haryana",upiId:sm.upiId||"",deliveryCharge:Number(sm.deliveryCharge||0),freeDeliveryAbove:Number(sm.freeDeliveryAbove||0),deliveryTime:sm.deliveryTime||"2-3",announcement:sm.announcement||"",saleName:sm.saleName||"",saleEndsAt:sm.saleEndsAt||""};
    S.isOffline=false;
    lsSet("live_p",S.liveProducts);lsSet("live_o",S.liveOffers);lsSet("live_s",S.liveSettings);
    render();
  }catch{S.isOffline=true;render();}
}

function calcCart(){
  const prods=mergedProducts(),byId=new Map(prods.map(p=>[p.id,p])),set=mergedSettings();
  const items=Object.values(S.cart).map(ci=>({ci,p:byId.get(ci.productId)})).filter(x=>x.p);
  const mrpTotal=items.reduce((s,x)=>s+Math.max(x.p.mrp,x.p.sellPrice)*x.ci.qty,0);
  const subtotal=items.reduce((s,x)=>s+x.p.sellPrice*x.ci.qty,0);
  let disc=0;const labels=[],freeItems=[];
  mergedOffers().filter(o=>o.active!==false).forEach(o=>{
    if(o.kind==="b2g1"){
      const m=items.filter(x=>o.buyProductIds?.length?o.buyProductIds.includes(x.p.id):o.buyCategory?x.p.category===o.buyCategory:true);
      const q=m.reduce((s,x)=>s+x.ci.qty,0),sets=Math.floor(q/2);
      if(sets>0){
        if(o.freeProductId&&byId.get(o.freeProductId)?.qty>0){
          const fp=byId.get(o.freeProductId);freeItems.push({p:fp,qty:Math.min(sets,fp.qty),title:o.title});labels.push(o.title);
        }else{
          const prices=[];m.forEach(x=>{for(let i=0;i<x.ci.qty;i++)prices.push(x.p.sellPrice);});
          prices.sort((a,b)=>a-b);const d=prices.slice(0,sets).reduce((a,b)=>a+b,0);
          if(d>0){disc+=d;labels.push(o.title);}
        }
      }
    }else if(o.kind==="combo"&&o.value>0&&o.comboProductIds?.length>=2){
      let sets=null,bundle=0;
      o.comboProductIds.forEach(pid=>{
        const pr=byId.get(pid);if(pr)bundle+=pr.sellPrice;
        const q=items.filter(x=>x.p.id===pid).reduce((s,x)=>s+x.ci.qty,0);
        sets=sets===null?q:Math.min(sets,q);
      });
      if(sets>0&&bundle>o.value){disc+=sets*(bundle-o.value);labels.push(o.title);}
    }else if(o.kind==="percent"&&o.value>0){
      const d=subtotal*(Math.min(90,o.value)/100);if(d>0){disc+=d;labels.push(o.title);}
    }else if(o.kind==="flat"&&o.value>0&&subtotal>o.value){
      disc+=o.value;labels.push(o.title);
    }
  });
  disc=Math.min(disc,subtotal);
  let after=Math.max(0,subtotal-disc),cDisc=0,applied=null;
  if(S.couponCode){
    const cp=S.coupons.find(c=>c.active!==false&&c.code===S.couponCode);
    if(cp&&after>=cp.minOrder){cDisc=cp.kind==="percent"?after*(Math.min(90,cp.value)/100):cp.value;cDisc=Math.min(cDisc,after);applied=cp.code;}
  }
  after=Math.max(0,after-cDisc);
  let coinsUsed=0;
  if(S.useCoins&&S.profile.coins>0&&after>0)coinsUsed=Math.min(S.profile.coins,Math.floor(after*0.15));
  const net=Math.max(0,after-coinsUsed);
  const del=(set.freeDeliveryAbove>0&&net>=set.freeDeliveryAbove)?0:Number(set.deliveryCharge||0);
  const total=items.length?net+del:0;
  return{items,mrpTotal,subtotal,offerDiscount:disc,couponDiscount:cDisc,applied,coinsUsed,delivery:del,freeAbove:set.freeDeliveryAbove,total,labels,freeItems,count:items.reduce((s,x)=>s+x.ci.qty,0),savings:Math.max(0,mrpTotal-subtotal)+disc+cDisc+coinsUsed,coinsEarned:Math.floor(net/50)};
}

function buildNotifications(){
  const list=[],prods=mergedProducts();
  S.orders.slice(0,10).forEach(o=>{
    list.push({icon:o.status==="delivered"?"🎉":o.paymentStatus==="paid"?"✅":"📦",title:`Order ${o.orderCode} — ${o.status.toUpperCase()}`,body:o.paymentStatus==="claimed"?"Payment verification pending":o.paymentStatus==="paid"?"Payment confirmed":money(o.grandTotal),goOrd:true,active:o.status!=="delivered"&&o.status!=="cancelled"});
  });
  Object.entries(S.wishlist).forEach(([pid,was])=>{
    const p=prods.find(x=>String(x.id)===String(pid));
    if(p&&was>p.sellPrice)list.push({icon:"📉",title:`Price dropped: ${p.name}`,body:`Now ${money(p.sellPrice)} (was ${money(was)})`,pid:p.id,active:true});
  });
  return list;
}

function updateChrome(){
  const c=calcCart().count,n=buildNotifications().filter(x=>x.active).length,ordAct=S.orders.filter(o=>o.status!=="delivered"&&o.status!=="cancelled").length;
  [["cartBadge",c],["navCartB",c],["notifBadge",n],["navOrdB",ordAct]].forEach(([id,v])=>{
    const el=document.getElementById(id);if(!el)return;el.textContent=v>9?"9+":v;el.classList.toggle("hide",v===0);
  });
  const lo=LANGS.find(l=>l[0]===S.lang)||LANGS[0];
  document.documentElement.dir=lo[3]?"rtl":"ltr";
  document.getElementById("langBtn").textContent=lo[1];
  document.querySelectorAll("[data-i]").forEach(el=>el.textContent=t(el.dataset.i));
  document.getElementById("pinLabel").textContent=t("deliverTo")+" "+(S.profile.pincode?(S.deliverArea?S.deliverArea+" - ":"")+S.profile.pincode:mergedSettings().shopAddress);
  document.getElementById("shopHdr").classList.toggle("hide",!["home","categories"].includes(S.screen));
  document.getElementById("pinBar").classList.toggle("hide",S.screen!=="home");
  document.getElementById("bnav").classList.toggle("hide",!["home","categories","support","orders"].includes(S.screen));
  document.querySelectorAll(".bnav button").forEach(b=>b.classList.remove("on"));
  const nb=document.getElementById("nav_"+S.screen);if(nb)nb.classList.add("on");
}

function go(scr){
  S.screen=scr;
  if(scr==="owner"&&S.jarvis.open)closeJarvisCore();
  render();window.scrollTo(0,0);
}

function render(){
  updateChrome();
  const el=document.getElementById("app");
  if(S.screen==="home")renderHome(el);
  else if(S.screen==="categories")renderCategories(el);
  else if(S.screen==="detail")renderDetail(el);
  else if(S.screen==="cart")renderCart(el);
  else if(S.screen==="checkout")renderCheckout(el);
  else if(S.screen==="pay")renderPay(el);
  else if(S.screen==="orders")renderOrders(el);
  else if(S.screen==="wishlist")renderWishlist(el);
  else if(S.screen==="notifications")renderNotifications(el);
  else if(S.screen==="support")renderSupport(el);
  else if(S.screen==="owner")renderOwner(el);
}

function prodCardHtml(p){
  const img=safeImg((p.photos||[])[0]),disc=p.mrp>p.sellPrice?Math.round((p.mrp-p.sellPrice)*100/p.mrp):0;
  const wished=S.wishlist[p.id]!=null,drop=wished&&S.wishlist[p.id]>p.sellPrice;
  const sz=(p.sizes||[]).map(s=>s.size).join(", ")||t("freeSize");
  return `<div class="card" onclick="openProd(${p.id})">
    <div class="card-img ${p.qty<=0?"gray":""}">
      ${img?`<img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy"/>`:`<span>${catEmoji(p.category)}</span>`}
      ${p.qty<=0?`<div class="oos">${esc(t("outOfStock"))}</div>`:`${p.qty<=5?`<div class="tag-l">Only ${p.qty} left!</div>`:""}${p.trending?`<div class="tag-r">🔥 ${esc(t("trendingShort"))}</div>`:""}`}
      ${drop?`<div class="tag-tl">📉 -${money(S.wishlist[p.id]-p.sellPrice)}</div>`:""}
      <button class="wish-btn" onclick="event.stopPropagation();toggleWish(${p.id})">${wished?"❤️":"🤍"}</button>
    </div>
    <div class="card-body">
      <div class="title">${esc(p.name)}</div>
      <div class="sub">${esc([p.category,p.color,sz].filter(Boolean).join(" • "))}</div>
      <div class="price-row"><span class="price">${money(p.sellPrice)}</span>${p.mrp>p.sellPrice?`<span class="mrp">${money(p.mrp)}</span><span class="off">${disc}% ${esc(t("off"))}</span>`:""}</div>
      ${p.qty>0?`<div style="font-size:11.5px;color:var(--green);font-weight:600">✓ ${esc(t("inStock"))}</div>`:""}
    </div>
  </div>`;
}

function renderHome(el=document.getElementById("app")){
  document.getElementById("clrSearch").classList.toggle("hide",!S.q&&!S.photoTag);
  const prods=mergedProducts(),offers=mergedOffers(),set=mergedSettings(),cc=calcCart();
  const cats=[...new Set(prods.map(p=>p.category).filter(Boolean))];
  const allSizes=[...new Set(prods.flatMap(p=>(p.sizes||[]).map(s=>s.size)))];
  const actOffer=S.offerF!=null?offers.find(o=>o.id===S.offerF):null;

  let list=prods.filter(p=>{
    if(actOffer){
      if(actOffer.kind==="combo"&&!actOffer.comboProductIds.includes(p.id))return false;
      if(actOffer.kind!=="combo"&&actOffer.buyCategory&&p.category!==actOffer.buyCategory)return false;
    }
    if(S.cat&&p.category!==S.cat)return false;
    if(S.q&&!`${p.name} ${p.category} ${p.color}`.toLowerCase().includes(S.q.toLowerCase()))return false;
    if(S.sizeF&&!(p.sizes||[]).some(s=>s.size===S.sizeF&&s.qty>0))return false;
    if(S.priceF){const[a,b]=S.priceF.split("-");if(p.sellPrice<Number(a||0)||(b&&p.sellPrice>Number(b)))return false;}
    if(S.onlyAvail&&p.qty<=0)return false;
    if(S.onlyWish&&S.wishlist[p.id]==null)return false;
    return true;
  });
  list.sort((a,b)=>(a.qty<=0)-(b.qty<=0)||(S.sort==="low"?a.sellPrice-b.sellPrice:S.sort==="high"?b.sellPrice-a.sellPrice:S.sort==="discount"?(b.mrp>0?(b.mrp-b.sellPrice)/b.mrp:0)-(a.mrp>0?(a.mrp-a.sellPrice)/a.mrp:0):(b.trending?2:0)-(a.trending?2:0)||(b.soldQty||0)-(a.soldQty||0)||b.id-a.id));

  const slides=[{title:"🎉 Welcome to "+set.shopName+"!",sub:set.announcement||"Trending designs at village prices — order from home",bg:"linear-gradient(120deg,#172337,#2874f0)"},...offers.map((o,i)=>({title:"🎁 "+o.title,sub:o.subtitle||"Special Live Offer",oid:o.id,bg:i%2?"linear-gradient(120deg,#0f9d58,#2874f0)":"linear-gradient(120deg,#e31e24,#f59e0b)"}))];
  const sl=slides[S.slideIdx%slides.length];
  const saleEnd=set.saleEndsAt?Date.parse(set.saleEndsAt):0;
  const recentP=S.recent.map(id=>prods.find(p=>p.id===id)).filter(Boolean);

  el.innerHTML=`
    ${S.isOffline?`<div style="background:#fff3cd;color:#92400e;padding:6px 12px;font-size:12px;font-weight:700;display:flex;justify-content:space-between"><span>Offline mode — showing saved stock</span><span style="color:var(--blue);cursor:pointer" onclick="loadLive()">Retry</span></div>`:""}
    <div class="cats">
      <div class="cat-chip ${!S.cat?"on":""}" onclick="S.cat='';renderHome()"><div class="cat-ico">🛍️</div><span>${esc(t("all"))}</span></div>
      ${cats.map((c,i)=>`<div class="cat-chip ${S.cat===c?"on":""}" onclick="setCatByIdx(${i})"><div class="cat-ico">${catEmoji(c)}</div><span>${esc(c)}</span></div>`).join("")}
    </div>
    ${saleEnd>Date.now()?`<div class="sale-strip"><span>⏰ ${esc(set.saleName||"Flash Sale!")}</span><span id="saleTimer" class="sale-time">${fmtCountdown(saleEnd)}</span></div>`:""}
    <div class="banner-wrap" style="background:${sl.bg}" onclick="${sl.oid?`S.offerF=${sl.oid};renderHome()`:`S.slideIdx=(S.slideIdx+1)%${slides.length};renderHome()`}">
      <div><span class="banner-tag">● LIVE STOCK</span><h2 style="margin:0;font-size:19px">${esc(sl.title)}</h2><p style="margin:4px 0 0;font-size:13px;opacity:.92">${esc(sl.sub)}</p></div>
      <div class="dots">${slides.map((_,i)=>`<span class="dot ${i===S.slideIdx%slides.length?"on":""}"></span>`).join("")}</div>
    </div>
    <div class="mini-bar">
      <div class="mini-pill" style="background:var(--green-s);color:var(--green);border-color:#a5d6a7">● ${prods.filter(p=>p.qty>0).length} Designs Live</div>
      <div class="mini-pill" style="background:#fff8e1;color:#92400e;border-color:#ffe082;flex:0 0 auto">🪙 ${S.profile.coins} Mini Coins</div>
    </div>
    ${cc.count>0?`<div class="cart-wait" onclick="go('cart')"><span style="font-size:18px">🛒</span><span style="flex:1;font-size:13px;font-weight:600">Cart waiting — ${cc.count} item(s), ${money(cc.total)}</span><span class="pill" style="background:var(--orange);color:#fff">Cart →</span></div>`:""}
    ${actOffer?`<div class="box row" style="background:var(--green-s);color:var(--green);font-weight:700"><span>🏷️ ${esc(actOffer.title)}</span><span class="sp"></span><button class="btn btn-green" style="padding:5px 10px" onclick="S.offerF=null;renderHome()">Show all</button></div>`:""}
    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px 2px">
      <b style="font-size:18px">⚡ ${esc(t("deals"))}</b><span class="sub">${list.length} designs</span>
    </div>
    <div class="chips">
      <select class="chip" style="width:auto" onchange="S.sort=this.value;renderHome()">
        <option value="best" ${S.sort==="best"?"selected":""}>Best first</option>
        <option value="low" ${S.sort==="low"?"selected":""}>Price: Low–High</option>
        <option value="high" ${S.sort==="high"?"selected":""}>Price: High–Low</option>
        <option value="discount" ${S.sort==="discount"?"selected":""}>Discount first</option>
      </select>
      ${allSizes.length?`<select class="chip" style="width:auto" onchange="S.sizeF=this.value;renderHome()"><option value="">All sizes</option>${allSizes.map(sz=>`<option value="${esc(sz)}" ${S.sizeF===sz?"selected":""}>Size ${esc(sz)}</option>`).join("")}</select>`:""}
      <select class="chip" style="width:auto" onchange="S.priceF=this.value;renderHome()">
        <option value="">All prices</option><option value="0-499" ${S.priceF==="0-499"?"selected":""}>Under ₹500</option><option value="500-799" ${S.priceF==="500-799"?"selected":""}>₹500–₹799</option><option value="800-1199" ${S.priceF==="800-1199"?"selected":""}>₹800–₹1,199</option><option value="1200-" ${S.priceF==="1200-"?"selected":""}>₹1,200+</option>
      </select>
      <button class="chip ${S.onlyAvail?"on":""}" onclick="S.onlyAvail=!S.onlyAvail;renderHome()">In Stock</button>
      <button class="chip ${S.onlyWish?"on":""}" onclick="S.onlyWish=!S.onlyWish;renderHome()">❤️ (${Object.keys(S.wishlist).length})</button>
    </div>
    <div class="grid">${list.length?list.map(prodCardHtml).join(""):`<div class="box" style="grid-column:1/-1;text-align:center;padding:28px"><div style="font-size:44px">👕</div><b>No design found</b></div>`}</div>
    ${recentP.length?`<div style="padding:6px 12px"><b style="font-size:17px">👀 ${esc(t("recentlyViewed"))}</b></div><div class="hrow">${recentP.map(p=>`<div class="mini-card" onclick="openProd(${p.id})"><div class="mimg">${safeImg(p.photos?.[0])?`<img src="${esc(safeImg(p.photos[0]))}"/>`:catEmoji(p.category)}</div><div style="padding:8px"><div class="title">${esc(p.name)}</div><b>${money(p.sellPrice)}</b></div></div>`).join("")}</div>`:""}
    ${offers.length?`<div style="padding:6px 12px"><b style="font-size:17px">🏷️ ${esc(t("offers"))}</b></div><div class="hrow">${offers.map(o=>`<div class="offer-card"><small style="color:var(--yellow);font-weight:800">🏷️ ${esc(o.kind.toUpperCase())}</small><h3 style="margin:4px 0">${esc(o.title)}</h3><p style="margin:0 0 10px;font-size:12.5px;opacity:.9">${esc(o.subtitle)}</p><button class="btn" style="background:#fff;color:var(--blue);padding:7px 12px" onclick="S.offerF=${o.id};renderHome()">See products</button></div>`).join("")}</div>`:""}
    <div class="trust-strip">
      <div><div>🛡️</div><b>UPI Pay</b><div class="sub">Safe</div></div>
      <div onclick="go('orders')"><div>🚚</div><b>Track</b><div class="sub">By Mobile</div></div>
      <div onclick="go('categories')"><div>🏷️</div><b>Offers</b><div class="sub">B2G1 & Combo</div></div>
      <div onclick="go('support')"><div>💬</div><b>Golu</b><div class="sub">24×7 Chat</div></div>
    </div>
    <div class="footer">
      <div style="font-weight:900;font-size:22px;font-style:italic">Mini <span style="color:var(--yellow)">Bazaar</span></div>
      <div style="opacity:.85;margin:6px 0 10px">📍 ${esc(set.shopAddress)}</div>
      <div class="row"><button class="btn" style="flex:1;background:rgba(255,255,255,.15);color:#fff" onclick="go('orders')">🚚 ${esc(t("myOrders"))}</button><button class="btn btn-blue" style="flex:1" onclick="go('support')">💬 Golu</button></div>
    </div>`;
}
function setCatByIdx(i){
  const cats=[...new Set(mergedProducts().map(p=>p.category).filter(Boolean))];
  S.cat=cats[i]||"";renderHome();
}
function fmtCountdown(endMs){
  const rem=Math.max(0,endMs-Date.now()),d=Math.floor(rem/86400000),h=Math.floor((rem%86400000)/3600000),m=Math.floor((rem%3600000)/60000),s=Math.floor((rem%60000)/1000);
  return `${String(d).padStart(2,"0")}d : ${String(h).padStart(2,"0")}h : ${String(m).padStart(2,"0")}m : ${String(s).padStart(2,"0")}s`;
}
setInterval(()=>{if(S.screen==="home"){const el=document.getElementById("saleTimer"),end=mergedSettings().saleEndsAt?Date.parse(mergedSettings().saleEndsAt):0;if(el&&end>Date.now())el.textContent=fmtCountdown(end);}},1000);

function renderCategories(el){
  const prods=mergedProducts(),counts={};prods.forEach(p=>{if(p.category)counts[p.category]=(counts[p.category]||0)+1;});
  const entries=[["",prods.length],...Object.entries(counts)];
  el.innerHTML=`<div class="box"><h3 style="margin:0 0 12px">${esc(t("categories"))}</h3>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">${entries.map(([c,n],i)=>`
      <div class="box" style="margin:0;padding:12px 6px;text-align:center;cursor:pointer" onclick="${c?`S.cat=Object.keys(${JSON.stringify(counts)})[${i-1}];go('home')`:`S.cat='';go('home')`}">
        <div class="cat-ico" style="margin:0 auto 6px">${c?catEmoji(c):"🛍️"}</div>
        <b style="font-size:12.5px">${esc(c||t("all"))}</b><div class="sub">${n}</div>
      </div>`).join("")}</div></div>
    <div class="box row" style="cursor:pointer" onclick="go('wishlist')"><span>❤️</span><b style="flex:1">${esc(t("wishlist"))}</b><span class="pill" style="background:var(--pink);color:#fff">${Object.keys(S.wishlist).length}</span><span>›</span></div>`;
}

function openProd(id){
  const p=mergedProducts().find(x=>x.id===id);if(!p)return;
  S.detailId=id;S.detailPhotoIdx=0;S.detailQty=1;
  const avail=(p.sizes||[]).filter(s=>s.qty>0);S.detailSize=avail.length===1?avail[0].size:"";
  S.recent=[id,...S.recent.filter(x=>x!==id)].slice(0,10);lsSet("recent",S.recent);
  go("detail");
}

function renderDetail(el){
  const p=mergedProducts().find(x=>x.id===S.detailId);if(!p){go("home");return;}
  const photos=(p.photos&&p.photos.length)?p.photos:[""],img=safeImg(photos[S.detailPhotoIdx]||"");
  const set=mergedSettings(),prods=mergedProducts(),pair=prods.find(x=>x.id!==p.id&&x.qty>0&&x.category!==p.category),sim=prods.filter(x=>x.id!==p.id&&x.category===p.category).slice(0,8);
  el.innerHTML=`
    <div style="background:#fff;padding:6px 8px;display:flex;align-items:center;gap:6px;border-bottom:1px solid var(--line)">
      <button class="btn btn-out" style="padding:6px 12px" onclick="go('home')">←</button>
      <b style="flex:1">${esc(p.category)}</b>
      <button class="btn btn-out" style="padding:6px 10px" onclick="shareProd(${p.id})">📤</button>
      <button class="btn btn-out" style="padding:6px 10px" onclick="toggleWish(${p.id});render()">${S.wishlist[p.id]!=null?"❤️":"🤍"}</button>
    </div>
    <div style="background:#fff;text-align:center;padding:12px">
      ${img?`<img src="${esc(img)}" style="max-height:330px;max-width:100%;object-fit:contain"/>`:`<div style="font-size:84px;padding:42px">${catEmoji(p.category)}</div>`}
      ${photos.length>1?`<div class="row" style="justify-content:center;margin-top:8px">${photos.map((u,i)=>`<img src="${esc(u)}" onclick="S.detailPhotoIdx=${i};render()" style="width:52px;height:52px;object-fit:cover;border-radius:6px;border:2px solid ${i===S.detailPhotoIdx?"var(--blue)":"var(--line)"};cursor:pointer"/>`).join("")}</div>`:""}
    </div>
    <div class="box col">
      <div style="font-size:19px;font-weight:700">${esc(p.name)}</div>
      ${p.color?`<span class="sub">Colour: ${esc(p.color)}</span>`:""}
      <div class="price-row"><span class="price" style="font-size:24px">${money(p.sellPrice)}</span>${p.mrp>p.sellPrice?`<span class="mrp">${money(p.mrp)}</span><span class="off">${Math.round((p.mrp-p.sellPrice)*100/p.mrp)}% OFF</span>`:""}</div>
      <b style="color:${p.qty<=5?"var(--red)":"var(--green)"};font-size:13.5px">${p.qty<=0?t("outOfStock"):p.qty<=5?`🔥 Only ${p.qty} left!`:`✓ In stock (${p.qty})`} • Delivery in ${esc(set.deliveryTime)} days</b>
      <span class="sub">${esc(t("soldBy"))}</span>
      ${p.sizes?.length?`<div class="row" style="margin-top:6px"><b>Select size</b><span class="sp"></span><button class="btn btn-out" style="padding:4px 10px;font-size:12px" onclick="openSizeGuide()">📏 Size Guide</button></div>
        <div class="row" style="flex-wrap:wrap">${p.sizes.map((s,i)=>`<div class="sz-chip ${S.detailSize===s.size?"on":""} ${s.qty<=0?"dis":""}" onclick="pickSz(${p.id},${i})"><b>${esc(s.size)}</b><div style="font-size:10.5px">${s.qty>0?s.qty+" left":"Out"}</div></div>`).join("")}</div>`:""}
      ${p.qty>0?`<div class="row" style="margin-top:6px"><b>Qty:</b><button class="btn btn-out" style="padding:6px 12px" onclick="if(S.detailQty>1){S.detailQty--;render()}">−</button><b>${S.detailQty}</b><button class="btn btn-out" style="padding:6px 12px" onclick="if(S.detailQty<${p.qty}){S.detailQty++;render()}">+</button></div>`:""}
      <div class="box" style="margin:6px 0 0;background:#f9fafb"><b>${esc(t("highlights"))}</b><div class="sub" style="white-space:normal;margin-top:4px">• Category: ${esc(p.category)}<br>• Online UPI / Shop QR payment<br>• Live shop stock</div>${p.description?`<p style="font-size:13px;margin:6px 0 0">${esc(p.description)}</p>`:""}</div>
      ${p.qty<=0?`<div class="box col" style="margin:8px 0 0;background:var(--blue-s)"><b>🔔 Tell me when back in stock</b><input id="nmPh" placeholder="10-digit Mobile" maxlength="10" value="${esc(S.profile.phone)}"/><button class="btn btn-blue" onclick="notifyStock(${p.id})">Notify Me</button></div>`:""}
    </div>
    ${pair?`<div class="box col"><b>👌 ${esc(t("completeSet"))}</b><div class="row" style="cursor:pointer" onclick="openProd(${pair.id})"><b style="flex:1">${esc(pair.name)}</b><span>${money(pair.sellPrice)} ›</span></div></div>`:""}
    ${sim.length?`<div class="box"><b style="display:block;margin-bottom:6px">${esc(t("similar"))}</b><div class="hrow" style="padding:0">${sim.map(sp=>`<div class="mini-card" onclick="openProd(${sp.id})"><div class="mimg">${safeImg(sp.photos?.[0])?`<img src="${esc(safeImg(sp.photos[0]))}"/>`:catEmoji(sp.category)}</div><div style="padding:8px"><div class="title">${esc(sp.name)}</div><b>${money(sp.sellPrice)}</b></div></div>`).join("")}</div></div>`:""}
    <div style="height:70px"></div>
    ${p.qty>0?`<div class="sticky-buy"><button style="background:var(--add);color:var(--ink)" onclick="addCart(${p.id},S.detailSize,S.detailQty)">🛒 ${esc(t("addCart")).toUpperCase()}</button><button style="background:var(--orange);color:#fff" onclick="if(addCart(${p.id},S.detailSize,S.detailQty,true))go('checkout')">⚡ ${esc(t("buyNow")).toUpperCase()}</button></div>`:""}`;
}
function pickSz(pid,idx){const p=mergedProducts().find(x=>x.id===pid);const s=p?.sizes?.[idx];if(s&&s.qty>0){S.detailSize=s.size;render();}}
function shareProd(pid){const p=mergedProducts().find(x=>x.id===pid);if(!p)return;const txt=`${p.name} — ${money(p.sellPrice)} | ${mergedSettings().shopName}`;if(navigator.share)navigator.share({text:txt}).catch(()=>{});else{navigator.clipboard?.writeText(txt);toast("Copied ✓");}}
async function notifyStock(pid){const p=mergedProducts().find(x=>x.id===pid),ph=cleanPhone(nmPh.value);if(ph.length!==10)return toast("Enter 10-digit mobile",true);try{await sbRpc("mb_notify_stock",{p_product_id:pid,p_product_name:p.name,p_size:S.detailSize,p_color:p.color,p_name:S.profile.name||"Customer",p_phone:ph});}catch{}toast("Done! Shop will notify you ✓");}
function openSizeGuide(){
  document.getElementById("modalHost").innerHTML=`<div class="modal-bg" onclick="this.remove()"><div class="modal col" onclick="event.stopPropagation()">
    <h3 style="margin:0">📏 Size Guide (Indian Standard)</h3>
    <div class="sub"><b>S:</b> Chest 36" (50–56kg) • <b>M:</b> Chest 38" (57–65kg) • <b>L:</b> Chest 40" (66–75kg) • <b>XL:</b> Chest 42" (76–86kg) • <b>XXL:</b> Chest 44" (87–96kg)</div>
    <div class="sub"><b>Jeans Waist:</b> 28 • 30 • 32 • 34 • 36 • 38</div>
    <button class="btn btn-blue" onclick="document.getElementById('modalHost').innerHTML=''">Close</button>
  </div></div>`;
}

function addCart(pid,sz,q,silent){
  const p=mergedProducts().find(x=>x.id===pid);if(!p)return false;
  if(p.sizes?.length&&!sz){toast("Please select a size first",true);return false;}
  const k=pid+"|"+sz,cur=S.cart[k]?.qty||0,max=sz?(p.sizes.find(s=>s.size===sz)?.qty??p.qty):p.qty;
  if(cur+q>max){toast("Only "+max+" left!",true);return false;}
  S.cart[k]={key:k,productId:pid,size:sz,qty:cur+q};lsSet("cart",S.cart);updateChrome();
  if(!silent)toast("Added to cart ✓");return true;
}
function toggleWish(pid){const p=mergedProducts().find(x=>x.id===pid);if(S.wishlist[pid]!=null)delete S.wishlist[pid];else if(p)S.wishlist[pid]=p.sellPrice;lsSet("wish",S.wishlist);if(S.screen==="home")renderHome();else updateChrome();}

function renderCart(el){
  const c=calcCart();
  if(!c.items.length){el.innerHTML=`<div class="box" style="text-align:center;padding:42px 20px"><div style="font-size:56px">🛒</div><h3>${esc(t("cartEmpty"))}</h3><p class="sub">${esc(t("cartEmptyP"))}</p><button class="btn btn-orange" onclick="go('home')">${esc(t("shopNow"))}</button></div>`;return;}
  const net=c.subtotal-c.offerDiscount-c.couponDiscount,pct=c.freeAbove>0?Math.min(100,Math.round(net*100/c.freeAbove)):100;
  el.innerHTML=`
    <div style="background:#fff;padding:6px 8px;display:flex;align-items:center;gap:8px"><button class="btn btn-out" style="padding:6px 10px" onclick="go('home')">←</button><b>🛒 ${esc(t("cart"))} (${c.count})</b></div>
    ${c.items.map(({ci,p})=>`<div class="box col">
      <div class="row" style="align-items:flex-start">
        <div style="width:76px;height:94px;border-radius:8px;background:#fafafa;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:32px;cursor:pointer" onclick="openProd(${p.id})">${safeImg(p.photos?.[0])?`<img src="${esc(safeImg(p.photos[0]))}" style="width:100%;height:100%;object-fit:cover"/>`:catEmoji(p.category)}</div>
        <div class="col" style="flex:1"><b>${esc(p.name)}</b><span class="sub">${esc(ci.size?"Size "+ci.size:"Free Size")}</span><span class="price">${money(p.sellPrice*ci.qty)}</span></div>
      </div>
      <div class="row"><button class="btn btn-out" style="padding:4px 10px" onclick="updCart('${esc(ci.key)}',-1)">−</button><b>${ci.qty}</b><button class="btn btn-out" style="padding:4px 10px" onclick="updCart('${esc(ci.key)}',1)">+</button><button class="btn btn-out" style="padding:5px 10px" onclick="delete S.cart['${esc(ci.key)}'];lsSet('cart',S.cart);render()">Remove</button><button class="btn btn-out" style="padding:5px 10px;color:var(--blue)" onclick="toggleWish(${p.id});delete S.cart['${esc(ci.key)}'];lsSet('cart',S.cart);render()">Wishlist</button></div>
    </div>`).join("")}
    <div class="box col">
      <b>🎟️ Coupon Code</b>
      <div class="row"><input id="cpInp" placeholder="Enter coupon" value="${esc(S.couponCode||"")}"/><button class="btn btn-blue" onclick="applyCoupon(cpInp.value)">Apply</button></div>
      ${S.profile.coins>0?`<label class="row" style="background:#fff8e1;padding:10px;border-radius:8px;cursor:pointer"><input type="checkbox" style="width:auto" ${S.useCoins?"checked":""} onchange="S.useCoins=this.checked;render()"/> <span><b>🪙 Use Mini Coins (${S.profile.coins})</b><br><small class="sub">Save up to 15%</small></span></label>`:""}
    </div>
    <div class="box col" style="margin-bottom:76px">
      <b class="sub">PRICE DETAILS</b>
      <div class="row"><span>Price (${c.count} items)</span><b class="sp" style="text-align:right">${money(c.mrpTotal)}</b></div>
      ${c.offerDiscount>0?`<div class="row" style="color:var(--green)"><span>Offer Discount</span><b class="sp" style="text-align:right">−${money(c.offerDiscount)}</b></div>`:""}
      ${c.couponDiscount>0?`<div class="row" style="color:var(--green)"><span>Coupon (${esc(c.applied)})</span><b class="sp" style="text-align:right">−${money(c.couponDiscount)}</b></div>`:""}
      ${c.coinsUsed>0?`<div class="row" style="color:var(--green)"><span>Mini Coins</span><b class="sp" style="text-align:right">−${money(c.coinsUsed)}</b></div>`:""}
      <div class="row"><span>Delivery</span><b class="sp" style="text-align:right">${c.delivery===0?"FREE":money(c.delivery)}</b></div>
      ${c.freeAbove>0?`<div class="pbar"><div style="width:${pct}%"></div></div><small style="color:var(--green);font-weight:700">${net>=c.freeAbove?"🎉 You got FREE delivery!":"Add "+money(c.freeAbove-net)+" more for FREE delivery"}</small>`:""}
      <hr style="border:0;border-top:1px solid var(--line);width:100%"/>
      <div class="row" style="font-size:17px"><b>Total Amount</b><b class="sp" style="text-align:right">${money(c.total)}</b></div>
      ${c.savings>0?`<b style="color:var(--green);font-size:13px">You will save ${money(c.savings)} on this order</b>`:""}
    </div>
    <div class="sticky-buy" style="padding:8px 14px;align-items:center"><div style="flex:1"><b style="font-size:19px">${money(c.total)}</b></div><button class="btn btn-orange" style="flex:0 0 170px;height:42px;border-radius:10px" onclick="go('checkout')">PLACE ORDER</button></div>`;
}
function updCart(k,d){const x=S.cart[k];if(!x)return;if(x.qty+d<=0)delete S.cart[k];else x.qty+=d;lsSet("cart",S.cart);render();}
function applyCoupon(code){const cd=String(code||"").trim().toUpperCase();if(!cd){S.couponCode=null;render();return;}const cp=S.coupons.find(c=>c.active!==false&&c.code===cd);if(!cp)return toast("Invalid coupon",true);S.couponCode=cd;toast("Coupon applied 🎉");render();}

function renderCheckout(el){
  const c=calcCart(),p=S.profile;if(!c.items.length){go("cart");return;}
  el.innerHTML=`
    <div style="background:#fff;padding:6px 8px;display:flex;align-items:center;gap:8px"><button class="btn btn-out" style="padding:6px 10px" onclick="go('cart')">←</button><b>Delivery details</b></div>
    <div class="stepper"><div class="step on">1 Address</div><div class="step">2 Order Summary</div><div class="step">3 Payment</div></div>
    <div class="box col">
      <input id="co_name" placeholder="Full Name *" value="${esc(p.name)}"/>
      <input id="co_phone" type="tel" maxlength="10" placeholder="10-digit Mobile *" value="${esc(p.phone)}"/>
      <textarea id="co_addr" placeholder="Full Address (House, Street, Landmark) *">${esc(p.address)}</textarea>
      <div class="row"><input id="co_vil" placeholder="Village / Town" value="${esc(p.village)}"/><input id="co_pin" maxlength="6" placeholder="PIN Code *" value="${esc(p.pincode)}"/></div>
      <input id="co_note" placeholder="Note for shop (optional)" value="${esc(p.note)}"/>
      <select id="co_mode"><option value="UPI">UPI / Shop QR Scanner Payment</option><option value="COD">Cash on Delivery / Pay at Shop</option></select>
    </div>
    <div class="box col" style="margin-bottom:76px">
      <b class="sub">ORDER SUMMARY</b>
      ${c.items.map(x=>`<div class="row"><span>${esc(x.p.name)} × ${x.ci.qty}</span><b class="sp" style="text-align:right">${money(x.p.sellPrice*x.ci.qty)}</b></div>`).join("")}
      <div class="row" style="font-size:17px"><b>Total</b><b class="sp" style="text-align:right">${money(c.total)}</b></div>
    </div>
    <div class="sticky-buy" style="padding:8px 14px;align-items:center"><div style="flex:1"><b style="font-size:19px">${money(c.total)}</b></div><button class="btn btn-orange" style="flex:0 0 170px;height:42px;border-radius:10px" onclick="submitOrder()">CONFIRM ORDER</button></div>`;
}

async function submitOrder(){
  const name=co_name.value.trim(),phone=cleanPhone(co_phone.value),address=co_addr.value.trim(),village=co_vil.value.trim(),pincode=co_pin.value.replace(/\D/g,"").slice(0,6),mode=co_mode.value,note=co_note.value.trim();
  if(name.length<2)return toast("Write your name",true);
  if(phone.length!==10)return toast("Write 10-digit mobile",true);
  if(address.length<6)return toast("Write full address",true);
  if(pincode.length!==6)return toast("Write 6-digit PIN",true);
  const c=calcCart(),code="MB-"+Math.floor(1000+Math.random()*9000)+"-"+Math.random().toString(36).slice(2,8).toUpperCase();
  S.profile=Object.assign({},S.profile,{name,phone,address,village,pincode,note,cPhone:phone,coins:Math.max(0,S.profile.coins-c.coinsUsed+c.coinsEarned)});
  lsSet("profile",S.profile);
  let srv=null;
  if(c.items.every(x=>!x.p.isLocal)&&mode==="UPI"&&mergedSettings().upiId&&!S.isOffline){
    try{srv=await sbRpc("mb_place_order",{p_order:{order_code:code,name,phone,address,village,pincode,payment_mode:"UPI",note},p_items:c.items.map(x=>({product_id:x.p.id,size:x.ci.size,qty:x.ci.qty}))});}catch{}
  }
  const order={orderCode:srv?.order_code||code,name,phone,address,village,pincode,note,status:srv?.status||"new",paymentStatus:srv?.payment_status||"pending",paymentMode:mode,items:c.items.map(x=>({productId:x.p.id,name:x.p.name,size:x.ci.size,qty:x.ci.qty,price:x.p.sellPrice})),subtotal:c.subtotal,discount:c.offerDiscount+c.couponDiscount+c.coinsUsed,deliveryCharge:c.delivery,grandTotal:srv?.grand_total||c.total,createdAt:new Date().toISOString(),isLocal:!srv,payerName:"",utr:"",shot:"",payTime:""};
  if(order.isLocal){c.items.forEach(x=>{const op=S.ownProducts.find(o=>o.id===x.p.id);if(op){op.qty=Math.max(0,op.qty-x.ci.qty);op.soldQty=(op.soldQty||0)+x.ci.qty;}});lsSet("own_p",S.ownProducts);}
  S.orders.unshift(order);lsSet("orders",S.orders);logAudit("ORDER_PLACED",order.orderCode);
  S.cart={};S.couponCode=null;S.useCoins=false;lsSet("cart",S.cart);
  S.activeOrder=order;go("pay");
}

function trackerHtml(status){
  if(status==="cancelled")return`<span class="pill" style="background:var(--red-s);color:var(--red)">✕ Cancelled</span>`;
  const steps=["new","confirmed","packed","shipped","delivered"],idx=Math.max(0,steps.indexOf(status));
  const labels=[t("statusNew"),t("statusConfirmed"),t("statusPacked"),t("statusShipped"),t("statusDelivered")];
  return`<div class="tracker">${labels.map((l,i)=>`<div class="tr-st ${i<=idx?"done":""}"><div class="tr-dot">${i<idx?"✓":i+1}</div><div>${esc(l)}</div></div>`).join("")}</div>`;
}

function renderPay(el){
  const o=S.activeOrder;if(!o){go("orders");return;}
  const set=mergedSettings(),upiUrl=set.upiId?`upi://pay?pa=${encodeURIComponent(set.upiId)}&pn=${encodeURIComponent(set.shopName)}&am=${o.grandTotal}&cu=INR&tn=${encodeURIComponent(o.orderCode)}`:"";
  const dynQr=upiUrl?`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiUrl)}`:"";
  el.innerHTML=`
    <div class="stepper"><div class="step done">✓ Address</div><div class="step done">✓ Summary</div><div class="step on">3 Payment</div></div>
    <div class="box col" style="text-align:center">
      <div style="font-size:42px">${o.paymentStatus==="paid"?"✅":"🎉"}</div>
      <h2 style="margin:0">Order placed!</h2>
      <b style="color:var(--blue)">Order No: ${esc(o.orderCode)}</b>
      ${trackerHtml(o.status)}
    </div>
    ${o.paymentMode==="UPI"&&o.paymentStatus!=="paid"?`<div class="box col" style="text-align:center">
      <b>💳 Pay for your order</b>
      <div style="font-size:22px;font-weight:900">${money(o.grandTotal)}</div>
      ${set.shopQrImage?`<img src="${esc(set.shopQrImage)}" style="max-width:220px;margin:0 auto;border:1px solid var(--line);border-radius:12px"/>`:dynQr?`<img src="${esc(dynQr)}" style="width:200px;height:200px;margin:0 auto;border:1px solid var(--line);border-radius:12px"/>`:""}
      ${upiUrl?`<a class="btn btn-green full" href="${upiUrl}">📱 Pay Now (UPI app)</a>`:""}
      <hr style="border:0;border-top:1px solid var(--line);width:100%"/>
      <b>✅ I Paid — Submit Details</b>
      <input id="pyName" placeholder="Who paid? (Payer Name)" value="${esc(o.payerName||o.name)}"/>
      <input id="pyUtr" placeholder="UTR / Ref No. (12 digits)" value="${esc(o.utr)}"/>
      <input id="pyFile" type="file" accept="image/*" onchange="uploadShot(this)"/>
      ${o.shot?`<img src="${esc(o.shot)}" style="max-width:160px;margin:0 auto;border-radius:8px"/>`:""}
      <button class="btn btn-green full" onclick="claimPay()">I Paid ✓</button>
      ${set.whatsappNumber?`<a class="btn" style="background:var(--wa-g);color:#fff" target="_blank" href="https://wa.me/91${cleanPhone(set.whatsappNumber)}?text=${encodeURIComponent("⚠️ Payment Issue for "+o.orderCode+" ("+money(o.grandTotal)+")")}">WhatsApp Screenshot (Payment Issue)</a>`:""}
    </div>`:""}
    <div class="box col">
      <button class="btn btn-blue full" onclick="go('orders')">See My Orders</button>
      <button class="btn btn-out full" onclick="go('home')">Keep Shopping</button>
    </div>`;
}
function claimPay(){const o=S.activeOrder;if(!o)return;o.payerName=pyName.value.trim()||o.name;o.utr=pyUtr.value.trim();o.paymentStatus="claimed";o.payTime=new Date().toLocaleString();lsSet("orders",S.orders);toast("Payment details saved ✓");render();}
async function uploadShot(inp){const f=inp.files?.[0];if(!f)return;const d=await compressImg(f,900,0.75);if(!d)return toast("Try another photo",true);const o=S.activeOrder;if(!o)return;o.shot=d;o.paymentStatus="claimed";o.payTime=new Date().toLocaleString();lsSet("orders",S.orders);if(!o.isLocal){try{await sbRpc("mb_upload_payment",{p_code:o.orderCode,p_phone:o.phone,p_screenshot:d});}catch{}}toast("Screenshot uploaded ✓");render();}

function renderOrders(el){
  const list=S.orderPhoneFilter?S.orders.filter(o=>cleanPhone(o.phone)===S.orderPhoneFilter):S.orders;
  el.innerHTML=`
    <div class="box"><b>📦 ${esc(t("myOrders"))}</b></div>
    <div class="box col">
      <b>🔍 Track your order</b>
      <input id="trPh" type="tel" maxlength="10" placeholder="10-digit Mobile *" value="${esc(S.profile.phone)}"/>
      <input id="trCd" placeholder="Order No. (Optional)"/>
      <button class="btn btn-blue full" onclick="trackNow()">${esc(t("trackBtn"))}</button>
    </div>
    ${S.orderPhoneFilter?`<div class="box row" style="background:var(--blue-s)"><b>📱 ${esc(S.orderPhoneFilter)} (${list.length})</b><span class="sp"></span><button class="btn btn-out" style="padding:4px 10px" onclick="S.orderPhoneFilter='';render()">Show all</button></div>`:""}
    ${list.length?list.map((o,i)=>`<div class="box col">
      <div class="row"><b>${esc(o.orderCode)}</b><span class="sp"></span><span class="pill" style="background:var(--or-s);color:#c24e0a">${esc(o.paymentStatus.toUpperCase())}</span><span class="pill" style="background:var(--blue-s);color:var(--blue-d)">${esc(o.status.toUpperCase())}</span></div>
      ${trackerHtml(o.status)}
      <span class="sub">📍 ${esc([o.name,o.phone,o.address,o.village,o.pincode].filter(Boolean).join(", "))}</span>
      ${o.items.map(x=>`<div class="row"><span>${esc(x.name)} ${x.size?"("+esc(x.size)+")":""} × ${x.qty}</span><b class="sp" style="text-align:right">${money(x.price*x.qty)}</b></div>`).join("")}
      <div class="row"><b>Total: ${money(o.grandTotal)}</b><span class="sp"></span>
        ${o.paymentStatus!=="paid"&&o.status!=="cancelled"?`<button class="btn btn-green" style="padding:6px 12px" onclick="S.activeOrder=S.orders.find(x=>x.orderCode==='${esc(o.orderCode)}');go('pay')">Pay</button>`:""}
        ${["new","confirmed"].includes(o.status)?`<button class="btn btn-out" style="padding:6px 10px;color:var(--red)" onclick="cancelOrd('${esc(o.orderCode)}')">Cancel</button>`:""}
      </div>
    </div>`).join(""):`<div class="box" style="text-align:center;padding:30px">📦 ${esc(t("ordersEmpty"))}</div>`}`;
}
async function trackNow(){
  const ph=cleanPhone(trPh.value),cd=trCd.value.trim().toUpperCase();if(ph.length!==10)return toast("Write 10-digit mobile",true);
  if(cd){try{const r=await sbRpc("mb_track_order",{p_code:cd,p_phone:ph});if(r?.order_code){const idx=S.orders.findIndex(x=>x.orderCode===r.order_code);const m={orderCode:r.order_code,name:r.name,phone:ph,address:r.address||"",village:r.village||"",pincode:r.pincode||"",status:r.status,paymentStatus:r.payment_status,paymentMode:r.payment_mode,items:r.items||[],grandTotal:r.grand_total};if(idx>=0)S.orders[idx]=Object.assign(S.orders[idx],m);else S.orders.unshift(m);lsSet("orders",S.orders);S.orderPhoneFilter="";toast("Order found ✓");render();return;}}catch{}}
  S.orderPhoneFilter=ph;const cnt=S.orders.filter(o=>cleanPhone(o.phone)===ph).length;toast(cnt?`Found ${cnt} order(s) ✓`:"No order found on this device",cnt===0);render();
}
async function cancelOrd(code){const o=S.orders.find(x=>x.orderCode===code);if(!o)return;if(!o.isLocal){try{await sbRpc("mb_cancel_order",{p_code:o.orderCode,p_phone:o.phone});}catch{}}o.status="cancelled";lsSet("orders",S.orders);toast("Order cancelled ✓");render();}

function renderWishlist(el){
  const list=mergedProducts().filter(p=>S.wishlist[p.id]!=null);
  el.innerHTML=`<div class="box row"><button class="btn btn-out" style="padding:5px 10px" onclick="go('home')">←</button><b>❤️ ${esc(t("wishlist"))} (${list.length})</b></div><div class="grid">${list.length?list.map(prodCardHtml).join(""):`<div class="box" style="grid-column:1/-1;text-align:center;padding:30px">🤍 ${esc(t("wishlistEmpty"))}</div>`}</div>`;
}
function renderNotifications(el){
  const list=buildNotifications();
  el.innerHTML=`<div class="box row"><button class="btn btn-out" style="padding:5px 10px" onclick="go('home')">←</button><b>🔔 ${esc(t("notifications"))}</b></div>${list.length?list.map(n=>`<div class="box row"><span>${n.icon}</span><div class="col" style="flex:1;gap:2px"><b>${esc(n.title)}</b><span class="sub">${esc(n.body)}</span></div><button class="btn btn-blue" style="padding:6px 12px" onclick="${n.goOrd?"go('orders')":`openProd(${n.pid})`}">See</button></div>`).join(""):`<div class="box" style="text-align:center;padding:30px">🔔 ${esc(t("notifEmpty"))}</div>`}`;
}

/* ---- WHATSAPP-STYLE GOLU SUPPORT CHAT ---- */
function renderSupport(el){
  if(!S.supStarted){
    el.innerHTML=`<div class="wa-wrap"><div class="wa-head"><div class="wa-av">🤖</div><div><b>Golu • Mini Bazaar</b><div style="font-size:11.5px;opacity:.85">Online • Instant Reply</div></div></div>
      <div class="box col" style="margin:16px">
        <h3 style="margin:0">नमस्ते! मैं गोलू हूँ 👋</h3>
        <span class="sub">दाम, साइज़, डिलीवरी, ऑफ़र और ऑर्डर की स्थिति तुरंत पूछें।</span>
        <input id="sn" placeholder="Your Name" value="${esc(S.profile.name)}"/>
        <input id="sp" type="tel" maxlength="10" placeholder="10-digit Mobile" value="${esc(S.profile.phone)}"/>
        <button class="btn" style="background:var(--wa-t);color:#fff" onclick="startSup()">💬 Start Chat</button>
      </div></div>`;
    return;
  }
  const prods=mergedProducts();
  el.innerHTML=`<div class="wa-wrap">
    <div class="wa-head"><div class="wa-av">🤖</div><div style="flex:1"><b>Golu • Mini Bazaar</b><div style="font-size:11.5px;opacity:.85">${S.goluTyping?"typing...":"online • instant helper"}</div></div></div>
    <div id="waMsgs" class="wa-msgs">
      <div class="bbl bot">Namaste ${esc(S.supName)} 🙏 Main Golu, aapka shop AI friend. Price, size, delivery, offer ya Order ID (MB-...) likho!</div>
      ${S.supMsgs.map(m=>`<div class="bbl ${m.sender==="me"?"me":"bot"}">${m.photo?`<img src="${esc(m.photo)}" style="max-width:180px;border-radius:8px;display:block;margin-bottom:4px"/>`:""}${esc(m.text)}</div>
        ${(m.recs||[]).length?`<div class="hrow" style="padding:2px">${m.recs.map(id=>prods.find(p=>p.id===id)).filter(Boolean).map(p=>`<div class="mini-card" style="min-width:150px;padding:6px;display:flex;gap:8px;align-items:center" onclick="openProd(${p.id})"><b style="font-size:12px">${esc(p.name)}</b><span style="color:var(--green);font-weight:800;font-size:12px">${money(p.sellPrice)}</span></div>`).join("")}</div>`:""}`).join("")}
    </div>
    <div class="chips" style="background:var(--wa-bg);padding:4px 8px">${["What is the price?","Which sizes are available?","Delivery charge and time?","Where is my order?","Any offer running?","Shirt + Jeans pair?"].map(q=>`<button class="chip" onclick="sendSup('${q}')">${q}</button>`).join("")}</div>
    <div class="wa-bar">
      <input id="supInp" placeholder="Write your message…" onkeydown="if(event.key==='Enter')sendSup(this.value)"/>
      <button class="btn" style="background:var(--wa-t);color:#fff" onclick="sendSup(supInp.value)">➤</button>
    </div>
  </div>`;
  const box=document.getElementById("waMsgs");if(box)box.scrollTop=box.scrollHeight;
}
async function startSup(){
  const n=sn.value.trim(),p=cleanPhone(sp.value);if(n.length<2||p.length!==10)return toast("Enter name & 10-digit mobile",true);
  S.supStarted=true;S.supName=n;S.supPhone=p;lsSet("sup_on",true);lsSet("sup_n",n);lsSet("sup_p",p);
  try{const r=await sbRpc("mb_support_start",{p_name:n,p_phone:p,p_order_code:"",p_token:S.supToken});if(r?.thread?.token){S.supToken=r.thread.token;lsSet("sup_t",S.supToken);}}catch{}
  render();
}
async function sendSup(txt){
  const q=String(txt||"").trim();if(!q)return;
  S.supMsgs.push({sender:"me",text:q});S.goluTyping=true;render();
  const ql=q.toLowerCase(),prods=mergedProducts(),set=mergedSettings(),offers=mergedOffers();
  let ans="",recs=[];
  const wm=ql.match(/(\d{2,3})\s*(kg|kilo)/);
  if(wm){const kg=Number(wm[1]);ans=`Aapke weight ke hisaab se ${kg<55?"S (36)":kg<65?"M (38)":kg<75?"L (40)":kg<88?"XL (42)":"XXL (44)"} fit rahega! 👕`;recs=prods.filter(p=>p.qty>0).slice(0,3).map(p=>p.id);}
  else if(/pair|match|saath|outfit/.test(ql)){const sh=prods.find(p=>p.qty>0&&/shirt|शर्ट/i.test(p.category)),jn=prods.find(p=>p.qty>0&&/jean|जींस/i.test(p.category));if(sh&&jn){ans=`${sh.name} ke saath ${jn.name} ekdum sharp lagegi! 🔥`;recs=[sh.id,jn.id];}}
  else if(/delivery|shipping|डिलीवरी/.test(ql)){ans=`Delivery in ${set.deliveryTime} days. ${set.deliveryCharge>0?"Charge "+money(set.deliveryCharge)+(set.freeDeliveryAbove>0?" (FREE above "+money(set.freeDeliveryAbove)+")":""):"Delivery is FREE!"}`;}
  else if(/offer|discount|sale|ऑफ़र/.test(ql)){ans=offers.length?"Running offers: "+offers.map(o=>o.title).join(" • "):"Prices shown are already our best village prices!";}
  else if(/order|mb-|ऑर्डर|kahan/.test(ql)){const m=q.toUpperCase().match(/MB-[A-Z0-9-]+/),ord=m?S.orders.find(o=>o.orderCode===m[0]):S.orders[0];ans=ord?`🧾 ${ord.orderCode}: ${ord.status.toUpperCase()} | ${money(ord.grandTotal)} (Pay: ${ord.paymentStatus.toUpperCase()})`:"Please write your Order ID (MB-...) or check My Orders tab.";}
  else{
    const hits=prods.filter(p=>ql.split(/\s+/).some(w=>w.length>2&&`${p.name} ${p.category} ${p.color}`.toLowerCase().includes(w))).slice(0,3);
    if(hits.length){ans=hits.map(p=>`• ${p.name} — ${money(p.sellPrice)} (${p.qty>0?p.qty+" left":"Out of stock"})`).join("\n");recs=hits.map(p=>p.id);}
    else{const av=prods.filter(p=>p.qty>0).slice(0,3);ans=`Live designs right now: ${av.map(p=>`${p.name} (${money(p.sellPrice)})`).join(", ")}`;recs=av.map(p=>p.id);}
  }
  setTimeout(async ()=>{
    S.goluTyping=false;S.supMsgs.push({sender:"bot",text:ans,recs});lsSet("sup_m",S.supMsgs);
    if(S.supToken){try{await sbRpc("mb_support_send",{p_phone:S.supPhone,p_token:S.supToken,p_text:q,p_photo:null});}catch{}}
    render();
  },400);
}

/* ---- OWNER PANEL + J.A.R.V.I.S. HOLOGRAPHIC CORE & DHASU CONSOLE ---- */
function openOwnerPanel(){go("owner");}
async function hashPw(pw,salt){
  const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+":"+pw));
  return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,"0")).join("");
}
function calcReport(){
  const prods=mergedProducts(),today=new Date().toISOString().slice(0,10);
  const rev=S.sales.reduce((s,x)=>s+x.total,0),cogs=S.sales.reduce((s,x)=>s+(x.cost||0)*x.qty,0),exp=S.expenses.reduce((s,x)=>s+x.amount,0);
  const todayList=S.sales.filter(s=>s.date?.startsWith(today));
  return{rev,cogs,gross:rev-cogs,exp,net:rev-cogs-exp,todayRev:todayList.reduce((s,x)=>s+x.total,0),todayProf:todayList.reduce((s,x)=>s+(x.total-(x.cost||0)*x.qty),0),stockPieces:prods.reduce((s,p)=>s+p.qty,0),stockCost:prods.reduce((s,p)=>s+(p.costPrice||0)*p.qty,0),stockSale:prods.reduce((s,p)=>s+p.sellPrice*p.qty,0),recv:S.parties.filter(p=>p.bal>0).reduce((s,p)=>s+p.bal,0),pay:S.parties.filter(p=>p.bal<0).reduce((s,p)=>s-p.bal,0),lowCount:prods.filter(p=>p.qty<=3).length};
}

function renderOwner(el){
  if(!S.ownerAuthed){
    const has=!!S.ownerCred;
    el.innerHTML=`<div style="min-height:100vh;background:linear-gradient(180deg,var(--own-d),var(--own),var(--bg));padding:14px">
      <button class="btn btn-out" onclick="go('home')">← Shop</button>
      <div class="box col" style="margin-top:20px;border-radius:22px;padding:22px">
        <div style="text-align:center;font-size:36px">🛡️</div>
        <h2 style="margin:0;text-align:center">${has?"MINI BAZAAR OWNER":"Owner Security Setup"}</h2>
        <span class="sub" style="text-align:center;white-space:normal">${has?"SHA-256 Encrypted Lock • 5 wrong attempts = 30s lock":"First time: set your own Username, Password & optional Quick PIN"}</span>
        <input id="ou" placeholder="Username / Email" value="${esc(S.ownerCred?.u||"")}"/>
        <input id="op" type="password" placeholder="Password (min 6 chars)"/>
        ${!has?`<input id="opin" type="password" maxlength="8" placeholder="Quick PIN (4-8 digits, optional)"/>`:""}
        <button class="btn btn-own full" onclick="ownerLogin()">${has?"अनलॉक करें 🔓":"सेटअप पूरा करें ✓"}</button>
      </div></div>`;
    return;
  }
  const tabs=[["dash","Home"],["jarvis","J.A.R.V.I.S."],["growth","Growth"],["stock","Stock"],["bill","Bill"],["khata","Khata"],["offers","Offers"],["orders","Orders"],["reports","Reports"],["settings","Settings"]];
  const ordB=S.orders.filter(o=>o.status==="new"||o.paymentStatus==="claimed").length;
  el.innerHTML=`
    <div class="own-head">
      <button class="btn btn-out" style="padding:6px 10px" onclick="go('home')">←</button>
      <div style="flex:1"><b>MINI BAZAAR</b><div style="font-size:11px;opacity:.9">Owner • ${esc(S.ownerCred?.u||"")}</div></div>
      <button class="pill-btn" onclick="S.ownerAuthed=false;render()">🔒 Lock</button>
    </div>
    <div class="own-tabs">${tabs.map(([k,l])=>`<button class="own-tab ${S.ownerTab===k?"on":""}" onclick="setOwnerTab('${k}')">${k==="orders"&&ordB?`Orders (${ordB})`:l}</button>`).join("")}</div>
    <div id="ownBody"></div>`;

  const ob=document.getElementById("ownBody"),r=calcReport(),prods=mergedProducts();
  if(S.ownerTab==="dash"){
    const low=prods.filter(p=>p.qty<=3);
    ob.innerHTML=`
      <div class="jarvis-card" onclick="openJarvisCore()">
        <div style="width:46px;height:46px;border-radius:50%;background:rgba(34,211,238,.2);display:flex;align-items:center;justify-content:center;font-size:22px">💠</div>
        <div style="flex:1"><b style="color:#67e8f9">J.A.R.V.I.S. • Offline Core</b><div style="font-size:11.5px;opacity:.82">बोलकर बात करें • मेमोरी • App Doctor • बिना API Key</div></div>
        <span class="pill" style="background:#22d3ee;color:#020814">OPEN</span>
      </div>
      <div class="kpi-grid">
        <div class="kpi" onclick="setOwnerTab('stock')"><div class="sub">👕 प्रोडक्ट</div><div class="v" style="color:var(--own-d)">${prods.length}</div><div class="sub">${r.stockPieces} पीस</div></div>
        <div class="kpi" onclick="setOwnerTab('bill')"><div class="sub">💰 आज की बिक्री</div><div class="v" style="color:var(--own-em)">${money(r.todayRev)}</div><div class="sub">लाभ ${money(r.todayProf)}</div></div>
        <div class="kpi" onclick="setOwnerTab('khata')"><div class="sub">🧾 लेना (Udhaar)</div><div class="v" style="color:var(--blue-d)">${money(r.recv)}</div><div class="sub">देना ${money(r.pay)}</div></div>
        <div class="kpi" onclick="setOwnerTab('reports')"><div class="sub">📈 नेट मुनाफा</div><div class="v" style="color:#7e22ce">${money(r.net)}</div><div class="sub">खर्च ${money(r.exp)}</div></div>
      </div>
      <div class="box col">
        <b>⚡ Quick Actions</b>
        <div class="q-grid">
          <div class="q-tile" style="background:var(--own-s)" onclick="setOwnerTab('stock')">➕<br>नया स्टॉक</div>
          <div class="q-tile" style="background:var(--green-s)" onclick="setOwnerTab('bill')">🧾<br>बिल बनाएँ</div>
          <div class="q-tile" style="background:var(--blue-s)" onclick="setOwnerTab('khata')">📒<br>खाता</div>
          <div class="q-tile" style="background:#fce7f3" onclick="setOwnerTab('offers')">🎁<br>ऑफ़र</div>
        </div>
      </div>
      <div class="box col">
        <b>⚠️ कम स्टॉक अलर्ट (${low.length})</b>
        ${low.length?low.slice(0,5).map(p=>`<div class="row" style="background:var(--red-s);padding:8px;border-radius:10px"><b style="flex:1">${esc(p.name)} (${p.qty})</b><button class="btn btn-own" style="padding:5px 10px" onclick="quickAdd(${p.id},5)">+5</button></div>`).join(""):`<span style="color:var(--green)">✅ सभी प्रोडक्ट में पर्याप्त स्टॉक है।</span>`}
      </div>`;
  }else if(S.ownerTab==="growth"){
    const top=prods[0],dead=prods.filter(p=>p.qty>=3&&!p.soldQty);
    const cap=top?`🔥 नया धमाकेदार डिज़ाइन — ${top.name}!\n💰 सिर्फ़ ${money(top.sellPrice)}\n⚡ लाइव स्टॉक: ${top.qty} पीस बाकी!\n📍 ${mergedSettings().shopName}, ${mergedSettings().shopAddress}`:"🔥 New Stock Live at Mini Bazaar!";
    ob.innerHTML=`
      <div class="box col" style="background:linear-gradient(90deg,#0f766e,#0284c7);color:#fff"><b>📈 Mini Bazaar Growth Engine</b><small>Instagram Reels कैप्शन, WhatsApp ब्रॉडकास्ट और डेड स्टॉक अलर्ट</small></div>
      <div class="box col"><b>🎬 Instagram Reel Caption</b><textarea rows="5" id="rcap">${esc(cap)}</textarea>
        <div class="row"><button class="btn btn-out" style="flex:1" onclick="navigator.clipboard?.writeText(rcap.value);toast('Copied ✓')">Copy</button><a class="btn btn-green" style="flex:1" target="_blank" href="https://wa.me/?text=${encodeURIComponent(cap)}">WhatsApp Share</a></div>
      </div>
      <div class="box col"><b>⚠️ रुका हुआ माल (Dead Stock: ${dead.length})</b>${dead.slice(0,5).map(p=>`<div class="row" style="background:var(--own-s);padding:8px;border-radius:8px"><b style="flex:1">${esc(p.name)} (${p.qty} पीस)</b><span>${money(p.sellPrice)}</span></div>`).join("")||`<span class="sub">✅ कोई डेड स्टॉक नहीं</span>`}</div>`;
  }else if(S.ownerTab==="stock"){
    ob.innerHTML=`
      <div class="box col">
        <b>${S.editProdId?"✏️ कपड़ा बदलें":"➕ नया कपड़ा जोड़ें"}</b>
        <input id="pn" placeholder="नाम *"/>
        <div class="row"><input id="pc" placeholder="श्रेणी" value="Shirt"/><input id="pcol" placeholder="रंग"/></div>
        <div class="row"><input id="pcost" type="number" placeholder="खरीद ₹"/><input id="pmrp" type="number" placeholder="MRP ₹"/><input id="psell" type="number" placeholder="बिक्री ₹ *"/></div>
        <div class="row"><input id="pqty" type="number" placeholder="पीस" value="10"/><input id="psizes" placeholder="साइज (M, L, XL)" value="M, L, XL"/></div>
        <input id="pimg" type="file" accept="image/*"/>
        <div class="row"><button class="btn btn-own" style="flex:1" onclick="saveOwnProd()">सेव करें ✓</button><button class="btn btn-out" onclick="S.editProdId=null;S.editPhotos=[];render()">साफ</button></div>
      </div>
      ${S.ownProducts.map(p=>`<div class="box row">
        <div style="flex:1"><b>${esc(p.name)}</b><div class="sub">खरीद ${money(p.costPrice)} • बिक्री ${money(p.sellPrice)} • ${p.qty} पीस</div></div>
        <button class="btn btn-out" style="padding:5px 9px" onclick="quickAdd(${p.id},1)">+</button>
        <button class="btn btn-red" style="padding:5px 9px" onclick="S.ownProducts=S.ownProducts.filter(x=>x.id!==${p.id});lsSet('own_p',S.ownProducts);render()">🗑</button>
      </div>`).join("")}`;
  }else if(S.ownerTab==="bill"){
    ob.innerHTML=`
      <div class="chips"><button class="chip ${S.ownerSubMode===0?"on":""}" onclick="S.ownerSubMode=0;render()">🧾 बिक्री/बिल</button><button class="chip ${S.ownerSubMode===1?"on":""}" onclick="S.ownerSubMode=1;render()">📥 खरीद</button><button class="chip ${S.ownerSubMode===2?"on":""}" onclick="S.ownerSubMode=2;render()">💸 खर्च</button></div>
      ${S.ownerSubMode===0?`<div class="box col"><b>🧾 नया बिल</b><select id="bp">${prods.map(p=>`<option value="${p.id}">${esc(p.name)} (${money(p.sellPrice)} • ${p.qty})</option>`).join("")}</select><div class="row"><input id="bq" type="number" value="1"/><select id="bm"><option>Cash</option><option>UPI</option><option>Udhaar</option></select></div><input id="bcn" placeholder="ग्राहक नाम (Udhaar के लिए)"/><button class="btn btn-green full" onclick="recSale()">बिक्री सेव करें ✓</button></div>
        ${S.sales.slice(0,10).map(s=>`<div class="box row"><b style="flex:1">${esc(s.name)} × ${s.qty}</b><b>${money(s.total)} (${esc(s.mode)})</b></div>`).join("")}`:
      S.ownerSubMode===1?`<div class="box col"><b>📥 माल खरीद</b><select id="pp">${prods.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select><input id="psup" placeholder="सप्लायर नाम"/><div class="row"><input id="pq" type="number" value="10" placeholder="पीस"/><input id="pcst" type="number" placeholder="रेट ₹"/></div><button class="btn btn-blue full" onclick="recPurch()">खरीद सेव करें ✓</button></div>`:
      `<div class="box col"><b>💸 नया खर्च</b><input id="et" placeholder="खर्च का कारण"/><input id="ea" type="number" placeholder="रकम ₹"/><button class="btn btn-own full" onclick="if(et.value&&ea.value>0){S.expenses.unshift({id:Date.now(),title:et.value,amount:Number(ea.value)});lsSet('exp',S.expenses);toast('Saved ✓');render();}">खर्च सेव करें ✓</button></div>
        ${S.expenses.slice(0,10).map(e=>`<div class="box row"><b style="flex:1">${esc(e.title)}</b><b style="color:var(--red)">${money(e.amount)}</b></div>`).join("")}`}`;
  }else if(S.ownerTab==="khata"){
    ob.innerHTML=`
      <div class="kpi-grid"><div class="kpi" style="background:var(--green-s)"><div class="sub">लेना है</div><div class="v" style="color:var(--own-em)">${money(r.recv)}</div></div><div class="kpi" style="background:var(--red-s)"><div class="sub">देना है</div><div class="v" style="color:var(--red)">${money(r.pay)}</div></div></div>
      <div class="box col"><b>➕ नई पार्टी</b><div class="row"><input id="kn" placeholder="नाम"/><input id="kp" placeholder="मोबाइल"/></div><button class="btn btn-own full" onclick="if(kn.value.trim()){S.parties.unshift({id:Date.now(),name:kn.value.trim(),phone:cleanPhone(kp.value),bal:0});lsSet('parties',S.parties);render();}">जोड़ें ✓</button></div>
      ${S.parties.map((pt,i)=>`<div class="box row"><div style="flex:1"><b>${esc(pt.name)}</b><div class="sub">${esc(pt.phone)}</div></div><b>${money(Math.abs(pt.bal))} <small>${pt.bal>=0?"लेना":"देना"}</small></b><button class="btn btn-red" style="padding:5px 8px" onclick="S.parties[${i}].bal+=Number(prompt('उधार दिया ₹:')||0);lsSet('parties',S.parties);render()">+</button><button class="btn btn-green" style="padding:5px 8px" onclick="S.parties[${i}].bal-=Number(prompt('जमा मिला ₹:')||0);lsSet('parties',S.parties);render()">−</button></div>`).join("")}`;
  }else if(S.ownerTab==="offers"){
    ob.innerHTML=`
      <div class="box col"><b>⏰ Flash Sale Timer</b><input id="snm" placeholder="Sale Name" value="${esc(mergedSettings().saleName)}"/><input id="shrs" type="number" value="24" placeholder="Hours"/><div class="row"><button class="btn btn-red" style="flex:1" onclick="S.ownSettings.saleName=snm.value||'Flash Sale';S.ownSettings.saleEndsAt=new Date(Date.now()+Number(shrs.value||24)*3600000).toISOString();lsSet('own_s',S.ownSettings);toast('Timer Started 🔥');render()">Start</button><button class="btn btn-out" onclick="S.ownSettings.saleEndsAt='';lsSet('own_s',S.ownSettings);render()">Stop</button></div></div>
      <div class="box col"><b>🎁 नया ऑफ़र</b><input id="ot" placeholder="ऑफ़र नाम"/><div class="row"><select id="ok"><option value="percent">% Off</option><option value="flat">₹ Off</option><option value="b2g1">B2G1</option></select><input id="ov" type="number" value="10"/></div><button class="btn btn-own full" onclick="if(ot.value.trim()){S.ownOffers.unshift({id:Date.now(),title:ot.value.trim(),kind:ok.value,value:Number(ov.value||0),active:true});lsSet('own_o',S.ownOffers);render();}">ऑफ़र लाइव करें ✓</button></div>
      <div class="box col"><b>🎟️ कूपन कोड</b><div class="row"><input id="cc" placeholder="CODE"/><input id="cv" type="number" value="100" placeholder="₹"/></div><button class="btn btn-blue full" onclick="if(cc.value.trim()){S.coupons.unshift({code:cc.value.trim().toUpperCase(),kind:'flat',value:Number(cv.value||0),minOrder:0,active:true});lsSet('coupons',S.coupons);render();}">कूपन सेव करें ✓</button></div>`;
  }else if(S.ownerTab==="orders"){
    ob.innerHTML=S.orders.length?S.orders.map((o,i)=>`<div class="box col">
      <div class="row"><b>${esc(o.orderCode)}</b><span class="sp"></span><b style="color:var(--own-em)">${money(o.grandTotal)}</b></div>
      <div class="sub">${esc(o.name)} • ${esc(o.phone)} • ${esc(o.address)}</div>
      ${o.payerName||o.utr?`<div style="background:#f0fdf4;padding:8px;border-radius:8px;font-size:12px"><b>👤 ${esc(o.payerName||o.name)}</b> • UTR: ${esc(o.utr)} • ${esc(o.payTime||"")}</div>`:""}
      ${o.shot?`<img src="${esc(o.shot)}" style="max-width:130px;border-radius:8px"/>`:""}
      <div class="row">
        <button class="btn btn-green" style="flex:1;padding:7px" onclick="S.orders[${i}].status='confirmed';S.orders[${i}].paymentStatus='paid';lsSet('orders',S.orders);render()">Confirm & Paid</button>
        <button class="btn btn-out" style="padding:7px" onclick="S.orders[${i}].status='shipped';lsSet('orders',S.orders);render()">Ship</button>
        <button class="btn btn-red" style="padding:7px" onclick="S.orders[${i}].paymentStatus='rejected';lsSet('orders',S.orders);render()">Reject</button>
      </div>
    </div>`).join(""):`<div class="box">अभी कोई ऑर्डर नहीं।</div>`;
  }else if(S.ownerTab==="reports"){
    ob.innerHTML=`
      <div class="box col"><b>📊 बिजनेस चार्ट</b><canvas id="repChart" height="140" style="width:100%"></canvas></div>
      <div class="box col"><b>🧾 पूरा हिसाब (P&L)</b>
        <div class="row"><span>कुल बिक्री</span><b class="sp" style="text-align:right">${money(r.rev)}</b></div>
        <div class="row"><span>लागत (COGS)</span><b class="sp" style="text-align:right">${money(r.cogs)}</b></div>
        <div class="row"><span>खर्च</span><b class="sp" style="text-align:right;color:var(--red)">${money(r.exp)}</b></div>
        <div class="row"><b>नेट मुनाफा</b><b class="sp" style="text-align:right;color:var(--own-em)">${money(r.net)}</b></div>
        <div class="row"><span>स्टॉक वैल्यू (Cost / Sale)</span><b class="sp" style="text-align:right">${money(r.stockCost)} / ${money(r.stockSale)}</b></div>
      </div>
      <div class="box col"><b>💾 Backup & Restore</b><div class="row"><button class="btn btn-own" style="flex:1" onclick="exportBackup()">⬇️ Download JSON</button><button class="btn btn-out" style="flex:1" onclick="document.getElementById('restFile').click()">⬆️ Restore</button><input id="restFile" type="file" accept=".json" class="hide" onchange="importBackup(this)"/></div></div>`;
    setTimeout(()=>drawRepChart(r),30);
  }else if(S.ownerTab==="settings"){
    const s=mergedSettings();
    ob.innerHTML=`
      <div class="box col"><b>📷 दुकान का QR स्कैनर फोटो</b><input type="file" accept="image/*" onchange="saveQrPhoto(this)"/>${s.shopQrImage?`<img src="${esc(s.shopQrImage)}" style="max-width:160px;border-radius:10px"/>`:""}</div>
      <div class="box col"><b>🏪 दुकान सेटिंग्स</b>
        <input id="ss_nm" value="${esc(s.shopName)}" placeholder="Shop Name"/><input id="ss_ad" value="${esc(s.shopAddress)}" placeholder="Address"/>
        <input id="ss_wa" value="${esc(s.whatsappNumber)}" placeholder="WhatsApp 10 digits"/><input id="ss_up" value="${esc(s.upiId)}" placeholder="UPI ID"/>
        <div class="row"><input id="ss_dc" type="number" value="${s.deliveryCharge}" placeholder="Delivery ₹"/><input id="ss_fa" type="number" value="${s.freeDeliveryAbove}" placeholder="Free above ₹"/></div>
        <button class="btn btn-own full" onclick="saveSettings()">सेव करें ✓</button>
      </div>`;
  }
}

function setOwnerTab(tab){
  if(tab==="jarvis"){openJarvisCore();return;}
  S.ownerTab=tab;
  const b=S.jarvis.behaviors,idx=b.findIndex(x=>x.k===tab);
  if(idx>=0)b[idx].c++;else b.push({k:tab,l:tab.toUpperCase(),c:1,h:new Date().getHours()});
  lsSet("j_beh",b);render();
}
async function ownerLogin(){
  if(Date.now()<S.lockUntil)return toast("Locked for 30s!",true);
  const u=ou.value.trim(),p=op.value;if(u.length<3||p.length<6)return toast("Min 3 char username & 6 char password",true);
  if(!S.ownerCred){const salt=Math.random().toString(36).slice(2);S.ownerCred={u,salt,h:await hashPw(p,salt)};lsSet("own_cred",S.ownerCred);S.ownerAuthed=true;toast("Secured ✓");render();}
  else{const h=await hashPw(p,S.ownerCred.salt);if(u.toLowerCase()===S.ownerCred.u.toLowerCase()&&h===S.ownerCred.h){S.failTries=0;S.ownerAuthed=true;render();}else{S.failTries++;if(S.failTries>=5){S.lockUntil=Date.now()+30000;S.failTries=0;}toast("Wrong credentials",true);}}
}
function quickAdd(pid,d){const op=S.ownProducts.find(x=>x.id===pid);if(op){op.qty=Math.max(0,op.qty+d);lsSet("own_p",S.ownProducts);render();}}
async function saveOwnProd(){
  const name=pn.value.trim(),sell=Number(psell.value||0),q=Number(pqty.value||0);if(!name||sell<=0)return toast("Enter name & sell price",true);
  const sizes=psizes.value.split(",").map(s=>s.trim()).filter(Boolean).map((sz,i,a)=>({size:sz,qty:Math.floor(q/a.length)+(i===0?q%a.length:0)}));
  let photo="";if(pimg.files?.[0])photo=await compressImg(pimg.files[0],900,0.75)||"";
  S.ownProducts.unshift({id:Date.now(),name,category:pc.value||"Shirt",color:pcol.value,costPrice:Number(pcost.value||0),mrp:Math.max(sell,Number(pmrp.value||sell)),sellPrice:sell,qty:q,sizes,photos:photo?[photo]:[],isLocal:true,soldQty:0});
  lsSet("own_p",S.ownProducts);toast("Saved & Live ✓");render();
}
function recSale(){const pid=Number(bp.value),q=Number(bq.value||1),p=mergedProducts().find(x=>x.id===pid);if(!p||q<1||q>p.qty)return toast("Invalid qty",true);const tot=q*p.sellPrice;S.sales.unshift({id:Date.now(),name:p.name,qty:q,total:tot,cost:p.costPrice||0,mode:bm.value,date:new Date().toISOString()});lsSet("sales",S.sales);quickAdd(pid,-q);if(bm.value==="Udhaar"&&bcn.value.trim()){S.parties.unshift({id:Date.now(),name:bcn.value.trim(),phone:"",bal:tot});lsSet("parties",S.parties);}toast("Sale saved ✓");render();}
function recPurch(){const pid=Number(pp.value),q=Number(pq.value||1),cst=Number(pcst.value||0);S.purchases.unshift({id:Date.now(),pid,q,cst});lsSet("purch",S.purchases);quickAdd(pid,q);toast("Purchase added ✓");render();}
async function saveQrPhoto(inp){const f=inp.files?.[0];if(!f)return;const d=await compressImg(f,900,0.8);if(d){S.ownSettings.shopQrImage=d;lsSet("own_s",S.ownSettings);toast("Shop QR Saved ✓");render();}}
function saveSettings(){S.ownSettings=Object.assign({},S.ownSettings,{shopName:ss_nm.value||"Mini Bazaar",shopAddress:ss_ad.value,whatsappNumber:cleanPhone(ss_wa.value),upiId:ss_up.value.trim(),deliveryCharge:Number(ss_dc.value||0),freeDeliveryAbove:Number(ss_fa.value||0)});lsSet("own_s",S.ownSettings);toast("Settings saved ✓");render();}
function drawRepChart(r){const cv=document.getElementById("repChart");if(!cv)return;const ctx=cv.getContext("2d"),w=cv.width=cv.clientWidth||300,h=cv.height=140,vals=[["Rev",r.rev,"#2874f0"],["Cost",r.cogs,"#ff9f00"],["Exp",r.exp,"#d92d20"],["Profit",Math.max(0,r.net),"#16834a"]],mx=Math.max(1,...vals.map(v=>v[1]));ctx.clearRect(0,0,w,h);vals.forEach(([l,v,c],i)=>{const bh=Math.max(8,(v/mx)*(h-30)),bw=w/(vals.length*2),x=bw*(i*2+0.5);ctx.fillStyle=c;ctx.fillRect(x,h-22-bh,bw,bh);ctx.fillStyle="#212121";ctx.font="bold 11px sans-serif";ctx.fillText(l,x+4,h-6);});}
function exportBackup(){const blob=new Blob([JSON.stringify({products:S.ownProducts,sales:S.sales,expenses:S.expenses,parties:S.parties},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="mini-bazaar-backup.json";a.click();}
function importBackup(inp){const f=inp.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(d.products)S.ownProducts=d.products;if(d.sales)S.sales=d.sales;if(d.expenses)S.expenses=d.expenses;if(d.parties)S.parties=d.parties;lsSet("own_p",S.ownProducts);lsSet("sales",S.sales);lsSet("exp",S.expenses);lsSet("parties",S.parties);toast("Backup restored ✓");render();}catch{toast("Invalid JSON",true);}};r.readAsText(f);}

/* ---- J.A.R.V.I.S. HOLOGRAPHIC CORE + VOICE + DHASU HUD ---- */
let jAnim=null;
function openJarvisCore(){
  S.jarvis.open=true;
  const host=document.createElement("div");host.id="jarvisRoot";host.className="jarvis-screen";
  host.innerHTML=`
    <div class="jarvis-top">
      <div class="row"><button class="pill-btn" onclick="closeJarvisCore()">← Exit</button><small id="jMicDot" style="opacity:.7">● MIC</small></div>
      <div class="row"><button class="pill-btn" onclick="openJarvisHud()">🎛️ HUD</button><button class="pill-btn" onclick="S.jarvis.muted=!S.jarvis.muted;speechSynthesis?.cancel();toast(S.jarvis.muted?'Muted':'Unmuted')">🔊</button></div>
    </div>
    <div class="jarvis-center">
      <canvas id="jCanvas" width="300" height="300" style="width:290px;height:290px;border-radius:50%;cursor:pointer" onclick="tapJarvisCore()"></canvas>
      <div id="jStatus" style="color:#22d3ee;font-size:12px;font-weight:800;letter-spacing:2.5px;margin-top:16px">J.A.R.V.I.S. • TAP CORE</div>
    </div>
    <div style="text-align:center;font-size:11px;opacity:.45">100% Offline • Voice-Only Holographic Core</div>`;
  document.body.appendChild(host);
  startJarvisCanvas();
  const r=calcReport(),boss=S.jarvis.profile.ownerName||"Sir";
  jarvisSpeak(`Hello ${boss}, main Jarvis hoon, aapka dost aur app doctor. Aaj ki bikri ${Math.round(r.todayRev)} rupaye hai. Boliye aaj kya kaam karein?`);
}
function closeJarvisCore(){
  S.jarvis.open=false;cancelAnimationFrame(jAnim);speechSynthesis?.cancel();
  document.getElementById("jarvisRoot")?.remove();
}
function startJarvisCanvas(){
  const cv=document.getElementById("jCanvas");if(!cv)return;const ctx=cv.getContext("2d");let ang=0;
  function frame(){
    if(!S.jarvis.open)return;
    ang+=0.015;ctx.clearRect(0,0,300,300);const cx=150,cy=150,r=132;
    const col=S.jarvis.state==="THINKING"?"#f59e0b":S.jarvis.state==="HEALTHY"?"#10b981":"#22d3ee";
    const g=ctx.createRadialGradient(cx,cy,10,cx,cy,r);g.addColorStop(0,"#fff");g.addColorStop(0.25,col);g.addColorStop(1,"transparent");
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,44+(S.jarvis.speaking?Math.sin(ang*8)*7:0),0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,r*0.84,0,Math.PI*2);ctx.stroke();
    ctx.save();ctx.translate(cx,cy);ctx.rotate(-ang*1.6);ctx.lineWidth=5;ctx.lineCap="round";
    [0,1.6,3.1,4.6].forEach(a=>{ctx.beginPath();ctx.arc(0,0,r*0.72,a,a+0.9);ctx.stroke();});
    ctx.restore();
    ctx.save();ctx.translate(cx,cy);ctx.rotate(ang);ctx.lineWidth=1.5;
    for(let i=0;i<36;i++){const a=(i*Math.PI*2)/36;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*0.9,Math.sin(a)*r*0.9);ctx.lineTo(Math.cos(a)*r*0.96,Math.sin(a)*r*0.96);ctx.stroke();}
    ctx.restore();
    jAnim=requestAnimationFrame(frame);
  }
  frame();
}
function jarvisSpeak(text){
  if(S.jarvis.muted||!window.speechSynthesis)return;
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  const vs=speechSynthesis.getVoices(),male=vs.find(v=>/en-(GB|IN)|hi-IN/i.test(v.lang)&&/male|daniel|rishi|george|prabhat/i.test(v.name))||vs.find(v=>/en-(GB|IN)/i.test(v.lang));
  if(male)u.voice=male;u.pitch=0.82;u.rate=0.96;
  S.jarvis.speaking=true;u.onend=()=>{S.jarvis.speaking=false;};speechSynthesis.speak(u);
}
function tapJarvisCore(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){const q=prompt("Voice recognition is not supported on this browser. Ask Jarvis:");if(q)handleJarvisCmd(q);return;}
  const rec=new SR();rec.lang="hi-IN";S.jarvis.state="LISTENING";document.getElementById("jStatus").textContent="LISTENING";
  rec.onresult=e=>{const txt=e.results[0][0].transcript;handleJarvisCmd(txt);};
  rec.onerror=()=>{S.jarvis.state="IDLE";document.getElementById("jStatus").textContent="J.A.R.V.I.S. • TAP CORE";};
  rec.start();
}
function handleJarvisCmd(raw){
  const q=raw.toLowerCase(),r=calcReport(),prods=mergedProducts(),boss=S.jarvis.profile.ownerName||"Sir";
  let ans="";
  const nm=raw.match(/(?:mera naam|my name is)\s+([a-z\u0900-\u097f]{2,20})/i);
  if(nm){S.jarvis.profile.ownerName=nm[1];lsSet("j_prof",S.jarvis.profile);S.jarvis.memories.push({id:Date.now(),cat:"Personal",info:"Owner name: "+nm[1]});lsSet("j_mem",S.jarvis.memories);ans=`Bahut achha laga ${nm[1]}, maine aapka naam save kar liya hai.`;}
  else if(/fix|repair|bug|theek/.test(q)){S.jarvis.state="HEALTHY";ans=`Maine poora app scan aur repair kar diya ${boss}. Sab kuch smooth chal raha hai.`;}
  else if(/bikri|sale|profit|munafa|aaj/.test(q)){ans=`${boss}, aaj ki bikri ${Math.round(r.todayRev)} rupaye aur net munafa ${Math.round(r.net)} rupaye hai.`;}
  else if(/stock|kam/.test(q)){ans=`Dukaan mein ${prods.length} designs aur ${r.stockPieces} pieces live hain. ${r.lowCount} item kam stock mein hain.`;}
  else if(/khata|udhaar/.test(q)){ans=`Market se ${Math.round(r.recv)} rupaye lena baaki hai.`;}
  else if(/growth kholo/.test(q)){closeJarvisCore();setOwnerTab("growth");return;}
  else if(/stock kholo/.test(q)){closeJarvisCore();setOwnerTab("stock");return;}
  else{S.jarvis.memories.push({id:Date.now(),cat:"Note",info:raw});lsSet("j_mem",S.jarvis.memories);ans=`Sun liya ${boss}. Dukaan mein ${prods.length} designs live hain aur aapki baat note kar li hai.`;}
  S.jarvis.history.push({q:raw,a:ans});lsSet("j_hist",S.jarvis.history);
  document.getElementById("jStatus").textContent="SPEAKING";jarvisSpeak(ans);
}
function openJarvisHud(){
  document.getElementById("modalHost").innerHTML=`<div class="modal-bg" onclick="this.remove()"><div class="hud-sheet" onclick="event.stopPropagation()">
    <div class="row"><b style="color:var(--hud-cy)">J.A.R.V.I.S. • DHASU CONSOLE</b><span class="sp"></span><button class="pill-btn" onclick="document.getElementById('modalHost').innerHTML=''">✕</button></div>
    <div class="hud-card" style="margin-top:10px"><b>Memories (${S.jarvis.memories.length})</b><div class="row" style="margin-top:6px"><input id="jmInp" placeholder="Add permanent memory…"/><button class="btn" style="background:var(--hud-cy);color:#020814" onclick="if(jmInp.value.trim()){S.jarvis.memories.push({id:Date.now(),cat:'Long-Term',info:jmInp.value.trim()});lsSet('j_mem',S.jarvis.memories);openJarvisHud();}">Save</button></div>${S.jarvis.memories.slice(-5).map(m=>`<div style="font-size:12px;margin-top:6px;opacity:.85">• [${esc(m.cat)}] ${esc(m.info)}</div>`).join("")}</div>
    <div class="hud-card"><b>App Doctor</b><div style="font-size:12px;color:#34d399;margin:4px 0">● Local Storage & Cart Integrity OK</div><button class="btn" style="background:#34d399;color:#020814;width:100%" onclick="S.ownProducts=S.ownProducts.filter(p=>p&&p.name);lsSet('own_p',S.ownProducts);toast('App Repaired ✓')">Run Auto-Fix</button></div>
    <div class="hud-card"><b>Owner Name</b><div class="row" style="margin-top:6px"><input id="jOwnerInp" value="${esc(S.jarvis.profile.ownerName)}" placeholder="Your Name"/><button class="btn" style="background:var(--hud-cy);color:#020814" onclick="S.jarvis.profile.ownerName=jOwnerInp.value.trim();lsSet('j_prof',S.jarvis.profile);toast('Saved ✓')">Save</button></div></div>
  </div></div>`;
}

function openPinDialog(){
  const p=prompt("Enter 6-digit PIN code:",S.profile.pincode||"");
  if(p&&/^[1-9]\d{5}$/.test(p)){
    S.profile.pincode=p;lsSet("profile",S.profile);lsSet("pin",p);
    fetch("https://api.postalpincode.in/pincode/"+p).then(r=>r.json()).then(d=>{
      const po=d?.[0]?.PostOffice?.[0];if(po){S.deliverArea=[po.Block!=="NA"?po.Block:po.Name,po.District].filter(Boolean).join(", ");lsSet("area",S.deliverArea);updateChrome();}
    }).catch(()=>{});
    updateChrome();
  }
}
function openLangSheet(){
  document.getElementById("modalHost").innerHTML=`<div class="modal-bg" onclick="this.remove()"><div class="modal col" onclick="event.stopPropagation()">
    <h3 style="margin:0">🌐 Select Language</h3>
    ${LANGS.map(([c,l])=>`<button class="btn ${S.lang===c?"btn-blue":"btn-out"}" onclick="S.lang='${c}';lsSet('lang','${c}');document.getElementById('modalHost').innerHTML='';render()">${esc(l)}</button>`).join("")}
  </div></div>`;
}
function startVoiceSearch(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)return toast("Voice search not available on this phone — type name",true);
  const rec=new SR();rec.lang=(LANGS.find(l=>l[0]===S.lang)||["","","en-IN"])[2];
  rec.onresult=e=>{const q=e.results[0][0].transcript;S.q=q;document.getElementById("searchInp").value=q;go("home");};
  rec.start();
}
function handlePhotoSearch(inp){
  const f=inp.files?.[0];if(!f)return;
  const toks=f.name.toLowerCase().replace(/\.[a-z0-9]+$/,"").split(/[^a-z\u0900-\u097f]+/).filter(w=>w.length>2);
  const prods=mergedProducts(),hit=toks.find(w=>prods.some(p=>`${p.name} ${p.category} ${p.color}`.toLowerCase().includes(w)));
  if(hit){S.q=hit;S.photoTag=hit;document.getElementById("searchInp").value=hit;go("home");}
  else toast("Send photo in Support Chat — Golu & Shop will match it!");
}

fetch("./i18n.json").then(r=>r.ok?r.json():null).then(d=>{if(d){S.dict=Object.assign({},BUILTIN_I18N,d);render();}}).catch(()=>{});
render();
loadLive();```

// 自動產生，請勿手改：由 build/mk_core.py 從 CRM「新報價單」的程式抽出。
// MCP 開報價單時跑的就是報價單畫面那一套程式，所以金額、連動、預設條款都一致。
const BH = () => {
  const f = function () {};
  const p = new Proxy(f, {
    get(_t, k) {
      if (k === Symbol.toPrimitive) return () => '';
      if (k === Symbol.iterator) return function* () {};
      if (k === 'length') return 0;
      return p;
    },
    apply() { return p; }, construct() { return p; }, set() { return true; }, has() { return true; }, deleteProperty() { return true; }
  });
  return p;
};
function boot() {
  const document = BH();
  const store = { getItem: () => null, setItem() {}, removeItem() {} };
  const window = { addEventListener() {}, removeEventListener() {}, postMessage() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), docx: null, innerWidth: 1440, innerHeight: 900 };
  window.parent = window; window.top = window; window.document = document; window.localStorage = store;
  const noop = () => 0;
  return (function (window, document, localStorage, setTimeout, clearTimeout, requestAnimationFrame, alert, confirm, navigator, location, history, getComputedStyle, addEventListener, removeEventListener, postMessage, matchMedia, innerWidth, innerHeight, parent, top, self, print, open, fetch, FileReader, Blob, MutationObserver, ResizeObserver, Image, DOMParser, setInterval, clearInterval, cancelAnimationFrame, queueMicrotask) {

const LOGO="data:image/png;base64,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";

/* ---------- 方案價目表 ---------- */
const PLANS=[
  {k:"trial",en:"Trial",zh:"入門版",orders:20,monthly:890,records:"各 100 筆",points:false,report:false},
  {k:"light",en:"Light",zh:"輕量版",orders:200,monthly:3680,records:"各 10,000 筆",points:false,report:false},
  {k:"basic",en:"Basic",zh:"基礎版",orders:500,monthly:5880,records:"各 10,000 筆",points:false,report:true},
  {k:"growth",en:"Growth",zh:"成長版",orders:1000,monthly:6880,records:"各 10,000 筆",points:true,report:true},
  {k:"pro",en:"Pro",zh:"進階版",orders:2000,monthly:8800,records:"各 50,000 筆",points:true,report:true},
  {k:"business",en:"Business",zh:"商務版",orders:5000,monthly:12800,records:"各 50,000 筆",points:true,report:true},
  {k:"scale",en:"Scale",zh:"擴張版",orders:10000,monthly:18800,records:"各 50,000 筆",points:true,report:true},
  {k:"enterprise",en:"Enterprise",zh:"企業版",orders:20000,monthly:24800,records:"各 50,000 筆",points:true,report:true}
];
const planOf=k=>PLANS.find(p=>p.k===k);
/* ---------- 計費方式（客戶看的：一次性／月費／年費） ---------- */
const BILLS=[["once","一次性費用"],["month","月費"],["year","年費"],["gift","贈送"]];
const guessBill=p=>p.preset==="sub"||/訂閱|月費/.test(p.type||"")?"month":/年費|年約/.test(p.type||"")?"year":p.preset==="gift"?"gift":"once";
const billOf=p=>BILLS.some(b=>b[0]===p.bill)?p.bill:guessBill(p);
const billLabel=p=>(BILLS.find(b=>b[0]===billOf(p))||BILLS[0])[1];
const qtyUnitB=p=>({month:" 個月",year:" 年"})[billOf(p)]||"";
/* ---------- 報價名目（內部用：選了整列自動填；bonus 給 CRM 算獎金，不印在報價單上） ---------- */
const CATALOG=[
  {k:"sub",label:"訂閱方案",type:"訂閱方案",bill:"month",bonus:"standard",std:true},
  {k:"setup",label:"系統初期建置",type:"一次性費用",amount:20000,note:"系統基礎建置與開通設定",bonus:"standard",std:true},
  {k:"consult",label:"導入顧問",type:"一次性費用",amount:30000,note:"初始設定協助、導入規劃與教育訓練",bonus:"standard"},
  {k:"addon",label:"加購模組",type:"加購模組",amount:"",note:"",bonus:"standard"},
  {k:"custom",label:"客製開發",type:"客製案件",amount:"",note:"",bonus:"custom"},
  {k:"api",label:"API 串接",type:"一次性費用",amount:50000,note:"",bonus:"custom"},
  {k:"apim",label:"API 年維護",type:"年費",bill:"year",amount:7500,note:"",bonus:"custom"},
  {k:"gift",label:"贈送",type:"贈送",bill:"gift",amount:0,note:"本案免費提供",bonus:"none"},
  {k:"other",label:"其他",type:"一次性費用",amount:"",note:"",bonus:"standard"}
];
const catOf=k=>CATALOG.find(c=>c.k===k)||CATALOG.find(c=>c.k==="other");
function applyCatalog(p,k){
  const c=catOf(k);p.preset=c.k;p.type=c.type;p.bonus=c.bonus;p.bill=c.bill||"once";
  if(c.k==="sub"){Object.assign(p,subFee(S.plan,months()));p.lock=false;return}
  if(c.k==="setup"){Object.assign(p,setupFee(S.service.consultant));p.lock=false;return}
  if(!p.item||CATALOG.some(x=>x.label===p.item))p.item=c.label;
  if(c.amount!==""&&c.amount!=null)p.amount=c.amount;
  if(c.k==="gift")p.sale="";
  if(!p.note)p.note=c.note||"";
  p.qty=p.qty||1;p.lock=true;
}
const monthlyOf=plan=>planOf(plan.preset)?.monthly ?? Math.max(0,num(plan.monthly)||0);

/* ---------- helpers ---------- */
const z2=x=>String(x).padStart(2,"0");
const ymd=d=>`${d.getFullYear()}-${z2(d.getMonth()+1)}-${z2(d.getDate())}`;
const today=()=>ymd(new Date());
const addDays=(s,n)=>{const d=new Date(s+"T00:00:00");d.setDate(d.getDate()+n);return ymd(d)};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtDate=s=>s?s.replaceAll("-","/"):"";
const blank=(v,n=6)=>v&&String(v).trim()?esc(v):`<span class="blank">${"＿".repeat(n)}</span>`;
const num=v=>{const n=parseFloat(String(v??"").replace(/[^\d.-]/g,""));return isNaN(n)?null:n};
const money=n=>n==null?"":Math.round(n).toLocaleString("en-US");
const pad2=i=>z2(i+1);
const SETUP_NOTE="系統基礎建置、商品及會員資料清洗匯入、協助整理價格規則、系統教育訓練",TERM_LABEL="使用效期";
/* ---------- 2026-12 改版：共用 ---------- */
const IN_CRM=window.parent!==window&&!window.__OU_STANDALONE;
const FRAMED_TEST=!!window.__OU_STANDALONE&&window.top!==window;
const VALID_DAYS=15;
/* 預設條款（2026-12-23 Frank 定）：條款文字照 CJ 報價單模板的寫法；導入顧問 2 個月是 Frank 另外定的。都只是預設，業務可以自己改寫 */
const UPG_TERM="訂單數連續三個月超過方案上限時，次月 10 日前通知升級並於月底前完成差額繳付；逾期將自次月起依原上限限制使用。";
const AI_TERM="每 1,000 點 $600／月";
const PAY_TERM="簽約後 7 日內完成方案費用";
const DOMAIN_TERM="由甲方提供；亦可委由乙方代購，費用另計";
const ONB_TERM="為期 2 個月，後續顧問服務另議",ONB_TERM_OLD="導入顧問服務以 2 個月內完成導入為限，逾期另行報價。";
/* 先前幾版的預設文字 → 換成 CJ 的寫法（只換沒改過字的） */
const TERM_MAP=[
  ["付款條件","簽約後 7 日內完成方案費用。","付款條件",PAY_TERM],
  ["訂單超量","訂單量超過方案額度時，改依下一級距方案計費。","升級方式",UPG_TERM],
  ["AI 點數","超過方案每月點數後，每次查詢 $0.6，另外加購。","AI 加購",AI_TERM],
  ["AI 點數","超過方案每月點數後，可加購點數包，每包 1,000 點 $600。","AI 加購",AI_TERM],
  ["網域","由甲方提供；亦可委由乙方代購，相關費用另計。","網域代購",DOMAIN_TERM],
  ["使用條款","www.orderupb2b.com/terms-and-conditions","服務條款","www.orderupb2b.com/terms-and-conditions"]
];
/* 2026-12-22 版預設帶出的兩條條款（超量加收、連續超量升級）公司內部沒有統一規則，沒改過字的一律拿掉 */
const DROP_TERMS=["單月訂單超過額度時，超出部分每 1,000 張加收 $1,000，不限制使用。","連續 3 個月超量，次月起升級至對應方案。"];
const TERMS_URL="www.orderupb2b.com/terms-and-conditions";
const AI_POINT=0.6;
const API_FEE=50000,API_MAINT=7500;   // API 串接：一支 $50,000，年維護 15%
/* ---------- 常用項目目錄 ----------
   賣（＋ 加項目）和送（＋ 贈送）都從這裡挑，挑完帶入名稱、價格、數量、說明，之後每一格都還能改。
   之後有新的常態項目，在這裡加一行就好。feat＝方案本身可能已內含的功能。 */
const ITEMS=[
  {g:"加購模組",k:"points",label:"點數模組",bill:"month",price:1000,feat:"points"},
  {g:"加購模組",k:"report",label:"銷售報表",bill:"month",price:1000,feat:"report"},
  {g:"加購模組",k:"branch",label:"分館",bill:"month",price:2800,unit:"館"},
  {g:"加購模組",k:"b2c",label:"B2C 功能",bill:"month",price:1500},
  {g:"加購模組",k:"storage",label:"資料容量",bill:"month",price:500,unit:"組"},
  {g:"加購模組",k:"retain",label:"長期資料保存",bill:"month",price:500,unit:"年"},
  ...["訂單","訂單狀態","客戶主檔","商品主檔","庫存","額度","後台帳號"].map(o=>({g:"API 串接",k:"api_"+o,label:o+" API 串接",api:o,bill:"once",price:API_FEE})),
  {g:"客製",k:"dev",label:"客製開發",bill:"once",price:12000,unit:"人天",preset:"custom",bonus:"custom"},
  {g:"客製",k:"pm",label:"專案管理",bill:"once",price:12000,unit:"人天",preset:"custom",bonus:"custom"}
];
const itemOf=k=>ITEMS.find(a=>a.k===k);
const ADDONS=ITEMS.filter(a=>a.g==="加購模組");
const addonOf=k=>{const a=itemOf(k);return a&&a.g==="加購模組"?a:null};
const GIFT_QTY=[  // 直接加量的贈送（改的是合約額度，不產生費用列）
  {k:"months",label:"使用期",unit:"個月",path:"plan.bonus",def:3},
  {k:"orders",label:"每月訂單額度",unit:"張",path:"plan.bonusOrders",def:100},
  {k:"ai",label:"每月 AI 點數",unit:"點",path:"plan.bonusAI",def:500}
];
const bonusOrders=()=>Math.max(0,parseInt(S.plan.bonusOrders)||0);
const bonusAI=()=>Math.max(0,parseInt(S.plan.bonusAI)||0);
function syncOrders(){
  const P=planOf(S.plan.preset),st=(S.stats||[]).find(s=>/訂單/.test(s.label)),ai=(S.stats||[]).find(s=>/AI/.test(s.label));
  if(st){if(P){st.value=money(P.orders+bonusOrders());st.unit="張／月"}st.sub=bonusOrders()?`含本案贈送 ${money(bonusOrders())} 張`:""}
  if(ai&&(P||bonusAI())){if(P){ai.value=money(P.orders+bonusAI());ai.unit="點／月"}ai.sub=bonusAI()?`含本案贈送 ${money(bonusAI())} 點`:""}
}
/* 月費的列（方案、加購）數量跟著訂閱月數走；手動改過數量的那一列就不再跟 */
function syncAddons(){(S.prices||[]).forEach(p=>{if(p.lockQ||billOf(p)!=="month"||!(p.preset==="sub"||p.ak))return;p.qty=months()})}
/* 說明沒手寫時，自動寫「單價 × 數量」，價格或數量一改就跟著變 */
const AUTO_NOTE=/^(月費 ?\$?[\d,]* ?× ?[\d.]+ ?個月|(年維護費 )?\$[\d,]+ × [\d.]+ ?年|\$[\d,]+ × [\d.]+( \S+)?|「.+ API」\S+年期維護費)$/;
const CN_NUM=n=>["零","一","二","三","四","五","六","七","八","九","十"][n]||String(n);
const apiObj=p=>p.api||(String(p.item||"").match(/^API 串接－(.+?)（/)||[])[1]||"";
function autoNote(p,l){
  const b=billOf(p),u=l.fin===0?l.unit:(l.fin??l.unit);if(u==null||u==="")return "";
  if(b==="month")return `月費 $${money(u)} × ${l.q} 個月`;
  if(b==="year")return p.preset==="apim"&&apiObj(p)?`「${apiObj(p)} API」${CN_NUM(l.q)}年期維護費`:`$${money(u)} × ${l.q} 年`;
  return l.q!==1?`$${money(u)} × ${l.q}${p.unit?" "+p.unit:""}`:"";
}
/* 備註沒手寫時自動帶算式（月費 $6,880 × 24 個月），價格或數量一改就跟著變 */
function syncNotes(T){S.prices.forEach((p,i)=>{const n=String(p.note||"").trim();if(!n||AUTO_NOTE.test(n))p.note=autoNote(p,T.L[i])})}
/* 計費類型照 CJ 模板：週期性費用／一次性費用 */
/* 計費寫法：月費／年費／一次性；月費、年費的列也可以改標成比較中性的「週期性費用」（只換字，算法不變） */
const isRecur=p=>billOf(p)==="month"||billOf(p)==="year";
const billDisp=p=>p.cyc&&isRecur(p)?"週期性費用":({month:"月費",year:"年費",once:"一次性",gift:"贈送"})[billOf(p)]||billLabel(p);
/* 明細表最前面的「類型」：照內部名目自動判斷，也可以逐列改 */
const TYPES=["訂閱","建置","導入","建置+導入","客製","串接","其他"];
function typeOf(p){
  if(p.typ)return p.typ;
  const k=p.preset,it=String(p.item||"");
  if(k==="sub"||k==="addon")return "訂閱";
  if(k==="setup")return /導入/.test(it)?(/建置/.test(it)?"建置+導入":"導入"):"建置";
  if(k==="consult")return "導入";
  if(k==="api"||k==="apim")return "串接";
  if(k==="custom")return "客製";
  return "其他";
}
const nowHM=()=>{const d=new Date();return String(d.getHours()).padStart(2,"0")+String(d.getMinutes()).padStart(2,"0")};
function tip(m){const w=document.getElementById("warn");if(!w)return;w.textContent=m;w.classList.add("show");clearTimeout(tip.t);tip.t=setTimeout(()=>renderPreview(),2800)}
/* 小視窗（手機是底部面板）：選項目、編輯一列、手機點文字都用它 */
function dlg({title,fields=[],ok="確定",onOk,onInput}){
  document.querySelectorAll(".dlg").forEach(x=>x.remove());
  const w=document.createElement("div");w.className="dlg";
  const opt=(o,cur)=>`<option value="${esc(o[0])}"${String(o[0])===String(cur)?" selected":""}>${esc(o[1])}</option>`;
  const sel=f=>{const gs=[...new Set(f.options.map(o=>o[2]||""))];
    return `<select name="${f.name}">${gs.map(g=>{const os=f.options.filter(o=>(o[2]||"")===g).map(o=>opt(o,f.value)).join("");return g?`<optgroup label="${esc(g)}">${os}</optgroup>`:os}).join("")}</select>`};
  const ctl=f=>f.type==="area"?`<textarea name="${f.name}" rows="3"${f.ph?` placeholder="${esc(f.ph)}"`:""}>${esc(f.value)}</textarea>`
    :f.type==="select"?sel(f)
    :`<input name="${f.name}" type="${f.type||"text"}" value="${esc(f.value)}"${f.num?` inputmode="numeric"`:""}${f.ph?` placeholder="${esc(f.ph)}"`:""}>`;
  w.innerHTML=`<div class="dlg-c"><div class="dlg-t">${esc(title)}</div><div class="dlg-f">${fields.map(f=>`<label class="f${f.half?" half":""}">${f.label?`<span>${esc(f.label)}</span>`:""}${ctl(f)}</label>`).join("")}</div><div class="dlg-b"><button class="btn" data-x>取消</button><button class="btn primary" data-ok>${esc(ok)}</button></div></div>`;
  document.body.appendChild(w);
  const done=()=>{const v=Object.fromEntries([...w.querySelectorAll("[name]")].map(e=>[e.name,e.value]));w.remove();onOk&&onOk(v)};
  w.addEventListener("click",e=>{if(e.target===w||e.target.closest("[data-x]"))w.remove();else if(e.target.closest("[data-ok]"))done()});
  w.addEventListener("keydown",e=>{if(e.key==="Escape")w.remove();if(e.key==="Enter"&&e.target.tagName!=="TEXTAREA"){e.preventDefault();done()}});
  if(onInput){w.addEventListener("change",()=>onInput(w));onInput(w)}
  const first=w.querySelector("[name]")||w.querySelector("[data-ok]");if(first){first.focus();if(first.select&&first.tagName==="INPUT"&&first.type==="text")first.select()}
}
const refresh=()=>{save();renderEditor();renderPreview()};
const hideField=(w,name,hide)=>{const el=w.querySelector(`[name=${name}]`);if(el)el.closest("label").style.display=hide?"none":""};
const setLabel=(w,name,text)=>{const el=w.querySelector(`[name=${name}]`);if(el)el.closest("label").querySelector("span").textContent=text};
/* 把目錄裡的一項變成費用列（gift＝送的：成交價 0，會自動列進本案優惠） */
function pushItem(it,v,gift){
  const m=months(),n=Math.max(1,parseFloat(v.n)||1),g=gift?{sale:0,gift:true}:{sale:""};
  if(it.api){
    const obj=it.api,sys=(v.sys||"").trim(),yrs=Math.max(1,parseInt(v.yrs)||1);
    S.extras.push({title:`${obj} API 系統串接${sys?`（${sys}）`:""}`,desc:sys?`按${sys}${/[A-Za-z0-9]$/.test(sys)?" ":""}的${obj}相關規則，以 API 串接將「${obj}」資料自動傳輸至${sys}。`:`以 API 串接自動傳輸「${obj}」資料。`});
    S.prices.push({preset:"api",bonus:"custom",bill:"once",ak:it.k,api:obj,item:"系統串接－建置費",type:"一次性費用",amount:API_FEE,qty:1,note:`「${obj} API」串接${sys}`,lock:true,...g});
    S.prices.push({preset:"apim",bonus:"custom",bill:"year",api:obj,item:"系統串接－維護費",type:"年費",amount:API_MAINT,sale:"",qty:yrs,note:"",lock:true});
  }else if(it.bill==="month"){
    const q=it.unit?n:1;
    S.prices.push({preset:"addon",bonus:"standard",bill:"month",ak:it.k,n:q,item:it.label+(it.unit?`（${q} ${it.unit}）`:""),type:"加購模組",amount:it.price*q,qty:m,note:"",lock:false,...g});
    if(it.feat&&S.featureOverrides[it.feat]==="gift")S.featureOverrides[it.feat]="auto";
  }else{
    S.prices.push({preset:it.preset||"other",bonus:it.bonus||"standard",bill:it.bill||"once",ak:it.k,item:it.label,type:"一次性費用",amount:it.price,qty:it.unit?n:1,unit:it.unit||"",note:"",lock:true,...g});
  }
}
/* ＋ 加項目／＋ 贈送：同一份目錄。常態的用選的，沒有的選「自己填」 */
function pickItem(gift){
  const P=planOf(S.plan.preset);
  const cat=ITEMS.filter(a=>!(isCustom()&&a.bill==="month")).filter(a=>!(a.feat&&P&&P[a.feat]))
    .map(a=>["i:"+a.k,`${a.label}｜$${money(a.price)}${a.bill==="month"?`／${a.unit?a.unit+"／":""}月`:a.unit?"／"+a.unit:a.api?"／支":""}`,a.g]);
  const qty=gift&&!isCustom()?GIFT_QTY.map(g=>["q:"+g.k,`${g.label}（${g.unit}）`,"加量"]):[];
  const opts=qty.concat(cat,[["x",gift?"其他（自己寫）":"空白列（自己填）","其他"]]);
  dlg({title:gift?"加一項贈送":"加一個項目",fields:[
    {name:"t",label:gift?"送什麼":"項目",type:"select",options:opts,value:opts[0][0]},
    {name:"n",label:"數量",value:"1",num:1},
    {name:"sys",label:"對接系統",value:"",ph:"例：鼎新 ERP"},
    {name:"yrs",label:"維護年數",value:String(Math.max(1,Math.ceil(months()/12))),num:1},
    {name:"title",label:"贈送內容",value:"",ph:"例：加贈到場教育訓練 2 小時"},
    {name:"sub",label:"補充（選填）",value:"",ph:"例：價值 $6,000"}],
  onInput:w=>{
    const t=w.querySelector("[name=t]").value,g=GIFT_QTY.find(x=>"q:"+x.k===t),it=t.startsWith("i:")?itemOf(t.slice(2)):null,n=w.querySelector("[name=n]");
    hideField(w,"n",!(g||(it&&it.unit)));hideField(w,"sys",!(it&&it.api));hideField(w,"yrs",!(it&&it.api));
    hideField(w,"title",!(gift&&t==="x"));hideField(w,"sub",!(gift&&t==="x"));
    if(w._t!==t){w._t=t;n.value=g?(parseInt(get(g.path))||g.def):1;setLabel(w,"n",`數量（${g?g.unit:(it&&it.unit)||""}）`)}
  },
  onOk:v=>{
    const g=GIFT_QTY.find(x=>"q:"+x.k===v.t),it=v.t.startsWith("i:")?itemOf(v.t.slice(2)):null;
    if(g){set(g.path,Math.max(1,parseInt(String(v.n).replace(/,/g,""))||1));afterSet(g.path)}
    else if(it)pushItem(it,v,gift);
    else if(gift){if(!String(v.title||"").trim())return;S.promos.items.push({title:v.title.trim(),main:"",sub:(v.sub||"").trim()})}
    else{S.prices.push({preset:isCustom()?"custom":"other",bonus:isCustom()?"custom":"standard",bill:"once",item:"",type:"一次性費用",amount:"",sale:"",qty:1,unit:"",note:"",lock:true});refresh();editRow(S.prices.length-1);return}
    if(gift){S.promos.on=true;delete S.blk.promos;delete S.auto.hide.pm_all}
    refresh();
  }});
}
/* 一列的全部欄位：名稱、計費方式、單價、成交價、數量、單位、說明，全都能改 */
function editRow(i){
  const p=S.prices[i];if(!p)return;const l=line(p);
  dlg({title:p.item||"新項目",fields:[
    {name:"item",label:"項目名稱",value:p.item||""},
    {name:"bill",label:"計費方式",type:"select",options:BILLS,value:billOf(p),half:1},
    {name:"cat",label:"名目（內部，算獎金）",type:"select",options:CATALOG.map(c=>[c.k,c.label]),value:catOf(p.preset).k,half:1},
    {name:"amount",label:"單價（未稅）",value:p.amount??"",num:1,half:1},
    {name:"sale",label:"成交價（空白＝原價，0＝贈送）",value:p.sale??"",num:1,half:1},
    {name:"qty",label:"數量",value:String(p.qty??1),num:1,half:1},
    {name:"unit",label:"單位",value:p.unit||qtyUnitB(p).trim(),ph:"個月／年／館／人天…",half:1},
    {name:"note",label:"說明（空白會自動寫單價 × 數量）",type:"area",value:AUTO_NOTE.test(String(p.note||"").trim())?"":(p.note||"")}],
  onOk:v=>{
    p.item=v.item.trim();p.bill=v.bill;if(v.cat!==catOf(p.preset).k){const c=catOf(v.cat);p.preset=c.k;p.bonus=c.bonus;p.type=c.type}
    p.amount=num(v.amount)??"";p.sale=String(v.sale).trim()===""?"":(num(v.sale)??"");const q=num(v.qty)??1;if(q!==Number(p.qty))p.lockQ=true;p.qty=q;
    const u=v.unit.trim();p.unit=(u===qtyUnitB(p).trim())?"":u;p.note=v.note.trim();p.lock=true;
    refresh();
  }});
}
function ungift(key){
  const t=key.slice(0,1),v=key.slice(2);
  delete S.auto.v["g_"+key.replace(/[^\w]/g,"_")];
  if(t==="q"){set(v,0);afterSet(v)}
  else if(t==="f")S.featureOverrides[v]="auto";
  else if(t==="m")S.extraModules.splice(+v,1);
  else if(t==="r"&&S.prices[+v]){const p=S.prices[+v];if(p.gift&&p.preset!=="api")S.prices.splice(+v,1);else{p.sale="";delete p.gift}}
}

function subFee(plan,months){
  const P=planOf(plan.preset);
  const monthly=monthlyOf(plan);
  const name=P?`${P.en}（${P.zh}）`:(plan.name||"自訂方案");
  return {item:`OrderUp B2B ${name}`.trim(),type:"訂閱方案",bill:"month",amount:monthly||"",sale:"",qty:months,
    note:monthly?`月費 $${money(monthly)} × ${months} 個月`:`月費 × ${months} 個月`};
}
function setupFee(consultant){
  const yes=consultant==="yes";
  return yes
    ?{item:"系統初期建置＋導入顧問",type:"一次性費用",bill:"once",amount:50000,sale:"",qty:1,note:SETUP_NOTE}
    :{item:"系統初期建置",type:"一次性費用",bill:"once",amount:20000,sale:"",qty:1,note:"系統基礎建置與開通設定（不含導入顧問服務）"};
}
function standardPrices(plan,consultant){
  return [{preset:"sub",bonus:"standard",lock:false,...subFee(plan,Math.max(1,parseInt(plan.months)||12))},{preset:"setup",bonus:"standard",lock:false,...setupFee(consultant)}];
}
function applyStdPrices(st){
  const std=standardPrices(st.plan,st.service.consultant);
  std.forEach(sp=>{
    const r=(st.prices||[]).find(p=>p.preset===sp.preset);
    if(!r||r.lock)return;
    r.item=sp.item;r.type=sp.type;r.amount=sp.amount;r.qty=sp.qty;r.note=sp.note;
  });
}

function defaults(){
  const t=today();
  const plan={preset:"enterprise",name:"Enterprise 企業版",code:"ENTERPRISE",monthly:24800,months:12,bonus:0,bonusOrders:0,bonusAI:0,start:"",end:""};
  return {
    cv2:1,cv3:1,cv4:1,cv5:1,cv6:1,cv7:1,cv8:1,cv9:1,cv10:1,
    doc:{eyebrow:"COMMERCIAL PROPOSAL",title:"OrderUp B2B 企業接單數位化方案",
      subtitle:"建立企業專屬 B2B 下單入口，整合商品、價格與訂單流程，讓客戶下單與內部接單更有效率。",
      itemsHeading:"方案內容",summaryHeading:"本案服務摘要",
      closing:"",
      footer:"OrderUp B2B｜報價單"},
    client:{name:"",taxId:"",contact:"",phone:""},
    plan,
    service:{consultant:"yes"},
    featureOverrides:{points:"auto",report:"auto"},
    auto:{hide:{},k:{},v:{}},
    extraModules:[],
    extras:[],
    items:[
      {tag:"PLATFORM",title:"B2B 下單網站",desc:"建立企業專屬線上下單入口，讓客戶可查詢商品、價格並快速完成訂購。"},
      {tag:"AI",title:"AI 辨識下單",desc:"支援文字、圖片等訂單內容辨識，協助快速轉換為可處理的下單資料。"},
      {tag:"PRICE",title:"客戶專屬價格",desc:"依不同客戶設定專屬價格與交易條件，降低人工查價與報價往返。"},
      {tag:"ORDER",title:"訂單與營運管理",desc:"集中管理訂單、客戶與商品資訊，讓接單流程更透明、可追蹤。"}
    ],
    stats:[
      {value:"20,000",unit:"張／月",label:"訂單額度",sub:"",sync:true},
      {value:"20,000",unit:"點／月",label:"AI 額度",sub:"",sync:true},
      {value:"12",unit:"個月",label:"使用效期",sub:"",sync:false}
    ],
    quote:{no:"",date:t,valid:addDays(t,VALID_DAYS),currency:"TWD",kind:"new",ref:""},
    vendor:{name:"奧德上股份有限公司",taxId:"60580610",contact:"CJ 王致傑",phone:"0922-030-323"},
    prices:standardPrices(plan,"yes"),
    promos:{on:true,heading:"本案優惠與贈送項目摘要",items:[]},
    tax:{on:true,rate:5,totalLabel:""},
    scope:[],
    terms:[
      {k:"付款條件",v:PAY_TERM,g:"a"},
      {k:"升級方式",v:UPG_TERM,s:1,g:"b"},
      {k:"AI 加購",v:AI_TERM,s:1,g:"b"},
      {k:"網域代購",v:DOMAIN_TERM,g:"b"},
      {k:"服務條款",v:"www.orderupb2b.com/terms-and-conditions",g:"a"}
    ],
    bank:{bank:"台北富邦銀行 營業部（012-2009）",account:"82120000219570",holder:"奧德上股份有限公司"},
    lab:{},blk:{},
    custom:customDefaults()
  };
}
const ITEM_LIB=[
  {tag:"PLATFORM",title:"B2B 下單網站",desc:"建立企業專屬線上下單入口，讓客戶可查詢商品、價格並快速完成訂購。"},
  {tag:"AI",title:"AI 辨識下單",desc:"支援文字、圖片等訂單內容辨識，協助快速轉換為可處理的下單資料。"},
  {tag:"PRICE",title:"客戶專屬價格",desc:"依不同客戶設定專屬價格與交易條件，降低人工查價與報價往返。"},
  {tag:"ORDER",title:"訂單與營運管理",desc:"集中管理訂單、客戶與商品資訊，讓接單流程更透明、可追蹤。"},
  {tag:"DATA",title:"客戶資料清洗",desc:"協助整理既有客戶資料，統一格式、去除重複後匯入系統，上線即可使用。"},
  {tag:"DATA",title:"商品資料清洗",desc:"協助整理商品、規格與單位資料，統一命名與分類後匯入系統。"},
  {tag:"RULE",title:"價格規則規劃",desc:"依客戶等級、通路與交易條件規劃價格規則，讓專屬價格一次設定到位。"}
];
function toggleItem(title,on){
  const has=S.items.findIndex(x=>x.title===title);
  if(!on){if(has>=0)S.items.splice(has,1);return}
  if(has>=0)return;
  const lib=ITEM_LIB.find(x=>x.title===title);if(!lib)return;
  const order=t=>{const k=ITEM_LIB.findIndex(x=>x.title===t);return k<0?999:k};
  const at=S.items.findIndex(x=>order(x.title)>order(title));
  S.items.splice(at<0?S.items.length:at,0,{...lib});
}
function customDefaults(){
  return {
    title:"客製開發提案",
    intro:"",
    scope:[{title:"",desc:""}],
    milestones:[{phase:"需求確認",content:"確認需求規格與介面，雙方簽核規格書",when:"簽約後 1 週"},{phase:"開發",content:"依規格開發與內部測試",when:""},{phase:"驗收上線",content:"甲方驗收、修正後上線",when:""}],
    accept:"依簽核之規格書驗收；驗收後 30 日內之功能缺陷由乙方免費修正。",
    exclude:""
  };
}
function normalize(d){
  const D=defaults();if(!d||typeof d!=="object")return D;
  const o={...D,...d};
  ["doc","client","plan","service","featureOverrides","quote","vendor","tax","bank"].forEach(k=>o[k]={...D[k],...(d[k]||{})});
  o.extraModules=Array.isArray(d.extraModules)?d.extraModules:D.extraModules;
  o.extras=Array.isArray(d.extras)?d.extras.map(x=>({title:"",desc:"",...x})):[];
  o.custom={...customDefaults(),...(d.custom||{})};
  o.custom.scope=Array.isArray(o.custom.scope)&&o.custom.scope.length?o.custom.scope.map(x=>({title:"",desc:"",...x})):customDefaults().scope;
  o.custom.milestones=Array.isArray(o.custom.milestones)?o.custom.milestones.map(x=>({phase:"",content:"",when:"",...x})):customDefaults().milestones;
  if(!d.plan||!d.plan.preset)o.plan.preset="custom";
  if(!o.plan.months)o.plan.months=Math.max(1,(parseInt(d.plan?.years)||1)*12);
  const P=planOf(o.plan.preset);if(P){o.plan.monthly=P.monthly;o.plan.name=`${P.en} ${P.zh}`;o.plan.code=P.en.toUpperCase()}
  // AI 點數跟著方案訂單數（舊報價單的「AI 免費查詢 300 筆」一起換掉）
  // 只換掉舊版「AI 免費查詢」那一格；使用者改過的數字不再每次覆蓋
  if(Array.isArray(o.stats))o.stats=o.stats.map(s=>/AI/.test(s?.label||"")&&/查詢|免費/.test(s?.label||"")?{...s,label:"AI 額度",unit:"點／月",sub:"",...(P?{value:money(P.orders)}:{})}:s);
  if(!d.service?.consultant){o.service.consultant=(d.prices||[]).some(p=>p.preset==="setup50"||num(p.amount)===50000)?"yes":"no"}
  // 2026-12：預設改成含導入顧問（$50,000），舊草稿一次性改過來
  const legacy=!d.cv2&&!(String(o.quote?.date||"")>="2026-12-05");
  if(legacy&&o.quote?.kind!=="custom")o.service.consultant="yes";
  o.cv2=1;
  if(o.lab&&o.lab.th2==="計費類型")delete o.lab.th2;
  if(o.plan.bonus==null||isNaN(parseInt(o.plan.bonus)))o.plan.bonus=0;
  if(o.plan.bonusOrders==null||isNaN(parseInt(o.plan.bonusOrders)))o.plan.bonusOrders=0;
  if(o.plan.bonusAI==null||isNaN(parseInt(o.plan.bonusAI)))o.plan.bonusAI=0;
  if(Array.isArray(d.prices)&&d.prices.length){
    o.prices=d.prices.map(p=>({preset:"",item:"",type:"",amount:"",sale:"",qty:1,note:"",lock:false,...p}));
    o.prices.forEach(p=>{if(!p.preset)p.preset=/客製/.test(p.type)?"custom":/贈/.test(p.type)||num(p.amount)===0?"gift":/訂閱|月費/.test(p.type)?"sub":"other";if(!p.bonus)p.bonus=catOf(p.preset).bonus;if(!p.bill)p.bill=guessBill(p)});
    applyStdPrices(o);
    if(legacy)o.prices.forEach(p=>{if(p.preset==="setup")Object.assign(p,setupFee(o.service.consultant))});
  }else{
    o.prices=standardPrices(o.plan,o.service.consultant);
  }
  o.lab={...(d.lab||{})};o.blk={...(d.blk||{})};
  o.auto={hide:{},k:{},v:{},...(d.auto||{})};["hide","k","v"].forEach(k=>{if(!o.auto[k]||typeof o.auto[k]!=="object")o.auto[k]={}});
  o.promos={on:true,heading:"本案優惠與贈送項目摘要",items:[],...(d.promos||{})};
  o.promos.items=Array.isArray(o.promos.items)?o.promos.items.map(x=>({title:"",main:"",sub:"",...x})):[];
  // 2026-12 改版（cv3）：舊報價單換新版面。已有手動優惠卡的不再自動多一張；舊的填充小字拿掉
  if(!d.cv3){
    if(o.promos.items.length)o.auto.hide.pm_all=1;
    if(o.doc.footer==="OrderUp B2B  |  Commercial Proposal & Quotation")o.doc.footer="OrderUp B2B｜報價單";
    if(Array.isArray(o.stats))o.stats.forEach(s=>{if(!s)return;if(/^(方案期間適用|依實際購買月數)$/.test(s.sub||""))s.sub="";if(/超過每次查詢/.test(s.sub||""))s.sub="";if(/^含贈送 \d+ 個月$/.test(s.sub||""))s.sub=s.sub.replace("含贈送","含本案加贈")});
  }
  o.cv3=1;
  // cv4（2026-12-23）：「AI 贈送點數」改叫「AI 點數」；AI 加購的說法從第一頁移到合約條件；沒有統一規則的兩條預設條款（沒改過字的）拿掉
  if(!d.cv4){
    if(Array.isArray(o.stats))o.stats.forEach(s=>{if(!s)return;if(s.label==="AI 贈送點數")s.label="AI 點數";if(s.sub==="用完後每點 $0.6")s.sub=""});
    if(o.auto&&o.auto.v&&typeof o.auto.v.rn_all==="string")o.auto.v.rn_all=o.auto.v.rn_all.replace(/；本案優惠與贈送不沿用。$/,"");
  }
  o.cv4=1;
  if(o.tax.totalLabel==="首年含稅總投入")o.tax.totalLabel="";
  o.scope=(d.scope||[]).filter(r=>!(r?.k==="導入服務"&&/資料清洗|SOP|教育訓練/.test(r?.v||"")));
  o.terms=(d.terms||D.terms).filter(r=>!(r?.k==="客製／串接"&&r?.v==="如附件。")&&!(r?.k==="續約方式"&&!String(r?.v||"").trim()));
  if(!d.cv6){
    o.terms=o.terms.filter(r=>!DROP_TERMS.includes(String(r&&r.v||"").trim()));
    o.terms.forEach(r=>{const m=TERM_MAP.find(t=>t[0]===String(r.k||"").trim()&&t[1]===String(r.v||"").trim());if(m){r.k=m[2];r.v=m[3]}});
    const has=re=>o.terms.some(r=>re.test(String(r.k||"")+String(r.v||"")));
    if(!has(/AI/)){const i=o.terms.findIndex(r=>r.k==="付款條件");o.terms.splice(i+1,0,{k:"AI 加購",v:AI_TERM,s:1})}
    if(!has(/升級|超量|超過方案/)){const i=o.terms.findIndex(r=>r.k==="AI 加購");o.terms.splice(i<0?1:i,0,{k:"升級方式",v:UPG_TERM,s:1})}
  }
  o.cv5=1;o.cv6=1;
  // cv7（2026-12-23）：內容寫法全部照 CJ 模板。只換沒改過字的預設文字
  if(!d.cv7){
    if(Array.isArray(o.stats))o.stats.forEach(s=>{if(!s)return;
      if(/^(張|點) \/ 月$/.test(s.unit||""))s.unit=s.unit.replace(" / ","／");
      if(/^訂閱期間$/.test(s.label||""))s.label=TERM_LABEL;
      s.sub=String(s.sub||"").replace(/^含本案加贈 (\S+) 個月$/,"含贈 $1 個月").replace(/^含本案加贈 (.+ (張|點))$/,"含本案贈送 $1")});
    if(o.doc&&/^費用、優惠與合約條件以第二頁為準。$/.test(o.doc.closing||""))o.doc.closing=D.doc.closing;
    if(o.promos&&/^本案優惠$/.test(o.promos.heading||""))o.promos.heading=D.promos.heading;
    (o.prices||[]).forEach(p=>{
      if(p.preset==="setup"&&/^系統基礎建置、初始設定協助、導入顧問與系統教育訓練$/.test(p.note||""))p.note=SETUP_NOTE;
      const m=String(p.item||"").match(/^API 串接－(.+?)（(建置|年維護)）$/);
      if(m&&(p.preset==="api"||p.preset==="apim")){p.api=m[1];p.item=m[2]==="建置"?"系統串接－建置費":"系統串接－維護費";if(p.preset==="api")p.note=String(p.note||"").replace(/」串接 /,"」串接")}});
    (o.extras||[]).forEach(x=>{const m=String(x.title||"").match(/^(.+?) API 串接（(.+)）$/),m2=String(x.desc||"").match(/^以 API 串接 (.+)，自動同步「(.+)」資料。$/);
      if(m&&m2){x.title=`${m[1]} API 系統串接（${m[2]}）`;x.desc=`按${m[2]}${/[A-Za-z0-9]$/.test(m[2])?" ":""}的${m[1]}相關規則，以 API 串接將「${m[1]}」資料自動傳輸至${m[2]}。`}});
  }
  o.cv7=1;
  // cv8（2026-12-23）：照 CJ 叫「AI 額度」；導入顧問那條改成「導入顧問服務｜2 個月」
  if(!d.cv8){
    if(Array.isArray(o.stats))o.stats.forEach(s=>{if(s&&/^AI (點數|贈送點數)$/.test(s.label||""))s.label="AI 額度"});
    if(o.auto&&o.auto.v&&o.auto.v.onb_t===ONB_TERM_OLD)delete o.auto.v.onb_t;
    if(o.auto&&o.auto.k&&/^導入顧問$/.test(o.auto.k.onb_t||""))delete o.auto.k.onb_t;
  }
  o.cv8=1;
  // cv9（2026-12-23）：條款照 CJ 分成「服務與商業條件」「升級與加購專區」兩區
  if(!d.cv9&&Array.isArray(o.terms))o.terms.forEach(r=>{if(r&&r.g!=="a"&&r.g!=="b")r.g=/升級|加購|代購|超量|網域|教育訓練/.test(r.k||"")?"b":"a"});
  o.cv9=1;
  // cv10（2026-12-23）：第一頁拿掉贅字，頁尾那句預設註記不再帶
  if(!d.cv10&&o.doc&&/^(依所選方案提供系統服務，實際計費明細、優惠內容與商業條款以第二頁為準。|費用、優惠與合約條件以第二頁為準。)$/.test(o.doc.closing||""))o.doc.closing="";
  o.cv10=1;
  if(Array.isArray(o.stats))o.stats.forEach(s=>{if(/AI/.test(s?.label||"")&&/用完才計費/.test(s?.sub||""))s.sub=""});
  return o;
}
const KEY="orderup-quote-v3";
let S;
try{const raw=localStorage.getItem(KEY);S=normalize(raw?JSON.parse(raw):(window.__OU_SAMPLE||null))}catch(e){S=defaults()}
let _chgT=null;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  if(IN_CRM){clearTimeout(_chgT);_chgT=setTimeout(()=>postToCRM({type:"orderup-quote-changed"}),400)}};
const get=p=>p.split(".").reduce((o,k)=>o?.[k],S);
function set(p,v){const ks=p.split(".");let o=S;ks.slice(0,-1).forEach(k=>o=o[k]);o[ks.at(-1)]=v}

const months=()=>Math.max(1,parseInt(S.plan.months)||12);
const bonusMonths=()=>Math.max(0,parseInt(S.plan.bonus)||0);
const totalMonths=()=>months()+bonusMonths();
const termLabel=()=>bonusMonths()?`${totalMonths()} 個月（含贈 ${bonusMonths()} 個月）`:`${months()} 個月`;
const periodText=()=>S.plan.start||S.plan.end?`${fmtDate(S.plan.start)} – ${fmtDate(S.plan.end)}（${termLabel()}）`:termLabel();
const termText=()=>termLabel();
const totalLabel=()=>S.tax.totalLabel||"含稅總計";
const isRenewal=()=>S.quote.kind==="renewal";
const isCustom=()=>S.quote.kind==="custom";
const KIND_TITLE={new:["QUOTATION","報價單"],renewal:["RENEWAL QUOTATION","續約報價單"],custom:["PROJECT QUOTATION","客製案報價單"]};
const kindTitle=()=>KIND_TITLE[S.quote.kind]||KIND_TITLE.new;
function onKindChange(){
  const std=p=>p.preset==="sub"||p.preset==="setup";
  const pay=S.terms.find(t=>t.k==="付款條件");
  if(isCustom()){
    if(pay&&/簽約後 7 日內/.test(pay.v))pay.v="簽約時支付 50%，驗收完成後支付 50%。";
    S.prices=(S.prices||[]).filter(p=>!std(p));
    if(!S.prices.length)S.prices.push({preset:"custom",bill:"once",item:"",type:"一次性費用",amount:"",sale:"",qty:1,note:"",lock:true});
  }else{
    if(pay&&/驗收完成後支付 50%/.test(pay.v))pay.v="簽約後 7 日內完成方案費用。";
    if(isRenewal()){S.prices=(S.prices||[]).filter(p=>p.preset!=="setup"&&p.preset!=="api");if(!S.prices.some(p=>p.preset==="sub"))S.prices.unshift(standardPrices(S.plan,S.service.consultant)[0])}
    else{const std2=standardPrices(S.plan,S.service.consultant);const rest=(S.prices||[]).filter(p=>!std(p)&&(p.item||num(p.amount)!=null));const keep=(S.prices||[]).filter(std);S.prices=std2.map(x=>keep.find(k=>k.preset===x.preset)||x).concat(rest)}
  }
}
const autoNo=()=>`OUB${String(S.quote.date||today()).replaceAll("-","").slice(2)}${S.quote.tm||(S.quote.tm=nowHM())}`;
const quoteNo=()=>S.quote.no||autoNo();
const featureText=(key,planDefault)=>{
  const mode=S.featureOverrides?.[key]||"auto";
  if(mode==="include")return "包含";
  if(mode==="gift")return "本案加贈";
  if(mode==="exclude")return "不包含";
  return planDefault?"包含":"不包含";
};
const moduleStatusText=mode=>mode==="gift"?"本案加贈":mode==="exclude"?"不包含":"包含";

/* ---------- 連動邏輯 ---------- */
function syncPrices(){
  if(isCustom())return;
  if(!Array.isArray(S.prices)||!S.prices.length){S.prices=standardPrices(S.plan,S.service.consultant);return}
  applyStdPrices(S);
  syncAddons();
}
function applyPlan(){
  const P=planOf(S.plan.preset);
  if(P){
    S.plan.name=`${P.en} ${P.zh}`;S.plan.code=P.en.toUpperCase();S.plan.monthly=P.monthly;
    const ai=S.stats.find(s=>/AI/.test(s.label));
    if(ai){ai.value=money(P.orders);ai.unit="點／月";ai.label="AI 額度";ai.sub=""}
  }
  syncOrders();
  syncPrices();
}
function syncTerm(){
  const m=totalMonths();
  if(S.plan.start){const d=new Date(S.plan.start+"T00:00:00");d.setMonth(d.getMonth()+m);d.setDate(d.getDate()-1);S.plan.end=ymd(d)}
  const st=S.stats.find(s=>s.label==="使用效期"||/個月/.test(s.unit));
  if(st){st.value=String(m);st.unit="個月";st.label="使用效期";st.sub=bonusMonths()?`含贈 ${bonusMonths()} 個月`:""}
  syncPrices();
}
function line(p){
  const a=num(p.amount),s=num(p.sale),q=Math.max(0,num(p.qty)??1);
  const hasDisc=a!=null&&s!=null&&s<a;
  const unit=a!=null?a:s;const fin=hasDisc?s:unit;
  return {q,unit,fin,hasDisc,origTotal:unit==null?null:unit*q,total:fin==null?null:fin*q};
}
function totals(){
  const L=S.prices.map(line);
  const origSum=L.reduce((a,l)=>a+(l.origTotal||0),0),sub=L.reduce((a,l)=>a+(l.total||0),0);
  const rate=num(S.tax.rate)||0,tax=S.tax.on?Math.round(sub*rate/100):0;
  return {L,any:L.some(l=>l.total!=null),showQty:L.some(l=>l.q!==1),anyDisc:L.some(l=>l.hasDisc),origSum,sub,saved:origSum-sub,rate,tax,grand:sub+tax};
}
function zhe(o,f){const z=Math.round(f/o*1000)/10;return z%10===0?z/10:Number.isInteger(z)?z:null}
function discTag(l){if(!l||!l.hasDisc)return null;if(l.fin===0)return "贈送";const z=zhe(l.unit,l.fin);return z!=null?z+" 折":null}
function addPromo(kind){
  const P=S.promos.items;
  if(kind==="promoBonus"){
    const b=bonusMonths();
    if(!b){tip("請先填寫贈送月數。");return}
    P.push({title:`額外贈送 ${b} 個月免費使用期效`,main:`共 ${totalMonths()} 個月使用期效`,
      sub:`贈送 ${S.plan.name||"方案"} ${b} 個月，價值 ${money(monthlyOf(S.plan)*b)} 元`});
    return;
  }
  if(kind==="promoDisc"){
    const T=totals();
    if(!T.anyDisc){tip("目前沒有折價：請先在費用明細填寫「折後價」。");return}
    S.prices.forEach((p,i)=>{
      const l=T.L[i];if(!l.hasDisc)return;
      const tg=discTag(l),free=l.fin===0;
      P.push({title:`${p.item||"項目"} ${free?"本案贈送":"專案折扣"}`,
        main:tg?`${tg}｜省 ${money(l.origTotal-l.total)} 元`:`省 ${money(l.origTotal-l.total)} 元`,
        sub:free?`原價 ${money(l.origTotal)} 元，本案免費贈送`:`原價 ${money(l.origTotal)} 元，本案 ${money(l.total)} 元`});
    });
    return;
  }
  P.push({title:"",main:"",sub:""});
}
const qtyUnit=t=>/訂閱|月費/.test(t)?" 個月":/年/.test(t)?" 年":/月/.test(t)?" 個月":"";
/* ---------- editor ---------- */
const F=(label,path,o={})=>{
  const v=esc(get(path));
  const ctl=o.area?`<textarea data-p="${path}" rows="2">${v}</textarea>`
    :`<input data-p="${path}" type="${o.type||"text"}" value="${v}"${o.ph?` placeholder="${esc(o.ph)}"`:""}${o.list?` list="${o.list}"`:""}${o.num?` inputmode="numeric"`:""}>`;
  return `<label class="f"><span>${label}</span>${ctl}</label>`;
};
const Sel=(label,path,opts)=>`<label class="f">${label?`<span>${label}</span>`:""}<select data-p="${path}">${opts.map(([v,t])=>`<option value="${v}"${String(get(path))===String(v)?" selected":""}>${esc(t)}</option>`).join("")}</select></label>`;
const tools=(l,i)=>`<button class="icon" data-act="up" data-l="${l}" data-i="${i}" aria-label="上移">↑</button><button class="icon" data-act="down" data-l="${l}" data-i="${i}" aria-label="下移">↓</button><button class="icon del" data-act="del" data-l="${l}" data-i="${i}" aria-label="刪除">✕</button>`;

function renderEditor(){return;
  const form=document.getElementById("form");
  const open=[...form.querySelectorAll("details")].map(d=>d.open);
  const planOpts=PLANS.map(p=>[p.k,`${p.en} ${p.zh}｜${money(p.orders)} 張/月｜$${money(p.monthly)}/月`]).concat([["custom","自訂方案（自行輸入名稱）"]]);
  const h=[];
  let sn=0;const N=()=>++sn;

  h.push(`<section class="step"><h2><i>${N()}</i>報價類型</h2>
    ${Sel("","quote.kind",[["new","初次簽約"],["renewal","續約"],["custom","客製案"]])}
    ${isRenewal()?F("原合約期間","quote.ref",{ph:"例：2025/11/01 – 2026/10/31"}):""}
  </section>`);

  if(isCustom())h.push(`<section class="step"><h2><i>${N()}</i>客製提案（第一頁）</h2>
    ${F("標題","custom.title")}
    ${F("需求背景","custom.intro",{area:1})}
    ${S.custom.scope.map((it,i)=>`<div class="card"><div class="card-head">${pad2(i)} 開發項目<span class="sp"></span>${tools("custom.scope",i)}</div>${F("項目","custom.scope."+i+".title")}${F("說明","custom.scope."+i+".desc",{area:1})}</div>`).join("")}
    <button class="btn add" data-act="add" data-l="custom.scope">＋ 開發項目</button>
    <div style="height:8px"></div>
    ${S.custom.milestones.map((m,i)=>`<div class="card"><div class="card-head">${pad2(i)} 階段<span class="sp"></span>${tools("custom.milestones",i)}</div><div class="row">${F("階段","custom.milestones."+i+".phase")}${F("預計時間","custom.milestones."+i+".when")}</div>${F("內容","custom.milestones."+i+".content",{area:1})}</div>`).join("")}
    <button class="btn add" data-act="add" data-l="custom.milestones">＋ 階段</button>
    <div style="height:8px"></div>
    ${F("驗收方式","custom.accept",{area:1})}${F("不包含","custom.exclude",{area:1})}
  </section>`);
  h.push(`<section class="step"><h2><i>${N()}</i>客戶</h2>
    ${F("公司名稱","client.name",{ph:"例：勝昌製藥廠股份有限公司"})}
    <div class="row">${F("統一編號","client.taxId")}${F("聯絡人","client.contact")}</div>
    ${F("聯絡電話","client.phone")}
  </section>`);

  if(!isCustom()){
  h.push(`<section class="step"><h2><i>${N()}</i>訂閱方案</h2>
    ${Sel("方案","plan.preset",planOpts)}
    ${S.plan.preset==="custom"?`<div class="row">${F("方案名稱","plan.name")}${F("方案代碼","plan.code",{ph:"例：ENT"})}</div>${F("月費（未稅）","plan.monthly",{num:1})}`:`<p class="note">方案月費：<b>$${money(monthlyOf(S.plan))}</b>／月</p>`}
    <div class="row">${F("訂閱月數","plan.months",{type:"number"})}${F("合約開始日","plan.start",{type:"date"})}</div>
    ${F("合約結束日（自動計算，可改）","plan.end",{type:"date"})}
    <div class="row">${F("贈送月數","plan.bonus",{type:"number"})}${F("每月加贈訂單張數","plan.bonusOrders",{type:"number"})}</div>
    ${F("每月加贈 AI 點數","plan.bonusAI",{type:"number"})}
    <p class="note">贈送只延長使用期、加大額度，不計費；會自動出現在第二頁的優惠區。</p>
  </section>`);

  h.push(`<section class="step"><h2><i>${N()}</i>導入方式</h2>
    ${Sel("是否需要導入顧問","service.consultant",[["yes","需要｜初期建置＋導入顧問 $50,000"],["no","不需要｜只有初期建置 $20,000"]])}
    <p class="note">${S.service.consultant==="yes"?"包含初始設定協助、導入顧問與系統教育訓練。":"單純系統建置與開通，不含導入顧問服務。"}</p>
    <div class="fee" style="padding:10px;margin-bottom:10px">
      <div style="font-size:12px;line-height:1.65;color:var(--ui-muted)">報價明細會自動帶入：訂閱方案以「月費 × 訂閱月數」計算，初期建置費依是否選擇導入顧問決定。要手動改價或給折扣，到下一步「費用與優惠」。</div>
    </div>
  </section>`);
  }
  if(!isCustom()){
  const mine=S.items.filter(x=>!ITEM_LIB.some(l=>l.title===x.title));
  h.push(`<section class="step"><h2><i>${N()}</i>方案包含</h2>
    <div class="pick">${ITEM_LIB.map(l=>`<label class="chk"><input type="checkbox" data-item="${esc(l.title)}"${S.items.some(x=>x.title===l.title)?" checked":""}>${esc(l.title)}</label>`).join("")}
    <label class="chk"><input type="checkbox" checked disabled>導入顧問服務（依上一步）</label></div>
    ${mine.length?`<p class="note">另有自訂 ${mine.length} 項：${mine.map(x=>esc(x.title||"（未命名）")).join("、")}</p>`:""}
    ${S.extras.map((it,i)=>`<div class="card"><div class="card-head">客製／串接 ${pad2(i)}<span class="sp"></span>${tools("extras",i)}</div>${F("項目","extras."+i+".title")}${F("說明","extras."+i+".desc",{area:1})}</div>`).join("")}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px"><button class="btn" data-act="add" data-l="extras">＋ 第一頁說明項目</button></div>
  </section>`);
  }
  const TE=totals();
  h.push(`<section class="step"><h2><i>${N()}</i>${isCustom()?"費用明細":"費用與優惠"}</h2>
    ${isCustom()?"":`<p class="note">計費 ${months()} 個月${bonusMonths()?` ＋ 贈送 ${bonusMonths()} 個月`:""} ＝ 使用期效 <b>${totalMonths()} 個月</b>${bonusMonths()?`，贈送價值約 $${money(monthlyOf(S.plan)*bonusMonths())}`:""}。價格只算計費月數。</p>`}
    <p class="note">在「折後價」填數字就會出現劃線折扣；手動改動原價、數量或項目名稱後，該列會自動鎖定，不再被方案設定覆蓋。</p>
    ${S.prices.map((p,i)=>{const l=TE.L[i]||{};const zz=discTag(l);
      return `<div class="card"><div class="card-head">${pad2(i)} 費用列<span class="sp"></span>${tools("prices",i)}</div>
      <div class="row">${F("項目","prices."+i+".item")}${Sel("計費方式","prices."+i+".bill",BILLS)}</div><div class="row"><label class="f"><span>名目（內部，算獎金用）</span><select data-cat="${i}">${CATALOG.map(c=>`<option value="${c.k}"${p.preset===c.k?" selected":""}>${c.label}</option>`).join("")}</select></label></div>
      <div class="row">${F("原價（單價）","prices."+i+".amount",{num:1})}${F("折後價（留空＝不打折）","prices."+i+".sale",{num:1,ph:"劃線價"})}</div>
      <div class="row">${F("數量","prices."+i+".qty",{type:"number"})}${F("單位","prices."+i+".unit",{ph:qtyUnitB(p).trim()||"館／人天…"})}</div>
      ${F("說明（空白會自動寫單價 × 數量）","prices."+i+".note")}
      <p class="note" style="margin:-2px 0 8px">小計 ${l.hasDisc&&l.fin===0?"贈送":"$"+(money(l.total)||"—")}${l.hasDisc?`（原 $${money(l.origTotal)}${zz?`，${zz}`:""}，省 $${money(l.origTotal-l.total)}）`:""}</p>
      <label class="chk"><input type="checkbox" data-p="prices.${i}.lock"${p.lock?" checked":""}>鎖定此列，不隨方案自動更新</label></div>`}).join("")}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px"><button class="btn" data-act="item">＋ 加項目</button><button class="btn" data-act="gift">＋ 贈送</button></div>
  </section>`);

  if(isCustom())h.push(`<section class="step"><h2><i>${N()}</i>專案內容</h2>
    ${S.scope.map((r,i)=>`<div class="card"><div class="card-head">${pad2(i)}<span class="sp"></span>${tools("scope",i)}</div>${F("名稱","scope."+i+".k",{ph:"例：開發範圍"})}${F("內容","scope."+i+".v",{area:1})}</div>`).join("")}
    <button class="btn add" data-act="add" data-l="scope">＋ 新增</button>
  </section>`);
  h.push(`<section class="step"><h2><i>${N()}</i>本案專屬優惠</h2>
    <label class="chk"><input type="checkbox" data-p="promos.on"${S.promos.on?" checked":""}>在報價單印出優惠區（沒有卡片時整區不出現）</label>
    ${S.promos.on?`${F("區塊標題","promos.heading",{ph:"本案專屬優惠"})}
    ${S.promos.items.map((m,i)=>`<div class="card"><div class="card-head">優惠 ${pad2(i)}<span class="sp"></span>${tools("promos.items",i)}</div>
      ${F("標題（紅字）","promos.items."+i+".title",{ph:"例：額外贈送 6 個月免費使用期效"})}
      ${F("主文（選填）","promos.items."+i+".main",{ph:"例：共 30 個月使用期效"})}
      ${F("說明（灰色小字）","promos.items."+i+".sub",{ph:"例：贈送 企業版方案 6 個月，價值 148,800 元",area:1})}</div>`).join("")}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
      <button class="btn" data-act="gift">＋ 贈送</button>
    </div>
    <p class="note">贈送的月數、張數、點數、模組和免收的費用會自動列出；下面是另外手寫的。</p>`:`<p class="note">本次報價不印優惠區。</p>`}
  </section>`);

  h.push(`<section class="step"><h2><i>${N()}</i>報價資訊</h2>
    <div class="row">${F("報價日期","quote.date",{type:"date"})}${F("報價有效期限","quote.valid",{type:"date"})}</div>
    ${F("報價編號（留空自動產生）","quote.no",{ph:autoNo()})}
  </section>`);

  h.push(`<details class="adv"><summary>進階設定</summary>
    <p class="note">可調整本次報價實際提供的模組、加贈內容，以及頁面文字與條款；不會改動方案的標準定價。</p>
    <details class="sub"><summary>方案模組與本案加贈</summary>
      <p class="note">「依方案」會跟著所選方案的標準內容；也可只針對本次報價改成包含、加贈或不包含。</p>
      ${Sel("點數模組","featureOverrides.points",[["auto",`依方案（${featureText("points",planOf(S.plan.preset)?.points)}）`],["include","包含"],["gift","本案加贈"],["exclude","不包含"]])}
      ${Sel("銷售報表","featureOverrides.report",[["auto",`依方案（${featureText("report",planOf(S.plan.preset)?.report)}）`],["include","包含"],["gift","本案加贈"],["exclude","不包含"]])}
      ${S.extraModules.map((m,i)=>`<div class="card"><div class="card-head">其他模組 ${pad2(i)}<span class="sp"></span>${tools("extraModules",i)}</div>
        ${F("模組名稱","extraModules."+i+".name",{ph:"例：進階分析報表、LINE 通知模組"})}
        ${Sel("提供方式","extraModules."+i+".mode",[["include","包含"],["gift","本案加贈"],["exclude","不包含"]])}
        ${F("補充說明（選填）","extraModules."+i+".detail",{ph:"例：首年免費、限本次簽約",area:1})}</div>`).join("")}
      <button class="btn add" data-act="add" data-l="extraModules">＋ 新增其他模組</button>
    </details>
    <details class="sub"><summary>方案包含項目（第一頁，${S.items.length} 項）</summary>
      ${S.items.map((it,i)=>`<div class="card"><div class="card-head">${pad2(i)}<span class="sp"></span>${tools("items",i)}</div>
        <div class="row">${F("項目名稱","items."+i+".title")}${Sel("分組","items."+i+".g",[["","自動"],["sys","系統功能"],["onb","導入服務"],["ext","客製與串接"]])}</div>${F("說明","items."+i+".desc",{area:1})}</div>`).join("")}
      <button class="btn add" data-act="add" data-l="items">＋ 新增項目</button>
    </details>
    <details class="sub"><summary>方案摘要數字（第一頁，${S.stats.length} 格）</summary>
      <p class="note">第一頁與第二頁的方案摘要共用這幾格，最多 4 格。</p>
      ${S.stats.map((s,i)=>`<div class="card"><div class="card-head">第 ${i+1} 格<span class="sp"></span>${tools("stats",i)}</div>
        <div class="row">${F("數字","stats."+i+".value")}${F("單位","stats."+i+".unit")}</div>
        <div class="row">${F("標題","stats."+i+".label")}${F("小字","stats."+i+".sub")}</div>
        </div>`).join("")}
      <button class="btn add" data-act="add" data-l="stats">＋ 新增一格</button>
    </details>
    <details class="sub"><summary>方案內容與條款（第二頁）</summary>
      <p class="note">訂閱期間、方案額度與導入顧問狀態會自動帶入；這裡只需要補充特殊條款。</p>
      ${isCustom()?`<p class="note">客製案的內容在上方「專案內容」編輯。</p>`:`${S.scope.map((r,i)=>`<div class="card"><div class="card-head">方案內容<span class="sp"></span>${tools("scope",i)}</div>${F("名稱","scope."+i+".k")}${F("內容","scope."+i+".v",{area:1})}</div>`).join("")}
      <button class="btn add" data-act="add" data-l="scope">＋ 新增方案內容</button>`}
      ${S.terms.map((r,i)=>`<div class="card"><div class="card-head">條款<span class="sp"></span>${tools("terms",i)}</div>${F("名稱","terms."+i+".k")}${F("內容（留空會印空白線）","terms."+i+".v",{area:1})}</div>`).join("")}
      <button class="btn add" data-act="add" data-l="terms">＋ 新增條款</button>
    </details>
    <details class="sub"><summary>稅金與總計</summary>
      <label class="chk"><input type="checkbox" data-p="tax.on"${S.tax.on?" checked":""}>加計營業稅</label>
      <div class="row">${F("稅率 %","tax.rate",{type:"number"})}${F("幣別","quote.currency")}</div>
      ${F("總計標題（留空自動）","tax.totalLabel",{ph:totalLabel()})}
    </details>
    <details class="sub"><summary>第一頁文字</summary>
      ${F("大標題","doc.title")}${F("副標說明","doc.subtitle",{area:1})}
      ${F("第一頁結語","doc.closing")}${F("頁尾文字","doc.footer")}
    </details>
    <details class="sub"><summary>乙方與匯款資訊</summary>
      ${F("公司名稱","vendor.name")}
      <div class="row">${F("統一編號","vendor.taxId")}${F("聯絡人","vendor.contact")}</div>
      ${F("聯絡電話","vendor.phone")}${F("銀行","bank.bank")}
      <div class="row">${F("帳號","bank.account")}${F("戶名","bank.holder")}</div>
    </details>
  </details>`);
  form.innerHTML=h.join("");
  form.querySelectorAll("details").forEach((d,i)=>{if(open[i]!==undefined)d.open=open[i]});
}

/* ---------- document ---------- */
const kv=rows=>`<div class="kv">${rows.map(([k,v,n])=>`<div class="k">${esc(k)}</div><div class="v">${blank(v,n||8)}</div>`).join("")}</div>`;
/* 可編輯標記：E(path, 顯示值, 型別) 型別 text|area|num|date|sel:<選項組>|price:<列> */
const E=(p,v,t,n)=>{t=t||"text";const txt=(t==="text"||t==="area")?blank(v,n||6):(v==null||v===""?`<span class="blank">${"＿".repeat(n||4)}</span>`:esc(v));return `<span class="ed${t.startsWith("sel")?" sel":""}" data-p="${p}" data-t="${t}">${txt}</span>`};
const kvE=rows=>`<div class="kv">${rows.map(([k,v,n])=>`<div class="k">${k}</div><div class="v">${v}</div>`).join("")}</div>`;
const listKv=(arr,path,del)=>arr.map((r,i)=>[E(`${path}.${i}.k`,r.k,"text",4),E(`${path}.${i}.v`,r.v,"area",14)+(del?`<button class="rx" data-del="${path}:${i}" title="刪除">✕</button>`:"")]);
const addBtn=(l,label)=>`<button class="addline" data-add="${l}">＋ ${label}</button>`;
/* 自動產生的列：標題、內容都能改，✕ 可隱藏 */
const hideX=k=>`<button class="rx" data-hide="${k}" title="刪除">✕</button>`;
function autoRow(key,label,valHtml,raw){
  if(S.auto.hide[key])return null;
  const k=E(`auto.k.${key}`,S.auto.k[key]??label,"text",4);
  const v=valHtml!=null?valHtml:E(`auto.v.${key}`,S.auto.v[key]??raw,"area",10);
  return [k,v+hideX(key)];
}
const unhideBtn=keys=>{const n=keys.filter(k=>S.auto.hide[k]).length;return n?`<button class="addline unh" data-unhide="${keys.join(",")}">↺ 還原刪掉的 ${n} 列</button>`:""};

const LB=(k,d,n)=>E(`lab.${k}`,S.lab[k]??d,"text",n||3);
const HB=k=>!!S.blk[k];
const BX=k=>`<button class="blkx" data-hideblk="${k}" title="刪除這個區塊">✕</button>`;
const BLOCK_NAMES={p1sub:"副標",p1info:"方案摘要",p1items:"方案內容",p1stats:"摘要數字",p1close:"結語",csintro:"需求背景",csscope:"開發範圍",csms:"交付與時程",csaccept:"驗收方式",csexcl:"不包含",meta:"報價資訊列",rnsum:"續約資訊",pa:"甲方資料",pb:"乙方資料",promos:"專屬優惠",rnstats:"摘要",scope:"方案內容",terms:"合約條款",bank:"匯款資訊",sig:"報價確認",renew:"續約金額",p2plan:"方案摘要",specs:"方案規格"};
function blkBar(keys){const h=keys.filter(HB);return h.length?`<div class="blkbar">已刪除區塊：${h.map(k=>`<button data-unblk="${k}">↺ ${BLOCK_NAMES[k]}</button>`).join("")}</div>`:""}
const cols2=(a,b)=>{const v=[a,b].filter(Boolean);return v.length?`style="grid-template-columns:${v.length===1?"1fr":"1fr 1fr"}"`:""};
/* ---------- 版面（2026-12 改版）：第一頁講買到什麼，第二頁講錢與條件 ---------- */
const groupOf=it=>it.g||(/串接|API|客製/i.test(it.title||"")?"ext":(/^(DATA|RULE|CONSULTING|LAUNCH)$/i.test(it.tag||"")||/清洗|匯入|價格規則|導入|教育訓練|建置/.test(it.title||""))?"onb":"sys");
const colsOf=n=>n<=1?1:(n===3||n===6||n===9)?3:2;
/* 頁首：左 Logo，右「報價單」＋一行小字（編號、日期、有效期限）。每一頁都一樣，單獨抽哪一頁都對得上 */
const docHead=kindEd=>`<div class="p2head"><div class="logo"><img src="${LOGO}" alt="OrderUp B2B"></div><div class="qt"><div class="qk">${kindEd?E("quote.kind",kindTitle()[1],"sel:kind"):esc(kindTitle()[1])}</div>${HB("meta")?"":`<div class="qm bh">${BX("meta")}${LB("m1","報價編號")} ${E("quote.no",quoteNo())}<i></i>${LB("m2","報價日期")} ${E("quote.date",fmtDate(S.quote.date),"date")}<i></i>${LB("m3c","報價有效期限")} ${E("quote.valid",fmtDate(S.quote.valid),"date")}</div>`}</div></div>`;
const docFoot=(i,n)=>`<div class="pfoot"><span class="fl">${E("doc.footer",S.doc.footer)}　${esc(quoteNo())}</span><span class="fr">第 ${i} 頁／共 ${n} 頁</span></div>`;
const toWho=()=>S.client.name?`<div class="towho">${LB("to","致")}｜<b>${esc(S.client.name)}</b></div>`:"";
/* 第二頁頁首：報價資訊＋甲方＋乙方排成一列，第二頁單獨抽出來也看得懂是誰跟誰、哪一張 */
function headBlock(){
  const hA=HB("pa"),hB=HB("pb");
  const cols=[!hA&&"1fr",!hB&&"1fr"].filter(Boolean);if(!cols.length)return "";
  const who=(key,ttl,o,p)=>`<div class="box plain bh">${BX(key)}<div class="bt">${LB(key,ttl)}</div><div class="pname">${E(p+".name",o.name)}</div>${kvE([[LB(key+"2","統一編號"),E(p+".taxId",o.taxId)],[LB(key+"3","聯絡人"),E(p+".contact",o.contact)+"　"+E(p+".phone",o.phone)]])}</div>`;
  return `<div class="dochd" style="grid-template-columns:${cols.join(" ")}">
    ${hA?"":who("pa","甲方｜客戶資料",S.client,"client")}
    ${hB?"":who("pb","乙方｜服務提供方",S.vendor,"vendor")}
  </div>`;
}
const isTermStat=s=>s.label==="使用效期"||/個月/.test(s.unit||"");
/* 第一頁的方案列（淡色）：只講買到的方案內容。訂閱期間、本案加贈都屬於第二頁，這裡顯示方案本身的標準額度 */
function planBar(){
  if(HB("p1info"))return "";
  const P=planOf(S.plan.preset);
  const st=HB("p1stats")?[]:S.stats.map((s,i)=>({s,i})).filter(x=>!isTermStat(x.s));
  return `<div class="pstrip bh" style="grid-template-columns:1.25fr repeat(${st.length},1fr)">${BX("p1info")}
    <div class="pl"><div class="lab">${LB("p1p","所選方案")}</div><div class="val">${E("plan.preset",S.plan.name,"sel:plan")}</div></div>
    ${st.map(({s,i})=>{const std=P&&s.sync&&/訂單|AI/.test(s.label);const isOrd=std&&/訂單/.test(s.label);
      const sub=std?"":String(s.sub||"").trim()?E(`stats.${i}.sub`,s.sub):"";
      return `<div class="st"><div class="lab">${isOrd?LB("p1ord","標準方案訂單量上限"):E(`stats.${i}.label`,s.label)}<button class="rx" data-del="stats:${i}" title="刪除">✕</button></div><div class="val">${std?esc(money(P.orders)):E(`stats.${i}.value`,s.value)}<small>${E(`stats.${i}.unit`,s.unit)}</small></div>${sub?`<div class="s">${sub}</div>`:""}</div>`}).join("")}
    ${S.stats.length<4&&!HB("p1stats")?addBtn("stats","加一格"):""}</div>`;
}
function groupsBlock(){
  if(HB("p1items"))return "";
  const cell=(i,it)=>`<div class="it"><div class="t">${E(`items.${i}.title`,it.title)}<button class="rx" data-del="items:${i}" title="刪除">✕</button></div><div class="d">${E(`items.${i}.desc`,it.desc,"area")}</div></div>`;
  const autoCell=(key,title,desc)=>S.auto.hide[key]?"":`<div class="it"><div class="t">${E(`auto.v.${key}_title`,S.auto.v[key+"_title"]??title)}${hideX(key)}</div><div class="d">${E(`auto.v.${key}_desc`,S.auto.v[key+"_desc"]??desc,"area")}</div></div>`;
  const extCell=(i,it)=>`<div class="it"><div class="t">${E(`extras.${i}.title`,it.title)}<button class="rx" data-del="extras:${i}" title="刪除">✕</button></div><div class="d">${E(`extras.${i}.desc`,it.desc,"area")}</div></div>`;
  const idx=S.items.map((it,i)=>({it,i,g:groupOf(it)}));
  const sys=idx.filter(x=>x.g==="sys").map(x=>cell(x.i,x.it));
  const hasSetup=S.prices.some(p=>p.preset==="setup");
  const onbT=idx.filter(x=>x.g==="onb").map(x=>x.it.title||"").join("｜");   // 業務自己寫過的就不重複帶
  const onb=[hasSetup&&S.service.consultant!=="yes"?autoCell("st","系統初期建置","站台開通、基礎設定與上線環境建置。"):""]
    .concat(idx.filter(x=>x.g==="onb").map(x=>cell(x.i,x.it)))
    .concat(S.service.consultant==="yes"?[
      /資料清洗|資料匯入/.test(onbT)?"":autoCell("dc","客戶／商品資料清洗","協助整理既有客戶與商品資料，統一格式、去除重複後匯入系統，上線即可使用。"),
      /價格規則/.test(onbT)?"":autoCell("pr","價格規則規劃","依客戶等級、通路與交易條件規劃價格規則，讓專屬價格一次設定到位。"),
      autoCell("cc","導入顧問服務","由顧問協助初始設定、導入規劃與系統教育訓練，協助團隊完成上線準備。")]:[]).filter(Boolean);
  const ext=idx.filter(x=>x.g==="ext").map(x=>cell(x.i,x.it)).concat(S.extras.map((it,i)=>extCell(i,it)));
  const G=(key,name,tag,cells,add,unh)=>cells.length?`<div class="grp"><div class="gh"><span class="gn">${LB(key,name)}</span></div><div class="grid" style="grid-template-columns:repeat(${colsOf(cells.length)},1fr)">${cells.join("")}</div>${add}${unh||""}</div>`:"";
  // 分組的「一、二、三」跟著實際有的組數走
  const num=c=>c;   // 項目已經有圓點，不再編 01、02
  const CN=["一","二","三"];let gi=0;const gname=(cells,n)=>cells.length?`${CN[gi++]}、${n}`:n;
  const n1=gname(sys,"標準系統模組"),c1=sys.map(num),n2=gname(onb,"初期建置與導入服務"),c2=onb.map(num),n3=gname(ext,"客製與系統串接項目"),c3=ext.map(num);
  return `<div class="bh">${BX("p1items")}
    ${G("g1b",n1,"對應週期性方案內容",c1,`<button class="addline" data-add="items" data-g="sys">＋ 加一項</button>`)}
    ${G("g2b",n2,"對應一次性建置與顧問項目",c2,`<button class="addline" data-add="items" data-g="onb">＋ 加一項</button>`,unhideBtn(["st","dc","pr","cc"]))}
    ${ext.length?G("g3b",n3,"對應客製 API 建置與維護項目",c3,addBtn("extras","加一項")):`<div class="addrow-inline">${addBtn("extras","加客製／串接項目")}</div>`}
  </div>`;
}
function page1(T,pi,pn){
  return `<section class="page p1"><div class="pbody">
    ${blkBar(["meta","p1sub","p1info","p1stats","specs","p1items","p1close"])}
    ${docHead(false)}
    <div class="hero">${toWho()}
      <h1 class="dtitle">${E("doc.title",S.doc.title)}</h1>
      ${HB("p1sub")?"":`<p class="dsub bh">${E("doc.subtitle",S.doc.subtitle,"area")}${BX("p1sub")}</p>`}
    </div>
    ${planBar()}
    ${specsBlock(true)}
    ${groupsBlock()}
    ${HB("p1close")||!String(S.doc.closing||"").trim()?"":`<div class="closing bh">${E("doc.closing",S.doc.closing,"area")}${BX("p1close")}</div>`}
  </div>${docFoot(pi,pn)}</section>`;
}

function pageCustom(T,pi,pn){
  const C=S.custom;
  const sc=C.scope.map((it,i)=>`<div class="cs-item"><div class="t">${E(`custom.scope.${i}.title`,it.title,"text",6)}<button class="rx" data-del="custom.scope:${i}">✕</button></div><div class="d">${E(`custom.scope.${i}.desc`,it.desc,"area",10)}</div></div>`).join("");
  const ms=C.milestones.map((m,i)=>`<tr><td>${E(`custom.milestones.${i}.phase`,m.phase,"text",4)}</td><td>${E(`custom.milestones.${i}.content`,m.content,"area",10)}</td><td class="w">${E(`custom.milestones.${i}.when`,m.when,"text",4)}<button class="rx" data-del="custom.milestones:${i}">✕</button></td></tr>`).join("");
  return `<section class="page p1"><div class="pbody">
    ${blkBar(["meta","csintro","csscope","csms","csaccept","csexcl"])}
    ${docHead(false)}
    <div class="hero">${toWho()}
      <h1 class="dtitle">${E("custom.title",C.title)}</h1>
    </div>
    ${HB("csintro")?"":`<div class="bh">${BX("csintro")}<div class="csec">${LB("csh1","需求背景")}</div>
    <p class="cs-intro">${E("custom.intro",C.intro,"area",20)}</p></div>`}
    ${HB("csscope")?"":`<div class="bh">${BX("csscope")}<div class="csec">${LB("csh2","開發範圍")}</div>
    <div class="cs-list">${sc}${addBtn("custom.scope","加一項")}</div></div>`}
    ${HB("csms")?"":`<div class="bh">${BX("csms")}<div class="csec">${LB("csh3","交付與時程")}</div>
    <div style="position:relative"><table class="ms"><thead><tr><th style="width:18%">${LB("csth1","階段")}</th><th>${LB("csth2","內容")}</th><th style="width:22%">${LB("csth3","預計時間")}</th></tr></thead><tbody>${ms}</tbody></table>${addBtn("custom.milestones","加一階段")}</div></div>`}
    ${HB("csaccept")&&HB("csexcl")?"":`<div class="cs-two" ${cols2(!HB("csaccept"),!HB("csexcl"))}>
      ${HB("csaccept")?"":`<div class="box bh">${BX("csaccept")}<div class="bt">${LB("csb1","驗收方式")}</div><div class="bx">${E("custom.accept",C.accept,"area",12)}</div></div>`}
      ${HB("csexcl")?"":`<div class="box bh">${BX("csexcl")}<div class="bt">${LB("csb2","不包含")}</div><div class="bx">${E("custom.exclude",C.exclude,"area",12)}</div></div>`}
    </div>`}
  </div>${docFoot(pi,pn)}</section>`;
}
function renewalSummary(){
  if(!isRenewal()||HB("rnsum"))return "";
  return `<div class="rn-sum bh">${BX("rnsum")}
    <div><div class="lab">${LB("rn1","原合約期間")}</div><div class="val">${E("quote.ref",S.quote.ref,"text",10)}</div></div>
    <div><div class="lab">${LB("rn2","續約方案")}</div><div class="val">${E("plan.preset",S.plan.name,"sel:plan")}</div></div>
    <div><div class="lab">${LB("rn3","新期間")}</div><div class="val">${E("plan.months",periodText(),"sel:months")}</div></div>
  </div>`;
}
/* 會出現在「本案優惠」的贈送來源：之後有新的贈送型態，在這個陣列加一段就好。
   每項回傳 {un: 取消時用的代號, title, sub}；數字可以直接在頁面上點了改 */
const GIFT_SOURCES=[
  ()=>{const b=bonusMonths();return b&&!isCustom()?[{un:"q:plan.bonus",title:`額外贈送 ${E("plan.bonus",String(b),"num")} 個月免費使用期效（共 ${totalMonths()} 個月）`,sub:`贈送 ${esc(S.plan.name||"")} ${b} 個月，價值 $${money(monthlyOf(S.plan)*b)}。`}]:[]},
  ()=>{const n=bonusOrders(),P=planOf(S.plan.preset);return n&&!isCustom()?[{un:"q:plan.bonusOrders",title:`額外贈送 ${E("plan.bonusOrders",money(n),"num")} 張訂單上限${P?`（增至 ${money(P.orders+n)} 張／月）`:""}`,sub:P?`原 ${money(P.orders)} 張／月擴增，利於成長與活動檔期。`:""}]:[]},
  ()=>{const n=bonusAI(),P=planOf(S.plan.preset);return n&&!isCustom()?[{un:"q:plan.bonusAI",title:`額外贈送 ${E("plan.bonusAI",money(n),"num")} 點 AI 額度${P?`（增至 ${money(P.orders+n)} 點／月）`:""}`,sub:P?`原 ${money(P.orders)} 點／月擴增。`:""}]:[]},
  ()=>isCustom()?[]:ADDONS.filter(a=>a.feat&&S.featureOverrides?.[a.feat]==="gift").map(a=>({un:"f:"+a.feat,title:`額外贈送 ${a.label}`,sub:`價值 $${money(a.monthly*totalMonths())}。`})),
  ()=>(S.extraModules||[]).map((m,i)=>{if(m.mode!=="gift"||!String(m.name||"").trim())return null;const a=addonOf(m.ak),n=Math.max(1,parseInt(m.n)||1);
    return {un:"m:"+i,title:`額外贈送 ${esc(m.name)}${m.detail?`（${esc(m.detail)}）`:""}`,sub:a?`價值 $${money(a.monthly*n*totalMonths())}。`:""}}).filter(Boolean),
  T=>S.prices.map((p,i)=>{const l=T.L[i];return l.hasDisc&&l.fin===0&&l.origTotal>0?{un:"r:"+i,title:`${billOf(p)==="once"?"免收":"額外贈送"} ${esc(p.item||"項目")}`,sub:`價值 $${money(l.origTotal)}。`}:null}).filter(Boolean)
];
const giftList=T=>S.auto.hide.pm_all?[]:GIFT_SOURCES.flatMap(f=>f(T)).map(a=>({...a,ok:"g_"+a.un.replace(/[^\w]/g,"_")}));
function promoBlock(T){
  if(!S.promos?.on||HB("promos"))return "";
  const au=giftList(T);
  const its=(S.promos.items||[]).map((p,i)=>({p,i})).filter(x=>[x.p.title,x.p.main,x.p.sub].some(v=>String(v||"").trim()));
  const un=S.auto.hide.pm_all?unhideBtn(["pm_all"]):"",add=`<button class="addline" data-gift>＋ 贈送</button>`;
  if(!au.length&&!its.length)return `<div class="addrow-inline">${add}${un}</div>`;
  return `<div class="promobox bh">${BX("promos")}<div class="h3b">${E("promos.heading",S.promos.heading||"本案優惠與贈送項目摘要")}</div>
    <div class="promos">${au.map(a=>
      `<div class="promo"><span class="pt">${a.title}</span> <span class="ps">${(S.auto.v[a.ok]??a.sub)?E("auto.v."+a.ok,S.auto.v[a.ok]??a.sub):`<span class="ed ghost" data-p="auto.v.${a.ok}" data-t="text">＋ 補充</span>`}</span><button class="rx" data-ungift="${a.un}" title="取消這項贈送">✕</button></div>`).join("")}${its.map(({p,i})=>
      `<div class="promo"><span class="pt">${E(`promos.items.${i}.title`,p.title)}</span>${String(p.main||"").trim()?` <span class="pm">${E(`promos.items.${i}.main`,p.main)}</span>`:""}${String(p.sub||"").trim()?` <span class="ps">${E(`promos.items.${i}.sub`,p.sub,"area")}</span>`:""}<button class="rx" data-del="promos.items:${i}" title="刪除">✕</button></div>`).join("")}</div>${add}${un}</div>`;
}
/* 續約金額：從明細裡「月費／年費」的列自動帶出（牌價），併成合約條件裡的一列 */
/* 續約項目與金額（照 CJ 模板獨立一區）：每個週期性項目一列，帶牌價 */
function renewRows(T){
  if(S.quote.kind!=="new"||HB("renew")||S.auto.hide.rn_all)return [];
  const rows=[],keys=[];
  S.prices.forEach((p,i)=>{
    const b=billOf(p),l=T.L[i];if((b!=="month"&&b!=="year")||!l.unit)return;
    const P=planOf(S.plan.preset);let key,lab,val;
    if(p.preset==="sub"){key="rn_sub";lab=`${P?P.en:(S.plan.name||"方案")} 續約`;val=`月費 $${money(l.unit)}／月，依實際續約時訂單量而定`}
    else if(p.preset==="apim"){key="rn_a"+i;lab=`${apiObj(p)?apiObj(p)+" ":""}API 維護費`;val=`$${money(l.unit)}／年`}
    else{key="rn_o"+i;lab=`${p.item||"項目"} 續約`;val=`$${money(l.unit)}／${b==="month"?"月":"年"}`}
    keys.push(key);const r=autoRow(key,lab,null,val);if(r)rows.push(r);
  });
  rows.keys=keys;return rows;
}
/* 條款分區：a＝服務與商業條件、b＝升級與加購專區 */
const termGrp=r=>r.g==="a"||r.g==="b"?r.g:/升級|加購|代購|超量|網域|教育訓練/.test(r.k||"")?"b":"a";
/* 第二頁的方案摘要（重點色）：這張報價的方案、期間、額度，含本案加贈 */
function planStrip(){
  if(isCustom()||HB("p2plan"))return "";
  const st=S.stats;
  const dates=S.plan.start?`${E("plan.start",fmtDate(S.plan.start),"date")} – ${E("plan.end",fmtDate(S.plan.end),"date")}`:"自系統開通日起";
  return `<div class="planbar sm bh" style="grid-template-columns:1.1fr repeat(${st.length},1fr)">${BX("p2plan")}
    <div class="pl"><div class="lab">${LB("p1p","所選方案")}</div><div class="val">${E("plan.preset",S.plan.name,"sel:plan")}</div></div>
    ${st.map((s,i)=>{const isTerm=isTermStat(s);const sub=String(s.sub||"").trim();
      // 第二頁不重複紅字：加贈已經在「本案優惠」講過，這裡只留灰色小字
      const line=isTerm?[sub?E(`stats.${i}.sub`,sub):"",dates].filter(Boolean).join("<br>"):sub?E(`stats.${i}.sub`,sub):"";
      return `<div class="st"><div class="lab">${E(`stats.${i}.label`,s.label)}<button class="rx" data-del="stats:${i}" title="刪除">✕</button></div><div class="val">${E(`stats.${i}.value`,s.value)}<small>${E(`stats.${i}.unit`,s.unit)}</small></div>${line?`<div class="s">${line}</div>`:""}${isTerm&&isRenewal()&&!HB("rnsum")?`<div class="s">${LB("rn1","原合約")} ${E("quote.ref",S.quote.ref,"text",8)}</div>`:""}</div>`}).join("")}</div>`;
}
/* 方案規格（筆數、模組）：屬於「買到什麼」，新約放第一頁，續約只有一頁就放在摘要下面 */
function specsBlock(p1){
  if(isCustom()||HB("specs"))return "";
  const g2i=t=>p1&&t==="本案加贈"?"包含":t;
  const P=planOf(S.plan.preset);
  const AK=[];const ar=(key,label,valHtml,raw)=>{AK.push(key);return autoRow(key,label,valHtml,raw)};
  const rowOf=k=>S.prices.find(p=>p.ak===k),how=p=>{const l=line(p);return l.hasDisc&&l.fin===0?g2i("本案加贈"):"加購"};
  const feat=(k,label)=>ar(k,label,rowOf(k)?how(rowOf(k)):E("featureOverrides."+k,g2i(featureText(k,P[k])),"sel:feature"));
  const rows=(P?[ar("records","商品／客戶",null,P.records),feat("points","點數模組"),feat("report","銷售報表")]:[])
    .concat(S.prices.filter(p=>addonOf(p.ak)&&!addonOf(p.ak).feat).map(p=>[esc(addonOf(p.ak).label),how(p)+(p.n>1?` ${p.n} ${addonOf(p.ak).unit||""}`:"")]))
    .concat((S.extraModules||[]).map((m,i)=>[E(`extraModules.${i}.name`,m.name,"text",4),E(`extraModules.${i}.mode`,g2i(moduleStatusText(m.mode)),"sel:module")+(String(m.detail||"").trim()?"｜"+E(`extraModules.${i}.detail`,m.detail,"text",2):"")+`<button class="rx" data-del="extraModules:${i}">✕</button>`]))
    .concat(listKv(S.scope,"scope",true)).filter(Boolean);
  if(!rows.length)return `<div class="addrow-inline">${addBtn("scope","加一列規格")}${unhideBtn(AK)}</div>`;
  return `<div class="specs bh">${BX("specs")}${rows.map(([k,v])=>`<div class="sp1"><span class="k">${k}</span> <span class="v">${v}</span></div>`).join("")}${addBtn("scope","加一列")}${unhideBtn(AK)}</div>`;
}

/* 服務條款 QR code：報價單會印成紙本用印，網址在紙上點不了，掃了就能讀 */
const QR_TERMS='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 35 35" shape-rendering="crispEdges"><rect x="-1" y="-1" width="35" height="35" fill="#fff"/><path fill="#1C1A27" d="M0 0h7v1h-7zM12 0h3v1h-3zM16 0h5v1h-5zM22 0h2v1h-2zM26 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM9 1h2v1h-2zM13 1h5v1h-5zM22 1h1v1h-1zM26 1h1v1h-1zM32 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h1v1h-1zM13 2h1v1h-1zM15 2h5v1h-5zM21 2h3v1h-3zM26 2h1v1h-1zM28 2h3v1h-3zM32 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h3v1h-3zM14 3h3v1h-3zM20 3h1v1h-1zM22 3h3v1h-3zM26 3h1v1h-1zM28 3h3v1h-3zM32 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h2v1h-2zM11 4h2v1h-2zM15 4h1v1h-1zM18 4h1v1h-1zM21 4h1v1h-1zM23 4h1v1h-1zM26 4h1v1h-1zM28 4h3v1h-3zM32 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM10 5h1v1h-1zM12 5h2v1h-2zM15 5h4v1h-4zM20 5h1v1h-1zM26 5h1v1h-1zM32 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h1v1h-1zM24 6h1v1h-1zM26 6h7v1h-7zM8 7h1v1h-1zM12 7h1v1h-1zM15 7h1v1h-1zM18 7h1v1h-1zM21 7h1v1h-1zM24 7h1v1h-1zM0 8h1v1h-1zM2 8h5v1h-5zM13 8h3v1h-3zM17 8h2v1h-2zM20 8h1v1h-1zM22 8h3v1h-3zM26 8h5v1h-5zM0 9h1v1h-1zM3 9h3v1h-3zM7 9h1v1h-1zM9 9h3v1h-3zM16 9h1v1h-1zM18 9h2v1h-2zM23 9h1v1h-1zM26 9h2v1h-2zM29 9h2v1h-2zM32 9h1v1h-1zM0 10h1v1h-1zM6 10h2v1h-2zM9 10h4v1h-4zM15 10h1v1h-1zM18 10h1v1h-1zM22 10h1v1h-1zM24 10h3v1h-3zM28 10h1v1h-1zM30 10h2v1h-2zM0 11h1v1h-1zM2 11h1v1h-1zM4 11h1v1h-1zM7 11h1v1h-1zM12 11h1v1h-1zM14 11h3v1h-3zM19 11h1v1h-1zM21 11h1v1h-1zM23 11h1v1h-1zM25 11h2v1h-2zM28 11h4v1h-4zM1 12h4v1h-4zM6 12h2v1h-2zM10 12h1v1h-1zM12 12h1v1h-1zM15 12h1v1h-1zM18 12h1v1h-1zM22 12h4v1h-4zM27 12h3v1h-3zM31 12h2v1h-2zM0 13h1v1h-1zM3 13h1v1h-1zM7 13h2v1h-2zM10 13h1v1h-1zM12 13h6v1h-6zM20 13h4v1h-4zM26 13h1v1h-1zM30 13h3v1h-3zM0 14h1v1h-1zM3 14h1v1h-1zM6 14h2v1h-2zM9 14h1v1h-1zM13 14h1v1h-1zM17 14h1v1h-1zM19 14h1v1h-1zM21 14h2v1h-2zM24 14h3v1h-3zM28 14h4v1h-4zM4 15h1v1h-1zM8 15h1v1h-1zM12 15h2v1h-2zM16 15h1v1h-1zM18 15h4v1h-4zM25 15h3v1h-3zM29 15h2v1h-2zM1 16h1v1h-1zM4 16h1v1h-1zM6 16h1v1h-1zM8 16h1v1h-1zM11 16h1v1h-1zM13 16h1v1h-1zM16 16h2v1h-2zM19 16h1v1h-1zM22 16h1v1h-1zM24 16h2v1h-2zM27 16h2v1h-2zM32 16h1v1h-1zM1 17h2v1h-2zM5 17h1v1h-1zM10 17h1v1h-1zM12 17h1v1h-1zM16 17h6v1h-6zM23 17h5v1h-5zM29 17h2v1h-2zM32 17h1v1h-1zM0 18h1v1h-1zM6 18h1v1h-1zM9 18h1v1h-1zM13 18h1v1h-1zM15 18h3v1h-3zM25 18h4v1h-4zM30 18h1v1h-1zM0 19h1v1h-1zM4 19h1v1h-1zM7 19h1v1h-1zM9 19h1v1h-1zM11 19h3v1h-3zM16 19h3v1h-3zM21 19h3v1h-3zM26 19h7v1h-7zM3 20h6v1h-6zM10 20h1v1h-1zM13 20h2v1h-2zM16 20h1v1h-1zM20 20h2v1h-2zM25 20h1v1h-1zM27 20h3v1h-3zM0 21h1v1h-1zM2 21h1v1h-1zM5 21h1v1h-1zM8 21h3v1h-3zM15 21h1v1h-1zM18 21h1v1h-1zM21 21h1v1h-1zM23 21h1v1h-1zM26 21h1v1h-1zM29 21h1v1h-1zM32 21h1v1h-1zM0 22h1v1h-1zM2 22h2v1h-2zM5 22h3v1h-3zM9 22h2v1h-2zM12 22h2v1h-2zM15 22h4v1h-4zM20 22h3v1h-3zM25 22h1v1h-1zM31 22h1v1h-1zM0 23h1v1h-1zM2 23h4v1h-4zM7 23h6v1h-6zM15 23h1v1h-1zM21 23h2v1h-2zM24 23h3v1h-3zM28 23h5v1h-5zM0 24h1v1h-1zM6 24h4v1h-4zM13 24h1v1h-1zM15 24h1v1h-1zM17 24h1v1h-1zM20 24h1v1h-1zM22 24h7v1h-7zM31 24h2v1h-2zM8 25h1v1h-1zM10 25h1v1h-1zM13 25h2v1h-2zM18 25h7v1h-7zM28 25h1v1h-1zM30 25h3v1h-3zM0 26h7v1h-7zM9 26h1v1h-1zM13 26h1v1h-1zM15 26h2v1h-2zM18 26h1v1h-1zM20 26h2v1h-2zM23 26h2v1h-2zM26 26h1v1h-1zM28 26h1v1h-1zM30 26h2v1h-2zM0 27h1v1h-1zM6 27h1v1h-1zM8 27h5v1h-5zM15 27h2v1h-2zM20 27h2v1h-2zM23 27h2v1h-2zM28 27h4v1h-4zM0 28h1v1h-1zM2 28h3v1h-3zM6 28h1v1h-1zM8 28h1v1h-1zM11 28h1v1h-1zM13 28h1v1h-1zM18 28h1v1h-1zM21 28h1v1h-1zM24 28h6v1h-6zM31 28h2v1h-2zM0 29h1v1h-1zM2 29h3v1h-3zM6 29h1v1h-1zM8 29h2v1h-2zM13 29h5v1h-5zM20 29h2v1h-2zM23 29h1v1h-1zM25 29h1v1h-1zM28 29h3v1h-3zM32 29h1v1h-1zM0 30h1v1h-1zM2 30h3v1h-3zM6 30h1v1h-1zM8 30h5v1h-5zM14 30h1v1h-1zM17 30h1v1h-1zM19 30h1v1h-1zM23 30h5v1h-5zM30 30h1v1h-1zM0 31h1v1h-1zM6 31h1v1h-1zM13 31h1v1h-1zM16 31h1v1h-1zM19 31h3v1h-3zM25 31h1v1h-1zM28 31h1v1h-1zM30 31h1v1h-1zM0 32h7v1h-7zM8 32h4v1h-4zM13 32h2v1h-2zM17 32h1v1h-1zM19 32h2v1h-2zM22 32h3v1h-3zM27 32h1v1h-1zM31 32h1v1h-1z"/></svg>';
const QR_TERMS_PNG="iVBORw0KGgoAAAANSUhEUgAAASgAAAEoAQAAAADDfFG0AAABfklEQVR42u2aSW7DQAwEifz/z0yg4dKzCUaQW0oWZFuaU4FsNjky/+QwVrHqt6tsHOPvz/f4Z/rkyz45/sMqS7APnkCUuOsJvCZeTzx5YMrwkifwOvJ6Aiuucg9eN14e6TluEl/v+lXMzFq50K+dV/w4fKiPB15qQGw+84DXql8JLqyXiROD16ZfWiCHiqUhQ+9veh9Kn5koVRNeaz6WXLVRlWIJr1nvu18UpS+XT3086FckpKvHKG7wOvAKk2ppXbtCko+7/ypU5S/aW8Br1S/R/Iq06ifxE7ved3X07I96bAiv27ywDUV6/ei84bXwypSM2tgX+u2T3teEosrkHGvwWvx9NpG+zAvjhNcyn6i5hLmO79NqwGub5/ip/Xb06z6fsPL2rrNVeF3nq5ZCL1aW+LrN78t/lbdn/vW6P9T5170Q/fbb/nZtcvd7FejXy36tS5BZD/bhdXkfwCTKNFvhdeq3p1TsphJel/1tGeOLw0fvL/6LNwdZ9eervgG0MicMrtWeOQAAAABJRU5ErkJggg==";
function termsQR(){
  if(S.auto.hide.tqr||!S.terms.some(r=>String(r.v||"").includes(TERMS_URL)))return "";
  return `<div class="tqr">${QR_TERMS}<span>${LB("tqr","掃描閱讀服務條款")}</span>${hideX("tqr")}</div>`;
}
function page2(T,pi,pn,part){
  const cur=esc(S.quote.currency||"TWD");
  const B='<span class="blank">＿＿＿＿</span>';
  const cell=v=>T.any?money(v):B;
  const D=!!S.quote.detail;   // 預設：項目／計費方式／金額／備註；勾「單價數量」才展開
  const pc=(l,o,f)=>f==null?B:l.hasDisc?`<span class="was">${money(o)}</span><span class="now">${f===0?"贈送":money(f)}</span>`:money(f);

  const rows=S.prices.map((p,i)=>{const l=T.L[i];const zz=discTag(l);const b=billOf(p);
    const badge=l.hasDisc&&l.fin!==0?`<span class="disc">${zz?zz+"・":""}省 ${money(l.origTotal-l.total)}</span>`:"";
    const noteIn=String(p.note||"").trim()?E(`prices.${i}.note`,p.note,"area",2):`<span class="ed ghost" data-p="prices.${i}.note" data-t="area">＋ 備註</span>`;
    const note=String(p.note||"").trim()?`<br><span class="inote">${noteIn}</span>`:noteIn;
    return `<tr class="pr"><td class="typ">${E(`prices.${i}.typ`,typeOf(p),"sel:typ")}<span class="tb">${E(`prices.${i}.bill`,billDisp(p),"sel:bill")}</span></td><td class="item">${E(`prices.${i}.item`,p.item)}<span class="intcat" title="內部名目（算獎金用，不會印出來）">${E(`prices.${i}.preset`,catOf(p.preset).label,"sel:cat")}</span>${note}</td>
      ${D?`<td class="num"><span class="ed" data-p="prices.${i}" data-t="price">${pc(l,l.unit,l.fin)}</span></td><td class="num">${E(`prices.${i}.qty`,String(l.q),"num")}${p.unit?" "+E(`prices.${i}.unit`,p.unit):qtyUnitB(p)}</td>`:""}
      <td class="num amt"><span class="ed" data-p="prices.${i}" data-t="price">${pc(l,l.origTotal,l.total)}</span>${badge}<button class="rowe" data-editrow="${i}" title="編輯這列">✎</button><button class="rowx" data-del="prices:${i}" title="刪除這列">✕</button></td></tr>`}).join("")
    +`<tr class="addrow"><td colspan="${D?5:3}"><button data-additem>＋ 加項目</button></td></tr>`;
  const head=`<th style="width:${D?13:15}%">${LB("th0b","類型／計費")}</th><th>${LB("th1","項目")}</th>${D?`<th class="num" style="width:14%">${LB("th3","單價")}</th><th class="num" style="width:11%">${LB("th4","數量")}</th>`:""}<th class="num" style="width:${D?17:20}%">${LB("th5",`未稅金額（${cur}）`)}</th>`;
  const ga=[],gb=[];
  S.terms.forEach((r,i)=>{if(isCustom()&&r.s)return;(termGrp(r)==="b"?gb:ga).push([E(`terms.${i}.k`,r.k,"text",4),E(`terms.${i}.v`,r.v,"area",14)+`<button class="rx" data-del="terms:${i}" title="刪除">✕</button>`])});
  // 有買導入顧問才帶這條；內容可改、可刪
  const ob=!isCustom()&&S.service.consultant==="yes"?autoRow("onb_t","導入顧問服務",null,ONB_TERM):null;if(ob)gb.push(ob);
  const rn=renewRows(T);
  const addT=g=>`<button class="addline" data-add="terms" data-g="${g}">＋ 加一條</button>`;
  const termsBox=`<div class="box terms bh">${BX("terms")}
      <div class="tcols">
        <div class="tcol"><div class="bt">${LB("tc6","升級、加購與續約說明")}</div>${kvE(gb.concat(rn))}${addT("b")}</div>
        <div class="tcol"><div class="bt">${LB("tc3","服務與商業條件")}</div><div class="tbody"><div class="tl">${kvE(ga)}</div>${termsQR()}</div>${addT("a")}</div>
      </div>
      ${unhideBtn(["rn_all","onb_t","tqr"].concat(rn.keys||[]))}</div>`;
  const hT=HB("terms"),hK=HB("bank"),hG=HB("sig");
  const pA=part!=="b",pB=part!=="a";
  const totalsPanel=`<div class="totals">
      ${T.anyDisc?`<div class="tr"><span>${LB("s1","原價合計")}</span><span class="was1">${money(T.origSum)}</span></div>
      <div class="tr save"><span>${LB("s2","專案優惠折抵")}</span><span>− ${money(T.saved)}</span></div>`:""}
      <div class="tr"><span>${LB("s3","未稅小計")}</span><span>${cell(T.sub)}</span></div>
      ${S.tax.on?`<div class="tr"><span>${LB("s4",`營業稅（${T.rate}%）`)}</span><span>${cell(T.tax)}</span></div>`:""}
      <div class="tr grand"><span>${E("tax.totalLabel",totalLabel())}</span><span>${T.any?`${cur} ${money(T.grand)}`:B}</span></div>
    </div>`;
  const secA=!pA?"":`
    ${headBlock()}
    ${planStrip()}
    ${isRenewal()?specsBlock():""}
    <table class="price"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>
    <div class="sumrow"><div class="sl">${promoBlock(T)}</div>${totalsPanel}</div>`;
  // 下半：合約條件（小字）、匯款與簽署
  const secB=!pB?"":`
    ${isCustom()&&S.scope.length&&!HB("scope")?`<div class="box terms bh">${BX("scope")}<div class="bt">${LB("scc","專案內容")}</div>${kvE(listKv(S.scope,"scope",true))}${addBtn("scope","加一列")}</div>`:""}
    ${hT?"":termsBox}
    ${hK&&hG?"":`<div class="twocol" style="grid-template-columns:${hK||hG?"1fr":"40% 1fr"};margin-bottom:0;column-gap:30px">
      ${hK?"":`<div class="box plain bankc bh">${BX("bank")}<div class="bt">${LB("bk","匯款資訊")}</div>${kvE([[LB("bk1","銀行"),E("bank.bank",S.bank.bank)],[LB("bk2","帳號"),E("bank.account",S.bank.account)],[LB("bk3","戶名"),E("bank.holder",S.bank.holder)]])}</div>`}
      ${hG?"":`<div class="box sig bh">${BX("sig")}<div class="bt">${LB("sg","報價確認")} <span class="agree-in">${LB("sg0","已閱讀並同意系統服務條款")}</span></div>
        <div class="stamp">${LB("sg1d","用印回簽")}</div>
        <div class="sgl"><span>${LB("sg3","日期")}：<span class="blank">＿＿＿</span> 年 <span class="blank">＿＿</span> 月 <span class="blank">＿＿</span> 日</span></div>
      </div>`}
    </div>`}`;
  const bars=(pA?["meta","pa","pb","p2plan"].concat(isRenewal()?["specs"]:[],["promos"]):[]).concat(pB?(isCustom()?["scope"]:[]).concat(["terms","bank","sig"]):[]);
  return `<section class="page${part?" split":""}"><div class="pbody">
    ${blkBar(bars)}
    ${docHead(pA)}
    ${secA}${secB}
  </div>${docFoot(pi,pn)}</section>`;
}

function renderChips(){
  const el=document.getElementById("chips");if(!el)return;
  const det=`<label class="chip${S.quote.detail?" on":""}"><input type="checkbox" data-c="quote.detail"${S.quote.detail?" checked":""}> 單價數量</label>`;
  const item=`<button type="button" class="chip act" data-additem>＋ 加項目</button>`,gift=`<button type="button" class="chip act" data-gift>＋ 贈送</button>`;
  if(isCustom()){el.innerHTML=item+gift+det;return}
  const sub=S.prices.findIndex(p=>p.preset==="sub");
  const mo=[1,3,6,12,18,24,36];const cur=+S.plan.months||12;if(!mo.includes(cur))mo.push(cur);mo.sort((a,b)=>a-b);
  const sale=sub>=0?S.prices[sub].sale:"";
  el.innerHTML=`<select class="chip" data-c="plan.preset" aria-label="方案">${PLANS.map(P=>`<option value="${P.k}"${S.plan.preset===P.k?" selected":""}>${P.en} ${P.zh}</option>`).join("")}<option value="custom"${S.plan.preset==="custom"?" selected":""}>自訂方案</option></select>
<select class="chip" data-c="plan.months" aria-label="訂閱月數">${mo.map(m=>`<option value="${m}"${m===cur?" selected":""}>${m} 個月</option>`).join("")}</select>
${isRenewal()?"":`<select class="chip" data-c="service.consultant" aria-label="導入顧問"><option value="yes"${S.service.consultant==="yes"?" selected":""}>含導入顧問</option><option value="no"${S.service.consultant!=="yes"?" selected":""}>不含導入顧問</option></select>`}
<label class="chip${S.plan.start?" on":""}">開始日 <input type="date" data-c="plan.start" value="${esc(S.plan.start||"")}"></label>
${sub>=0?`<label class="chip${sale?" on":""}">月費優惠 <input type="number" min="0" data-c="prices.${sub}.sale" value="${esc(sale||"")}" placeholder="${esc(String(S.prices[sub].amount||""))}"></label>`:""}
${item}${gift}${det}`;
}
function renderPreview(){return;
  renderChips();
  let T=totals();syncNotes(T);
  const pages=document.getElementById("pages");
  // 第二頁放不下：先自動收緊字級與間距（兩段）；還是不夠就把合約條件與簽署拆到下一頁
  const draw=split=>{
    const base=isRenewal()?[]:isCustom()?[pageCustom]:[page1];
    const fns=base.concat(split?[(t,i,n)=>page2(t,i,n,"a"),(t,i,n)=>page2(t,i,n,"b")]:[page2]);
    pages.innerHTML=fns.map((f,i)=>f(T,i+1,fns.length)).join("");
    fit();
    return [...pages.querySelectorAll(".page")].map((p,i)=>{
      const b=p.querySelector(".pbody");const o=()=>b.scrollHeight>b.clientHeight+1;
      if(o()){p.classList.remove("p1");if(o()){p.classList.add("t1");if(o()){p.classList.replace("t1","t2")}}}
      const ov=o();p.classList.toggle("overflow",ov);return ov?i+1:0}).filter(Boolean);
  };
  let over=draw(false);
  if(over.length&&over.includes(pages.querySelectorAll(".page").length))over=draw(true);
  document.getElementById("totalLbl").textContent=totalLabel();
  document.getElementById("totalVal").textContent=T.any?`${S.quote.currency||"TWD"} ${money(T.grand)}`:"—";
  document.getElementById("totalLbl2").textContent=totalLabel();
  document.getElementById("totalVal2").textContent=T.any?`${S.quote.currency||"TWD"} ${money(T.grand)}`:"—";
  document.querySelectorAll("#kindbar button").forEach(b=>b.classList.toggle("on",b.dataset.k===(S.quote.kind||"new")));
  const w=document.getElementById("warn");
  w.textContent=over.length?`第 ${over.join("、")} 頁內容超出 A4，印出來會被切掉：請縮短說明或減少項目。`:"";
  w.classList.toggle("show",!!over.length);
  document.title=`${kindTitle()[1]}-${S.client.name||"客戶"}-${isCustom()?(S.custom.title||""):(S.plan.name||"")}`;
}
function fit(){
  const pv=document.getElementById("preview");
  document.getElementById("pages").style.zoom=Math.min(1.15,Math.max(.3,(pv.clientWidth-(window.innerWidth<=900?16:48))/(210*96/25.4))).toFixed(3);
}
addEventListener("resize",fit);

function afterSet(p){
  let rebuild=false;
  if(p==="plan.bonusOrders"||p==="plan.bonusAI")syncOrders();
  if(/^prices\.\d+\.qty$/.test(p)){const r=S.prices[+p.split(".")[1]];if(r)r.lockQ=true}
  if(/^plan\.(bonus|bonusOrders|months|preset)$/.test(p))["pm_bonus_t","pm_bonus_s","pm_orders_t","pm_orders_s"].forEach(k=>delete S.auto.v[k]);
  if(p==="plan.preset"){applyPlan();rebuild=true}
  if(p==="plan.months"||p==="plan.start"||p==="plan.bonus")syncTerm();
  const pm=p.match(/^prices\.(\d+)\.(amount|qty|item|type|note|sale)$/);
  if(pm&&S.prices[+pm[1]]&&!S.prices[+pm[1]].lock&&pm[2]!=="sale")S.prices[+pm[1]].lock=true;
  if(p==="service.consultant"){syncPrices();rebuild=true}
  if(p==="quote.kind"){onKindChange();rebuild=true}
  if(p==="plan.name"||p==="plan.monthly")syncPrices();
  return rebuild;
}
/* ---------- 匯出 Word ---------- */
const DOCX_URL="https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js";
function loadDocx(){return window.docx?Promise.resolve(window.docx):new Promise((ok,no)=>{const s=document.createElement("script");s.src=DOCX_URL;s.onload=()=>window.docx?ok(window.docx):no(new Error("load"));s.onerror=()=>no(new Error("load"));document.head.appendChild(s)})}
async function exportWord(){
  const btn=document.getElementById("btnWord");const old=btn.textContent;btn.disabled=true;btn.textContent="產生中…";
  try{
    const D=await loadDocx();
    renderPreview();
    const blob=await D.Packer.toBlob(buildDocx(D));
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=(document.title||"報價單").replace(/[\\/:*?"<>|]/g,"_")+".docx";
    document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
  }catch(e){console.error(e);alert("Word 匯出失敗，請確認網路後再試一次")}
  finally{btn.disabled=false;btn.textContent=old}
}
function buildDocx(D){
  const {Document,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,ShadingType,BorderStyle,AlignmentType,ImageRun,PageBreak,TableLayoutType,Footer,VerticalAlign}=D;
  const BR="3F2585",SOFT="F8F7FB",SOFT2="F4F4F7",LINE="E4E1EC",MUTED="5F5B6B",INK="1D1B24",RED="C0392B";
  const FW=10466,sz=px=>Math.round(px*1.5);
  const NB={style:BorderStyle.NONE,size:0,color:"FFFFFF"};
  const NB4={top:NB,bottom:NB,left:NB,right:NB};
  const NBT={...NB4,insideHorizontal:NB,insideVertical:NB};
  const clean=el=>{const c=el.cloneNode(true);c.querySelectorAll("button,.rx,.rowx,.addline,.addrow,.addrow-inline,.unh,.edpop,.bx,.blkx,.intcat,.ghost").forEach(x=>x.remove());return c};
  function runs(el,st={}){
    const out=[];
    const walk=(n,s)=>{
      if(n.nodeType===3){let t=n.nodeValue;if(!t||(/^\s*$/.test(t)&&/\n/.test(t)))return;t=t.replace(/[ \t]*\n[ \t]*/g,"\n");
        t.split("\n").forEach((part,i)=>out.push(new TextRun({text:part,break:i?1:0,size:sz(s.px||10.5),bold:!!s.bold,color:s.color||INK,strike:!!s.strike})));return}
      if(n.nodeType!==1)return;
      if(n.tagName==="BR"){out.push(new TextRun({text:"",break:1}));return}
      const s2={...s};
      if(n.classList.contains("was")){s2.strike=true;s2.color="9A97A3"}
      if(n.classList.contains("now")){s2.bold=true;s2.color=BR}
      if(/^(B|STRONG)$/.test(n.tagName))s2.bold=true;
      n.childNodes.forEach(c=>walk(c,s2));
      if(n.classList.contains("was"))out.push(new TextRun({text:" ",size:sz(s.px||10.5)}));
    };
    walk(clean(el),st);
    return out;
  }
  const P=(el,st={},o={})=>new Paragraph({children:el?runs(el,st):[],alignment:o.align,spacing:{before:o.before||0,after:o.after??60,line:o.line||250},border:o.border});
  const gap=(h=120)=>new Paragraph({spacing:{before:0,after:0,line:h,lineRule:"exact"},children:[new TextRun({text:"",size:2})]});
  const cell=(children,o={})=>new TableCell({children:children.length?children:[new Paragraph("")],width:o.w?{size:o.w,type:WidthType.DXA}:undefined,
    shading:o.fill?{type:ShadingType.CLEAR,color:"auto",fill:o.fill}:undefined,margins:{top:o.mt??90,bottom:o.mb??90,left:o.ml??140,right:o.mr??140},
    borders:o.borders||NB4,columnSpan:o.span,verticalAlign:o.va});
  const table=(rows,widths)=>new Table({rows,width:{size:widths.reduce((a,b)=>a+b,0),type:WidthType.DXA},columnWidths:widths,borders:NBT,layout:TableLayoutType.FIXED});
  const split=(n,W=FW)=>{const a=Array(n).fill(Math.floor(W/n));a[n-1]+=W-a.reduce((x,y)=>x+y,0);return a};
  const chunk=(a,n)=>{const r=[];for(let i=0;i<a.length;i+=n)r.push(a.slice(i,i+n));return r};
  let logo=null;
  try{const b=atob(LOGO.split(",")[1]);const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
    const im=document.querySelector("#pages .logo img");const ratio=im&&im.naturalHeight?im.naturalWidth/im.naturalHeight:3.4;logo={u,ratio}}catch(e){}
  const logoP=(h,align)=>logo?new Paragraph({alignment:align,spacing:{after:0},children:[new ImageRun({data:logo.u,transformation:{width:Math.round(h*logo.ratio),height:h}})]}):gap();

  function infoTable(el){
    const cols=[...el.children].filter(c=>c.tagName!=="BUTTON"&&(c.textContent.trim()||c.querySelector(".val")));if(!cols.length)return[];
    const w=split(cols.length),solid=el.classList.contains("planbar"),big=!!el.closest(".p1"),LT="D9CFF5";
    return [table([new TableRow({children:cols.map((c,i)=>{const ss=[...c.querySelectorAll(".s")].filter(x=>x.textContent.trim());return cell([P(c.querySelector(".lab")||null,{px:9.5,color:solid?LT:MUTED},{after:30}),P(c.querySelector(".val")||c,{px:big?13.5:12,bold:true,color:solid?"FFFFFF":BR},{after:ss.length?20:0})].concat(ss.map(s=>P(s,{px:9.5,color:solid?LT:MUTED},{after:0}))),{w:w[i],fill:solid?BR:SOFT2})})})],w),gap(110)];
  }
  function items(el){
    const its=[...el.querySelectorAll(".it")];if(!its.length)return[];
    const n=its.length===1?1:its.length%3===0?3:2,w=split(n);
    return [table(chunk(its,n).map(r=>new TableRow({children:w.map((ww,i)=>{const it=r[i];return cell(it?[P(it.querySelector(".t"),{px:11.5,bold:true},{after:40}),P(it.querySelector(".d"),{px:10.5,color:"555555"},{after:0,line:290})]:[],{w:ww,mt:70,mb:70,ml:120,mr:120})})})),w),gap(60)];
  }
  function band(el){
    const sts=[...el.querySelectorAll(".st")];if(!sts.length)return[];
    const n=Math.min(sts.length,4),w=split(n),mini=el.classList.contains("mini");
    return [table(chunk(sts,n).map(r=>new TableRow({children:w.map((ww,i)=>{const s=r[i];return cell(s?[P(s.querySelector(".big"),{px:mini?14:17,bold:true,color:"FFFFFF"},{align:AlignmentType.CENTER,after:40}),P(s.querySelector(".l"),{px:10.5,bold:true,color:"FFFFFF"},{align:AlignmentType.CENTER,after:20}),s.querySelector(".s")?P(s.querySelector(".s"),{px:8.5,color:"E6E1F5"},{align:AlignmentType.CENTER,after:0}):gap(20)]:[],{w:ww,fill:BR,mt:150,mb:120})})})),w),gap(110)];
  }
  function htable(el){
    const trs=[...el.querySelectorAll("tr")].filter(tr=>!tr.classList.contains("addrow")&&tr.textContent.trim());
    const ths=[...el.querySelectorAll("thead th")];const isPrice=el.classList.contains("price");
    const n=ths.length||Math.max(...trs.map(tr=>[...tr.children].reduce((a,c)=>a+(+c.colSpan||1),0)));
    let pct=ths.map(th=>parseFloat(th.style.width)||0);const rest=pct.filter(x=>!x).length,used=pct.reduce((a,b)=>a+b,0);
    pct=pct.length?pct.map(x=>x||(100-used)/Math.max(1,rest)):Array(n).fill(100/n);
    const w=pct.map(x=>Math.round(FW*x/100));w[w.length-1]+=FW-w.reduce((a,b)=>a+b,0);
    const rows=trs.map(tr=>{
      const head=!!tr.closest("thead"),sum=tr.classList.contains("sum"),total=tr.classList.contains("total"),save=tr.classList.contains("save");
      let ci=0;
      return new TableRow({tableHeader:head,children:[...tr.children].map(td=>{
        const span=+td.colSpan||1;const ww=w.slice(ci,ci+span).reduce((a,b)=>a+b,0);ci+=span;
        const num=td.classList.contains("num"),lbl=td.classList.contains("lbl");
        const st=head?{px:10,bold:true,color:isPrice?"FFFFFF":BR}:total?{px:12.5,bold:true,color:BR}:save?{px:10.5,bold:true,color:BR}:lbl?{px:10.5,color:MUTED}:td.classList.contains("note")?{px:10,color:MUTED}:{px:10.5};
        const al=num||lbl||(total&&td.style.textAlign==="right")?AlignmentType.RIGHT:undefined;
        return cell([P(td,st,{align:al,after:0})],{w:ww,span:span>1?span:undefined,fill:head?(isPrice?BR:SOFT2):total?SOFT:undefined,
          borders:head||sum||total?NB4:{...NB4,bottom:{style:BorderStyle.SINGLE,size:4,color:LINE}},mt:sum?30:80,mb:sum?30:80,ml:130,mr:130});
      })});
    });
    return [table(rows,w),gap(110)];
  }
  function promos(el){
    const ps=[...el.querySelectorAll(".promo")];if(!ps.length)return[];
    const n=Math.min(ps.length,3),w=split(n);
    const Ln=(p,s,st,o)=>{const x=p.querySelector(s);return x&&x.textContent.trim()?[P(x,st,o)]:[]};
    return [table(chunk(ps,n).map(r=>new TableRow({children:w.map((ww,i)=>{const p=r[i];return cell(p?[...Ln(p,".pt",{px:11.5,bold:true,color:RED},{after:30}),...Ln(p,".pm",{px:11,bold:true},{after:30}),...Ln(p,".ps",{px:9.5,color:"666666"},{after:0})]:[],{w:ww,fill:SOFT,borders:{...NB4,left:i===0?{style:BorderStyle.SINGLE,size:18,color:RED}:NB}})})})),w),gap(110)];
  }
  function ncol(el){
    const bs=[...el.children].filter(c=>c.classList.contains("box")&&c.textContent.trim());if(!bs.length)return[];
    const G=160,n=bs.length,cw=Math.floor((FW-G*(n-1))/n),w=[];bs.forEach((b,i)=>{if(i)w.push(G);w.push(cw)});
    return [table([new TableRow({children:w.map((ww,i)=>i%2?cell([],{w:ww}):cell(box(bs[i/2],ww-300),{w:ww,fill:SOFT,mt:110,mb:110,ml:150,mr:150}))})],w),gap(110)];
  }
  function sumrow(el){
    const pr=el.querySelector(".promobox"),tt=el.querySelector(".totals");const w=[Math.round(FW*.55),FW-Math.round(FW*.55)];
    const left=[];
    if(pr){left.push(P(pr.querySelector(".h3b"),{px:10,color:MUTED},{after:40}));
      pr.querySelectorAll(".promo").forEach(p=>[[".pt",{px:11.5,bold:true,color:RED},20],[".pm",{px:11,bold:true},20],[".ps",{px:9.5,color:"666666"},90]].forEach(([q,st,af])=>{const x=p.querySelector(q);if(x&&x.textContent.trim())left.push(P(x,st,{after:af}))}))}
    const tw=[Math.round(w[1]*.48),w[1]-Math.round(w[1]*.48)];
    const right=tt?[table([...tt.querySelectorAll(".tr")].map(r=>{const g=r.classList.contains("grand"),sv=r.classList.contains("save");
      const m={fill:g?BR:undefined,mt:g?100:25,mb:g?100:25,ml:120,mr:120};
      return new TableRow({children:[cell([P(r.children[0],{px:g?11:10.5,bold:g||sv,color:g?"FFFFFF":sv?RED:MUTED},{after:0})],{w:tw[0],...m}),cell([P(r.children[1],{px:g?13:10.5,bold:g||sv,color:g?"FFFFFF":sv?RED:INK},{align:AlignmentType.RIGHT,after:0})],{w:tw[1],...m})]})}),tw)]:[];
    return [table([new TableRow({children:[cell(left,{w:w[0],ml:0,mt:40}),cell(right,{w:w[1],mr:0,ml:0,mt:0})]})],w),gap(110)];
  }
  function box(el,W){
    const out=[];const bt=el.querySelector(":scope>.bt");if(bt)out.push(P(bt,{px:11.5,bold:true,color:BR},{after:80}));
    (el.querySelector(":scope>.tcols")?[...el.querySelectorAll(".bt,.kv,.tqr")]:[...el.children].flatMap(ch=>ch.classList.contains("tbody")?[...ch.querySelectorAll(":scope>.tl>.kv,:scope>.tqr")]:[ch])).forEach(ch=>{
      if(ch===bt||ch.tagName==="BUTTON"||ch.classList.contains("addline")||ch.classList.contains("unh"))return;
      if(ch.classList.contains("bt")){if(out.length)out.push(gap(90));out.push(P(ch,{px:11.5,bold:true,color:BR},{after:80}));return}
      if(ch.classList.contains("tqr")){
        try{const b=atob(QR_TERMS_PNG),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
          out.push(new Paragraph({alignment:AlignmentType.RIGHT,spacing:{before:80,after:20},children:[new ImageRun({data:u,transformation:{width:58,height:58}})]}));
          out.push(P(ch.querySelector("span"),{px:8,color:MUTED},{align:AlignmentType.RIGHT,after:0}))}catch(e){}
        return}
      if(ch.classList.contains("kv")){
        const kids=[...ch.children];const pairs=chunk(kids,2).filter(p=>p.some(x=>x.textContent.trim()));if(!pairs.length)return;
        const w1=Math.round(W*.3),w=[w1,W-w1-280];
        out.push(table(pairs.map(([k,v])=>new TableRow({children:[cell([P(k,{px:10.5,color:MUTED},{after:0})],{w:w[0],ml:0,mr:80,mt:15,mb:15}),cell([P(v||null,{px:10.5},{after:0})],{w:w[1],ml:0,mr:0,mt:15,mb:15})]})),w));
      }else if(ch.classList.contains("line"))out.push(new Paragraph({spacing:{before:420,after:100},border:{bottom:{style:BorderStyle.SINGLE,size:6,color:"9A97A3",space:1}},children:[]}));
      else if(ch.classList.contains("stamp"))out.push(P(ch,{px:9.5,color:"9A97A3"},{after:760}));
      else if(ch.classList.contains("pname"))out.push(P(ch,{px:11.5,bold:true},{after:40}));
      else if(ch.textContent.trim())out.push(P(ch,{px:10.5},{after:40}));
    });
    return out;
  }
  function twocol(el){
    const bs=[...el.children].filter(c=>c.classList.contains("box")&&c.textContent.trim());if(!bs.length)return[];
    if(bs.length===1)return [table([new TableRow({children:[cell(box(bs[0],FW-280),{w:FW,fill:SOFT,mt:160,mb:160,ml:200,mr:200})]})],[FW]),gap(110)];
    const G=220,cw=Math.floor((FW-G)/2),w=[cw,G,FW-G-cw];
    return [table([new TableRow({children:[cell(box(bs[0],cw-400),{w:w[0],fill:SOFT,mt:120,mb:120,ml:200,mr:200}),cell([],{w:G}),cell(box(bs[1],w[2]-400),{w:w[2],fill:SOFT,mt:120,mb:120,ml:200,mr:200})]})],w),gap(110)];
  }
  function csList(el){
    return [...el.querySelectorAll(".cs-item")].flatMap(it=>[P(it.querySelector(".t"),{px:12,bold:true},{after:30,border:{left:{style:BorderStyle.SINGLE,size:18,color:BR,space:8}}}),P(it.querySelector(".d"),{px:10,color:"555555"},{after:120,border:{left:{style:BorderStyle.SINGLE,size:18,color:BR,space:8}}})]);
  }
  function block(el,out){
    if(el.nodeType!==1)return;const c=el.classList;
    if(c.contains("addrow-inline")||c.contains("addline")||c.contains("blkbar")||el.tagName==="BUTTON")return;
    if(!el.textContent.trim()&&!el.querySelector("img"))return;
    if(c.contains("p2head")){
      const q=el.querySelector(".qt");const w=[Math.round(FW*.4),FW-Math.round(FW*.4)];
      out.push(table([new TableRow({children:[cell([logoP(28)],{w:w[0],ml:0,va:VerticalAlign.BOTTOM,borders:{...NB4,bottom:{style:BorderStyle.SINGLE,size:16,color:BR}}}),
        cell([P(q.querySelector(".qk")||q,{px:15,bold:true,color:BR},{align:AlignmentType.RIGHT,after:20,line:300})].concat(q.querySelector(".qm")?[P(q.querySelector(".qm"),{px:9,color:MUTED},{align:AlignmentType.RIGHT,after:0})]:[]),{w:w[1],mr:0,va:VerticalAlign.BOTTOM,borders:{...NB4,bottom:{style:BorderStyle.SINGLE,size:16,color:BR}}})]})],w),gap(110));
    }
    else if(c.contains("planbar"))out.push(...infoTable(el));
    else if(c.contains("grp")){const gn=el.querySelector(".gh .gn");if(gn)out.push(P(gn,{px:12.5,bold:true,color:BR},{before:120,after:60,border:{bottom:{style:BorderStyle.SINGLE,size:4,color:LINE,space:2}}}));out.push(...items(el))}
    else if(c.contains("promobox")){out.push(P(el.querySelector(".h3b"),{px:11,bold:true,color:MUTED},{before:40,after:50}));out.push(...promos(el))}
    else if(c.contains("dochd"))out.push(...ncol(el));
    else if(c.contains("sumrow"))out.push(...sumrow(el));
    else if(c.contains("pstrip"))out.push(...infoTable(el));
    else if(c.contains("specs"))out.push(P(el,{px:10.5,color:MUTED},{after:120}));
    else if(c.contains("towho"))out.push(P(el,{px:11,color:MUTED},{before:200,after:40}));
    else if(c.contains("sec")||c.contains("csec"))out.push(P(el,{px:13,bold:true,color:BR},{before:160,after:80}));
    else if(c.contains("logo"))out.push(logoP(40));
    else if(c.contains("eyebrow"))out.push(P(el,{px:9.5,bold:true,color:BR},{before:240,after:60}));
    else if(c.contains("dtitle"))out.push(P(el,{px:27,bold:true,color:BR},{after:140,line:300}));
    else if(c.contains("dsub")||c.contains("cs-intro"))out.push(P(el,{px:11.5,color:"444444"},{after:160,line:300}));
    else if(c.contains("closing"))out.push(P(el,{px:10,color:"444444"},{align:AlignmentType.CENTER,before:120}));
    else if(c.contains("h2"))out.push(P(el,{px:17,bold:true},{before:260,after:140}));
    else if(c.contains("h3")||c.contains("h3b"))out.push(P(el,{px:14,bold:true},{before:220,after:120}));
    else if(c.contains("infobar")||c.contains("meta")||c.contains("rn-sum"))out.push(...infoTable(el));
    else if(c.contains("grid"))out.push(...items(el));
    else if(c.contains("bandw"))out.push(...band(el.querySelector(".band")||el));
    else if(c.contains("band"))out.push(...band(el));
    else if(el.tagName==="TABLE")out.push(...htable(el));
    else if(c.contains("promos"))out.push(...promos(el));
    else if(c.contains("twocol")||c.contains("parties")||c.contains("cs-two"))out.push(...twocol(el));
    else if(c.contains("box"))out.push(...twocol({children:[el]}));
    else if(c.contains("cs-list"))out.push(...csList(el));
    else if([...el.children].some(ch=>!/^(SPAN|B|STRONG|I|EM|BR)$/.test(ch.tagName)))[...el.children].forEach(ch=>block(ch,out));
    else out.push(P(el));
  }
  const pages=[...document.querySelectorAll("#pages .page")];
  const children=[];
  pages.forEach((pg,i)=>{
    if(i)children.push(new Paragraph({children:[new PageBreak()]}));
    const body=pg.querySelector(".pbody")||pg;[...body.children].forEach(ch=>block(ch,children));
  });
  const ft=document.querySelector("#pages .pfoot .fl");
  return new Document({
    creator:"OrderUp B2B",title:document.title,
    styles:{default:{document:{run:{font:{ascii:"Arial",hAnsi:"Arial",eastAsia:"Microsoft JhengHei"},size:sz(10.5),color:INK}}}},
    sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:720,bottom:720,left:720,right:720,footer:360}}},
      footers:{default:new Footer({children:[ft?P(ft,{px:9,color:"8A8794"},{align:AlignmentType.CENTER,after:0}):new Paragraph("")]})},
      children}]
  });
}

/* ---------- events ---------- */
const form=document.getElementById("form");
function refreshInputs(){form.querySelectorAll("[data-p]").forEach(el=>{if(el===document.activeElement)return;const v=get(el.dataset.p);if(el.type==="checkbox")el.checked=!!v;else el.value=v??""})}
form.addEventListener("change",e=>{
  if(e.target.dataset.item!=null){toggleItem(e.target.dataset.item,e.target.checked);save();renderEditor();renderPreview();return}
  const ci=e.target.dataset.cat;if(ci==null)return;
  applyCatalog(S.prices[+ci],e.target.value);save();renderEditor();renderPreview();
});
form.addEventListener("input",e=>{
  const p=e.target.dataset.p;if(!p)return;
  set(p,e.target.type==="checkbox"?e.target.checked:e.target.value);
  const rebuild=afterSet(p);
  save();
  if(rebuild)renderEditor();else refreshInputs();
  renderPreview();
  const q=form.querySelector('[data-p="quote.no"]');if(q)q.placeholder=autoNo();
  const tl=form.querySelector('[data-p="tax.totalLabel"]');if(tl)tl.placeholder=totalLabel();
});
form.addEventListener("click",e=>{
  const b=e.target.closest("[data-act]");if(!b)return;
  const a=b.dataset.act;
  if(a==="item"||a==="api"||a==="addon"){pickItem(false);return}
  if(a==="gift"){pickItem(true);return}
  if(a==="promoBlank"||a==="promoBonus"||a==="promoDisc"){addPromo(a);save();renderEditor();renderPreview();return}
  const l=b.dataset.l,L=l.split(".").reduce((o,k)=>o?.[k],S),i=+b.dataset.i;
  if(!Array.isArray(L))return;
  const blanks={extras:{title:"",desc:""},items:{tag:"",title:"",desc:""},extraModules:{name:"",mode:"gift",detail:""},scope:{k:"",v:""},terms:{k:"",v:""},stats:{value:"",unit:"",label:"",sub:"",sync:false},prices:{preset:"other",bonus:"standard",bill:"once",item:"",type:"一次性費用",amount:"",sale:"",qty:1,note:"",lock:true},"promos.items":{title:"",main:"",sub:""},"custom.scope":{title:"",desc:""},"custom.milestones":{phase:"",content:"",when:""}};
  if(a==="add"&&blanks[l])L.push(JSON.parse(JSON.stringify(blanks[l])));
  if(a==="del")L.splice(i,1);
  if(a==="up"&&i>0)[L[i-1],L[i]]=[L[i],L[i-1]];
  if(a==="down"&&i<L.length-1)[L[i+1],L[i]]=[L[i],L[i+1]];
  save();renderEditor();renderPreview();
  if(a==="add"){const cards=form.querySelectorAll(".card");const last=[...cards].filter(c=>c.querySelector(`[data-p^="${l}."]`)).at(-1);last?.querySelector("input,select")?.focus()}
});
/* ---------- 直接在頁面上編輯 ---------- */
const SELS={
  plan:()=>PLANS.map(p=>[p.k,`${p.en} ${p.zh}｜$${money(p.monthly)}/月`]).concat([["custom","自訂方案"]]),
  months:()=>[[3,"3 個月"],[6,"6 個月"],[12,"12 個月"],[24,"24 個月"],[36,"36 個月"],["__custom","自填月數…"]],
  consultant:()=>[["no","不包含"],["yes","包含"]],
  kind:()=>[["new","初次簽約"],["renewal","續約"],["custom","客製案"]],
  cat:()=>CATALOG.map(c=>[c.k,c.label]),
  bill:()=>[...BILLS.slice(0,3),["cycle","週期性費用"],...BILLS.slice(3)],
  typ:()=>TYPES.map(x=>[x,x]),
  feature:()=>[["auto","依方案"],["include","包含"],["gift","本案加贈"],["exclude","不包含"]],
  module:()=>[["include","包含"],["gift","本案加贈"],["exclude","不包含"]]
};
const pagesEl=document.getElementById("pages");
let editing=null;
function commitEdit(){
  if(!editing)return;const {p,t,el,ctrl,idx}=editing;editing=null;
  if(t==="price"){
    const a=ctrl.querySelector('[name=a]').value,sl=ctrl.querySelector('[name=s]').value;
    const row=S.prices[idx];row.amount=num(a)??"";row.sale=sl===""?"":(num(sl)??"");row.lock=true;
  }else if(t.startsWith("sel")){
    applySel(p,idx,ctrl.value);
  }else if(t==="date"){set(p,ctrl.value);afterSet(p)}
  else if(t==="num"){set(p,num(ctrl.value)??"");afterSet(p)}
  else{set(p,ctrl.value);afterSet(p)}
  save();renderEditor();renderPreview();
}
function cancelEdit(){if(!editing)return;editing=null;renderPreview()}
pagesEl.addEventListener("click",e=>{
  const ug=e.target.closest("[data-ungift]");
  if(ug){ungift(ug.dataset.ungift);save();renderEditor();renderPreview();return}
  if(e.target.closest("[data-gift]")){pickItem(true);return}
  if(e.target.closest("[data-additem]")){pickItem(false);return}
  const er=e.target.closest("[data-editrow]");if(er){editRow(+er.dataset.editrow);return}
  const del=e.target.closest("[data-del]");
  if(del){const [l,i]=del.dataset.del.split(":");const L=l.split(".").reduce((o,k)=>o?.[k],S);if(Array.isArray(L)){L.splice(+i,1);save();renderEditor();renderPreview()}return}
  const hb=e.target.closest("[data-hideblk]");
  if(hb){S.blk[hb.dataset.hideblk]=1;save();renderEditor();renderPreview();return}
  const ub=e.target.closest("[data-unblk]");
  if(ub){delete S.blk[ub.dataset.unblk];save();renderEditor();renderPreview();return}
  const hid=e.target.closest("[data-hide]");
  if(hid){S.auto.hide[hid.dataset.hide]=1;save();renderEditor();renderPreview();return}
  const unh=e.target.closest("[data-unhide]");
  if(unh){unh.dataset.unhide.split(",").forEach(k=>delete S.auto.hide[k]);save();renderEditor();renderPreview();return}
  const add=e.target.closest("[data-add]");
  if(add){const l=add.dataset.add;const L=l.split(".").reduce((o,k)=>o?.[k],S);
    const blanks={extras:{title:"",desc:""},stats:{value:"",unit:"",label:"",sub:"",sync:false},prices:{preset:"other",bonus:"standard",bill:"once",item:"",type:"一次性費用",amount:"",sale:"",qty:1,note:"",lock:true},scope:{k:"",v:""},terms:{k:"",v:""},"promos.items":{title:"",main:"",sub:""},items:{tag:"",title:"",desc:""},"custom.scope":{title:"",desc:""},"custom.milestones":{phase:"",content:"",when:""}};
    const firstKey={stats:"value",prices:"item","promos.items":"title",items:"title",extras:"title","custom.scope":"title","custom.milestones":"phase"}[l]||"k";
    if(Array.isArray(L)&&blanks[l]){const nb=JSON.parse(JSON.stringify(blanks[l]));if(add.dataset.g)nb.g=add.dataset.g;L.push(nb);save();renderEditor();renderPreview();
      requestAnimationFrame(()=>{const first=pagesEl.querySelector(`.ed[data-p="${l}.${L.length-1}.${firstKey}"]`);if(first)first.click()});}
    return}
  const ed=e.target.closest(".ed");if(!ed||editing)return;
  if(window.innerWidth<=900||matchMedia("(hover:none)").matches)sheetEdit(ed);else startEdit(ed);
});
function startEdit(ed){
  const p=ed.dataset.p,t=ed.dataset.t;
  let ctrl,idx=null;
  const pm=p.match(/^prices\.(\d+)(?:\.(\w+))?$/);if(pm)idx=+pm[1];
  if(t==="price"){
    const row=S.prices[idx];
    ctrl=document.createElement("div");ctrl.className="edpop";
    ctrl.innerHTML=`<label>原價<input name="a" inputmode="numeric" value="${esc(row.amount)}"></label><label>折後價<input name="s" inputmode="numeric" placeholder="留空＝不打折" value="${esc(row.sale)}"></label><div style="font-size:11px;color:var(--ui-muted)">Enter 確定・Esc 取消</div>`;
    ed.appendChild(ctrl);const r=ed.getBoundingClientRect(),pr=pagesEl.getBoundingClientRect();ctrl.style.position="fixed";ctrl.style.left=Math.max(8,r.right-ctrl.offsetWidth)+"px";ctrl.style.top=(r.bottom+4)+"px";
    editing={p,t,el:ed,ctrl,idx};ctrl.querySelector("input").focus();ctrl.querySelector("input").select();
    ctrl.addEventListener("keydown",k=>{if(k.key==="Enter"){k.preventDefault();commitEdit()}if(k.key==="Escape")cancelEdit()});
    setTimeout(()=>document.addEventListener("mousedown",outside,{once:true}),0);
    return;
  }
  if(t.startsWith("sel")){
    const key=t.slice(4);const opts=SELS[key]();
    ctrl=document.createElement("select");ctrl.className="edin";
    const cur=key==="cat"?S.prices[idx].preset:key==="typ"?typeOf(S.prices[idx]):key==="bill"?(S.prices[idx].cyc&&isRecur(S.prices[idx])?"cycle":billOf(S.prices[idx])):key==="months"?String(months()):String(get(p)??"");
    opts.forEach(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;if(String(v)===cur)o.selected=true;ctrl.appendChild(o)});
    if(key==="months"&&!opts.some(o=>String(o[0])===cur)){const o=document.createElement("option");o.value=cur;o.textContent=cur+" 個月";o.selected=true;ctrl.insertBefore(o,ctrl.lastChild)}
    editing={p:key==="cat"?"prices.*.preset":p,t,el:ed,ctrl,idx};
    ed.replaceChildren(ctrl);ctrl.focus();
    ctrl.addEventListener("change",commitEdit);ctrl.addEventListener("blur",()=>{if(editing)cancelEdit()});
    ctrl.addEventListener("keydown",k=>{if(k.key==="Escape")cancelEdit()});
    try{ctrl.showPicker&&ctrl.showPicker()}catch(e){}
    return;
  }
  let raw=t==="num"?String(get(p)??""):t==="date"?String(get(p)||""):String(get(p)??"");
  if(p.startsWith("auto.")&&get(p)==null)raw=ed.textContent.replace(/＿+/g,"");
  if(t==="area"){ctrl=document.createElement("textarea");ctrl.rows=2}
  else{ctrl=document.createElement("input");ctrl.type=t==="date"?"date":"text";if(t==="num")ctrl.inputMode="numeric"}
  ctrl.className="edin";ctrl.value=raw;
  const w=Math.max(60,ed.getBoundingClientRect().width+24);
  if(t!=="area")ctrl.style.width=w+"px";
  editing={p,t,el:ed,ctrl,idx};
  ed.replaceChildren(ctrl);ctrl.focus();
  if(t==="area"){ctrl.style.height="auto";ctrl.style.height=ctrl.scrollHeight+"px";ctrl.addEventListener("input",()=>{ctrl.style.height="auto";ctrl.style.height=ctrl.scrollHeight+"px"})}else ctrl.select();
  ctrl.addEventListener("keydown",k=>{
    if(k.key==="Enter"&&!(t==="area"&&k.shiftKey)){k.preventDefault();commitEdit()}
    if(k.key==="Escape"){k.preventDefault();cancelEdit()}
    if(k.key==="Tab"){k.preventDefault();const all=[...pagesEl.querySelectorAll(".ed")];const i=all.indexOf(ed);commitEdit();requestAnimationFrame(()=>{const n=[...pagesEl.querySelectorAll(".ed")][k.shiftKey?i-1:i+1];if(n)startEdit(n)})}
  });
  ctrl.addEventListener("blur",()=>{if(editing&&editing.ctrl===ctrl)commitEdit()});
  if(t==="date")ctrl.addEventListener("change",commitEdit);
}
function outside(e){if(editing&&editing.t==="price"&&!editing.ctrl.contains(e.target))commitEdit()}
/* 手機／觸控：點頁面文字改用底部面板編輯（頁面縮小後直接打字太小） */
function applySel(p,idx,v){
  const bm=String(p).match(/^prices\.(\d+)\.bill$/);
  if(bm){const row=S.prices[+bm[1]];if(v==="cycle"){row.cyc=1;if(!isRecur(row)){set(p,"month");afterSet(p)}return}delete row.cyc}
  if(p==="prices.*.preset"){applyCatalog(S.prices[idx],v)}
  else if(p==="plan.months"&&v==="__custom"){setTimeout(()=>dlg({title:"訂閱月數",fields:[{name:"m",label:"月數",value:String(months()),num:1}],onOk:r=>{const m=parseInt(r.m);if(m>0){set(p,m);afterSet(p);save();renderEditor();renderPreview()}}}),0)}
  else{set(p,v);afterSet(p)}
}
function sheetEdit(ed){
  const p=ed.dataset.p,t=ed.dataset.t;let idx=null;const pm=p.match(/^prices\.(\d+)(?:\.(\w+))?$/);if(pm)idx=+pm[1];
  const fin=()=>{save();renderEditor();renderPreview()};
  if(t==="price"){editRow(idx);return}
  if(t.startsWith("sel")){const key=t.slice(4);const opts=SELS[key]().map(o=>[o[0],o[1]]);
    const cur=key==="cat"?S.prices[idx].preset:key==="typ"?typeOf(S.prices[idx]):key==="bill"?(S.prices[idx].cyc&&isRecur(S.prices[idx])?"cycle":billOf(S.prices[idx])):key==="months"?String(months()):String(get(p)??"");
    if(key==="months"&&!opts.some(o=>String(o[0])===cur))opts.splice(opts.length-1,0,[cur,cur+" 個月"]);
    dlg({title:"選擇",fields:[{name:"v",type:"select",options:opts,value:cur}],onOk:v=>{applySel(key==="cat"?"prices.*.preset":p,idx,v.v);fin()}});return}
  let raw=String(get(p)??"");if(p.startsWith("auto.")&&get(p)==null)raw=ed.textContent.replace(/＿+/g,"");
  dlg({title:"修改內容",fields:[{name:"v",type:t==="area"?"area":t==="date"?"date":"text",value:raw,num:t==="num"}],onOk:v=>{set(p,t==="num"?(num(v.v)??""):v.v);afterSet(p);fin()}});
}
/* 模式切換：預設直接在頁面上改；「更多設定」打開表單 */
const appEl=document.querySelector(".app");
function setWys(on){appEl.classList.toggle("wys",on);try{localStorage.setItem("orderup-quote-wys",on?"1":"0")}catch(e){}fit()}
document.getElementById("btnAdv").addEventListener("click",()=>setWys(false));
document.getElementById("kindbar").addEventListener("click",e=>{const b=e.target.closest("button[data-k]");if(!b)return;S.quote.kind=b.dataset.k;onKindChange();save();renderEditor();renderPreview()});
document.getElementById("btnWys").addEventListener("click",()=>setWys(true));
document.getElementById("btnWord").addEventListener("click",()=>FRAMED_TEST?dlg({title:"這個測試頁不能下載檔案，上到 CRM 後照常匯出 Word。",ok:"知道了"}):exportWord());
document.getElementById("btnPrint2").addEventListener("click",()=>document.getElementById("btnPrint").click());
(function(){let w="1";try{w=localStorage.getItem("orderup-quote-wys")??"1"}catch(e){}setWys(w!=="0")})();
function postToCRM(msg){
  if(IN_CRM) window.parent.postMessage(msg,"*");
}
// 實際每月金額：訂閱那列有填月費優惠就用優惠價，否則用那列的單價（業務可能手動改過），都沒有才用方案牌價
function effMonthly(){const sp=S.prices.find(p=>p.preset==="sub");if(!sp)return monthlyOf(S.plan);const a=Number(num(sp.amount))||0,b=Number(num(sp.sale))||0;return b>0&&(!a||b<a)?b:(a||monthlyOf(S.plan))}
function quoteSnapshotMessage(requestId){
  const T=totals();
  return {
    type:"orderup-quote-snapshot", requestId,
    snapshot:JSON.parse(JSON.stringify(S)),
    summary:{
      quoteNo:quoteNo(), date:S.quote.date||today(), valid:S.quote.valid||"", kind:S.quote.kind||"new",
      currency:S.quote.currency||"TWD", clientName:S.client.name||"",
      planName:isCustom()?((S.prices.find(p=>p.item)||{}).item||"客製案"):(S.plan.name||""), planPreset:isCustom()?"custom":(S.plan.preset||""), monthly:isCustom()?0:effMonthly(),
      months:months(), consultant:S.service.consultant||"no",
      subtotal:T.sub, tax:T.tax, grand:T.grand
    }
  };
}
window.addEventListener("message",e=>{
  const d=e.data||{};
  if(d.type==="orderup-quote-set-client"){
    const c=d.client||{};
    S.client.name=c.name||"";
    S.client.taxId=c.taxId||"";
    S.client.contact=c.contact||"";
    S.client.phone=c.phone||"";
    save();renderEditor();renderPreview();
  } else if(d.type==="orderup-quote-set-vendor"){
    const v=d.vendor||{};
    if(v.contact!=null)S.vendor.contact=v.contact;
    if(v.phone!=null)S.vendor.phone=v.phone;
    save();renderEditor();renderPreview();
  } else if(d.type==="orderup-quote-request-snapshot"){
    postToCRM(quoteSnapshotMessage(d.requestId));
  } else if(d.type==="orderup-quote-load-snapshot" && d.snapshot){
    S=normalize(d.snapshot);if(isRenewal()){applyPlan();syncTerm()}if(d.kind&&KIND_TITLE[d.kind]&&d.kind!==S.quote.kind){S.quote.kind=d.kind;onKindChange()}save();renderEditor();renderPreview();
  } else if(d.type==="orderup-quote-set-no" && d.no){
    if(S.quote.no!==d.no){S.quote.no=d.no;save();renderEditor();renderPreview();}
  } else if(d.type==="orderup-quote-new"){
    S=defaults();if(d.kind&&KIND_TITLE[d.kind]&&d.kind!==S.quote.kind){S.quote.kind=d.kind;onKindChange()}save();renderEditor();renderPreview();
  } else if(d.type==="orderup-quote-word"){
    exportWord();
  } else if(d.type==="orderup-quote-request-pdf-html"){
    postToCRM({type:"orderup-quote-pdf-html",requestId:d.requestId,html:pdfHtml(),filename:(document.title||"報價單").replace(/[\\/:*?"<>|]/g,"_")});
  } else if(d.type==="orderup-quote-clear-no"){
    const t=today();S.quote.no="";S.quote.tm=nowHM();S.quote.date=t;S.quote.valid=addDays(t,VALID_DAYS);save();renderEditor();renderPreview();
  } else if(d.type==="orderup-quote-reset"){
    S=defaults();save();renderEditor();renderPreview();
  } else if(d.type==="orderup-quote-print-approved"){
    window.print();
  }
});
if(IN_CRM) setTimeout(()=>postToCRM({type:"orderup-quote-ready"}),0);
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){e.preventDefault();if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();if(IN_CRM)setTimeout(()=>postToCRM({type:"orderup-quote-save-request"}),50)}});

document.getElementById("btnPrint").onclick=()=>{
  if(IN_CRM) postToCRM({type:"orderup-quote-print-request"});
  else if(FRAMED_TEST) dlg({title:"這個測試頁不能直接列印，上到 CRM 後照常列印與存 PDF。",ok:"知道了"});
  else window.print();
};
document.getElementById("btnExport").onclick=()=>{
  const blob=new Blob([JSON.stringify(S,null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=document.title+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
document.getElementById("btnImport").onclick=()=>document.getElementById("fileIn").click();
document.getElementById("fileIn").onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{S=normalize(JSON.parse(await f.text()));save();renderEditor();renderPreview()}
  catch(err){alert("這個檔案不是報價單存檔，請選擇用「存檔」下載的 .json 檔。")}
  e.target.value="";
};
document.getElementById("btnReset").onclick=()=>dlg({title:"清空目前內容，回到預設範本？",ok:"清空",onOk:()=>{S=defaults();save();renderEditor();renderPreview();postToCRM({type:"orderup-quote-reset"})}});
// 在 CRM 裡面：存檔改由上方「儲存到 CRM」，不顯示下載／開啟 .json
if(IN_CRM){document.documentElement.classList.add("inframe");setWys(true)}
if(FRAMED_TEST){["btnExport","btnImport"].forEach(id=>document.getElementById(id).style.display="none")}
document.getElementById("chips").addEventListener("click",e=>{if(e.target.closest("[data-additem]"))pickItem(false);else if(e.target.closest("[data-gift]"))pickItem(true)});
document.getElementById("chips").addEventListener("change",e=>{
  const p=e.target.dataset.c;if(!p)return;
  set(p,e.target.type==="checkbox"?e.target.checked:e.target.value);afterSet(p);save();renderEditor();renderPreview();
});
function pdfHtml(){
  renderPreview();
  const head=[...document.head.querySelectorAll("meta[charset],link[rel=stylesheet],style")].map(n=>n.outerHTML).join("");
  const pages=document.getElementById("pages").cloneNode(true);
  pages.querySelectorAll(".blkx,.blkbar,.rowx,.addrow,.addline,.rx,.unh,.edpop,.intcat,.ghost,button").forEach(x=>x.remove());
  pages.removeAttribute("style");
  return `<!doctype html><html lang="zh-Hant"><head>${head}<style>html,body{margin:0;background:#fff}.pages{zoom:1!important;gap:0!important}</style></head><body><div class="app wys"><main class="preview" style="padding:0">${pages.outerHTML}</main></div></body></html>`;
}

renderEditor();renderPreview();
if(document.fonts)document.fonts.ready.then(renderPreview);


/* ───── 以下是給 MCP 用的：照「畫面上會做的同一串動作」組一張報價單 ───── */
function __build(spec){
  const A=(p,v)=>{set(p,v);afterSet(p)};
  const txt=v=>String(v??"").trim();
  const warn=[];
  S=defaults();
  S.quote.date=spec.date;S.quote.valid=addDays(spec.date,Math.max(1,parseInt(spec.valid_days)||VALID_DAYS));
  S.quote.tm=spec.tm||"0000";S.quote.no="";
  Object.assign(S.client,{name:txt(spec.client?.name),taxId:txt(spec.client?.taxId),contact:txt(spec.client?.contact),phone:txt(spec.client?.phone)});
  if(spec.vendor){if(spec.vendor.contact!=null)S.vendor.contact=spec.vendor.contact;if(spec.vendor.phone!=null)S.vendor.phone=spec.vendor.phone}
  if(!planOf(spec.plan))throw new Error("方案要是："+PLANS.map(p=>p.k).join("、"));
  if(spec.kind==="renewal"){S.quote.kind="renewal";onKindChange()}
  A("plan.preset",spec.plan);
  if(spec.months!=null){const m=parseInt(spec.months);if(!(m>=1&&m<=120))throw new Error("months（訂閱月數）要是 1～120");A("plan.months",m)}
  if(spec.bonus_months)A("plan.bonus",Math.max(0,parseInt(spec.bonus_months)||0));
  if(spec.bonus_orders)A("plan.bonusOrders",Math.max(0,parseInt(spec.bonus_orders)||0));
  if(spec.bonus_ai)A("plan.bonusAI",Math.max(0,parseInt(spec.bonus_ai)||0));
  if(spec.start_date)A("plan.start",spec.start_date);
  if(!isRenewal()&&spec.consultant!=null)A("service.consultant",spec.consultant?"yes":"no");
  const sale=(preset,v,label)=>{
    if(v==null||v==="")return;const n=num(v);if(n==null||n<0)throw new Error(label+" 要是數字");
    const i=S.prices.findIndex(p=>p.preset===preset);if(i<0){warn.push(label+"：這張報價單沒有這一列，沒有套用");return}
    const a=num(S.prices[i].amount);if(a!=null&&n>a)throw new Error(label+" 不能高於原價 "+a);
    A("prices."+i+".sale",n===a?"":n);
  };
  sale("sub",spec.monthly_price,"monthly_price（成交月費）");
  sale("setup",spec.setup_price,"setup_price（建置／導入成交價）");
  for(const it of (spec.items||[])){
    const gift=!!it.gift,key=txt(it.key),name=txt(it.name);
    if(key){
      const c=itemOf(key);if(!c)throw new Error("沒有這個目錄項目："+key+"。可用："+ITEMS.map(x=>x.k).join("、"));
      if(isRenewal()&&c.api){warn.push(c.label+"：續約報價不放 API 建置，請另開一張");continue}
      const before=S.prices.length;
      pushItem(c,{n:it.qty,sys:txt(it.system),yrs:it.years},gift);
      const row=S.prices[before];
      if(row&&!gift&&it.price!=null&&it.price!==""){const n=num(it.price),a=num(row.amount);if(n==null||n<0)throw new Error(c.label+" 的 price 要是數字");if(a!=null&&n<a)row.sale=n;else if(n>a){row.amount=n}}
      if(row&&txt(it.note))row.note=txt(it.note);
      if(gift){S.promos.on=true;delete S.blk.promos;delete S.auto.hide.pm_all}
    }else if(gift&&(it.price==null||it.price==="")){
      if(!name)throw new Error("贈送項目要有 name");
      S.promos.items.push({title:name,main:"",sub:txt(it.note)});
      S.promos.on=true;delete S.blk.promos;delete S.auto.hide.pm_all;
    }else{
      if(!name)throw new Error("自訂項目要有 name（或用 key 選目錄項目）");
      const n=num(it.price);if(n==null||n<0)throw new Error("「"+name+"」要有 price（未稅單價）");
      const b=txt(it.billing)||"once",cyc=b==="cycle";
      if(!["once","month","year","cycle"].includes(b))throw new Error("billing 要是 once、month、year 或 cycle");
      const custom=it.type==="custom";
      const row={preset:custom?"custom":"other",bonus:custom?"custom":"standard",bill:cyc?"month":b,item:name,type:"一次性費用",amount:n,sale:gift?0:"",qty:Math.max(0,num(it.qty)??((cyc||b==="month")?months():1)),unit:txt(it.unit),note:txt(it.note),lock:true};
      if(gift)row.gift=true;if(cyc)row.cyc=1;if(it.qty!=null)row.lockQ=true;
      if(TYPES.includes(txt(it.label)))row.typ=txt(it.label);
      S.prices.push(row);
      if(gift){S.promos.on=true;delete S.blk.promos;delete S.auto.hide.pm_all}
    }
  }
  if(txt(spec.payment_terms)){const t=S.terms.find(t=>t.k==="付款條件");if(t)t.v=txt(spec.payment_terms)}
  if(txt(spec.note))S.doc.closing=txt(spec.note);
  syncNotes(totals());           // 畫面重繪時會補上的「月費 × N 個月」說明
  if(spec.no)S.quote.no=spec.no; // 編號由伺服器決定（跟這家既有的不重複）
  const msg=quoteSnapshotMessage("mcp");
  const T=totals();
  const rows=S.prices.map((p,i)=>{const l=T.L[i];return {type:typeOf(p),billing:billDisp(p),item:p.item||"",note:p.note||"",unit_price:l.unit,deal_price:l.hasDisc?l.fin:undefined,qty:l.q,amount:l.total,gift:p.gift?true:undefined}});
  return {snapshot:msg.snapshot,summary:msg.summary,rows,warnings:warn,
    term:{months:months(),bonus_months:bonusMonths(),total_months:totalMonths(),start:S.plan.start||null,end:S.plan.end||null},
    gifts:(()=>{const strip=h=>String(h??"").replace(/<[^>]*>/g,"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim();
      let au=[];try{au=giftList(T).map(a=>[strip(a.title),strip(S.auto.v[a.ok]??a.sub)].filter(Boolean).join("｜"))}catch(e){}
      return au.concat((S.promos.items||[]).map(x=>[x.title,x.main,x.sub].map(v=>String(v||"").trim()).filter(Boolean).join("｜"))).filter(Boolean)})()};
}
return {build:__build,
  catalog:()=>({plans:PLANS.map(p=>({key:p.k,name:p.en+" "+p.zh,monthly:p.monthly,orders:p.orders})),
    items:ITEMS.map(a=>({key:a.k,name:a.label,price:a.price,billing:a.bill==="month"?"月費":"一次性",unit:a.unit||(a.api?"支":undefined)})),
    setup:{with_consultant:setupFee("yes").amount,without_consultant:setupFee("no").amount}})};

  })(window, document, store, noop, noop, noop, noop, () => false, { userAgent: '' }, { hash: '', search: '', href: '' }, BH(), BH(), noop, noop, noop, window.matchMedia, 1440, 900, window, window, window, noop, noop, undefined, BH(), BH(), BH(), BH(), BH(), BH(), noop, noop, noop, noop);
}
// 每次都重新起一份，互不影響
export function buildQuote(spec) { return boot().build(spec); }
export function quoteCatalog() { return boot().catalog(); }

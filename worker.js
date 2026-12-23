// SaleFlow CRM — Worker
// 靜態前端（index.html）照舊由 assets 提供；這支 Worker 只處理：
//   /oauth/*  給 ChatGPT「SaleFlow 助理」用的 OAuth 登入（沿用 Supabase 帳號）
//   /api/*    給 GPT Actions 呼叫的 API（用登入者本人的 Supabase token，RLS 照舊生效）
//   /openapi.json  GPT Actions 的規格檔
// 不需要 Supabase service_role key：所有資料存取都以「登入的那位業務」身分進行。

import puppeteer from '@cloudflare/puppeteer';
import { buildQuote, quoteCatalog } from './quote-core.js';

const TZ_OFFSET_MS = 8 * 3600 * 1000; // Asia/Taipei
const BLOCKED_STAGES = ['結案', '簽約進件']; // 這兩個階段有後續流程（結案原因、轉客戶），只能在 CRM 裡操作
const INACTIVE_STAGES = ['結案', '暫停', '等待'];
const AI_TAG = '\n\n— 由 ChatGPT 助理記錄';
const ACTIVITY_TYPES = { email: 'Email', call: '電話/LINE', visit: '實體拜訪', demo: 'Demo', event: '展覽活動', note: '內部備註' };

export default {
  async fetch(request, env, ectx) {
    const url = new URL(request.url);
    const p = url.pathname;
    try {
      if (request.method === 'OPTIONS') return new Response(null, { headers: cors() });
      if (p === '/openapi.json') return json(openapi(url.origin));
      if (p === '/oauth/authorize') return await authorize(request, env, url);
      if (p === '/oauth/token') return await token(request, env);
      if (p.startsWith('/api/')) return await api(request, env, url, ectx);
      if (p === '/privacy') return html(privacyPage());
      return env.ASSETS.fetch(request);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: '伺服器錯誤：' + (e.message || e) }, 500);
    }
  }
};

// ───────────────────────── helpers ─────────────────────────
// 報價單 PDF：用 Cloudflare Browser Rendering 把報價單轉成 PDF（文字可選、檔案小）
async function quotePdf(ctx) {
  if (!ctx.env.BROWSER) throw new HttpError(501, 'PDF 服務還沒開啟');
  let body;
  try { body = await ctx.request.json(); } catch (e) { throw new HttpError(400, '內容格式不正確'); }
  const htmlStr = String((body && body.html) || '');
  if (!htmlStr || htmlStr.length > 8000000) throw new HttpError(400, '報價內容不正確');
  const browser = await puppeteer.launch(ctx.env.BROWSER);
  try {
    const page = await browser.newPage();
    await page.setContent(htmlStr, { waitUntil: 'networkidle0', timeout: 30000 });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true });
    return new Response(pdf, { headers: Object.assign({ 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' }, cors()) });
  } finally {
    await browser.close();
  }
}
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const cors = () => ({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Client', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS' });
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors() } });
const html = (s, status = 200) => new Response(s, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todayTW = () => new Date(Date.now() + TZ_OFFSET_MS).toISOString().slice(0, 10);
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const toTW = iso => iso ? new Date(new Date(iso).getTime() + TZ_OFFSET_MS).toISOString().slice(0, 16).replace('T', ' ') : null;
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
// "2026-10-12" / "2026-10-12 14:30" / "2026-10-12T14:30" (台北時間) → ISO
function twToISO(s) {
  if (!s) return new Date().toISOString();
  if (/[zZ]|[+-]\d{2}:\d{2}$/.test(s)) return new Date(s).toISOString();
  const m = String(s).trim().match(/^(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (!m) throw new HttpError(400, '時間格式要是 YYYY-MM-DD 或 YYYY-MM-DD HH:mm');
  const hh = (m[2] || '12').padStart(2, '0');
  return new Date(`${m[1]}T${hh}:${m[3] || '00'}:00+08:00`).toISOString();
}
async function readBody(request) {
  const ct = request.headers.get('content-type') || '';
  if (ct.includes('application/json')) return await request.json().catch(() => ({}));
  const fd = await request.formData().catch(() => null);
  return fd ? Object.fromEntries(fd) : {};
}

// Supabase REST（以使用者身分）
function sb(env, tokenStr) {
  const base = env.SUPABASE_URL;
  const headers = { apikey: env.SUPABASE_KEY, Authorization: 'Bearer ' + tokenStr, 'Content-Type': 'application/json' };
  const call = async (method, path, body, extra = {}) => {
    const r = await fetch(base + '/rest/v1/' + path, { method, headers: { ...headers, ...extra }, body: body ? JSON.stringify(body) : undefined });
    const text = await r.text();
    const data = text ? JSON.parse(text) : null;
    if (!r.ok) throw new HttpError(r.status === 401 ? 401 : 400, '資料庫錯誤：' + (data?.message || text));
    return data;
  };
  return {
    get: path => call('GET', path),
    insert: (table, row) => call('POST', table, row, { Prefer: 'return=representation' }).then(d => d?.[0]),
    update: (table, filter, row) => call('PATCH', `${table}?${filter}`, row, { Prefer: 'return=representation' }),
    rpc: (fn, args) => call('POST', 'rpc/' + fn, args)
  };
}
async function supabaseAuth(env, grant, body) {
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/token?grant_type=${grant}`, {
    method: 'POST', headers: { apikey: env.SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, data };
}

// ───────────────────────── OAuth ─────────────────────────
// 流程：ChatGPT 導到 /oauth/authorize → 業務用 CRM 帳密登入 → 帶 code 回 ChatGPT
// code 本身就是 Supabase 的 refresh token（Supabase 會輪替、只能用一次），所以不需要另外存資料。
function validRedirect(u) {
  return /^https:\/\/(chatgpt\.com|chat\.openai\.com)\/aip\/[A-Za-z0-9_\-]+\/oauth\/callback$/.test(u || '');
}
function checkClient(env, id, secret) {
  if (env.OAUTH_CLIENT_ID && id !== env.OAUTH_CLIENT_ID) throw new HttpError(401, 'invalid_client');
  if (env.OAUTH_CLIENT_SECRET && secret !== env.OAUTH_CLIENT_SECRET) throw new HttpError(401, 'invalid_client');
}
async function authorize(request, env, url) {
  const q = request.method === 'POST' ? await readBody(request) : Object.fromEntries(url.searchParams);
  const { client_id, redirect_uri, state = '' } = q;
  if (!validRedirect(redirect_uri)) return html(loginPage(q, '這個登入連結不正確，請從 ChatGPT 的「SaleFlow 助理」重新登入。', true), 400);
  if (env.OAUTH_CLIENT_ID && client_id !== env.OAUTH_CLIENT_ID) return html(loginPage(q, 'client_id 不正確', true), 400);
  if (request.method !== 'POST') return html(loginPage(q));
  const { ok, data } = await supabaseAuth(env, 'password', { email: (q.email || '').trim(), password: q.password || '' });
  if (!ok) return html(loginPage(q, 'Email 或密碼錯誤，請再試一次（跟登入 SaleFlow CRM 的帳密一樣）'), 401);
  const to = new URL(redirect_uri);
  to.searchParams.set('code', data.refresh_token);
  if (state) to.searchParams.set('state', state);
  return Response.redirect(to.toString(), 302);
}
async function token(request, env) {
  const b = await readBody(request);
  let id = b.client_id, secret = b.client_secret;
  const basic = request.headers.get('authorization');
  if (basic?.startsWith('Basic ')) { const [i, s] = atob(basic.slice(6)).split(':'); id = decodeURIComponent(i); secret = decodeURIComponent(s || ''); }
  try { checkClient(env, id, secret); } catch { return json({ error: 'invalid_client' }, 401); }
  const rt = b.grant_type === 'authorization_code' ? b.code : b.grant_type === 'refresh_token' ? b.refresh_token : null;
  if (!rt) return json({ error: 'unsupported_grant_type' }, 400);
  const { ok, data } = await supabaseAuth(env, 'refresh_token', { refresh_token: rt });
  if (!ok) return json({ error: 'invalid_grant' }, 400);
  return json({ access_token: data.access_token, token_type: 'bearer', expires_in: data.expires_in || 3600, refresh_token: data.refresh_token });
}
function loginPage(q, err = '', fatal = false) {
  const hidden = ['response_type', 'client_id', 'redirect_uri', 'state', 'scope'].map(k => `<input type="hidden" name="${k}" value="${esc(q[k])}">`).join('');
  return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>登入 SaleFlow 助理</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:-apple-system,"PingFang TC","Noto Sans TC",sans-serif;background:#f4f5f7;color:#1f2937;padding:16px}
.card{width:100%;max-width:380px;background:#fff;border-radius:16px;padding:28px 24px;box-shadow:0 4px 24px rgba(0,0,0,.06)}
h1{font-size:20px;margin:0 0 6px}p{color:#6b7280;font-size:14px;margin:0 0 20px;line-height:1.6}
label{display:block;font-size:13px;font-weight:600;margin:14px 0 6px}input[type=email],input[type=password]{width:100%;padding:12px;border:1px solid #d1d5db;border-radius:10px;font-size:16px}
button{width:100%;margin-top:20px;padding:13px;border:0;border-radius:10px;background:#2563eb;color:#fff;font-size:16px;font-weight:600}
.err{background:#fef2f2;color:#b91c1c;padding:10px 12px;border-radius:10px;font-size:14px;margin-bottom:8px}
</style></head><body><div class="card"><h1>登入 SaleFlow 助理</h1>
<p>用你的 SaleFlow CRM 帳號登入，之後就能在 ChatGPT 裡直接查名單、記活動。</p>
${err ? `<div class="err">${esc(err)}</div>` : ''}
${fatal ? '' : `<form method="post" action="/oauth/authorize">${hidden}
<label>Email</label><input type="email" name="email" value="${esc(q.email)}" autocomplete="username" required>
<label>密碼</label><input type="password" name="password" autocomplete="current-password" required>
<button type="submit">登入並授權</button></form>`}
</div></body></html>`;
}
function privacyPage() {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SaleFlow 助理 隱私說明</title>
<body style="font-family:sans-serif;max-width:640px;margin:40px auto;padding:0 16px;line-height:1.7">
<h1>SaleFlow 助理 隱私說明</h1><p>此 GPT 僅供奧德上股份有限公司內部業務使用。透過 ChatGPT 查詢或記錄的資料儲存在公司的 SaleFlow CRM，存取權限與 CRM 帳號相同。對話內容會經過 OpenAI 處理，建議在 ChatGPT 設定中關閉「為所有人改善模型」。</p></body>`;
}

// ───────────────────────── API ─────────────────────────
async function api(request, env, url, ectx) {
  const auth = request.headers.get('authorization') || '';
  if (!auth.startsWith('Bearer ')) throw new HttpError(401, '尚未登入');
  const tk = auth.slice(7);
  const ur = await fetch(env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: env.SUPABASE_KEY, Authorization: 'Bearer ' + tk } });
  if (!ur.ok) throw new HttpError(401, '登入已過期，請重新登入');
  const user = await ur.json();
  const db = sb(env, tk);
  const prof = (await db.get(`user_profiles?id=eq.${user.id}&select=id,full_name,role,email`))?.[0];
  const me = { id: user.id, name: prof?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0], role: prof?.role || 'sales', email: user.email };
  // X-Client: crm → 從 CRM 畫面呼叫（不加 AI 標記）；其他 → AI 助理
  const via = request.headers.get('x-client') === 'crm' ? 'crm' : 'ai';
  const ctx = { env, db, me, url, request, via, tk, ectx };

  const path = url.pathname.replace(/\/+$/, '');
  const m = request.method;
  let mm;
  if (m === 'GET' && path === '/api/me') return json(await apiMe(ctx));
  if (m === 'POST' && path === '/api/quote/pdf') return await quotePdf(ctx);
  if (m === 'GET' && path === '/api/leads') return json(await searchLeads(ctx));
  if (m === 'POST' && path === '/api/leads') return json(await createLead(ctx, await readBody(request)));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})$/)) && m === 'GET') return json(await getLead(ctx, mm[1]));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/activities$/)) && m === 'POST') return json(await addActivity(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/next-contact$/)) && m === 'PATCH') return json(await setNextContact(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/stage$/)) && m === 'PATCH') return json(await setStage(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/demo$/)) && m === 'PATCH') return json(await setDemoDate(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/owner$/)) && m === 'PATCH') return json(await setOwner(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/source$/)) && m === 'PATCH') return json(await setSource(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/star$/)) && m === 'PATCH') return json(await setStar(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/files$/)) && m === 'POST') return json(await attachFile(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/onboarding$/)) && m === 'PATCH') return json(await setOnboarding(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/announce$/)) && m === 'POST') return json(await announceLead(ctx, mm[1]));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/files$/)) && m === 'GET') return json(await listFiles(ctx, mm[1]));
  if (m === 'GET' && path === '/api/followups') return json(await followups(ctx));
  if (m === 'GET' && path === '/api/report/activity') return json(await activityReport(ctx));
  if (m === 'GET' && path === '/api/report/attention') return json(await attentionReport(ctx));
  if (m === 'GET' && path === '/api/report/weekly') return json(await weeklyReport(ctx));
  if (m === 'GET' && path === '/api/report/intake') return json(await intakeReport(ctx));
  if (m === 'GET' && path === '/api/report/daily') return json(await dailyReport(ctx));
  if (m === 'GET' && path === '/api/report/standup') return json(await standupReport(ctx));
  if (m === 'GET' && path === '/api/report/review') return json(await reviewReport(ctx));
  if (m === 'GET' && path === '/api/customers') return json(await listCustomers(ctx));
  if (m === 'POST' && path === '/api/dedupe') return json(await checkDuplicates(ctx, await readBody(request)));
  if (m === 'GET' && path === '/api/names') return json(await exportNames(ctx));
  if (m === 'POST' && path === '/api/cold-calls') return json(await importColdCalls(ctx, await readBody(request)));
  if (m === 'GET' && path === '/api/dev') return json(await listDev(ctx));
  if (m === 'POST' && path === '/api/dev') return json(await saveDev(ctx, await readBody(request)));
  if (m === 'GET' && path === '/api/quote/options') return json(quoteOptions());
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/quotes$/)) && m === 'GET') return json(await listQuotes(ctx, mm[1]));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/quote$/)) && m === 'GET') return json(await getQuote(ctx, mm[1]));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/quotes$/)) && m === 'POST') return json(await createQuote(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/contacts$/)) && m === 'POST') return json(await saveContact(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/deals$/)) && m === 'GET') return json(await getDeals(ctx, mm[1]));
  if ((mm = path.match(/^\/api\/leads\/([0-9a-f-]{36})\/deals$/)) && m === 'POST') return json(await recordDeal(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/deals\/([0-9a-f-]{36})$/)) && m === 'PATCH') return json(await updateDeal(ctx, mm[1], await readBody(request)));
  if ((mm = path.match(/^\/api\/deals\/([0-9a-f-]{36})\/payments$/)) && m === 'POST') return json(await recordPayment(ctx, mm[1], await readBody(request)));
  throw new HttpError(404, '沒有這個功能');
}

// ───────────────────────── 名單比對／去重／匯入陌開 ─────────────────────────
// 給 AI 找名單時用：先問「這些公司我們有沒有」，或把全部名單撈出來在外面去重
const normCo = s => String(s || '').replace(/(台灣|臺灣)?分公司|股份有限公司|有限公司|企業社|工作室|商行|實業|公司|\(股\)|（股）|台灣|臺灣|[\s\-_.,，、・·()（）]/g, '').toLowerCase();
const normPhone = s => { let d = String(s || '').replace(/\D/g, ''); if (d.startsWith('886')) d = '0' + d.slice(3); return d.length >= 8 ? d : ''; };
const normEmail = s => String(s || '').trim().toLowerCase();
const normTax = s => { const d = String(s || '').replace(/\D/g, ''); return d.length === 8 ? d : ''; };
const CC_IND_RULES = [
  ['寵物', /寵物|貓|犬|狗|水族|飼料/],
  ['美容美髮／美妝', /美容|美髮|髮|化妝|美妝|保養|美甲|美睫|指甲|沙龍|紋眉|紋繡|O\.P\.I|香氛|彩妝|除毛|美體|SPA/i],
  ['農業／肥料', /肥料|植保|農藥|農業|種苗|種子|園藝|灌溉|噴灌|有機肥|化成肥|植物保護|微生物資材/],
  ['醫療／生技／實驗', /醫療|醫用|藥|醫材|手術|保健|營養|健康|生技|生醫|膠原|衛材|敷料|試劑|實驗|分析儀|儀器|檢驗|牙科|感控|PPE|中醫|注射|針頭|傷口|護具|骨科/],
  ['玩具／模型／母嬰', /玩具|模型|公仔|扭蛋|盒玩|桌遊|桌上遊戲|動漫|教具|STEAM|轉蛋|景品|積木|母嬰|嬰|兒童|童|魔術方塊|益智|幼教/],
  ['日用品／清潔／包材', /清潔|衛生紙|垃圾袋|免洗|包材|緩衝|紙箱|紙盒|保鮮膜|伸縮膜|膠帶|無塵|洗碗/],
  ['餐飲／加盟', /加盟/],
  ['酒類／飲料', /酒|啤|威士忌|飲料|咖啡|茶葉|茶飲|水機|飲品|手搖飲/],
  ['3C／電子', /3C|電子|手機|電腦|Garmin|音響|燈光|通訊|家電|照明|監視|攝影|視訊|直播|影音|HDMI|投影|網通|電源|感測|耳機|音訊|記憶體|SSD|記憶卡|隨身碟|電競|LED|弱電|網路線|電纜|條碼|POS|安防|監控|智慧家庭/],
  ['汽機車零件', /汽車|機車|車系|輪胎|活塞|潤滑|機油|火星塞|車用|改裝|拖車|安全帽|騎士|汽材|零件|濾清器|油品/],
  ['食品／食材', /食品|食材|蔬果|水產|海鮮|肉|雞|豬|乳|冷凍|烘焙|麵|米|雞蛋|蛋品|糧|調味|醬|零食|餅|糖|冰品|冰塊|營業用冰|水果|蔬菜|雜糧|南北貨|乾貨|點心|菓子|穀|豆|早餐|原物料|小吃|餐飲|餐廳|團膳|素食|液蛋|洗選蛋|菜商|漁業/],
  ['文具／紙品／印刷', /文具|辦公|紙|印刷|油墨|事務機|印表|碳粉|電腦耗材|繪圖|相紙|墨水|白板|文教|集郵/],
  ['樂器', /樂器|吉他|貝斯|管樂|笛|鋼琴|鼓/],
  ['五金／建材／工業', /五金|建材|水電|氣動|氣壓|油壓|空壓|自動化|工控|工業|機械|Festo|螺絲|工具|化工|化學|鋼|鐵|FA |伺服|變頻|塗料|油漆|磁磚|石材|地板|衛浴|矽酸鈣|消防|瓦斯|配線|焊|閥|泵|軸承|電機|馬達|刀具|扣件|鉚|自動門|門弓|木業|窗簾|廣告材料|招牌|天花板|防水|橡膠|溶劑|配電|電料|自控|OMRON/],
  ['家具／居家／戶外', /家具|傢飾|傢俱|寢具|毛巾|家居|家用品|露營|戶外|釣具|運動|健身|自行車|單車|泳|睡袋|抱枕|坐墊|床|行李箱|杯瓶|球類|防護具/],
  ['服飾／配件', /服飾|襪|手套|內衣|睡衣|紡織|布|鞋|包包|成衣|飾品|皮件|珠寶|眼鏡/],
  ['日用品／清潔／包材', /日用|日化|百貨|居家|生活用品|民生用品|禮品|禮贈|餐具|廚具|雜貨|綜合|批發平台|貿易|塑膠|煙火|備品|包裝材料|衛生耗材|飯店用品|旅館|航空用品/]
];
const CC_INDUSTRIES = CC_IND_RULES.map(function (r) { return r[0]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).concat(['其他']);
function indNorm(raw) {
  const s = String(raw || '').trim();
  if (!s || /^(-|#N\/A|N\/A|下單)$/i.test(s) || /(有限公司|股份有限公司|實業)$/.test(s)) return { industry: null, extra: '' };
  if (CC_INDUSTRIES.indexOf(s) >= 0) return { industry: s, extra: '' };
  for (let i = 0; i < CC_IND_RULES.length; i++) if (CC_IND_RULES[i][1].test(s)) return { industry: CC_IND_RULES[i][0], extra: s };
  return { industry: '其他', extra: s };
}

async function getAll(db, path) {
  // 先拿第一頁；滿 1000 筆才平行往下拿（Cloudflare 每次呼叫有子請求上限）
  const first = await db.get(path + '&limit=1000&offset=0');
  const out = [...(first || [])];
  if (!first || first.length < 1000) return out;
  for (let i = 1; i < 50; i += 3) {
    const pages = await Promise.all([0, 1, 2].map(j => db.get(path + `&limit=1000&offset=${(i + j) * 1000}`)));
    let done = false;
    for (const d of pages) { out.push(...(d || [])); if (!d || d.length < 1000) { done = true; break; } }
    if (done) break;
  }
  return out;
}
async function loadUniverse(db) {
  const [L, leads, contacts, accs, ccs] = await Promise.all([
    lookups(db),
    getAll(db, 'leads?select=id,name,company,tax_id,stage_id,user_id,user_name,updated_at&order=id'),
    getAll(db, 'contacts?select=lead_id,name,phone,email&order=id'),
    getAll(db, 'accounts?select=id,lead_id,name,status&order=id'),
    getAll(db, 'cold_calls?select=id,company,phone,email,status,owner_name,lead_id,industry,updated_at&order=id')
  ]);
  const accBy = {}; accs.forEach(a => { if (a.lead_id) accBy[a.lead_id] = a; });
  const CC_ST = { new: '未打', callback: '再聯絡', interested: '進開發', converted: '已轉線索', rejected: '結案', invalid: '結案' };
  const recs = [];
  leads.forEach(l => {
    const acc = accBy[l.id], st = L.stageName(l.stage_id) || '';
    const kind = acc ? (acc.status === 'terminated' ? '終止合作客戶' : '合作中客戶') : (st === '結案' ? '結案線索' : '開發中線索');
    const cs = contacts.filter(c => c.lead_id === l.id);
    recs.push({ kind, id: l.id, name: l.name, status: acc ? (acc.status === 'terminated' ? '終止合作' : '合作中') : st, owner: l.user_name || L.userName(l.user_id) || null,
      cos: [normCo(l.name), normCo(l.company)].filter(Boolean), phones: cs.map(c => normPhone(c.phone)).filter(Boolean), emails: cs.map(c => normEmail(c.email)).filter(Boolean), tax: normTax(l.tax_id),
      raw: { tax_id: l.tax_id || null, phone: (cs.find(c => c.phone) || {}).phone || null, email: (cs.find(c => c.email) || {}).email || null } });
  });
  accs.forEach(a => { if (!a.lead_id) recs.push({ kind: a.status === 'terminated' ? '終止合作客戶' : '合作中客戶', id: a.id, name: a.name, status: '合作中', owner: null, cos: [normCo(a.name)].filter(Boolean), phones: [], emails: [], tax: '', raw: {} }); });
  ccs.forEach(c => {
    if (c.lead_id && leads.some(l => l.id === c.lead_id)) return; // 已轉線索的以線索為準
    recs.push({ kind: '陌開名單', id: c.id, name: c.company, status: CC_ST[c.status] || c.status || '', owner: c.owner_name || '公海', industry: c.industry || null,
      cos: [normCo(c.company)].filter(Boolean), phones: [normPhone(c.phone)].filter(Boolean), emails: [normEmail(c.email)].filter(Boolean), tax: '', raw: { phone: c.phone || null, email: c.email || null } });
  });
  const idx = { co: new Map(), phone: new Map(), email: new Map(), tax: new Map() };
  const put = (m, k, r) => { if (!k) return; if (!m.has(k)) m.set(k, []); m.get(k).push(r); };
  recs.forEach(r => { r.cos.forEach(k => put(idx.co, k, r)); r.phones.forEach(k => put(idx.phone, k, r)); r.emails.forEach(k => put(idx.email, k, r)); put(idx.tax, r.tax, r); });
  return { L, recs, idx };
}
function matchOne(U, it, origin, noFuzzy) {
  const hits = new Map();
  const add = (r, by, conf) => { const k = r.kind + r.id; const h = hits.get(k); if (h) { if (!h.by.includes(by)) h.by.push(by); if (conf === 'exact') h.confidence = 'exact'; } else hits.set(k, { r, by: [by], confidence: conf }); };
  const co = normCo(it.company || it.name), ph = normPhone(it.phone), em = normEmail(it.email), tx = normTax(it.tax_id);
  if (tx) (U.idx.tax.get(tx) || []).forEach(r => add(r, '統編', 'exact'));
  if (ph) (U.idx.phone.get(ph) || []).forEach(r => add(r, '電話', 'exact'));
  if (em) (U.idx.email.get(em) || []).forEach(r => add(r, 'Email', 'exact'));
  if (co) (U.idx.co.get(co) || []).forEach(r => add(r, '公司名', 'exact'));
  if (!noFuzzy && co && co.length >= 3 && hits.size === 0) {
    U.recs.forEach(r => { if (r.cos.some(k => k.length >= 3 && k !== co && (k.includes(co) || co.includes(k)))) add(r, '名稱相近', 'similar'); });
  }
  const matches = [...hits.values()].slice(0, 5).map(h => ({
    where: h.r.kind, name: h.r.name, status: h.r.status, owner: h.r.owner, matched_by: h.by, confidence: h.confidence,
    crm_link: h.r.kind === '陌開名單' ? null : origin + '/#lead=' + h.r.id, id: h.r.id
  }));
  const exact = matches.some(m => m.confidence === 'exact');
  return { input: it.company || it.name || it.phone || it.email || it.tax_id, result: exact ? 'exists' : matches.length ? 'maybe' : 'new', matches };
}
async function checkDuplicates({ db, url }, b) {
  let items = Array.isArray(b.items) ? b.items : [];
  if (typeof b.text === 'string' && b.text.trim()) items = items.concat(b.text.split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => ({ company: x })));
  items = items.map(x => typeof x === 'string' ? { company: x } : x).filter(x => x && (x.company || x.name || x.phone || x.email || x.tax_id));
  if (!items.length) throw new HttpError(400, '請給 items（公司名／電話／Email／統編）');
  if (items.length > 2000) throw new HttpError(400, '一次最多 2000 筆');
  const U = await loadUniverse(db);
  const results = items.map(it => matchOne(U, it, url.origin, items.length > 400));
  const c = { exists: 0, maybe: 0, new: 0 }; results.forEach(r => c[r.result]++);
  return {
    total: results.length, summary: { 已存在: c.exists, 可能重複: c.maybe, 全新: c.new },
    new_items: results.filter(r => r.result === 'new').map(r => r.input),
    results: results.length > 300 ? results.filter(r => r.result !== 'new') : results,
    note: results.length > 300 ? '筆數多，results 只列已存在／可能重複；全新的見 new_items' : undefined,
    hint: '已存在＝公司名、電話、Email 或統編完全對上；可能重複＝名稱互相包含，請人工判斷'
  };
}
async function exportNames({ db, url }) {
  const src = url.searchParams.get('source') || 'all';
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);
  const limit = Math.min(3000, Math.max(1, parseInt(url.searchParams.get('limit') || '2000', 10) || 2000));
  const U = await loadUniverse(db);
  let rows = U.recs;
  if (src === 'cold_calls') rows = rows.filter(r => r.kind === '陌開名單');
  else if (src === 'leads') rows = rows.filter(r => r.kind !== '陌開名單');
  const page = rows.slice(offset, offset + limit).map(r => ({ type: r.kind, company: r.name, key: r.cos[0] || '', phone: r.raw.phone || null, email: r.raw.email || null, tax_id: r.raw.tax_id || null, status: r.status, owner: r.owner }));
  return { total: rows.length, offset, count: page.length, next_offset: offset + page.length < rows.length ? offset + page.length : null, key_rule: 'key＝公司名去掉「股份有限公司／有限公司／企業社／商行／實業／公司／台灣」與空白標點後的小寫，用來比對重複', rows: page };
}
async function importColdCalls({ db, me, url }, b) {
  const items = (Array.isArray(b.items) ? b.items : []).filter(x => x && (x.company || x.phone));
  if (!items.length) throw new HttpError(400, '請給 items（至少要有公司名或電話）');
  if (items.length > 1000) throw new HttpError(400, '一次最多 1000 筆');
  if (!b.confirm) {
    const U = await loadUniverse(db);
    const rs = items.map(it => matchOne(U, it, url.origin));
    const seen0 = new Set(); let selfDup = 0;
    items.forEach((it, i) => { const k = normPhone(it.phone) || normCo(it.company); if (rs[i].result === 'exists') return; if (!k || seen0.has(k)) { selfDup++; rs[i].result = 'exists'; } else seen0.add(k); });
    return { preview: true, will_add: rs.filter(r => r.result !== 'exists').length, duplicate_in_batch: selfDup, skip_existing: rs.filter(r => r.result === 'exists').length, maybe_duplicate: rs.filter(r => r.result === 'maybe').map(r => ({ input: r.input, like: r.matches.map(m => m.where + '：' + m.name) })), hint: '這是預覽，還沒寫入。跟使用者確認後帶 confirm=true 再呼叫一次' };
  }
  const U = await loadUniverse(db);
  const seen = new Set(), now = new Date().toISOString(), rows = [], skipped = [];
  const assign = b.assign_to_me === true;
  items.forEach(it => {
    const r = matchOne(U, it, url.origin);
    const key = normPhone(it.phone) || normCo(it.company);
    if (r.result === 'exists' || !key || seen.has(key)) { skipped.push(it.company || it.phone); return; }
    seen.add(key);
    const ind = indNorm(it.industry);
    const note = [String(it.note || '').trim(), ind.extra].filter(Boolean).join('\n') || null;
    const g = String(it.grade || '').trim().toUpperCase().charAt(0);
    rows.push({ company: it.company || '（未填公司）', phone: it.phone || null, contact_name: it.contact_name || null, title: it.title || null,
      industry: ind.industry, city: it.city || null, email: it.email || null, source: it.source || b.source || 'AI 找名單', note,
      grade: 'ABC'.includes(g) && g ? g : null, batch: b.batch || ('AI ' + todayTW()), status: 'new', attempts: 0,
      owner_id: assign ? me.id : null, owner_name: assign ? me.name : null, created_by: me.id, created_at: now, updated_at: now });
  });
  for (let i = 0; i < rows.length; i += 200) await db.insert('cold_calls', rows.slice(i, i + 200));
  return { added: rows.length, skipped: skipped.length, skipped_items: skipped.slice(0, 50), batch: rows[0]?.batch || b.batch || null, where: assign ? '已加進你的陌開名單池' : '已加進公海' };
}

async function lookups(db) {
  const [stages, users] = await Promise.all([
    db.get('stages?select=id,name,label,order_index&order=order_index'),
    db.get('user_profiles?select=id,full_name,role,email,cold_daily')
  ]);
  return {
    stages,
    stageName: id => stages.find(s => s.id === id)?.name || null,
    stageByName: n => { const k = String(n || '').trim(); return stages.find(s => s.name === k) || stages.find(s => s.label && s.label === k); },
    userName: id => users.find(u => u.id === id)?.full_name || null,
    userByName: n => findUser(users, n).user,
    findUser: n => findUser(users, n),
    users
  };
}
// 業務的別稱（對話裡常用的叫法）→ CRM 上的名字
const USER_ALIASES = { '阿璁': 'Greenion', '璁': 'Greenion', 'cj': 'CJ Wang', 'jack': 'Jack Wang' };
function findUser(users, raw) {
  const n = String(raw || '').trim();
  if (!n) return { user: null, candidates: [] };
  const key = (USER_ALIASES[n] || USER_ALIASES[n.toLowerCase()] || n).toLowerCase();
  const name = u => String(u.full_name || '').toLowerCase();
  const exact = users.filter(u => name(u) === key || String(u.email || '').toLowerCase().split('@')[0] === key);
  if (exact.length === 1) return { user: exact[0], candidates: exact };
  const part = users.filter(u => name(u) && (name(u).includes(key) || key.includes(name(u))));
  return { user: part.length === 1 ? part[0] : null, candidates: part };
}
function resolveOwner(L, raw) {
  const r = L.findUser(raw);
  if (r.user) return r.user;
  const all = L.users.map(u => u.full_name).filter(Boolean).join('、');
  if (r.candidates.length > 1) throw new HttpError(400, `「${raw}」符合不只一位：${r.candidates.map(u => u.full_name).join('、')}，請講全名`);
  throw new HttpError(400, `找不到業務「${raw}」。可指派：${all}`);
}

// ───────── Discord 通知（Webhook 存在 Cloudflare 的 DISCORD_WEBHOOK_URL）─────────
async function notifyDiscord(ctx, embed) {
  const hook = ctx.env.DISCORD_WEBHOOK_URL;
  if (!hook) return 'not_configured';
  const send = fetch(hook, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'CRM Bot', allowed_mentions: { parse: [] }, embeds: [{ color: 0x6c8cff, timestamp: new Date().toISOString(), ...embed }] })
  }).then(r => r.ok ? 'sent' : 'failed:' + r.status).catch(e => 'failed:' + (e.message || e));
  return await send;
}
function contactLine(c) {
  if (!c || !c.name) return '';
  return '聯絡人：' + [c.name, c.role || c.title, c.phone, c.email].filter(Boolean).join('｜');
}

function leadSummary(l, L) {
  return {
    id: l.id, name: l.name, tax_id: l.tax_id || null,
    stage: L.stageName(l.stage_id), owner: l.user_name || L.userName(l.user_id),
    next_contact_date: l.next_contact_date || null, last_updated: toTW(l.updated_at || l.created_at),
    arrived_at: toTW(l.arrived_at || l.created_at),
    ...(l.demo_at ? { demo_date: l.demo_at } : {}),
    ...(l.watch ? { starred: true, star_note: l.watch_note || null } : {}),
    crm_link: null
  };
}
const withLink = (o, origin) => ({ ...o, crm_link: origin + '/#lead=' + o.id });
async function loadLead(ctx, id) {
  const l = (await ctx.db.get(`leads?id=eq.${id}&select=*`))?.[0];
  if (!l) throw new HttpError(404, '找不到這筆名單（或你沒有權限看）');
  return l;
}

async function apiMe({ me, db }) {
  const L = await lookups(db);
  return {
    name: me.name, role: me.role === 'admin' ? '主管(admin)' : '業務(sales)', today: todayTW(), timezone: 'Asia/Taipei',
    stages: L.stages.map(s => s.name),
    gpt_cannot_set_stages: BLOCKED_STAGES,
    activity_types: ACTIVITY_TYPES,
    team: L.users.filter(u => u.full_name).map(u => ({ name: u.full_name, role: u.role })),
    note: '建名單或改負責業務時，owner 請用 team 裡的名字'
  };
}

async function searchLeads({ db, url }) {
  const q = (url.searchParams.get('q') || '').trim();
  if (!q) throw new HttpError(400, '請提供 q（公司名、統編、聯絡人姓名或電話）');
  const pat = encodeURIComponent('*' + q.replace(/[*,()]/g, ' ').trim() + '*');
  const [L, byLead, byContact] = await Promise.all([
    lookups(db),
    db.get(`leads?select=id,name,tax_id,stage_id,user_id,user_name,next_contact_date,created_at,updated_at,arrived_at,watch,watch_note&or=(name.ilike.${pat},company.ilike.${pat},tax_id.ilike.${pat})&limit=10`),
    db.get(`contacts?select=name,role,lead_id&or=(name.ilike.${pat},phone.ilike.${pat},email.ilike.${pat})&limit=10`)
  ]);
  const ids = new Set(byLead.map(l => l.id));
  const extra = byContact.map(c => c.lead_id).filter(id => id && !ids.has(id));
  let more = [];
  if (extra.length) more = await db.get(`leads?select=id,name,tax_id,stage_id,user_id,user_name,next_contact_date,created_at,updated_at,arrived_at,watch,watch_note&id=in.(${[...new Set(extra)].join(',')})`);
  const results = [...byLead, ...more].map(l => {
    const o = withLink(leadSummary(l, L), url.origin);
    const cs = byContact.filter(c => c.lead_id === l.id);
    if (cs.length) o.matched_contacts = cs.map(c => c.name + (c.role ? `（${c.role}）` : ''));
    return o;
  });
  return { query: q, count: results.length, results, hint: results.length ? undefined : '查無資料。可以換關鍵字（簡稱、統編、聯絡人），或確認後用 createLead 新增。' };
}

async function getLead({ db, url }, id) {
  const [L, l, contacts, acts, srcs] = await Promise.all([
    lookups(db), loadLead({ db }, id),
    db.get(`contacts?lead_id=eq.${id}&select=id,name,role,phone,email,line_id`),
    db.get(`activities?lead_id=eq.${id}&select=type,content,created_at,user_id,contact_id&order=created_at.desc&limit=15`),
    db.get('sources?select=id,name')
  ]);
  const extra = { source: srcs.find(x => x.id === l.source_id)?.name || '未填（請問使用者後用 set_source 補）' };
  for (const k of ['product_type', 'amount', 'need_types', 'lost_reason', 'watch_note']) if (l[k] != null && l[k] !== '') extra[k] = l[k];
  return {
    ...withLink(leadSummary(l, L), url.origin), ...extra,
    contacts: contacts.map(c => ({ contact_id: String(c.id), name: c.name, title: c.role || null, phone: c.phone || null, email: c.email || null, line: c.line_id || null })),
    recent_activities: acts.map(a => ({
      when: toTW(a.created_at), type: ACTIVITY_TYPES[a.type] || a.type, by: L.userName(a.user_id),
      contact: contacts.find(c => c.id === a.contact_id)?.name || null, content: a.content
    }))
  };
}

async function addActivity({ db, me, url }, leadId, b) {
  const lead = await loadLead({ db }, leadId);
  const content = String(b.content || '').trim();
  if (!content) throw new HttpError(400, 'content 不能空白');
  const type = ACTIVITY_TYPES[b.type] ? b.type : 'visit';
  let contactId = null, contactNote = '';
  if (b.contact_name) {
    const cs = await db.get(`contacts?lead_id=eq.${leadId}&select=id,name`);
    const hit = cs.find(c => c.name === b.contact_name) || cs.find(c => c.name.includes(b.contact_name) || b.contact_name.includes(c.name));
    if (hit) contactId = hit.id; else contactNote = `（聯絡人「${b.contact_name}」不在這家的聯絡人名單中，已寫在內容裡，沒有連結）`;
  }
  const createdAt = twToISO(b.occurred_at);
  const act = await db.insert('activities', { type, content: content + AI_TAG, lead_id: leadId, contact_id: contactId, user_id: me.id, created_at: createdAt });

  // 下次聯絡日：跟 CRM 畫面的邏輯一樣
  const today = todayTW();
  const cur = lead.next_contact_date || '';
  let nx = cur;
  if (b.next_contact_date === 'none' || b.next_contact_date === null) nx = '';
  else if (isDate(b.next_contact_date)) nx = b.next_contact_date;
  else if (b.next_contact_date) throw new HttpError(400, 'next_contact_date 要是 YYYY-MM-DD 或 none');
  else if (cur && cur <= today) nx = ''; // 原本到期／逾期，這次聯絡過了 → 清掉
  const upd = { updated_at: new Date().toISOString() };
  if (nx !== cur) upd.next_contact_date = nx || null;
  await db.update('leads', `id=eq.${leadId}`, upd);
  return {
    ok: true, lead: lead.name, activity_id: act?.id, type: ACTIVITY_TYPES[type], when: toTW(createdAt),
    next_contact_date: nx || null, next_contact_changed: nx !== cur, note: contactNote || undefined,
    crm_link: url.origin + '/#lead=' + leadId
  };
}

async function setNextContact({ db, url }, leadId, b) {
  const lead = await loadLead({ db }, leadId);
  const d = b.date === 'none' || b.date === null ? null : b.date;
  if (d !== null && !isDate(d)) throw new HttpError(400, 'date 要是 YYYY-MM-DD 或 none');
  await db.update('leads', `id=eq.${leadId}`, { next_contact_date: d, updated_at: new Date().toISOString() });
  return { ok: true, lead: lead.name, previous: lead.next_contact_date || null, next_contact_date: d, crm_link: url.origin + '/#lead=' + leadId };
}

async function setStage({ db, url }, leadId, b) {
  const [L, lead] = await Promise.all([lookups(db), loadLead({ db }, leadId)]);
  const st = L.stageByName(b.stage);
  if (!st) throw new HttpError(400, `沒有「${b.stage}」這個階段。可用：${L.stages.map(s => s.name).join('、')}`);
  if (BLOCKED_STAGES.includes(st.name)) throw new HttpError(400, `「${st.name}」需要在 CRM 裡操作（要填結案原因或轉成客戶），請點連結處理：${url.origin}/#lead=${leadId}`);
  const prev = L.stageName(lead.stage_id);
  const patch = { stage_id: st.id, updated_at: new Date().toISOString() };
  if (st.name === '等待' || st.name === '暫停') {
    const d = String(b.next_contact_date || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new HttpError(400, '進「等待」一定要給下次聯絡日 next_contact_date（YYYY-MM-DD），請先問使用者什麼時候再聯絡');
    patch.next_contact_date = d;
  }
  if (st.name === '約Demo' && b.demo_date !== undefined && b.demo_date !== null && b.demo_date !== '') {
    if (!isDate(b.demo_date)) throw new HttpError(400, 'demo_date 要是 YYYY-MM-DD；客戶還沒給日期就不要帶');
    patch.demo_at = b.demo_date; patch.next_contact_date = b.demo_date;
  }
  await db.update('leads', `id=eq.${leadId}`, patch);
  return { ok: true, lead: lead.name, from: prev, to: st.name, next_contact_date: patch.next_contact_date || undefined, demo_date: patch.demo_at || undefined,
    hint: st.name === '約Demo' && !patch.demo_at ? 'Demo 還沒排日期；客戶給日期後用 set_demo_date 補（待排超過 3 個工作天會列入要關注）' : undefined, crm_link: url.origin + '/#lead=' + leadId };
}

async function setDemoDate({ db, url }, leadId, b) {
  const lead = await loadLead({ db }, leadId);
  const d = b.date === 'none' || b.date === null ? null : b.date;
  if (d !== null && !isDate(d)) throw new HttpError(400, 'date 要是 YYYY-MM-DD 或 none');
  const patch = { demo_at: d, updated_at: new Date().toISOString() };
  if (d && d >= todayTW()) patch.next_contact_date = d;
  await db.update('leads', `id=eq.${leadId}`, patch);
  return { ok: true, lead: lead.name, previous: lead.demo_at || null, demo_date: d, next_contact_date: patch.next_contact_date || lead.next_contact_date || null, crm_link: url.origin + '/#lead=' + leadId };
}

// 名單進來的時間：ISO、或台北時間「YYYY-MM-DD HH:mm」「YYYY-MM-DD」
function parseArrived(v) {
  if (v == null || v === '') return null;
  let s = String(v).trim().replace(/\//g, '-');
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) s += ' 09:00';
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{1,2}:\d{2}(:\d{2})?$/.test(s)) s = s.replace(' ', 'T') + (s.length <= 16 ? ':00' : '') + '+08:00';
  const t = Date.parse(s);
  if (isNaN(t)) throw new HttpError(400, 'arrived_at 格式看不懂，請用「YYYY-MM-DD HH:mm」（台北時間）');
  if (t > Date.now() + 5 * 60e3) throw new HttpError(400, 'arrived_at 不能是未來時間');
  return new Date(t).toISOString();
}
async function resolveSource(db, raw) {
  const srcs = await db.get('sources?select=id,name');
  const k = String(raw || '').trim().toLowerCase();
  const al = { '陌開': '業務陌開', '電話': '業務陌開', '陌生開發': '業務陌開', 'facebook': 'FB', 'fb': 'FB', 'meta': 'FB', '臉書': 'FB', 'ig': 'FB', 'instagram': 'FB', 'google': 'Google', '谷歌': 'Google', '網站': '官網', '官方網站': '官網', 'email': '行銷信', 'e-mail': '行銷信', '開發信': '行銷信' };
  const hit = k && (srcs.find(x => x.name.toLowerCase() === k) || srcs.find(x => x.name === al[k]) || srcs.find(x => x.name.toLowerCase().includes(k) || k.includes(x.name.toLowerCase())));
  if (!hit) throw new HttpError(400, `來源「${raw}」不在清單：${srcs.map(x => x.name).join('、')}`);
  return hit;
}
async function setSource({ db, url }, leadId, b) {
  const l = await loadLead({ db }, leadId);
  const src = await resolveSource(db, b.source);
  await db.update('leads', `id=eq.${leadId}`, { source_id: src.id, updated_at: new Date().toISOString() });
  return { ok: true, lead: l.name, source: src.name, crm_link: url.origin + '/#lead=' + leadId };
}
async function createLead(ctx, b) {
  const { db, me, url } = ctx;
  const name = String(b.name || '').trim();
  if (!name) throw new HttpError(400, 'name（公司名稱）必填');
  const tax = b.tax_id ? String(b.tax_id).trim() : null;
  if (tax && !/^\d{8}$/.test(tax)) throw new HttpError(400, '統一編號須為 8 碼數字');
  const L = await lookups(db);
  if (tax) {
    const dup = await db.get(`leads?tax_id=eq.${tax}&select=id,name`);
    if (dup.length) return { ok: false, duplicate: true, message: `統編 ${tax} 已存在於「${dup[0].name}」，沒有新增。`, existing: withLink({ id: dup[0].id, name: dup[0].name }, url.origin) };
  }
  if (!b.confirm_not_duplicate) {
    const core = name.replace(/(股份)?有限公司|企業社|工作室|商行|實業|國際/g, '').trim() || name;
    const sim = await db.get(`leads?name=ilike.${encodeURIComponent('*' + core + '*')}&select=id,name,user_name&limit=5`);
    if (sim.length) return { ok: false, possible_duplicates: sim.map(s => withLink({ id: s.id, name: s.name, owner: s.user_name }, url.origin)), message: '有名稱相近的名單，請跟使用者確認是不是同一家；確定是新的再帶 confirm_not_duplicate=true 重送。' };
  }
  const owner = b.owner ? resolveOwner(L, b.owner) : { id: me.id, full_name: me.name };
  let stage = (b.stage && L.stageByName(b.stage)) || L.stages[0];
  if (BLOCKED_STAGES.includes(stage.name)) throw new HttpError(400, `新名單不能直接放在「${stage.name}」`);
  // 指派給別人、又沒指定階段 → 直接放「已分配」
  if (!b.stage && owner.id !== me.id && L.stageByName('已分配')) stage = L.stageByName('已分配');
  const source_id = b.source ? (await resolveSource(db, b.source)).id : null;
  const industry = (b.industry && indNorm(b.industry).industry) || industryGuess(name) || null;
  const star = starOk(ctx, b.star);
  const arrived = parseArrived(b.arrived_at) || new Date().toISOString();
  const lead = await db.insert('leads', {
    name, tax_id: tax, arrived_at: arrived, stage_id: stage.id, product_type: b.product_type || null, source_id, industry,
    ...(star ? { watch: true, watch_at: new Date().toISOString(), watch_by: me.id, watch_note: String(b.star_note || '').trim() || null } : {}),
    user_id: owner.id, user_name: owner.full_name, created_at: new Date().toISOString(), updated_at: new Date().toISOString()
  });
  if (b.contact_name) await db.insert('contacts', {
    name: b.contact_name, role: b.contact_title || null, phone: b.contact_phone || null, email: b.contact_email || null,
    lead_id: lead.id, user_id: me.id, created_at: new Date().toISOString()
  });
  const link = url.origin + '/#lead=' + lead.id;
  const discord = await notifyDiscord(ctx, {
    title: `${star ? '★ ' : ''}📌 新名單 → ${owner.full_name}`, url: link,
    description: [`**${name}**`, star ? `★ 主管關注${b.star_note ? '：' + String(b.star_note).slice(0, 200) : ''}` : '', contactLine({ name: b.contact_name, role: b.contact_title, phone: b.contact_phone, email: b.contact_email }), b.note ? String(b.note).slice(0, 300) : '', `建立：${me.name}${ctx.via === 'ai' ? '（AI 助理）' : ''}`].filter(Boolean).join('\n')
  });
  if (b.note) await db.insert('activities', { type: 'note', content: String(b.note) + (ctx.via === 'ai' ? AI_TAG : ''), lead_id: lead.id, user_id: me.id, created_at: new Date().toISOString() });
  if (star) await db.insert('activities', { type: 'note', content: '★ 主管關注' + (b.star_note ? '：' + String(b.star_note).trim() : '') + (ctx.via === 'ai' ? AI_TAG : ''), lead_id: lead.id, user_id: me.id, created_at: new Date().toISOString() });
  return { ok: true, created: withLink({ id: lead.id, name, stage: stage.name, owner: owner.full_name, industry, source: b.source || null, starred: star || undefined }, url.origin), discord, ...(source_id ? {} : { warning: '沒有填來源，週會的來源統計會算在「未填來源」' }) };
}

// 改負責業務：管理員可改任何名單；業務只能處理「沒人負責」或「自己的」名單
async function setOwner(ctx, leadId, b) {
  const { db, me, url } = ctx;
  const [L, lead] = await Promise.all([lookups(db), loadLead({ db }, leadId)]);
  const unassign = b.owner === null || b.owner === '' || b.owner === 'none' || b.owner === '未指派';
  const to = unassign ? null : resolveOwner(L, b.owner);
  if (me.role !== 'admin' && lead.user_id && lead.user_id !== me.id)
    throw new HttpError(403, `這家目前是 ${lead.user_name || '其他同事'} 負責，只有管理員或負責業務本人能改`);
  const fromName = lead.user_name || L.userName(lead.user_id) || '未指派';
  const star = starOk(ctx, b.star);
  if ((to?.id || null) === (lead.user_id || null)) {
    if (star && !lead.watch) return { ok: true, unchanged: true, lead: lead.name, owner: fromName, star: await setStar(ctx, leadId, { on: true, note: b.star_note }) };
    return { ok: true, unchanged: true, lead: lead.name, owner: fromName };
  }
  const upd = { user_id: to?.id || null, user_name: to?.full_name || null, updated_at: new Date().toISOString() };
  if (star) Object.assign(upd, { watch: true, watch_at: new Date().toISOString(), watch_by: me.id, watch_note: String(b.star_note || '').trim() || lead.watch_note || null });
  const cur = L.stageName(lead.stage_id);
  if (to && cur === '新名單' && L.stageByName('已分配')) upd.stage_id = L.stageByName('已分配').id;
  await db.update('leads', `id=eq.${leadId}`, upd);
  const toName = to?.full_name || '未指派';
  const why = String(b.note || '').trim();
  const starLine = star ? '★ 主管關注' + (b.star_note ? '：' + String(b.star_note).trim() : '') : '';
  await db.insert('activities', { type: 'note', content: `負責業務：${fromName} → ${toName}` + (why ? `\n${why}` : '') + (starLine ? `\n${starLine}` : '') + (ctx.via === 'ai' ? AI_TAG : ''), lead_id: leadId, user_id: me.id, created_at: new Date().toISOString() });
  const link = url.origin + '/#lead=' + leadId;
  const discord = to ? await notifyDiscord(ctx, {
    title: `${(star || lead.watch) ? '★ ' : ''}🔁 名單轉給 ${toName}`, url: link,
    description: [`**${lead.name}**`, `${fromName} → ${toName}`, why.slice(0, 300), (star || lead.watch) ? '★ 主管關注' + ((b.star_note || lead.watch_note) ? '：' + String(b.star_note || lead.watch_note).slice(0, 200) : '') : '', `操作：${me.name}${ctx.via === 'ai' ? '（AI 助理）' : ''}`].filter(Boolean).join('\n')
  }) : 'skipped';
  return { ok: true, lead: lead.name, from: fromName, to: toName, stage: upd.stage_id ? '已分配' : cur, starred: (star || lead.watch) || undefined, discord, crm_link: link };
}

// ★ 主管關注：只有管理員能標；標了會在紀錄留一筆、通知 Discord，讓業務知道這家主管會看
function starOk(ctx, v) {
  if (v !== true && v !== 'true') return false;
  if (ctx.me.role !== 'admin') throw new HttpError(403, '只有主管能標記「主管關注」');
  return true;
}
async function setStar(ctx, leadId, b) {
  const { db, me, url } = ctx;
  if (me.role !== 'admin') throw new HttpError(403, '只有主管能標記「主管關注」');
  const lead = await loadLead({ db }, leadId);
  const on = !(b.on === false || b.on === 'false');
  const note = String(b.note || '').trim();
  if (!!lead.watch === on && (!on || !note || note === lead.watch_note)) return { ok: true, unchanged: true, lead: lead.name, starred: on };
  await db.update('leads', `id=eq.${leadId}`, on ? { watch: true, watch_at: new Date().toISOString(), watch_by: me.id, watch_note: note || lead.watch_note || null } : { watch: false, watch_note: null });
  await db.insert('activities', { type: 'note', content: (on ? '★ 主管關注' + (note ? '：' + note : '') : '取消主管關注') + (ctx.via === 'ai' ? AI_TAG : ''), lead_id: leadId, user_id: me.id, created_at: new Date().toISOString() });
  const link = url.origin + '/#lead=' + leadId;
  // 單獨標記不發 Discord；只有分派時一起標才會在分派通知裡註明
  return { ok: true, lead: lead.name, owner: lead.user_name || null, starred: on, note: note || null, crm_link: link };
}

// ───────── 產品開發看板（給 Frank／Jack／AI 讀寫） ─────────
const DEV_STATUS = ['待排', '下一個', '開發中', '測試站', '已上線', '暫緩'];
const DEV_KINDS = ['新功能', '優化', 'Bug', '客製', '內部'];
const devView = (it, i) => ({ id: it.id, order: i + 1, title: it.title, status: it.status, kind: it.kind, client: it.client, area: it.area, detail: it.detail, source: it.source, source_date: it.source_date, link: it.link, release: it.release, since: String(it.status_at || '').slice(0, 10), days_in_status: it.status_at ? Math.floor((Date.now() - new Date(it.status_at).getTime()) / 864e5) : null });
async function listDev(ctx) {
  const { db, url } = ctx;
  const q = url.searchParams;
  const want = (q.get('status') || '').split(',').map(s => s.trim()).filter(Boolean);
  const kw = (q.get('q') || '').trim().toLowerCase();
  const rows = await db.get('dev_items?select=*&order=rank.asc');
  const by = {};
  for (const st of DEV_STATUS) {
    let arr = rows.filter(r => r.status === st);
    if (st === '已上線') arr.sort((a, b) => String(b.status_at).localeCompare(String(a.status_at)));
    by[st] = arr.map(devView);
  }
  let out = {};
  const sts = want.length ? want : ['開發中', '測試站', '下一個', '待排'];
  for (const st of sts) if (by[st]) out[st] = kw ? by[st].filter(r => (r.title + ' ' + (r.client || '') + ' ' + (r.detail || '')).toLowerCase().includes(kw)) : by[st];
  if (!want.length) out['最近上線'] = by['已上線'].filter(r => r.days_in_status != null && r.days_in_status <= 14);
  return { counts: Object.fromEntries(DEV_STATUS.map(s => [s, by[s].length])), limits: { '下一個': 5, '開發中': 2 }, items: out, board_link: url.origin + '/#/devboard' };
}
async function saveDev(ctx, b) {
  const { db, url } = ctx;
  const row = {};
  for (const k of ['title', 'detail', 'client', 'area', 'source', 'source_date', 'link', 'release']) if (b[k] !== undefined) row[k] = b[k] === '' ? null : String(b[k]);
  if (b.kind !== undefined) { if (!DEV_KINDS.includes(b.kind)) throw new HttpError(400, 'kind 只能是：' + DEV_KINDS.join('、')); row.kind = b.kind; }
  if (b.status !== undefined && !DEV_STATUS.includes(b.status)) throw new HttpError(400, 'status 只能是：' + DEV_STATUS.join('、'));
  const id = b.id && /^[0-9a-f-]{36}$/.test(b.id) ? b.id : null;
  const cur = id ? (await db.get(`dev_items?id=eq.${id}&select=*`))?.[0] : null;
  if (id && !cur) throw new HttpError(404, '找不到這個開發項目');
  if (!id && !row.title) throw new HttpError(400, '新增要有 title');
  const status = b.status || cur?.status || '待排';
  row.status = status;
  // 換欄或新增：預設排該欄最後；position=1 代表放最上面
  if (!cur || cur.status !== status || b.position) {
    const col = (await db.get(`dev_items?status=eq.${encodeURIComponent(status)}&select=id,rank&order=rank.asc`)).filter(r => r.id !== id);
    const pos = Math.max(1, Math.min(parseInt(b.position, 10) || col.length + 1, col.length + 1));
    const prev = col[pos - 2], next = col[pos - 1];
    row.rank = !prev && !next ? 1000 : !prev ? next.rank - 1000 : !next ? prev.rank + 1000 : (prev.rank + next.rank) / 2;
  }
  const saved = cur ? (await db.update('dev_items', `id=eq.${id}`, row))?.[0] : await db.insert('dev_items', row);
  if (!saved) throw new HttpError(403, '沒有存到（權限不足）');
  return { ok: true, created: !cur, item: devView(saved, 0), board_link: url.origin + '/#/devboard' };
}

// ───────── 成交後：導入階段 ─────────
const ONB_STAGES = ['啟動會議', '填資料', '系統教學', '內部建置', '小量試用', '上線推廣', '維運狀態'];
const onbView = a => a ? {
  stage: a.onboarding_stage || '未設定',
  days_in_stage: a.onboarding_updated_at ? Math.floor((Date.now() - new Date(a.onboarding_updated_at).getTime()) / 864e5) : null,
  go_live_date: a.go_live_date || null
} : null;
async function setOnboarding(ctx, leadId, b) {
  const { db, me, url } = ctx;
  const lead = await loadLead({ db }, leadId);
  const acc = await accountForLead(db, leadId);
  if (!acc) throw new HttpError(400, '這家還不是成交客戶，沒有導入階段');
  const st = String(b.stage || '').trim();
  if (!ONB_STAGES.includes(st)) throw new HttpError(400, '導入階段只能是：' + ONB_STAGES.join('、'));
  if (b.go_live_date && !isDate(b.go_live_date)) throw new HttpError(400, 'go_live_date 要是 YYYY-MM-DD');
  const prev = acc.onboarding_stage || '未設定';
  const upd = { onboarding_stage: st, onboarding_updated_at: new Date().toISOString() };
  if (b.go_live_date) upd.go_live_date = b.go_live_date;
  else if (ONB_STAGES.indexOf(st) >= ONB_STAGES.indexOf('上線推廣') && !acc.go_live_date) upd.go_live_date = todayTW();
  const r = await db.update('accounts', `id=eq.${acc.id}`, upd);
  if (!r || !r.length) throw new HttpError(403, '只有管理員或負責業務能改導入階段');
  if (prev !== st) await db.insert('activities', { type: 'note', content: `導入階段：${prev} → ${st}` + (ctx.via === 'ai' ? AI_TAG : ''), lead_id: leadId, user_id: me.id, created_at: new Date().toISOString() });
  return { ok: true, lead: lead.name, from: prev, to: st, go_live_date: upd.go_live_date || acc.go_live_date || null, crm_link: url.origin + '/#lead=' + leadId };
}

// CRM 畫面新增名單（指派給別人）時發通知
async function announceLead(ctx, leadId) {
  const { db, me, url } = ctx;
  const lead = await loadLead({ db }, leadId);
  const c = (await db.get(`contacts?lead_id=eq.${leadId}&select=name,role,phone,email&limit=1`))?.[0];
  const discord = await notifyDiscord(ctx, {
    title: `📌 新名單 → ${lead.user_name || '未指派'}`, url: url.origin + '/#lead=' + leadId,
    description: [`**${lead.name}**`, contactLine(c), `建立：${me.name}`].filter(Boolean).join('\n')
  });
  return { ok: true, discord };
}

// ───────── 成交回簽檔（Supabase Storage：deal-files/<成交單id>/...）─────────
const FILE_MAX = 20 * 1024 * 1024;
const FILE_KINDS = ['回簽報價單', '合約', '發票', '其他'];
const extOf = (name, mime) => {
  const m = String(name || '').match(/\.([A-Za-z0-9]{1,6})$/);
  if (m) return m[1].toLowerCase();
  return ({ 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/webp': 'webp' })[mime] || 'bin';
};
async function pickDeal(db, leadId, dealId) {
  const acc = await accountForLead(db, leadId);
  if (!acc) throw new HttpError(400, '這家還沒有成交單，請先建立成交單（record_deal）再附檔');
  const cts = await db.get(`contracts?account_id=eq.${acc.id}&select=id,name,signed_date,amount&order=signed_date.desc.nullslast`);
  if (!cts.length) throw new HttpError(400, '這家還沒有成交單，請先建立成交單（record_deal）再附檔');
  if (dealId) { const c = cts.find(x => x.id === dealId); if (!c) throw new HttpError(400, 'deal_id 不屬於這家公司'); return { acc, ct: c, all: cts }; }
  return { acc, ct: cts[0], all: cts };
}
async function attachFile(ctx, leadId, b) {
  const { db, me, url, env, tk } = ctx;
  const lead = await loadLead({ db }, leadId);
  // MCP（ChatGPT 外掛）：file = { download_url, file_name, mime_type }；GPT Actions：openaiFileIdRefs = [{ name, download_link, mime_type }]
  const refs = [];
  if (b.file && b.file.download_url) refs.push({ url: b.file.download_url, name: b.file.file_name, mime: b.file.mime_type });
  for (const f of (Array.isArray(b.files) ? b.files : [])) if (f && f.download_url) refs.push({ url: f.download_url, name: f.file_name, mime: f.mime_type });
  for (const f of (Array.isArray(b.openaiFileIdRefs) ? b.openaiFileIdRefs : [])) if (f && (f.download_link || f.download_url)) refs.push({ url: f.download_link || f.download_url, name: f.name, mime: f.mime_type });
  if (!refs.length) throw new HttpError(400, '沒有收到檔案，請請使用者把回簽檔（PDF 或照片）直接傳到對話裡');
  const { ct, all } = await pickDeal(db, leadId, b.deal_id);
  const kind = FILE_KINDS.includes(b.kind) ? b.kind : '回簽報價單';
  const saved = [];
  for (const r of refs.slice(0, 5)) {
    if (!/^https:\/\//.test(r.url)) throw new HttpError(400, '檔案連結不正確');
    const fr = await fetch(r.url);
    if (!fr.ok) throw new HttpError(400, '讀不到檔案（連結可能過期），請使用者重新上傳一次');
    const buf = await fr.arrayBuffer();
    if (buf.byteLength > FILE_MAX) throw new HttpError(400, `檔案超過 20MB（${(buf.byteLength / 1048576).toFixed(1)}MB）`);
    const mime = r.mime || fr.headers.get('content-type') || 'application/octet-stream';
    const name = String(r.name || `${lead.name}-${kind}.${extOf('', mime)}`).slice(0, 120);
    const path = `${ct.id}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${extOf(name, mime)}`;
    const up = await fetch(`${env.SUPABASE_URL}/storage/v1/object/deal-files/${path}`, {
      method: 'POST', headers: { apikey: env.SUPABASE_KEY, Authorization: 'Bearer ' + tk, 'Content-Type': mime, 'x-upsert': 'false' }, body: buf
    });
    if (!up.ok) throw new HttpError(400, '檔案存檔失敗：' + (await up.text()).slice(0, 200));
    const row = await db.insert('deal_files', {
      contract_id: ct.id, lead_id: leadId, kind, file_name: name, path, mime, size: buf.byteLength,
      uploaded_by: me.id, uploaded_by_name: me.name, source: ctx.via === 'ai' ? 'ai' : 'crm'
    });
    saved.push({ id: row?.id, file_name: name, size_kb: Math.round(buf.byteLength / 1024) });
  }
  return {
    ok: true, lead: lead.name, deal: ct.name, deal_signed_date: ct.signed_date, kind, saved,
    note: all.length > 1 && !b.deal_id ? `這家有 ${all.length} 張成交單，已歸到最新一張「${ct.name}」；要放別張請帶 deal_id` : undefined,
    crm_link: url.origin + '/#lead=' + leadId
  };
}
async function listFiles({ db, url }, leadId) {
  const lead = await loadLead({ db }, leadId);
  const rows = await db.get(`deal_files?lead_id=eq.${leadId}&select=id,contract_id,kind,file_name,size,uploaded_by_name,created_at&order=created_at.desc`);
  return { lead: lead.name, count: rows.length, files: rows.map(f => ({ ...f, created_at: toTW(f.created_at) })), crm_link: url.origin + '/#lead=' + leadId };
}

// 我的待聯絡（主管可指定業務或看全部）
async function followups({ db, me, url }) {
  const L = await lookups(db);
  const days = Math.min(Math.max(parseInt(url.searchParams.get('days') || '0', 10) || 0, 0), 30);
  const today = todayTW(), until = addDays(today, days);
  let filter = '';
  const who = url.searchParams.get('owner');
  if (me.role !== 'admin' || !who) filter = `&user_id=eq.${me.id}`;
  else if (who !== 'all') { const u = L.userByName(who); if (!u) throw new HttpError(400, `找不到業務「${who}」`); filter = `&user_id=eq.${u.id}`; }
  const rows = await db.get(`leads?select=id,name,tax_id,stage_id,user_id,user_name,next_contact_date,updated_at,created_at&next_contact_date=lte.${until}${filter}&order=next_contact_date&limit=200`);
  const items = rows.filter(l => !INACTIVE_STAGES.includes(L.stageName(l.stage_id))).map(l => ({
    ...withLink(leadSummary(l, L), url.origin),
    status: l.next_contact_date < today ? `逾期 ${Math.round((new Date(today) - new Date(l.next_contact_date)) / 864e5)} 天` : l.next_contact_date === today ? '今天' : '即將到期'
  }));
  return { today, through: until, count: items.length, overdue: items.filter(i => i.status.startsWith('逾期')).length, items };
}

// 活動報表：期間內誰做了什麼（業務只看得到自己）
async function activityReport({ db, me, url }) {
  const L = await lookups(db);
  const today = todayTW();
  const from = isDate(url.searchParams.get('from')) ? url.searchParams.get('from') : addDays(today, -6);
  const to = isDate(url.searchParams.get('to')) ? url.searchParams.get('to') : today;
  let userFilter = '';
  const who = url.searchParams.get('owner');
  if (me.role !== 'admin') userFilter = `&user_id=eq.${me.id}`;
  else if (who && who !== 'all') { const u = L.userByName(who); if (!u) throw new HttpError(400, `找不到業務「${who}」`); userFilter = `&user_id=eq.${u.id}`; }
  const fromISO = new Date(from + 'T00:00:00+08:00').toISOString(), toISO = new Date(addDays(to, 1) + 'T00:00:00+08:00').toISOString();
  const acts = await db.get(`activities?select=type,content,created_at,user_id,lead_id&created_at=gte.${fromISO}&created_at=lt.${toISO}${userFilter}&order=created_at.desc&limit=500`);
  const leadIds = [...new Set(acts.map(a => a.lead_id).filter(Boolean))];
  const leads = leadIds.length ? await db.get(`leads?select=id,name,stage_id,next_contact_date&id=in.(${leadIds.join(',')})`) : [];
  const lead = id => leads.find(l => l.id === id);
  const byUser = {};
  for (const a of acts) {
    const n = L.userName(a.user_id) || '未知';
    const u = byUser[n] ||= { activities: 0, by_type: {}, companies: new Set() };
    u.activities++; u.by_type[ACTIVITY_TYPES[a.type] || a.type] = (u.by_type[ACTIVITY_TYPES[a.type] || a.type] || 0) + 1;
    if (a.lead_id) u.companies.add(lead(a.lead_id)?.name || a.lead_id);
  }
  return {
    period: `${from} ~ ${to}`, scope: me.role === 'admin' ? (who && who !== 'all' ? who : '全隊') : me.name,
    total_activities: acts.length, truncated: acts.length === 500,
    by_salesperson: Object.fromEntries(Object.entries(byUser).map(([k, v]) => [k, { activities: v.activities, by_type: v.by_type, companies_touched: v.companies.size, companies: [...v.companies] }])),
    activities: acts.slice(0, 200).map(a => ({
      when: toTW(a.created_at), by: L.userName(a.user_id), company: lead(a.lead_id)?.name || null,
      current_stage: L.stageName(lead(a.lead_id)?.stage_id), type: ACTIVITY_TYPES[a.type] || a.type,
      content: (a.content || '').replace(AI_TAG, '').slice(0, 300)
    }))
  };
}

// 需要關注：逾期未追 + 太久沒動的案子
async function attentionReport({ db, me, url }) {
  const L = await lookups(db);
  const stale = Math.min(Math.max(parseInt(url.searchParams.get('stale_days') || '30', 10) || 30, 7), 180);
  const today = todayTW();
  let filter = '';
  const who = url.searchParams.get('owner');
  if (me.role !== 'admin') filter = `&user_id=eq.${me.id}`;
  else if (who && who !== 'all') { const u = L.userByName(who); if (!u) throw new HttpError(400, `找不到業務「${who}」`); filter = `&user_id=eq.${u.id}`; }
  const staleISO = new Date(addDays(today, -stale) + 'T00:00:00+08:00').toISOString();
  const [overdue, idle] = await Promise.all([
    db.get(`leads?select=id,name,stage_id,user_id,user_name,next_contact_date,updated_at,created_at&next_contact_date=lt.${today}${filter}&order=next_contact_date&limit=200`),
    db.get(`leads?select=id,name,stage_id,user_id,user_name,next_contact_date,updated_at,created_at&updated_at=lt.${staleISO}${filter}&order=updated_at&limit=200`)
  ]);
  const active = l => !INACTIVE_STAGES.includes(L.stageName(l.stage_id)) && L.stageName(l.stage_id) !== '新名單';
  const byStage = {};
  for (const l of idle.filter(active)) (byStage[L.stageName(l.stage_id)] ||= []).push(l);
  return {
    today, scope: me.role === 'admin' ? (who && who !== 'all' ? who : '全隊') : me.name,
    overdue_followups: overdue.filter(l => !INACTIVE_STAGES.includes(L.stageName(l.stage_id))).map(l => ({ ...withLink(leadSummary(l, L), url.origin), days_overdue: Math.round((new Date(today) - new Date(l.next_contact_date)) / 864e5) })),
    stale_deals: { no_update_for_days: stale, by_stage: Object.fromEntries(Object.entries(byStage).map(([s, ls]) => [s, ls.map(l => withLink(leadSummary(l, L), url.origin))])) }
  };
}

// ───────────────────────── 成交單／收款 ─────────────────────────
const DEAL_CATS = ['主約', '加購專案', '客製案件', '續約', '其他'];
const num = v => { if (v === null || v === undefined || v === '') return null; const n = parseFloat(String(v).replace(/[^\d.-]/g, '')); return isNaN(n) ? null : n; };
const ctItems = c => (Array.isArray(c.items) && c.items.length) ? c.items : [{ name: c.name || '成交', amount: c.amount || 0 }];
const ctInst = c => (Array.isArray(c.installments) && c.installments.length) ? c.installments : [{ label: '全額', amount: c.amount || 0, due_date: c.signed_date, paid_date: null }];
const paidAmt = p => p.paid_date ? (p.paid_amount != null ? Number(p.paid_amount) || 0 : Number(p.amount) || 0) : 0;
function ctMonthly(c) {
  if (c.monthly_fee != null && c.monthly_fee !== '') return Number(c.monthly_fee) || 0;
  const mt = String(c.plan_content || '').match(/月費[：:]\s*(?:NT)?\$?\s*([\d,]+)/);
  return mt ? (parseInt(mt[1].replace(/,/g, ''), 10) || 0) : 0;
}
function finSummary(contracts) {
  const today = todayTW();
  let total = 0, paid = 0, monthly = 0, next = null, start = '', end = '';
  for (const c of contracts) {
    total += Number(c.amount) || ctItems(c).reduce((s, it) => s + (Number(it.amount) || 0), 0);
    for (const p of ctInst(c)) {
      paid += paidAmt(p);
      if (!p.paid_date && (!next || String(p.due_date || '') < String(next.due_date || ''))) next = { amount: Number(p.amount) || 0, due_date: p.due_date || null, label: p.label || '', overdue: !!(p.due_date && p.due_date < today) };
    }
    if (!c.end_date || c.end_date >= today) {
      monthly += ctMonthly(c);
      if (c.start_date && (!start || c.start_date < start)) start = c.start_date;
      if (c.end_date && (!end || c.end_date > end)) end = c.end_date;
    }
  }
  const ends = contracts.filter(c => c.end_date).sort((x, y) => x.end_date.localeCompare(y.end_date));
  const nr = ends.find(c => c.end_date >= today) || ends[ends.length - 1];
  const next_renewal = nr ? { date: nr.end_date, days_left: Math.round((new Date(nr.end_date) - new Date(today)) / 864e5), status: nr.end_date >= today ? '未到期' : '已過期未續約' } : null;
  return { deals: contracts.length, total, paid, unpaid: Math.max(0, total - paid), monthly_fee: monthly, contract_start: start || null, contract_end: end || null, next_renewal, next_payment: next };
}
function dealView(c) {
  const inst = ctInst(c);
  return {
    deal_id: c.id, name: c.name, category: c.deal_category || '主約', signed_date: c.signed_date, start_date: c.start_date, end_date: c.end_date,
    monthly_fee: ctMonthly(c) || null, amount: Number(c.amount) || 0, paid: inst.reduce((s, p) => s + paidAmt(p), 0),
    items: ctItems(c).map(it => ({ name: it.name, amount: it.amount, bonus_type: it.bonus_type })),
    installments: inst.map((p, i) => ({ index: i, label: p.label, amount: p.amount, due_date: p.due_date, paid_date: p.paid_date || null, paid_amount: p.paid_date ? paidAmt(p) : null })),
    plan_content: c.plan_content ? String(c.plan_content).slice(0, 400) : null, note: c.note || null, sales: c.sales_user_name || null
  };
}
// 明細：type = subscription 訂閱/月費、setup 導入建置、addon 加購、custom 客製、gift 贈送
function normItems(list, cat) {
  if (!Array.isArray(list) || !list.length) throw new HttpError(400, 'items 至少要一項（名稱＋未稅折後金額）');
  return list.map((it, i) => {
    const name = String(it.name || '').trim();
    const amount = num(it.amount);
    if (!name) throw new HttpError(400, `第 ${i + 1} 項缺少名稱`);
    if (amount == null || amount < 0) throw new HttpError(400, `「${name}」金額不正確（贈送請填 0）`);
    let bt = it.bonus_type;
    if (!['standard', 'custom', 'renewal', 'none'].includes(bt)) {
      const t = it.type || '';
      bt = amount === 0 || t === 'gift' ? 'none' : t === 'custom' ? 'custom' : (t === 'subscription' && cat === '續約') ? 'renewal' : 'standard';
    }
    return { name, amount, bonus_type: bt };
  });
}
function normInst(list, total, signed, isAdmin, notes) {
  let inst = Array.isArray(list) && list.length ? list : [{ label: '全額', amount: total, due_date: signed }];
  inst = inst.map((p, i) => {
    const o = { label: String(p.label || '').trim() || (inst.length === 1 ? '全額' : `第 ${i + 1} 期`), amount: num(p.amount) ?? 0, due_date: isDate(p.due_date) ? p.due_date : signed, alloc: p.alloc || 'prorata', paid_date: null };
    if (p.paid_date) {
      if (!isAdmin) notes.push(`「${o.label}」的收款需要管理員在 CRM 確認，先記為未收`);
      else if (!isDate(p.paid_date)) throw new HttpError(400, 'paid_date 要是 YYYY-MM-DD');
      else { o.paid_date = p.paid_date; o.paid_amount = num(p.paid_amount) ?? o.amount; o.paid_by = 'ChatGPT 助理'; o.paid_at = new Date().toISOString(); }
    }
    return o;
  });
  const sum = inst.reduce((s, p) => s + p.amount, 0);
  if (Math.abs(sum - total) > 0.5) throw new HttpError(400, `付款期數合計 ${sum} ≠ 明細合計 ${total}，請調整 installments`);
  return inst;
}
async function accountForLead(db, leadId) {
  return (await db.get(`accounts?lead_id=eq.${leadId}&select=*`))?.[0] || null;
}
async function getDeals({ db, url }, leadId) {
  const lead = await loadLead({ db }, leadId);
  const acc = await accountForLead(db, leadId);
  if (!acc) return { lead: lead.name, is_customer: false, message: '這家還不是成交客戶，沒有成交單。可用 record_deal 建立。', crm_link: url.origin + '/#lead=' + leadId };
  const [cts, files] = await Promise.all([
    db.get(`contracts?account_id=eq.${acc.id}&select=*&order=signed_date.desc`),
    db.get(`deal_files?lead_id=eq.${leadId}&select=contract_id,kind,file_name`).catch(() => [])
  ]);
  const deals = cts.map(c => ({ ...dealView(c), files: files.filter(f => f.contract_id === c.id).map(f => `${f.kind}：${f.file_name}`) }));
  return { lead: lead.name, is_customer: true, status: acc.status === 'terminated' ? '終止合作' : '合作中', onboarding: onbView(acc), summary: finSummary(cts), deals, crm_link: url.origin + '/#lead=' + leadId };
}
async function recordDeal({ db, me, url, env: ctxEnv, tk: ctxTk }, leadId, b) {
  const lead = await loadLead({ db }, leadId);
  if (me.role !== 'admin' && lead.user_id && lead.user_id !== me.id) throw new HttpError(403, `這家的負責業務是 ${lead.user_name || '其他同事'}，只有負責業務或管理員能建立成交單`);
  if (!isDate(b.signed_date)) throw new HttpError(400, 'signed_date（簽約日）必填，格式 YYYY-MM-DD');
  for (const k of ['start_date', 'end_date']) if (b[k] && !isDate(b[k])) throw new HttpError(400, `${k} 格式要是 YYYY-MM-DD`);
  const hasFile = !!((b.file && b.file.download_url) || (Array.isArray(b.files) && b.files.some(f => f && f.download_url)) || (Array.isArray(b.openaiFileIdRefs) && b.openaiFileIdRefs.length));
  if (!hasFile) throw new HttpError(400, '成交一定要附客戶簽回的報價單：請使用者把回簽檔（PDF 或照片）傳到對話裡，再用 file 一起帶進 record_deal');
  const quoteNoteId = await matchQuote(db, leadId, b.quote_no);
  if (!quoteNoteId) throw new HttpError(400, b.quote_no
    ? `CRM 裡找不到報價編號 ${b.quote_no}（或已成交）。成交要從 CRM 的報價單轉，請確認編號，或先在 CRM 建立報價：${url.origin}/#lead=${leadId}`
    : `成交要從 CRM 的報價單轉：這家沒有可成交的報價，或有好幾張。請帶 quote_no，或先在 CRM 建立報價：${url.origin}/#lead=${leadId}`);
  // 沒給明細就直接用報價單算：初次簽約／續約／客製案各自對應成交類型與獎金類別
  const q = await quoteDeal(db, quoteNoteId);
  const hadDeals = !!(await accountForLead(db, leadId).then(a => a && db.get(`contracts?account_id=eq.${a.id}&select=id&limit=1`).then(x => x.length)).catch(() => 0));
  const cat = DEAL_CATS.includes(b.category) ? b.category : (q ? (q.kind === 'renewal' ? '續約' : q.kind === 'custom' ? '客製案件' : hadDeals ? '加購專案' : '主約') : '主約');
  const items = Array.isArray(b.items) && b.items.length ? normItems(b.items, cat) : (q && q.items.length ? q.items : normItems(b.items, cat));
  const total = items.reduce((s, it) => s + it.amount, 0);
  const notes = [];
  const inst = normInst(b.installments, total, b.signed_date, me.role === 'admin', notes);
  if (q) { if (!b.plan_name) b.plan_name = q.name; if (b.monthly_fee == null && q.monthly) b.monthly_fee = q.monthly; if (!b.start_date && q.start) b.start_date = q.start; if (!b.end_date && q.end) b.end_date = q.end; }
  let acc = await accountForLead(db, leadId);
  if (acc && !b.confirm_not_duplicate) {
    const same = (await db.get(`contracts?account_id=eq.${acc.id}&select=id,name,amount,signed_date`)).filter(c => c.signed_date === b.signed_date && Math.abs((Number(c.amount) || 0) - total) <= 1);
    if (same.length) return { ok: false, possible_duplicate: same, message: '這家同一天已有金額相同的成交單，請跟使用者確認；確定不是重複再帶 confirm_not_duplicate=true。' };
  }
  if (!acc) acc = await db.insert('accounts', { name: lead.name, company: lead.company || null, lead_id: leadId, user_id: lead.user_id || me.id, user_name: lead.user_name || me.name, created_at: new Date().toISOString() });
  const monthly = num(b.monthly_fee);
  const ct = await db.insert('contracts', {
    quote_note_id: quoteNoteId,
    account_id: acc.id, user_id: me.id, created_at: new Date().toISOString(),
    name: String(b.plan_name || '').trim() || items[0].name, deal_category: cat, amount: total, items, installments: inst,
    monthly_fee: monthly, plan_content: b.plan_content || null, signed_date: b.signed_date, start_date: b.start_date || null, end_date: b.end_date || null,
    remind_days: 30, sales_user_id: lead.user_id || me.id, sales_user_name: lead.user_name || me.name,
    note: [b.note, '（由 ChatGPT 助理建立）'].filter(Boolean).join('\n')
  });
  const L = await lookups(db);
  const won = L.stageByName('簽約進件');
  if (won && lead.stage_id !== won.id) await db.update('leads', `id=eq.${leadId}`, { stage_id: won.id, updated_at: new Date().toISOString() });
  let files;
  try { files = (await attachFile({ db, me, url, env: ctxEnv, tk: ctxTk }, leadId, { file: b.file, files: b.files, openaiFileIdRefs: b.openaiFileIdRefs, deal_id: ct.id, kind: '回簽報價單' })).files; }
  catch (e) { notes.push('成交單已建立，但回簽檔沒存成功：' + (e.message || e) + '。請再用 attach_deal_file 補附'); }
  return { ok: true, lead: lead.name, deal: dealView(ct), files, notes: notes.length ? notes : undefined, crm_link: url.origin + '/#lead=' + leadId };
}
// ───────────────────────── 聯絡人（新增／修改） ─────────────────────────
const contactOut = c => ({ contact_id: String(c.id), name: c.name, title: c.role || null, phone: c.phone || null, email: c.email || null, line: c.line_id || null, note: c.note || null });
async function saveContact({ db, me, url }, leadId, b) {
  const lead = await loadLead({ db }, leadId);
  const str = k => (b[k] === undefined || b[k] === null) ? undefined : String(b[k]).trim();
  const f = { name: str('name'), role: str('title'), phone: str('phone'), email: str('email'), line_id: str('line'), note: str('note') };
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) throw new HttpError(400, 'Email 格式不正確');
  const cs = await db.get(`contacts?lead_id=eq.${leadId}&select=id,name,role,phone,email,line_id,note&order=id`);
  const link = url.origin + '/#lead=' + leadId;
  if (b.contact_id !== undefined && b.contact_id !== null && String(b.contact_id).trim() !== '') {
    const cur = cs.find(c => String(c.id) === String(b.contact_id).trim());
    if (!cur) throw new HttpError(404, '這家沒有這位聯絡人（contact_id 請用 get_lead 取得）');
    if (f.name === '') throw new HttpError(400, 'name（姓名）不能改成空白');
    const patch = {};
    for (const k of Object.keys(f)) if (f[k] !== undefined && f[k] !== (cur[k] || '')) patch[k] = (k === 'name') ? f[k] : (f[k] || null);
    if (!Object.keys(patch).length) return { ok: true, lead: lead.name, updated: false, message: '內容沒有變', contact: contactOut(cur), crm_link: link };
    await db.update('contacts', `id=eq.${encodeURIComponent(cur.id)}&lead_id=eq.${leadId}`, patch);
    return { ok: true, lead: lead.name, updated: true, changed: Object.keys(patch).map(k => ({ role: 'title', line_id: 'line' }[k] || k)), before: contactOut(cur), contact: contactOut({ ...cur, ...patch }), crm_link: link };
  }
  if (!f.name) throw new HttpError(400, '新增聯絡人要有 name（姓名）；要改既有的聯絡人請帶 contact_id');
  const same = cs.filter(c => (c.name || '').trim() === f.name || (f.email && (c.email || '').trim().toLowerCase() === f.email.toLowerCase()) || (f.phone && normPhone(c.phone) && normPhone(c.phone) === normPhone(f.phone)));
  if (same.length && !b.allow_duplicate) throw new HttpError(409, `這家已經有相近的聯絡人：${same.map(c => `${c.name}（contact_id ${c.id}）`).join('、')}。要改資料請帶 contact_id；確定是不同人再帶 allow_duplicate=true`);
  const row = await db.insert('contacts', { name: f.name, role: f.role || null, phone: f.phone || null, email: f.email || null, line_id: f.line_id || null, note: f.note || null, lead_id: leadId, user_id: me.id, created_at: new Date().toISOString() });
  return { ok: true, lead: lead.name, created: true, contact: contactOut(row || { id: '', ...f }), crm_link: link };
}

// ───────────────────────── 報價單（查、開） ─────────────────────────
// 報價單存在 notes（content 以 QUOTE_PREFIX 開頭的 JSON：summary＝金額摘要、snapshot＝整張內容）。
// 開新報價用 quote-core.js：那是 CRM「新報價單」畫面的同一套程式，所以算法與預設內容一致。
const QUOTE_KIND = { new: '新約', renewal: '續約', custom: '客製案' };
const BILL_ZH = { month: '月費', year: '年費', once: '一次性', gift: '贈送' };
async function loadQuotes(db, leadId) {
  const notes = await db.get(`notes?lead_id=eq.${leadId}&content=like.${encodeURIComponent(QUOTE_PREFIX)}*&select=id,content,quote_status,created_at,user_id&order=created_at.desc`);
  const recs = notes.map(n => { try { return { note: n, rec: JSON.parse(n.content.slice(QUOTE_PREFIX.length)) }; } catch { return null; } }).filter(Boolean);
  let won = new Set();
  if (recs.length) { try { won = new Set((await db.get(`contracts?quote_note_id=in.(${recs.map(r => r.note.id).join(',')})&select=quote_note_id`)).map(c => String(c.quote_note_id))); } catch { } }
  return recs.map(r => ({ ...r, won: won.has(String(r.note.id)) }));
}
function quoteBrief({ note, rec, won }) {
  const sm = rec.summary || {}, S = rec.snapshot || {}, sends = Array.isArray(rec.sends) ? rec.sends : [];
  return {
    quote_no: sm.quoteNo || S.quote?.no || '', date: sm.date || S.quote?.date || null, valid_until: sm.valid || S.quote?.valid || null,
    kind: QUOTE_KIND[sm.kind || S.quote?.kind] || '新約', plan: sm.planName || S.plan?.name || null, months: sm.months || null,
    subtotal: num(sm.subtotal), tax: num(sm.tax), total: num(sm.grand),
    status: won ? '已成交' : note.quote_status === 'void' ? '已作廢' : (note.quote_status === 'sent' || sends.length) ? `已送出（第 ${Math.max(1, sends.length)} 版）` : '草稿（還沒送出）',
    format: S.cv3 ? '新報價單' : '原報價單', saved_by: rec.savedBy || null, updated: toTW(rec.updatedAt || note.created_at)
  };
}
async function listQuotes({ db, url }, leadId) {
  const lead = await loadLead({ db }, leadId);
  const qs = (await loadQuotes(db, leadId)).map(quoteBrief);
  return { lead: lead.name, count: qs.length, quotes: qs, crm_link: url.origin + '/#lead=' + leadId, hint: qs.length ? undefined : '這家還沒有報價單。要開可以用 create_quote。' };
}
async function getQuote({ db, url }, leadId) {
  const lead = await loadLead({ db }, leadId);
  const all = await loadQuotes(db, leadId);
  if (!all.length) throw new HttpError(404, '這家還沒有報價單');
  const no = (url.searchParams.get('no') || '').trim();
  const hit = no ? all.find(r => (r.rec.summary?.quoteNo || '') === no) : (all.length === 1 ? all[0] : null);
  if (!hit) throw new HttpError(no ? 404 : 400, (no ? `找不到報價編號 ${no}。` : '這家有好幾張報價單，請帶 quote_no。') + '現有：' + all.map(r => r.rec.summary?.quoteNo).filter(Boolean).join('、'));
  const S = hit.rec.snapshot || {};
  const rows = (S.prices || []).map(p => {
    const a = num(p.amount), s = num(p.sale), qn = num(p.qty), qty = Math.max(0, qn == null ? 1 : qn);
    const disc = a != null && s != null && s < a, unit = a != null ? a : s, fin = disc ? s : unit;
    const bill = BILL_ZH[p.bill] ? p.bill : (p.preset === 'sub' || /訂閱|月費/.test(p.type || '')) ? 'month' : /年費|年約/.test(p.type || '') ? 'year' : p.preset === 'gift' ? 'gift' : 'once';
    return { item: p.item || '', billing: (p.cyc && (bill === 'month' || bill === 'year')) ? '週期性費用' : BILL_ZH[bill], note: p.note || '', unit_price: unit, ...(disc ? { deal_price: fin } : {}), qty, amount: fin == null ? null : Math.round(fin * qty) };
  });
  const bonus = { months: parseInt(S.plan?.bonus) || 0, orders: parseInt(S.plan?.bonusOrders) || 0, ai_points: parseInt(S.plan?.bonusAI) || 0 };
  return {
    lead: lead.name, ...quoteBrief(hit),
    client: S.client ? { name: S.client.name || '', tax_id: S.client.taxId || '', contact: S.client.contact || '', phone: S.client.phone || '' } : null,
    sales: S.vendor ? { name: S.vendor.contact || '', phone: S.vendor.phone || '' } : null,
    term: { months: parseInt(S.plan?.months) || hit.rec.summary?.months || null, start: S.plan?.start || null, end: S.plan?.end || null },
    ...(bonus.months || bonus.orders || bonus.ai_points ? { bonus } : {}),
    rows,
    other_gifts: (S.promos?.items || []).map(x => [x.title, x.main, x.sub].map(v => String(v || '').trim()).filter(Boolean).join('｜')).filter(Boolean),
    terms: (S.terms || []).filter(t => t && (t.k || t.v)).map(t => ({ name: t.k || '', text: t.v || '' })),
    ...(S.doc?.closing ? { note: S.doc.closing } : {}),
    crm_link: url.origin + '/#lead=' + leadId, hint: '要看排版、下載 PDF／Word 或修改，請在 CRM 這家公司的「報價單」打開這張。'
  };
}
function quoteOptions() {
  const c = quoteCatalog();
  return {
    plans: c.plans, setup_fee: { 含導入顧問: c.setup.with_consultant, 不含導入顧問: c.setup.without_consultant }, items: c.items,
    note: '金額皆未稅。items 的 key 用在 create_quote 的 items[].key；目錄沒有的項目用 name＋price 自己填。API 串接一支含建置費與年維護費兩列。'
  };
}
async function createQuote({ db, me, url }, leadId, b) {
  const lead = await loadLead({ db }, leadId);
  const kind = b.kind === 'renewal' ? 'renewal' : (b.kind === undefined || b.kind === null || b.kind === '' || b.kind === 'new') ? 'new' : null;
  if (!kind) throw new HttpError(400, 'kind 只能是 new（新約）或 renewal（續約）；純客製專案的報價請在 CRM 開');
  if (b.start_date && !isDate(b.start_date)) throw new HttpError(400, 'start_date 要是 YYYY-MM-DD');
  const [cs, profs, existing] = await Promise.all([
    db.get(`contacts?lead_id=eq.${leadId}&select=id,name,phone&order=id`),
    db.get(`user_profiles?id=eq.${lead.user_id || me.id}&select=*`).catch(() => []),
    loadQuotes(db, leadId)
  ]);
  let ct = cs[0] || null, ctNote;
  if (b.contact_name) {
    const k = String(b.contact_name).trim();
    const hit = cs.find(c => c.name === k) || cs.find(c => (c.name || '').includes(k) || k.includes(c.name || '\u0000'));
    if (hit) ct = hit; else { ct = { name: k, phone: '' }; ctNote = `「${k}」不在這家的聯絡人名單裡，報價單上先照你給的名字寫（沒有電話）。要補進 CRM 可以用 save_contact。`; }
  }
  const p = profs?.[0];
  const vendor = p ? { contact: p.quote_name || p.full_name || '', phone: p.phone || '' } : (lead.user_name ? { contact: lead.user_name, phone: '' } : null);
  const today = todayTW(), hm = new Date(Date.now() + TZ_OFFSET_MS).toISOString().slice(11, 16).replace(':', '');
  const taken = new Set(existing.map(r => r.rec.summary?.quoteNo).filter(Boolean));
  let no = `OUB${today.replaceAll('-', '').slice(2)}${hm}`, tm = hm;
  for (let i = 0; taken.has(no) && i < 1500; i++) {   // 同一分鐘已經有一張：往後挪一分鐘（跟 CRM 畫面同一個規則）
    const t = new Date(Date.UTC(2000 + +no.slice(3, 5), +no.slice(5, 7) - 1, +no.slice(7, 9), +no.slice(9, 11), +no.slice(11, 13) + 1));
    const z = n => String(n).padStart(2, '0');
    no = `OUB${z(t.getUTCFullYear() % 100)}${z(t.getUTCMonth() + 1)}${z(t.getUTCDate())}${z(t.getUTCHours())}${z(t.getUTCMinutes())}`; tm = no.slice(9);
  }
  let q;
  try {
    q = buildQuote({
      kind, plan: String(b.plan || '').trim().toLowerCase(), months: b.months, bonus_months: b.bonus_months, bonus_orders: b.bonus_orders, bonus_ai: b.bonus_ai,
      consultant: b.consultant === undefined || b.consultant === null ? undefined : !(b.consultant === false || b.consultant === 'false' || b.consultant === 'no'),
      monthly_price: b.monthly_price, setup_price: b.setup_price, items: Array.isArray(b.items) ? b.items : [],
      start_date: b.start_date || '', valid_days: b.valid_days, payment_terms: b.payment_terms, note: b.note,
      date: today, tm, no,
      client: { name: lead.name || '', taxId: lead.tax_id || '', contact: ct?.name || lead.company || '', phone: ct?.phone || '' }, vendor
    });
  } catch (e) { throw new HttpError(400, '報價內容有問題：' + (e.message || e)); }
  const sm = q.summary;
  const out = {
    lead: lead.name, kind: QUOTE_KIND[kind], plan: sm.planName, term: q.term, client_contact: ct?.name || null, sales: vendor?.contact || null,
    rows: q.rows, gifts: q.gifts, subtotal: sm.subtotal, tax: sm.tax, total: sm.grand, valid_until: sm.valid,
    warnings: [...q.warnings, ...(ctNote ? [ctNote] : [])]
  };
  if (!out.warnings.length) delete out.warnings;
  if (!(b.confirm === true || b.confirm === 'true')) return { preview: true, ...out, hint: '這是試算，還沒寫進 CRM。把明細、贈送與未稅／稅／含稅金額複述給使用者，確認後用同樣的參數加 confirm=true 再呼叫一次。' };
  const record = { version: 1, kind: 'orderup_quote', summary: sm, snapshot: q.snapshot, rev: 0, history: [], sends: [], updatedAt: new Date().toISOString(), savedBy: me.name, via: 'ai' };
  const payload = { content: QUOTE_PREFIX + JSON.stringify(record), lead_id: leadId, user_id: me.id, created_at: new Date().toISOString() };
  try { const acc = (await db.get(`accounts?lead_id=eq.${leadId}&select=id&limit=1`))?.[0]; if (acc?.id) payload.account_id = acc.id; } catch { }
  await db.insert('notes', payload);
  return { ok: true, quote_no: sm.quoteNo, ...out, status: '草稿（還沒送出）', crm_link: url.origin + '/#lead=' + leadId, next: '已存進 CRM 這家公司的「報價單」。請業務在 CRM 打開這張確認內容，再下載 PDF／Word 給客戶；要調整也在 CRM 改。' };
}

// 從報價單快照算成交明細（和 CRM 畫面「報價成交」同一套規則）
async function quoteDeal(db, noteId) {
  try {
    const n = (await db.get(`notes?id=eq.${noteId}&select=content`))?.[0];
    const rec = JSON.parse(n.content.slice(QUOTE_PREFIX.length));
    const S = rec.snapshot || {}, sm = rec.summary || {};
    const kind = ['renewal', 'custom'].includes(S.quote?.kind || sm.kind) ? (S.quote?.kind || sm.kind) : 'new';
    const items = [];
    for (const p of (S.prices || [])) {
      const a = num(p.amount), s = num(p.sale), qn = num(p.qty), qty = Math.max(0, qn == null ? 1 : qn);
      const fin = (a != null && s != null && s < a) ? s : (a != null ? a : s);
      if (fin == null) continue;
      const total = Math.round(fin * qty);
      const bt = total === 0 ? 'none' : (p.preset === 'sub' && kind === 'renewal') ? 'renewal' : ['standard', 'custom', 'none'].includes(p.bonus) ? p.bonus : (kind === 'custom' || p.preset === 'custom') ? 'custom' : 'standard';
      items.push({ name: p.item || '項目', amount: total, bonus_type: bt });
    }
    let monthly = kind === 'custom' ? null : (num(sm.monthly) || null);
    if (!monthly && kind !== 'custom') { const sp = (S.prices || []).find(x => x.preset === 'sub'); if (sp) { const a = num(sp.amount), s = num(sp.sale); monthly = (a != null && s != null && s < a) ? s : (a != null ? a : s); } }
    return { kind, items, name: kind === 'custom' ? (sm.planName || items[0]?.name || '客製案') : (S.plan?.name || sm.planName || '訂閱方案'), monthly, start: kind === 'custom' ? null : (S.plan?.start || null), end: kind === 'custom' ? null : (S.plan?.end || null) };
  } catch { return null; }
}
// 成交單對回報價：指定報價編號就用它；沒指定時，如果這家只有一個還沒成交的報價編號，就自動對上
const QUOTE_PREFIX = '__ORDERUP_QUOTE_V1__';
async function matchQuote(db, leadId, quoteNo) {
  try {
    const notes = await db.get(`notes?lead_id=eq.${leadId}&content=like.${encodeURIComponent(QUOTE_PREFIX)}*&select=id,content,quote_status,created_at&order=created_at.desc`);
    const recs = notes.map(n => { try { return { id: n.id, st: n.quote_status, no: JSON.parse(n.content.slice(QUOTE_PREFIX.length)).summary?.quoteNo || '' }; } catch { return null; } }).filter(Boolean);
    if (!recs.length) return null;
    const won = new Set((await db.get(`contracts?quote_note_id=in.(${recs.map(r => r.id).join(',')})&select=quote_note_id`)).map(c => c.quote_note_id));
    const open = recs.filter(r => r.st !== 'void' && !won.has(String(r.id)));
    if (quoteNo) return (open.find(r => r.no === String(quoteNo).trim()) || recs.find(r => r.no === String(quoteNo).trim()))?.id || null;
    const nos = [...new Set(open.map(r => r.no))];
    return nos.length === 1 ? open[0].id : null;
  } catch { return null; }
}
async function loadDeal(db, id) {
  const c = (await db.get(`contracts?id=eq.${id}&select=*`))?.[0];
  if (!c) throw new HttpError(404, '找不到這張成交單（或沒有權限）');
  return c;
}
async function updateDeal({ db, me }, id, b) {
  const c = await loadDeal(db, id);
  const upd = {};
  for (const k of ['signed_date', 'start_date', 'end_date']) if (b[k] !== undefined) { if (b[k] && !isDate(b[k])) throw new HttpError(400, `${k} 格式要是 YYYY-MM-DD`); upd[k] = b[k] || null; }
  if (b.plan_name !== undefined) upd.name = String(b.plan_name).trim() || c.name;
  if (b.category !== undefined) { if (!DEAL_CATS.includes(b.category)) throw new HttpError(400, '類別要是：' + DEAL_CATS.join('、')); upd.deal_category = b.category; }
  if (b.monthly_fee !== undefined) upd.monthly_fee = num(b.monthly_fee);
  if (b.plan_content !== undefined) upd.plan_content = b.plan_content || null;
  if (b.note !== undefined) upd.note = b.note || null;
  const notes = [];
  if (b.items !== undefined || b.installments !== undefined) {
    const items = b.items !== undefined ? normItems(b.items, upd.deal_category || c.deal_category) : ctItems(c);
    const total = items.reduce((s, it) => s + (Number(it.amount) || 0), 0);
    const old = ctInst(c);
    let inst;
    if (b.installments !== undefined) inst = normInst(b.installments, total, upd.signed_date || c.signed_date, me.role === 'admin', notes);
    else if (old.length === 1 && !old[0].paid_date) inst = [{ ...old[0], amount: total }];
    else throw new HttpError(400, '明細金額改了，請一起提供 installments（付款期數）');
    // 已確認的收款一律保留
    old.forEach((op, i) => { if (op.paid_date && inst[i] && !inst[i].paid_date) for (const k of ['paid_date', 'paid_amount', 'paid_by', 'paid_at']) if (op[k] != null) inst[i][k] = op[k]; });
    Object.assign(upd, { items, installments: inst, amount: total });
  }
  if (!Object.keys(upd).length) throw new HttpError(400, '沒有要更新的欄位');
  const r = await db.update('contracts', `id=eq.${id}`, upd);
  return { ok: true, deal: dealView(r?.[0] || { ...c, ...upd }), notes: notes.length ? notes : undefined };
}
async function recordPayment({ db, me }, id, b) {
  if (me.role !== 'admin') throw new HttpError(403, '只有管理員可以確認收款（獎金依收款月份計算）');
  const c = await loadDeal(db, id);
  const inst = JSON.parse(JSON.stringify(ctInst(c)));
  let i = b.installment_index != null ? parseInt(b.installment_index, 10) : inst.findIndex(p => !p.paid_date);
  if (b.label) i = inst.findIndex(p => p.label === b.label);
  const p = inst[i];
  if (!p) throw new HttpError(400, '找不到這一期，請先用 get_customer_deals 看 installments 的 index');
  if (p.paid_date) return { ok: false, message: `「${p.label}」已在 ${p.paid_date} 收款，沒有變更` };
  const d = b.paid_date || todayTW();
  if (!isDate(d)) throw new HttpError(400, 'paid_date 要是 YYYY-MM-DD');
  Object.assign(p, { paid_date: d, paid_amount: num(b.paid_amount) ?? (Number(p.amount) || 0), paid_by: me.name + '（ChatGPT）', paid_at: new Date().toISOString() });
  await db.update('contracts', `id=eq.${id}`, { installments: inst, items: ctItems(c) });
  return { ok: true, deal: c.name, installment: p.label, paid_date: d, paid_amount: p.paid_amount };
}
async function listCustomers({ db, url }) {
  const accs = await db.get('accounts?select=id,name,lead_id,status,user_name,onboarding_stage,onboarding_updated_at,go_live_date,contracts(*)&limit=500');
  const rows = accs.map(a => ({ name: a.name, status: a.status === 'terminated' ? '終止合作' : '合作中', owner: a.user_name || null, onboarding: onbView(a), ...finSummary(a.contracts || []), crm_link: a.lead_id ? url.origin + '/#lead=' + a.lead_id : null, lead_id: a.lead_id }));
  rows.sort((x, y) => (x.status === y.status ? y.monthly_fee - x.monthly_fee : x.status === '合作中' ? -1 : 1));
  const act = rows.filter(r => r.status === '合作中');
  return { today: todayTW(), active_customers: act.length, monthly_recurring: act.reduce((s, r) => s + r.monthly_fee, 0), total_contracted: rows.reduce((s, r) => s + r.total, 0), total_paid: rows.reduce((s, r) => s + r.paid, 0), total_unpaid: rows.reduce((s, r) => s + r.unpaid, 0), customers: rows };
}

// ───────────────────────── 業務週會（週六～週五）─────────────────────────
// 時間點都來自系統自動紀錄：lead_events（建立／換階段／換負責業務）、cold_calls.status_at、call_logs、activities
const MAIN_FLOW = ['新名單', '約Demo', '有望成交', '議價中', '簽約進件'];
const CC_SRC = '業務陌開';
const SRC_ORDER = ['陌開', 'FB', 'Google', '官網', '行銷信'];
function weekStartOf(s) {
  const d = isDate(s) ? s : todayTW();
  const dow = new Date(d + 'T00:00:00Z').getUTCDay(); // 0=日 … 6=六
  return addDays(d, -((dow + 1) % 7));
}
const reasonCat = s => String(s || '').split(/[：:]/)[0].trim() || '未填';
const shareOf = arr => {
  const m = {}; arr.forEach(k => { m[k] = (m[k] || 0) + 1; });
  return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([reason, n]) => ({ reason, n, pct: Math.round(n * 100 / arr.length) }));
};
const pctOf = (a, b) => b ? Math.round(a * 100 / b) : null;
const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function industryGuess(name) {
  const s = String(name || '').replace(/(股份)?有限公司|企業社|工作室|商行|實業/g, '');
  for (const r of CC_IND_RULES) if (r[1].test(s)) return r[0];
  return null;
}

// 每日 KPI：每位業務每天的聯絡量（分配名單有沒有聯絡完、既有客戶活動、陌開撥打）
const COLD_CARRY_FROM = '2026-11-14'; // 陌開未完成量從這週開始往下週累積
async function dailyReport({ db, url }) {
  const L = await lookups(db);
  const weekly = url.searchParams.get('mode') === 'week';
  const nDays = Math.min(31, Math.max(1, +url.searchParams.get('days') || 7));
  const nWeeks = Math.min(12, Math.max(1, +url.searchParams.get('weeks') || 6));
  const today = todayTW(), now = Date.now();
  // 區間：每天一格，或每週（週六～週五）一格
  const periods = weekly
    ? Array.from({ length: nWeeks }, (_, i) => { const f = addDays(weekStartOf(today), -7 * i); return { key: f, from: f, to: addDays(f, 6) }; })
    : Array.from({ length: nDays }, (_, i) => { const d = addDays(today, -i); return { key: d, from: d, to: d }; });
  const F = Date.parse(periods[periods.length - 1].from + 'T00:00:00+08:00');
  const iso = x => new Date(x).toISOString();
  const day = t => toTW(t).slice(0, 10);
  const [events, acts, logs, ccs] = await Promise.all([
    getAll(db, `lead_events?select=lead_id,kind,to_user,at&kind=in.(assign,create)&at=gte.${iso(F)}&order=at`),
    getAll(db, `activities?select=user_id,lead_id,type,created_at&created_at=gte.${iso(F - 2 * 864e5)}&type=neq.note&order=id`),
    getAll(db, `call_logs?select=user_id,outcome,called_at,cold_call_id&called_at=gte.${iso(Math.min(F, Date.parse(COLD_CARRY_FROM + 'T00:00:00+08:00')))}&order=id`),
    getAll(db, 'cold_calls?select=owner_id,status,next_call_at&status=in.(new,calling,callback,sent)&next_call_at=not.is.null&order=id')
  ]);
  const ccLeadIds = new Set((await getAll(db, 'cold_calls?select=lead_id&lead_id=not.is.null&order=id')).map(c => c.lead_id));
  // ── 陌開目標：上班日（一～五）每天 15 通；參展那天免；當週有成交整週免；當週每有一家陌開來的進 Demo 減 10 ──
  const DEMO_CUT = 10;
  const fromDay = periods[periods.length - 1].from, wkFrom = [weekStartOf(fromDay), COLD_CARRY_FROM].sort()[0];
  const demoId = L.stages.find(x => x.name === '約Demo')?.id;
  const [exempts, deals, stageEvs, srcs] = await Promise.all([
    getAll(db, `kpi_exempt?select=user_id,day,reason&day=gte.${wkFrom}&order=day`).catch(() => []),
    db.rpc('weekly_deals', { p_from: wkFrom, p_to: today }).catch(() => []),
    demoId ? getAll(db, `lead_events?select=lead_id,to_user,at&kind=eq.stage&to_stage=eq.${demoId}&at=gte.${iso(Date.parse(wkFrom + 'T00:00:00+08:00'))}&order=at`) : [],
    db.get('sources?select=id,name')
  ]);
  const ccSrc = srcs.find(x => x.name === CC_SRC)?.id;
  const coldLeadSet = new Set(ccLeadIds);
  if (ccSrc && stageEvs.length) {
    const ids = [...new Set(stageEvs.map(e => e.lead_id))];
    for (let i = 0; i < ids.length; i += 100) (await db.get(`leads?select=id,source_id&id=in.(${ids.slice(i, i + 100).join(',')})`)).forEach(l => { if (l.source_id === ccSrc) coldLeadSet.add(l.id); });
  }
  const exemptOf = (uid, d) => exempts.some(x => x.user_id === uid && x.day === d);
  const isWorkday = d => { const w = new Date(d + 'T00:00:00Z').getUTCDay(); return w >= 1 && w <= 5; };
  const dealsInWeek = (uid, ws) => (deals || []).filter(x => x.sales_user_id === uid && x.signed >= ws && x.signed <= addDays(ws, 6)).length;
  const coldDemosInWeek = (uid, ws) => new Set(stageEvs.filter(e => e.to_user === uid && coldLeadSet.has(e.lead_id) && day(e.at) >= ws && day(e.at) <= addDays(ws, 6)).map(e => e.lead_id)).size;
  // 每週配額：沒打完的量累積到下週（從 COLD_CARRY_FROM 那週開始算）；有成交的週整週免、也把累積清掉；打超過不會存到下週
  const callsIn = (uid, f, t) => logs.filter(x => x.user_id === uid && day(x.called_at) >= f && day(x.called_at) <= t).length;
  const weekBase = (u, ws) => {
    let work = 0, ex = [];
    for (let i = 0; i < 7; i++) { const d = addDays(ws, i); if (!isWorkday(d)) continue; work++; if (exemptOf(u.id, d)) ex.push(d); }
    return { work, ex, base: (work - ex.length) * u.cold_daily };
  };
  const quotaMemo = {};
  const weekQuota = (u, ws) => {
    const k = u.id + ws; if (quotaMemo[k]) return quotaMemo[k];
    const b = weekBase(u, ws), dealN = dealsInWeek(u.id, ws), demoN = coldDemosInWeek(u.id, ws);
    let carry = 0;
    if (ws > COLD_CARRY_FROM) { const pw = addDays(ws, -7), pq = weekQuota(u, pw); carry = Math.max(0, pq.quota - callsIn(u.id, pw, addDays(pw, 6))); }
    const own = Math.max(0, b.base - demoN * DEMO_CUT);
    const q = { quota: dealN ? 0 : own + carry, own: dealN ? 0 : own, carry: dealN ? 0 : carry, deal_waived: dealN > 0, deals: dealN, cold_demos: demoN, demo_cut: demoN * DEMO_CUT, ...b };
    return (quotaMemo[k] = q);
  };
  const coldTarget = (u, P) => {
    if (!u.cold_daily) return null;
    const ws = weekStartOf(P.from);
    if (weekly) {
      const q = weekQuota(u, ws);
      return { target: q.quota, carry: q.carry, workdays: q.work, exempt_days: q.ex, deal_waived: q.deal_waived, deals: q.deals, cold_demos: q.cold_demos, demo_cut: q.deal_waived ? 0 : q.demo_cut };
    }
    const d = P.from, work = isWorkday(d) ? 1 : 0, ex = work && exemptOf(u.id, d) ? [d] : [];
    const dealN = dealsInWeek(u.id, ws);
    return { target: dealN || !work || ex.length ? 0 : u.cold_daily, carry: 0, workdays: work, exempt_days: ex, deal_waived: dealN > 0, deals: dealN, cold_demos: 0, demo_cut: 0 };
  };
  // 分配：最後一次指給這位業務（同一天同一家只算一次；陌開轉進來的不算分配）
  const asg = new Map();
  events.filter(e => e.to_user && !ccLeadIds.has(e.lead_id)).forEach(e => asg.set(e.lead_id + '|' + e.to_user, e));
  const actsBy = {}; acts.forEach(a => { if (a.lead_id) (actsBy[a.lead_id] ||= []).push(a); });
  const CONNECTED = new Set(['interested', 'callback', 'sent']);
  const rows = [];
  for (const u of L.users) {
    const myAsg = [...asg.values()].filter(e => e.to_user === u.id);
    const myActs = acts.filter(a => a.user_id === u.id && Date.parse(a.created_at) >= F);
    const myLogs = logs.filter(x => x.user_id === u.id);
    const todayLeft = u.id ? ccs.filter(c => c.owner_id === u.id && String(c.next_call_at).slice(0, 10) <= today).length : 0;
    if (!myAsg.length && !myActs.length && !myLogs.length && !todayLeft) continue;
    const days = periods.map(P => {
      const d = P.key, inP = x => x >= P.from && x <= P.to;
      const a = myAsg.filter(e => inP(day(e.at)));
      const firstIds = new Set();
      const asgLeads = a.map(e => {
        const t = Date.parse(e.at) - 60e3;
        const f = (actsBy[e.lead_id] || []).find(x => Date.parse(x.created_at) >= t);
        if (f && inP(day(f.created_at))) firstIds.add(e.lead_id);
        return { id: e.lead_id, contacted: !!f, same_day: !!f && day(f.created_at) === day(e.at) };
      });
      const dayActs = myActs.filter(x => inP(day(x.created_at)));
      const newTouch = dayActs.filter(x => firstIds.has(x.lead_id));
      const exist = dayActs.filter(x => !firstIds.has(x.lead_id));
      const dl = myLogs.filter(x => inP(day(x.called_at)));
      return {
        day: d, to: P.to,
        assigned: a.length, contacted: asgLeads.filter(x => x.contacted).length, same_day: asgLeads.filter(x => x.same_day).length,
        pending: asgLeads.filter(x => !x.contacted).map(x => x.id),
        existing: exist.length, existing_companies: new Set(exist.map(x => x.lead_id)).size,
        new_touch: newTouch.length,
        calls: dl.length, connected: dl.filter(x => CONNECTED.has(x.outcome)).length, interested: dl.filter(x => x.outcome === 'interested').length,
        cold: coldTarget(u, P),
        active_days: new Set(dayActs.map(x => day(x.created_at)).concat(dl.map(x => day(x.called_at)))).size,
        total: dayActs.length + dl.length
      };
    });
    rows.push({ user_id: u.id, rep: u.full_name || u.email, role: u.role, cold_today_left: todayLeft, days });
  }
  // 待聯絡的名單附名稱，方便點開
  const pend = [...new Set(rows.flatMap(r => r.days.flatMap(d => d.pending)))];
  const names = {};
  for (let i = 0; i < pend.length; i += 100) (await db.get(`leads?select=id,name&id=in.(${pend.slice(i, i + 100).join(',')})`)).forEach(l => { names[l.id] = l.name; });
  rows.forEach(r => r.days.forEach(d => { d.pending = d.pending.map(id => ({ id, name: names[id] || '' })); }));
  return { cold_rule: { demo_cut: DEMO_CUT, text: '有設目標的業務：上班日每天 N 通；參展那天免；當週有成交整週免；當週每一家陌開進 Demo 減 10 通；沒打完的量累積到下週', carry_from: COLD_CARRY_FROM }, mode: weekly ? 'week' : 'day', range: { from: periods[periods.length - 1].from, to: today }, today, this_week: weekStartOf(today), reps: rows,
    note: '分配＝主管或系統指給這位業務的名單（陌開轉入不算）；已聯絡＝分配後有任何活動（不含備註），當天聯絡另計；既有客戶＝當天對其他名單的活動數；陌開＝當天撥打紀錄。' };
}
// ════════ 站會／週會（2026-11 改版）════════
// 工作天：只扣週六日（國定假日先不處理）
const isWorkday = d => { const w = new Date(d + 'T00:00:00Z').getUTCDay(); return w >= 1 && w <= 5; };
const wdBetween = (a, b) => { let n = 0; for (let d = addDays(a, 1); d < b; d = addDays(d, 1)) if (isWorkday(d)) n++; return n; }; // a、b 之間（不含頭尾）過了幾個完整工作天
const prevWorkday = d => { let x = addDays(d, -1); while (!isWorkday(x)) x = addDays(x, -1); return x; };
// 要關注的規則（前端問號標籤也讀這份）
const ATTN_RULES = [
  { key: 'star', label: '★ 主管關注', rule: '主管標星號的名單，一律列出' },
  { key: 'new_nc', label: '新名單沒打', days: 1, rule: '名單進來超過 1 個工作天還沒聯絡' },
  { key: 'new_stall', label: '新名單沒進展', days: 3, rule: '新名單聯絡過，但超過 3 個工作天沒有下一筆活動' },
  { key: 'demo_unset', label: 'Demo 待排', days: 3, rule: '在約Demo、還沒排日期，超過 3 個工作天' },
  { key: 'demo_norec', label: 'Demo 沒紀錄', days: 1, rule: 'Demo 日期過了 1 個工作天，還沒有 Demo 活動' },
  { key: 'demo_after', label: 'Demo 後沒跟', days: 2, rule: '記了 Demo 活動後，超過 2 個工作天沒有下一筆活動' },
  { key: 'hot', label: '密切追蹤沒動', days: 5, rule: '在密切追蹤，超過 5 個工作天沒有活動' },
  { key: 'nego', label: '議價中沒動', days: 2, rule: '在議價中，超過 2 個工作天沒有活動' },
  { key: 'wait', label: '等待到期', days: 1, rule: '等待中，下次聯絡日過了 1 個工作天還沒聯絡，或沒排下次聯絡日' },
  { key: 'stuck', label: '卡太久', days: 15, rule: '同一個階段超過 15 個工作天（就算有活動也算）' }
];
const RULE = Object.fromEntries(ATTN_RULES.map(r => [r.key, r]));
const BOARD_NOTES = {
  new: '前一個工作天分給這位業務的名單（陌開轉入不算），到現在有沒有聯絡',
  cold: '前一個工作天的陌開撥打數／當天目標；下面是這週累計／這週目標',
  due: '說好要聯絡的日子（下次聯絡日）到了或過了，那天有沒有留紀錄。聯絡了就記一筆並排下一步；改天就改日期；沒下文就移到等待或結案',
  attn: '依「要關注」規則，現在掛著的名單',
  acts: '那天對客戶的活動（電話、Email、拜訪、Demo…，不含內部備註與陌開電話）'
};

async function boardBase(db) {
  const L = await lookups(db);
  const S = Object.fromEntries(L.stages.map(s => [s.id, s.name]));
  const sid = n => L.stageByName(n)?.id;
  const [sources, ccLinks] = await Promise.all([db.get('sources?select=id,name'), getAll(db, 'cold_calls?select=lead_id,owner_id&lead_id=not.is.null&order=id')]);
  const ccSrc = sources.find(s => s.name === CC_SRC)?.id;
  const ccLead = new Map(ccLinks.map(c => [c.lead_id, c]));
  return { L, S, sid, sources, ccSrc, ccLead, isCold: l => ccLead.has(l.id) || (ccSrc && l.source_id === ccSrc), srcName: l => ccLead.has(l.id) || (ccSrc && l.source_id === ccSrc) ? '陌開' : (sources.find(s => s.id === l.source_id)?.name || '未填') };
}
const dayTW = t => toTW(t).slice(0, 10);
const brief = s => String(s || '').replace(AI_TAG, '').replace(/\s+/g, ' ').trim().slice(0, 80);

// 現在每家進行中名單踩到哪些規則
async function attention(db, B, today, pre) {
  const { S, sid } = B;
  const closed = [sid('結案'), sid('簽約進件')].filter(Boolean);
  const since = new Date(Date.now() - 240 * 864e5).toISOString();
  const [leads0, acts0, evs0] = pre ? [pre.leads, pre.acts, pre.evs] : await Promise.all([
    getAll(db, `leads?select=id,name,stage_id,user_id,source_id,created_at,arrived_at,next_contact_date,demo_at,watch,watch_note&order=id`),
    getAll(db, `activities?select=lead_id,user_id,type,content,created_at&lead_id=not.is.null&type=neq.note&created_at=gte.${since}&order=created_at`),
    getAll(db, `lead_events?select=lead_id,kind,to_stage,to_user,at,backfill&kind=in.(create,stage,assign)&order=at`)
  ]);
  const leads = leads0.filter(l => !closed.includes(l.stage_id));
  const acts = acts0.filter(a => a.lead_id && a.type !== 'note' && a.created_at >= since);
  const evs = evs0.filter(e => e.kind === 'stage');
  const actBy = new Map(); for (const a of acts) { const x = actBy.get(a.lead_id); x ? x.push(a) : actBy.set(a.lead_id, [a]); }
  const stEv = new Map(); for (const e of evs) { const x = stEv.get(e.lead_id); x ? x.push(e) : stEv.set(e.lead_id, [e]); }
  const out = [];
  for (const l of leads) {
    const st = S[l.stage_id] || '';
    const ac = actBy.get(l.id) || [];
    const last = ac[ac.length - 1];
    const entered = (stEv.get(l.id) || []).filter(e => e.to_stage === l.stage_id).pop();
    const enteredAt = entered ? entered.at : l.created_at;
    const lastDay = last ? dayTW(last.created_at) : null;
    const hits = [];
    const hit = (k, d, extra) => hits.push({ key: k, label: RULE[k].label, days: d, text: extra || (RULE[k].label + (d != null ? '・' + d + ' 天' : '')) });
    if (l.watch) hit('star', null, '★ 主管關注' + (l.watch_note ? '：' + l.watch_note : ''));
    if (st === '新名單') {
      if (!last) { const d = wdBetween(dayTW(l.arrived_at || l.created_at), today); if (d >= 1) hit('new_nc', d); }
      else { const d = wdBetween(lastDay, today); if (d >= 3) hit('new_stall', d); }
    } else if (st === '約Demo') {
      const afterEnter = ac.filter(a => a.created_at >= enteredAt);
      const demoAct = afterEnter.filter(a => a.type === 'demo').pop();
      if (demoAct) { if (last === demoAct) { const d = wdBetween(dayTW(demoAct.created_at), today); if (d >= 2) hit('demo_after', d); } }
      else if (l.demo_at) { if (l.demo_at < today) { const d = wdBetween(l.demo_at, today) + (isWorkday(l.demo_at) ? 1 : 0); if (d >= 1) hit('demo_norec', d, 'Demo 沒紀錄・原定 ' + l.demo_at.slice(5).replace('-', '/')); } }
      else { const d = wdBetween(dayTW(enteredAt), today); if (d >= 3) hit('demo_unset', d); }
    } else if (st === '有望成交') {
      const d = wdBetween(lastDay || dayTW(enteredAt), today); if (d >= 5) hit('hot', d, '密切追蹤・' + d + ' 天沒動');
    } else if (st === '議價中') {
      const d = wdBetween(lastDay || dayTW(enteredAt), today); if (d >= 2) hit('nego', d, '議價中・' + d + ' 天沒動');
    } else if (st === '等待' || st === '暫停') {
      if (!l.next_contact_date) hit('wait', null, '等待・沒排下次聯絡日');
      else if (l.next_contact_date < today && !(lastDay && lastDay >= l.next_contact_date)) { const d = wdBetween(l.next_contact_date, today) + (isWorkday(l.next_contact_date) ? 1 : 0); if (d >= 1) hit('wait', d, '等待到期・過了 ' + d + ' 天'); }
    }
    if (MAIN_FLOW.indexOf(st) >= 0 && st !== '簽約進件') { const d = wdBetween(dayTW(enteredAt), today); if (d >= 15) hit('stuck', d, '卡太久・' + st + ' ' + d + ' 天'); }
    if (hits.length) out.push({ id: l.id, name: l.name, owner_id: l.user_id, stage: st, star: !!l.watch, demo_at: l.demo_at || null, last: lastDay, hits, worst: Math.max(0, ...hits.filter(h => h.key !== 'star').map(h => h.days || 0)) });
  }
  return out.sort((a, b) => b.worst - a.worst);
}

// ── 站會：看某一天（預設前一個工作天）──
async function standupReport({ db, url }) {
  const B = await boardBase(db), { L, S } = B;
  const today = todayTW();
  const qd = url.searchParams.get('date');
  const D = isDate(qd) && qd <= today && qd >= addDays(today, -30) ? qd : prevWorkday(today);
  const F = Date.parse(D + 'T00:00:00+08:00'), T = F + 864e5;
  const iso = x => new Date(x).toISOString();
  const since = new Date(Date.now() - 240 * 864e5).toISOString();
  const wsD = weekStartOf(D);
  const [leadsAll, actsAll, evsAll, nextEvs, logsW] = await Promise.all([
    getAll(db, 'leads?select=id,name,stage_id,user_id,source_id,created_at,arrived_at,next_contact_date,demo_at,watch,watch_note&order=id'),
    getAll(db, `activities?select=lead_id,user_id,type,content,created_at&lead_id=not.is.null&type=neq.note&created_at=gte.${since}&order=created_at`),
    getAll(db, `lead_events?select=lead_id,kind,to_stage,to_user,at,backfill&kind=in.(create,stage,assign)&order=at`),
    getAll(db, `lead_events?select=lead_id,from_date,at&kind=eq.next&at=gte.${iso(F)}&order=at`).catch(() => []),
    getAll(db, `call_logs?select=user_id,outcome,called_at&called_at=gte.${iso(Date.parse(wsD + 'T00:00:00+08:00'))}&called_at=lt.${iso(T)}&order=id`)
  ]);
  const attn = await attention(db, B, today, { leads: leadsAll, acts: actsAll, evs: evsAll });
  const leadsDue = leadsAll;
  const evs = evsAll.filter(e => (e.kind === 'assign' || e.kind === 'create') && Date.parse(e.at) >= F && Date.parse(e.at) < T);
  const actsD = actsAll.filter(a => Date.parse(a.created_at) >= F && Date.parse(a.created_at) < T);
  const leadById = new Map(leadsDue.map(l => [l.id, l]));
  // 分配的新名單（陌開轉入不算），到現在有沒有聯絡
  const asg = new Map();
  for (const e of evs) { if (!e.to_user) continue; const l = leadById.get(e.lead_id); if (!l || B.isCold(l)) continue; asg.set(e.lead_id + '|' + e.to_user, e); }
  const firstActs = actsAll.filter(a => Date.parse(a.created_at) >= F);
  // 到期追蹤：那天開始時的下次聯絡日 ≤ 那天
  const nextAtStart = new Map(); for (const e of nextEvs) if (!nextAtStart.has(e.lead_id)) nextAtStart.set(e.lead_id, e.from_date);
  const OPEN_NO = new Set(['結案', '簽約進件']);
  const due = [];
  for (const l of leadsDue) {
    if (OPEN_NO.has(S[l.stage_id])) continue;
    const nd = nextAtStart.has(l.id) ? nextAtStart.get(l.id) : l.next_contact_date;
    if (nd && nd <= D) due.push({ l, nd });
  }
  const touchedD = new Set(actsD.map(a => a.lead_id));
  // 到期項目：補上「說好要做什麼」（下一步）和上次紀錄，讓清單看得懂
  const dueIds = [...new Set(due.map(x => x.l.id))];
  let dueNotes = [];
  if (dueIds.length) { try { dueNotes = await getAll(db, `activities?select=lead_id,content,created_at,type&type=eq.note&lead_id=in.(${dueIds.join(',')})&created_at=gte.${since}&order=created_at.desc`); } catch (e) {} }
  const dueSet = new Set(dueIds), stepOf = new Map(), lastOf = new Map();
  const STEP_RE = [/→\s*下一步[^：:\n]*[：:]\s*([^\n]+)/, /^【等待】下次\s*[\d\/]+[：:]\s*([^\n]+)/, /^【改期】[^：:\n]*[：:]\s*([^\n]+)/];
  for (const a of actsAll) if (dueSet.has(a.lead_id)) lastOf.set(a.lead_id, a);
  const pool = dueNotes.concat(actsAll.filter(a => dueSet.has(a.lead_id))).sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at));
  for (const a of pool) {
    if (stepOf.has(a.lead_id)) continue;
    const c = String(a.content || '');
    for (const re of STEP_RE) { const m = c.match(re); if (m) { stepOf.set(a.lead_id, { t: m[1].trim().slice(0, 60), at: a.created_at }); break; } }
  }
  const dueInfo = id => {
    const st = stepOf.get(id), la = lastOf.get(id);
    const step = st && (!la || Date.parse(st.at) >= Date.parse(la.created_at) - 60000) ? st.t : null;
    return { step, last: la ? { d: toTW(la.created_at).slice(5, 10).replace('-', '/'), t: brief(String(la.content || '').replace(/\s+/g, ' ')).slice(0, 40) } : null };
  };
  // 陌開：這週目標用週報算（含累積、成交免、Demo 減量），當天的自己算
  const ww = L.users.some(u => u.cold_daily) ? await dailyReport({ db, url: new URL('http://x/?mode=week&weeks=' + Math.min(12, Math.floor((Date.parse(weekStartOf(today)) - Date.parse(wsD)) / 6048e5) + 1)) }) : { reps: [] };
  const CONN = new Set(['interested', 'callback', 'sent']);
  const nameOf = id => leadById.get(id)?.name || '';
  const reps = [];
  for (const u of L.users) {
    const myAsg = [...asg.values()].filter(e => e.to_user === u.id).map(e => {
      const f = firstActs.find(a => a.lead_id === e.lead_id && Date.parse(a.created_at) >= Date.parse(e.at) - 60e3);
      return { id: e.lead_id, name: nameOf(e.lead_id), at: toTW(e.at), contacted: !!f, hours: f ? Math.round((Date.parse(f.created_at) - Date.parse(e.at)) / 36e5 * 10) / 10 : null };
    });
    const myDue = due.filter(x => x.l.user_id === u.id).map(x => Object.assign({ id: x.l.id, name: x.l.name, stage: S[x.l.stage_id] || '', date: x.nd, done: touchedD.has(x.l.id) }, dueInfo(x.l.id)));
    const myActs = actsD.filter(a => a.user_id === u.id && a.lead_id).map(a => ({ id: a.lead_id, name: nameOf(a.lead_id), type: a.type, label: ACT_LABEL[a.type] || a.type, time: toTW(a.created_at).slice(11), content: brief(a.content) }));
    const myAttn = attn.filter(x => x.owner_id === u.id);
    const wr = ww.reps.find(r => r.user_id === u.id), wDay = wr && wr.days.find(x => x.day === wsD);
    let cold = null;
    if (u.cold_daily) {
      const myL = logsW.filter(x => x.user_id === u.id), dL = myL.filter(x => dayTW(x.called_at) === D);
      const wc = wDay && wDay.cold;
      const ex = !isWorkday(D) ? '假日' : wc && (wc.exempt_days || []).includes(D) ? '參展' : wc && wc.deal_waived ? '本週有成交' : null;
      cold = { calls: dL.length, target: ex ? 0 : u.cold_daily, exempt: ex, week_calls: myL.length, week_target: wc ? wc.target : null, connected: dL.filter(x => CONN.has(x.outcome)).length };
    }
    if (!myAsg.length && !myDue.length && !myActs.length && !myAttn.length && !cold) continue;
    reps.push({ user_id: u.id, rep: u.full_name || u.email, assigned: myAsg, cold, due: myDue, acts: myActs, attention: myAttn });
  }
  return { date: D, today, prev: prevWorkday(D), next: (() => { let x = addDays(D, 1); while (!isWorkday(x)) x = addDays(x, 1); return x <= today ? x : (D < today ? today : null); })(), rules: ATTN_RULES, notes: BOARD_NOTES, reps };
}
const ACT_LABEL = { email: 'Email', call: '電話/LINE', visit: '拜訪', event: '展覽', demo: 'Demo', note: '備註' };

// ── 週會：某段期間（上週／本週／近 4 週）──
async function reviewReport({ db, url }) {
  const B = await boardBase(db), { L, S, sid } = B;
  const today = todayTW();
  const span = url.searchParams.get('span') || 'last';
  const ws = weekStartOf(today);
  const from = span === 'this' ? ws : span === 'four' ? addDays(ws, -21) : addDays(ws, -7);
  const to = span === 'last' ? addDays(ws, -1) : today;
  const F = Date.parse(from + 'T00:00:00+08:00'), T = Date.parse(addDays(to, 1) + 'T00:00:00+08:00');
  const iso = x => new Date(x).toISOString();
  const ms = t => t ? Date.parse(t) : NaN;
  const [leads, evs, acts, logs, ccs, quotes, wk] = await Promise.all([
    getAll(db, 'leads?select=id,name,stage_id,user_id,source_id,created_at,arrived_at,lost_reason,lost_at,watch,watch_note,demo_at,next_contact_date&order=id'),
    getAll(db, `lead_events?select=lead_id,kind,to_stage,to_user,at,backfill&kind=in.(create,stage,assign)&order=at`),
    getAll(db, `activities?select=lead_id,user_id,type,content,created_at&lead_id=not.is.null&type=neq.note&created_at=gte.${iso(Math.min(F, Date.now() - 240 * 864e5))}&order=created_at`),
    getAll(db, `call_logs?select=cold_call_id,outcome,user_id,called_at&called_at=gte.${iso(F)}&called_at=lt.${iso(T)}&order=id`),
    getAll(db, 'cold_calls?select=id,company,owner_id,status,status_at,close_reason,next_call_at,lead_id&order=id'),
    getAll(db, `notes?select=lead_id&content=like.${encodeURIComponent(QUOTE_PREFIX)}*&order=id`).catch(() => []),
    dailyReport({ db, url: new URL('http://x/?mode=week&weeks=6') })
  ]);
  const attn = await attention(db, B, today, { leads, acts, evs });
  const leadById = new Map(leads.map(l => [l.id, l]));
  const evBy = new Map(); for (const e of evs) { const x = evBy.get(e.lead_id); x ? x.push(e) : evBy.set(e.lead_id, [e]); }
  const actBy = new Map(); for (const a of acts) if (a.lead_id) { const x = actBy.get(a.lead_id); x ? x.push(a) : actBy.set(a.lead_id, [a]); }
  const quoted = new Set(quotes.map(q => q.lead_id));
  const flow = id => MAIN_FLOW.indexOf(S[id]);
  const uname = id => L.userName(id) || '未分配';
  const reached = l => Math.max(flow(l.stage_id), 0, ...(evBy.get(l.id) || []).filter(e => e.kind === 'stage' && !e.backfill).map(e => flow(e.to_stage)));
  const status = l => { const n = S[l.stage_id]; return n === '結案' ? 'lost' : (n === '等待' || n === '暫停') ? 'wait' : n === '簽約進件' ? 'won' : 'open'; };

  // ① 配出去的名單（期間內分配，陌開轉入不算）
  const cohort = new Map();
  for (const e of evs) {
    if (!(e.kind === 'assign' || e.kind === 'create') || !e.to_user) continue;
    const t = ms(e.at); if (t < F || t >= T) continue;
    const l = leadById.get(e.lead_id); if (!l || B.isCold(l)) continue;
    cohort.set(l.id + '|' + e.to_user, { l, uid: e.to_user, at: t });
  }
  const leadRow = (l, extra) => Object.assign({ id: l.id, name: l.name, owner: uname(l.user_id), stage: S[l.stage_id] || '' }, extra || {});
  const C = [...cohort.values()].map(c => {
    const ac = actBy.get(c.l.id) || [];
    const f = ac.find(a => ms(a.created_at) >= c.at - 60e3);
    const r = reached(c.l), st = status(c.l);
    const level = st === 'won' ? 5 : r >= 1 ? r + 1 : (f ? 1 : 0); // 0 配出去 1 已聯絡 2 約Demo 3 有望成交 4 議價中 5 成交
    const last = ac[ac.length - 1];
    return { uid: c.uid, l: c.l, level, st, ft: f ? (ms(f.created_at) - c.at) / 36e5 : null, src: B.srcName(c.l), last: last ? dayTW(last.created_at) : null };
  });
  const funnelOf = rows => {
    const n = k => rows.filter(r => r.level >= k);
    const lk = [0, 1, 2, 3, 4].map(k => {
      const at = rows.filter(r => r.level === k);
      const g = s => at.filter(r => (k === 0 ? true : r.st === s));
      if (k === 0) return at.length ? [{ k: 'nc', label: '沒聯絡', ids: at.map(r => r.l.id) }] : [];
      return [['lost', '結案'], ['wait', '等待'], ['open', '停留']].map(([s, lb]) => ({ k: s, label: lb, ids: g(s).map(r => r.l.id) })).filter(x => x.ids.length);
    });
    const ft = rows.map(r => r.ft).filter(x => x != null);
    const src = {}; rows.forEach(r => { src[r.src] = (src[r.src] || 0) + 1; });
    return { stages: [0, 1, 2, 3, 4, 5].map(k => n(k).map(r => r.l.id)), leaks: lk, ft: ft.length ? Math.round(median(ft) * 10) / 10 : null, src: Object.entries(src).sort((a, b) => b[1] - a[1]) };
  };
  const repIds = [...new Set(C.map(r => r.uid))];
  const funnel = { all: funnelOf(C) }; repIds.forEach(u => { funnel[u] = funnelOf(C.filter(r => r.uid === u)); });
  const names = {}; C.forEach(r => { names[r.l.id] = leadRow(r.l, { last: r.last, src: r.src }); });

  // ② 陌開
  const ccById = new Map(ccs.map(c => [c.id, c]));
  const CONNECTED = new Set(['interested', 'callback', 'sent']);
  const coldUsers = L.users.filter(u => u.cold_daily);
  const callRow = x => { const c = ccById.get(x.cold_call_id) || {}; return { name: c.company || '', time: toTW(x.called_at).slice(5), outcome: x.outcome, uid: x.user_id }; };
  const cold = coldUsers.map(u => {
    const my = logs.filter(x => x.user_id === u.id);
    const wr = wk.reps.find(r => r.user_id === u.id);
    const weeks = (wr ? wr.days : []).slice().reverse().map(d => ({ week: d.day, calls: d.calls, target: d.cold ? d.cold.target : null, waived: d.cold ? d.cold.deal_waived : false, carry: d.cold ? d.cold.carry : 0, cut: d.cold ? d.cold.demo_cut : 0 }));
    const inP = weeks.filter(w => w.week >= from && w.week <= to);
    const conv = ccs.filter(c => c.owner_id === u.id && c.status === 'converted' && ms(c.status_at) >= F && ms(c.status_at) < T);
    const mine = ccs.filter(c => c.owner_id === u.id);
    const openC = c => !['converted', 'interested', 'rejected', 'invalid'].includes(c.status);
    const nd = c => c.next_call_at ? String(c.next_call_at).slice(0, 10) : '';
    return {
      user_id: u.id, rep: u.full_name,
      calls: my.length, target: inP.reduce((s, w) => s + (w.target || 0), 0), carry: inP.length ? inP[0].carry : 0, cut: inP.reduce((s, w) => s + (w.cut || 0), 0), waived: inP.some(w => w.waived),
      list: { calls: my.map(callRow), conn: my.filter(x => CONNECTED.has(x.outcome)).map(callRow), sent: my.filter(x => x.outcome === 'sent').map(callRow), hot: my.filter(x => x.outcome === 'interested').map(callRow), conv: conv.map(c => ({ name: c.company, time: toTW(c.status_at).slice(5), outcome: 'converted' })) },
      weeks,
      pool: {
        mine: mine.filter(c => openC(c) && !(nd(c) && nd(c) <= today) && !['callback', 'sent'].includes(c.status)).map(c => c.company),
        today: mine.filter(c => openC(c) && nd(c) && nd(c) <= today).map(c => c.company),
        overdue: mine.filter(c => openC(c) && nd(c) && nd(c) < today).map(c => c.company)
      }
    };
  });
  const publicN = ccs.filter(c => !c.owner_id && !['converted', 'interested', 'rejected', 'invalid'].includes(c.status)).length;

  // ③ 業務努力
  const workdays = []; for (let d = from; d <= to; d = addDays(d, 1)) if (isWorkday(d)) workdays.push(d);
  const effort = L.users.map(u => {
    const myA = acts.filter(a => a.user_id === u.id && a.lead_id && ms(a.created_at) >= F && ms(a.created_at) < T);
    const myL = logs.filter(x => x.user_id === u.id);
    const myC = C.filter(r => r.uid === u.id);
    const daysOn = [...new Set(myA.map(a => dayTW(a.created_at)).concat(myL.map(x => dayTW(x.called_at))))].filter(isWorkday).length;
    const ft = myC.map(r => r.ft).filter(x => x != null);
    const trend = []; for (let i = 7; i >= 0; i--) { const s = addDays(ws, -7 * i), e = addDays(s, 7); trend.push(acts.filter(a => a.user_id === u.id && a.lead_id && dayTW(a.created_at) >= s && dayTW(a.created_at) < e).length); }
    if (!myA.length && !myL.length && !myC.length) return null;
    return {
      user_id: u.id, rep: u.full_name || u.email, acts: myA.length, calls: myL.length, cold_target: u.cold_daily ? (cold.find(c => c.user_id === u.id) || {}).target : null,
      assigned: myC.length, contacted: myC.filter(r => r.level >= 1).length, days: daysOn, workdays: workdays.filter(d => d <= today).length,
      ft: ft.length ? Math.round(median(ft) * 10) / 10 : null, trend,
      act_list: myA.slice(-60).reverse().map(a => ({ id: a.lead_id, name: leadById.get(a.lead_id)?.name || '', label: ACT_LABEL[a.type] || a.type, time: toTW(a.created_at).slice(5), content: brief(a.content) })),
      day_list: workdays.filter(d => d <= today).map(d => ({ day: d, acts: myA.filter(a => dayTW(a.created_at) === d).length, calls: myL.filter(x => dayTW(x.called_at) === d).length })),
      asg_list: myC.map(r => ({ id: r.l.id, name: r.l.name, ft: r.ft != null ? Math.round(r.ft * 10) / 10 : null }))
    };
  }).filter(Boolean);

  // ④ 被拒絕的原因
  const SKIP = new Set(['整批結案', '非TA']);
  const rej = ccs.filter(c => (c.status === 'rejected' || c.status === 'invalid') && ms(c.status_at) >= F && ms(c.status_at) < T && !SKIP.has(c.close_reason));
  const rc = {}; rej.forEach(c => { const k = c.close_reason || '未填'; (rc[k] ||= []).push({ name: c.company, uid: c.owner_id }); });
  const lost = leads.filter(l => S[l.stage_id] === '結案' && ms(l.lost_at) >= F && ms(l.lost_at) < T && !B.isCold(l));
  const bucket = l => quoted.has(l.id) ? 2 : reached(l) >= 1 ? 1 : 0;
  const rl = {}; lost.forEach(l => { const k = reasonCat(l.lost_reason); (rl[k] ||= [[], [], []])[bucket(l)].push({ id: l.id, name: l.name, owner: uname(l.user_id), uid: l.user_id, note: String(l.lost_reason || '').split(/[：:]/).slice(1).join('：').trim() }); });

  // ⑤ 要關注（現在）＋ ★ 名單這段期間有沒有往前
  const stars = leads.filter(l => l.watch && !['結案', '簽約進件'].includes(S[l.stage_id]) || (l.watch && (evBy.get(l.id) || []).some(e => e.kind === 'stage' && ms(e.at) >= F && ms(e.at) < T))).map(l => {
    const mv = (evBy.get(l.id) || []).filter(e => e.kind === 'stage' && ms(e.at) >= F && ms(e.at) < T);
    const a = (actBy.get(l.id) || []).filter(x => ms(x.created_at) >= F && ms(x.created_at) < T);
    return { id: l.id, name: l.name, owner: uname(l.user_id), uid: l.user_id, stage: S[l.stage_id] || '', note: l.watch_note || '', moved: mv.map(e => S[e.to_stage]).filter(Boolean), acts: a.length };
  });
  return {
    span, from, to, today, rules: ATTN_RULES,
    reps: L.users.filter(u => C.some(r => r.uid === u.id) || effort.some(e => e.user_id === u.id)).map(u => ({ user_id: u.id, rep: u.full_name || u.email, cold: !!u.cold_daily })),
    funnel, names, cold, public_pool: publicN, effort,
    reasons: { cold: Object.entries(rc).sort((a, b) => b[1].length - a[1].length), lost: rl },
    attention: attn.map(x => Object.assign({}, x, { owner: uname(x.owner_id) })), stars
  };
}

// 名單追蹤：近 N 天進來（非陌開）的名單 → 分配多久第一次聯絡、後來走到哪
async function intakeReport({ db, me, url }) {
  const L = await lookups(db);
  const nDays = Math.min(60, Math.max(3, +url.searchParams.get('days') || 14));
  const today = todayTW(), now = Date.now();
  const F = Date.parse(addDays(today, -(nDays - 1)) + 'T00:00:00+08:00');
  const iso = x => new Date(x).toISOString();
  const ms = t => t ? Date.parse(t) : NaN;
  const [sources, leads0, ccs] = await Promise.all([
    db.get('sources?select=id,name'),
    getAll(db, `leads?select=id,name,stage_id,source_id,user_id,created_at,arrived_at,lost_reason,next_contact_date,watch&or=(arrived_at.gte.${iso(F)},created_at.gte.${iso(F)})&order=id`),
    getAll(db, 'cold_calls?select=lead_id&lead_id=not.is.null&order=id')
  ]);
  const ccSrcId = sources.find(s => s.name === CC_SRC)?.id;
  const coldIds = new Set(ccs.map(c => c.lead_id));
  const arr = l => ms(l.arrived_at || l.created_at);
  const leads = leads0.filter(l => !coldIds.has(l.id) && l.source_id !== ccSrcId && arr(l) >= F);
  const ids = leads.map(l => l.id);
  let events = [], acts = [];
  for (let i = 0; i < ids.length; i += 80) {
    const ch = ids.slice(i, i + 80).join(',');
    const [ev, ac] = await Promise.all([
      getAll(db, `lead_events?select=lead_id,kind,to_stage,to_user,at,backfill&lead_id=in.(${ch})&order=at`),
      getAll(db, `activities?select=lead_id,type,user_id,content,created_at&lead_id=in.(${ch})&type=neq.note&order=created_at`)
    ]);
    events = events.concat(ev); acts = acts.concat(ac);
  }
  const S = Object.fromEntries(L.stages.map(s => [s.id, s.name]));
  const flow = id => MAIN_FLOW.indexOf(S[id]);
  const srcName = id => sources.find(s => s.id === id)?.name || '未填來源';
  const h = (a, b) => Math.round((b - a) / 36e5 * 10) / 10;
  const rows = leads.map(l => {
    const ev = events.filter(e => e.lead_id === l.id);
    const ac = acts.filter(a => a.lead_id === l.id);
    const a0 = arr(l);
    // 分配時間：最後一次指派給現在這位業務（建立時就指定也算）
    const asg = ev.filter(e => (e.kind === 'assign' || e.kind === 'create') && e.to_user && e.to_user === l.user_id).pop();
    const asgAt = asg ? Math.max(ms(asg.at), a0) : (l.user_id ? a0 : null);
    const first = asgAt != null ? ac.find(a => ms(a.created_at) >= asgAt - 60e3) : null;
    const mx = Math.max(flow(l.stage_id), 0, ...ev.filter(e => e.kind === 'stage' && !e.backfill).map(e => flow(e.to_stage)));
    const last = ac[ac.length - 1];
    return {
      id: l.id, name: l.name, owner: l.user_id ? L.userName(l.user_id) || '未知' : null, source: srcName(l.source_id),
      arrived: toTW(iso(a0)), day: toTW(iso(a0)).slice(0, 10),
      assign_hours: asgAt != null ? h(a0, asgAt) : null,
      first_touch_hours: first ? h(asgAt, ms(first.created_at)) : null,
      waiting_hours: asgAt != null && !first ? h(asgAt, now) : null,
      touches: ac.length, stage: S[l.stage_id] || null, furthest: MAIN_FLOW[mx] || null,
      lost_reason: l.lost_reason || null, star: !!l.watch,
      last: last ? { when: toTW(last.created_at).slice(5), text: String(last.content || '').replace(AI_TAG, '').replace(/\s+/g, ' ').trim().slice(0, 80) } : null,
      days_since_touch: last ? Math.floor((now - ms(last.created_at)) / 864e5) : null
    };
  }).sort((a, b) => (a.arrived < b.arrived ? 1 : -1));
  const days = [];
  for (let i = 0; i < nDays; i++) {
    const d = addDays(today, -i), rs = rows.filter(r => r.day === d);
    if (!rs.length) continue;
    const ft = rs.map(r => r.first_touch_hours).filter(x => x != null);
    days.push({
      day: d, n: rs.length, unassigned: rs.filter(r => !r.owner).length, contacted: rs.filter(r => r.first_touch_hours != null).length,
      first_touch_median: ft.length ? Math.round(median(ft) * 10) / 10 : null,
      demo: rs.filter(r => MAIN_FLOW.indexOf(r.furthest) >= 1).length, lost: rs.filter(r => r.stage === '結案').length,
      leads: rs
    });
  }
  const ftAll = rows.map(r => r.first_touch_hours).filter(x => x != null);
  return {
    range: { from: addDays(today, -(nDays - 1)), to: today, days: nDays },
    total: { n: rows.length, contacted: ftAll.length, first_touch_median: ftAll.length ? Math.round(median(ftAll) * 10) / 10 : null, within_24h: ftAll.filter(x => x <= 24).length, demo: rows.filter(r => MAIN_FLOW.indexOf(r.furthest) >= 1).length },
    days,
    note: '只算非陌開來源的名單；以名單「進來時間」(arrived_at) 分天。首次聯絡＝分配給現在這位業務之後的第一筆活動（不含備註）。'
  };
}
async function weeklyReport({ db, me, url }) {
  const L = await lookups(db);
  const ws = url.searchParams.get('week_start');
  const from = isDate(ws) ? weekStartOf(ws) : addDays(weekStartOf(todayTW()), -7);
  const to = addDays(from, 6);
  const detail = ['1', 'true'].includes(url.searchParams.get('detail') || '');
  const F = Date.parse(from + 'T00:00:00+08:00'), T = Date.parse(addDays(to, 1) + 'T00:00:00+08:00'), P = F - 7 * 864e5;
  const iso = x => new Date(x).toISOString();
  const C0 = F - 77 * 864e5; // 近 12 週（含本週）
  const C4 = F - 21 * 864e5; // 近 4 週
  const ms = t => t ? Date.parse(t) : NaN;
  const inR = (a, b) => t => { const x = ms(t); return x >= a && x < b; };
  const inWk = inR(F, T), inPrev = inR(P, F), inCohort = inR(C0, T), in4 = inR(C4, T);
  const month = to.slice(0, 7);
  const dim = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
  const today = todayTW(), now = Date.now();

  const safe = p => p.catch(() => []);
  const [sources, leads, events, ccs, logs, kpis, deals, acts, touches, quotes, cts] = await Promise.all([
    db.get('sources?select=id,name'),
    getAll(db, 'leads?select=id,name,stage_id,source_id,user_id,created_at,lost_reason,lost_at,next_contact_date,expected_total,flag,industry,product_type,watch,watch_note&order=id'),
    getAll(db, `lead_events?select=lead_id,kind,from_stage,to_stage,to_user,at,backfill&at=lt.${iso(T)}&order=at`),
    getAll(db, 'cold_calls?select=id,company,owner_id,status,status_at,close_reason,close_note,sales_note,lead_id,industry&order=id'),
    getAll(db, `call_logs?select=cold_call_id,outcome,note,user_id,called_at&called_at=gte.${iso(P)}&called_at=lt.${iso(T)}&order=id`),
    db.get(`cc_kpis?select=user_id,kind,target,min_calls&month=eq.${month}`),
    db.rpc('weekly_deals', { p_from: addDays(from, -7), p_to: to }),
    db.get(`activities?select=user_id,lead_id,type,content,created_at&created_at=gte.${iso(P)}&created_at=lt.${iso(T)}&order=created_at&limit=5000`),
    getAll(db, `activities?select=lead_id,created_at&created_at=gte.${iso(T - 200 * 864e5)}&lead_id=not.is.null&type=neq.note&order=id`),
    safe(getAll(db, `notes?select=lead_id&content=like.${encodeURIComponent(QUOTE_PREFIX)}*&order=id`)),
    safe(db.get('contracts?select=id,name,account_id,end_date,remind_days,signed_date,amount,installments,sales_user_id,user_id,accounts(name,lead_id,status)&limit=1000'))
  ]);

  const S = Object.fromEntries(L.stages.map(s => [s.id, s.name]));
  const sid = n => L.stageByName(n)?.id;
  const CLOSED = sid('結案'), WON = sid('簽約進件'), WAIT = sid('等待');
  const isOpen = l => l.stage_id !== CLOSED && l.stage_id !== WON;
  const leadById = new Map(leads.map(l => [l.id, l]));
  const ccByLead = new Map(ccs.filter(c => c.lead_id).map(c => [c.lead_id, c]));
  const ccSrcId = sources.find(s => s.name === CC_SRC)?.id;
  const srcName = id => sources.find(s => s.id === id)?.name || '未填來源';
  const isCold = l => ccByLead.has(l.id) || (ccSrcId && l.source_id === ccSrcId);
  const coldRep = l => ccByLead.get(l.id)?.owner_id || l.user_id;
  const uname = id => id ? (L.userName(id) || '未知') : '未分配';
  const indOf = l => l.industry || (() => { const x = indNorm(l.product_type).industry; return x && x !== '其他' ? x : null; })() || indNorm(ccByLead.get(l.id)?.industry).industry || industryGuess(l.name) || '未分類';
  const evBy = new Map();
  for (const e of events) { const a = evBy.get(e.lead_id); a ? a.push(e) : evBy.set(e.lead_id, [e]); }
  const actTimes = new Map(); // lead → 排序好的活動時間
  for (const a of touches) { const t = ms(a.created_at); const x = actTimes.get(a.lead_id); x ? x.push(t) : actTimes.set(a.lead_id, [t]); }
  for (const a of acts) if (a.lead_id && a.type !== 'note') { const t = ms(a.created_at); const x = actTimes.get(a.lead_id); x ? x.push(t) : actTimes.set(a.lead_id, [t]); }
  for (const v of actTimes.values()) v.sort((a, b) => a - b);
  const lastTouch = l => { const a = actTimes.get(l.id); return a ? a[a.length - 1] : null; };
  const firstTouchAfter = (id, t) => (actTimes.get(id) || []).find(x => x >= t) ?? null;
  const quoted = new Set(quotes.map(q => q.lead_id));
  const flowIdx = id => MAIN_FLOW.indexOf(S[id]);
  const stageEvs = l => (evBy.get(l.id) || []).filter(e => e.kind === 'stage');
  const stageSince = l => { const e = stageEvs(l).filter(e => e.to_stage === l.stage_id).pop(); return e ? ms(e.at) : null; };
  // 某時間點名單在哪個階段（不知道就 undefined）
  const stageAt = (l, t) => {
    if (ms(l.created_at) >= t) return null;
    const ev = stageEvs(l);
    const before = ev.filter(e => ms(e.at) < t).pop();
    if (before) return before.to_stage;
    const after = ev.find(e => ms(e.at) >= t);
    if (after) return after.from_stage || undefined;
    const cr = (evBy.get(l.id) || []).find(e => e.kind === 'create' && !e.backfill);
    return cr?.to_stage || l.stage_id;
  };
  const days = t => t ? Math.floor((now - t) / 864e5) : null;
  const used = new Set();
  const ref = ids => { ids.forEach(i => used.add(i)); return ids; };
  const brief = l => {
    const ss = stageSince(l), lt = lastTouch(l);
    return {
      name: l.name, stage: S[l.stage_id] || null, owner: uname(l.user_id), source: isCold(l) ? '陌開' : srcName(l.source_id), source_id: l.source_id || null,
      industry: indOf(l), industry_set: !!l.industry,
      next: l.next_contact_date || null, overdue: !!(l.next_contact_date && l.next_contact_date < today && isOpen(l)),
      days_in_stage: ss ? days(ss) : null, days_since_touch: lt ? days(lt) : null, age: days(ms(l.created_at)),
      quoted: quoted.has(l.id), flag: l.flag || null, star: !!l.watch, star_note: l.watch_note || null, expected: l.expected_total || null, lost_reason: l.lost_reason || null
    };
  };

  // 分配（陌開轉的不算）
  const lastAssign = pred => {
    const m = new Map();
    for (const e of events) if ((e.kind === 'assign' || e.kind === 'create') && e.to_user && pred(e.at)) {
      const l = leadById.get(e.lead_id); if (l && !isCold(l)) m.set(e.lead_id, e);
    }
    return m;
  };
  const asgWk = lastAssign(inWk), asgPrev = lastAssign(inPrev), asgCohort = lastAssign(inCohort), asg4 = lastAssign(in4);
  const dealsAll = (deals || []).map(d => ({
    company: d.company, owner: uname(d.sales_user_id), user_id: d.sales_user_id, date: d.signed, category: d.deal_category || null,
    plan: d.title || null, items: (d.items || []).filter(Boolean), lead_id: d.lead_id,
    ...(me.role === 'admin' ? { amount: d.amount, monthly_fee: d.monthly_fee } : {})
  }));
  const dealsWk = dealsAll.filter(d => d.date >= from && d.date <= to), dealsPrev = dealsAll.filter(d => d.date < from);
  dealsWk.forEach(d => d.lead_id && ref([d.lead_id]));
  const nl = leads.filter(l => inWk(l.created_at));
  const lostWk = leads.filter(l => l.stage_id === CLOSED && inWk(l.lost_at));
  const openLeads = leads.filter(isOpen);
  const stageEvIn = pred => events.filter(e => e.kind === 'stage' && pred(e.at));
  const evWk = stageEvIn(inWk), evPrev = stageEvIn(inPrev);

  // 1) 新增線索
  const bySrc = {};
  for (const l of nl) {
    const cold = isCold(l), k = cold ? '陌開' : srcName(l.source_id);
    const g = bySrc[k] ||= { source: k, n: 0, by_rep: {}, leads: [] };
    g.n++; g.leads.push(l.id);
    if (cold) { const r = uname(coldRep(l)); g.by_rep[r] = (g.by_rep[r] || 0) + 1; }
  }
  for (const k of SRC_ORDER) bySrc[k] ||= { source: k, n: 0, by_rep: {}, leads: [] };
  const srcRank = k => { const i = SRC_ORDER.indexOf(k); return i < 0 ? (k === '未填來源' ? 100 : 50) : i; };
  const newLeads = { total: nl.length, by_source: Object.values(bySrc).sort((a, b) => srcRank(a.source) - srcRank(b.source)).map(g => ({ ...g, leads: ref(g.leads) })), by_industry: shareOf(nl.map(indOf)) };

  // 2) 分配
  const asgByRep = {};
  for (const [lid, e] of asgWk) (asgByRep[uname(e.to_user)] ||= []).push(lid);
  const assigned = { total: asgWk.size, by_rep: Object.entries(asgByRep).map(([rep, ids]) => ({ rep, n: ids.length, leads: ref(ids) })).sort((a, b) => b.n - a.n) };

  // 4) 結案
  const lost = { total: lostWk.length, reasons: shareOf(lostWk.map(l => reasonCat(l.lost_reason))), leads: ref(lostWk.map(l => l.id)) };

  // 5) 進行中：業務 × 階段、產業 × 階段
  const cols = ['新名單', '約Demo', '有望成交', '議價中', '等待'].filter(n => sid(n))
    .concat(L.stages.map(s => s.name).filter(n => !['新名單', '約Demo', '有望成交', '議價中', '等待', '結案', '簽約進件'].includes(n)));
  const matrixBy = (ls, keyOf) => {
    const rows = {};
    for (const l of ls) {
      const k = keyOf(l), r = rows[k] ||= { key: k, cells: Object.fromEntries(cols.map(c => [c, []])), total: 0 };
      (r.cells[S[l.stage_id] || '新名單'] ||= []).push(l.id); r.total++;
    }
    const out = Object.values(rows).sort((a, b) => (a.key === '未分配' || a.key === '未分類') - (b.key === '未分配' || b.key === '未分類') || b.total - a.total);
    out.forEach(r => Object.values(r.cells).forEach(ref));
    return out;
  };
  const open = {
    total: openLeads.length, cols,
    rows: matrixBy(openLeads, l => uname(l.user_id)).map(r => ({ ...r, rep: r.key })),
    by_industry: matrixBy(openLeads, indOf),
    col_totals: Object.fromEntries(cols.map(c => [c, openLeads.filter(l => (S[l.stage_id] || '新名單') === c).length]))
  };

  // 轉換率：近 12 週（到過下一關）＋ 這週（期初在該關或這週進來的，這週往前推進的比例）
  // 漏斗：每家名單以「歷史上最接近成交的階段」記錄，結案就算在那一關掉件。
  // 洗 Demo 只會讓後面的成交率變低；拖錯又馬上拖回、填寫框取消退回（10 分鐘內退回）不算。
  const KEY = ['新名單', '約Demo', '議價中', '簽約進件'];
  const NOISE_MS = 10 * 60 * 1000;
  const realEvs = l => {
    const ev = stageEvs(l);
    return ev.filter((e, k) => {
      if (e.backfill) return true;
      const nx = ev[k + 1];
      return !(nx && !nx.backfill && ms(nx.at) - ms(e.at) < NOISE_MS && flowIdx(nx.to_stage) < flowIdx(e.to_stage));
    });
  };
  const realEvSet = new Set(leads.flatMap(l => realEvs(l)));
  // 這週「進到某階段」：同一家只算一次，10 分鐘內拖回的不算
  const movedIn = (evs, uid, stageId) => new Set(evs.filter(e => e.to_user === uid && e.to_stage === stageId && realEvSet.has(e) && leadById.has(e.lead_id)).map(e => e.lead_id));
  const maxStage = l => Math.max(flowIdx(l.stage_id), 0, ...realEvs(l).map(e => flowIdx(e.to_stage)));
  const reached = maxStage;
  const firstReach = (l, i) => { const e = realEvs(l).find(e => !e.backfill && flowIdx(e.to_stage) >= i); return e ? ms(e.at) : null; };
  const funnelOf = ls => {
    const mx = new Map(ls.map(l => [l.id, maxStage(l)]));
    const lv = KEY.map(k => MAIN_FLOW.indexOf(k));
    return {
      n: ls.length,
      steps: KEY.slice(0, -1).map((A, j) => {
        const ia = lv[j], ib = lv[j + 1];
        const base = ls.filter(l => mx.get(l.id) >= ia), adv = base.filter(l => mx.get(l.id) >= ib);
        const stuck = base.filter(l => mx.get(l.id) < ib); // 最遠停在這一段
        const lst = stuck.filter(l => l.stage_id === CLOSED), wt = stuck.filter(l => l.stage_id === WAIT);
        return { from: A, to: KEY[j + 1], base: base.length, advanced: adv.length, rate: pctOf(adv.length, base.length), lost: lst.length, lost_rate: pctOf(lst.length, base.length), wait: wt.length, open: stuck.length - lst.length - wt.length, leads: ref(adv.map(l => l.id)), lost_leads: ref(lst.map(l => l.id)), stuck_leads: ref(stuck.filter(l => l.stage_id !== CLOSED).map(l => l.id)) };
      })
    };
  };
  // 這週動態：這週第一次走到各關的家數、這週結案（依最遠走到哪關）
  const weekMoves = ls => {
    const out = KEY.slice(1).map(k => { const i = MAIN_FLOW.indexOf(k); const hit = ls.filter(l => inWk(firstReach(l, i))); return { stage: k, n: hit.length, leads: ref(hit.map(l => l.id)) }; });
    const lostWk2 = ls.filter(l => l.stage_id === CLOSED && inWk(l.lost_at));
    const by = {}; lostWk2.forEach(l => { const k = MAIN_FLOW[maxStage(l)] || '新名單'; (by[k] ||= []).push(l.id); });
    return { reached: out, lost: Object.entries(by).map(([stage, ids]) => ({ stage, n: ids.length, leads: ref(ids) })) };
  };
  const cohortLeads = leads.filter(l => inCohort(l.created_at) || asgCohort.has(l.id));
  // 來源分析：近 12 週新進的名單，各來源走到哪
  const srcOf = l => isCold(l) ? '陌開' : srcName(l.source_id);
  const srcStats = (() => {
    const ls = leads.filter(l => inCohort(l.created_at)), g = {};
    ls.forEach(l => { (g[srcOf(l)] ||= []).push(l); });
    return Object.entries(g).map(([source, a]) => {
      const demo = a.filter(l => maxStage(l) >= 1), won = a.filter(l => l.stage_id === WON), lost = a.filter(l => l.stage_id === CLOSED);
      return { source, n: a.length, leads: ref(a.map(l => l.id)), demo: demo.length, demo_leads: ref(demo.map(l => l.id)), won: won.length, won_leads: ref(won.map(l => l.id)),
        lost: lost.length, lost_leads: ref(lost.map(l => l.id)), open: a.filter(isOpen).length,
        demo_rate: pctOf(demo.length, a.length), won_rate: pctOf(won.length, a.length), lost_reasons: shareOf(lost.map(l => reasonCat(l.lost_reason))).slice(0, 3) };
    }).sort((a, b) => b.n - a.n);
  })();
  const cohort4 = leads.filter(l => in4(l.created_at) || asg4.has(l.id));

  // 續約、收款（原「數據」頁）
  const renewals = [], dues = [];
  for (const c of cts || []) {
    const acc = c.accounts || {};
    if (acc.status === 'terminated' || /作廢/.test(c.name || '')) continue;
    const who = uname(c.sales_user_id || c.user_id);
    if (c.end_date) {
      const d = Math.round((Date.parse(c.end_date) - Date.parse(today)) / 864e5);
      if (d >= -14 && d <= (c.remind_days ?? 30)) renewals.push({ company: acc.name || c.name, owner: who, end_date: c.end_date, days: d, lead_id: acc.lead_id || null });
    }
    ctInst(c).forEach(p => {
      if (p.paid_date || /作廢/.test(p.label || '')) return;
      const due = p.due_date || c.signed_date; if (!due) return;
      const d = Math.round((Date.parse(due) - Date.parse(today)) / 864e5);
      if (d <= 14) dues.push({ company: acc.name || c.name, owner: who, label: p.label || '', due_date: due, days: d, lead_id: acc.lead_id || null, ...(me.role === 'admin' ? { amount: Number(p.amount) || 0 } : {}) });
    });
  }
  renewals.sort((a, b) => a.days - b.days); dues.sort((a, b) => a.days - b.days);

  // ── 各業務 ──
  const kp = (uid, kind) => kpis.find(k => k.kind === kind && k.user_id === uid) || kpis.find(k => k.kind === kind && !k.user_id);
  const perWeek = t => t ? Math.round(t * 7 / dim) : null;
  const demoId = sid('約Demo');
  const metricsOf = (u, inW, asgMap, evW, dealList) => {
    const a = acts.filter(x => x.user_id === u.id && inW(x.created_at));
    const lg = logs.filter(x => x.user_id === u.id && inW(x.called_at));
    return {
      activities: a.length, companies: new Set(a.map(x => x.lead_id).filter(Boolean)).size,
      calls: lg.length, called: new Set(lg.map(x => x.cold_call_id)).size,
      cold_converted: leads.filter(l => inW(l.created_at) && isCold(l) && coldRep(l) === u.id).length,
      assigned: [...asgMap.values()].filter(e => e.to_user === u.id).length,
      demo_in: movedIn(evW, u.id, demoId).size,
      deals: dealList.filter(d => d.user_id === u.id).length,
      lost: leads.filter(l => l.user_id === u.id && l.stage_id === CLOSED && inW(l.lost_at)).length
    };
  };
  const reps = [];
  for (const u of L.users) {
    const cur = metricsOf(u, inWk, asgWk, evWk, dealsWk), prev = metricsOf(u, inPrev, asgPrev, evPrev, dealsPrev);
    const mine = openLeads.filter(l => l.user_id === u.id);
    const hasKpi = kpis.some(k => k.user_id === u.id);
    if (!mine.length && !Object.values(cur).some(Boolean) && !Object.values(prev).some(Boolean) && !hasKpi) continue;

    // 陌開
    const myLogs = logs.filter(x => x.user_id === u.id && inWk(x.called_at));
    const conv = nl.filter(l => isCold(l) && coldRep(l) === u.id);
    const ended = ccs.filter(c => c.owner_id === u.id && (c.status === 'rejected' || c.status === 'invalid') && !['整批結案', '非TA'].includes(c.close_reason) && inWk(c.status_at));
    const kC = kp(u.id, 'calls'), kV = kp(u.id, 'conv'), kR = kp(u.id, 'rate');
    const OUT = { interested: '有興趣', callback: '再聯絡', reject: '婉拒', no_answer: '沒人接', gatekeeper: '沒找到窗口', invalid: '空號' };
    const outcomes = shareOf(myLogs.map(x => OUT[x.outcome] || x.outcome));
    const ccById = new Map(ccs.map(c => [c.id, c]));
    const lastLog = new Map();
    for (const x of logs) if (x.note && x.user_id === u.id) lastLog.set(x.cold_call_id, x);
    const clip = t => { const c = String(t || '').replace(/\s+/g, ' ').trim(); return c.length > 160 ? c.slice(0, 160) + '…' : c; };
    const callList = myLogs.map(x => ({ company: ccById.get(x.cold_call_id)?.company || '', group: OUT[x.outcome] || x.outcome, when: toTW(x.called_at).slice(5, 16), note: clip(x.note) })).reverse();

    // 分配
    const myAsg = [...asgWk.entries()].filter(([, e]) => e.to_user === u.id);
    const myCohortAsg = [...asgCohort.entries()].filter(([, e]) => e.to_user === u.id);
    const speed = myCohortAsg.map(([id, e]) => { const t = firstTouchAfter(id, ms(e.at)); return t != null ? (t - ms(e.at)) / 36e5 : null; }).filter(x => x != null);
    const notTouched = myAsg.filter(([id, e]) => firstTouchAfter(id, ms(e.at)) == null).map(([id]) => id);
    const asgLeads = myAsg.map(([id]) => leadById.get(id)).filter(Boolean);

    // 開發：各階段 + 這個階段該盯的事
    const by = st => mine.filter(l => (S[l.stage_id] || '新名單') === st);
    const ids = ls => ref(ls.map(l => l.id));
    const stale = (ls, d) => ls.filter(l => { const t = lastTouch(l); return !t || days(t) >= d; });
    const overdue = ls => ls.filter(l => l.next_contact_date && l.next_contact_date < today);
    const noNext = ls => ls.filter(l => !l.next_contact_date);
    const sumExp = ls => ls.reduce((s, l) => s + (Number(l.expected_total) || 0), 0);
    const focusOf = (st, ls) => {
      const F_ = [];
      const add = (label, arr, tone) => F_.push({ label, n: arr.length, leads: ids(arr), tone: tone || '' });
      if (st === '新名單') { add('沒聯絡過', ls.filter(l => !lastTouch(l)), 'bad'); add('超過 3 天沒動', stale(ls, 3), 'warn'); }
      else if (st === '約Demo') { add('逾期', overdue(ls), 'bad'); add('沒排下次', noNext(ls), 'warn'); add('7 天沒聯絡', stale(ls, 7), 'warn'); }
      else if (st === '有望成交' || st === '議價中') { add('已報價', ls.filter(l => quoted.has(l.id)), 'good'); add('沒報價', ls.filter(l => !quoted.has(l.id)), st === '議價中' ? 'bad' : 'warn'); add('7 天沒聯絡', stale(ls, 7), 'bad'); add('逾期', overdue(ls), 'bad'); }
      else if (st === '等待') { const wk = addDays(today, 7); add('7 天內要聯絡', ls.filter(l => l.next_contact_date && l.next_contact_date >= today && l.next_contact_date <= wk), 'good'); add('逾期', overdue(ls), 'bad'); add('沒排下次', noNext(ls), 'bad'); }
      return F_.filter(f => f.n || f.tone === 'good');
    };
    const stages = cols.map(c => {
      const ls = by(c), exp = sumExp(ls);
      return { stage: c, n: ls.length, moved_in: movedIn(evWk, u.id, sid(c)).size, leads: ids(ls), focus: focusOf(c, ls), expected: exp || null };
    });
    const myDeals = dealsWk.filter(d => d.user_id === u.id);
    const myLost = lostWk.filter(l => l.user_id === u.id);

    // 需要主管關注
    const att = [];
    for (const l of mine) {
      const st = S[l.stage_id], t = lastTouch(l), why = [];
      let w = 0;
      if (l.flag === 'help') { why.push('需協助'); w += 50; }
      if ((st === '議價中' || st === '有望成交') && (!t || days(t) >= 7)) { why.push((t ? days(t) + ' 天' : '從未') + '沒聯絡'); w += st === '議價中' ? 40 : 30; }
      if (l.next_contact_date && l.next_contact_date < today) { const d = Math.round((Date.parse(today) - Date.parse(l.next_contact_date)) / 864e5); if (d >= 3) { why.push('逾期 ' + d + ' 天'); w += Math.min(25, 10 + d); } }
      if (st === '新名單' && !t && days(ms(l.created_at)) >= 3) { why.push('進來 ' + days(ms(l.created_at)) + ' 天沒聯絡'); w += 20; }
      if (st === '等待' && !l.next_contact_date) { why.push('等待沒排日期'); w += 10; }
      if (st === '議價中' && !quoted.has(l.id)) { why.push('議價中沒報價單'); w += 10; }
      if (l.flag === 'key' && why.length) w += 15;
      if (l.watch && why.length) { w += 30; why.unshift('★ 主管關注'); }
      if (why.length) att.push({ id: l.id, why, w });
    }
    att.sort((a, b) => b.w - a.w);
    const attention = att.slice(0, 10).map(a => ({ lead: ref([a.id])[0], why: a.why }));

    const myCohort = cohortLeads.filter(l => l.user_id === u.id || (isCold(l) && coldRep(l) === u.id));
    const myActs = acts.filter(a => a.user_id === u.id && inWk(a.created_at));
    const won12 = myCohort.filter(l => l.stage_id === WON);
    const cycle = median(won12.map(l => { const e = stageEvs(l).find(e => e.to_stage === WON); return e ? (ms(e.at) - ms(l.created_at)) / 864e5 : null; }).filter(x => x != null && x >= 0));
    reps.push({
      rep: u.full_name, user_id: u.id,
      kpi: { cur, prev },
      cold: {
        target_week: perWeek(kC?.target), target_month: kC?.target ?? null,
        conv_target_week: perWeek(kV?.target), conv_target_month: kV?.target ?? null, rate_target: kR?.target ?? null,
        called: new Set(myLogs.map(x => x.cold_call_id)).size, dials: myLogs.length, outcomes,
        converted: conv.length, converted_leads: ref(conv.map(l => l.id)), conv_rate: pctOf(conv.length, new Set(myLogs.map(x => x.cold_call_id)).size),
        ended: ended.length, end_reasons: shareOf(ended.map(c => c.close_reason || (c.status === 'invalid' ? '空號／無效' : '未填'))),
        ended_list: ended.sort((a, b) => ms(b.status_at) - ms(a.status_at)).map(c => ({ company: c.company || '', group: c.close_reason || (c.status === 'invalid' ? '空號／無效' : '未填'), when: toTW(c.status_at).slice(5, 16), note: clip([c.close_note, lastLog.get(c.id)?.note, c.sales_note].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join('｜')) })),
        call_list: callList
      },
      assigned: {
        n: asgLeads.length, leads: ref(asgLeads.map(l => l.id)),
        reached_demo: asgLeads.filter(l => reached(l) >= 1).length,
        lost: asgLeads.filter(l => l.stage_id === CLOSED).length,
        lost_reasons: shareOf(asgLeads.filter(l => l.stage_id === CLOSED).map(l => reasonCat(l.lost_reason))),
        not_touched: ref(notTouched),
        first_touch_hours_median: speed.length ? Math.round(median(speed)) : null,
        last_12w: { n: myCohortAsg.length, demo_rate: pctOf(myCohortAsg.filter(([id]) => reached(leadById.get(id)) >= 1).length, myCohortAsg.length), lost_rate: pctOf(myCohortAsg.filter(([id]) => leadById.get(id)?.stage_id === CLOSED).length, myCohortAsg.length) }
      },
      pipeline: {
        open: mine.length, stages,
        won: { n: myDeals.length, list: myDeals },
        lost: { n: myLost.length, reasons: shareOf(myLost.map(l => reasonCat(l.lost_reason))), leads: ids(myLost) },
        expected_hot: sumExp(mine.filter(l => ['有望成交', '議價中'].includes(S[l.stage_id]))) || null,
        key: mine.filter(l => l.flag === 'key').length, help: mine.filter(l => l.flag === 'help').length,
        starred: ref(mine.filter(l => l.watch).map(l => l.id)),
        overdue: overdue(mine).length, overdue_leads: ids(overdue(mine)),
        hot_leads: ids(mine.filter(l => ['有望成交', '議價中'].includes(S[l.stage_id]))),
        demo_in_leads: ref([...movedIn(evWk, u.id, demoId)]), no_next_date: mine.filter(l => !l.next_contact_date && S[l.stage_id] !== '新名單').length,
        by_industry: matrixBy(mine, indOf)
      },
      attention,
      funnel_4w: funnelOf(cohort4.filter(l => l.user_id === u.id || (isCold(l) && coldRep(l) === u.id))), week_moves: weekMoves(leads.filter(l => l.user_id === u.id)),
      funnel_12w: funnelOf(myCohort), cycle_days_median: cycle != null ? Math.round(cycle) : null,
      activity: {
        n: myActs.length, by_type: shareOf(myActs.map(a => ACTIVITY_TYPES[a.type] || a.type)).map(x => ({ type: x.reason, n: x.n })),
        log: myActs.slice(-80).reverse().map(a => ({ when: toTW(a.created_at), lead: a.lead_id && leadById.has(a.lead_id) ? ref([a.lead_id])[0] : null, company: leadById.get(a.lead_id)?.name || null, type: ACTIVITY_TYPES[a.type] || a.type, content: String(a.content || '').replace(AI_TAG, '').slice(0, detail ? 400 : 160) }))
      }
    });
  }
  reps.sort((a, b) => b.pipeline.open - a.pipeline.open);

  const leadsOut = {};
  for (const id of used) { const l = leadById.get(id); if (l) leadsOut[id] = brief(l); }
  // 每家最新一筆紀錄（列表上快速看）
  const idList = Object.keys(leadsOut);
  for (let i = 0; i < idList.length; i += 80) {
    const part = idList.slice(i, i + 80);
    const rows = await db.get(`activities?select=lead_id,type,content,created_at&lead_id=in.(${part.join(',')})&order=created_at.desc&limit=2000`).catch(() => []);
    for (const a of rows) {
      const x = leadsOut[a.lead_id]; if (!x || x.last) continue;
      const c = String(a.content || '').replace(AI_TAG, '').replace(/\s+/g, ' ').trim();
      x.last = { when: toTW(a.created_at).slice(5, 10).replace('-', '/'), type: ACTIVITY_TYPES[a.type] || a.type, text: c.length > 90 ? c.slice(0, 90) + '…' : c };
    }
  }
  return {
    week: { from, to, label: `${from.slice(5).replace('-', '/')}（六）～ ${to.slice(5).replace('-', '/')}（五）` },
    viewer: { name: me.name, role: me.role },
    sources: sources.map(s => ({ id: s.id, name: s.name })), industries: CC_INDUSTRIES,
    overall: {
      new_leads: newLeads, assigned, deals: { companies: new Set(dealsWk.map(d => d.company)).size, list: dealsWk }, lost, open,
      funnel_4w: funnelOf(cohort4), funnel_12w: funnelOf(cohortLeads), week_moves: weekMoves(leads), week_tracked: T > Date.parse('2026-11-08T00:00:00+08:00'),
      source_12w: srcStats,
      team: reps.map(r => ({ rep: r.rep, user_id: r.user_id, ...r.kpi.cur, open: r.pipeline.open, overdue: r.pipeline.overdue, help: r.pipeline.help, first_touch_hours: r.assigned.first_touch_hours_median })),
      renewals, dues,
      starred: ref(openLeads.filter(l => l.watch).map(l => l.id))
    },
    reps, leads: leadsOut,
    notes: [
      '漏斗：每家名單以歷史上最接近成交的階段記錄（往前走過就算，跳關視同走過），結案就算在那一段掉件；10 分鐘內拖回的視為拖錯不算。近 4 週／近 12 週＝這段期間新進或分配的名單。week_moves＝這週第一次走到各關的家數與這週結案（依最遠走到哪關）。',
      '階段歷程從 2026-11-08 起由系統自動記錄；之前只補得到建立、結案、成交，所以更早的週數字偏少。',
      '分配＝非陌開來源的名單被指定負責業務；陌開轉的算在陌開。kpi.prev 是前一週同樣的數字。',
      '陌開週目標＝月目標 × 7 ÷ 當月天數。首次聯絡＝分配後到第一筆活動紀錄的小時數（中位數）。'
    ]
  };
}

// ───────────────────────── OpenAPI（給 GPT Actions）─────────────────────────
function openapi(origin) {
  const id = { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' }, description: '名單 id（先用 searchLeads 取得）' };
  const owner = { name: 'owner', in: 'query', required: false, schema: { type: 'string' }, description: '僅主管有效：業務姓名，或 all 代表全隊' };
  const ok = { '200': { description: 'OK', content: { 'application/json': { schema: { type: 'object', additionalProperties: true } } } } };
  const body = (props, required = []) => ({ required: true, content: { 'application/json': { schema: { type: 'object', properties: props, required } } } });
  return {
    openapi: '3.1.0',
    info: { title: 'SaleFlow CRM', version: '1.0.0', description: '奧德上 SaleFlow CRM：查名單、記活動、更新下次聯絡日與階段、主管報表。時間一律台北時間。' },
    servers: [{ url: origin }],
    paths: {
      '/api/me': { get: { operationId: 'getMe', summary: '取得目前登入者、今天日期（台北）、可用階段與活動類型。每段對話開始先呼叫一次。', responses: ok } },
      '/api/leads': {
        get: { operationId: 'searchLeads', summary: '用公司名/簡稱/統編/聯絡人姓名或電話搜尋名單', parameters: [{ name: 'q', in: 'query', required: true, schema: { type: 'string' } }], responses: ok },
        post: {
          operationId: 'createLead', summary: '新增一筆名單（會自動檢查統編與相近名稱是否重複）', 'x-openai-isConsequential': true,
          requestBody: body({
            name: { type: 'string', description: '公司名稱' }, tax_id: { type: 'string', description: '8 碼統編（選填）' },
            stage: { type: 'string', description: '階段名稱，預設第一個階段' }, product_type: { type: 'string' },
            contact_name: { type: 'string' }, contact_title: { type: 'string' }, contact_phone: { type: 'string' }, contact_email: { type: 'string' },
            owner: { type: 'string', description: '負責業務姓名（getMe 的 team）；省略＝自己' },
            note: { type: 'string', description: '名單備註／來源說明（選填）' },
            confirm_not_duplicate: { type: 'boolean', description: '使用者確認不是重複名單後才設 true' }
          }, ['name']), responses: ok
        }
      },
      '/api/leads/{id}/owner': {
        patch: { operationId: 'assignLead', summary: '改負責業務（會通知 Discord 群組）', 'x-openai-isConsequential': true, parameters: [id], requestBody: body({ owner: { type: 'string', description: '業務姓名；none＝取消指派' }, note: { type: 'string', description: '交接說明（選填）' } }, ['owner']), responses: ok }
      },
      '/api/leads/{id}/files': {
        get: { operationId: 'listDealFiles', summary: '看這家公司已歸檔的回簽報價單／合約檔', parameters: [id], responses: ok },
        post: {
          operationId: 'attachDealFile', summary: '把使用者上傳的回簽報價單／合約（PDF 或照片）歸檔到這家的成交單', 'x-openai-isConsequential': true, parameters: [id],
          requestBody: body({
            openaiFileIdRefs: { type: 'array', items: { type: 'string' }, description: '使用者在對話中上傳的檔案' },
            kind: { type: 'string', enum: FILE_KINDS }, deal_id: { type: 'string', description: '指定成交單（選填，預設最新一張）' }
          }, ['openaiFileIdRefs']), responses: ok
        }
      },
      '/api/leads/{id}': { get: { operationId: 'getLead', summary: '看一筆名單的完整狀況：階段、負責業務、下次聯絡日、聯絡人、最近 15 筆活動', parameters: [id], responses: ok } },
      '/api/leads/{id}/activities': {
        post: {
          operationId: 'addActivity', summary: '新增一筆活動紀錄，並可同時設定下次聯絡日', 'x-openai-isConsequential': true, parameters: [id],
          requestBody: body({
            type: { type: 'string', enum: Object.keys(ACTIVITY_TYPES), description: 'email=Email, call=電話/LINE, visit=實體拜訪, event=展覽活動, note=內部備註' },
            content: { type: 'string', description: '整理過的紀錄內容（重點、對方需求、下一步）' },
            contact_name: { type: 'string', description: '這次互動的聯絡人姓名（選填）' },
            occurred_at: { type: 'string', description: '發生時間，台北時間 YYYY-MM-DD HH:mm；沒講就省略（=現在）' },
            next_contact_date: { type: 'string', description: 'YYYY-MM-DD 設定下次聯絡日；none 清除；省略則沿用 CRM 預設規則' }
          }, ['type', 'content']), responses: ok
        }
      },
      '/api/leads/{id}/next-contact': {
        patch: { operationId: 'setNextContact', summary: '設定或清除下次聯絡日', 'x-openai-isConsequential': true, parameters: [id], requestBody: body({ date: { type: 'string', description: 'YYYY-MM-DD，或 none 清除' } }, ['date']), responses: ok }
      },
      '/api/leads/{id}/stage': {
        patch: { operationId: 'setStage', summary: '變更名單階段（不能改成 結案、簽約進件，那兩個要在 CRM 裡操作）', 'x-openai-isConsequential': true, parameters: [id], requestBody: body({ stage: { type: 'string', description: '階段名稱，要跟 getMe 回傳的一致' } }, ['stage']), responses: ok }
      },
      '/api/followups': {
        get: { operationId: 'getFollowups', summary: '待聯絡清單：下次聯絡日在今天+days 以前（含逾期）。業務只看自己；主管可用 owner 看別人或 all', parameters: [{ name: 'days', in: 'query', schema: { type: 'integer', default: 0 }, description: '往後看幾天，0=只看今天與逾期' }, owner], responses: ok }
      },
      '/api/report/activity': {
        get: { operationId: 'getActivityReport', summary: '活動報表：期間內每位業務做了哪些活動、碰了哪些公司（含內容摘要），用來做週報/月報總結。業務只看得到自己', parameters: [{ name: 'from', in: 'query', schema: { type: 'string' }, description: 'YYYY-MM-DD，預設 7 天前' }, { name: 'to', in: 'query', schema: { type: 'string' }, description: 'YYYY-MM-DD，預設今天' }, owner], responses: ok }
      },
      '/api/report/attention': {
        get: { operationId: 'getAttentionReport', summary: '需要關注的案子：逾期未追、以及超過 stale_days 天沒有任何更新的進行中案子（依階段分組）', parameters: [{ name: 'stale_days', in: 'query', schema: { type: 'integer', default: 30 } }, owner], responses: ok }
      }
    },
    components: { schemas: {} }
  };
}

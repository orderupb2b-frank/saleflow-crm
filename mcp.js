// SaleFlow CRM — MCP 入口（給 ChatGPT 外掛程式 / Claude / Gemini 用）
// 包住 worker.js：/mcp、OAuth（discovery、註冊、登入、換 token）在這裡處理，
// 其他路徑原樣交給 worker.js。工具一律轉呼叫既有的 /api，權限與邏輯完全共用。
import app from './worker.js';

const SERVER = { name: 'saleflow-crm', version: '1.9.0' };
const INSTRUCTIONS = `你在操作奧德上（OrderUp B2B）的 SaleFlow CRM。一律繁體中文、簡潔回覆。
- 對話開始先呼叫 get_me 取得使用者、角色與今天日期（台北時間），相對日期都用它換算成 YYYY-MM-DD。
- 記錄活動：search_leads 找公司 → 整理內容（重點、需求、下一步，不加料）→ 先向使用者複述公司、類型、聯絡人、內容、下次聯絡日並取得確認 → add_activity。有下次聯絡日又講得出要做什麼時，content 最後加一行「→ 下一步 MM/DD：要做什麼」（CRM 的到期清單會顯示這句）。
- 開發主線：新名單 → 約Demo → 有望成交 → 議價中 → 簽約進件（成交）；任何一步都可能進「等待」或「結案」。
- 改階段 set_stage、改下次聯絡日 set_next_contact，都先確認。移到「約Demo」時問客戶約哪天：有日期就帶 demo_date，還沒定就不帶（之後用 set_demo_date 補）。Demo 做完記活動用 type=demo。
- 每日站會／要關注：get_standup（預設前一個工作天：新名單有沒有打、陌開量、到期追蹤、活動、要關注名單）。進「等待」一定要先問下次聯絡日並帶 next_contact_date。「結案」「簽約進件」只能在 CRM 裡操作，請提供 crm_link。
- 主管總結：get_activity_report（owner=all）、get_attention_report；先講結論與風險，再列細節。
- 業務週會／每週檢討：get_weekly_review（週六～週五，預設上一週）。要看趨勢就再帶前一週的 week_start 比較。先看整體（線索來源、分配、成交、結案原因、進行中分布），再逐一給每位業務：數字與轉換率、跟上週比、卡在哪一關、哪些名單逾期或太久沒碰、標了「需協助」的案子，最後給 2～3 個具體可做的建議。數字只用工具回傳的。
- 報價單／合約截圖：讀出公司、統編、報價編號。search_leads（可用統編）找公司，找不到先 create_lead；已簽回的用 record_deal（quote_no＋file），寫入前先把金額摘要給使用者確認。只是報價、還沒成交的，用 add_activity（note）記報價重點。
- 看客戶合約、已收／未收、月費、導入階段：get_customer_deals；全部客戶總覽：list_customers。收款確認用 record_payment（限管理員）。
- 導入階段（啟動會議→填資料→系統教學→內部建置→小量試用→上線推廣→維運狀態）用 set_onboarding 更新，先確認。
- 新增名單：一定要帶 source（來源），問清楚要給哪位業務（owner 用 get_me 的 team 名字；「阿璁」= Greenion）。沒講就是使用者自己。寫入前複述公司、聯絡人、負責業務並確認。建好或改負責業務會自動通知 Discord 群組，回覆時說明通知結果（discord=sent 已通知；not_configured 尚未設定通知）。
- 改負責業務用 assign_lead（業務只能轉出自己的或沒人負責的名單，其他要主管）。
- 來源一定要寫：Meta／FB／IG 表單＝FB、Google 廣告＝Google、官網表單＝官網、電話陌生開發＝業務陌開、開發信回覆＝行銷信。get_lead 顯示來源未填的，問使用者後用 set_source 補。
- 新增名單時，使用者有講客戶什麼時候來的（填表、來電、寄信時間），就帶 arrived_at；這是算業務多快聯絡的起點。
- ★ 主管關注：主管分派或提到某家是重點、要盯、他會看，就帶 star=true（assign_lead／create_lead），或用 set_star；star_note 寫給業務的一句話。限主管。名單有 starred=true 的，回報時標 ★。週會檢討時先講 ★ 名單的進度。
- 回簽報價單／合約檔：使用者傳 PDF 或照片 → search_leads 找公司 → 已有這張報價的成交單就直接 attach_deal_file 歸檔；還沒有的，用 record_deal 建單，file 帶同一個檔案、quote_no 帶檔案上的報價編號，金額會自動照報價單算，不用自己填 items。成交只能從 CRM 裡的報價單轉，也一定要有回簽檔；兩者缺一就請使用者補，不要硬建。
- 找名單／挖信箱時：拿到候選公司先用 check_duplicates 一次比對（公司名、電話、Email、統編都可以帶），回報哪些已經在 CRM（是誰的、什麼狀態）、哪些全新。要在外部自己去重時用 export_names 撈全部名單（看 next_offset 分頁）。
- 把新名單丟進陌開：import_cold_calls 先不帶 confirm 看預覽（會自動跳過已存在的），跟使用者確認後再帶 confirm=true。預設進公海；使用者說要給自己才設 assign_to_me。
- 產品開發看板（給工程師 Jack 的需求）：問「現在在做什麼／接下來做什麼」用 list_dev_items；要開需求、改狀態或排順序用 save_dev_item。狀態：待排 → 下一個（上限 5）→ 開發中（上限 2）→ 測試站 → 已上線，另有暫緩。新需求預設進「待排」，要排到最前面帶 position=1。寫入前先複述標題、狀態、類型並確認。
- 聯絡人：get_lead 會列出這家的聯絡人與 contact_id。新增或修改用 save_contact（改既有的要帶 contact_id；只帶要改的欄位），寫入前複述公司、姓名、職稱、電話、Email 並確認。
- 報價單：這家開過哪些用 list_quotes，看某一張的明細與條件用 get_quote。開新報價用 create_quote（開出來是 CRM 的「新報價單」，可開新約與續約）：不確定方案或項目就先 get_quote_options；第一次呼叫不帶 confirm，會回試算（明細、贈送、未稅／稅／含稅），把內容複述給使用者確認後，再用同樣參數加 confirm=true 寫入。方案、價格、折扣、贈送、月數只照使用者講的填，沒講的不要自己加；使用者沒講是否含導入顧問時先問。寫入後給 crm_link，請業務在 CRM 打開確認再下載 PDF／Word 給客戶，要改也在 CRM 改。純客製專案的報價請在 CRM 開。
- 只根據工具回傳資料回答，不捏造；沒有刪除功能。`;

const T = (name, description, properties = {}, required = [], readOnly = true, meta) => ({
  name, description,
  inputSchema: { type: 'object', properties, required },
  annotations: { readOnlyHint: readOnly, destructiveHint: false, openWorldHint: false },
  ...(meta ? { _meta: meta } : {})
});
// ChatGPT 檔案參數：download_url、file_id 必填，mime_type、file_name 選填
const FILE = { type: 'object', description: '使用者在對話中上傳的檔案', properties: { download_url: { type: 'string' }, file_id: { type: 'string' }, mime_type: { type: 'string' }, file_name: { type: 'string' } }, required: ['download_url', 'file_id'] };
const S = (description, extra = {}) => ({ type: 'string', description, ...extra });
const owner = S('僅主管有效：業務姓名，或 all 代表全隊');
const TOOLS = [
  T('get_me', '取得目前登入者、角色、今天日期（台北）、可用階段與活動類型。每段對話先呼叫一次。'),
  T('search_leads', '用公司名/簡稱/統編/聯絡人姓名或電話搜尋名單', { q: S('關鍵字') }, ['q']),
  T('get_lead', '看一筆名單的完整狀況：階段、負責業務、下次聯絡日、聯絡人（含 contact_id）、最近 15 筆活動', { lead_id: S('名單 id（先用 search_leads 取得）') }, ['lead_id']),
  T('save_contact', '新增或修改一家公司的聯絡人。不帶 contact_id＝新增（name 必填，會檢查同名／同電話／同 Email）；帶 contact_id＝修改，只改有帶的欄位', {
    lead_id: S('名單 id'), contact_id: S('要修改的聯絡人 id（get_lead 的 contacts 取得）；新增時不要帶'),
    name: S('姓名'), title: S('職稱'), phone: S('電話'), email: S('Email'), line: S('LINE ID'), note: S('備註'),
    allow_duplicate: { type: 'boolean', description: '系統說已有相近的聯絡人、使用者確認是不同人時才設 true' }
  }, ['lead_id'], false),
  T('list_quotes', '看一家公司開過的報價單：編號、日期、有效期限、方案、未稅／稅／含稅金額、狀態（草稿／已送出／已成交）', { lead_id: S('名單 id') }, ['lead_id']),
  T('get_quote', '看一張報價單的內容：費用明細、贈送、合約期間、條款', { lead_id: S('名單 id'), quote_no: S('報價編號（list_quotes 取得）；這家只有一張時可省略') }, ['lead_id']),
  T('get_quote_options', '開報價單可以選的方案（月費、訂單上限）、建置／導入費，以及可加的項目目錄（加購模組、API 串接、客製人天）與牌價'),
  T('create_quote', '替一家公司開報價單（CRM 的新報價單，存成草稿）。不帶 confirm 只回試算；使用者確認後帶 confirm=true 才寫進 CRM。金額皆未稅，稅金自動算', {
    lead_id: S('名單 id'),
    plan: S('方案', { enum: ['trial', 'light', 'basic', 'growth', 'pro', 'business', 'scale', 'enterprise'] }),
    kind: S('new＝新約（預設，含建置／導入）；renewal＝續約（只有訂閱與加購）', { enum: ['new', 'renewal'] }),
    months: { type: 'integer', description: '訂閱月數，預設 12（兩年約＝24）' },
    bonus_months: { type: 'integer', description: '加贈的使用月數（選填）' },
    bonus_orders: { type: 'integer', description: '每月加贈的訂單張數（選填）' },
    bonus_ai: { type: 'integer', description: '每月加贈的 AI 點數（選填）' },
    consultant: { type: 'boolean', description: '新約才有：true＝含導入顧問（建置＋導入）；false＝只有系統初期建置。預設 true，使用者沒講先問' },
    monthly_price: { type: 'number', description: '成交月費（未稅）；有給折扣才填，省略＝牌價' },
    setup_price: { type: 'number', description: '建置／導入的成交價（未稅）；有折扣才填，0＝免收' },
    items: { type: 'array', description: '其他項目（選填）', items: { type: 'object', properties: {
      key: S('目錄項目代號（get_quote_options 的 items[].key，例如 points、branch、api_訂單、dev）'),
      name: S('目錄沒有的項目：自己寫名稱（要同時給 price）；只給 name＋gift=true＝一行贈送說明'),
      price: { type: 'number', description: '未稅單價。自訂項目必填；目錄項目有折扣才填' },
      qty: { type: 'number', description: '數量（分館幾館、客製幾人天、自訂項目數量）' },
      unit: S('自訂項目的單位，例如 場、組'),
      billing: S('自訂項目的計費方式，預設 once', { enum: ['once', 'month', 'year', 'cycle'] }),
      system: S('API 串接：對接的系統，例如 鼎新 ERP'), years: { type: 'integer', description: 'API 串接：維護年數，預設跟合約年數' },
      gift: { type: 'boolean', description: 'true＝這項是送的（金額 0，列進本案優惠）' },
      note: S('這一列的說明（選填）'), type: S('custom＝客製案件（算客製獎金）；省略＝一般', { enum: ['custom'] })
    } } },
    start_date: S('合約起始日 YYYY-MM-DD（選填）'), valid_days: { type: 'integer', description: '報價有效天數，預設 15' },
    contact_name: S('甲方聯絡人（省略＝這家的第一位聯絡人）'),
    payment_terms: S('付款條件（省略＝預設條款）'), note: S('第一頁下方的補充說明（選填）'),
    confirm: { type: 'boolean', description: '使用者看過試算並確認後才設 true' }
  }, ['lead_id', 'plan'], false),
  T('create_lead', '新增名單（會自動檢查統編與相近名稱重複）', {
    name: S('公司名稱'), tax_id: S('8 碼統編（選填）'), stage: S('階段名稱，預設第一個階段'), product_type: S('產品類型（選填）'),
    contact_name: S('聯絡人'), contact_title: S('職稱'), contact_phone: S('電話'), contact_email: S('Email'),
    owner: S('負責業務姓名（get_me 的 team）；省略＝使用者自己'), note: S('名單備註（選填）'),
    source: S('名單來源：業務陌開、FB、Google、官網、行銷信（AI 找名單、開發信回覆＝行銷信）。不確定就問使用者'), industry: S('產業（選填，會歸到固定分類；沒給會用公司名猜）'),
    star: { type: 'boolean', description: '主管說這家是重點、要盯、他會看 → true（限主管）' }, star_note: S('給業務的一句話：為什麼重要、要注意什麼（選填）'),
    arrived_at: S('名單進來的時間（台北，YYYY-MM-DD HH:mm）：客戶填表、來電、寄信的時間。使用者有提就帶；沒提＝現在'),
    confirm_not_duplicate: { type: 'boolean', description: '使用者確認不是重複名單後才設 true' }
  }, ['name', 'source'], false),
  T('assign_lead', '改名單的負責業務，並通知 Discord 群組；可同時標「主管關注」', { lead_id: S('名單 id'), owner: S('業務姓名；none＝取消指派'), note: S('交接說明（選填）'), star: { type: 'boolean', description: '主管說這家是重點、要盯、他會看 → true（限主管）' }, star_note: S('給業務的一句話（選填）') }, ['lead_id', 'owner'], false),
  T('set_source', '補／改名單來源（FB、Google、官網、業務陌開、行銷信）', { lead_id: S('名單 id'), source: S('來源：FB（含 Meta／IG）、Google、官網、業務陌開、行銷信') }, ['lead_id', 'source'], false),
  T('set_star', '標記／取消「★ 主管關注」：主管要持續追蹤的名單，業務在 CRM 看得到（不發 Discord；分派時一起標才會寫進分派通知）（限主管）', { lead_id: S('名單 id'), on: { type: 'boolean', description: 'true＝標記，false＝取消' }, note: S('給業務的一句話（選填）') }, ['lead_id', 'on'], false),
  T('attach_deal_file', '把回簽報價單／合約（PDF 或照片）歸檔到這家的成交單', {
    lead_id: S('名單 id'), file: FILE, kind: S('檔案類型', { enum: ['回簽報價單', '合約', '發票', '其他'] }), deal_id: S('指定成交單 id（選填，預設最新一張）')
  }, ['lead_id', 'file'], false, { 'openai/fileParams': ['file'] }),
  T('list_deal_files', '看這家已歸檔的回簽報價單／合約檔', { lead_id: S('名單 id') }, ['lead_id']),
  T('add_activity', '新增一筆活動紀錄，並可同時設定下次聯絡日', {
    lead_id: S('名單 id'),
    type: S('email=Email, call=電話/LINE, visit=實體拜訪, demo=Demo（線上或實體 Demo 做完）, event=展覽活動, note=內部備註', { enum: ['email', 'call', 'visit', 'demo', 'event', 'note'] }),
    content: S('整理過的紀錄內容'), contact_name: S('互動的聯絡人姓名（選填）'),
    occurred_at: S('發生時間，台北時間 YYYY-MM-DD HH:mm；省略=現在'),
    next_contact_date: S('YYYY-MM-DD 設定下次聯絡日；none 清除；省略則照 CRM 預設規則')
  }, ['lead_id', 'type', 'content'], false),
  T('set_next_contact', '設定或清除下次聯絡日', { lead_id: S('名單 id'), date: S('YYYY-MM-DD，或 none 清除') }, ['lead_id', 'date'], false),
  T('set_stage', '變更名單階段（不能改成 結案、簽約進件）。改成「等待」一定要帶下次聯絡日；改成「約Demo」有約好日期就帶 demo_date', { lead_id: S('名單 id'), stage: S('階段名稱，需與 get_me 一致'), next_contact_date: S('進「等待」時必填，YYYY-MM-DD'), demo_date: S('進「約Demo」時：約好的 Demo 日期 YYYY-MM-DD；客戶還沒給日期就不要帶') }, ['lead_id', 'stage'], false),
  T('set_demo_date', '設定或清除 Demo 日期（客戶後來才給日期、或改期時用）', { lead_id: S('名單 id'), date: S('YYYY-MM-DD，或 none 清除') }, ['lead_id', 'date'], false),
  T('get_standup', '每日站會：某一天（預設前一個工作天）每位業務的新名單有沒有聯絡、陌開撥打 vs 目標、到期追蹤有沒有跟、活動明細，以及現在的「要關注」名單與規則', { date: S('YYYY-MM-DD（選填）') }),
  T('set_onboarding', '更新成交客戶的導入階段', {
    lead_id: S('名單 id'), stage: S('導入階段', { enum: ['啟動會議', '填資料', '系統教學', '內部建置', '小量試用', '上線推廣', '維運狀態'] }), go_live_date: S('上線日 YYYY-MM-DD（選填；進到上線推廣時預設今天）')
  }, ['lead_id', 'stage'], false),
  T('list_customers', '成交客戶總覽：每家的月費、合約期間、合約總額、已收、未收、下次收款；以及全公司月費合計'),
  T('get_customer_deals', '看一家公司的成交單與收款：月費、合約期間、明細、付款期數（含 index）、已收／未收', { lead_id: S('名單 id') }, ['lead_id']),
  T('record_deal', '用 CRM 的報價單成交（會自動把公司轉為成交客戶、階段移到簽約進件）。一定要附客戶簽回的報價單檔（file）。金額、方案、合約期間都會直接從報價單算，不用再填；只有跟報價不同時才給 items', {
    lead_id: S('名單 id'), file: FILE, plan_name: S('方案名稱（省略＝用報價單的）'),
    category: S('成交類型', { enum: ['主約', '加購專案', '客製案件', '續約', '其他'] }),
    items: { type: 'array', description: '成交明細（未稅折後）。省略＝用報價單算；贈送填 0', items: { type: 'object', properties: { name: S('項目名稱'), amount: { type: 'number', description: '未稅折後金額' }, type: S('subscription=訂閱月費/年費, setup=導入建置, addon=加購, custom=客製, gift=贈送', { enum: ['subscription', 'setup', 'addon', 'custom', 'gift'] }) }, required: ['name', 'amount'] } },
    installments: { type: 'array', description: '付款期數，合計要等於明細合計；省略＝一次付清。已收款可帶 paid_date（限管理員）', items: { type: 'object', properties: { label: S('期別名稱'), amount: { type: 'number' }, due_date: S('YYYY-MM-DD'), paid_date: S('實收日 YYYY-MM-DD（已收才填）'), paid_amount: { type: 'number' } }, required: ['amount'] } },
    monthly_fee: { type: 'number', description: '月費（未稅）' },
    signed_date: S('簽約日 YYYY-MM-DD（報價單日期或客戶確認日）'), start_date: S('合約／系統啟用日 YYYY-MM-DD'), end_date: S('合約到期／續約日 YYYY-MM-DD'),
    plan_content: S('方案內容：訂單額度、贈送、優惠條件等'), note: S('備註'), quote_no: S('報價單編號，例如 OU-20261029-GROWTH-01（這家只有一張可成交的報價時可省略）'),
    confirm_not_duplicate: { type: 'boolean', description: '使用者確認不是重複才設 true' }
  }, ['lead_id', 'file', 'signed_date'], false, { 'openai/fileParams': ['file'] }),
  T('update_deal', '修改成交單：月費、合約期間、方案內容、備註；改金額時 items 與 installments 一起給', {
    deal_id: S('成交單 id（get_customer_deals 取得）'), plan_name: S('方案名稱'), category: S('成交類型'), monthly_fee: { type: 'number' },
    signed_date: S('YYYY-MM-DD'), start_date: S('YYYY-MM-DD'), end_date: S('YYYY-MM-DD'), plan_content: S('方案內容'), note: S('備註'),
    items: { type: 'array', items: { type: 'object', properties: { name: S('項目'), amount: { type: 'number' }, type: S('subscription/setup/addon/custom/gift') } } },
    installments: { type: 'array', items: { type: 'object', properties: { label: S('期別'), amount: { type: 'number' }, due_date: S('YYYY-MM-DD') } } }
  }, ['deal_id'], false),
  T('record_payment', '確認某一期已收款（限管理員；獎金依收款月份計算）', {
    deal_id: S('成交單 id'), installment_index: { type: 'integer', description: '第幾期（get_customer_deals 的 index，從 0 開始）；省略＝最早未收的那期' },
    paid_date: S('實收日 YYYY-MM-DD，預設今天'), paid_amount: { type: 'number', description: '實收未稅金額，預設排定金額' }
  }, ['deal_id'], false),
  T('get_followups', '待聯絡清單：下次聯絡日在今天+days 以前（含逾期）', { days: { type: 'integer', description: '往後看幾天，0=今天與逾期' }, owner }),
  T('get_activity_report', '活動報表：期間內每位業務的活動與碰過的公司，用來做週報/月報', { from: S('YYYY-MM-DD，預設 7 天前'), to: S('YYYY-MM-DD，預設今天'), owner }),
  T('check_duplicates', '比對一批公司是否已經在 CRM（線索、合作中客戶、結案、陌開名單／公海）。用公司名、電話、Email、統編任一比對；回傳每筆是 已存在／可能重複／全新，以及在哪、誰負責、什麼狀態', {
    items: { type: 'array', description: '要比對的公司，最多 2000 筆', items: { type: 'object', properties: { company: S('公司名'), phone: S('電話'), email: S('Email'), tax_id: S('統編') } } },
    text: S('也可以直接貼多行公司名，一行一家')
  }),
  T('export_names', '撈出 CRM 全部名單（線索、客戶、陌開名單）的公司名、比對用 key、電話、Email、統編、狀態、負責人，用來在外部去除重複。資料多時用 offset 分頁', {
    source: S('all=全部（預設）；leads=線索與客戶；cold_calls=陌開名單', { enum: ['all', 'leads', 'cold_calls'] }), offset: { type: 'integer' }, limit: { type: 'integer', description: '每頁筆數，預設 2000，最多 3000' }
  }),
  T('import_cold_calls', '把新名單加進陌開（預設公海）。會自動跳過 CRM 已有的。不帶 confirm 只回預覽，使用者確認後帶 confirm=true 才寫入', {
    items: { type: 'array', description: '最多 1000 筆', items: { type: 'object', properties: { company: S('公司名'), phone: S('電話'), email: S('Email'), contact_name: S('窗口'), title: S('職稱'), industry: S('產業（會自動歸到固定分類，原文進備註）'), city: S('地區'), grade: S('A/B/C'), note: S('備註'), source: S('來源') }, required: ['company'] } },
    batch: S('批次名稱，預設「AI YYYY-MM-DD」'), source: S('來源，預設「AI 找名單」'),
    assign_to_me: { type: 'boolean', description: '直接放進使用者自己的名單池（預設 false＝公海）' },
    confirm: { type: 'boolean', description: '使用者確認後才設 true' }
  }, ['items'], false),
  T('get_weekly_review', '業務週會資料（週六到週五）：整體新增線索與來源、分配、成交公司與方案、結案原因、進行中名單分布；各業務的陌開（目標／打了／轉成／結束與原因）、分配名單結果、各階段名單與該盯的事、系統挑出的需要關注名單（含原因）、產業分布、跟前一週比較（kpi.prev）、這週與近 12 週轉換率、首次聯絡速度，以及當週活動紀錄內容', { week_start: S('該週任一天 YYYY-MM-DD（會自動對到週六）；省略＝上一個完整週') }),
  T('list_dev_items', '產品開發看板：工程師（Jack）正在做什麼、接下來做什麼與順序。預設回傳 開發中、測試站、下一個、待排 與最近 14 天上線的；order 是該欄的先後', { status: S('只看某幾欄，逗號分隔：待排、下一個、開發中、測試站、已上線、暫緩（選填）'), q: S('關鍵字（選填）') }),
  T('save_dev_item', '新增或修改產品開發看板的一張卡（給 id 是修改，不給是新增）。可改狀態與順序', {
    id: S('卡片 id（修改時給，list_dev_items 取得）'), title: S('要做什麼，一句話、越短越好，不要放客戶名稱'), status: S('狀態', { enum: ['待排', '下一個', '開發中', '測試站', '已上線', '暫緩'] }),
    kind: S('類型', { enum: ['新功能', '優化', 'Bug', '客製', '內部'] }), client: S('誰要的：客戶名稱，多個用「、」分開；標題不要再寫客戶名（選填）'), area: S('分類，例如 AI 辨識／下單、購物車／訂單、活動／優惠、LINE（選填）'),
    detail: S('說明：背景、怎樣算做完'), source: S('使用者的原話（選填）'), source_date: S('提出日期 YYYY-MM-DD'), link: S('原型或參考連結'), release: S('上線版本，例如 v1.43.0'),
    position: { type: 'integer', description: '放在該欄第幾個（1＝最上面）；省略＝換欄時排最後、不換欄就不動' }
  }, [], false),
  T('get_attention_report', '需要關注的案子：逾期未追、長期沒更新的進行中案子', { stale_days: { type: 'integer', description: '幾天沒動算停滯，預設 30' }, owner })
];
const qs = (a, keys) => { const p = new URLSearchParams(); for (const k of keys) if (a[k] !== undefined && a[k] !== null && a[k] !== '') p.set(k, String(a[k])); const s = p.toString(); return s ? '?' + s : ''; };
const pick = (a, keys) => Object.fromEntries(keys.filter(k => a[k] !== undefined).map(k => [k, a[k]]));
const id = a => { if (!/^[0-9a-f-]{36}$/.test(a.lead_id || '')) throw new Error('lead_id 格式不正確，請先用 search_leads 取得'); return a.lead_id; };
const did = a => { if (!/^[0-9a-f-]{36}$/.test(a.deal_id || '')) throw new Error('deal_id 格式不正確，請先用 get_customer_deals 取得'); return a.deal_id; };
const ROUTES = {
  get_me: () => ['GET', '/api/me'],
  search_leads: a => ['GET', '/api/leads' + qs(a, ['q'])],
  get_lead: a => ['GET', '/api/leads/' + id(a)],
  save_contact: a => ['POST', `/api/leads/${id(a)}/contacts`, pick(a, ['contact_id', 'name', 'title', 'phone', 'email', 'line', 'note', 'allow_duplicate'])],
  list_quotes: a => ['GET', `/api/leads/${id(a)}/quotes`],
  get_quote: a => ['GET', `/api/leads/${id(a)}/quote` + qs({ no: a.quote_no }, ['no'])],
  get_quote_options: () => ['GET', '/api/quote/options'],
  create_quote: a => ['POST', `/api/leads/${id(a)}/quotes`, pick(a, ['plan', 'kind', 'months', 'bonus_months', 'bonus_orders', 'bonus_ai', 'consultant', 'monthly_price', 'setup_price', 'items', 'start_date', 'valid_days', 'contact_name', 'payment_terms', 'note', 'confirm'])],
  create_lead: a => ['POST', '/api/leads', pick(a, ['name', 'tax_id', 'stage', 'product_type', 'contact_name', 'contact_title', 'contact_phone', 'contact_email', 'owner', 'note', 'source', 'industry', 'star', 'star_note', 'arrived_at', 'confirm_not_duplicate'])],
  assign_lead: a => ['PATCH', `/api/leads/${id(a)}/owner`, pick(a, ['owner', 'note', 'star', 'star_note'])],
  set_source: a => ['PATCH', `/api/leads/${id(a)}/source`, pick(a, ['source'])],
  set_star: a => ['PATCH', `/api/leads/${id(a)}/star`, pick(a, ['on', 'note'])],
  attach_deal_file: a => ['POST', `/api/leads/${id(a)}/files`, pick(a, ['file', 'kind', 'deal_id'])],
  list_deal_files: a => ['GET', `/api/leads/${id(a)}/files`],
  add_activity: a => ['POST', `/api/leads/${id(a)}/activities`, pick(a, ['type', 'content', 'contact_name', 'occurred_at', 'next_contact_date'])],
  set_next_contact: a => ['PATCH', `/api/leads/${id(a)}/next-contact`, pick(a, ['date'])],
  set_stage: a => ['PATCH', `/api/leads/${id(a)}/stage`, pick(a, ['stage', 'next_contact_date', 'demo_date'])],
  set_demo_date: a => ['PATCH', `/api/leads/${id(a)}/demo`, pick(a, ['date'])],
  get_standup: a => ['GET', '/api/report/standup' + qs(a, ['date'])],
  list_customers: () => ['GET', '/api/customers'],
  set_onboarding: a => ['PATCH', `/api/leads/${id(a)}/onboarding`, pick(a, ['stage', 'go_live_date'])],
  get_customer_deals: a => ['GET', `/api/leads/${id(a)}/deals`],
  record_deal: a => ['POST', `/api/leads/${id(a)}/deals`, pick(a, ['file', 'plan_name', 'category', 'items', 'installments', 'monthly_fee', 'signed_date', 'start_date', 'end_date', 'plan_content', 'note', 'quote_no', 'confirm_not_duplicate'])],
  update_deal: a => ['PATCH', `/api/deals/${did(a)}`, pick(a, ['plan_name', 'category', 'items', 'installments', 'monthly_fee', 'signed_date', 'start_date', 'end_date', 'plan_content', 'note'])],
  record_payment: a => ['POST', `/api/deals/${did(a)}/payments`, pick(a, ['installment_index', 'paid_date', 'paid_amount'])],
  get_followups: a => ['GET', '/api/followups' + qs(a, ['days', 'owner'])],
  get_activity_report: a => ['GET', '/api/report/activity' + qs(a, ['from', 'to', 'owner'])],
  get_attention_report: a => ['GET', '/api/report/attention' + qs(a, ['stale_days', 'owner'])],
  get_weekly_review: a => ['GET', '/api/report/weekly' + qs({ ...a, detail: 1 }, ['week_start', 'detail'])],
  check_duplicates: a => ['POST', '/api/dedupe', pick(a, ['items', 'text'])],
  export_names: a => ['GET', '/api/names' + qs(a, ['source', 'offset', 'limit'])],
  import_cold_calls: a => ['POST', '/api/cold-calls', pick(a, ['items', 'batch', 'source', 'assign_to_me', 'confirm'])],
  list_dev_items: a => ['GET', '/api/dev' + qs(a, ['status', 'q'])],
  save_dev_item: a => ['POST', '/api/dev', pick(a, ['id', 'title', 'status', 'kind', 'client', 'area', 'detail', 'source', 'source_date', 'link', 'release', 'position'])]
};

const J = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Expose-Headers': 'WWW-Authenticate, Mcp-Session-Id', ...h } });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const sha256 = async s => b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;
    try {
      if (request.method === 'OPTIONS') return J({});
      if (p.startsWith('/.well-known/oauth-protected-resource')) return J({ resource: url.origin + '/mcp', authorization_servers: [url.origin], scopes_supported: ['crm'], bearer_methods_supported: ['header'] });
      if (p.startsWith('/.well-known/oauth-authorization-server') || p.startsWith('/.well-known/openid-configuration')) return J(asMeta(url.origin));
      if (p === '/oauth/register') return await register(request);
      if (p === '/oauth/authorize') return await authorize(request, env, url);
      if (p === '/oauth/token') return await token(request, env);
      if (p === '/mcp') return await mcp(request, env, ctx, url);
      return app.fetch(request, env, ctx);
    } catch (e) {
      console.error(e);
      return J({ error: 'server_error', error_description: String(e.message || e) }, 500);
    }
  }
};

// ───────── OAuth ─────────
function asMeta(o) {
  return {
    issuer: o, authorization_endpoint: o + '/oauth/authorize', token_endpoint: o + '/oauth/token', registration_endpoint: o + '/oauth/register',
    response_types_supported: ['code'], grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'], scopes_supported: ['crm']
  };
}
async function register(request) {
  const b = await request.json().catch(() => ({}));
  return J({ client_id: 'saleflow-' + crypto.randomUUID(), client_id_issued_at: Math.floor(Date.now() / 1000), redirect_uris: b.redirect_uris || [], token_endpoint_auth_method: 'none', grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], client_name: b.client_name || 'MCP client' }, 201);
}
// 只允許導回這些 AI 平台（HTTPS）
function okRedirect(u) {
  try {
    const x = new URL(u);
    // 電腦上的工具（Gemini CLI、Claude Code 等）用本機回呼：http://localhost:隨機埠/...
    if (x.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(x.hostname)) return true;
    return x.protocol === 'https:' && ['chatgpt.com', 'chat.openai.com', 'claude.ai', 'claude.com', 'gemini.google.com', 'vertexaisearch.cloud.google.com'].includes(x.hostname);
  } catch { return false; }
}
async function body(request) {
  const ct = request.headers.get('content-type') || '';
  if (ct.includes('application/json')) return await request.json().catch(() => ({}));
  const fd = await request.formData().catch(() => null);
  return fd ? Object.fromEntries(fd) : {};
}
async function sign(env, s) {
  if (!env.OAUTH_SECRET) return '';
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.OAUTH_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(s)));
}
async function sbAuth(env, grant, b) {
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/token?grant_type=${grant}`, { method: 'POST', headers: { apikey: env.SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  return { ok: r.ok, data: await r.json().catch(() => ({})) };
}
async function authorize(request, env, url) {
  const q = request.method === 'POST' ? await body(request) : Object.fromEntries(url.searchParams);
  if (!okRedirect(q.redirect_uri)) return page(q, '這個登入連結不正確，請從 ChatGPT 或 Claude 重新連結 SaleFlow。', true, 400);
  if (request.method !== 'POST') return page(q);
  const { ok, data } = await sbAuth(env, 'password', { email: String(q.email || '').trim(), password: q.password || '' });
  if (!ok) return page(q, 'Email 或密碼錯誤（跟登入 SaleFlow CRM 的帳密一樣）', false, 401);
  // code = refresh_token ~ PKCE challenge ~ 簽章（沒有額外儲存）
  const payload = data.refresh_token + '~' + (q.code_challenge || '');
  const code = payload + '~' + await sign(env, payload);
  const to = new URL(q.redirect_uri);
  to.searchParams.set('code', code);
  if (q.state) to.searchParams.set('state', q.state);
  return Response.redirect(to.toString(), 302);
}
async function token(request, env) {
  const b = await body(request);
  let rt;
  if (b.grant_type === 'authorization_code') {
    const parts = String(b.code || '').split('~');
    if (parts.length === 1) rt = parts[0]; // 舊版 GPT 的 code（純 refresh token）
    else {
      const [r, cc, sig] = parts;
      if (sig !== await sign(env, r + '~' + cc)) return J({ error: 'invalid_grant' }, 400);
      if (cc && cc !== await sha256(b.code_verifier || '')) return J({ error: 'invalid_grant', error_description: 'PKCE 驗證失敗' }, 400);
      rt = r;
    }
  } else if (b.grant_type === 'refresh_token') rt = b.refresh_token;
  else return J({ error: 'unsupported_grant_type' }, 400);
  const { ok, data } = await sbAuth(env, 'refresh_token', { refresh_token: rt });
  if (!ok) return J({ error: 'invalid_grant' }, 400);
  return J({ access_token: data.access_token, token_type: 'Bearer', expires_in: data.expires_in || 3600, refresh_token: data.refresh_token, scope: 'crm' });
}
function page(q, err = '', fatal = false, status = 200) {
  const keep = ['response_type', 'client_id', 'redirect_uri', 'state', 'scope', 'code_challenge', 'code_challenge_method', 'resource'];
  const hidden = keep.map(k => `<input type="hidden" name="${k}" value="${esc(q[k])}">`).join('');
  const h = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>登入 SaleFlow</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:-apple-system,"PingFang TC","Noto Sans TC",sans-serif;background:#f4f5f7;color:#1f2937;padding:16px}
.c{width:100%;max-width:380px;background:#fff;border-radius:16px;padding:28px 24px;box-shadow:0 4px 24px rgba(0,0,0,.06)}h1{font-size:20px;margin:0 0 6px}p{color:#6b7280;font-size:14px;margin:0 0 20px;line-height:1.6}
label{display:block;font-size:13px;font-weight:600;margin:14px 0 6px}input[type=email],input[type=password]{width:100%;padding:12px;border:1px solid #d1d5db;border-radius:10px;font-size:16px}
button{width:100%;margin-top:20px;padding:13px;border:0;border-radius:10px;background:#2563eb;color:#fff;font-size:16px;font-weight:600}.e{background:#fef2f2;color:#b91c1c;padding:10px 12px;border-radius:10px;font-size:14px;margin-bottom:8px}
</style></head><body><div class="c"><h1>登入 SaleFlow CRM</h1><p>用你的 SaleFlow CRM 帳號登入，授權 AI 助理幫你查名單、記活動。</p>
${err ? `<div class="e">${esc(err)}</div>` : ''}${fatal ? '' : `<form method="post" action="/oauth/authorize">${hidden}
<label>Email</label><input type="email" name="email" value="${esc(q.email)}" autocomplete="username" required>
<label>密碼</label><input type="password" name="password" autocomplete="current-password" required>
<button type="submit">登入並授權</button></form>`}</div></body></html>`;
  return new Response(h, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

// ───────── MCP（Streamable HTTP，JSON 回應）─────────
async function mcp(request, env, ctx, url) {
  if (request.method === 'GET') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
  if (request.method === 'DELETE') return new Response(null, { status: 204 });
  const auth = request.headers.get('authorization') || '';
  const unauthorized = () => J({ jsonrpc: '2.0', error: { code: -32001, message: '請先登入 SaleFlow' }, id: null }, 401,
    { 'WWW-Authenticate': `Bearer resource_metadata="${url.origin}/.well-known/oauth-protected-resource", scope="crm"` });
  if (!auth.startsWith('Bearer ')) return unauthorized();
  const msg = await request.json().catch(() => null);
  if (!msg) return J({ jsonrpc: '2.0', error: { code: -32700, message: 'Parse error' }, id: null }, 400);
  if (Array.isArray(msg)) {
    const out = [];
    for (const m of msg) { const r = await handle(m, request, env, ctx, url, auth); if (r === 401) return unauthorized(); if (r) out.push(r); }
    return out.length ? J(out) : new Response(null, { status: 202 });
  }
  const r = await handle(msg, request, env, ctx, url, auth);
  if (r === 401) return unauthorized();
  return r ? J(r) : new Response(null, { status: 202 });
}
async function handle(m, request, env, ctx, url, auth) {
  const { id, method, params = {} } = m || {};
  if (id === undefined || id === null) return null; // notification
  const ok = result => ({ jsonrpc: '2.0', id, result });
  switch (method) {
    case 'initialize':
      return ok({ protocolVersion: params.protocolVersion || '2025-06-18', capabilities: { tools: { listChanged: false } }, serverInfo: SERVER, instructions: INSTRUCTIONS });
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: TOOLS });
    case 'tools/call': {
      const route = ROUTES[params.name];
      if (!route) return { jsonrpc: '2.0', id, error: { code: -32602, message: '沒有這個工具：' + params.name } };
      let res, data;
      try {
        const [verb, path, b] = route(params.arguments || {});
        const req = new Request(url.origin + path, { method: verb, headers: { Authorization: auth, 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined });
        res = await app.fetch(req, env, ctx);
        data = await res.json().catch(() => ({}));
      } catch (e) {
        return ok({ content: [{ type: 'text', text: '錯誤：' + (e.message || e) }], isError: true });
      }
      if (res.status === 401) return 401;
      const isError = !res.ok;
      return ok({ content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data, isError });
    }
    case 'resources/list': return ok({ resources: [] });
    case 'prompts/list': return ok({ prompts: [] });
    default: return { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found: ' + method } };
  }
}

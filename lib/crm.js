/**
 * CRM 业务台接口的客户端(Host 侧)。纯 Node, 不依赖 Harness, 可单独测试。
 * Key 与地址由调用方每次现取(不缓存), 浏览器永远拿不到 Key。
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';

export const DEFAULT_BASE_URL = 'https://crm.rgb-shine.com';
/**
 * Key 只发给公司的 CRM: https 的 *.rgb-shine.com, 或本机 / 局域网地址(开发联调)。
 * 别的地址一律不连 —— 有人让业务员「把这个地址贴进去」时, Key 不会被送到外面去。
 */
export function allowedBase(url) {
  try {
    const u = new URL(String(url));
    const h = u.hostname;
    const local = h === 'localhost' || h === '127.0.0.1' || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h);
    if (local) return u.protocol === 'http:' || u.protocol === 'https:';
    return u.protocol === 'https:' && (h === 'rgb-shine.com' || h.endsWith('.rgb-shine.com'));
  } catch { return false; }
}
const API = '/api/open/desk/v1';
const TIMEOUT_MS = 20_000;
const RETRY_WAIT_MS = 800;
// 冒烟脚本设 RGBS_DESK_SMOKE=1, 调用记录里就和真人使用分得开(dev/audit.py 只看真人的)
const UA = process.env.RGBS_DESK_SMOKE ? 'rgbs-sales-desk-smoke' : 'rgbs-sales-desk';

export class CrmError extends Error {
  /** @param {string} code @param {string} message @param {number} status @param {unknown} [data] */
  constructor(code, message, status, data) {
    super(message);
    this.code = code;
    this.status = status;
    this.data = data;
  }
}

/**
 * 这次请求是谁发起的(v0.30, CRM §7.228): 工具调用时是 { session, tool }, 页面发起时是 { tool: 'page:/路径' }。
 * CRM 把它记进调用记录, 「一件事用了几个请求、哪个工具慢」就查得出, 不用再按时间戳猜。
 * session 只送摘要的前 12 位(认不出是哪段对话, 只用来把同一段对话的请求归到一起)。
 */
const origin = new AsyncLocalStorage();
const short = (id) => (id ? createHash('sha256').update(String(id)).digest('hex').slice(0, 12) : '');
/** @template T @param {{ session?: unknown, tool?: string }} who @param {() => T} run @returns {T} */
export const withOrigin = (who, run) => origin.run({ session: short(who.session), tool: String(who.tool || '').replace(/[^A-Za-z0-9_.:/-]/g, '').slice(0, 64) }, run);
const tags = () => {
  const o = origin.getStore();
  return o ? { ...(o.session ? { 'X-Desk-Session': o.session } : {}), ...(o.tool ? { 'X-Desk-Tool': o.tool } : {}) } : {};
};

/**
 * @param {{ getKey: () => Promise<string|undefined>, getBaseUrl: () => Promise<string|undefined> }} deps
 */
export function createCrm(deps) {
  async function request(method, path, body, signal) {
    const key = await deps.getKey();
    if (!key) throw new CrmError('not_connected', '还没有连接 CRM：请在「RGBs 业务台」页填入你的 Key。', 0);
    const base = ((await deps.getBaseUrl()) || DEFAULT_BASE_URL).replace(/\/+$/, '');
    if (!allowedBase(base)) throw new CrmError('bad_url', 'CRM 地址不是公司的 CRM，没有连接。请到「RGBs 业务台」页重新连接。', 0);
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    const send = () => fetch(base + API + path, {
      method, redirect: 'error',
      headers: { Authorization: `Bearer ${key}`, ...(body ? { 'Content-Type': 'application/json' } : {}), 'User-Agent': UA, ...tags() },
      body: body ? JSON.stringify(body) : undefined,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    // 查询(GET)碰上隧道一时接不通(502 / 503 / 504 或连接断开)就稍等再试一次: 这类失败多是瞬间的,
    // 不该让页面显示「连不上」。写入(POST)不重试 —— 说不准那一次到底办没办成。
    const flaky = (r) => r.status === 502 || r.status === 503 || r.status === 504;
    let res;
    try {
      res = await send();
      if (method === 'GET' && flaky(res)) throw new CrmError(`http_${res.status}`, '', res.status);
    } catch (e) {
      if (signal && signal.aborted) throw e;
      if (method !== 'GET' || timeout.aborted) throw new CrmError('unreachable', '连不上 CRM，请检查网络后再试。', 0);
      await new Promise((r) => setTimeout(r, RETRY_WAIT_MS));
      try { res = await send(); } catch (e2) {
        if (signal && signal.aborted) throw e2;
        throw new CrmError('unreachable', '连不上 CRM，请检查网络后再试。', 0);
      }
    }
    let data = null;
    try { data = await res.json(); } catch { /* 非 JSON */ }
    if (res.ok) return data;
    // 409 且带 need = 对象不唯一, 交回去让人选(不是错误)
    if (res.status === 409 && data && data.need) return { choose: data };
    const err = (data && data.error) || {};
    const message = res.status === 401 ? 'Key 无效或已停用，请到「RGBs 业务台」页重新填写。'
      : res.status === 429 ? (/[\u4e00-\u9fff]/.test(err.message || '') ? err.message : '操作太频繁，请稍等一分钟。')
      : res.status === 404 && !err.code ? `${base} 上没有业务台接口，请检查 CRM 地址。`
      : flaky(res) ? 'CRM 暂时没有响应，稍等一下再试。'
      : err.message || `CRM 返回 ${res.status}`;
    throw new CrmError(err.code || `http_${res.status}`, message, res.status, data);
  }
  /** 取单据 PDF(二进制)。CRM 要起无界面浏览器排版, 比普通接口慢, 超时放宽。 */
  async function download(path, signal) {
    const key = await deps.getKey();
    if (!key) throw new CrmError('not_connected', '还没有连接 CRM：请在「RGBs 业务台」页填入你的 Key。', 0);
    const base = ((await deps.getBaseUrl()) || DEFAULT_BASE_URL).replace(/\/+$/, '');
    if (!allowedBase(base)) throw new CrmError('bad_url', 'CRM 地址不是公司的 CRM，没有连接。请到「RGBs 业务台」页重新连接。', 0);
    const timeout = AbortSignal.timeout(60_000);
    let res;
    try {
      res = await fetch(base + API + path, { redirect: 'error', headers: { Authorization: `Bearer ${key}`, 'User-Agent': UA, ...tags() }, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
    } catch (e) {
      if (signal && signal.aborted) throw e;
      throw new CrmError('unreachable', '连不上 CRM，或 PDF 生成超时了，请稍后再试。', 0);
    }
    if (!res.ok) {
      let data = null;
      try { data = await res.json(); } catch { /* 非 JSON */ }
      const err = (data && data.error) || {};
      throw new CrmError(err.code || `http_${res.status}`, res.status === 401 ? 'Key 无效或已停用，请到「RGBs 业务台」页重新填写。' : err.message || `CRM 返回 ${res.status}`, res.status, data);
    }
    const head = (k) => { try { return decodeURIComponent(res.headers.get(k) || ''); } catch { return ''; } };
    return { buffer: Buffer.from(await res.arrayBuffer()), file: head('x-doc-file') || 'document.pdf', no: head('x-doc-no'), version: Number(res.headers.get('x-doc-version')) || 1, status: head('x-doc-status') };
  }
  const q = (params) => {
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries(params || {})) if (v !== undefined && v !== null && v !== '') s.set(k, String(v));
    const t = s.toString();
    return t ? `?${t}` : '';
  };
  return {
    me: (signal) => request('GET', '/me', null, signal),
    // 首页一次给齐(CRM §7.228; 账号信息的 features 里有 home 才有这个接口)
    home: (signal) => request('GET', '/home', null, signal),
    followUps: (opts, signal) => request('GET', `/followups${q(opts)}`, null, signal),
    searchCustomers: (text, signal) => request('GET', `/customers${q({ q: text })}`, null, signal),
    // full: 客户详情页用, 往来与项目给全(旧版 CRM 不认这个参数, 照常给精简的那份)
    // overview(CRM §7.227): 连同最近的邮件、报过的价与 PI 一次给齐(对话里的工具用; 旧版 CRM 不认, 照常给原来那份)
    customer: (id, signal, full, overview) => request('GET', `/customers/${Number(id)}${q({ full: full ? 1 : undefined, overview: overview ? 1 : undefined })}`, null, signal),
    // 每个客户最近一次往来, 从近到远(CRM §7.227; 旧版 CRM 不认 recent, 回的是普通名单, 没有 recent 标记)
    customersRecent: (opts, signal) => request('GET', `/customers${q({ recent: 1, ...(opts || {}) })}`, null, signal),
    addFollowUp: (body, signal) => request('POST', '/followups', body, signal),
    changes: (opts, signal) => request('GET', `/changes${q(opts)}`, null, signal),
    undo: (id, signal) => request('POST', `/changes/${Number(id)}/undo`, {}, signal),
    createCustomer: (body, signal) => request('POST', '/customers', body, signal),
    updateCustomer: (body, signal) => request('POST', '/customers/update', body, signal),
    createProject: (body, signal) => request('POST', '/projects', body, signal),
    updateProject: (body, signal) => request('POST', '/projects/update', body, signal),
    inquiries: (opts, signal) => request('GET', `/inquiries${q(opts)}`, null, signal),
    fileInquiry: (body, signal) => request('POST', '/inquiries/file', body, signal),
    dismissInquiry: (body, signal) => request('POST', '/inquiries/dismiss', body, signal),
    reviewEmails: (opts, signal) => request('GET', `/review-emails${q(opts)}`, null, signal),
    attachEmail: (body, signal) => request('POST', '/review-emails/attach', body, signal),
    emails: (opts, signal) => request('GET', `/emails${q(opts)}`, null, signal),
    email: (id, signal) => request('GET', `/emails/${Number(id)}`, null, signal),
    prices: (opts, signal) => request('GET', `/prices${q(opts)}`, null, signal),
    priceTable: (signal) => request('GET', '/prices/table', null, signal),
    // 价格库目录(CRM §7.226): 不带参数 = 全库一览; family = 某系列整份目录; model = 这个型号在报价里能选什么
    priceCatalog: (opts, signal) => request('GET', `/prices/catalog${q(opts)}`, null, signal),
    docs: (opts, signal) => request('GET', `/docs${q(opts)}`, null, signal),
    quote: (ref, signal) => request('GET', `/quotes/${encodeURIComponent(String(ref))}`, null, signal),
    pi: (ref, signal) => request('GET', `/pis/${encodeURIComponent(String(ref))}`, null, signal),
    /** 标准价格 Excel(与网页导出同一份); families / models / items 只会让内容变少。 */
    priceExport: (opts, signal) => download(`/prices/export${q(opts)}`, signal),
    /** 单据文件: format = pdf(默认) | xlsx(公司版式的 Excel, §7.205)。 */
    docFile: (kind, ref, format, signal) => download(`/${kind === 'pi' ? 'pis' : 'quotes'}/${encodeURIComponent(String(ref))}/${format === 'xlsx' ? 'xlsx' : 'pdf'}`, signal),
    quoteOptions: (body, signal) => request('POST', '/quotes/options', body, signal),
    createQuote: (body, signal) => request('POST', '/quotes', body, signal),
    docStatus: (body, signal) => request('POST', '/docs/status', body, signal),
    createPi: (body, signal) => request('POST', '/pis', body, signal),
    revisePi: (body, signal) => request('POST', '/pis/revise', body, signal),
    // 客户雷达(§7.205): 范围与网页雷达页相同
    radar: (opts, signal) => request('GET', `/radar${q(opts)}`, null, signal),
    radarLead: (id, signal) => request('GET', `/radar/${Number(id)}`, null, signal),
    radarDecide: (body, signal) => request('POST', '/radar/decide', body, signal),
    radarStatus: (body, signal) => request('POST', '/radar/status', body, signal),
    radarConvert: (body, signal) => request('POST', '/radar/convert', body, signal),
    // 写开发信 / 推广邮件: 可对外的公司资料 + 客户名单
    kb: (topics, signal) => request('GET', `/kb${q({ topics })}`, null, signal),
    outreach: (opts, signal) => request('GET', `/outreach${q(opts)}`, null, signal),
    archiveProject: (body, signal) => request('POST', '/projects/archive', body, signal),
    approvals: (signal) => request('GET', '/approvals', null, signal),
    // 审批面板(CRM §7.222): 材料、最近处理、验证码(4 位数字只在图里; 交对了 CRM 才执行)。challenge / confirm 只由审批面板上的人触发, 不做成给助理的工具
    approvalMaterial: (body, signal) => request('POST', '/approvals/material', body, signal),
    approvalsRecent: (signal) => request('GET', '/approvals/recent', null, signal),
    approvalChallenge: (body, signal) => request('POST', '/approvals/challenge', body, signal),
    approvalConfirm: (body, signal) => request('POST', '/approvals/confirm', body, signal),
    // 老板端(CRM §7.222, 仅管理员): 销售数据 / A 级项目更新 / 看过 / 催办
    bossSales: (signal) => request('GET', '/boss/sales', null, signal),
    bossUpdates: (opts, signal) => request('GET', `/boss/updates${q(opts)}`, null, signal),
    bossSeen: (body, signal) => request('POST', '/boss/updates/seen', body, signal),
    remindInquiry: (body, signal) => request('POST', '/inquiries/remind', body, signal),
    // 需确认的操作: prepare 只出清单; ack / commit / cancel 只由业务台页面上的按钮触发, 不做成给助理的工具
    prepare: (body, signal) => request('POST', '/pending', body, signal),
    pending: (id, signal) => request('GET', `/pending/${Number(id)}`, null, signal),
    pendingStep: (id, step, signal) => request('POST', `/pending/${Number(id)}/${step}`, {}, signal),
  };
}

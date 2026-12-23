/**
 * RGBs 业务台 · Host 半。
 *   · AI 工具(rgbs_*): 经 CRM 业务台接口读写, 每人一把 Key(绑定本人 CRM 账号)。
 *   · 页面路由(/rgbs-desk/*): 给本插件的 Client 页面用, 与工具共用同一个 CRM 客户端; 浏览器拿不到 Key。
 *   · Key 存在 Harness 凭据服务里, 每次调用现取。
 */
import { readFile, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createCrm, CrmError, DEFAULT_BASE_URL, allowedBase, withOrigin } from './lib/crm.js';
import { createTools, PROMPT, toolAllowed, accountNote } from './lib/tools.js';
import { createFiles } from './lib/files.js';

// 成品仓库(公开, 只放可安装的文件): 业务员从这里装和更新; 页面据此提示有没有新版本。只读公开文件, 不带任何凭据。
const RELEASE_REPO = 'lichenhaochd-creator/rgbs-sales-desk-release';
// 下载地址(用户 12-21 定: 安装和更新都从公司自己的 Cloudflare 数据桶走, 不靠 GitHub —— 同事电脑上 git 不一定能用, 国内也常连不上 GitHub)。
// 桶里每版一个压缩包 rgbs-sales-desk-<版本>.tgz, 另有 latest.json = { version, url }。GitHub 成品仓库留作备用: 桶读不到时才看它。
const BUCKET = 'https://desk.rgb-shine.com';
const BUCKET_HOST = 'desk.rgb-shine.com';
const bucketFile = async (name) => {
  const res = await fetch(`${BUCKET}/${name}`, { redirect: 'error', signal: AbortSignal.timeout(6000) });
  return res.ok ? JSON.parse(await res.text()) : null;
};
const PKG = '@rgbs/sales-desk';
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
const cleanVer = (v) => String(v || '').replace(/[^0-9.]/g, '').slice(0, 20);
const rawFile = async (name) => {
  // GitHub 对这类文件有 5 分钟缓存, 带参数也绕不开(12-21 实测: 缓存不看参数), 刚发版那几分钟拿到的会是旧版本号
  const res = await fetch(`https://raw.githubusercontent.com/${RELEASE_REPO}/main/${name}`, { redirect: 'error', signal: AbortSignal.timeout(6000) });
  return res.ok ? JSON.parse(await res.text()) : null;
};
let updateCache = { at: 0, value: null };
async function checkUpdate() {
  // 查到有新版本: 记 10 分钟; 没有新版本: 只记 90 秒, 免得发版后开着的人要等十来分钟才看到提示(12-21 用户实际遇到)
  if (updateCache.value && Date.now() - updateCache.at < (updateCache.value.newer ? 600_000 : 90_000)) return updateCache.value;
  let current = '';
  try { current = JSON.parse(await readFile(new URL('./package.json', import.meta.url), 'utf8')).version || ''; } catch { /* 读不到就不比 */ }
  let latest = '', pinned = '', url = '';
  try {
    // 先看数据桶: 网址必须正是「桶 + 这一版的包名」, 别的一概不认(latest.json 即使被改, 也指不到别处去)
    const b = await bucketFile('latest.json').catch(() => null);
    const v = cleanVer(b && b.version);
    if (v && String(b.url) === `${BUCKET}/rgbs-sales-desk-${v}.tgz`) { latest = v; url = String(b.url); }
  } catch { /* 桶读不到: 往下看 GitHub */ }
  if (!latest) try {
    // latest.json(发版脚本写的): 最新版本号 + 那一版成品的提交号。一键更新要用「钉到某次提交」的地址, DSH 才肯原地替换。
    const l = await rawFile('latest.json').catch(() => null);
    if (l && /^[0-9a-f]{40}$/.test(String(l.commit || ''))) { latest = cleanVer(l.version); pinned = `github:${RELEASE_REPO}#${l.commit}`; }
    if (!latest) latest = cleanVer((await rawFile('package.json') || {}).version);
  } catch { /* 连不上 GitHub: 不提示 */ }
  const value = { current, latest, newer: !!(current && latest && newer(latest, current)), spec: url || pinned || `github:${RELEASE_REPO}`, pinned, url };
  if (latest) updateCache = { at: Date.now(), value };
  return value;
}
/**
 * 这份插件是怎么装的, 决定能不能一键更新:
 *   install = 数据桶里有新版本(平常都是这样) → 用新版本的压缩包网址再装一次盖过去(DSH: 换一个地址添加 = 替换);
 *             从桶装的、早先从 GitHub 成品仓库装的都走这条, 后者借此换到桶上;
 *   update  = 桶读不到、只有 GitHub 可用, 且是钉了提交的 Git 安装 → 用 DSH 的 updateBundle(失败会自动装回原版本);
 *   manual  = 开发目录链接 / 别的来源 / 拿不到插件管理服务 → 不自动动它, 只给地址。
 */
async function installMode(pm, u) {
  if (!pm || typeof pm.listBundles !== 'function') return 'manual';
  try {
    const b = (await pm.listBundles({ names: [PKG] }) || []).find((x) => x && x.name === PKG);
    const source = String((b && b.source) || '').toLowerCase();
    const fromRepo = source.includes(RELEASE_REPO.toLowerCase());
    if (!b || !b.installed || !(fromRepo || source.includes(BUCKET_HOST))) return 'manual';
    if (u.url) return 'install';
    if (fromRepo && u.pinned) return b.update === 'git' ? 'update' : 'install';
    return 'manual';
  } catch { return 'manual'; }
}
// 更新时本插件会被换掉, 结果没法从这次请求带回去: 开始前在临时目录记一笔「要更新到哪一版」, 新装好的(或被装回的旧版)起来后据此告诉页面成没成。
const UPDATE_MARK = path.join(os.tmpdir(), 'rgbs-sales-desk-update.json');
const MARK_TTL = 10 * 60_000;
let updating = false;
async function updateMark(current) {
  try {
    const m = JSON.parse(await readFile(UPDATE_MARK, 'utf8'));
    const age = Date.now() - Number(m.at);
    if (!(age >= 0 && age < MARK_TTL)) { await rm(UPDATE_MARK, { force: true }); return {}; }
    if (cleanVer(m.to) === current) return { done: current };
    return updating ? { updating: true } : age > 20_000 ? { failed: true } : {};
  } catch { return {}; }
}

const KEY_REF = 'RGBS_CRM_API_KEY';
const URL_REF = 'RGBS_CRM_BASE_URL';
const ROUTE = '/rgbs-desk';
const BODY_LIMIT = 64 * 1024;

export const inject = ['webServer', 'tools', 'credentials'];

export function apply(ctx) {
  const get = (name) => { try { return ctx.get(name); } catch { return undefined; } };
  const credentials = get('credentials');
  const read = async (ref) => { try { return (await credentials.resolve(ref))?.value || undefined; } catch { return undefined; } };
  const crm = createCrm({ getKey: () => read(KEY_REF), getBaseUrl: () => read(URL_REF) });

  // 账号信息(我是谁 / 权限 / 几个数字)记 30 秒: 每个页面都要用它, 到 CRM 一趟往返要半秒上下,
  // 不记的话每切一页都得先等它再取内容。办了事、换了 Key 就作废, 下次重新取。
  let meAt = 0, meP = null;
  const meNow = () => {
    if (meP && Date.now() - meAt < 30000) return meP;
    meAt = Date.now();
    const p = crm.me();
    meP = p;
    p.catch(() => { if (meP === p) meP = null; });
    return p;
  };
  const meDrop = () => { meP = null; };

  const files = createFiles();
  /** 取 CRM 生成的 PDF 存到本机, 返回给卡片用的信息(工具与页面按钮共用)。 */
  const fetchPdf = async (kind, ref, signal, format) => {
    const r = await crm.docFile(kind, ref, format, signal);
    const full = await files.save(r.file, r.buffer);
    return { kind: 'file', doc: kind === 'pi' ? 'pi' : 'quote', format: format === 'xlsx' ? 'xlsx' : 'pdf', no: r.no, version: r.version, status: r.status, file: full.split(/[\\/]/).pop(), path: full, folder: files.dir, size_kb: Math.max(1, Math.round(r.buffer.length / 1024)) };
  };
  // 工具按账号权限注册(和 CRM 网页同一组权限): 这个账号办不了的事, 工具不交给助理, 它介绍自己时也就不会算上。
  // 连接 / 断开 / 打开业务台页面 / 每次工具调用之后都会重新核对一次(账号权限在 CRM 里变了也跟得上)。
  const fetchPriceList = async (opts, signal) => {
    const r = await crm.priceExport(opts, signal);
    const full = await files.save(r.file, r.buffer);
    return { kind: 'file', doc: 'pricing', no: r.no, status: r.status, file: full.split(/[\\/]/).pop(), path: full, folder: files.dir, size_kb: Math.max(1, Math.round(r.buffer.length / 1024)) };
  };
  const allTools = createTools(crm, { fetchPdf, fetchPriceList });
  const registered = new Map(); // name -> disposer
  let account = null, known = false, syncedAt = 0, syncing = null, gen = 0, disposed = false;
  const apply_ = (me, reachable) => {
    if (disposed) return;
    for (const tool of allTools) {
      // CRM 一时连不上(有 Key 但取不到账号): 保持现状, 不因为网络抖动把工具撤掉
      const want = reachable ? toolAllowed(tool.name, me) : (known ? registered.has(tool.name) : toolAllowed(tool.name, null));
      if (want && !registered.has(tool.name)) { try { registered.set(tool.name, get('tools').register(tool)); } catch { /* 注册失败不影响其它工具 */ } }
      if (!want && registered.has(tool.name)) { const off = registered.get(tool.name); registered.delete(tool.name); try { if (typeof off === 'function') off(); } catch { /* ignore */ } }
    }
    if (reachable) { account = me; known = true; }
  };
  const sync = (me) => {
    // gen: 连接 / 断开时直接给了账号, 之前在路上的那次核对(可能还是旧 Key 的结果)作废
    if (me !== undefined) { gen++; syncedAt = Date.now(); apply_(me, true); return Promise.resolve(); }
    if (syncing) return syncing;
    const my = ++gen;
    const fresh = () => my === gen;
    syncing = (async () => {
      try {
        if (!(await read(KEY_REF))) { if (fresh()) apply_(null, true); return; }
        try { const got = await crm.me(); if (fresh()) apply_(got, true); } catch (e) { if (!fresh()) return; if (e && (e.status === 401 || e.status === 403)) apply_(null, true); else apply_(null, false); }
      } finally { syncedAt = Date.now(); syncing = null; }
    })();
    return syncing;
  };
  for (const tool of allTools) {
    const run = tool.execute;
    // 带上「哪段对话、哪个工具」, CRM 的调用记录里就能把一件事用掉的请求归到一起(只是标记, 取不到也照常办)
    tool.execute = async (args, exec) => { try { return await withOrigin({ session: exec && exec.agent && exec.agent.id, tool: tool.name }, () => run(args, exec)); } finally { meDrop(); if (Date.now() - syncedAt > 60000) sync().catch(() => {}); } };
  }
  ctx.effect(() => {
    apply_(null, false); // 先只放「今日」, 取到账号后按权限补齐
    sync().catch(() => {});
    return () => { disposed = true; for (const off of registered.values()) { try { if (typeof off === 'function') off(); } catch { /* ignore */ } } registered.clear(); };
  });
  const prompt = get('systemPrompt');
  if (prompt && typeof prompt.section === 'function') ctx.effect(() => prompt.section({ name: 'rgbs-sales-desk', order: 180, text: () => `${PROMPT}\n\n${known ? accountNote(account) : ''}`.trim() }));

  const routes = {
    'GET /state': async () => {
      const baseUrl = (await read(URL_REF)) || DEFAULT_BASE_URL;
      if (!(await read(KEY_REF))) { sync(null); return { connected: false, base_url: baseUrl }; }
      try { const me = await meNow(); sync(me); return { connected: true, base_url: baseUrl, me }; }
      catch (e) {
        // Key 被 CRM 拒了才算「没连接」。CRM 一时连不上(502 / 断网)不是 Key 的问题:
        // 认得这个账号就照旧显示, 不认得(刚启动就连不上)也说清楚 Key 还在, 别让人以为要重填。
        const refused = e && (e.status === 401 || e.status === 403);
        if (!refused && known && account) return { connected: true, base_url: baseUrl, me: account, stale: true };
        return { connected: false, base_url: baseUrl, error: message(e), ...(refused ? {} : { unreachable: true }) };
      }
    },
    // 先用新 Key 试连一次, 通了才保存
    'POST /connect': async (body) => {
      const key = String(body.key || '').trim();
      const baseUrl = String(body.base_url || '').trim().replace(/\/+$/, '');
      if (!/^rgbs_[A-Za-z0-9_-]{20,}$/.test(key)) throw new CrmError('bad_key', 'Key 格式不对，应以 rgbs_ 开头。', 400);
      if (baseUrl && !/^https?:\/\/[^\s/]+(\/[^\s]*)?$/.test(baseUrl)) throw new CrmError('bad_url', 'CRM 地址格式不对。', 400);
      if (baseUrl && !allowedBase(baseUrl)) throw new CrmError('bad_url', 'CRM 地址只能是公司的 CRM（https://crm.rgb-shine.com）。别人给的其它地址不要填，Key 会被送到那边去。', 400);
      const me = await createCrm({ getKey: async () => key, getBaseUrl: async () => baseUrl || DEFAULT_BASE_URL }).me();
      meDrop();
      await credentials.set(KEY_REF, key);
      if (baseUrl && baseUrl !== DEFAULT_BASE_URL) await credentials.set(URL_REF, baseUrl);
      else await credentials.unset(URL_REF).catch(() => {});
      sync(me);
      return { connected: true, base_url: baseUrl || DEFAULT_BASE_URL, me };
    },
    'POST /disconnect': async () => {
      await credentials.unset(KEY_REF).catch(() => {});
      meDrop();
      sync(null);
      return { connected: false };
    },
    'GET /today': async () => {
      const me = await meNow();
      // 询价组账号没有客户和跟进, 只看今天经业务台办过什么
      const [followups, changes] = await Promise.all([me.role === 'inquiry' ? { items: [], total: 0, shown: 0 } : crm.followUps({ state: 'due', limit: 10 }), crm.changes({ days: 1 })]);
      return { me, followups, changes };
    },
    // 首页(工作台 + 业务概览): 各块各取各的, 某一块没权限或出错就不带那一块, 不拖累整页
    'GET /home': async () => {
      // CRM 支持一次给齐(features 里有 home)就只发一个请求; 不支持(旧版 CRM)或这一趟没成, 照原来的办法各取各的
      const known_ = known && account && (account.features || []).includes('home');
      if (known_) { try { const all = await crm.home(); if (all && all.me) { meAt = Date.now(); meP = Promise.resolve(all.me); return all; } } catch (e) { if (e && (e.status === 401 || e.status === 403)) throw e; } }
      const me = await meNow();
      const soft = (p) => p.then((r) => r, () => null);
      const sales = me.role !== 'inquiry';
      const boss = me.role === 'admin' && (me.features || []).includes('boss');
      const [followups, projects, inquiries, emails, review, quotes, pis, customers, changes, approvals, sales_data] = await Promise.all([
        sales ? soft(crm.followUps({ state: 'due', limit: 30 })) : null,
        sales ? soft(crm.followUps({ state: 'all', limit: 50 })) : null,
        sales ? soft(crm.inquiries({ limit: 20 })) : null,
        sales ? soft(crm.emails({ direction: 'in', days: 7, limit: 20 })) : null,
        sales ? soft(crm.reviewEmails({ limit: 10 })) : null,
        soft(crm.docs({ limit: 30 })),
        soft(crm.docs({ type: 'pi', limit: 15 })),
        sales ? soft(crm.searchCustomers('')) : null,
        soft(crm.changes({ days: 7 })),
        (me.can || {}).approve ? soft(crm.approvals()) : null,
        boss ? soft(crm.bossSales()) : null,
      ]);
      return { me, followups, projects, inquiries, emails, review, quotes, pis, customers, changes, approvals, sales_data };
    },
    // ---------- 审批面板(v0.28, 用户 12-21): 材料在页面里看; 批准 / 退回要照着 CRM 发来的图输 4 位验证码 ----------
    // 这几条路由只给审批面板用: 验证码图只回给页面(浏览器), 不经过助理的工具, 助理看不到。
    'GET /approvals': async () => {
      const soft = (p) => p.then((r) => r, () => null);
      const [pending, recent] = await Promise.all([crm.approvals(), soft(crm.approvalsRecent())]);
      return { pending, recent };
    },
    'POST /approval/material': async (body) => crm.approvalMaterial({ type: body.type === 'pi' ? 'pi' : 'quote', no: String(body.no || '').slice(0, 40) }),
    'POST /approval/challenge': async (body) => crm.approvalChallenge({
      items: (Array.isArray(body.items) ? body.items : []).slice(0, 20).map((x) => ({ type: x && x.type === 'pi' ? 'pi' : 'quote', no: String((x && x.no) || '').slice(0, 40) })),
      decision: body.decision === 'rejected' ? 'rejected' : 'approved', note: String(body.note || '').slice(0, 500) || undefined,
    }),
    'POST /approval/confirm': async (body) => crm.approvalConfirm({ challenge_id: Number(body.challenge_id), code: String(body.code || '').replace(/\D/g, '').slice(0, 4), note: String(body.note || '').slice(0, 500) || undefined }),
    // ---------- 老板端(v0.28, 仅管理员; CRM 那边各接口自己把关) ----------
    'GET /boss/sales': async () => crm.bossSales(),
    'GET /boss/updates': async () => crm.bossUpdates({ limit: 300 }),
    'POST /boss/seen': async (body) => crm.bossSeen({ project_id: Number(body.project_id) }),
    'GET /boss/inquiries': async () => crm.inquiries({ limit: 100 }),
    'POST /boss/remind': async (body) => crm.remindInquiry({ thread_key: String(body.thread_key || '').slice(0, 500), note: String(body.note || '').slice(0, 300) || undefined }),
    // 指派新询盘: 先出确认单(不动数据), 页面上再点一次「确认指派」才提交(走原有的 /pending/commit)
    'POST /boss/assign': async (body) => crm.prepare({ kind: 'assign_inquiry', thread_key: String(body.thread_key || '').slice(0, 500), assignee: String(body.assignee || '').slice(0, 80), note: String(body.note || '').slice(0, 500) || undefined }),
    'GET /price-table': async () => crm.priceTable(),
    // 报价与 PI 页: 最近 30 份(CRM 一次最多给 30); 带搜索词时由 CRM 去找, 能找到更早的
    'POST /docs': async (body) => {
      const word = String(body.q || '').trim().slice(0, 80);
      const soft = (p) => p.then((r) => r, () => null);
      const [quotes, pis] = await Promise.all([soft(crm.docs({ limit: 30, ...(word ? { q: word } : {}) })), soft(crm.docs({ type: 'pi', limit: 30, ...(word ? { q: word } : {}) }))]);
      return { quotes, pis };
    },
    // 客户页: 名下客户 + 在跟项目(询价组没有这两样)
    'GET /customers': async () => {
      const me = await meNow();
      if (me.role === 'inquiry') return { customers: null, projects: null };
      const soft = (p) => p.then((r) => r, () => null);
      const [customers, projects] = await Promise.all([soft(crm.searchCustomers('')), soft(crm.followUps({ state: 'all', limit: 200 }))]);
      return { customers, projects };
    },
    // 客户详情页(v0.24): 资料 + 项目 + 往来给全, 外加这个客户的报价单与 PI(取不到单据不拦着看资料)
    'POST /customer': async (body) => {
      const id = Number(body.id);
      const soft = (p) => p.then((r) => r, () => null);
      const [customer, quotes, pis] = await Promise.all([crm.customer(id, undefined, true), soft(crm.docs({ customer_id: id, limit: 30 })), soft(crm.docs({ type: 'pi', customer_id: id, limit: 30 }))]);
      return { customer, quotes, pis };
    },
    // 工作台首页顶上几个数字各自的清单页(v0.26): 要的条数比首页多(CRM 给多少算多少, 回包里有总数)
    'POST /list': async (body) => {
      const k = String(body.kind || '');
      if (k === 'followups') return crm.followUps({ state: 'due', limit: 200 });
      if (k === 'inquiries') return crm.inquiries({ limit: 100 });
      if (k === 'review') return crm.reviewEmails({ limit: 100 });
      if (k === 'approvals') return crm.approvals();
      if (k === 'drafts') return crm.docs({ limit: 30 });
      throw new CrmError('bad_list', '没有这张清单。', 400);
    },
    // 单据详情页(v0.25): 一份报价单或 PI 的全部内容; 导出文件直接存到本机「下载/RGBs 单据」, 回文件信息
    'POST /doc': async (body) => (body.type === 'pi' ? crm.pi(String(body.no || '').slice(0, 40)) : crm.quote(String(body.no || '').slice(0, 40))),
    'POST /doc/file': async (body) => fetchPdf(body.type === 'pi' ? 'pi' : 'quote', String(body.no || '').slice(0, 40), undefined, body.format === 'xlsx' ? 'xlsx' : 'pdf'),
    // 客户详情页里就地改客户资料(v0.27, 用户 12-21): 与助理改资料走同一条接口、同样留痕可撤销。
    // 只收这几栏——名称和区域用户定了不能在这里改; 空值 = 清空那一栏; contacts 给了就是整份联系人清单。
    'POST /customer/save': async (body) => {
      const me = await meNow();
      if (!toolAllowed('rgbs_update_customer', me)) throw new CrmError('forbidden', '这个账号不能改客户资料。', 403);
      if (!(me.features || []).includes('customer_edit')) throw new CrmError('crm_old', 'CRM 还没更新到支持在这里改客户资料的版本，先让助理改，或到 CRM 网页上改。', 409);
      const req = { customer_id: Number(body.id) }, clear = [], f = body.fields || {};
      for (const k of ['address', 'contact_emails', 'notes', 'country', 'level']) {
        if (typeof f[k] !== 'string') continue;
        const v = f[k].trim();
        if (v) req[k] = v.slice(0, k === 'notes' ? 4000 : 500); else if (k !== 'level') clear.push(k);
      }
      if (clear.length) req.clear = clear;
      if (Array.isArray(body.contacts)) req.contacts_set = body.contacts.slice(0, 40).map((x) => ({ contact_id: x && x.contact_id != null ? Number(x.contact_id) : undefined, name: String((x && x.name) || ''), title: String((x && x.title) || ''), email: String((x && x.email) || ''), phone: String((x && x.phone) || ''), primary: !!(x && x.primary) }));
      return crm.updateCustomer(req);
    },
    // 详情页里就地展开一封邮件的原文
    'POST /mail': async (body) => crm.email(Number(body.id)),
    'GET /update': async () => {
      const u = await checkUpdate();
      const mode = u.newer ? await installMode(get('pluginManager'), u) : 'manual';
      return { ...u, auto: mode !== 'manual', ...(await updateMark(u.current)) };
    },
    // 一键更新: 只装数据桶(读不到时是成品仓库)里 latest.json 指的那一版(地址由本插件拼, 页面传不进别的地址)
    'POST /update/run': async () => {
      const pm = get('pluginManager');
      const u = await checkUpdate();
      const mode = u.newer ? await installMode(pm, u) : 'manual';
      if (mode === 'manual') throw new CrmError('no_auto_update', '这台电脑上不能自动更新，请按下面的地址手动更新。', 409);
      if (updating) return { started: true };
      updating = true;
      try {
        await writeFile(UPDATE_MARK, JSON.stringify({ to: u.latest, at: Date.now() }));
        const r = mode === 'update' ? await pm.updateBundle(PKG, u.latest, { spec: u.pinned })
          : { result: await pm.installBundle(u.url || u.pinned, { expected: { name: PKG, version: u.latest } }) };
        const res = (r && r.result) || {};
        if (res.application === 'applied' || res.application === 'restart-required') {
          updateCache = { at: 0, value: null };
          return { ok: true, restart: res.application === 'restart-required' };
        }
        await rm(UPDATE_MARK, { force: true });
        throw new CrmError('update_failed', res.failedAt === 'spec-host' ? (u.url ? '连不上下载地址，没有更新。请检查网络后再试。' : '连不上 GitHub，没有更新。请检查网络后再试。') : '更新没有成功，现在仍是原来的版本。可以按下面的地址手动更新。', 409);
      } catch (e) {
        if (e instanceof CrmError) throw e;
        await rm(UPDATE_MARK, { force: true }).catch(() => {});
        throw new CrmError('update_failed', '更新没有成功，现在仍是原来的版本。可以按下面的地址手动更新。', 409);
      } finally { updating = false; }
    },
    'GET /changes': async () => crm.changes({ days: 30 }),
    'POST /undo': async (body) => crm.undo(Number(body.change_id)),
    // 确认单: 这几个动作只能由人在页面上点按钮触发(助理的工具里没有它们)
    'POST /pending/state': async (body) => crm.pending(Number(body.pending_id)),
    'POST /pending/ack': async (body) => crm.pendingStep(Number(body.pending_id), 'ack'),
    'POST /pending/commit': async (body) => crm.pendingStep(Number(body.pending_id), 'commit'),
    // 报价选项卡: 每改一项重新算价(不写库); 「生成报价」由人在卡片上按
    'POST /quote/options': async (body) => { const r = await crm.quoteOptions(body); if (r.choose) throw new CrmError('need_choice', r.choose.message || '还有一项没定。', 409); return r; },
    'POST /quote/create': async (body) => { const r = await crm.createQuote(body); if (r.choose) throw new CrmError('need_choice', r.choose.message || '还有一项没定。', 409); return r; },
    // 单据 PDF: 文件由 CRM 生成, 存到本机「下载/RGBs 单据」; 只能打开本插件自己存过的文件
    'POST /file/open': async (body) => { try { return await files.open(String(body.path || ''), !!body.reveal); } catch (e) { throw new CrmError('file_gone', message(e), 409); } },
    'POST /pending/cancel': async (body) => crm.pendingStep(Number(body.pending_id), 'cancel'),
  };

  const server = get('webServer');
  for (const [key, run] of Object.entries(routes)) {
    const [method, path] = key.split(' ');
    ctx.effect(() => server.register({
      kind: 'exact',
      path: ROUTE + path,
      handler: (req, res) => {
        if (method === 'POST' && !READ_POSTS.has(path)) meDrop(); // 页面上按了会改东西的按钮: 账号那几个数字可能变了
        withOrigin({ tool: `page:${path}` }, () => handle(req, res, method, run)).catch((e) => send(res, 500, { error: { code: 'internal', message: message(e) } }));
      },
    }));
  }
  // 品牌图(真 logo 与方形的 R 标), 给 Client 当遮罩用
  for (const name of ['logo.png', 'mark.png']) {
    ctx.effect(() => server.register({
      kind: 'exact',
      path: `${ROUTE}/${name}`,
      handler: (_req, res) => {
        readFile(new URL(`./assets/${name}`, import.meta.url)).then((buf) => {
          res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=86400' });
          res.end(buf);
        }).catch(() => { res.writeHead(404); res.end(); });
      },
    }));
  }
}

/** 用 POST 但只是查 / 算的路由(不改 CRM 里的东西)。 */
const READ_POSTS = new Set(['/docs', '/pending/state', '/quote/options', '/file/open', '/update/run', '/approval/material', '/approval/challenge', '/boss/assign']);
const message = (e) => (e instanceof CrmError ? e.message : String((e && e.message) || e));

async function handle(req, res, method, run) {
  if (req.method !== method) return send(res, 405, { error: { code: 'method_not_allowed', message: '请求方式不对。' } });
  let body = {};
  if (method === 'POST') {
    const chunks = [];
    let size = 0;
    for await (const c of req) { size += c.length; if (size > BODY_LIMIT) return send(res, 413, { error: { code: 'too_large', message: '内容太长。' } }); chunks.push(c); }
    try { body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}; } catch { return send(res, 400, { error: { code: 'bad_json', message: '请求格式不对。' } }); }
    if (!body || typeof body !== 'object') body = {};
  }
  try {
    send(res, 200, await run(body));
  } catch (e) {
    if (e instanceof CrmError) return send(res, e.status >= 400 && e.status < 500 ? e.status : 502, { error: { code: e.code, message: e.message } });
    throw e;
  }
}

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

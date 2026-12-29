/**
 * RGBs 业务台 · Client 半(纯 JS, 无构建)。
 *   · 侧栏入口 + 主区「今日」页(连接 CRM / 今日待办 / 业务台今天替你改了什么)
 *   · 输入框上方一条: 身份与连接、正在处理的对象; 空白会话时给今日数字与常用开场
 *   · 对话里的结果卡: 按工具名接管 rgbs_* 工具结果的显示
 * 颜色只用宿主主题变量; 不引用任何 Harness Client 包; factory 无副作用。
 */
window.__ModuleLoader__.load({
  id: '@rgbs/sales-desk',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useCallback, useSyncExternalStore } = React;

    const NS = 'rgbsSalesDesk'; // 不与包名同名: 包名这个命名空间留给宿主读 locale/*.json 的展示文案
    const PANEL = 'rgbs-desk';
    const ROUTE = '/rgbs-desk';
    const TOOLS = ['rgbs_today', 'rgbs_followups', 'rgbs_customer', 'rgbs_add_followup', 'rgbs_undo',
      'rgbs_update_customer', 'rgbs_create_customer', 'rgbs_create_project', 'rgbs_update_project',
      'rgbs_inquiries', 'rgbs_file_inquiry', 'rgbs_dismiss_inquiry', 'rgbs_review_emails', 'rgbs_attach_email',
      'rgbs_emails', 'rgbs_email', 'rgbs_draft_reply',
      'rgbs_customers', 'rgbs_prices', 'rgbs_quotes', 'rgbs_quote', 'rgbs_draft_quote', 'rgbs_doc_status', 'rgbs_create_pi',
      'rgbs_archive_project', 'rgbs_delete_followup', 'rgbs_transfer_customer', 'rgbs_assign_inquiry', 'rgbs_price_change', 'rgbs_approvals', 'rgbs_decide', 'rgbs_pending_status', 'rgbs_doc_pdf', 'rgbs_revise_quote',
      'rgbs_price_export', // 12-17 补: 此前漏登记, 导出价格表的文件卡在对话里一直没显示
      // 第五批(§7.205)
      'rgbs_revise_pi', 'rgbs_addon_price_change', 'rgbs_model_listing', 'rgbs_company_info', 'rgbs_outreach_list', 'rgbs_draft_emails',
      'rgbs_radar', 'rgbs_radar_lead', 'rgbs_radar_decide', 'rgbs_radar_status', 'rgbs_radar_convert',
      'rgbs_fill_customers', // 12-21: 交表代补客户资料
      'rgbs_sales_data', 'rgbs_a_updates', 'rgbs_remind_inquiry']; // v0.28 老板端

    const zh = {
      'nav': 'RGBs 业务台',
      'brand': '业务台',
      'connected': 'CRM 已连接',
      'disconnected': '未连接 CRM',
      'connect.go': '去连接',
      'connect.title': '连接 CRM',
      'connect.lead': '登录 CRM 网页，点右上角的钥匙图标生成你自己的业务台 Key，填到这里。连接后，助理能看能改的范围和你登录 CRM 网页时一样。', 'connect.get': '去 CRM 网页生成 Key',
      'connect.key': '业务台 Key',
      'connect.advanced': 'CRM 地址（一般不用改）',
      'connect.submit': '连接',
      'connect.submitting': '连接中…',
      'disconnect': '断开',
      'hero.g.night': '夜深了', 'hero.g.morning': '早上好', 'hero.g.noon': '中午好', 'hero.g.afternoon': '下午好', 'hero.g.evening': '晚上好', 'hero.named': '{g}，{name}', 'hero.sub.due': '今天有 {n} 个项目该跟进', 'hero.sub.appr': '有 {n} 份单据等你审批', 'hero.sub.off': '还没连接 CRM，先到业务台页填 Key',
      'foot.crm': '打开 CRM', 'foot.appr': '待审批', 'foot.appr.tip': '有 {n} 份单据等你审批，点一下让助理列出来', 'foot.connect': '连接 CRM',
      'at.customers': '客户', 'at.projects': '项目', 'at.models': '型号', 'at.open': '在跟 {n} 个项目', 'slash.title': 'RGBs 业务台', 'st.log': '记跟进', 'st.log.d': '刚联系了（客户名），情况是：', 'st.today': '今天该跟谁', 'st.today.d': '今天该跟谁？',
      'nav.home': '工作台', 'nav.prices': '价格表', 'nav.docs': '报价与 PI', 'nav.customers': '客户',
      'dp.title': '报价与 PI', 'dp.note': '列的是最近 30 份；更早的用搜索找，或到 CRM 里看。点一行看这份单据的明细。', 'dp.tab.quotes': '报价单 {n}', 'dp.tab.todo': '未发出 {n}', 'dp.tab.pis': 'PI {n}', 'dp.ph': '搜单号、客户或内容', 'dp.no': '单号', 'dp.customer': '客户', 'dp.what': '内容', 'dp.amount': '金额', 'dp.date': '日期', 'dp.none': '没有符合的单据', 'dp.shown': '显示 {shown} 份 · 共 {total} 份',
      'cp.title': '客户与项目', 'cp.note': '你名下的客户和在跟的项目。点一行看这个客户的资料、项目和往来。', 'cp.tab.customers': '客户 {n}', 'cp.tab.projects': '在跟项目 {n}', 'cp.ph': '搜客户、国家或项目', 'cp.level': '等级', 'cp.country': '国家 / 区域', 'cp.open': '在跟项目', 'cp.project': '项目', 'cp.state': '跟进情况', 'cp.last': '最近进度', 'cp.none': '没有符合的', 'cp.na': '这个账号没有客户和项目（询价组只管价格与审批）。', 'mark.tip': '这段对话在办 {name} 的事',
      'hl.shown': '显示 {shown} 条 · 共 {total} 条', 'hl.total': '共 {total} 条', 'hl.more': '其余的到 CRM 里看', 'hl.ph': '在这张清单里搜', 'hl.inq.wait': '未回复 {n}', 'hl.inq.all': '全部 {n}', 'hl.col.from': '来信方', 'hl.col.subject': '主题与摘要', 'hl.col.spec': '规格', 'hl.col.when': '来信', 'hl.inq.todo': '未回复', 'hl.col.type': '类型', 'hl.col.flag': '要看的点', 'hl.col.by': '建单人', 'hl.review.go': '让助理逐封确认', 'hl.none': '没有符合的', 'hl.drafts.note': '只在最近 30 份报价单里找；更早的到「报价与 PI」页搜', 'hl.col.guess': '可能的项目',
      'ce.edit': '编辑', 'ce.save': '保存', 'ce.saving': '保存中…', 'ce.cancel': '取消', 'ce.country': '国家', 'ce.level': '等级', 'ce.mails': '客户邮箱', 'ce.mails.tip': '多个用逗号分开；系统靠它把来信归到这个客户', 'ce.name': '姓名', 'ce.title': '职务', 'ce.phone': '电话', 'ce.primary': '主联系人', 'ce.remove': '删除', 'ce.add': '加一位联系人', 'ce.saved': '已保存', 'ce.same': '没有改动', 'ce.addr.ph': '公司注册地址或收件地址', 'ce.fixed': '客户名称和区域要到 CRM 网页上改', 'ce.leave': '改的内容还没保存，确定不要了吗？',
      'md.prev': '返回', 'md.mail': '邮件', 'md.cc': '抄送', 'md.customer': '看这个客户', 'md.noBody': '（这封邮件没有正文）', 'dd.act.approve': '去审批',
      'dd.back': '报价与 PI', 'dd.lines': '屏体与明细', 'dd.terms': '条款与状态', 'dd.buyer': '买方', 'dd.buyer.note': '印在单据上的', 'dd.company': '公司', 'dd.email': '邮箱', 'dd.phone': '电话', 'dd.approval': '审批', 'dd.lead': '交期', 'dd.warranty': '质保', 'dd.by': '建单', 'dd.version': '版本', 'dd.ver': 'V{v} · 共 {n} 版', 'dd.old': '不是最新版', 'dd.order': '整单', 'dd.warrantyOver': '质保超标准',
      'dd.pdf': '导出 PDF', 'dd.xlsx': '导出 Excel', 'dd.exporting': '正在导出…', 'dd.act.revise': '让助理改', 'dd.act.pi': '转成 PI', 'dd.say.revise': '改一下报价 {no}', 'dd.say.revisePi': '改一下 PI {no}', 'dd.say.pi': '把报价 {no} 转成 PI',
      'cd.back': '客户列表', 'cd.act.follow': '记跟进', 'cd.act.quote': '起草报价', 'cd.act.edit': '改资料', 'cd.say.follow': '给 {name} 记一条跟进（customer_id={id}）', 'cd.say.quote': '给 {name} 起草一份报价（customer_id={id}）', 'cd.say.edit': '改一下 {name} 的资料（customer_id={id}）',
      'cd.info': '客户资料', 'cd.otherMail': '其他邮箱', 'cd.notes': '备注', 'cd.owner': '负责人', 'cd.projects': '项目', 'cd.tab.open': '在跟 {n}', 'cd.tab.closed': '已结束 {n}', 'cd.noClosed': '没有已结束的项目', 'cd.pick.tip': '点一下，下面的往来只看这个项目；再点一下看全部',
      'cd.timeline': '往来', 'cd.f.all': '全部', 'cd.f.follow': '跟进', 'cd.f.mail': '邮件', 'cd.only': '只看', 'cd.only.clear': '看全部项目', 'cd.capped': '只列最近 {n} 条，更早的到 CRM 里看', 'cd.none': '没有符合的往来',
      'cd.mail.open': '展开原文', 'cd.mail.close': '收起原文', 'cd.docs': '报价与 PI', 'cd.noQuotes': '还没有给这个客户出过报价单', 'cd.noPis': '还没有给这个客户出过 PI',
      'ph.sales': '说说要办的事；打 @ 选客户、项目或型号，打 / 看常用事项', 'ph.inquiry': '说说要办的事；打 @ 选型号，打 / 看常用事项', 'ph.off': '先连接 CRM，再让助理帮你办事',
      'theme': 'RGBs 主题', 'theme.tip': '给整个界面换上 RGBs 的蓝色配色（浅色、深色各一套，跟着 DSH 的外观设置走）；随时可以关掉，只影响这台电脑',
      'disconnect.confirm': '断开后助理不能再读写 CRM，Key 会从这台电脑上清除。确定断开？',
      'loading': '加载中…', 'refreshing': '正在刷新',
      'set.summary': '连接 CRM 的 Key、配色和版本',
      'set.conn': 'CRM 连接', 'set.conn.off': '还没有连接。填入你的 Key 后助理才能读写 CRM。', 'set.conn.at': '地址 {url}',
      'set.theme': 'RGBs 主题', 'set.theme.d': '给整个界面换上 RGBs 的蓝色配色，浅色、深色各一套；只影响这台电脑。',
      'set.ver': '版本', 'set.ver.cur': '当前 {v}', 'set.ver.latest': '已是最新。', 'set.ver.new': '有新版本 {latest}。', 'set.ver.checking': '正在检查…',
      'set.open.h': '业务台页面', 'set.open': '打开业务台', 'set.open.d': '今日工作台、客户、价格表、报价与 PI 都在侧栏的业务台里。',
      'act.title': '业务台已启用', 'act.body': '还差一步：填入你的 Key。登录 CRM 网页，点右上角的钥匙图标生成。', 'act.go': '去填 Key', 'act.later': '以后再说',
      'retry': '重试',
      'conn.down': 'CRM 暂时连不上。你的 Key 还保存着，不用重填，稍等一下再试。', 'conn.at': '现在连的地址是 {url}，不是公司的正式地址。', 'conn.change': '换 Key 或地址',
      'role.admin': '管理员',
      'count.followups': '该跟进',
      'count.inquiries': '新询盘',
      'count.review': '待确认邮件',
      'today.due': '该跟进的项目',
      'today.dueEmpty': '没有该跟进的项目',
      'today.changes': '业务台今天替你改了什么',
      'today.changesEmpty': '今天还没有改动',
      'today.ask': '可以直接对助理说',
      'truncated': '仅显示 {shown} 条 · 共 {total} 条',
      'starter.today': '今天该跟谁？',
      'st.newCustomer': '新建客户', 'st.newCustomer.d': '新建客户：（公司名），（国家），联系人（姓名），邮箱（邮箱）',
      'st.newProject': '新建项目', 'st.newProject.d': '给（客户名）建一个项目：（型号或间距），（面积或尺寸），预计（金额）',
      'st.mail': '最近来信', 'st.mail.d': '最近三天有哪些来信？',
      'st.price': '查价格', 'st.price.d': '（型号或系列）多少钱？',
      'st.quote': '做报价', 'st.quote.d': '给（客户名）报（型号），（宽 × 高或几列几行）',
      'st.revise': '改报价', 'st.revise.d': '把报价（单号）的（哪一项）改成（什么）',
      'st.transfer': '转移客户', 'st.transfer.d': '把（客户名）转给（组员名）',
      'st.approvals': '有什么要批的', 'st.approvals.d': '有什么要批的？',
      'st.priceChange': '改价格库', 'st.priceChange.d': '（型号或系列）的（哪一项价格）改成（多少，或涨跌多少）',
      'st.outreach': '写开发信', 'st.outreach.d': '给（哪些客户或哪条雷达线索）写一封（什么内容）的邮件',
      'starter.log': '记一条跟进',
      'starter.customer': '看一个客户的情况',
      'starter.logDraft': '刚联系了（客户名），情况是：',
      'starter.customerDraft': '（客户名）现在什么情况？',
      'row.ask': '{customer} › {project} 现在什么情况？（项目 {id}）',
      'focus': '正在处理',
      'focus.clear': '清除',
      'sum.crm': 'CRM',
      'sum.today': '今日待办',
      'card.working': '正在查 CRM…',
      'card.writing': '正在写入 CRM…',
      'card.failed': '没办成',
      'card.open': '在 CRM 打开',
      'card.saved': '已记录',
      'card.next': '下次跟进 {date}',
      'card.undo': '撤销',
      'card.undoing': '撤销中…',
      'card.undone': '已撤销',
      'card.followups': '该跟进 · 共 {total} 个',
      'card.followupsAll': '在跟项目 · 共 {total} 个',
      'card.lastNote': '上次',
      'card.projects': '在跟项目',
      'card.projectsMore': '显示 {shown} 个 · 共 {total} 个',
      'card.noProjects': '没有在跟的项目',
      'card.recent': '最近往来',
      'card.noRecent': '还没有往来记录',
      'card.contact': '联系人',
      'card.noContact': '未填联系人',
      'card.address': '地址', 'card.noAddress': '未填地址', 'card.primary': '主联系人', 'card.noName': '（未填姓名）', 'card.contactsMore': '还有 {n} 位', 'card.custMail': '客户邮箱',
      'fill.preview': '补客户资料 · 待确认', 'fill.done': '客户资料已补', 'fill.sum.will': '{n} 个会补上', 'fill.sum.done': '已补 {n} 个', 'fill.sum.same': '{n} 个已有内容', 'fill.sum.miss': '{n} 个没找到', 'fill.sum.many': '{n} 个有重名', 'fill.sum.error': '{n} 个有问题',
      'fill.st.will': '会补', 'fill.st.done': '已补', 'fill.st.same': '不动', 'fill.st.miss': '没找到', 'fill.st.many': '有重名', 'fill.st.error': '有问题', 'fill.st.empty': '没内容',
      'fill.same': '要补的栏已有内容', 'fill.many': '对上多个客户：{names}', 'fill.empty': '这一行没有可补的内容', 'fill.miss': '我的客户里没有这家，名字可能写法不同，或还没建档', 'fill.note.fill': '只补空着的栏，已有内容的不动', 'fill.note.over': '表里有的栏会盖掉现有内容',
      'fill.go': '确认写入', 'fill.go.say': '清单没问题，按这张清单写入。', 'fill.hint': '还没有写入 CRM',
      'card.days': '{n} 天未联系',
      'card.scheduled': '排期 {date}',
      'card.paused': '已暂停',
      'card.level': '{level} 级',
      'ev.email.in': '收到',
      'ev.email.out': '发出',
      'ev.followup': '跟进',
      'ev.annotation': '批注',
      'ev.summary': '摘要',
      'choose.customer': '选 {name}（customer_id={id}）',
      'choose.project': '选「{project}」（project_id={id}）',
      'choose.confirm': '仍要新建这个客户',
      'choose.cancel': '不建了',
      'starter.inquiries': '新询盘有哪些？',
      'starter.review': '待确认邮件有哪些？',
      'starter.mail': '最近三天有哪些来信？',
      'act.add_followup': '已记录',
      'act.update_customer': '已改客户资料',
      'act.create_customer': '已新建客户',
      'act.update_project': '已改项目',
      'act.create_project': '已新建项目',
      'act.file_inquiry': '已建档',
      'act.dismiss_inquiry': '已忽略',
      'act.attach_email': '已挂到项目',
      'act.create_quote': '已起草报价',
      'act.create_pi': '已出 PI',
      'act.quote_status': '已改报价状态',
      'act.pi_status': '已改 PI 状态',
      'choose.model': '报 {model}',
      'price.title': '标准价 · {q}',
      'price.series': '现有系列',
      'price.ask': '需询价',
      'price.none': '没有找到对应的价格',
      'price.more': '共 {total} 个型号，显示前 {n} 个',
      'price.option': '增值项目',
      'price.accessory': '配件',
      'doc.quotes': '报价单 · 共 {total} 份',
      'doc.pis': 'PI · 共 {total} 份',
      'doc.none': '没有单据',
      'doc.quote': '报价',
      'doc.pi': 'PI',
      'doc.total': '合计',
      'doc.status': '状态',
      'doc.terms': '价格条款',
      'doc.valid': '有效期至',
      'doc.pay': '付款条款',
      'doc.deposit': '定金',
      'doc.bank': '收款账户',
      'doc.discount': '折扣',
      'doc.from': '来自报价',
      'doc.below': '低于指导价',
      'doc.placeholder': '含需询价',
      'doc.sets': '× {n} 套',
      'doc.view': '看 {no} 的明细',
      'doc.pisOf': '已转 PI',
      'card.noUndo': '要改请到 CRM',
      'inq.title': '新询盘 · 共 {total} 条',
      'inq.unreplied': '未回复 {n} 条',
      'inq.empty': '没有新询盘',
      'inq.new': '新客户',
      'inq.old': '老客户',
      'inq.replied': '已回复',
      'inq.waiting': '未回复',
      'inq.days': '{n} 天前',
      'inq.today': '今天',
      'inq.file': '建档',
      'inq.dismiss': '忽略',
      'inq.reply': '起草回复', 'mail.view': '看邮件',
      'inq.file.say': '新询盘第 {n} 条（{name}）建档',
      'inq.dismiss.say': '忽略新询盘第 {n} 条（{name}）',
      'inq.reply.say': '帮我起草回复新询盘第 {n} 条（{name}）',
      'rev.title': '待确认邮件 · 共 {total} 封',
      'rev.empty': '没有待确认邮件',
      'rev.attach': '挂到',
      'rev.match': '规格对得上',
      'rev.newProject': '是新机会，建档',
      'rev.attach.say': '待确认邮件第 {n} 封（{name}）挂到「{project}」（project_id={id}）',
      'rev.file.say': '待确认邮件第 {n} 封（{name}）是新机会，建档',
      'rev.dismiss.say': '忽略待确认邮件第 {n} 封（{name}）',
      'mail.titleCustomer': '{name} 的邮件 · 共 {total} 封',
      'mail.titleRecent': '最近 {days} 天的邮件 · 共 {total} 封',
      'mail.titleSearch': '邮件 · 共 {total} 封',
      'mail.unfiled': '未建档',
      'mail.latest': '邮件已同步到 {date}，之后的还没同步到',
      'mail.newest': '不限日期的话，最新一封是 {date} 的',
      'mail.hiddenPromo': '另有 {n} 封推广信或垃圾信没显示',
      'cust.title': '我的客户 · 共 {total} 个',
      'cust.open': '在跟 {n}',
      'cust.more': '只显示前 {n} 个',
      'cust.view': '看一下 {name}（customer_id={id}）',
      'turn.more': '本轮还查了 {n} 次，结果已收起',
      'mail.more': '看后面 {n} 封',
      'mail.more.say': '继续看后面的邮件（从第 {n} 封起）',
      'mail.thread': '同一会话的其它邮件',
      'mail.to': '收件人',
      'mail.empty': '没有邮件',
      'mail.noSummary': '（没有摘要）',
      'mail.open.say': '看一下 {date}「{subject}」这封邮件的原文（邮件 {id}）',
      'mail.from': '发件人',
      'mail.truncated': '正文过长，只显示前一部分',
      'mail.reply.say': '帮我起草回复这封邮件（邮件 {id}）',
      'draft.title': '回复草稿',
      'draft.notSent': '只是草稿，不会自动发出',
      'draft.todo': '{n} 处待填',
      'draft.subject': '主题',
      'draft.copyBody': '复制正文',
      'draft.copySubject': '复制主题',
      'draft.copied': '已复制',
      'draft.points': '要点',
      'act.archive_project': '已归档',
      'act.revise_pi': '已另存 PI 新版本',
      'act.radar_decide': '已处理雷达线索', 'act.radar_adopt': '已采纳', 'act.radar_defer': '已暂挂', 'act.radar_reject': '已拒绝', 'act.radar_status': '已更新进展', 'act.radar_convert': '已转为客户',
      'file.saved.xlsx': '已取到 Excel',
      'drafts.title': '邮件草稿 · {n} 封', 'drafts.to': '写给', 'drafts.copyTo': '复制邮箱',
      'out.title': '客户名单 · 共 {total} 家', 'out.noEmail': '{n} 家没有邮箱', 'out.never': '没有联系记录', 'out.days': '{n} 天没联系', 'out.noMail': '没有邮箱', 'out.orders': '成交 {n} 单',
      'radar.title': '雷达 · {tab} {total} 条', 'radar.lead': '雷达线索', 'radar.none': '这里没有线索。', 'radar.score': '{n} 分', 'radar.locked': '{name} 在跟', 'radar.touch': '复联 {date}',
      'radar.view': '看一下雷达线索 {name}（lead_id={id}）', 'radar.owner': '归 {name}', 'radar.customer': '已转为客户 {name}', 'radar.angle': '切入角度', 'radar.reason': '原因', 'radar.checks': '判据与证据', 'radar.readonly': '这条由别人在跟，只能看',
      'radar.adopt': '采纳', 'radar.defer': '暂挂', 'radar.reject': '拒绝', 'radar.mail': '写开发信', 'radar.convert': '转为客户',
      'radar.adopt.say': '采纳雷达线索 {name}（lead_id={id}）', 'radar.defer.say': '把雷达线索 {name}（lead_id={id}）先暂挂', 'radar.reject.say': '我要拒绝雷达线索 {name}（lead_id={id}）',
      'radar.mail.say': '给雷达线索 {name}（lead_id={id}）写一封开发信', 'radar.convert.say': '把雷达线索 {name}（lead_id={id}）转为客户',
      'pend.wait': '等你确认',
      'pend.done': '已执行',
      'pend.cancelled': '已取消',
      'pend.expired': '已过期，没有执行',
      'pend.cancel': '取消',
      'pend.back': '返回',
      'pend.final': '最后确认：{label}',
      'pend.busy': '处理中…',
      'pend.more': '共 {total} 项，显示前 {n} 项',
      'pend.ttl': '10 分钟内有效',
      'pend.all': '共 {total} 项，可上下滚动看全',
      'pend.redo': '要办请让助理重新出一张',
      'appr.title': '待审批 · {total} 份',
      'appr.empty': '没有等你审批的单据',
      'home.mail': '邮件', 'home.mail.wait': '未回复询盘 {n}', 'home.mail.recent': '最近来信', 'home.mail.review': '待确认 {n}',
      'home.mail.none.wait': '没有等你回复的询盘', 'home.mail.none.recent': '最近 7 天没有客户来信', 'home.mail.none.review': '没有待确认归属的邮件',
      'home.docs': '报价与 PI', 'home.docs.todo': '未发出 {n}', 'home.docs.quotes': '报价单', 'home.docs.pis': 'PI',
      'home.docs.none.todo': '没有停在草稿的报价', 'home.docs.none.quotes': '还没有报价单', 'home.docs.none.pis': '还没有 PI',
      'home.work': '客户与项目', 'home.work.due': '该跟进 {n}', 'home.work.projects': '在跟项目', 'home.work.customers': '客户', 'home.work.open': '在跟 {n}',
      'home.work.none.customers': '名下还没有客户', 'home.work.none.projects': '没有在跟的项目',
      'home.price': '价格表',
      'demo.bar': '演示环境', 'demo.note': '连的是 CRM 演示环境：数据是正式系统的副本，在这里办的事不会进入正式系统，每晚自动重置。',
      'upd.title': '有新版本 {latest}', 'upd.now': '现在是 {current}。', 'upd.how': '现在是 {current}。复制地址，到 DSH 插件页添加一次（会替换旧版本），然后重启 DSH。', 'upd.copy': '复制地址', 'upd.copied': '已复制',
      'upd.run': '更新', 'upd.running': '正在更新，大约一分钟，请不要关闭 DSH…', 'upd.restart': '新版本已装好，重启 DSH 后生效。', 'upd.done': '已更新到 {version}。',
      'upd.failed': '更新没有成功，现在仍是原来的版本。可以再试一次，或复制地址到 DSH 插件页添加一次（会替换旧版本）。', 'upd.retry': '再试一次',
      'pend.web.go': '去 CRM 网页确认', 'pend.web.check': '我确认过了', 'pend.web.note': '审批和改价格库要你本人登录 CRM 后确认，10 分钟内有效',
      'home.changes': '经业务台办过的事（近 7 天）', 'home.say.quote': '做一份报价', 'home.say.quoteDraft': '帮我给客户 做一份报价，型号 ，尺寸 ',
      'home.title': '今日工作台', 'home.locale': 'zh-CN', 'home.kpi.followups': '到期没联系的项目', 'home.kpi.inq': '系统识别出的新询盘', 'home.kpi.inq.wait': '其中 {n} 条还没回复',
      'home.kpi.review': '要定归到哪个项目', 'home.kpi.drafts': '未发出报价', 'home.kpi.drafts.note': '停在草稿、还没标已发出', 'home.kpi.approve': '等我审批', 'home.kpi.approve.note': '低于指导价的报价与 PI',
      'home.say.drafts': '我有哪些报价还没发出？', 'home.say.approvals': '有哪些单据等我审批？',
      'pt.title': '标准价格', 'pt.tab.models': '产品价格 {n}', 'pt.tab.options': '增值项目 {n}', 'pt.tab.acc': '控制器与配件 {n}',
      'pt.ph.models': '搜型号、间距或版本，如 IM12、高亮', 'pt.ph.options': '搜增值项目', 'pt.ph.acc': '搜型号、类别或规格',
      'pt.legend.ask': '没有正式价，找询价组', 'pt.legend.na': '这个型号不提供', 'pt.count': '{family} · {n} 个型号', 'pt.found': '全部系列里找到 {n} 个型号',
      'pt.model': '型号', 'pt.half': '半箱', 'pt.price': '价格（USD）', 'pt.opt.name': '增值项目', 'pt.opt.families': '适用系列', 'pt.opt.all': '全部系列', 'pt.opt.perModel': '按型号，见产品价格',
      'pt.acc.all': '全部', 'pt.acc.model': '型号', 'pt.acc.category': '类别', 'pt.acc.spec': '规格',
      'qf.spare.mode': "按比例或按个数", 'qf.spare.qty': "{u}/套",
      'qf.acc': "额外配件",
      'qf.custom': "自定义行",
      'qf.addHint': "要加配件、加自定义收费行，直接跟助理说（如「加 2 张 A8s」「加一行安装费 500 美元」）。",
      'qf.priceHint': "单价框里填数 = 这一行按这个价报（0 = 免费送）；清空 = 回到标准价。低于指导价会进审批。",
      'qf.title.revise': "修改报价 {no} → V{v}",
      'qf.hint.revise': "看过后按右边的按钮另存为新版本，V{v} 留底。",
      'qf.create.revise': "另存为 V{v}",
      'qf.done.revise.say': "我在卡片上把报价 {no} 另存为了 V{v}。",
      'qf.title': "报价选项",
      'qf.head': "表头条款",
      'qf.ctrl': "控制器",
      'qf.ctrl.none': "未选 = 报价不含控制器",
      'qf.ctrl.included': "系列价格已含{d}，不单独计价",
      'qf.ctrl.add': "添加控制器（带载够的 {n} 款）…",
      'qf.perSet': "台/套",
      'qf.perSetUnit': "个/套",
      'qf.remove': "移除",
      'qf.pack': "包装",
      'qf.pack.crate': "标准木箱（免费）",
      'qf.pack.case': "航空箱",
      'qf.pack.per': "1 箱装 {n} 台，按套数自动算",
      'qf.pack.manual': "这个系列的航空箱没有标准价：在下面「价格明细」里给它填一个单价，或直接告诉助理按多少报",
      'qf.backup': "备份",
      'qf.backup.off': "灰色的是这个型号不支持的",
      'qf.fit': "包边 / 背架",
      'qf.edge': "加包边",
      'qf.frame': "通用壁挂背架（{s} 系列）",
      'qf.frame.offTail': "，这套屏暂不计背架",
      'qf.install': "安装方式",
      'qf.install.tbc': "待确认",
      'qf.spare': "收费备品",
      'qf.free': "免费备品按规则自动送：{s}",
      'qf.free.perSet': "免费备品按规则每套送：{s}",
      'qf.free.merged': "免费备品同型号 {n} 套合并算，一共送：{s}",
      'qf.free.follower': "免费备品已并到第 {n} 套屏合计",
      'qf.freeMerge': "免费备品",
      'qf.freeMerge.label': "同型号多套合并算（加在一起按 1% 算一次）",
      'qf.free.module': "模组 {n} 块",
      'qf.free.psu': "电源 {n} 个",
      'qf.free.card': "接收卡 {n} 个",
      'qf.free.hub': "HUB 板 {n} 块",
      'qf.more': "更多选项",
      'qf.more.n': "已选 {n} 项",
      'qf.mode': "排列",
      'qf.mode.full': "整箱",
      'qf.mode.half': "全半箱",
      'qf.mode.mixed': "整半混拼",
      'qf.half.left': "左侧半箱列",
      'qf.half.right': "右侧半箱列",
      'qf.half.top': "上方半箱行",
      'qf.half.bottom': "下方半箱行",
      'qf.card': "接收卡",
      'qf.card.std': "（标配）",
      'qf.card.per': "/张",
      'qf.cut': "切角",
      'qf.cut.per': "/边",
      'qf.cut.unit': "边/套",
      'qf.opts': "增值项目",
      'qf.loose': "单独买模组",
      'qf.loose.per': "/块",
      'qf.loose.unit': "块/套",
      'qf.warranty': "质保",
      'qf.power': "电制",
      'qf.power.auto': "按客户区域（{d}）",
      'qf.power.hint': "只影响附页走线图，不影响价格。",
      'qf.power.lbl': "label",
      'qf.warranty.over': "质保高于型号标准，建单后会通知询价组。",
      'qf.years': "{n} 年",
      'qf.term': "价格条款",
      'qf.freight': "运费",
      'qf.lead': "交期",
      'qf.valid': "有效期",
      'qf.days': "天",
      'qf.warrantyHead': "质保 {w}",
      'qf.lines': "价格明细 {n} 行",
      'qf.flag.ask': "有 {n} 行需询价，建单后要先找询价组确认价格。",
      'qf.flag.below': "有 {n} 行低于指导价，建单后会进审批。",
      'qf.hint': "选好后按「生成报价」，在 CRM 里建成草稿。",
      'qf.cancel': "取消",
      'qf.create': "生成报价",
      'qf.creating': "正在生成…",
      'qf.cancelled': "已取消，没有建单。",
      'qf.done': "已生成报价",
      'qf.done.say': "我在选项卡上选好并生成了报价 {no}。",
      'qf.err': "没有算出来，请再试一次。",
      'file.saved': '已取到 PDF', 'file.where': '存在「下载 / RGBs 单据」', 'file.open': '打开', 'file.reveal': '在文件夹中显示',
      'file.pdf': '导出 PDF', 'file.pdf.say': '把报价 {no} 的 PDF 发给我', 'file.pdf.say.pi': '把 PI {no} 的 PDF 发给我',
      'appr.quote': '报价',
      'appr.pi': 'PI',
      'appr.below': '低于指导价',
      'appr.ask': '含需询价',
      'appr.discount': '折扣 ${n}',
      'appr.view': '看明细',
      'appr.approve': '批准',
      'appr.reject': '退回',
      'appr.view.say': '看一下{kind} {no} 的明细',
      'appr.approve.say': '批准{kind} {no}',
      'appr.reject.say': '退回{kind} {no}',
      'choose.followup': '删 {date} 那条（event_id={id}）',
      'choose.person': '给 {name}',
      'copied': '已复制，到对话里粘贴',
      // v0.28 审批面板 + 老板端
      'ap.of.customer': '客户', 'ap.of.project': '项目', 'ap.guide': '指导价', 'ap.guideq': '报价单价',
      'nav.approvals': '审批',
      'nav.bsales': '销售数据',
      'nav.aupdates': 'A 级项目',
      'nav.binq': '新询盘',
      'go.miss': '请在左侧栏点「{page}」',
      'ap.note.page': '低于指导价的报价与 PI。看完材料，照着验证码输四位数字才算批准或退回',
      'ap.tab.wait': '待审批 {n}',
      'ap.tab.done': '最近已处理',
      'ap.empty.done': '最近 14 天没有处理过的单据',
      'ap.ck': '勾上，和其它几份一起批准',
      'ap.ck.no': '含占位价，不能批准',
      'ap.batch.n': '已勾 {n} 份 · 合计 {total}',
      'ap.batch.clear': '清空',
      'ap.batch.go': '一起批准',
      'ap.batch.title': '一起批准 {n} 份',
      'ap.batch.note': '一个验证码批准下面全部；想退回的请单独点开那一份',
      'ap.batch.do': '批准这 {n} 份',
      'ap.up': '回到清单',
      'ap.full': '看整份单据',
      'ap.by': '{who} 提交 · {date}',
      'ap.total.base': '按{base}应为 {v}',
      'ap.gap': '比{base}少收',
      'ap.gap.pct': '比{base}低 {n}%',
      'ap.gap.none': '逐行没有少收',
      'ap.lines': '低于{base}',
      'ap.lines.n': '{n} 行',
      'ap.lines.worst': '最低的一行低 {n}%',
      'ap.warranty': '质保 {w}，超过标准年限',
      'ap.col.item': '型号 / 项目',
      'ap.col.qty': '数量',
      'ap.col.price': '报价',
      'ap.col.diff': '差幅',
      'ap.col.gap': '少收',
      'ap.note': '业务备注',
      'ap.note.none': '没有写备注',
      'ap.opinion': '审批意见',
      'ap.history': '同{of}以往报价',
      'ap.foot.note': '批准后业务才能导出、发给客户',
      'ap.do.approve': '批准{name}',
      'ap.do.approve.sub': '合计 {total}，批准后业务就能发给客户',
      'ap.do.reject': '退回{name}',
      'ap.do.reject.sub': '原因：{note}',
      'ap.reason.ph': '退回原因（业务会看到，必填）',
      'ap.reason.next': '下一步：输验证码',
      'ap.opinion.ph': '审批意见（可不填）',
      'ap.code.alt': '验证码',
      'ap.code.loading': '正在取验证码',
      'ap.code.box': '验证码第 {n} 位',
      'ap.code.hint': '输入左边的四位数字，输完自动提交',
      'ap.code.checking': '正在核对并执行',
      'ap.code.left': '{t} 后失效',
      'ap.code.swap': '换一张',
      'ap.code.again': '换一个验证码',
      'ap.code.expired': '验证码过期了',
      'ap.cancel': '取消',
      'ap.done.ok': '已批准',
      'ap.done.back': '已退回',
      'ap.state.approved': '这份已经批准了',
      'ap.state.rejected': '这份已经退回了',
      'ap.state.gone': '这份现在不在待审批里（可能已改单或作废）',
      'ap.state.goneShort': '不在待审批',
      'ap.flash.ok': '已批准 {n} 份',
      'ap.flash.back': '已退回 {n} 份',
      'ap.flash.fail': '{no} 没办成：{reason}',
      'ap.flash.x': '知道了',
      'ap.card.title': '审批材料',
      'ap.card.below': '{n} 行低于指导价 · 少收 {gap}（{pct}%）',
      'ap.card.go.ok': '去审批页批准',
      'ap.card.go.back': '去审批页退回',
      'bs.note': '全公司项目口径，与 CRM 管理看板一致 · 截至 {date}',
      'bs.open': '进行中',
      'bs.a': 'A 级项目',
      'bs.won': '已成交',
      'bs.rate': '成交率 {n}%',
      'bs.pipe': '在谈金额',
      'bs.pipe.note': '进行中项目的预计金额',
      'bs.wonAmt': '成交金额',
      'bs.cur.note': '按币种分开，不折算',
      'bs.week.new': '近 7 天新增 {n}',
      'bs.week.won': '近 7 天成交 {n}',
      'bs.week.none': '近 7 天没有变化',
      'bs.funnel': '询盘推进',
      'bs.funnel.total': '共 {n} 个项目',
      'bs.quoted': '已报价',
      'bs.drawing': '有图纸',
      'bs.wonRate': '已成交',
      'bs.funnel.note': '另有暂停 {paused} 个、丢单 {lost} 个',
      'bs.trend': '每月询盘',
      'bs.trend.total': '全年 {n} 个',
      'bs.trend.tip': '{m} 月 · {n} 个',
      'bs.trend.future': '{m} 月还没到',
      'bs.trend.note': '按询盘日期算',
      'bs.trend.nodate': '；另有 {n} 个没填询盘日期',
      'bs.regions': '各区域',
      'bs.col.region': '区域',
      'bs.col.total': '项目',
      'bs.col.todo': '待报价',
      'bs.col.lost': '丢单',
      'bs.col.rate': '成交率',
      'bs.card.go': '看完整销售数据',
      'bu.note': '所有进行中的 A 级项目。名称后带蓝点的，是上次看过以后业务又写了跟进的',
      'bu.tab.unread': '有新进展 {n}',
      'bu.tab.stale': '该跟进 {n}',
      'bu.tab.all': '全部 {n}',
      'bu.ph': '搜客户、项目、负责人',
      'bu.col.owner': '负责人',
      'bu.col.last': '最近跟进',
      'bu.col.gap': '上次联系',
      'bu.col.amount': '预计金额',
      'bu.col.prob': '把握',
      'bu.unread': '有新进展',
      'bu.nolog': '还没有跟进记录',
      'bu.none.unread': '没有新进展，都看过了',
      'bu.card.title': 'A 级项目 {total} 个 · {unread} 个有新进展',
      'bu.card.go': '看全部 A 级项目',
      'bi.note': '全公司最近的新询盘。可以催负责人回复，或把待指派的交给业务',
      'bi.tab.unowned': '待指派 {n}',
      'bi.unowned': '待指派',
      'bi.col.owner': '负责人',
      'bi.col.act': '处理',
      'bi.remind': '催办',
      'bi.remind.more': '再催',
      'bi.reminded': '已催办',
      'bi.remind.no': '还没有负责人，先指派',
      'bi.remind.title': '催 {who} 回复「{name}」',
      'bi.remind.again': '再催 {who} 一次「{name}」',
      'bi.remind.go': '发出催办',
      'bi.sending': '正在办',
      'bi.note.ph': '附一句话（可不填）',
      'bi.assign': '指派',
      'bi.assign.title': '把「{name}」指派给',
      'bi.assign.who': '选一位业务',
      'bi.assign.next': '下一步',
      'bi.assign.confirm': '确认指派',
      'inq.bossed': '老板催办',
      'home.kpi.a': 'A 级项目新进展',
      'home.kpi.a.note': '业务写了新跟进，你还没看',
      'home.kpi.binq': '新询盘',
      'home.kpi.binq.note': '全公司未归档的询盘',
      'home.kpi.open': '进行中项目',
      'home.kpi.open.note': '点开看销售数据',
      'foot.appr.go': '有 {n} 份单据等你审批，点一下去审批',
      'sum.sales': '销售数据',
    };
    const en = {
      'nav': 'RGBs Sales Desk',
      'brand': 'Sales Desk',
      'connected': 'CRM connected',
      'disconnected': 'CRM not connected',
      'connect.go': 'Connect',
      'connect.title': 'Connect to CRM',
      'connect.lead': 'Sign in to the CRM website and click the key icon at the top right to create your own Sales Desk key, then enter it here. The assistant can then read and change exactly what you can in the CRM website.', 'connect.get': 'Create a key on the CRM website',
      'connect.key': 'Sales Desk key',
      'connect.advanced': 'CRM address (usually unchanged)',
      'connect.submit': 'Connect',
      'connect.submitting': 'Connecting…',
      'disconnect': 'Disconnect',
      'hero.g.night': 'Working late', 'hero.g.morning': 'Good morning', 'hero.g.noon': 'Good afternoon', 'hero.g.afternoon': 'Good afternoon', 'hero.g.evening': 'Good evening', 'hero.named': '{g}, {name}', 'hero.sub.due': '{n} projects are due for a follow-up today', 'hero.sub.appr': '{n} documents are waiting for your approval', 'hero.sub.off': 'Not connected to the CRM yet — add your Key on the Sales Desk page',
      'foot.crm': 'Open CRM', 'foot.appr': 'Approvals', 'foot.appr.tip': '{n} documents are waiting for your approval — click to have the assistant list them', 'foot.connect': 'Connect CRM',
      'at.customers': 'Customers', 'at.projects': 'Projects', 'at.models': 'Models', 'at.open': '{n} open projects', 'slash.title': 'RGBs Sales Desk', 'st.log': 'Log a follow-up', 'st.log.d': 'I just contacted (customer). What happened: ', 'st.today': 'Who to follow up today', 'st.today.d': 'Who should I follow up today?',
      'nav.home': 'Today', 'nav.prices': 'Price list', 'nav.docs': 'Quotes & PIs', 'nav.customers': 'Customers',
      'dp.title': 'Quotes & PIs', 'dp.note': 'The latest 30 are listed; search for older ones or open the CRM. Click a row to see the document.', 'dp.tab.quotes': 'Quotes {n}', 'dp.tab.todo': 'Not sent {n}', 'dp.tab.pis': 'PIs {n}', 'dp.ph': 'Number, customer or content', 'dp.no': 'Number', 'dp.customer': 'Customer', 'dp.what': 'Content', 'dp.amount': 'Amount', 'dp.date': 'Date', 'dp.none': 'No matching documents', 'dp.shown': 'Showing {shown} of {total}',
      'cp.title': 'Customers & projects', 'cp.note': 'Your customers and open projects. Click a row to see the customer\'s profile, projects and history.', 'cp.tab.customers': 'Customers {n}', 'cp.tab.projects': 'Open projects {n}', 'cp.ph': 'Customer, country or project', 'cp.level': 'Level', 'cp.country': 'Country / region', 'cp.open': 'Open projects', 'cp.project': 'Project', 'cp.state': 'Follow-up', 'cp.last': 'Latest note', 'cp.none': 'Nothing matches', 'cp.na': 'This account has no customers or projects (the pricing team handles prices and approvals only).', 'mark.tip': 'This conversation is about {name}',
      'hl.shown': '{shown} shown · {total} in total', 'hl.total': '{total} in total', 'hl.more': 'see the CRM for the rest', 'hl.ph': 'Search this list', 'hl.inq.wait': 'Not replied {n}', 'hl.inq.all': 'All {n}', 'hl.col.from': 'From', 'hl.col.subject': 'Subject & summary', 'hl.col.spec': 'Spec', 'hl.col.when': 'Received', 'hl.inq.todo': 'Not replied', 'hl.col.type': 'Type', 'hl.col.flag': 'Check', 'hl.col.by': 'Created by', 'hl.review.go': 'Go through them with the assistant', 'hl.none': 'Nothing matches', 'hl.drafts.note': 'Only the latest 30 quotes are searched; use the Quotes & PIs page for older ones', 'hl.col.guess': 'Likely project',
      'ce.edit': 'Edit', 'ce.save': 'Save', 'ce.saving': 'Saving…', 'ce.cancel': 'Cancel', 'ce.country': 'Country', 'ce.level': 'Level', 'ce.mails': 'Emails', 'ce.mails.tip': 'Separate with commas; incoming mail is matched to this customer by these', 'ce.name': 'Name', 'ce.title': 'Job title', 'ce.phone': 'Phone', 'ce.primary': 'Primary contact', 'ce.remove': 'Remove', 'ce.add': 'Add a contact', 'ce.saved': 'Saved', 'ce.same': 'No changes', 'ce.addr.ph': 'Registered or delivery address', 'ce.fixed': 'Name and region are changed in the CRM web app', 'ce.leave': 'Your changes are not saved. Discard them?',
      'md.prev': 'Back', 'md.mail': 'Email', 'md.cc': 'Cc', 'md.customer': 'View customer', 'md.noBody': '(this email has no body)', 'dd.act.approve': 'Review for approval',
      'dd.back': 'Quotes & PIs', 'dd.lines': 'Screens & items', 'dd.terms': 'Terms & status', 'dd.buyer': 'Buyer', 'dd.buyer.note': 'as printed on the document', 'dd.company': 'Company', 'dd.email': 'Email', 'dd.phone': 'Phone', 'dd.approval': 'Approval', 'dd.lead': 'Lead time', 'dd.warranty': 'Warranty', 'dd.by': 'Created', 'dd.version': 'Version', 'dd.ver': 'V{v} · {n} versions', 'dd.old': 'not the latest', 'dd.order': 'Whole order', 'dd.warrantyOver': 'Warranty above standard',
      'dd.pdf': 'Export PDF', 'dd.xlsx': 'Export Excel', 'dd.exporting': 'Exporting…', 'dd.act.revise': 'Ask assistant to edit', 'dd.act.pi': 'Convert to PI', 'dd.say.revise': 'Revise quote {no}', 'dd.say.revisePi': 'Revise PI {no}', 'dd.say.pi': 'Convert quote {no} to a PI',
      'cd.back': 'Customers', 'cd.act.follow': 'Log follow-up', 'cd.act.quote': 'Draft quote', 'cd.act.edit': 'Edit profile', 'cd.say.follow': 'Log a follow-up for {name} (customer_id={id})', 'cd.say.quote': 'Draft a quote for {name} (customer_id={id})', 'cd.say.edit': 'Update the profile of {name} (customer_id={id})',
      'cd.info': 'Profile', 'cd.otherMail': 'Other emails', 'cd.notes': 'Notes', 'cd.owner': 'Owner', 'cd.projects': 'Projects', 'cd.tab.open': 'Open {n}', 'cd.tab.closed': 'Closed {n}', 'cd.noClosed': 'No closed projects', 'cd.pick.tip': 'Click to show only this project in the history below; click again for all',
      'cd.timeline': 'History', 'cd.f.all': 'All', 'cd.f.follow': 'Follow-ups', 'cd.f.mail': 'Emails', 'cd.only': 'Only', 'cd.only.clear': 'Show all projects', 'cd.capped': 'Latest {n} shown; see the CRM for older ones', 'cd.none': 'Nothing matches',
      'cd.mail.open': 'Show email', 'cd.mail.close': 'Hide email', 'cd.docs': 'Quotes & PIs', 'cd.noQuotes': 'No quotes for this customer yet', 'cd.noPis': 'No PIs for this customer yet',
      'ph.sales': 'Say what you need; type @ for a customer, project or model, / for common tasks', 'ph.inquiry': 'Say what you need; type @ for a model, / for common tasks', 'ph.off': 'Connect the CRM first, then ask the assistant',
      'theme': 'RGBs theme', 'theme.tip': 'Give the whole app the RGBs blue look (light and dark, following the app appearance). Turn it off any time; this computer only',
      'disconnect.confirm': 'The assistant will no longer read or change the CRM, and the key is removed from this computer. Disconnect?',
      'loading': 'Loading…', 'refreshing': 'Refreshing',
      'set.summary': 'CRM key, theme and version',
      'set.conn': 'CRM connection', 'set.conn.off': 'Not connected yet. Enter your key so the assistant can read and change the CRM.', 'set.conn.at': 'Address {url}',
      'set.theme': 'RGBs theme', 'set.theme.d': 'Give the whole app the RGBs blue look, light and dark. This computer only.',
      'set.ver': 'Version', 'set.ver.cur': 'Current {v}', 'set.ver.latest': 'Up to date.', 'set.ver.new': 'Version {latest} is available.', 'set.ver.checking': 'Checking…',
      'set.open.h': 'Sales Desk page', 'set.open': 'Open Sales Desk', 'set.open.d': "Today's desk, customers, price list, quotes and PIs are under Sales Desk in the sidebar.",
      'act.title': 'Sales Desk is on', 'act.body': 'One more step: enter your key. Sign in to the CRM website and click the key icon at the top right to create one.', 'act.go': 'Enter key', 'act.later': 'Later',
      'retry': 'Retry',
      'conn.down': 'The CRM is unreachable right now. Your Key is still saved — no need to re-enter it. Try again in a moment.', 'conn.at': 'It is set to {url}, which is not the company address.', 'conn.change': 'Change key or address',
      'role.admin': 'Admin',
      'count.followups': 'Follow-ups due',
      'count.inquiries': 'New inquiries',
      'count.review': 'Emails to confirm',
      'today.due': 'Projects to follow up',
      'today.dueEmpty': 'Nothing to follow up',
      'today.changes': 'What Sales Desk changed for you today',
      'today.changesEmpty': 'No changes today',
      'today.ask': 'You can say to the assistant',
      'truncated': 'Showing {shown} of {total}',
      'starter.today': 'Who should I follow up today?',
      'st.newCustomer': 'New customer', 'st.newCustomer.d': 'Create a customer: (company), (country), contact (name), email (email)',
      'st.newProject': 'New project', 'st.newProject.d': 'Create a project for (customer): (model or pitch), (area or size), expected (amount)',
      'st.mail': 'Recent mail', 'st.mail.d': 'Which emails came in over the last three days?',
      'st.price': 'Look up a price', 'st.price.d': 'How much is (model or series)?',
      'st.quote': 'Make a quote', 'st.quote.d': 'Quote (model) for (customer), (width × height or columns × rows)',
      'st.revise': 'Revise a quote', 'st.revise.d': 'In quote (number), change (which item) to (what)',
      'st.transfer': 'Transfer a customer', 'st.transfer.d': 'Transfer (customer) to (team member)',
      'st.approvals': 'Waiting for approval', 'st.approvals.d': 'What is waiting for my approval?',
      'st.priceChange': 'Change a price', 'st.priceChange.d': 'Change (which price item) of (model or series) to (value, or up / down by)',
      'st.outreach': 'Write outreach email', 'st.outreach.d': 'Write an email about (what) to (which customers or radar lead)',
      'starter.log': 'Log a follow-up',
      'starter.customer': 'Check a customer',
      'starter.logDraft': 'I just contacted (customer). Update: ',
      'starter.customerDraft': 'What is the status of (customer)?',
      'row.ask': 'What is the status of {customer} › {project}? (project {id})',
      'focus': 'Working on',
      'focus.clear': 'Clear',
      'sum.crm': 'CRM',
      'sum.today': "Today's to-dos",
      'card.working': 'Reading CRM…',
      'card.writing': 'Writing to CRM…',
      'card.failed': 'Not done',
      'card.open': 'Open in CRM',
      'card.saved': 'Logged',
      'card.next': 'Next follow-up {date}',
      'card.undo': 'Undo',
      'card.undoing': 'Undoing…',
      'card.undone': 'Undone',
      'card.followups': 'Follow-ups due · {total}',
      'card.followupsAll': 'Open projects · {total}',
      'card.lastNote': 'Last',
      'card.projects': 'Open projects',
      'card.projectsMore': 'Showing {shown} of {total}',
      'card.noProjects': 'No open projects',
      'card.recent': 'Recent activity',
      'card.noRecent': 'No activity yet',
      'card.contact': 'Contact',
      'card.noContact': 'No contact on file',
      'card.address': 'Address', 'card.noAddress': 'No address on file', 'card.primary': 'Primary', 'card.noName': '(no name)', 'card.contactsMore': '{n} more', 'card.custMail': 'Customer emails',
      'fill.preview': 'Fill customer details · to confirm', 'fill.done': 'Customer details filled', 'fill.sum.will': '{n} to fill', 'fill.sum.done': '{n} filled', 'fill.sum.same': '{n} already set', 'fill.sum.miss': '{n} not found', 'fill.sum.many': '{n} ambiguous', 'fill.sum.error': '{n} with problems',
      'fill.st.will': 'To fill', 'fill.st.done': 'Filled', 'fill.st.same': 'Kept', 'fill.st.miss': 'Not found', 'fill.st.many': 'Ambiguous', 'fill.st.error': 'Problem', 'fill.st.empty': 'Empty',
      'fill.same': 'These fields already have content', 'fill.many': 'Matches several customers: {names}', 'fill.empty': 'Nothing to fill in this row', 'fill.miss': 'Not among my customers. The name may be written differently, or not on file yet', 'fill.note.fill': 'Only empty fields are filled', 'fill.note.over': 'Fields in the sheet overwrite existing content',
      'fill.go': 'Confirm and write', 'fill.go.say': 'The list looks right, write it in.', 'fill.hint': 'Nothing written to CRM yet',
      'card.days': '{n} days since contact',
      'card.scheduled': 'Scheduled {date}',
      'card.paused': 'Paused',
      'card.level': 'Level {level}',
      'ev.email.in': 'Received',
      'ev.email.out': 'Sent',
      'ev.followup': 'Follow-up',
      'ev.annotation': 'Note',
      'ev.summary': 'Summary',
      'choose.customer': 'Choose {name} (customer_id={id})',
      'choose.project': 'Choose "{project}" (project_id={id})',
      'choose.confirm': 'Create this customer anyway',
      'choose.cancel': 'Do not create',
      'starter.inquiries': 'What new inquiries do I have?',
      'starter.review': 'Which emails need confirming?',
      'starter.mail': 'Which emails came in over the last three days?',
      'act.add_followup': 'Logged',
      'act.update_customer': 'Customer updated',
      'act.create_customer': 'Customer created',
      'act.update_project': 'Project updated',
      'act.create_project': 'Project created',
      'act.file_inquiry': 'Filed',
      'act.dismiss_inquiry': 'Dismissed',
      'act.attach_email': 'Attached to project',
      'act.create_quote': 'Quote drafted',
      'act.create_pi': 'PI created',
      'act.quote_status': 'Quote status changed',
      'act.pi_status': 'PI status changed',
      'choose.model': 'Quote {model}',
      'price.title': 'Standard prices · {q}',
      'price.series': 'Series',
      'price.ask': 'Ask for price',
      'price.none': 'No matching price',
      'price.more': '{total} models, showing the first {n}',
      'price.option': 'Option',
      'price.accessory': 'Accessory',
      'doc.quotes': 'Quotes · {total}',
      'doc.pis': 'PIs · {total}',
      'doc.none': 'No documents',
      'doc.quote': 'Quote',
      'doc.pi': 'PI',
      'doc.total': 'Total',
      'doc.status': 'Status',
      'doc.terms': 'Price term',
      'doc.valid': 'Valid until',
      'doc.pay': 'Payment term',
      'doc.deposit': 'Deposit',
      'doc.bank': 'Bank account',
      'doc.discount': 'Discount',
      'doc.from': 'From quote',
      'doc.below': 'Below guide price',
      'doc.placeholder': 'Has unpriced lines',
      'doc.sets': '× {n} sets',
      'doc.view': 'Show details of {no}',
      'doc.pisOf': 'PIs issued',
      'card.noUndo': 'Change it in the CRM',
      'inq.title': 'New inquiries · {total}',
      'inq.unreplied': '{n} unanswered',
      'inq.empty': 'No new inquiries',
      'inq.new': 'New customer',
      'inq.old': 'Existing customer',
      'inq.replied': 'Answered',
      'inq.waiting': 'Unanswered',
      'inq.days': '{n} days ago',
      'inq.today': 'Today',
      'inq.file': 'File',
      'inq.dismiss': 'Dismiss',
      'inq.reply': 'Draft reply', 'mail.view': 'View email',
      'inq.file.say': 'File new inquiry no. {n} ({name})',
      'inq.dismiss.say': 'Dismiss new inquiry no. {n} ({name})',
      'inq.reply.say': 'Draft a reply to new inquiry no. {n} ({name})',
      'rev.title': 'Emails to confirm · {total}',
      'rev.empty': 'No emails to confirm',
      'rev.attach': 'Attach to',
      'rev.match': 'Spec matches',
      'rev.newProject': 'New opportunity, file it',
      'rev.attach.say': 'Attach email-to-confirm no. {n} ({name}) to "{project}" (project_id={id})',
      'rev.file.say': 'Email-to-confirm no. {n} ({name}) is a new opportunity, file it',
      'rev.dismiss.say': 'Dismiss email-to-confirm no. {n} ({name})',
      'mail.titleCustomer': 'Emails with {name} · {total}',
      'mail.titleRecent': 'Emails in the last {days} days · {total}',
      'mail.titleSearch': 'Emails · {total}',
      'mail.unfiled': 'Not filed',
      'mail.latest': 'Emails are synced through {date}; later ones are not in yet',
      'mail.newest': 'Without the date limit, the newest one is from {date}',
      'mail.hiddenPromo': '{n} promotional or junk emails not shown',
      'cust.title': 'My customers · {total}',
      'cust.open': '{n} open',
      'cust.more': 'Showing the first {n}',
      'cust.view': 'Show {name} (customer_id={id})',
      'turn.more': '{n} more lookups this turn, results folded',
      'mail.more': 'Next {n}',
      'mail.more.say': 'Show the following emails (from no. {n})',
      'mail.thread': 'Other emails in this conversation',
      'mail.to': 'To',
      'mail.empty': 'No emails',
      'mail.noSummary': '(no summary)',
      'mail.open.say': 'Show me the full email from {date} "{subject}" (email {id})',
      'mail.from': 'From',
      'mail.truncated': 'Long email, showing the first part only',
      'mail.reply.say': 'Draft a reply to this email (email {id})',
      'draft.title': 'Reply draft',
      'draft.notSent': 'Draft only, nothing is sent',
      'draft.todo': '{n} to fill in',
      'draft.subject': 'Subject',
      'draft.copyBody': 'Copy body',
      'draft.copySubject': 'Copy subject',
      'draft.copied': 'Copied',
      'draft.points': 'Key points',
      'act.archive_project': 'Archived',
      'act.revise_pi': 'PI saved as a new version',
      'act.radar_decide': 'Radar lead handled', 'act.radar_adopt': 'Adopted', 'act.radar_defer': 'Deferred', 'act.radar_reject': 'Rejected', 'act.radar_status': 'Progress updated', 'act.radar_convert': 'Converted to customer',
      'file.saved.xlsx': 'Excel ready',
      'drafts.title': 'Email drafts · {n}', 'drafts.to': 'To', 'drafts.copyTo': 'Copy address',
      'out.title': 'Customer list · {total}', 'out.noEmail': '{n} without email', 'out.never': 'No contact on record', 'out.days': '{n} days quiet', 'out.noMail': 'No email', 'out.orders': '{n} orders',
      'radar.title': 'Radar · {tab} {total}', 'radar.lead': 'Radar lead', 'radar.none': 'No leads here.', 'radar.score': 'Score {n}', 'radar.locked': 'Handled by {name}', 'radar.touch': 'Follow up {date}',
      'radar.view': 'Show radar lead {name} (lead_id={id})', 'radar.owner': 'Owner {name}', 'radar.customer': 'Converted to {name}', 'radar.angle': 'Angle', 'radar.reason': 'Reason', 'radar.checks': 'Criteria and evidence', 'radar.readonly': 'Handled by someone else, view only',
      'radar.adopt': 'Adopt', 'radar.defer': 'Defer', 'radar.reject': 'Reject', 'radar.mail': 'Write intro email', 'radar.convert': 'Convert to customer',
      'radar.adopt.say': 'Adopt radar lead {name} (lead_id={id})', 'radar.defer.say': 'Defer radar lead {name} (lead_id={id}) for now', 'radar.reject.say': 'I want to reject radar lead {name} (lead_id={id})',
      'radar.mail.say': 'Write an intro email to radar lead {name} (lead_id={id})', 'radar.convert.say': 'Convert radar lead {name} (lead_id={id}) to a customer',
      'pend.wait': 'Waiting for you',
      'pend.done': 'Done',
      'pend.cancelled': 'Cancelled',
      'pend.expired': 'Expired, nothing was changed',
      'pend.cancel': 'Cancel',
      'pend.back': 'Back',
      'pend.final': 'Final confirm: {label}',
      'pend.busy': 'Working…',
      'pend.more': '{total} items, showing the first {n}',
      'pend.ttl': 'Valid for 10 minutes',
      'pend.all': '{total} items, scroll to see all',
      'pend.redo': 'Ask the assistant for a new one',
      'appr.title': 'Awaiting approval · {total}',
      'appr.empty': 'Nothing is waiting for your approval',
      'home.mail': 'Email', 'home.mail.wait': 'Unanswered {n}', 'home.mail.recent': 'Recent', 'home.mail.review': 'To confirm {n}',
      'home.mail.none.wait': 'No inquiries waiting for your reply', 'home.mail.none.recent': 'No customer emails in the last 7 days', 'home.mail.none.review': 'No emails to confirm',
      'home.docs': 'Quotes & PIs', 'home.docs.todo': 'Not sent {n}', 'home.docs.quotes': 'Quotes', 'home.docs.pis': 'PIs',
      'home.docs.none.todo': 'No draft quotes', 'home.docs.none.quotes': 'No quotes yet', 'home.docs.none.pis': 'No PIs yet',
      'home.work': 'Customers & projects', 'home.work.due': 'Due {n}', 'home.work.projects': 'Projects', 'home.work.customers': 'Customers', 'home.work.open': '{n} open',
      'home.work.none.customers': 'No customers yet', 'home.work.none.projects': 'No open projects',
      'home.price': 'Price list',
      'demo.bar': 'Demo environment', 'demo.note': 'Connected to the CRM demo environment: the data is a copy of the live system, nothing you do here reaches the live system, and it resets every night.',
      'upd.title': 'Version {latest} is available', 'upd.now': 'You have {current}.', 'upd.how': 'You have {current}. Copy the address, add it on the DSH Plugins page (it replaces the old version), then restart DSH.', 'upd.copy': 'Copy address', 'upd.copied': 'Copied',
      'upd.run': 'Update', 'upd.running': 'Updating, about a minute. Please keep DSH open…', 'upd.restart': 'The new version is installed. Restart DSH to use it.', 'upd.done': 'Updated to {version}.',
      'upd.failed': 'The update did not go through; you still have the previous version. Try again, or copy the address and add it on the DSH Plugins page (it replaces the old version).', 'upd.retry': 'Try again',
      'pend.web.go': 'Confirm in CRM', 'pend.web.check': 'I have confirmed', 'pend.web.note': 'Approvals and price changes are confirmed by you in the CRM after signing in. Valid for 10 minutes.',
      'home.changes': 'Done through Sales Desk (last 7 days)', 'home.say.quote': 'Draft a quote', 'home.say.quoteDraft': 'Draft a quote for customer , model , size ',
      'home.title': 'Today', 'home.locale': 'en-US', 'home.kpi.followups': 'Projects overdue for contact', 'home.kpi.inq': 'New inquiries detected', 'home.kpi.inq.wait': '{n} not answered yet',
      'home.kpi.review': 'Need a project assigned', 'home.kpi.drafts': 'Quotes not sent', 'home.kpi.drafts.note': 'Still drafts, not marked as sent', 'home.kpi.approve': 'Awaiting my approval', 'home.kpi.approve.note': 'Quotes and PIs below guide price',
      'home.say.drafts': 'Which of my quotes have not been sent?', 'home.say.approvals': 'What is waiting for my approval?',
      'pt.title': 'Standard prices', 'pt.tab.models': 'Products {n}', 'pt.tab.options': 'Options {n}', 'pt.tab.acc': 'Controllers & parts {n}',
      'pt.ph.models': 'Model, pitch or version', 'pt.ph.options': 'Search options', 'pt.ph.acc': 'Model, category or spec',
      'pt.legend.ask': 'No official price, ask the pricing team', 'pt.legend.na': 'Not offered for this model', 'pt.count': '{family} · {n} models', 'pt.found': '{n} models found in all series',
      'pt.model': 'Model', 'pt.half': 'Half', 'pt.price': 'Price (USD)', 'pt.opt.name': 'Option', 'pt.opt.families': 'Series', 'pt.opt.all': 'All series', 'pt.opt.perModel': 'Per model, see Products',
      'pt.acc.all': 'All', 'pt.acc.model': 'Model', 'pt.acc.category': 'Category', 'pt.acc.spec': 'Spec',
      'qf.spare.mode': "By percent or by count", 'qf.spare.qty': "pcs/set",
      'qf.acc': "Extra parts",
      'qf.custom': "Custom lines",
      'qf.addHint': "To add parts or a custom charge, just tell the assistant (e.g. \"add 2 A8s cards\", \"add an installation fee of $500\").",
      'qf.priceHint': "A number in the price box quotes this line at that unit price (0 = free); clear it to return to the standard price. Below-guide prices go to approval.",
      'qf.title.revise': "Revise quote {no} → V{v}",
      'qf.hint.revise': "Review, then save as a new version. V{v} is kept.",
      'qf.create.revise': "Save as V{v}",
      'qf.done.revise.say': "I saved quote {no} as V{v} on the card.",
      'qf.title': "Quote options",
      'qf.head': "Terms",
      'qf.ctrl': "Controller",
      'qf.ctrl.none': "None selected = quote excludes controller",
      'qf.ctrl.included': "Series price includes {d}",
      'qf.ctrl.add': "Add a controller ({n} with enough capacity)…",
      'qf.perSet': "per set",
      'qf.perSetUnit': "per set",
      'qf.remove': "Remove",
      'qf.pack': "Packing",
      'qf.pack.crate': "Wooden crate (free)",
      'qf.pack.case': "Flight case",
      'qf.pack.per': "{n} units per case, counted by sets",
      'qf.pack.manual': "No standard flight-case price for this series: enter a unit price under Price lines below, or tell the assistant",
      'qf.backup': "Backup",
      'qf.backup.off': "Greyed-out choices are not supported by this model",
      'qf.fit': "Edging / frame",
      'qf.edge': "Add edging",
      'qf.frame': "Universal wall frame ({s} series)",
      'qf.frame.offTail': ", frame not counted for this screen",
      'qf.install': "Installation",
      'qf.install.tbc': "To be confirmed",
      'qf.spare': "Paid spares",
      'qf.free': "Free spares are added by rule: {s}",
      'qf.free.perSet': "Free spares added by rule, per set: {s}",
      'qf.free.merged': "Free spares pooled over {n} sets of this model, in total: {s}",
      'qf.free.follower': "Free spares are pooled under screen {n}",
      'qf.freeMerge': "Free spares",
      'qf.freeMerge.label': "Pool same-model sets (1% of the combined quantity, once)",
      'qf.free.module': "{n} modules",
      'qf.free.psu': "{n} PSU",
      'qf.free.card': "{n} receiving cards",
      'qf.free.hub': "{n} HUB boards",
      'qf.more': "More options",
      'qf.more.n': "{n} selected",
      'qf.mode': "Layout",
      'qf.mode.full': "Full cabinets",
      'qf.mode.half': "Half cabinets",
      'qf.mode.mixed': "Mixed",
      'qf.half.left': "half columns left",
      'qf.half.right': "half columns right",
      'qf.half.top': "half rows top",
      'qf.half.bottom': "half rows bottom",
      'qf.card': "Receiving card",
      'qf.card.std': " (standard)",
      'qf.card.per': "/pc",
      'qf.cut': "Corner cut",
      'qf.cut.per': "/edge",
      'qf.cut.unit': "edges per set",
      'qf.opts': "Value-added",
      'qf.loose': "Loose modules",
      'qf.loose.per': "/pc",
      'qf.loose.unit': "pcs per set",
      'qf.warranty': "Warranty",
      'qf.power': "Power standard",
      'qf.power.auto': "By customer region ({d})",
      'qf.power.hint': "Affects the wiring appendix only, not the price.",
      'qf.power.lbl': "label_en",
      'qf.warranty.over': "Warranty exceeds the model standard; the inquiry team will be notified.",
      'qf.years': "{n} years",
      'qf.term': "Price term",
      'qf.freight': "Freight",
      'qf.lead': "Lead time",
      'qf.valid': "Validity",
      'qf.days': "days",
      'qf.warrantyHead': "Warranty {w}",
      'qf.lines': "Price lines ({n})",
      'qf.flag.ask': "{n} line(s) need a price from the inquiry team.",
      'qf.flag.below': "{n} line(s) below guide price; the quote will go to approval.",
      'qf.hint': "Choose, then press Create quote to save a draft in CRM.",
      'qf.cancel': "Cancel",
      'qf.create': "Create quote",
      'qf.creating': "Creating…",
      'qf.cancelled': "Cancelled. No quote was created.",
      'qf.done': "Quote created",
      'qf.done.say': "I chose the options on the card and created quote {no}.",
      'qf.err': "Could not price this. Please try again.",
      'file.saved': 'PDF ready', 'file.where': 'Saved in Downloads / RGBs 单据', 'file.open': 'Open', 'file.reveal': 'Show in folder',
      'file.pdf': 'Export PDF', 'file.pdf.say': 'Send me the PDF of quote {no}', 'file.pdf.say.pi': 'Send me the PDF of PI {no}',
      'appr.quote': 'Quote',
      'appr.pi': 'PI',
      'appr.below': 'Below guide price',
      'appr.ask': 'Has unpriced lines',
      'appr.discount': 'Discount ${n}',
      'appr.view': 'Details',
      'appr.approve': 'Approve',
      'appr.reject': 'Return',
      'appr.view.say': 'Show me the details of {kind} {no}',
      'appr.approve.say': 'Approve {kind} {no}',
      'appr.reject.say': 'Return {kind} {no}',
      'choose.followup': 'Delete the one on {date} (event_id={id})',
      'choose.person': 'To {name}',
      'copied': 'Copied. Paste it into the chat.',
      // v0.28 审批面板 + 老板端
      'ap.of.customer': 'customer', 'ap.of.project': 'project', 'ap.guide': 'guide price', 'ap.guideq': 'quoted price',
      'nav.approvals': 'Approvals',
      'nav.bsales': 'Sales data',
      'nav.aupdates': 'A-level projects',
      'nav.binq': 'New inquiries',
      'go.miss': 'Open "{page}" from the sidebar',
      'ap.note.page': 'Quotes and PIs below guide price. Review, then type the 4-digit code shown to approve or send back',
      'ap.tab.wait': 'Waiting {n}',
      'ap.tab.done': 'Recently decided',
      'ap.empty.done': 'Nothing decided in the last 14 days',
      'ap.ck': 'Tick to approve together with others',
      'ap.ck.no': 'Has placeholder prices — cannot be approved',
      'ap.batch.n': '{n} ticked · {total} in total',
      'ap.batch.clear': 'Clear',
      'ap.batch.go': 'Approve together',
      'ap.batch.title': 'Approve {n} documents together',
      'ap.batch.note': 'One code approves all of the below; to send one back, open it on its own',
      'ap.batch.do': 'Approve these {n}',
      'ap.up': 'Back to list',
      'ap.full': 'Full document',
      'ap.by': 'Submitted by {who} · {date}',
      'ap.total.base': '{v} at {base}',
      'ap.gap': 'Below {base} by',
      'ap.gap.pct': '{n}% below {base}',
      'ap.gap.none': 'No line is lower',
      'ap.lines': 'Below {base}',
      'ap.lines.n': '{n} line(s)',
      'ap.lines.worst': 'lowest line {n}% below',
      'ap.warranty': 'Warranty {w} — longer than standard',
      'ap.col.item': 'Item',
      'ap.col.qty': 'Qty',
      'ap.col.price': 'Quoted',
      'ap.col.diff': 'Diff',
      'ap.col.gap': 'Gap',
      'ap.note': 'Sales note',
      'ap.note.none': 'No note',
      'ap.opinion': 'Decision note',
      'ap.history': 'Earlier quotes, same {of}',
      'ap.foot.note': 'Sales can export and send it only after approval',
      'ap.do.approve': 'Approve {name}',
      'ap.do.approve.sub': '{total} in total; sales can send it once approved',
      'ap.do.reject': 'Send back {name}',
      'ap.do.reject.sub': 'Reason: {note}',
      'ap.reason.ph': 'Reason (shown to sales, required)',
      'ap.reason.next': 'Next: enter code',
      'ap.opinion.ph': 'Decision note (optional)',
      'ap.code.alt': 'Verification code',
      'ap.code.loading': 'Getting a code',
      'ap.code.box': 'Code digit {n}',
      'ap.code.hint': 'Type the four digits shown; it submits on the fourth',
      'ap.code.checking': 'Checking and applying',
      'ap.code.left': 'expires in {t}',
      'ap.code.swap': 'New code',
      'ap.code.again': 'Get a new code',
      'ap.code.expired': 'The code has expired',
      'ap.cancel': 'Cancel',
      'ap.done.ok': 'Approved',
      'ap.done.back': 'Sent back',
      'ap.state.approved': 'Already approved',
      'ap.state.rejected': 'Already sent back',
      'ap.state.gone': 'No longer waiting for approval (revised or voided)',
      'ap.state.goneShort': 'Not pending',
      'ap.flash.ok': 'Approved {n}',
      'ap.flash.back': 'Sent back {n}',
      'ap.flash.fail': '{no} was not done: {reason}',
      'ap.flash.x': 'OK',
      'ap.card.title': 'Approval material',
      'ap.card.below': '{n} line(s) below guide · {gap} less ({pct}%)',
      'ap.card.go.ok': 'Approve on the approvals page',
      'ap.card.go.back': 'Send back on the approvals page',
      'bs.note': 'Company-wide, same figures as the CRM management board · as of {date}',
      'bs.open': 'In progress',
      'bs.a': 'A-level',
      'bs.won': 'Won',
      'bs.rate': 'win rate {n}%',
      'bs.pipe': 'Pipeline',
      'bs.pipe.note': 'Expected amount of open projects',
      'bs.wonAmt': 'Won amount',
      'bs.cur.note': 'By currency, not converted',
      'bs.week.new': '+{n} in 7 days',
      'bs.week.won': '{n} won in 7 days',
      'bs.week.none': 'No change in 7 days',
      'bs.funnel': 'Progress',
      'bs.funnel.total': '{n} projects',
      'bs.quoted': 'Quoted',
      'bs.drawing': 'Has drawing',
      'bs.wonRate': 'Won',
      'bs.funnel.note': 'Also {paused} paused and {lost} lost',
      'bs.trend': 'Inquiries by month',
      'bs.trend.total': '{n} this year',
      'bs.trend.tip': 'Month {m} · {n}',
      'bs.trend.future': 'Month {m} is yet to come',
      'bs.trend.note': 'By inquiry date',
      'bs.trend.nodate': '; {n} more have no inquiry date',
      'bs.regions': 'By region',
      'bs.col.region': 'Region',
      'bs.col.total': 'Projects',
      'bs.col.todo': 'To quote',
      'bs.col.lost': 'Lost',
      'bs.col.rate': 'Win rate',
      'bs.card.go': 'Open sales data',
      'bu.note': 'All open A-level projects. A blue dot means sales has logged a follow-up since you last looked',
      'bu.tab.unread': 'Updated {n}',
      'bu.tab.stale': 'Follow-up due {n}',
      'bu.tab.all': 'All {n}',
      'bu.ph': 'Search customer, project, owner',
      'bu.col.owner': 'Owner',
      'bu.col.last': 'Latest follow-up',
      'bu.col.gap': 'Last contact',
      'bu.col.amount': 'Expected',
      'bu.col.prob': 'Odds',
      'bu.unread': 'Updated',
      'bu.nolog': 'No follow-up yet',
      'bu.none.unread': 'Nothing new — all caught up',
      'bu.card.title': '{total} A-level projects · {unread} updated',
      'bu.card.go': 'Open A-level projects',
      'bi.note': 'Recent inquiries company-wide. Nudge the owner to reply, or assign the unassigned ones',
      'bi.tab.unowned': 'Unassigned {n}',
      'bi.unowned': 'Unassigned',
      'bi.col.owner': 'Owner',
      'bi.col.act': 'Action',
      'bi.remind': 'Nudge',
      'bi.remind.more': 'Nudge again',
      'bi.reminded': 'Nudged',
      'bi.remind.no': 'No owner yet — assign first',
      'bi.remind.title': 'Nudge {who} to reply to "{name}"',
      'bi.remind.again': 'Nudge {who} again about "{name}"',
      'bi.remind.go': 'Send nudge',
      'bi.sending': 'Working',
      'bi.note.ph': 'Add a line (optional)',
      'bi.assign': 'Assign',
      'bi.assign.title': 'Assign "{name}" to',
      'bi.assign.who': 'Pick a salesperson',
      'bi.assign.next': 'Next',
      'bi.assign.confirm': 'Confirm',
      'inq.bossed': 'Boss nudged',
      'home.kpi.a': 'A-level updates',
      'home.kpi.a.note': 'New follow-ups you have not seen',
      'home.kpi.binq': 'New inquiries',
      'home.kpi.binq.note': 'Unfiled inquiries company-wide',
      'home.kpi.open': 'Open projects',
      'home.kpi.open.note': 'Open sales data',
      'foot.appr.go': '{n} documents are waiting — click to review',
      'sum.sales': 'Sales data',
    };

    // ---------- 样式(只用宿主主题变量) ----------
    const tone = (v) => `color:var(${v});background:color-mix(in srgb,var(${v}) 12%,transparent)`;
    const CSS = `
.rgbsd{font-family:inherit;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5;min-width:0}
.rgbsd *{box-sizing:border-box;min-width:0}
.rgbsd a{color:var(--dsw-alias-link);text-decoration:none}
.rgbsd a:hover{text-decoration:underline}
.rgbsd-num{font-variant-numeric:tabular-nums}
.rgbsd-sec{color:var(--dsw-alias-label-secondary)}
.rgbsd-ter{color:var(--dsw-alias-label-tertiary)}
.rgbsd-wrap{overflow-wrap:anywhere}
.rgbsd-clamp{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.rgbsd-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rgbsd-grow{flex:1 1 0}
.rgbsd-card{border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-card-fill);padding:14px 16px 12px;margin:4px 0;max-width:640px;box-sizing:border-box}
.rgbsd-cw{position:relative;max-width:640px}
.rgbsd-cw-ic{position:absolute;top:21px;left:16px;color:var(--dsw-alias-state-business-primary);pointer-events:none}
.rgbsd-cw[data-tone=ok] .rgbsd-cw-ic{color:var(--dsw-alias-state-success-primary)}
.rgbsd-cw[data-tone=warn] .rgbsd-cw-ic{color:var(--dsw-alias-state-warn-primary)}
.rgbsd-cw>.rgbsd-card>:first-child{padding-left:24px;min-height:21px}
.rgbsd-cardfoot{display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l1);font-size:12px}
.rgbsd-line{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;padding:6px 0;max-width:640px}
.rgbsd-title{font-size:14px;font-weight:600}
.rgbsd-head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.rgbsd-label{font-size:12px;color:var(--dsw-alias-label-tertiary);margin:10px 0 4px}
.rgbsd-badge{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:6px;font-size:11px;font-weight:600;white-space:nowrap;flex:none}
.rgbsd-t-a{${tone('--dsw-alias-state-error-primary')}}
.rgbsd-t-b{${tone('--dsw-alias-state-warn-primary')}}
.rgbsd-t-c{${tone('--dsw-alias-state-business-primary')}}
.rgbsd-t-d{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-interactive-bg-hover)}
.rgbsd-t-ok{${tone('--dsw-alias-state-success-primary')}}
.rgbsd-ok{color:var(--dsw-alias-state-success-primary)}
.rgbsd-err{color:var(--dsw-alias-state-error-primary)}
.rgbsd-warn{color:var(--dsw-alias-state-warn-primary)}
.rgbsd-list{list-style:none;margin:0;padding:0}
.rgbsd-pager{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:6px;font-size:12px}
.rgbsd-pagebtn{border:1px solid var(--dsw-alias-border-l1);background:transparent;color:inherit;border-radius:6px;min-width:28px;height:24px;line-height:1;cursor:pointer;font-size:14px}
.rgbsd-pagebtn:disabled{opacity:.35;cursor:default}
.rgbsd-item{display:block;width:calc(100% + 16px);text-align:left;border:0;background:transparent;color:inherit;font:inherit;padding:8px;margin:0 -8px;border-radius:var(--dsw-radius-sm,8px);cursor:pointer}
.rgbsd-item:hover{background:var(--dsw-alias-interactive-bg-hover)}
.rgbsd-item+.rgbsd-item,.rgbsd-static+.rgbsd-static{border-top:1px solid var(--dsw-alias-border-l1)}
.rgbsd-item:hover+.rgbsd-item,.rgbsd-item:hover{border-top-color:transparent}
.rgbsd-static{padding:8px 0}
.rgbsd-name{font-weight:600}
.rgbsd-btn{display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 10px;border-radius:var(--dsw-radius-sm,8px);border:1px solid var(--dsw-alias-border-l3);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;flex:none;transition:background .18s ease}
.rgbsd-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.rgbsd-btn:active{background:var(--dsw-alias-interactive-bg-active)}
.rgbsd-btn:disabled{opacity:.5;cursor:default}
.rgbsd-btn-primary{height:36px;padding:0 14px;font-size:14px;border-color:transparent;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}
.rgbsd-btn-primary:hover{background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-button-primary-fill))}
.rgbsd-btn-ghost{border-color:transparent;color:var(--dsw-alias-label-secondary)}
.rgbsd button:focus-visible,.rgbsd a:focus-visible,.rgbsd input:focus-visible{outline:2px solid var(--dsw-alias-border-selected);outline-offset:1px}
.rgbsd-chip{display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:13px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
.rgbsd-chip:hover{background:var(--dsw-alias-card-fill-hover)}
.rgbsd-chips{display:flex;gap:6px;flex-wrap:wrap;flex-basis:100%}
.rgbsd-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-success-primary);flex:none;align-self:center}
.rgbsd-dot-off{background:var(--dsw-alias-state-warn-primary)}
.rgbsd-strip{display:flex;align-items:center;gap:6px 10px;flex-wrap:wrap;padding:4px 6px 8px;width:100%;max-width:calc(var(--dsh-composer-card-max-width,720px) - 2 * var(--dsh-composer-dock-inset,12px));margin:0 auto;font-size:12px;color:var(--dsw-alias-label-secondary)}
.rgbsd-x{border:0;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;font:inherit;padding:0 4px;border-radius:4px}
.rgbsd-x:hover{color:var(--dsw-alias-label-primary)}
.rgbsd-pagewrap{position:relative;height:100%;isolation:isolate;background:var(--dsw-alias-bg-base)}
.rgbsd-page{height:100%;overflow-y:auto;overflow-x:hidden}
.rgbsd-glow{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none;opacity:var(--rgbsd-glow,0);transition:opacity .4s ease;background:linear-gradient(180deg,var(--rgbsd-glow-top,#eff6ff) 0%,transparent 45%)}
.rgbsd-glow i{position:absolute;display:block;border-radius:50%}
.rgbsd-glow i:nth-child(1){top:-8vh;left:50%;transform:translateX(-50%);width:110vh;max-width:120%;height:52vh;border-radius:0 0 50% 50%;background:var(--rgbsd-glow-1,rgba(125,211,252,.35));filter:blur(70px)}
.rgbsd-glow i:nth-child(2){bottom:-24vh;left:50%;transform:translateX(-50%);width:85vh;max-width:110%;height:55vh;border-radius:50% 50% 0 0;background:var(--rgbsd-glow-2,rgba(96,165,250,.28));filter:blur(60px)}
.rgbsd-glow i:nth-child(3){left:10%;top:16%;width:300px;height:300px;background:var(--rgbsd-glow-3,rgba(56,189,248,.14));filter:blur(90px)}
.rgbsd-glow i:nth-child(4){right:10%;bottom:12%;width:300px;height:300px;background:var(--rgbsd-glow-4,rgba(0,93,255,.1));filter:blur(90px)}
.rgbsd-hero{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;cursor:default}
span:has(>[data-slot="conversation.hero.brand.mark"]):has(.rgbsd-hero)+span{display:none}
.rgbsd-hero-t{overflow-wrap:anywhere}
.rgbsd-hero-s{font-size:13px;line-height:18px;font-weight:400;color:var(--dsw-alias-label-tertiary)}
.rgbsd-mosaic{position:absolute;left:50%;bottom:var(--rgbsd-mb,calc(50% + 190px));translate:-50% 0;z-index:-1;height:min(112px,var(--rgbsd-mh,calc(50% - 230px)));aspect-ratio:44/14;max-width:88%;opacity:.5;display:grid;grid-template-columns:repeat(44,1fr);grid-template-rows:repeat(14,1fr);pointer-events:none}
.rgbsd-mosaic i{display:block;border-radius:1.5px;background:var(--c);opacity:0;scale:.15;transition:opacity .3s ease,scale .3s ease}
.rgbsd-mosaic[data-on] i{opacity:.92;scale:.8;transition:opacity .45s ease var(--d),scale .45s cubic-bezier(.22,1,.36,1) var(--d)}
@media (prefers-reduced-motion:no-preference){.rgbsd-mosaic[data-on] i{animation:rgbsd-flick-a var(--t) steps(1,end) var(--s) infinite}.rgbsd-mosaic[data-on] i[data-k=b]{animation-name:rgbsd-flick-b}.rgbsd-mosaic[data-on] i[data-k=c]{animation-name:rgbsd-flick-c}}
canvas[data-home-whale]{display:none}
@keyframes rgbsd-flick-a{0%{opacity:.92}31%{opacity:.2}37%{opacity:.92}68%{opacity:.55}73%{opacity:.92}}
@keyframes rgbsd-flick-b{0%{opacity:.92}12%{opacity:.4}16%{opacity:.92}55%{opacity:.12}63%{opacity:.92}88%{opacity:.65}92%{opacity:.92}}
@keyframes rgbsd-flick-c{0%{opacity:.92}47%{opacity:0}52%{opacity:.92}}
.rgbsd-ic{flex:none;display:block}
.rgbsd-foot{display:flex;align-items:center;gap:4px;width:100%;min-width:0;box-sizing:border-box;font-size:14px;line-height:22px}
.rgbsd-foot[data-rail]{flex-direction:column;width:auto}
.rgbsd-foot-b{position:relative;display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 8px 0 6px;min-width:0;border:0;border-radius:var(--dsw-radius-md,12px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-decoration:none;cursor:pointer;transition:background .18s ease}
.rgbsd-foot-b>.rgbsd-ic{width:24px;color:var(--dsw-alias-label-secondary)}
.rgbsd-foot-b:hover{background:var(--dsw-alias-interactive-bg-hover)}
.rgbsd-foot-b:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:-2px}
.rgbsd-foot-main{flex:1 1 auto}
.rgbsd-foot[data-rail] .rgbsd-foot-b{width:36px;padding:0;justify-content:center;flex:none}
.rgbsd-foot-n{min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:9px;background:var(--dsw-alias-state-business-primary);color:#fff;font-size:11px;line-height:18px;font-weight:600;text-align:center;font-variant-numeric:tabular-nums}
.rgbsd-foot[data-rail] .rgbsd-foot-n{position:absolute;top:1px;right:0;min-width:14px;height:14px;padding:0 3px;line-height:14px;font-size:10px;border-radius:7px}
.rgbsd-tb{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;margin-bottom:12px}
.rgbsd-tb-note{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.rgbsd-pt tr.rgbsd-click{cursor:pointer}
.rgbsd-pt tr.rgbsd-click td{transition:background .18s ease}
.rgbsd-pt tr.rgbsd-click:hover td{background:var(--dsw-alias-interactive-bg-hover)}
.rgbsd-pt tr.rgbsd-click:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:-2px}
.rgbsd-pt .rgbsd-pt-clip{max-width:320px;overflow:hidden;text-overflow:ellipsis}
.rgbsd-page .rgbsd-pills{margin-bottom:12px}
.rgbsd-page .rgbsd-pt-legend{margin:0 2px 8px}
.rgbsd-chip .rgbsd-ic{margin-right:5px;color:var(--dsw-alias-state-business-primary)}
.rgbsd-btn-m{gap:6px}
.rgbsd-btn-m .rgbsd-ic{color:var(--dsw-alias-state-business-primary)}
.rgbsd-btn-solid .rgbsd-ic{color:inherit}
.rgbsd-smark{display:inline-flex;align-items:center;justify-content:center;color:var(--dsw-alias-state-business-primary);opacity:.8}
.rgbsd-theme{gap:7px}
.rgbsd-sw{position:relative;width:26px;height:15px;border-radius:8px;background:var(--dsw-alias-state-idle-primary);flex:none;transition:background .2s ease}
.rgbsd-sw::after{content:'';position:absolute;left:2px;top:2px;width:11px;height:11px;border-radius:50%;background:var(--dsw-alias-switch-thumb);transition:transform .2s ease}
.rgbsd-sw[data-on]{background:var(--dsw-alias-state-business-primary)}
.rgbsd-sw[data-on]::after{transform:translateX(11px)}
@media (prefers-reduced-motion:reduce){.rgbsd-glow,.rgbsd-sw,.rgbsd-sw::after{transition:none}}
.rgbsd-page{container-type:inline-size}
.rgbsd-page-in{max-width:1200px;margin:0 auto;padding:22px 28px 56px}
.rgbsd-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding-bottom:14px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.rgbsd-nav{display:flex;gap:2px;margin-left:14px}
.rgbsd-nav-i{height:30px;padding:0 12px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;cursor:pointer;transition:background .18s ease,color .18s ease}
.rgbsd-nav-i:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.rgbsd-nav-i[aria-current=page]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);font-weight:600}
.rgbsd-ph{display:flex;align-items:flex-end;gap:8px;flex-wrap:wrap;margin:22px 0 16px}
.rgbsd-ph>.rgbsd-grow{flex:1 1 220px;min-width:0}
.rgbsd-ph h1{font-size:20px;line-height:1.3;font-weight:600;letter-spacing:-.02em;margin:0}
.rgbsd-ph p{font-size:12px;color:var(--dsw-alias-label-tertiary);margin:2px 0 0}
.rgbsd-btn-m{height:32px;padding:0 12px;font-size:13px;border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill)}
.rgbsd-btn-solid,.rgbsd-btn-solid:hover{border-color:transparent;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}
.rgbsd-btn-solid:hover{background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-button-primary-fill))}
.rgbsd-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:14px}
.rgbsd-kpis:empty{display:none}
.rgbsd-kpi{display:flex;flex-direction:column;gap:2px;text-align:left;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-card-fill);padding:14px 16px 12px;color:inherit;font:inherit;cursor:pointer;transition:translate .28s cubic-bezier(.22,1,.36,1),box-shadow .28s cubic-bezier(.22,1,.36,1),border-color .18s ease}
.rgbsd-kpi-l{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.rgbsd-kpi-l .rgbsd-ic{color:var(--dsw-alias-state-business-primary);opacity:.75}
.rgbsd-panel-ic{color:var(--dsw-alias-state-business-primary)}
.rgbsd-kpi b{font-size:28px;line-height:1.15;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary)}
.rgbsd-kpi b.rgbsd-zero{color:var(--dsw-alias-label-dimmed)}
.rgbsd-kpi-n{font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (hover:hover){.rgbsd-kpi:hover{translate:0 -2px;border-color:var(--dsw-alias-border-l3);box-shadow:0 6px 18px -8px rgba(23,23,42,.22)}}
.rgbsd-kpi:active{translate:0 .5px}
.rgbsd-cols{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px;grid-auto-flow:row dense}
.rgbsd-cell{display:flex;min-width:0;grid-row:span var(--rs,1)}
.rgbsd-cell-l{grid-column:1}
.rgbsd-cell-r{grid-column:2}
.rgbsd-cell-w{grid-column:1/-1}
.rgbsd-cell>.rgbsd-panel{flex:1 1 auto;display:flex;flex-direction:column}
.rgbsd-cell>.rgbsd-panel>.rgbsd-pager{margin-top:auto;padding-top:6px}
@container (max-width:880px){.rgbsd-cols{grid-template-columns:minmax(0,1fr)}.rgbsd-cell{grid-column:1;grid-row:auto}.rgbsd-page-in{padding:18px 16px 48px}}
@container (max-width:560px){.rgbsd-ph>.rgbsd-grow{flex-basis:100%}}
.rgbsd-panel{min-width:0;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-card-fill);padding:14px 16px 12px}
.rgbsd-panel-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;min-height:30px}
.rgbsd-panel-h{font-size:14px;font-weight:600;margin:0}
.rgbsd-one{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.rgbsd-page .rgbsd-seg{border:0;background:var(--dsw-alias-interactive-bg-hover);padding:3px;border-radius:9px;gap:2px}
.rgbsd-page .rgbsd-seg-b{height:24px;padding:0 10px;border:0;border-radius:6px;color:var(--dsw-alias-label-secondary);transition:background .2s ease,color .2s ease}
.rgbsd-page .rgbsd-seg-b:hover{background:transparent;color:var(--dsw-alias-label-primary)}
.rgbsd-page .rgbsd-seg-on,.rgbsd-page .rgbsd-seg-on:hover{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}
.rgbsd-page .rgbsd-item{padding:8px 10px;margin:0 -10px;width:calc(100% + 20px);transition:background .18s ease}
.rgbsd-page .rgbsd-item+.rgbsd-item{border-top:0}
.rgbsd-page .rgbsd-pagebtn{border-color:transparent;border-radius:8px}
.rgbsd-page .rgbsd-pagebtn:not(:disabled):hover{background:var(--dsw-alias-interactive-bg-hover)}
@keyframes rgbsd-in{from{opacity:0;translate:0 6px}}
.rgbsd-enter{animation:rgbsd-in .28s cubic-bezier(.22,1,.36,1) both}
@media (prefers-reduced-motion:reduce){.rgbsd-enter{animation:none}.rgbsd-kpi{transition:none}}
.rgbsd-sync{display:inline-flex;align-items:center;gap:6px;font-size:12px;line-height:1;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.rgbsd-sync i{width:11px;height:11px;border-radius:50%;border:1.5px solid currentColor;border-right-color:transparent;animation:rgbsd-turn .8s linear infinite}
@keyframes rgbsd-turn{to{rotate:1turn}}
@media (max-width:520px){.rgbsd-sync{font-size:0;gap:0}}
@media (prefers-reduced-motion:reduce){.rgbsd-sync i{animation-duration:2.4s}}
.rgbsd-update{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px;padding:10px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-card-fill);font-size:13px}
.rgbsd-demo{border-color:color-mix(in srgb,#d97706 45%,transparent);background:color-mix(in srgb,#f59e0b 12%,transparent)}
.rgbsd-demo>svg{color:#d97706;flex:none}
.rgbsd-update-spec{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;padding:3px 8px;border-radius:6px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;min-width:0}
.rgbsd-pills{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.rgbsd-pill{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 12px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;transition:background .18s ease,color .18s ease,border-color .18s ease}
.rgbsd-pill:hover{border-color:var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary)}
.rgbsd-pill[aria-pressed=true]{border-color:transparent;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}
.rgbsd-pill-n{font-size:11px;font-variant-numeric:tabular-nums;opacity:.6}
.rgbsd-page .rgbsd-pt-search{width:280px;flex:0 1 280px;max-width:100%;height:32px;font-size:13px}
.rgbsd-pt-legend{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;color:var(--dsw-alias-label-tertiary);margin-bottom:8px}
.rgbsd-pt-legend>span:nth-child(2){margin-right:10px}
.rgbsd-pt-wrap{border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-card-fill);overflow:auto;max-height:calc(100vh - 300px);min-height:240px}
.rgbsd-pt{border-collapse:separate;border-spacing:0;width:100%;font-size:13px;font-variant-numeric:tabular-nums}
.rgbsd-pt th,.rgbsd-pt td{padding:0 14px;height:44px;text-align:right;white-space:nowrap;border-bottom:1px solid var(--dsw-alias-border-l1)}
.rgbsd-pt th{position:sticky;top:0;z-index:2;height:34px;font-size:11px;font-weight:500;color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-bg-base)}
.rgbsd-pt thead tr:nth-child(2) th{top:34px}
.rgbsd-pt th.rgbsd-pt-group{text-align:center;color:var(--dsw-alias-label-secondary);font-weight:600;border-left:1px solid var(--dsw-alias-border-l1)}
.rgbsd-pt .rgbsd-pt-end{border-right:1px solid var(--dsw-alias-border-l1)}
.rgbsd-pt .rgbsd-pt-end:last-child{border-right:0}
.rgbsd-pt .rgbsd-pt-model{position:sticky;left:0;z-index:1;text-align:left;min-width:220px;max-width:280px;background:linear-gradient(var(--dsw-alias-card-fill),var(--dsw-alias-card-fill)),var(--dsw-alias-bg-base);border-right:1px solid var(--dsw-alias-border-l1)}
.rgbsd-pt th.rgbsd-pt-model{z-index:3;background:var(--dsw-alias-bg-base);vertical-align:bottom;padding-bottom:8px}
.rgbsd-pt td.rgbsd-pt-model{height:52px}
.rgbsd-pt .rgbsd-pt-l{text-align:left}
.rgbsd-pt .rgbsd-pt-main{font-weight:600;color:var(--dsw-alias-label-primary)}
.rgbsd-pt td{color:var(--dsw-alias-label-secondary)}
.rgbsd-pt td b{color:var(--dsw-alias-label-primary);font-weight:600}
.rgbsd-pt tbody tr:last-child td{border-bottom:0}
@media (hover:hover){.rgbsd-pt tbody tr:hover td{background:var(--dsw-alias-interactive-bg-hover)}.rgbsd-pt tbody tr.rgbsd-pt-foot:hover td{background:transparent}}
.rgbsd-pt-unit{font-size:11px;font-weight:400;color:var(--dsw-alias-label-tertiary);margin-left:1px}
.rgbsd-pt-na{color:var(--dsw-alias-label-dimmed)}
.rgbsd-pt-ask{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:5px;font-size:11px;font-weight:500;${tone('--dsw-alias-state-error-primary')}}
.rgbsd-pt-flat th{height:38px}
.rgbsd-pt-flat td{height:42px}
.rgbsd-pt-foot td{height:auto;padding:6px 14px 8px}
.rgbsd-pt-foot .rgbsd-pager{margin-top:0}
.rgbsd-logo{display:inline-block;background:var(--dsw-alias-label-primary);-webkit-mask:url(${ROUTE}/logo.png) left center/contain no-repeat;mask:url(${ROUTE}/logo.png) left center/contain no-repeat}
.rgbsd-mark{display:block;position:relative;flex:none}
.rgbsd-mark-r,.rgbsd-mark-full{position:absolute;left:0;top:50%;transform:translateY(-50%);background:var(--dsw-alias-label-primary)}
.rgbsd-mark-r{-webkit-mask:url(${ROUTE}/mark.png) center/contain no-repeat;mask:url(${ROUTE}/mark.png) center/contain no-repeat}
.rgbsd-mark-full{display:none;-webkit-mask:url(${ROUTE}/logo.png) left center/contain no-repeat;mask:url(${ROUTE}/logo.png) left center/contain no-repeat}
:root:has(.rgbsd-brandname) .rgbsd-mark-full{display:block}
:root:has(.rgbsd-brandname) .rgbsd-mark-r{display:none}
.rgbsd-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:18px 0 6px}
.rgbsd-tile{display:block;text-align:left;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-card-fill);padding:12px 14px;color:inherit;font:inherit;cursor:pointer;text-decoration:none!important;transition:background .18s ease}
.rgbsd-tile:hover{background:var(--dsw-alias-card-fill-hover)}
.rgbsd-tile b{display:block;font-size:24px;line-height:1.2;font-weight:600;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary)}
.rgbsd-tile b.rgbsd-zero{color:var(--dsw-alias-label-dimmed)}
.rgbsd-tile span{font-size:12px;color:var(--dsw-alias-label-secondary)}
.rgbsd-section{margin-top:26px}
.rgbsd-section h2{font-size:14px;font-weight:600;margin:0 0 6px}
.rgbsd-form{max-width:440px;margin-top:20px}
.rgbsd-set{display:flex;flex-direction:column}
.rgbsd-set-row{display:flex;align-items:center;gap:16px;padding:14px 0;border-top:1px solid var(--dsw-alias-border-l1);min-width:0}
.rgbsd-set-row:first-child{border-top:0;padding-top:0}
.rgbsd-set-txt{flex:1 1 0;min-width:0}
.rgbsd-set-h{font-size:14px;font-weight:600;line-height:1.4}
.rgbsd-set-d{margin-top:2px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.rgbsd-set-sub{padding:0 0 14px}
.rgbsd-set-sub .rgbsd-form{margin-top:0}
.rgbsd-set-sub .rgbsd-update{margin-top:0}
.rgbsd-set-sub .rgbsd-banner{margin-top:0!important}
.rgbsd-set-swbtn{border:0;background:transparent;padding:0;cursor:pointer;display:inline-flex;flex:none}
.rgbsd-set .rgbsd-sw{width:32px;height:18px;border-radius:9px}
.rgbsd-set .rgbsd-sw::after{width:14px;height:14px;background:var(--dsw-alias-switch-thumb,#fff)}
.rgbsd-set .rgbsd-sw[data-on]::after{transform:translateX(14px)}
@media (max-width:520px){.rgbsd-set-row{flex-wrap:wrap;gap:10px}.rgbsd-set-txt{flex-basis:100%}}
.rgbsd-act{position:fixed;right:24px;bottom:24px;z-index:60;width:320px;max-width:calc(100vw - 32px);padding:16px;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-card-fill,var(--dsw-alias-background-primary,#fff));box-shadow:0 8px 28px rgba(0,0,0,.14)}
.rgbsd-act-h{font-size:14px;font-weight:600}
.rgbsd-act-b{margin:6px 0 14px;font-size:13px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.rgbsd-act-f{display:flex;gap:8px;justify-content:flex-end}
.rgbsd-field{display:block;margin-top:14px}
.rgbsd-field span{display:block;font-size:12px;color:var(--dsw-alias-label-secondary);margin-bottom:4px}
.rgbsd-input{width:100%;height:36px;padding:0 10px;border-radius:var(--dsw-radius-sm,8px);border:1px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:14px}
.rgbsd-qscreen{padding:10px 0;border-top:1px solid var(--dsw-alias-border-l1)}
.rgbsd-qrow{display:flex;gap:10px;align-items:flex-start;padding:5px 0;flex-wrap:wrap}
.rgbsd-qlabel{flex:none;width:5.5em;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:28px}
.rgbsd-qctl{flex:1 1 220px;min-width:0}
.rgbsd-seg{display:inline-flex;flex-wrap:wrap;border:1px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);overflow:hidden;max-width:100%}
.rgbsd-seg-b{height:28px;padding:0 10px;border:0;border-right:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;transition:background .18s ease}
.rgbsd-seg-b:last-child{border-right:0}
.rgbsd-seg-b:hover{background:var(--dsw-alias-interactive-bg-hover)}
.rgbsd-seg-b:disabled{opacity:.4;cursor:default}
.rgbsd-seg-on,.rgbsd-seg-on:hover{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}
.rgbsd-in{height:28px;padding:0 8px;border-radius:var(--dsw-radius-sm,8px);border:1px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;min-width:0;box-sizing:border-box}
.rgbsd-check{display:inline-flex;align-items:center;gap:6px;min-height:28px;cursor:pointer;font-size:13px}
.rgbsd-banner{margin-top:14px;padding:8px 10px;border-radius:var(--dsw-radius-sm,8px);${tone('--dsw-alias-state-error-primary')}}
.rgbsd-kv{display:flex;gap:8px;align-items:baseline;padding:2px 0}
.rgbsd-kv>span:first-child{flex:none;width:6.5em;color:var(--dsw-alias-label-tertiary);font-size:12px}
.rgbsd-dline{display:flex;gap:12px;align-items:baseline;padding:3px 0}
.rgbsd-dline>span:first-child{flex:1 1 0;min-width:0;overflow-wrap:anywhere}
.rgbsd-dline>span:last-child{flex:none;white-space:nowrap;text-align:right}
.rgbsd-dtotal{margin-top:4px;padding-top:6px;border-top:1px solid var(--dsw-alias-border-l1);font-weight:600}
.rgbsd-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.rgbsd-card .rgbsd-acts{flex-direction:row-reverse;justify-content:flex-start;align-items:center}
.rgbsd-card .rgbsd-acts>:not(button):not(a){margin-right:auto}
.rgbsd-body{white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow-y:auto;padding:10px 12px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);margin-top:8px}
.rgbsd-back{margin:14px 0 -16px -10px;gap:4px}
.rgbsd-dd{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:14px;align-items:start}
@container (max-width:880px){.rgbsd-dd{grid-template-columns:minmax(0,1fr)}}
.rgbsd-dl{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 16px;align-items:baseline;padding:9px 0;border-top:1px solid var(--dsw-alias-border-l1);font-size:13px;line-height:1.5}
.rgbsd-dl>span:first-child{min-width:0;overflow-wrap:anywhere}
.rgbsd-dl-g{padding:12px 0 4px;border-top:1px solid var(--dsw-alias-border-l1);font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.rgbsd-dl-g+.rgbsd-dl{border-top:0}
.rgbsd-dl-total{font-size:15px;font-weight:600;border-top:1px solid var(--dsw-alias-border-l3)}
.rgbsd-linkbtn{border:0;background:transparent;padding:0;font:inherit;color:var(--dsw-alias-link,var(--dsw-alias-state-business-primary));cursor:pointer;text-align:left}
.rgbsd-linkbtn:hover{text-decoration:underline}
.rgbsd-ef{display:grid;grid-template-columns:4.5em minmax(0,1fr);gap:10px 12px;margin:2px 0 4px;font-size:13px}
.rgbsd-ef>label,.rgbsd-ef>.rgbsd-ef-l{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:32px}
.rgbsd-ef .rgbsd-input{height:32px;font-size:13px;box-sizing:border-box;min-width:0}
.rgbsd-ef textarea.rgbsd-input{height:auto;min-height:64px;padding:6px 10px;line-height:1.5;resize:vertical;display:block}
.rgbsd-ef-p{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:8px 10px 10px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px 8px}
.rgbsd-ef-p+.rgbsd-ef-p{margin-top:8px}
.rgbsd-ef-ph{grid-column:1/-1;display:flex;align-items:center;gap:8px;min-height:24px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.rgbsd-ef-ph label{display:inline-flex;align-items:center;gap:6px;cursor:pointer}
.rgbsd-ef-tip{font-size:12px;color:var(--dsw-alias-label-tertiary);margin-top:4px}
.rgbsd-ef-foot{grid-column:1/-1;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-top:4px}
@container (max-width:560px){.rgbsd-ef{grid-template-columns:minmax(0,1fr);gap:4px}.rgbsd-ef>label,.rgbsd-ef>.rgbsd-ef-l{line-height:1.5;margin-top:8px}.rgbsd-ef-p{grid-template-columns:minmax(0,1fr)}.rgbsd-ef-foot{padding-top:12px}}
.rgbsd-pt td.rgbsd-pt-two{white-space:normal;min-width:260px;max-width:420px;line-height:1.45;padding-top:8px;padding-bottom:8px}
.rgbsd-pt td.rgbsd-pt-two>span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.rgbsd-cd{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:14px;align-items:start}
.rgbsd-cd-col{display:flex;flex-direction:column;gap:14px;min-width:0}
@container (max-width:880px){.rgbsd-cd{grid-template-columns:minmax(0,1fr)}}
.rgbsd-cd-kv{display:grid;grid-template-columns:4.5em minmax(0,1fr);gap:8px 12px;margin:2px 0 4px;font-size:13px;line-height:1.5}
.rgbsd-cd-kv>dt{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:19.5px}
.rgbsd-cd-kv>dd{margin:0;min-width:0;overflow-wrap:anywhere}
.rgbsd-cd-person+.rgbsd-cd-person{margin-top:6px}
.rgbsd-ev{display:grid;grid-template-columns:44px 56px minmax(0,1fr);gap:0 10px;align-items:baseline;padding:10px 0;border-top:1px solid var(--dsw-alias-border-l1);font-size:13px;line-height:1.5}
.rgbsd-ev:first-child{border-top:0}
.rgbsd-ev>div{min-width:0;overflow-wrap:anywhere}
.rgbsd-ev .rgbsd-body{max-height:320px;font-size:13px}
.rgbsd-ev .rgbsd-acts{margin-left:-10px}
@container (max-width:560px){.rgbsd-ev{grid-template-columns:auto minmax(0,1fr)}.rgbsd-ev>div{grid-column:1/-1;margin-top:2px}}
.rgbsd-page .rgbsd-item[data-on]{background:var(--dsw-alias-interactive-bg-hover)}
.rgbsd-chip{display:inline-flex;align-items:center;gap:6px;max-width:100%;height:24px;padding:0 4px 0 10px;border-radius:12px;font-size:12px;background:var(--dsw-alias-interactive-bg-hover)}
.rgbsd-chip>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rgbsd-chip>button{flex:none;border:0;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;font:inherit;font-size:14px;line-height:1;width:20px;height:20px;border-radius:10px}
.rgbsd-chip>button:hover{color:var(--dsw-alias-label-primary)}
.rgbsd-todo{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);border-radius:4px;padding:0 2px}
.rgbsd-struck{text-decoration:line-through;color:var(--dsw-alias-label-tertiary)}
.rgbsd-ap{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);gap:14px;align-items:start}
.rgbsd-ap-list{padding:14px 8px 10px}
.rgbsd-ap-list>.rgbsd-panel-top,.rgbsd-ap-list>.rgbsd-ap-batch,.rgbsd-ap-list>.rgbsd-pager{margin-left:8px;margin-right:8px}
.rgbsd-ap-row{display:flex;align-items:center;gap:8px;padding:0 8px;border-radius:10px;transition:background .18s ease}
.rgbsd-ap-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.rgbsd-ap-row[data-on]{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 10%,transparent)}
.rgbsd-ap-row[data-on] b{color:var(--dsw-alias-state-business-primary)}
.rgbsd-ap-ck{appearance:none;-webkit-appearance:none;flex:none;box-sizing:border-box;width:16px;height:16px;margin:0;border:1.5px solid color-mix(in srgb,var(--dsw-alias-label-tertiary) 75%,transparent);border-radius:5px;background:var(--dsw-alias-card-fill) center/12px no-repeat;cursor:pointer;transition:background-color .15s ease,border-color .15s ease}
.rgbsd-ap-ck:hover:not(:disabled){border-color:var(--dsw-alias-state-business-primary)}
.rgbsd-ap-ck:checked{border-color:var(--dsw-alias-state-business-primary);background-color:var(--dsw-alias-state-business-primary);background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2.5 6.3l2.4 2.4 4.6-5.2'/%3E%3C/svg%3E")}
.rgbsd-ap-ck:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
.rgbsd-ap-ck:disabled{cursor:default;opacity:.4}
.rgbsd-ap-rowb{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;padding:9px 0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.rgbsd-ap-rowb:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px;border-radius:6px}
.rgbsd-ap-r1,.rgbsd-ap-r2{display:flex;align-items:center;gap:8px;min-width:0}
.rgbsd-ap-r1{font-size:13px}
.rgbsd-ap-r2{font-size:12px;color:var(--dsw-alias-label-tertiary)}
.rgbsd-ap-r2>span{flex:none}
.rgbsd-ap-r2>.rgbsd-grow{flex:1 1 0;min-width:0}
.rgbsd-ap-batch{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l1);font-size:12px;color:var(--dsw-alias-label-secondary)}
.rgbsd-ap-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:44px 12px;font-size:13px;color:var(--dsw-alias-label-tertiary);text-align:center}
.rgbsd-ap-empty .rgbsd-ic{opacity:.6}
.rgbsd-ap-main{padding:0;min-height:320px}
.rgbsd-ap-up{display:none;margin:10px 0 0 10px}
.rgbsd-ap-body{padding:16px 18px 0}
.rgbsd-ap-top{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap}
.rgbsd-ap-top>.rgbsd-grow{flex:1 1 240px;min-width:0}
.rgbsd-ap-top p{margin:3px 0 0;font-size:13px;color:var(--dsw-alias-label-secondary)}
.rgbsd-ap-top p.rgbsd-ter{font-size:12px}
.rgbsd-ap-no{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0;font-size:18px;line-height:1.3;font-weight:600;letter-spacing:-.01em}
.rgbsd-ap-no .rgbsd-ter{font-size:13px;font-weight:400}
.rgbsd-ap-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:14px 0 12px}
.rgbsd-ap-stat{display:flex;flex-direction:column;gap:2px;min-width:0;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base)}
.rgbsd-ap-stat>span{font-size:11px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rgbsd-ap-stat>b{font-size:18px;line-height:1.3;font-weight:700;letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rgbsd-ap-stat>b:not(.rgbsd-warn){color:var(--dsw-alias-label-primary)}
.rgbsd-ap-flag{display:flex;align-items:center;gap:6px;font-size:12px;margin:0 0 10px}
.rgbsd-ap-tw{overflow-x:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;margin-bottom:12px}
.rgbsd-apt{width:100%;border-collapse:separate;border-spacing:0;font-size:13px;font-variant-numeric:tabular-nums}
.rgbsd-apt th,.rgbsd-apt td{padding:8px 12px;text-align:right;white-space:nowrap;border-bottom:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.rgbsd-apt th{font-size:11px;font-weight:500;color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-bg-base)}
.rgbsd-apt tr:last-child td{border-bottom:0}
.rgbsd-apt .rgbsd-pt-l{text-align:left}
.rgbsd-apt td.rgbsd-pt-l{white-space:normal;min-width:150px;overflow-wrap:anywhere}
.rgbsd-apt td b{color:var(--dsw-alias-label-primary);font-weight:600}
.rgbsd-apt td.rgbsd-warn{color:var(--dsw-alias-state-warn-primary)}
.rgbsd-apt td.rgbsd-pt-l>span+span{margin-left:8px}
.rgbsd-ap-kv{grid-template-columns:7.5em minmax(0,1fr);margin-bottom:0}
.rgbsd-ap-h{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,.8fr) minmax(0,1fr) auto;gap:10px;font-size:12px;line-height:1.7}
.rgbsd-ap-h>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rgbsd-ap-foot{position:sticky;bottom:0;z-index:3;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:14px -18px 0;padding:12px 18px;border-top:1px solid var(--dsw-alias-border-l1);border-radius:0 0 15px 15px;background:linear-gradient(var(--dsw-alias-card-fill),var(--dsw-alias-card-fill)),var(--dsw-alias-bg-base);font-size:12px}
.rgbsd-ap-foot>.rgbsd-grow{flex:1 1 160px;min-width:0}
.rgbsd-ap-flash{margin:0 0 12px}
.rgbsd-ap-ok{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 45%,transparent)}
.rgbsd-ap-ok>.rgbsd-ic{color:var(--dsw-alias-state-success-primary)}
.rgbsd-code{position:sticky;bottom:0;z-index:3;display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:12px 18px;margin:14px -18px 0;padding:14px 18px;border-top:1px solid color-mix(in srgb,var(--dsw-alias-state-business-primary) 35%,transparent);border-radius:0 0 15px 15px;--rgbsd-tint:color-mix(in srgb,var(--dsw-alias-state-business-primary) 8%,transparent);background:linear-gradient(var(--rgbsd-tint),var(--rgbsd-tint)),linear-gradient(var(--dsw-alias-card-fill),var(--dsw-alias-card-fill)),var(--dsw-alias-bg-base)}
.rgbsd-code-what{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:12px}
.rgbsd-code-what>b{font-size:14px;line-height:1.4;color:var(--dsw-alias-label-primary)}
.rgbsd-page .rgbsd-code-note{height:32px;font-size:13px;margin-top:6px;max-width:360px}
.rgbsd-page .rgbsd-code-reason{height:auto;min-height:56px;padding:8px 10px;margin-top:6px;font-size:13px;line-height:1.5;resize:vertical}
.rgbsd-code-acts{grid-column:1/-1;display:flex;justify-content:flex-end;gap:8px}
.rgbsd-code-enter{display:grid;grid-template-columns:auto auto;align-items:center;gap:8px 14px}
.rgbsd-code-img{display:flex;align-items:center;justify-content:center;box-sizing:content-box;width:168px;height:66px;padding:6px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-base);user-select:none;-webkit-user-select:none}
.rgbsd-code-img img{display:block;max-width:100%;height:auto;pointer-events:none}
.rgbsd-code-boxes{display:flex;gap:8px}
.rgbsd-code-box{width:44px;height:52px;padding:0;border:1px solid var(--dsw-alias-border-l3);border-radius:10px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:24px;font-weight:600;font-variant-numeric:tabular-nums;text-align:center;caret-color:var(--dsw-alias-state-business-primary);transition:border-color .15s ease,box-shadow .15s ease}
.rgbsd-code-box:focus{outline:0;border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-business-primary) 22%,transparent)}
.rgbsd-code-box:disabled{opacity:.55}
.rgbsd-code-box[aria-invalid]{border-color:var(--dsw-alias-state-warn-primary)}
.rgbsd-code-boxes[data-shake]{animation:rgbsd-shake .36s cubic-bezier(.36,.07,.19,.97)}
@keyframes rgbsd-shake{20%,60%{translate:-5px 0}40%,80%{translate:5px 0}}
@media (prefers-reduced-motion:reduce){.rgbsd-code-boxes[data-shake]{animation:none}}
.rgbsd-code-hint{grid-column:1/-1;display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;min-height:18px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary)}
.rgbsd-code-hint .rgbsd-linkbtn{font-size:12px}
.rgbsd-code-dead{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;max-width:420px}
.rgbsd-code-x{align-self:start}
.rgbsd-kpi-flat{cursor:default}
.rgbsd-kpi-flat .rgbsd-kpi-n{white-space:normal}
.rgbsd-kpi-flat:hover,.rgbsd-kpi-flat:active{translate:none;box-shadow:none;border-color:var(--dsw-alias-border-l1)}
.rgbsd-kpi-money{display:flex;flex-direction:column;justify-content:center;min-height:32px}
.rgbsd-kpi .rgbsd-kpi-money b{font-size:16px;line-height:1.35;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rgbsd-bs2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:12px;align-items:stretch}
.rgbsd-bs2>.rgbsd-panel{display:flex;flex-direction:column}
.rgbsd-meters{flex:1 1 auto;display:flex;flex-direction:column;justify-content:space-evenly}
.rgbsd-meter{margin:14px 0 0}
.rgbsd-meter-t{display:flex;align-items:baseline;gap:8px;font-size:13px;margin-bottom:5px}
.rgbsd-meter-t>span:first-child{flex:1;min-width:0;color:var(--dsw-alias-label-secondary)}
.rgbsd-meter-t>b{font-weight:600;color:var(--dsw-alias-label-primary)}
.rgbsd-meter-t>.rgbsd-ter{font-size:11px;min-width:64px;text-align:right}
.rgbsd-meter-b{height:6px;border-radius:3px;background:var(--dsw-alias-interactive-bg-hover);overflow:hidden}
.rgbsd-meter-b>i{display:block;height:100%;min-width:2px;border-radius:3px;background:var(--dsw-alias-state-business-primary);transition:width .5s cubic-bezier(.22,1,.36,1)}
.rgbsd-bars{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:2px;height:168px;margin-top:8px;border-bottom:1px solid var(--dsw-alias-border-l1);padding-bottom:20px;position:relative}
.rgbsd-bar{position:relative;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-width:0;border-radius:6px;outline:0}
.rgbsd-bar-v{flex:none;height:18px;font-size:11px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-primary)}
.rgbsd-bar-f{flex:none;height:max(3px,calc((100% - 18px)*var(--p,0)));width:62%;max-width:24px;border-radius:4px 4px 0 0;background:var(--dsw-alias-state-business-primary);opacity:.82;transition:height .5s cubic-bezier(.22,1,.36,1),opacity .15s ease}
.rgbsd-bar-x{position:absolute;bottom:-19px;left:0;right:0;text-align:center;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.rgbsd-bar[data-now] .rgbsd-bar-x{color:var(--dsw-alias-label-primary);font-weight:600}
.rgbsd-bar[data-tip]:hover,.rgbsd-bar[data-tip]:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}
.rgbsd-bar[data-tip]:hover .rgbsd-bar-f,.rgbsd-bar[data-tip]:focus-visible .rgbsd-bar-f{opacity:1}
.rgbsd-bar[data-tip]:hover::after,.rgbsd-bar[data-tip]:focus-visible::after{content:attr(data-tip);position:absolute;z-index:5;top:-6px;left:50%;translate:-50% -100%;padding:4px 8px;border-radius:7px;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);font-size:11px;line-height:1.4;white-space:nowrap;pointer-events:none}
.rgbsd-bar[data-tip]:nth-child(-n+2)::after{left:0;translate:0 -100%}
.rgbsd-bar[data-tip]:nth-last-child(-n+2)::after{left:auto;right:0;translate:0 -100%}
.rgbsd-page .rgbsd-pt-auto{max-height:none;min-height:0}
.rgbsd-pt td.rgbsd-pt-money{font-size:12px;line-height:1.45;padding-top:6px;padding-bottom:6px}
.rgbsd-new{display:inline-block;flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-business-primary)}
.rgbsd-newrow{display:flex;align-items:center;gap:7px;min-width:0}
.rgbsd-newrow>b{min-width:0;overflow:hidden;text-overflow:ellipsis}
.rgbsd-pt tr.rgbsd-pt-sub td,.rgbsd-pt tbody tr.rgbsd-pt-sub:hover td{height:auto;padding:10px 14px;text-align:left;white-space:normal;background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 6%,var(--dsw-alias-card-fill))}
.rgbsd-bi-form{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px}
.rgbsd-bi-form>b{flex:0 1 auto;color:var(--dsw-alias-label-primary)}
.rgbsd-page .rgbsd-bi-who{width:150px;flex:none;height:32px;font-size:13px}
.rgbsd-page .rgbsd-bi-note{flex:1 1 200px;width:auto;min-width:0;height:32px;font-size:13px}
.rgbsd-bi-acts .rgbsd-btn+.rgbsd-btn{margin-left:6px}
.rgbsd-btn-go,.rgbsd-btn-go:hover{border-color:transparent;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}
.rgbsd-sc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:6px}
.rgbsd-sc-cell{display:flex;flex-direction:column;gap:1px;min-width:0}
.rgbsd-sc-cell>span{font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rgbsd-sc-cell>b{font-size:18px;line-height:1.3;font-weight:700;color:var(--dsw-alias-label-primary)}
.rgbsd-navn{display:inline-block;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:9px;background:var(--dsw-alias-state-business-primary);color:#fff;font-size:11px;line-height:18px;font-weight:600;text-align:center;font-variant-numeric:tabular-nums}
@container (max-width:880px){
.rgbsd-pt-cards,.rgbsd-pt-cards tbody{display:block}
.rgbsd-pt-cards thead{display:none}
.rgbsd-pt-cards tr{display:flex;flex-wrap:wrap;align-items:baseline;gap:3px 14px;padding:11px 14px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.rgbsd-pt-cards tbody tr:last-child{border-bottom:0}
.rgbsd-pt.rgbsd-pt-cards td{height:auto;padding:0;border:0;text-align:left;white-space:normal;min-width:0;max-width:none!important;font-size:12px}
.rgbsd-pt.rgbsd-pt-cards td:first-child{flex-basis:100%;font-size:14px}
.rgbsd-pt.rgbsd-pt-cards td.rgbsd-pt-two{flex-basis:100%;font-size:13px}
.rgbsd-pt.rgbsd-pt-cards td[data-l]::before{content:attr(data-l) ' ';color:var(--dsw-alias-label-tertiary)}
.rgbsd-pt.rgbsd-pt-cards td.rgbsd-bi-acts{flex-basis:100%;margin-top:6px}
.rgbsd-pt.rgbsd-pt-cards td.rgbsd-pt-money{flex-basis:100%;padding:0}
.rgbsd-pt.rgbsd-pt-cards td.rgbsd-pt-money>span{display:inline!important;margin-right:10px}
.rgbsd-pt.rgbsd-pt-cards tr.rgbsd-pt-sub td,.rgbsd-pt.rgbsd-pt-cards tr.rgbsd-pt-foot td{flex-basis:100%}
.rgbsd-pt.rgbsd-pt-cards tr.rgbsd-pt-sub{padding:10px 14px;background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 6%,var(--dsw-alias-card-fill))}
.rgbsd-pt.rgbsd-pt-cards tr.rgbsd-pt-sub td{background:transparent;padding:0}
.rgbsd-ap{grid-template-columns:minmax(0,1fr)}
.rgbsd-ap[data-open]>.rgbsd-ap-list,.rgbsd-ap:not([data-open])>.rgbsd-ap-main{display:none}
.rgbsd-ap-up{display:inline-flex}
.rgbsd-bs2{grid-template-columns:minmax(0,1fr)}
.rgbsd-code{grid-template-columns:minmax(0,1fr) auto}
.rgbsd-code-x{grid-column:2;grid-row:1}
.rgbsd-code-enter,.rgbsd-code-dead{grid-column:1/-1}
}
@container (max-width:560px){
.rgbsd-ap-body{padding:14px 14px 0}
.rgbsd-ap-foot,.rgbsd-code{margin-left:-14px;margin-right:-14px;padding-left:14px;padding-right:14px}
.rgbsd-ap-stats{gap:6px}
.rgbsd-ap-stat{padding:8px 9px}
.rgbsd-ap-stat>b{font-size:15px;white-space:normal;overflow-wrap:anywhere}
.rgbsd-ap-stat>span{white-space:normal;line-height:1.35}
.rgbsd-code,.rgbsd-ap-foot{position:static}
.rgbsd-code-what>span{display:none}
.rgbsd-ap-tw{overflow:visible}
.rgbsd-apt,.rgbsd-apt tbody{display:block}
.rgbsd-apt thead{display:none}
.rgbsd-apt tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 12px;padding:10px 12px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.rgbsd-apt tr:last-child{border-bottom:0}
.rgbsd-apt td{display:flex;justify-content:space-between;gap:8px;padding:0;border:0;white-space:normal;text-align:right}
.rgbsd-apt td.rgbsd-pt-l{grid-column:1/-1;display:block;text-align:left;min-width:0;color:var(--dsw-alias-label-primary);font-weight:600}
.rgbsd-apt td[data-l]::before{content:attr(data-l);flex:none;font-size:11px;line-height:19.5px;color:var(--dsw-alias-label-tertiary);font-weight:400}
.rgbsd-ap-h{grid-template-columns:minmax(0,1fr) auto;gap:0 10px;margin-bottom:6px}
.rgbsd-code-enter{grid-template-columns:minmax(0,1fr);justify-items:start}
.rgbsd-code-img{width:150px;height:59px}
.rgbsd-code-box{width:42px;height:48px;font-size:22px}
.rgbsd-bars{height:140px}
.rgbsd-kpis>.rgbsd-kpi:last-child:nth-child(odd){grid-column:1/-1}
.rgbsd-bar-x{font-size:10px}
.rgbsd-page .rgbsd-bi-who{flex:1 1 100%;width:100%}
}
@media (max-width:520px){.rgbsd-page-in{padding:20px 14px 40px}.rgbsd-tile b{font-size:20px}.rgbsd-tile{padding:10px}}
`;

    // ---------- 小工具 ----------
    async function api(path, body) {
      const res = await fetch(ROUTE + path, body === undefined
        ? { headers: { Accept: 'application/json' } }
        : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      let data = null;
      try { data = await res.json(); } catch (e) { /* 非 JSON */ }
      if (!res.ok) { const err = new Error((data && data.error && data.error.message) || `HTTP ${res.status}`); err.code = (data && data.error && data.error.code) || ''; throw err; }
      return data;
    }
    function createStore(initial) {
      let value = initial;
      const subs = new Set();
      return {
        get: () => value,
        set(next) { value = typeof next === 'function' ? next(value) : next; subs.forEach((f) => f()); },
        subscribe(f) { subs.add(f); return () => subs.delete(f); },
      };
    }
    const useStore = (store) => useSyncExternalStore(store.subscribe, store.get, store.get);
    const day = (s) => {
      const d = String(s || '').slice(0, 10);
      return d.slice(0, 4) === String(new Date().getFullYear()) ? d.slice(5) : d;
    };
    const levelClass = (l) => `rgbsd-badge rgbsd-t-${({ A: 'a', B: 'b', C: 'c' })[l] || 'd'}`;
    const statusClass = (s) => `rgbsd-badge rgbsd-t-${({ '进行中': 'c', '暂停': 'b', '已转订单': 'ok', '丢单': 'a' })[s] || 'd'}`;
    const arr = (v) => (Array.isArray(v) ? v : []);
    const text = (v) => (v == null ? '' : String(v));
    /** 这套 CRM 装着这个模块吗(CRM §7.247: /me 的 modules)。旧版 CRM 不报这一栏, 当作都装着。模块没装的, 页面上相应的入口、数字、按钮一律不出现(用户 12-28)。 */
    const modOn = (me, m) => !me || !Array.isArray(me.modules) || me.modules.includes(m);

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }));
        const tr = ctx.locale.bind(NS);

        ctx.effect(() => {
          const el = document.createElement('style');
          el.setAttribute('data-rgbs-desk', '');
          el.textContent = CSS;
          document.head.appendChild(el);
          return () => el.remove();
        });

        // 可选服务: 没有也不影响其余界面
        const nav = { start: null, open: null, panel: null };
        try {
          ctx.inject(['uiWorkspace'], (c) => {
            c.effect(() => {
              nav.start = (prompt) => c.uiWorkspace.startSession(undefined, { prompt, whenDraftExists: 'replace' });
              return () => { nav.start = null; };
            });
          });
          ctx.inject(['layout'], (c) => {
            c.effect(() => {
              nav.open = () => c.layout.selectPanel(PANEL);
              nav.panel = (id) => c.layout.selectPanel(id);
              return () => { nav.open = null; nav.panel = null; };
            });
          });
        } catch (e) {
          try { console.warn('[rgbs-sales-desk] optional services failed:', e); } catch (e2) { /* 无 console */ }
        }

        // ---------- RGBs 配色(用户 12-17: 参考 CRM 登录页, 浅色毛玻璃渐变; 先做浅色) ----------
        // 做法: 在 DSH 当前主题上叠一层颜色(theme.overrideTokens), 不另立主题——DSH 只记得住自带的浅色/深色/跟随系统,
        // 另立的主题重启就丢, 还会被设置同步顶掉。叠加层跟着用户选的浅色/深色走: 每个变量两列, 浅色一套、深色一套(深色版用户 12-17 先说不做, 同日改为要做: 深海军蓝底 + 半透明玻璃 + 同一套蓝)。
        // 开关在业务台页右上角, 记在本机(localStorage); 默认开(用户 12-17 定), 关过的人保持关。
        const DARK = (v) => `var(--dsw-static-${v})`;
        const THEME = {
          '--dsw-alias-bg-base': ['rgb(246, 250, 255)', 'rgb(11, 17, 30)'],
          '--dsw-alias-card-fill': ['rgba(255, 255, 255, 0.72)', 'rgba(148, 180, 255, 0.07)'],
          '--dsw-alias-card-fill-hover': ['rgba(255, 255, 255, 0.94)', 'rgba(148, 180, 255, 0.12)'],
          '--dsw-alias-link': ['rgb(59, 130, 246)', 'rgb(110, 168, 255)'],
          // 用户 12-17 看后: 纯黑的按钮和深色浮层不好看, 也用蓝色。主按钮 / 发送键 / 选中的分段 = RGBs 蓝; 提示气泡 / 悬浮卡 / 底部通知 = 深蓝
          // 用户 12-17 再看: 蓝色太深 → 主色从 rgb(0,93,255) 调浅到 rgb(59,130,246), 悬停再浅一档
          '--dsw-alias-brand-primary': ['rgb(59, 130, 246)', 'rgb(59, 130, 246)'],
          '--dsw-alias-button-primary-fill': ['rgb(59, 130, 246)', 'rgb(59, 130, 246)'],
          '--dsw-alias-button-primary-hover': ['rgb(96, 165, 250)', 'rgb(96, 165, 250)'],
          '--dsw-alias-button-contrast-fill': ['rgb(59, 130, 246)', 'rgb(59, 130, 246)'],
          '--dsw-alias-tooltip-bg': ['rgb(18, 52, 110)', 'rgb(32, 52, 92)'],
          '--dsw-alias-hovercard-bg': ['rgb(18, 52, 110)', 'rgb(22, 34, 60)'],
          '--dsw-alias-toast-bg': ['rgb(18, 52, 110)', 'rgb(32, 52, 92)'],
          '--dsw-alias-state-business-primary': ['rgb(59, 130, 246)', 'rgb(96, 165, 250)'],
          '--dsw-alias-state-business-tertiary': ['rgb(219, 234, 254)', 'rgba(59, 130, 246, 0.24)'],
          '--dsw-alias-button-info-fill': ['rgb(59, 130, 246)', 'rgb(59, 130, 246)'],
          '--dsw-alias-button-info-hover': ['rgb(96, 165, 250)', 'rgb(96, 165, 250)'],
          '--dsw-alias-brand-primary-new-colorprimary-new-color': ['rgb(59, 130, 246)', 'rgb(96, 165, 250)'],
          '--dsw-alias-markdown-code-block': ['rgb(255, 255, 255)', 'rgb(14, 22, 38)'],
          '--dsw-alias-markdown-code-block-banner': ['rgb(240, 246, 255)', 'rgb(21, 32, 54)'],
          '--dsw-alias-markdown-inline-code': ['rgb(234, 242, 254)', 'rgba(96, 165, 250, 0.16)'],
          '--dsw-specific-bubble': ['rgb(224, 242, 254)', 'rgb(28, 47, 86)'],
          '--dsw-specific-bubble-highlight': ['rgb(186, 230, 253)', 'rgb(40, 66, 118)'],
          '--dsw-specific-input-major': ['rgba(255, 255, 255, 0.8)', 'rgba(148, 180, 255, 0.08)'],
          '--dsw-specific-sidebar-fill': ['rgb(236, 244, 254)', 'rgb(13, 20, 35)'],
          '--dsw-specific-sidebar-nav-item-active': ['rgba(255, 255, 255, 0.78)', 'rgba(148, 180, 255, 0.12)'],
          // 以下四个只在 macOS 起作用(侧栏是透出桌面的毛玻璃): 顶部天蓝、底部蓝的两抹光
          '--dsw-specific-sidebar-tint': ['rgb(232 242 255 / 0.5)', 'rgb(12 20 38 / 0.55)'],
          '--dsw-specific-sidebar-wash-top': ['rgb(125 211 252 / 0.26)', 'rgb(56 189 248 / 0.10)'],
          '--dsw-specific-sidebar-wash-top-clear': ['rgb(125 211 252 / 0)', 'rgb(56 189 248 / 0)'],
          '--dsw-specific-sidebar-wash-bottom': ['rgb(96 165 250 / 0.2)', 'rgb(59 130 246 / 0.14)'],
          '--dsw-specific-sidebar-wash-bottom-clear': ['rgb(96 165 250 / 0)', 'rgb(59 130 246 / 0)'],
          // 自己的变量: 背景光晕开关(见 .rgbsd-glow); 浅色深色都画
          '--rgbsd-glow': ['1', '1'],
          // 光晕的颜色两套: 浅色是天蓝叠在近白底上, 深色是同样几团光压暗后叠在深海军蓝底上
          '--rgbsd-mz-a': ['#005dff', 'rgb(59, 130, 246)'],
          '--rgbsd-mz-b': ['#2b7bff', 'rgb(96, 165, 250)'],
          '--rgbsd-mz-c': ['#38bdf8', 'rgb(125, 211, 252)'],
          '--rgbsd-glow-top': ['#eff6ff', 'rgb(18, 32, 62)'],
          '--rgbsd-glow-1': ['rgba(125, 211, 252, 0.35)', 'rgba(56, 132, 255, 0.20)'],
          '--rgbsd-glow-2': ['rgba(96, 165, 250, 0.28)', 'rgba(59, 130, 246, 0.16)'],
          '--rgbsd-glow-3': ['rgba(56, 189, 248, 0.14)', 'rgba(56, 189, 248, 0.08)'],
          '--rgbsd-glow-4': ['rgba(0, 93, 255, 0.10)', 'rgba(96, 120, 255, 0.10)'],
          // 蓝底按钮上的字: DSH 深色下主按钮是浅底深字, 我们把底换成蓝了, 字要跟着换成白
          '--dsw-alias-label-primary-foreground': ['var(--dsw-static-neutral-bluish-00)', 'rgb(255, 255, 255)'],
        };
        const THEME_KEY = 'rgbsd.theme', THEME_SRC = 'rgbs-sales-desk';
        const themeWanted = () => { try { return localStorage.getItem(THEME_KEY) !== '0'; } catch (e) { return true; } };
        const themeState = { apply: null, off: null };
        const themeOn = { v: !!((typeof globalThis !== 'undefined' && globalThis.__RGBSD_PREVIEW__) || {}).themeSwitch, subs: new Set(), get: () => themeOn.v, subscribe(f) { themeOn.subs.add(f); return () => themeOn.subs.delete(f); }, set(v) { themeOn.v = v; themeOn.subs.forEach((f) => f()); } };
        const setTheme = (on) => {
          try { localStorage.setItem(THEME_KEY, on ? '1' : '0'); } catch (e) { /* 记不住就只管这一次 */ }
          try {
            if (themeState.off) { themeState.off(); themeState.off = null; }
            if (on && themeState.apply) themeState.off = themeState.apply();
            themeOn.set(!!themeState.off);
          } catch (e) { themeOn.set(false); try { console.warn('[rgbs-sales-desk] theme failed:', e); } catch (e2) { /* 无 console */ } }
        };
        try {
          ctx.inject(['theme'], (c) => {
            c.effect(() => {
              if (!c.theme || typeof c.theme.overrideTokens !== 'function') return () => {};
              themeState.apply = () => c.theme.overrideTokens(THEME_SRC, Object.fromEntries(Object.entries(THEME).map(([k, [light, dark]]) => [k, { light, dark }])));
              if (themeWanted()) setTheme(true);
              return () => { if (themeState.off) { try { themeState.off(); } catch (e) { /* 已撤 */ } themeState.off = null; } themeState.apply = null; themeOn.set(false); };
            });
          });
        } catch (e) {
          try { console.warn('[rgbs-sales-desk] theme service failed:', e); } catch (e2) { /* 无 console */ }
        }
        // 背景光晕: 照 CRM 登录页的四团光(顶部天蓝、底部蓝、左右两个光点)。只是装饰图形, 颜色写死; 不透明度由 --rgbsd-glow 控制, 没开配色或深色下是 0。
        const Glow = () => h('div', { className: 'rgbsd-glow', 'aria-hidden': true }, h('i'), h('i'), h('i'), h('i'));
        // 新会话首页的背景层(conversation.hero.frame): 按约定用 display:contents 包住原内容, 光晕以负 z-index 画在背景之上、内容之下
        const MOSAIC = ["########........######...########...........", "##########....####################..........", "###...#####..####...########...####.........", "##......###..###......#..##.....###...####..", "###......##.###..........##.....###..#######", "##.......##.###..........##....####.###..##.", "###.....###.##...........#########..###.....", "###...#####.##........#############.#####...", "##########..###.......#####.....###..######.", "#########...###.......#####......###...#####", "###...###....###......#####......###.....###", "###....###...#####..########...####.##...###", "###.....###...#####################.#######.", "###.....###.....######...########....#####.."];
        const MOSAIC_CELLS = (() => {
          let seed = 20261217; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }; // 固定种子: 每次画出来一样, 静态预览也稳定
          const out = [];
          MOSAIC.forEach((row, y) => [...row].forEach((ch, x) => {
            if (ch !== '#') return;
            const d = Math.round(rnd() * 650);
            out.push({ x, y, k: 'abc'[Math.floor(rnd() * 3)], style: { gridColumn: x + 1, gridRow: y + 1, '--c': ['var(--rgbsd-mz-a,#005dff)', 'var(--rgbsd-mz-a,#005dff)', 'var(--rgbsd-mz-b,#2b7bff)', 'var(--rgbsd-mz-c,#38bdf8)'][Math.floor(rnd() * 4)], '--d': `${d}ms`, '--t': `${(1.3 + rnd() * 3.6).toFixed(2)}s`, '--s': `${d + 450 + Math.round(rnd() * 1800)}ms` } });
          }));
          return out;
        })();
        // 大号马赛克标志, 画在新会话首页的背景层(和 DSH 原来那只像素鲸鱼同一个位置层级, 鲸鱼用 CSS 藏掉)。平时看不见;
        // 鼠标到对话区(它的定位祖先 = 对话区根)的上半部分、输入框以上, 就一格格浮现并各自闪动, 移到输入区或移出就淡去。只监听那个祖先的指针, 不改它。
        function HeroMosaic() {
          const ref = React.useRef(null);
          const [on, setOn] = useState(!!PREVIEW.mosaicOn);
          useEffect(() => {
            const el = ref.current, zone = el && (el.offsetParent || el.parentElement);
            if (!zone) return undefined;
            let place = () => {};
            // 触发范围(用户 12-17: 整个对话区太大, 只要界面上半部分, 到输入区域就不触发): 指针在输入框卡片顶边以上才算;
            // 找不到输入框就以问候那一块的底边为界, 再找不到以对话区正中为界
            let shown = false;
            const limit = () => {
              const card = zone.querySelector('[data-composer-card]'), hero = zone.querySelector('.rgbsd-hero');
              const c = card && card.getBoundingClientRect(), g = hero && hero.getBoundingClientRect(), z = zone.getBoundingClientRect();
              return c && c.height ? c.top : g && g.height ? g.bottom : z.top + z.height / 2;
            };
            const move = (e) => { const want = e.clientY < limit(); if (want === shown) return; shown = want; if (want) place(); setOn(want); };
            const leave = () => { shown = false; setOn(false); };
            zone.addEventListener('pointermove', move); zone.addEventListener('pointerleave', leave);
            // 位置跟着问候走(用户 12-17: 和问候语重叠了): 量出问候那一块的顶边, 马赛克底边放在它上方 28px, 高度不超过上方剩余空间; 量不到就用样式里估的位置
            place = () => {
              const hero = zone.querySelector('.rgbsd-hero');
              if (!hero) return;
              const z = zone.getBoundingClientRect(), g = hero.getBoundingClientRect();
              if (!z.height || !g.height) return;
              el.style.setProperty('--rgbsd-mb', `${Math.round(z.bottom - g.top + 28)}px`);
              el.style.setProperty('--rgbsd-mh', `${Math.max(0, Math.round(g.top - z.top - 28 - 24))}px`);
            };
            place();
            const timer = setTimeout(place, 400); // 首页入场、提示按钮加载后高度会变, 稍后再量一次
            let ro = null;
            try { ro = new ResizeObserver(place); ro.observe(zone); const hero = zone.querySelector('.rgbsd-hero'); if (hero) ro.observe(hero); } catch (e) { /* 没有 ResizeObserver 就只量这两次 */ }
            return () => { clearTimeout(timer); if (ro) ro.disconnect(); zone.removeEventListener('pointermove', move); zone.removeEventListener('pointerleave', leave); };
          }, []);
          return h('span', { ref, className: 'rgbsd-mosaic', 'data-on': on ? '' : undefined, 'aria-hidden': true }, MOSAIC_CELLS.map((c) => h('i', { key: `${c.x}-${c.y}`, 'data-k': c.k, style: c.style })));
        }

        const HeroGlow = ({ hero, children }) => h('div', { style: { display: 'contents' } }, hero ? h(Glow) : null, hero ? h(HeroMosaic) : null, children);

        // ---------- 共享状态 ----------
        // PREVIEW: 只给 dev/home.cjs 出静态截图用(服务端渲染不跑 effect, 要把数据预先放好); 正常运行时不存在
        const PREVIEW = (typeof globalThis !== 'undefined' && globalThis.__RGBSD_PREVIEW__) || {};
        const OFFICIAL_URL = 'https://crm.rgb-shine.com';
        const conn = createStore(PREVIEW.conn || { status: 'loading' }); // loading | ready
        if (PREVIEW.capture) PREVIEW.capture.theme = THEME; // 给 dev 预览取配色表
        let connLoading = null;
        function loadConn(force) {
          if (connLoading && !force) return connLoading;
          connLoading = api('/state').then(
            (s) => conn.set({ status: 'ready', ...s }),
            // 这一问本身没问成(不是 Key 被拒): 原来连着的就保持原样, 不把人赶回填 Key 的页面
            (e) => { const was = conn.get(); if (!(was.status === 'ready' && was.connected)) conn.set({ status: 'ready', connected: false, unreachable: true, error: e.message }); },
          );
          return connLoading;
        }
        // 页面数据: 到 CRM 一趟往返要半秒上下, 所以切回看过的页面先给上次的内容, 同时在后台重新取(用户 12-17 同意, 并要求有「正在刷新」的标识)。
        // snap 只活在这次打开 DSH 期间; 换 Key / 断开时清掉, 免得看到别的账号的东西。
        let snap = {};
        const refreshing = createStore(PREVIEW.refreshing ? 1 : 0); // 正在后台刷新的页面数(PREVIEW.refreshing: 只给静态截图用)
        const dropSnap = () => { snap = {}; };
        function fresh(key, fetcher, apply, fail) {
          const had = snap[key] !== undefined;
          const mine = snap;
          if (had) refreshing.set(refreshing.get() + 1);
          const done = () => { if (had) refreshing.set(Math.max(0, refreshing.get() - 1)); };
          return fetcher().then(
            (d) => { done(); if (mine === snap) snap[key] = d; apply(d); },
            (e) => { done(); if (!had) fail(e); }); // 手上有上次的内容时, 这次没取成就先留着旧的, 不换成报错
        }
        /** 页头右侧的小标识: 手上显示的是上次的内容、正在取新的时候亮起。 */
        function RefreshMark({ t }) {
          const n = useStore(refreshing);
          return n > 0 ? h('span', { className: 'rgbsd-sync', role: 'status' }, h('i', { 'aria-hidden': true }), t('refreshing')) : null;
        }
        const undone = createStore({}); // change_id → true
        let undoneLoaded = false;
        function loadUndone() {
          if (undoneLoaded) return;
          undoneLoaded = true;
          api('/changes').then((r) => {
            const m = {};
            arr(r && r.items).forEach((c) => { if (c.undone) m[c.change_id] = true; });
            undone.set((cur) => ({ ...m, ...cur }));
          }, () => { undoneLoaded = false; });
        }
        const focus = createStore({}); // sessionId → { seq, customer, project }
        function noteFocus(sessionId, seq, value) {
          const cur = focus.get()[sessionId];
          if (cur && cur.seq >= seq) return;
          focus.set({ ...focus.get(), [sessionId]: { seq, ...value } });
          if (value && value.customer) rememberTag(sessionId, value.customer);
        }
        // 侧栏会话列表的小标记(用户 12-17: 可以做, 要精简): 只记「这段对话在办哪个客户」, 存在本机, 最多 300 段
        const TAGS_KEY = 'rgbsd.sessionTags';
        const loadTags = () => { try { return JSON.parse(localStorage.getItem(TAGS_KEY) || '{}') || {}; } catch (e) { return {}; } };
        const tags = createStore(PREVIEW.tags || loadTags());
        function rememberTag(sessionId, customer) {
          const cur = tags.get(), name = text(customer).slice(0, 60);
          if (!sessionId || !name || cur[sessionId] === name) return;
          const next = { ...cur, [sessionId]: name }; const keys = Object.keys(next);
          if (keys.length > 300) delete next[keys[0]];
          tags.set(next);
          try { localStorage.setItem(TAGS_KEY, JSON.stringify(next)); } catch (e) { /* 存不了就只在本次显示 */ }
        }

        function startChat(prompt) {
          if (nav.start) { try { nav.start(prompt); return true; } catch (e) { /* 落到复制 */ } }
          try { navigator.clipboard.writeText(prompt); } catch (e) { /* 忽略 */ }
          return false;
        }
        /**
         * 点按钮替用户发出的那句话, 里面的名字 / 主题来自 CRM(也就是来自客户来信)。
         * 这些字到了对话里就成了「用户说的」, 所以先洗一遍: 去掉标点括号换行, 限长。编号是数字, 不受影响。
         */
        const sayClean = (x) => (typeof x === 'string' ? x.replace(/[^\p{L}\p{N} .\-_&+/#@×*·]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 30) : x);
        const sayT = (t, key, vars) => t(key, vars ? Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, sayClean(v)])) : vars);
        function say(inputActions, message) {
          try {
            inputActions.setDraft(message);
            setTimeout(() => { try { inputActions.submit(); } catch (e) { /* 草稿已填好, 用户自己发 */ } }, 30);
          } catch (e) { /* 忽略 */ }
        }

        // ---------- 通用部件 ----------
        class Boundary extends React.Component {
          constructor(props) { super(props); this.state = { failed: false }; }
          static getDerivedStateFromError() { return { failed: true }; }
          render() { return this.state.failed ? h('div', { className: 'rgbsd rgbsd-line rgbsd-sec' }, this.props.fallback || '') : this.props.children; }
        }
        /**
         * 整套图标(用户 12-17: 图标统一, 线条风格): 24 格、同一线宽、圆头圆角、单色跟随文字。要加图标就在这张表里加一行路径。
         */
        const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
        const DOC = 'M7 3.5h7l4.5 4.5v10.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2ZM14 3.5V8h4.5';
        const ICONS = {
          chart: 'M4.500 19.500V11M9.500 19.500V5M14.500 19.500v-6M19.500 19.500V8M3 19.500h18',
          desk: 'M6 7h12a2.500 2.500 0 0 1 2.500 2.500v7.500A2.500 2.500 0 0 1 18 19.500H6A2.500 2.500 0 0 1 3.500 17V9.500A2.500 2.500 0 0 1 6 7ZM8.500 7V5.500a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V7M3.500 12.500h17',
          mail: 'M6 5.500h12a2.500 2.500 0 0 1 2.500 2.500v8a2.500 2.500 0 0 1-2.500 2.500H6A2.500 2.500 0 0 1 3.500 16V8A2.500 2.500 0 0 1 6 5.500ZM4.500 7.500l7.500 5.500 7.500-5.500',
          inbox: 'M3.500 13.500l2.300-7.300a2 2 0 0 1 1.900-1.400h8.600a2 2 0 0 1 1.900 1.400l2.300 7.300v4a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-4ZM3.500 13.500H8l1.200 2.500h5.600l1.200-2.500h4.500',
          quote: `${DOC}M8.500 12.500h7M8.500 16h4.500`,
          pi: `${DOC}M8.800 14.200l2.200 2.200 4.200-4.400`,
          file: `${DOC}M12 11v6M9.500 14.800l2.500 2.400 2.500-2.400`,
          customer: `${circ(9, 8, 3.5)}M2.800 19.500c.6-3.200 3-5 6.200-5s5.600 1.800 6.200 5M15.500 4.800a3.500 3.500 0 0 1 0 6.400M17.800 14.800c1.800.7 3 2.300 3.400 4.700`,
          project: 'M12 3.500l8.500 4.500-8.500 4.500L3.500 8 12 3.500ZM3.500 12l8.500 4.500 8.500-4.500M3.500 16l8.500 4.500 8.500-4.500',
          price: `M3.500 12.300V5.500a2 2 0 0 1 2-2h6.800a2 2 0 0 1 1.400.6l6.200 6.200a2 2 0 0 1 0 2.800l-6.800 6.800a2 2 0 0 1-2.800 0l-6.200-6.200a2 2 0 0 1-.6-1.400Z${circ(8.2, 8.2, 1.1)}`,
          history: `${circ(12, 12, 8.5)}M12 7.500V12l3 2`,
          follow: 'M6 5h12a2.500 2.500 0 0 1 2.500 2.500V17.500A2.500 2.500 0 0 1 18 20H6a2.500 2.500 0 0 1-2.500-2.500V7.500A2.500 2.500 0 0 1 6 5ZM8 3v4M16 3v4M3.500 9.500h17M9 14.700l2.200 2.200 4-4.200',
          approve: 'M12 3.200l7 2.600v5.400c0 4.300-2.800 7.600-7 9.300-4.200-1.700-7-5-7-9.300V5.800l7-2.600ZM8.800 12l2.300 2.300 4.200-4.400',
          radar: `${circ(12, 12, 8.5)}${circ(12, 12, 4)}M12 12l6-6`,
          external: 'M13.500 4.500h6v6M19.500 4.500L11 13M18 13.500v4a2 2 0 0 1-2 2H6.500a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4',
          search: `${circ(10.5, 10.5, 6.5)}M15.500 15.500l5 5`,
          pen: 'M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 3L8 18.500 4 20ZM14.500 6l3 3',
          plus: 'M12 5v14M5 12h14',
          swap: 'M4 8h14l-3.500-3.500M20 16H6l3.500 3.500',
          key: `${circ(8, 15.5, 4)}M11 12.700l8.500-8.500M16 7.500l2.500 2.500M13.500 10l2 2`,
          model: 'M5.500 4h13A1.500 1.500 0 0 1 20 5.500v9A1.500 1.500 0 0 1 18.500 16h-13A1.500 1.500 0 0 1 4 14.500v-9A1.500 1.500 0 0 1 5.500 4ZM9 20h6M12 16v4M4 8h16M9.500 4v12M14.500 4v12M4 12h16',
          undo: 'M8.500 5L4.500 9l4 4M4.500 9h9.500a5.500 5.500 0 0 1 0 11H9',
          warn: 'M12 4l9 15.500H3L12 4ZM12 10v4.500M12 17.300v.2',
          done: `${circ(12, 12, 8.5)}M8.300 12.200l2.600 2.600 4.800-5.200`,
          ask: `${circ(12, 12, 8.5)}M9.700 9.600a2.400 2.400 0 1 1 3.500 2.100c-.8.5-1.200 1-1.200 1.800M12 16.600v.2`,
        };
        const Icon = ({ name, size = 16, className, style }) => h('svg', { className: `rgbsd-ic${className ? ` ${className}` : ''}`, style, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: ICONS[name] || ICONS.desk }));
        if (PREVIEW.capture) PREVIEW.capture.icons = { Icon, names: Object.keys(ICONS) }; // 给 dev/parts.cjs 出图标总览
        const Logo = ({ height }) => h('span', { className: 'rgbsd-logo', role: 'img', 'aria-label': 'RGBs', style: { height, width: Math.round(height * 3.2) } });
        const webUrl = (u) => (/^https?:\/\//i.test(text(u)) ? text(u) : '');
        const OpenLink = ({ url, t }) => (webUrl(url) ? h('a', { href: url, target: '_blank', rel: 'noreferrer', className: 'rgbsd-ter', style: { fontSize: 12, whiteSpace: 'nowrap' } }, t('card.open')) : null);
        const who = (me, t) => [me.name, me.role === 'admin' ? t('role.admin') : (arr(me.regions).join('、') || me.region)].filter(Boolean).join(' · ');

        function Tiles({ me, t, onFollowups, onInquiries, onReview }) {
          const c = me.counts || {};
          const base = text(me.crm_url) + (me.role === 'admin' ? '/admin' : '/sales');
          const Num = (n) => h('b', { className: n ? '' : 'rgbsd-zero' }, n || 0);
          return h('div', { className: 'rgbsd-tiles' },
            h('button', { type: 'button', className: 'rgbsd-tile', onClick: onFollowups }, Num(c.followups_due), h('span', null, t('count.followups'))),
            // 新询盘、待确认邮件属于 CRM 的邮件模块: 没装就不摆这两格
            !modOn(me, 'email') ? null : onInquiries ? h('button', { type: 'button', className: 'rgbsd-tile', onClick: onInquiries }, Num(c.new_inquiries), h('span', null, t('count.inquiries')))
              : h('a', { className: 'rgbsd-tile', href: `${base}/new-inquiries`, target: '_blank', rel: 'noreferrer' }, Num(c.new_inquiries), h('span', null, t('count.inquiries'))),
            !modOn(me, 'email') ? null : onReview ? h('button', { type: 'button', className: 'rgbsd-tile', onClick: onReview }, Num(c.review_emails), h('span', null, t('count.review')))
              : h('a', { className: 'rgbsd-tile', href: `${base}/review-emails`, target: '_blank', rel: 'noreferrer' }, Num(c.review_emails), h('span', null, t('count.review'))),
          );
        }

        /**
         * 卡片里的清单一律翻页(用户 12-16: 要严格控制卡片长度, 内容多就点击翻页): 每页 size 条, 右下角「‹ 1 / 3 ›」。
         * 用法与 h('div', { className }, list.map(...)) 相同, 只是外层换成它; 序号等在 map 里按全量算, 这里只管显示哪一页。
         */
        function Paged({ className, style, size = 5, as, children }) {
          const list = React.Children.toArray(children);
          const [page, setPage] = useState(0);
          const pages = Math.max(1, Math.ceil(list.length / size));
          const cur = Math.min(page, pages - 1);
          const nav = (to, label, sign) => h('button', { type: 'button', className: 'rgbsd-pagebtn', disabled: to < 0 || to >= pages, 'aria-label': label, onClick: () => setPage(to) }, sign);
          const pager = pages > 1 ? h('div', { className: 'rgbsd-pager' }, nav(cur - 1, 'previous page', '‹'), h('span', { className: 'rgbsd-ter rgbsd-num' }, `${cur + 1} / ${pages}`), nav(cur + 1, 'next page', '›')) : null;
          // as='tbody': 用在表格里, 翻页条作为表格最后一行
          if (as === 'tbody') return h('tbody', { className, style }, list.slice(cur * size, (cur + 1) * size), pager ? h('tr', { key: 'pager', className: 'rgbsd-pt-foot' }, h('td', { colSpan: 99 }, pager)) : null);
          return h(React.Fragment, null, h('div', { className, style }, list.slice(cur * size, (cur + 1) * size)), pager);
        }

        function FollowRows({ items, onPick }) {
          return h(Paged, { className: 'rgbsd-list' }, arr(items).map((x) => h('button', {
            key: x.project_id, type: 'button', className: 'rgbsd-item', onClick: () => onPick(x),
          },
          h('div', { className: 'rgbsd-row' },
            h('span', { className: levelClass(x.priority) }, x.priority),
            h('span', { className: 'rgbsd-name rgbsd-wrap' }, x.customer),
            h('span', { className: 'rgbsd-grow' }),
            h('span', { className: `rgbsd-num ${x.state === 'due' ? 'rgbsd-warn' : 'rgbsd-ter'}`, style: { fontSize: 12 } }, x.reason)),
          h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12, marginTop: 2 } }, x.project),
          x.last_note ? h('div', { className: 'rgbsd-ter rgbsd-clamp rgbsd-wrap', style: { fontSize: 12, marginTop: 2 } }, `${day(x.last_note_date)} ${x.last_note}`) : null)));
        }
        const Truncated = ({ shown, total, t }) => (total > shown ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 6 } }, t('truncated', { shown, total })) : null);

        function UndoButton({ changeId, t, onDone }) {
          const [busy, setBusy] = useState(false);
          const [error, setError] = useState('');
          const run = () => {
            setBusy(true); setError('');
            api('/undo', { change_id: changeId }).then(() => { undone.set({ ...undone.get(), [changeId]: true }); if (onDone) onDone(); },
              (e) => { setError(e.message); setBusy(false); });
          };
          return h(React.Fragment, null,
            error ? h('span', { className: 'rgbsd-err', style: { fontSize: 12 } }, error) : null,
            h('button', { type: 'button', className: 'rgbsd-btn', disabled: busy, onClick: run }, busy ? t('card.undoing') : t('card.undo')));
        }

        // ---------- 对话里的结果卡 ----------
        function Receipt({ m, t }) {
          const gone = !!useStore(undone)[m.change_id];
          useEffect(loadUndone, []);
          const struck = gone ? 'rgbsd-struck' : '';
          const title = m.action && zh[`act.${m.action}`] ? t(`act.${m.action}`) : (text(m.title) || t('card.saved'));
          const changes = arr(m.changes);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-row' },
              h('span', { className: gone ? 'rgbsd-ter' : 'rgbsd-ok', style: { fontWeight: 600 } }, gone ? t('card.undone') : title),
              h('span', { className: `rgbsd-name rgbsd-wrap ${struck}` }, text(m.customer)),
              m.project ? h('span', { className: `rgbsd-sec rgbsd-wrap ${struck}` }, `› ${text(m.project)}`) : null,
              h('span', { className: 'rgbsd-grow' }),
              h(OpenLink, { url: m.url, t })),
            m.note ? h('div', { className: `rgbsd-wrap ${struck}`, style: { marginTop: 6, whiteSpace: 'pre-wrap' } }, text(m.note)) : null,
            changes.length ? h('div', { className: struck, style: { marginTop: 6 } }, changes.map((c, i) => h('div', { key: i, className: 'rgbsd-kv' },
              h('span', null, text(c.label)),
              h('span', { className: 'rgbsd-wrap rgbsd-num' },
                c.from && c.from !== '—' ? h('span', { className: 'rgbsd-ter' }, `${text(c.from)} → `) : null,
                text(c.to))))) : null,
            // 版式约定(用户 12-17 卡片统一): 「在 CRM 打开」在标题行右侧, 按钮都在卡片底部一行、靠右
            gone && !m.contacted_at && !m.next_follow_at ? null : h('div', { className: 'rgbsd-cardfoot' },
              m.contacted_at ? h('span', { className: 'rgbsd-ter rgbsd-num' }, day(m.contacted_at)) : null,
              m.next_follow_at ? h('span', { className: 'rgbsd-ter rgbsd-num' }, t('card.next', { date: day(m.next_follow_at) })) : null,
              h('span', { className: 'rgbsd-grow' }),
              gone ? null : m.undoable === false ? h('span', { className: 'rgbsd-ter' }, t('card.noUndo')) : h(UndoButton, { changeId: m.change_id, t })));
        }

        function FollowUpsCard({ m, t, inputActions }) {
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' }, h('span', { className: 'rgbsd-title' }, t(arr(m.items).some((x) => x.state !== 'due') ? 'card.followupsAll' : 'card.followups', { total: m.total }))),
            arr(m.items).length
              ? h(FollowRows, { items: arr(m.items), onPick: (x) => say(inputActions, sayT(t, 'row.ask', { customer: x.customer, project: x.project, id: x.project_id })) })
              : h('div', { className: 'rgbsd-ter' }, t('today.dueEmpty')),
            h(Truncated, { shown: arr(m.items).length, total: m.total, t }));
        }

        function CustomerCard({ m, t, inputActions }) {
          const projects = arr(m.open_projects);
          const shown = projects.slice(0, 5);
          const contact = m.contact || {};
          // 迁移 081: 地址一栏 + 多位联系人(主联系人在前); 旧版 CRM 没有 contacts 时退回原来的一行
          const people = Array.isArray(m.contacts) ? m.contacts : null;
          const contactLine = [contact.name, text(contact.emails).split(',').slice(0, 2).join(', '), contact.phone].filter(Boolean).join(' · ');
          const info = (label, value, empty) => h('div', { className: 'rgbsd-row rgbsd-sec', style: { fontSize: 12, alignItems: 'baseline', flexWrap: 'nowrap' } },
            h('span', { className: 'rgbsd-ter', style: { flex: 'none', width: 56 } }, label), h('span', { className: value ? 'rgbsd-wrap' : 'rgbsd-ter rgbsd-wrap', style: { minWidth: 0 } }, value || empty));
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title rgbsd-wrap' }, m.name),
              h('span', { className: levelClass(m.level) }, t('card.level', { level: m.level })),
              h('span', { className: 'rgbsd-sec', style: { fontSize: 12 } }, [m.region, m.country, m.owner].filter(Boolean).join(' · ')),
              h('span', { className: 'rgbsd-grow' }),
              h(OpenLink, { url: m.url, t })),
            people ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 2 } },
              info(t('card.address'), text(m.address), t('card.noAddress')),
              people.length ? people.slice(0, 3).map((x, i) => h('div', { key: x.contact_id || i, className: 'rgbsd-row rgbsd-sec', style: { fontSize: 12, alignItems: 'baseline', flexWrap: 'nowrap' } },
                h('span', { className: 'rgbsd-ter', style: { flex: 'none', width: 56 } }, i === 0 ? t('card.contact') : ''),
                h('span', { className: 'rgbsd-wrap', style: { minWidth: 0 } },
                  h('span', { className: 'rgbsd-name' }, text(x.name) || t('card.noName')),
                  x.primary && people.length > 1 ? h('span', { className: 'rgbsd-badge rgbsd-t-c', style: { marginLeft: 6 } }, t('card.primary')) : null,
                  h('span', { className: 'rgbsd-ter' }, [text(x.title), text(x.email), text(x.phone)].filter(Boolean).map((v) => ` · ${v}`).join('')))))
                : info(t('card.contact'), '', t('card.noContact')),
              people.length > 3 ? info('', '', t('card.contactsMore', { n: people.length - 3 })) : null,
              info(t('card.custMail'), text(contact.emails).split(',').filter(Boolean).slice(0, 3).join(', ') + (text(contact.emails).split(',').filter(Boolean).length > 3 ? ' …' : ''), '—'))
              : h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12 } }, `${t('card.contact')}：${contactLine || t('card.noContact')}`),
            h('div', { className: 'rgbsd-label' }, t('card.projects')),
            shown.length ? h('div', null, shown.map((p) => h('div', { key: p.project_id, className: 'rgbsd-static' },
              h('div', { className: 'rgbsd-row' },
                h('span', { className: statusClass(p.status) }, p.status),
                h('span', { className: levelClass(p.priority) }, p.priority),
                h('span', { className: 'rgbsd-wrap rgbsd-grow', style: { flexBasis: 160 } }, p.project),
                p.expected_amount ? h('span', { className: 'rgbsd-num rgbsd-sec', style: { fontSize: 12 } }, `${text(p.currency)} ${Number(p.expected_amount).toLocaleString('en-US')}`) : null),
              h('div', { className: 'rgbsd-row rgbsd-ter rgbsd-num', style: { fontSize: 12, marginTop: 2 } },
                p.days_since != null ? h('span', null, t('card.days', { n: p.days_since })) : null,
                p.next_follow_at ? h('span', null, t('card.scheduled', { date: day(p.next_follow_at) })) : null,
                p.paused ? h('span', null, t('card.paused')) : null,
                p.win_prob != null ? h('span', null, `${p.win_prob}%`) : null))))
              : h('div', { className: 'rgbsd-ter' }, t('card.noProjects')),
            projects.length > shown.length ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 4 } }, t('card.projectsMore', { shown: shown.length, total: m.open_total || projects.length })) : null,
            h('div', { className: 'rgbsd-label' }, t('card.recent')),
            arr(m.recent).length ? h('div', null, arr(m.recent).slice(0, 3).map((e, i) => h('div', { key: i, className: 'rgbsd-static' },
              h('div', { className: 'rgbsd-row', style: { alignItems: 'baseline' } },
                h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12, flex: 'none' } }, day(e.at)),
                h('span', { className: 'rgbsd-sec', style: { fontSize: 12, flex: 'none' } }, e.type === 'email' ? t(e.direction === '发出' ? 'ev.email.out' : 'ev.email.in') : t(e.type === 'followup' ? 'ev.followup' : 'ev.annotation')),
                h('span', { className: 'rgbsd-wrap rgbsd-grow rgbsd-clamp', style: { flexBasis: 200 } }, text(e.text))),
              e.ai_summary ? h('div', { className: 'rgbsd-ter rgbsd-wrap rgbsd-clamp', style: { fontSize: 12, marginTop: 2 } }, `${t('ev.summary')}：${e.ai_summary}`) : null,
              e.type === 'email' && e.email_id ? h('div', { className: 'rgbsd-acts' }, h(ViewMail, { x: e, t, inputActions, subject: e.text })) : null)))
              : h('div', { className: 'rgbsd-ter' }, t('card.noRecent')));
        }

        function ChooseCard({ m, t, inputActions }) {
          if (m.need === 'confirm') {
            return h('div', { className: 'rgbsd rgbsd-card' },
              h('div', { className: 'rgbsd-title rgbsd-wrap', style: { marginBottom: 6 } }, text(m.message)),
              h(Paged, null, arr(m.candidates).map((c, i) => h('div', { key: i, className: 'rgbsd-static' },
                h('div', { className: 'rgbsd-row' },
                  h('span', { className: 'rgbsd-name rgbsd-wrap' }, text(c.name)),
                  h('span', { className: 'rgbsd-sec', style: { fontSize: 12 } }, [c.region, c.owner].filter(Boolean).join(' · '))),
                h('div', { className: 'rgbsd-warn rgbsd-wrap', style: { fontSize: 12, marginTop: 2 } }, arr(c.reasons).join('、'))))),
              h('div', { className: 'rgbsd-acts' },
                h('button', { type: 'button', className: 'rgbsd-btn', onClick: () => say(inputActions, sayT(t, 'choose.confirm')) }, t('choose.confirm')),
                h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: () => say(inputActions, sayT(t, 'choose.cancel')) }, t('choose.cancel'))));
          }
          if (m.need === 'model') {
            return h('div', { className: 'rgbsd rgbsd-card' },
              h('div', { className: 'rgbsd-title rgbsd-wrap', style: { marginBottom: 6 } }, text(m.message)),
              h(Paged, { className: 'rgbsd-list' }, arr(m.candidates).map((c) => h('button', {
                key: c.model, type: 'button', className: 'rgbsd-item', onClick: () => say(inputActions, sayT(t, 'choose.model', { model: c.model })),
              }, h('div', { className: 'rgbsd-row' },
                h('span', { className: 'rgbsd-name rgbsd-wrap' }, text(c.model)),
                h('span', { className: 'rgbsd-sec rgbsd-wrap rgbsd-grow', style: { fontSize: 12, flexBasis: 160 } }, text(c.version || c.name)))))));
          }
          if (m.need === 'followup' || m.need === 'person') {
            const fu = m.need === 'followup';
            return h('div', { className: 'rgbsd rgbsd-card' },
              h('div', { className: 'rgbsd-title rgbsd-wrap', style: { marginBottom: 6 } }, text(m.message)),
              h(Paged, { className: 'rgbsd-list' }, arr(m.candidates).map((c, i) => h('button', {
                key: i, type: 'button', className: 'rgbsd-item',
                onClick: () => say(inputActions, fu ? sayT(t, 'choose.followup', { date: text(c.date), id: c.event_id }) : sayT(t, 'choose.person', { name: text(c.name) })),
              }, fu
                ? h('div', { className: 'rgbsd-row', style: { alignItems: 'baseline' } },
                  h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12, flex: 'none' } }, text(c.date)),
                  h('span', { className: 'rgbsd-wrap rgbsd-grow rgbsd-clamp', style: { flexBasis: 200 } }, text(c.note)))
                : h('div', { className: 'rgbsd-row' }, h('span', { className: 'rgbsd-name rgbsd-wrap' }, text(c.name)))))));
          }
          if (m.need === 'lead') {
            return h('div', { className: 'rgbsd rgbsd-card' },
              h('div', { className: 'rgbsd-title rgbsd-wrap', style: { marginBottom: 6 } }, text(m.message)),
              h(Paged, { className: 'rgbsd-list' }, arr(m.candidates).map((c) => h('button', {
                key: c.lead_id, type: 'button', className: 'rgbsd-item', onClick: () => say(inputActions, sayT(t, 'radar.view', { name: c.name, id: c.lead_id })),
              }, h('div', { className: 'rgbsd-row' },
                h('span', { className: 'rgbsd-name rgbsd-wrap rgbsd-grow', style: { flexBasis: 140 } }, text(c.name)),
                h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, [text(c.country), text(c.tab_label)].filter(Boolean).join(' · ')))))));
          }
          const isCustomer = m.need === 'customer';
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-title rgbsd-wrap', style: { marginBottom: 6 } }, text(m.message)),
            h(Paged, { className: 'rgbsd-list' }, arr(m.candidates).map((c) => h('button', {
              key: isCustomer ? c.customer_id : c.project_id, type: 'button', className: 'rgbsd-item',
              onClick: () => say(inputActions, isCustomer ? sayT(t, 'choose.customer', { name: c.name, id: c.customer_id }) : sayT(t, 'choose.project', { project: c.project, id: c.project_id })),
            }, isCustomer
              ? h('div', { className: 'rgbsd-row' },
                h('span', { className: levelClass(c.level) }, c.level),
                h('span', { className: 'rgbsd-name rgbsd-wrap' }, c.name),
                h('span', { className: 'rgbsd-sec', style: { fontSize: 12 } }, [c.region, c.country, c.owner].filter(Boolean).join(' · ')))
              : h('div', { className: 'rgbsd-row' },
                c.priority ? h('span', { className: levelClass(c.priority) }, c.priority) : null,
                h('span', { className: 'rgbsd-wrap rgbsd-grow', style: { flexBasis: 160 } }, c.project, c.detail ? h('span', { className: 'rgbsd-ter', style: { fontSize: 12, marginLeft: 6 } }, c.detail) : null),
                c.days_since != null ? h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12 } }, t('card.days', { n: c.days_since })) : null)))));
        }

        // ---------- 价格 / 报价单 / PI(第三批; 版式从简, 工具做完后统一重排) ----------
        const usd = (v) => (v == null ? '' : `$${Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 })}`);

        function CustomersCard({ m, t, inputActions }) {
          const items = arr(m.items);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' }, h('span', { className: 'rgbsd-title' }, t('cust.title', { total: m.total || 0 }))),
            h(Paged, { className: 'rgbsd-list', size: 8 }, items.map((c) => h('button', {
              key: c.customer_id, type: 'button', className: 'rgbsd-item', onClick: () => say(inputActions, sayT(t, 'cust.view', { name: c.name, id: c.customer_id })),
            }, h('div', { className: 'rgbsd-row' },
              h('span', { className: levelClass(c.level) }, c.level),
              h('span', { className: 'rgbsd-name rgbsd-wrap rgbsd-grow', style: { flexBasis: 140 } }, text(c.name)),
              h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, text(c.country || c.region)),
              c.open_projects ? h('span', { className: 'rgbsd-sec rgbsd-num', style: { fontSize: 12, whiteSpace: 'nowrap' } }, t('cust.open', { n: c.open_projects })) : null)))),
            m.total > items.length ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 6 } }, t('cust.more', { n: items.length })) : null);
        }

        function PricesCard({ m, t }) {
          const models = arr(m.models), options = arr(m.options), accessories = arr(m.accessories), series = arr(m.series);
          const none = !models.length && !options.length && !accessories.length;
          const row = (key, name, sub, price, unit) => h('div', { key, className: 'rgbsd-static' }, h('div', { className: 'rgbsd-row' },
            h('span', { className: 'rgbsd-name rgbsd-wrap' }, name),
            h('span', { className: 'rgbsd-sec rgbsd-wrap rgbsd-grow', style: { fontSize: 12, flexBasis: 140 } }, sub),
            price == null ? h('span', { className: 'rgbsd-warn', style: { fontSize: 12, whiteSpace: 'nowrap' } }, t('price.ask'))
              : h('span', { className: 'rgbsd-num', style: { whiteSpace: 'nowrap', fontWeight: 600 } }, usd(price), h('span', { className: 'rgbsd-ter', style: { fontSize: 12, fontWeight: 400 } }, text(unit)))));
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title rgbsd-wrap' }, none ? t('price.none') : t('price.title', { q: text(m.q) })),
              h('span', { className: 'rgbsd-grow' }), h(OpenLink, { url: m.url, t })),
            h(Paged, { size: 8 }, [...models.map((x) => row(`m${x.model}`, text(x.model), [`${text(x.family)} P${x.pitch}`, text(x.version)].filter(Boolean).join(' · '), x.price_usd, x.unit)),
            ...options.map((x, i) => row(`o${i}`, text(x.name), t('price.option'), x.price_usd, '')),
            ...accessories.map((x, i) => row(`a${i}`, [text(x.vendor), text(x.model)].filter(Boolean).join(' '), [t('price.accessory'), text(x.category), text(x.spec)].filter(Boolean).join(' · '), x.price_usd, x.unit ? `/${text(x.unit)}` : ''))]),
            none && series.length ? h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12, marginTop: 4 } }, `${t('price.series')}：${series.map((x) => x.family).join('、')}`) : null,
            m.total > models.length ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 6 } }, t('price.more', { total: m.total, n: models.length })) : null,
            m.note ? h('div', { className: 'rgbsd-ter rgbsd-wrap', style: { fontSize: 12, marginTop: 6 } }, text(m.note)) : null);
        }

        function DocsCard({ m, t, inputActions }) {
          const isPi = m.type === 'pi';
          const items = arr(m.items);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title' }, t(isPi ? 'doc.pis' : 'doc.quotes', { total: m.total || 0 })),
              h('span', { className: 'rgbsd-grow' }), h(OpenLink, { url: m.url, t })),
            items.length ? h(Paged, { className: 'rgbsd-list' }, items.map((x) => {
              const no = isPi ? x.pi_no : x.quote_no;
              return h('button', { key: no, type: 'button', className: 'rgbsd-item', onClick: () => say(inputActions, sayT(t, 'doc.view', { no })) },
                h('div', { className: 'rgbsd-row' },
                  h('span', { className: 'rgbsd-name rgbsd-wrap' }, text(x.customer)),
                  h('span', { className: 'rgbsd-sec rgbsd-num', style: { fontSize: 12 } }, text(no)),
                  h('span', { className: 'rgbsd-grow' }),
                  h('span', { className: 'rgbsd-num', style: { fontWeight: 600, whiteSpace: 'nowrap' } }, usd(x.total_usd))),
                h('div', { className: 'rgbsd-row rgbsd-ter', style: { fontSize: 12, marginTop: 2 } },
                  h('span', { className: 'rgbsd-wrap rgbsd-grow', style: { flexBasis: 140 } }, isPi ? text(x.pay_term) : text(x.title)),
                  x.below_guide ? h('span', { className: 'rgbsd-warn' }, t('doc.below')) : null,
                  x.has_placeholder ? h('span', { className: 'rgbsd-warn' }, t('doc.placeholder')) : null,
                  h('span', null, [text(x.status_label), text(x.approval_label)].filter(Boolean).join(' · ')),
                  h('span', { className: 'rgbsd-num' }, day(x.created_at))));
            })) : h('div', { className: 'rgbsd-sec' }, t('doc.none')));
        }

        function DocCard({ m, t, inputActions }) {
          const isPi = m.doc === 'pi';
          const gone = !!useStore(undone)[m.change_id];
          useEffect(loadUndone, []);
          const struck = gone ? 'rgbsd-struck' : '';
          const kv = (label, value) => (value ? h('div', { className: 'rgbsd-kv' }, h('span', null, label), h('span', { className: 'rgbsd-wrap rgbsd-num' }, value)) : null);
          const lines = arr(m.lines).filter((l) => l.amount || l.ask);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-row' },
              m.change_id ? h('span', { className: gone ? 'rgbsd-ter' : 'rgbsd-ok', style: { fontWeight: 600 } }, gone ? t('card.undone') : t(`act.${m.action}`)) : h('span', { className: 'rgbsd-sec' }, t(isPi ? 'doc.pi' : 'doc.quote')),
              h('span', { className: `rgbsd-name rgbsd-num ${struck}` }, text(isPi ? m.pi_no : m.quote_no)),
              h('span', { className: `rgbsd-sec rgbsd-wrap ${struck}` }, text(m.customer)),
              h('span', { className: 'rgbsd-grow' }),
              h(OpenLink, { url: m.url, t })),
            h('div', { className: struck, style: { marginTop: 6 } },
              arr(m.screens).map((x, i) => h('div', { key: i, className: 'rgbsd-wrap', style: { marginBottom: 2 } },
                h('span', { style: { fontWeight: 600 } }, text(x.model)),
                h('span', { className: 'rgbsd-sec rgbsd-num' }, ` ${x.columns || ''}×${x.rows || ''} · ${x.width_mm}×${x.height_mm} mm · ${x.area_sqm}㎡${x.resolution ? ` · ${x.resolution}` : ''}${x.sets > 1 ? ` · ${t('doc.sets', { n: x.sets })}` : ''}`))),
              lines.length ? h(Paged, { style: { marginTop: 6 }, size: 8 }, lines.map((l, i) => h('div', { key: i, className: 'rgbsd-dline' },
                h('span', { className: 'rgbsd-sec' }, text(l.label), l.below ? h('span', { className: 'rgbsd-warn', style: { fontSize: 12, marginLeft: 6 } }, t('doc.below')) : null),
                h('span', { className: 'rgbsd-num' }, l.ask ? h('span', { className: 'rgbsd-warn' }, t('price.ask')) : usd(l.amount))))) : null,
              h('div', { className: 'rgbsd-dline rgbsd-dtotal' }, h('span', null, t('doc.total')), h('span', { className: 'rgbsd-num' }, usd(m.total_usd))),
              h('div', { style: { marginTop: 6 } },
                kv(t('doc.discount'), m.discount_usd ? `${usd(m.discount_usd)}${m.discount_note ? ` · ${text(m.discount_note)}` : ''}` : ''),
                kv(t('doc.status'), [text(m.status_label), text(m.approval_label)].filter(Boolean).join(' · ')),
                kv(t('doc.terms'), text(m.price_term)),
                isPi ? kv(t('doc.pay'), text(m.pay_term)) : kv(t('doc.valid'), text(m.valid_until)),
                isPi ? kv(t('doc.deposit'), m.deposit_pct != null ? `${m.deposit_pct}%` : '') : null,
                isPi ? kv(t('doc.bank'), text(m.bank)) : null,
                isPi ? kv(t('doc.from'), text(m.quote_no)) : kv(t('doc.pisOf'), arr(m.pis).map((p) => p.pi_no).join('、')))),
            arr(m.notes).length ? h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12, marginTop: 6 } }, arr(m.notes).join('；')) : null,
            m.next ? h('div', { className: `${m.approval === 'pending' || m.has_placeholder ? 'rgbsd-warn' : 'rgbsd-sec'} rgbsd-wrap`, style: { fontSize: 12, marginTop: 6 } }, text(m.next)) : null,
            gone ? null : h('div', { className: 'rgbsd-cardfoot' }, h('span', { className: 'rgbsd-grow' }),
              m.change_id && m.undoable === false ? h('span', { className: 'rgbsd-ter' }, t('card.noUndo')) : null,
              h(PdfButton, { m, t, inputActions }),
              m.change_id && m.undoable !== false ? h(UndoButton, { changeId: m.change_id, t }) : null));
        }

        // ---------- 单据文件(PDF 由 CRM 生成, 存在本机「下载/RGBs 单据」) ----------
        function FileCard({ m, t }) {
          const [note, setNote] = useState('');
          const open = (reveal) => { setNote(''); api('/file/open', { path: m.path, reveal }).then(() => {}, (e) => setNote(e.message)); };
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-row' },
              h('span', { className: 'rgbsd-ok', style: { fontWeight: 600 } }, t(/\.xlsx$/i.test(text(m.file)) ? 'file.saved.xlsx' : 'file.saved')),
              h('span', { className: 'rgbsd-name rgbsd-wrap' }, text(m.file)),
              h('span', { className: 'rgbsd-grow' }),
              h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12 } }, `${m.size_kb || ''} KB`)),
            h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12, marginTop: 4 } }, [text(m.status), t('file.where')].filter(Boolean).join(' · ')),
            note ? h('div', { className: 'rgbsd-warn rgbsd-wrap', style: { fontSize: 12, marginTop: 4 } }, note) : null,
            h('div', { className: 'rgbsd-cardfoot' },
              h('span', { className: 'rgbsd-grow' }),
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: () => open(true) }, t('file.reveal')),
              h('button', { type: 'button', className: 'rgbsd-btn', onClick: () => open(false) }, t('file.open'))));
        }
        /** 单据卡上的「导出 PDF」: 替用户说一句, 由助理取文件, 文件卡出现在对话里(不再自动打开文件)。 */
        function PdfButton({ m, t, inputActions }) {
          const isPi = m.doc === 'pi';
          const no = text(isPi ? m.pi_no : m.quote_no);
          return h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: () => say(inputActions, sayT(t, isPi ? 'file.pdf.say.pi' : 'file.pdf.say', { no })) }, t('file.pdf'));
        }

        // ---------- 报价选项卡(§7.198): 选项由业务员定, 每改一项向 CRM 重新算价, 按「生成报价」才建单 ----------
        const QF_DONE_KEY = 'rgbsd.quoteForms';
        const qfDone = () => { try { return JSON.parse(localStorage.getItem(QF_DONE_KEY) || '{}') || {}; } catch (e) { return {}; } };
        const qfMark = (id, v) => { try { const all = qfDone(); all[id] = v; const keys = Object.keys(all); if (keys.length > 60) delete all[keys[0]]; localStorage.setItem(QF_DONE_KEY, JSON.stringify(all)); } catch (e) { /* 存不了就只在本次显示 */ } };
        const Seg = ({ value, options, onPick }) => h('div', { className: 'rgbsd-seg' }, options.map((o) => h('button', {
          key: String(o.value), type: 'button', disabled: !!o.off, title: o.off || undefined,
          className: `rgbsd-seg-b ${value === o.value ? 'rgbsd-seg-on' : ''}`, onClick: () => { if (value !== o.value) onPick(o.value); },
        }, o.label)));
        /** 数字框: 失焦或回车才提交, 免得每敲一个字就重新算价。 */
        function NumBox({ value, placeholder, onCommit, width, min, max, suffix }) {
          const [raw, setRaw] = useState(value == null ? '' : String(value));
          useEffect(() => { setRaw(value == null ? '' : String(value)); }, [value]);
          const commit = () => {
            const t0 = raw.trim();
            if (t0 === '') { if (value != null) onCommit(null); return; }
            let n = Number(t0);
            if (!Number.isFinite(n)) { setRaw(value == null ? '' : String(value)); return; }
            if (min != null) n = Math.max(min, n);
            if (max != null) n = Math.min(max, n);
            if (n !== value) onCommit(n); else setRaw(String(n));
          };
          return h('span', { className: 'rgbsd-row', style: { gap: 4, flexWrap: 'nowrap' } },
            h('input', { className: 'rgbsd-in rgbsd-num', style: { width: width || 64 }, inputMode: 'decimal', value: raw, placeholder: placeholder == null ? '' : String(placeholder), onChange: (e) => setRaw(e.target.value), onBlur: commit, onKeyDown: (e) => { if (e.key === 'Enter') e.target.blur(); } }),
            suffix ? h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, suffix) : null);
        }
        function TextBox({ value, placeholder, onCommit }) {
          const [raw, setRaw] = useState(value || '');
          useEffect(() => { setRaw(value || ''); }, [value]);
          return h('input', { className: 'rgbsd-in', style: { width: '100%', maxWidth: 260 }, value: raw, placeholder, onChange: (e) => setRaw(e.target.value), onBlur: () => { if (raw.trim() !== (value || '')) onCommit(raw.trim()); }, onKeyDown: (e) => { if (e.key === 'Enter') e.target.blur(); } });
        }
        const QRow = ({ label, hint, children }) => h('div', { className: 'rgbsd-qrow' },
          h('div', { className: 'rgbsd-qlabel' }, label),
          h('div', { className: 'rgbsd-qctl' }, children, hint ? h('div', { className: 'rgbsd-ter rgbsd-wrap', style: { fontSize: 12, marginTop: 2 } }, hint) : null));

        function QuoteScreenOptions({ x, t, set, pw }) {
          const c = x.choices, b = x.body;
          const moreCount = (b.mode && b.mode !== 'full' ? 1 : 0) + (b.card ? 1 : 0) + (b.cuts > 0 ? 1 : 0) + arr(b.options).length + (b.loose_modules > 0 ? 1 : 0) + (b.warranty ? 1 : 0) + (b.power ? 1 : 0);
          // 「更多」里已经有选中的(助理按用户说的填过), 一开始就展开, 免得看不到
          const [more, setMore] = useState(moreCount > 0);
          const ctrlById = {};
          arr(c.controller.list).forEach((a) => { ctrlById[a.id] = a; });
          const vendors = [...new Set(arr(c.controller.list).map((a) => a.vendor))];
          const picked = arr(b.controllers);
          const hasMore = c.layout.half_ok || (c.card && !c.card.fixed && arr(c.card.list).length) || (c.cut && c.cut.support) || arr(c.options).length || c.loose_module_usd != null || c.warranty_std != null || !!pw;
          const free = c.spare.free_sent || c.spare.free || {}; // free_sent = 实际送的(网页上改少过的按改后的数, CRM 12-29 起有); 旧 CRM 只有规则值 free
          const fmg = c.spare.free_merge || null; // 免费备品合并算(CRM 12-29): 有值 = 这套屏已合并, lead 那套列全组合计
          const freeText = [free.module != null ? t('qf.free.module', { n: free.module }) : '', free.psu != null ? t('qf.free.psu', { n: free.psu }) : '', free.card != null ? t('qf.free.card', { n: free.card }) : '', free.hub != null ? t('qf.free.hub', { n: free.hub }) : ''].filter(Boolean).join(' · ');
          return h('div', { className: 'rgbsd-qscreen' },
            h('div', { className: 'rgbsd-row', style: { alignItems: 'baseline' } },
              h('span', { className: 'rgbsd-name rgbsd-wrap' }, text(x.model)),
              h('span', { className: 'rgbsd-sec rgbsd-wrap rgbsd-num rgbsd-grow', style: { fontSize: 12, flexBasis: 160 } }, c.layout.fixed ? text(x.name) : `${x.columns}×${x.rows} · ${x.width_mm}×${x.height_mm} mm · ${x.area_sqm}㎡${x.resolution ? ` · ${x.resolution}` : ''}${x.sets > 1 ? ` · ${t('doc.sets', { n: x.sets })}` : ''}`),
              h('span', { className: 'rgbsd-num', style: { fontWeight: 600, whiteSpace: 'nowrap' } }, usd(x.subtotal_usd))),
            // 控制器
            h(QRow, { label: t('qf.ctrl'), hint: c.controller.included ? null : (picked.length ? null : t('qf.ctrl.none')) },
              c.controller.included ? h('span', { className: 'rgbsd-sec rgbsd-wrap' }, t('qf.ctrl.included', { d: text(c.controller.included_desc) }))
                : h('div', null,
                  picked.map((k) => { const a = ctrlById[k.id] || {}; return h('div', { key: k.id, className: 'rgbsd-row', style: { marginBottom: 4 } },
                    h('span', { className: 'rgbsd-wrap rgbsd-grow', style: { flexBasis: 120 } }, text(a.model || k.id), h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12 } }, a.price_usd != null ? ` ${usd(a.price_usd)}` : ` ${t('price.ask')}`)),
                    h(NumBox, { value: k.qty, min: 1, max: 99, width: 48, suffix: t('qf.perSet'), onCommit: (n) => set({ controllers: picked.map((z) => (z.id === k.id ? { id: z.id, qty: n || 1 } : z)) }) }),
                    h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: () => set({ controllers: picked.filter((z) => z.id !== k.id) }) }, t('qf.remove'))); }),
                  h('select', { className: 'rgbsd-in', style: { width: '100%', maxWidth: 320 }, value: '', onChange: (e) => { const id = Number(e.target.value); if (id && !picked.some((z) => z.id === id)) set({ controllers: [...picked, { id, qty: 1 }] }); } },
                    h('option', { value: '' }, t('qf.ctrl.add', { n: arr(c.controller.list).length })),
                    vendors.map((v) => h('optgroup', { key: v, label: v }, arr(c.controller.list).filter((a) => a.vendor === v).map((a) => h('option', { key: a.id, value: a.id, disabled: picked.some((z) => z.id === a.id) }, `${a.model}${a.spec ? ` · ${a.spec}` : ''} · ${a.price_usd != null ? usd(a.price_usd) : t('price.ask')}`))))))),
            // 包装
            h(QRow, { label: t('qf.pack'), hint: b.packing !== 'flight_case' ? null : !c.packing.flight_case_usd && !arr(x.lines).some((l) => l.kind === 'packing' && l.edited) ? t('qf.pack.manual') : c.packing.units_per_case > 1 ? t('qf.pack.per', { n: c.packing.units_per_case }) : null },
              h('div', { className: 'rgbsd-row' },
                h(Seg, { value: b.packing, onPick: (v) => set({ packing: v }), options: [{ value: 'crate', label: t('qf.pack.crate') }, { value: 'flight_case', label: `${t('qf.pack.case')}${c.packing.flight_case_usd ? ` ${usd(c.packing.flight_case_usd)}` : ''}` }] }),
                b.packing === 'flight_case' && c.packing.units_per_case <= 1 ? h(NumBox, { value: b.packing_qty, min: 1, max: 999, width: 48, suffix: t('qf.perSetUnit'), onCommit: (n) => set({ packing_qty: n || 1 }) }) : null)),
            // 备份
            c.backup ? h(QRow, { label: t('qf.backup'), hint: (arr(c.backup).find((z) => z.off) || {}).off ? t('qf.backup.off') : null },
              h(Seg, { value: b.backup, onPick: (v) => set({ backup: v }), options: arr(c.backup) })) : null,
            // 包边 / 背架 / 安装方式
            c.edge || c.frame ? h(QRow, { label: t('qf.fit'), hint: c.frame && c.frame.off && b.frame ? `${text(c.frame.off)}${t('qf.frame.offTail')}` : null },
              h('div', { className: 'rgbsd-row', style: { gap: 14 } },
                c.edge ? h('label', { className: 'rgbsd-check' }, h('input', { type: 'checkbox', checked: !!b.edge, onChange: (e) => set({ edge: e.target.checked }) }), h('span', null, t('qf.edge')),
                  h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12 } }, [c.edge.per_m_usd != null ? `${usd(c.edge.per_m_usd)}/m` : '', c.edge.meters ? `${c.edge.meters} m` : ''].filter(Boolean).join(' · '))) : null,
                c.frame ? h('label', { className: 'rgbsd-check' }, h('input', { type: 'checkbox', checked: !!b.frame, onChange: (e) => set({ frame: e.target.checked }) }), h('span', null, t('qf.frame', { s: text(c.frame.series) }))) : null)) : null,
            arr(c.layout.installations).length ? h(QRow, { label: t('qf.install') },
              h('select', { className: 'rgbsd-in', style: { maxWidth: 260, width: '100%' }, value: b.installation || '', onChange: (e) => set({ installation: e.target.value }) },
                arr(c.layout.installations).includes(b.installation) ? null : h('option', { value: b.installation || '' }, t('qf.install.tbc')),
                arr(c.layout.installations).map((n) => h('option', { key: n, value: n }, n)))) : null,
            // 收费备品
            h(QRow, { label: t('qf.spare'), hint: fmg && !fmg.lead ? t('qf.free.follower', { n: fmg.lead_screen }) : freeText ? (fmg ? t('qf.free.merged', { n: fmg.sets, s: freeText }) : t(x.sets > 1 ? 'qf.free.perSet' : 'qf.free', { s: freeText })) : null },
              h('div', { className: 'rgbsd-row', style: { gap: 12 } }, arr(c.spare.items).map((it) => {
                // 每项二选一: 按比例, 或按每套个数。切到「个数」先放 1, 切回「比例」把个数清掉
                const byQty = b.spare[it.qty_key] != null;
                return h('span', { key: it.key, className: 'rgbsd-row', style: { gap: 4, flexWrap: 'nowrap' } },
                  h('span', { className: 'rgbsd-sec', style: { fontSize: 12 } }, text(it.label)),
                  byQty ? h(NumBox, { value: b.spare[it.qty_key], min: 0, max: 99999, width: 52, onCommit: (n) => set({ spare: { ...b.spare, [it.qty_key]: n == null ? 0 : Math.round(n) } }) })
                    : h(NumBox, { value: b.spare[it.key], placeholder: c.spare.default_pct, min: 0, max: 100, width: 48, onCommit: (n) => set({ spare: { ...b.spare, [it.key]: n } }) }),
                  h('select', { className: 'rgbsd-in', style: { width: 'auto', paddingRight: 2 }, value: byQty ? 'qty' : 'pct', 'aria-label': t('qf.spare.mode'), onChange: (e) => set({ spare: { ...b.spare, [it.qty_key]: e.target.value === 'qty' ? 1 : null } }) },
                    h('option', { value: 'pct' }, '%'), h('option', { value: 'qty' }, t('qf.spare.qty', { u: text(it.unit) }))));
              }))),
            // 额外配件 / 自定义行: 这里能改数量、单价和移除; 要加新的直接跟助理说(配件有几百种, 不在卡片上列)
            arr(x.accessories).length ? h(QRow, { label: t('qf.acc') },
              h('div', null, arr(x.accessories).map((k) => h('div', { key: k.id, className: 'rgbsd-row', style: { marginBottom: 4 } },
                h('span', { className: 'rgbsd-wrap rgbsd-grow', style: { flexBasis: 120 } }, text(k.model), h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12 } }, k.price_usd != null ? ` ${usd(k.price_usd)}` : ` ${t('price.ask')}`)),
                h(NumBox, { value: k.qty, min: 1, max: 99999, width: 48, suffix: t('qf.perSetUnit'), onCommit: (n) => set({ accessories: arr(b.accessories).map((z) => (z.id === k.id ? { id: z.id, qty: n || 1 } : z)) }) }),
                h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: () => set({ accessories: arr(b.accessories).filter((z) => z.id !== k.id) }) }, t('qf.remove')))))) : null,
            arr(b.custom).length ? h(QRow, { label: t('qf.custom') },
              h('div', null, arr(b.custom).map((k, i) => h('div', { key: i, className: 'rgbsd-row', style: { marginBottom: 4 } },
                h('span', { className: 'rgbsd-wrap rgbsd-grow', style: { flexBasis: 120 } }, text(k.description), h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12 } }, ` ${k.qty} ${text(k.unit)}`)),
                h(NumBox, { value: k.unit_price, width: 72, suffix: 'USD', onCommit: (n) => set({ custom: arr(b.custom).map((z, j) => (j === i ? { ...z, unit_price: n } : z)) }) }),
                h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: () => set({ custom: arr(b.custom).filter((_z, j) => j !== i) }) }, t('qf.remove')))))) : null,
            h('div', { className: 'rgbsd-ter rgbsd-wrap', style: { fontSize: 12, padding: '2px 0' } }, t('qf.addHint')),
            // 更多
            hasMore ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', style: { marginTop: 4, paddingLeft: 0 }, onClick: () => setMore(!more) }, `${more ? '▾' : '▸'} ${t('qf.more')}${moreCount ? ` · ${t('qf.more.n', { n: moreCount })}` : ''}`) : null,
            more && c.layout.half_ok ? h(QRow, { label: t('qf.mode') },
              h('div', { className: 'rgbsd-row' },
                h(Seg, { value: b.mode || 'full', onPick: (v) => set({ mode: v }), options: [{ value: 'full', label: t('qf.mode.full') }, { value: 'half', label: t('qf.mode.half') }, { value: 'mixed', label: t('qf.mode.mixed') }] }),
                b.mode === 'mixed' ? h(NumBox, { value: b.half_start, min: 0, max: 200, width: 44, suffix: t(c.layout.half_axis === 'columns' ? 'qf.half.left' : 'qf.half.top'), onCommit: (n) => set({ half_start: n || 0 }) }) : null,
                b.mode === 'mixed' ? h(NumBox, { value: b.half_end, min: 0, max: 200, width: 44, suffix: t(c.layout.half_axis === 'columns' ? 'qf.half.right' : 'qf.half.bottom'), onCommit: (n) => set({ half_end: n || 0 }) }) : null)) : null,
            more && c.card && !c.card.fixed && arr(c.card.list).length ? h(QRow, { label: t('qf.card') },
              h('select', { className: 'rgbsd-in', style: { maxWidth: 260, width: '100%' }, value: b.card || c.card.standard, onChange: (e) => set({ card: e.target.value === c.card.standard ? null : e.target.value }) },
                arr(c.card.list).map((k) => h('option', { key: k.model, value: k.model }, `${k.model}${k.model === c.card.standard ? t('qf.card.std') : k.diff_usd != null ? ` · +${usd(k.diff_usd)}${t('qf.card.per')}` : ` · ${t('price.ask')}`}`)))) : null,
            more && c.cut && c.cut.support ? h(QRow, { label: t('qf.cut'), hint: `${text(c.cut.support)}${c.cut.per_cut_usd != null ? ` · ${usd(c.cut.per_cut_usd)}${t('qf.cut.per')}` : ''}` },
              h(NumBox, { value: b.cuts || null, placeholder: 0, min: 0, max: 9999, width: 56, suffix: t('qf.cut.unit'), onCommit: (n) => set({ cuts: n || 0 }) })) : null,
            more && arr(c.options).length ? h(QRow, { label: t('qf.opts') },
              h('div', null, arr(c.options).map((o) => {
                const cur = arr(b.options).find((z) => z.id === o.id);
                return h('label', { key: o.id, className: 'rgbsd-check', style: { display: 'flex', marginBottom: 3, opacity: o.blocked && !cur ? 0.5 : 1 }, title: o.blocked || undefined },
                  h('input', { type: 'checkbox', checked: !!cur, disabled: !!o.blocked && !cur, onChange: (e) => set({ options: e.target.checked ? [...arr(b.options), { id: o.id, qty: null }] : arr(b.options).filter((z) => z.id !== o.id) }) }),
                  h('span', { className: 'rgbsd-wrap rgbsd-grow' }, text(o.name)),
                  h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12, whiteSpace: 'nowrap' } }, `${o.amount_usd < 0 ? '−' : '+'}${usd(Math.abs(o.amount_usd))}/${text(o.per)}`));
              }))) : null,
            more && c.loose_module_usd != null ? h(QRow, { label: t('qf.loose'), hint: `${usd(c.loose_module_usd)}${t('qf.loose.per')}` },
              h(NumBox, { value: b.loose_modules || null, placeholder: 0, min: 0, max: 99999, width: 64, suffix: t('qf.loose.unit'), onCommit: (n) => set({ loose_modules: n || 0 }) })) : null,
            more && c.warranty_std != null ? h(QRow, { label: t('qf.warranty'), hint: b.warranty && b.warranty > c.warranty_std ? t('qf.warranty.over') : null },
              h('select', { className: 'rgbsd-in', style: { width: 120 }, value: b.warranty || c.warranty_std, onChange: (e) => set({ warranty: Number(e.target.value) === c.warranty_std ? null : Number(e.target.value) }) },
                [1, 2, 3, 4, 5].map((y) => h('option', { key: y, value: y }, `${t('qf.years', { n: y })}${y === c.warranty_std ? t('qf.card.std') : ''}`)))) : null,
            // 附页走线图电制(CRM §7.213): 空 = 按客户区域; 旧版 CRM 不带 power 时这一行不出
            more && pw && arr(pw.list).length ? h(QRow, { label: t('qf.power'), hint: t('qf.power.hint') },
              h('select', { className: 'rgbsd-in', style: { width: 220 }, value: b.power || '', onChange: (e) => set({ power: e.target.value || null }) },
                [h('option', { key: 'auto', value: '' }, t('qf.power.auto', { d: text((arr(pw.list).find((z) => z.value === pw.default) || {})[t('qf.power.lbl')] || pw.default) }))]
                  .concat(arr(pw.list).map((k) => h('option', { key: k.value, value: k.value }, text(k[t('qf.power.lbl')] || k.label)))))) : null);
        }

        function QuoteFormCard({ m, t, inputActions }) {
          const [form, setForm] = useState(m);
          const [body, setBody] = useState(m.body);
          const [busy, setBusy] = useState('');
          const [error, setError] = useState('');
          const [done, setDone] = useState(() => qfDone()[m.form_id] || null);
          const [gone, setGone] = useState(false);
          const [lines, setLines] = useState(() => arr(m.screens).reduce((n, x) => n + arr(x.lines).length, 0) <= 12 || arr(m.screens).some((x) => arr(x.lines).some((l) => l.edited)));
          const seq = React.useRef(0);
          const apply = (next) => {
            setBody(next); setError(''); setBusy('price');
            const my = ++seq.current;
            api('/quote/options', next).then((r) => { if (my !== seq.current) return; setForm(r); setBody(r.body); setBusy(''); },
              (e) => { if (my !== seq.current) return; setBusy(''); setError(e.message || t('qf.err')); });
          };
          const setScreen = (i, patch) => apply({ ...body, screens: body.screens.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
          const setHead = (patch) => apply({ ...body, ...patch });
          const create = () => {
            setBusy('create'); setError('');
            api('/quote/create', body).then((r) => {
              const d = { ...r, kind: 'doc', doc: 'quote' };
              qfMark(m.form_id, { quote_no: r.quote_no, version: r.version, total_usd: r.total_usd, customer: r.customer }); setDone(d); setBusy('');
              say(inputActions, form.revise ? t('qf.done.revise.say', { no: r.quote_no, v: r.version }) : t('qf.done.say', { no: r.quote_no }));
            }, (e) => { setBusy(''); setError(e.message || t('qf.err')); });
          };
          if (done) {
            if (done.kind === 'doc') return h(DocCard, { m: done, t, inputActions });
            return h('div', { className: 'rgbsd rgbsd-card' }, h('div', { className: 'rgbsd-row' },
              h('span', { className: 'rgbsd-ok', style: { fontWeight: 600 } }, t('qf.done')),
              h('span', { className: 'rgbsd-name rgbsd-num' }, `${text(done.quote_no)}${done.version > 1 ? ` V${done.version}` : ''}`),
              h('span', { className: 'rgbsd-sec rgbsd-wrap rgbsd-grow' }, text(done.customer)),
              h('span', { className: 'rgbsd-num', style: { fontWeight: 600 } }, usd(done.total_usd)),
              h(PdfButton, { m: { doc: 'quote', quote_no: done.quote_no }, t, inputActions })));
          }
          if (gone) return h('div', { className: 'rgbsd rgbsd-card rgbsd-ter' }, t('qf.cancelled'));
          const hd = form.header, flags = form.flags || {}, rv = form.revise;
          const lineCount = arr(form.screens).reduce((n, x) => n + arr(x.lines).length, 0) + arr(form.order_lines).length;
          // 改某一行的单价: 清空 = 回到标准价
          const setPrice = (si, key, n) => { const cur = arr((body.screens[si] || {}).prices).filter((z) => z.key !== key); setScreen(si, { prices: [...cur, { key, unit_price: n }] }); };
          const lineRow = (l, k, si) => h('div', { key: k, className: 'rgbsd-row', style: { padding: '3px 0', alignItems: 'center' } },
            h('span', { className: 'rgbsd-wrap rgbsd-grow', style: { flexBasis: 150, fontSize: 13 } }, text(l.label), l.below ? h('span', { className: 'rgbsd-warn', style: { fontSize: 12, marginLeft: 6 } }, t('doc.below')) : null),
            si != null && l.editable ? h(NumBox, { value: l.edited ? l.unit_price : null, placeholder: l.guide != null ? l.guide : (l.unit_price != null ? l.unit_price : ''), min: 0, width: 72, suffix: `/${text(l.unit)}`, onCommit: (n) => setPrice(si, l.key, n) }) : null,
            h('span', { className: 'rgbsd-num', style: { whiteSpace: 'nowrap', minWidth: 72, textAlign: 'right' } }, l.ask ? h('span', { className: 'rgbsd-warn' }, t('price.ask')) : l.price_text && !l.amount ? text(l.price_text) : usd(l.amount)));
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title rgbsd-wrap' }, rv ? t('qf.title.revise', { no: text(rv.quote_no), v: rv.next_version }) : t('qf.title')),
              h('span', { className: 'rgbsd-sec rgbsd-wrap rgbsd-grow' }, [text(form.customer && form.customer.name), text(form.project)].filter(Boolean).join(' › ')),
              h('span', { className: 'rgbsd-num', style: { fontWeight: 600, whiteSpace: 'nowrap', opacity: busy === 'price' ? 0.5 : 1, transition: 'opacity .18s ease' } }, rv ? h('span', { className: 'rgbsd-ter', style: { fontWeight: 400, fontSize: 12, marginRight: 6 } }, `V${rv.from_version} ${usd(rv.total_usd)} →`) : null, usd(form.total_usd))),
            arr(form.screens).map((x, i) => h(QuoteScreenOptions, { key: i, x: { ...x, body: body.screens[i] || x.body }, t, pw: form.power, set: (patch) => setScreen(i, patch) })),
            h('div', { className: 'rgbsd-qscreen' },
              h('div', { className: 'rgbsd-name', style: { marginBottom: 2 } }, t('qf.head')),
              h(QRow, { label: t('qf.term') },
                h('div', { className: 'rgbsd-row' },
                  h('select', { className: 'rgbsd-in', style: { width: 150 }, value: hd.price_term, onChange: (e) => setHead({ price_term: e.target.value }) },
                    (arr(hd.price_terms).includes(hd.price_term) ? arr(hd.price_terms) : [hd.price_term, ...arr(hd.price_terms)]).map((p) => h('option', { key: p, value: p }, p))),
                  hd.has_freight ? h('span', { className: 'rgbsd-row', style: { gap: 4, flexWrap: 'nowrap' } }, h('span', { className: 'rgbsd-sec', style: { fontSize: 12 } }, t('qf.freight')), h(NumBox, { value: body.freight_usd || null, placeholder: 0, min: 0, width: 80, suffix: 'USD', onCommit: (n) => setHead({ freight_usd: n || undefined }) })) : null)),
              h(QRow, { label: t('qf.lead') }, h(TextBox, { value: body.lead_time || '', placeholder: '30 days after receipt of deposit', onCommit: (v) => setHead({ lead_time: v || undefined }) })),
              h(QRow, { label: t('qf.valid') }, h('div', { className: 'rgbsd-row' }, h(NumBox, { value: body.valid_days, min: 1, max: 365, width: 56, suffix: t('qf.days'), onCommit: (n) => setHead({ valid_days: n || 30 }) }),
                h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, t('qf.warrantyHead', { w: text(hd.warranty) })))),
              form.free_spare_merge && (form.free_spare_merge.available || form.free_spare_merge.on) ? h(QRow, { label: t('qf.freeMerge') },
                h('label', { className: 'rgbsd-check' }, h('input', { type: 'checkbox', checked: !!body.free_spare_merge, onChange: (e) => setHead({ free_spare_merge: e.target.checked }) }), h('span', { className: 'rgbsd-wrap' }, t('qf.freeMerge.label')))) : null),
            h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', style: { paddingLeft: 0, marginTop: 4 }, onClick: () => setLines(!lines) }, `${lines ? '▾' : '▸'} ${t('qf.lines', { n: lineCount })}`),
            lines ? h('div', { style: { maxHeight: 360, overflowY: 'auto' } },
              arr(form.screens).map((x, si) => h('div', { key: si }, arr(form.screens).length > 1 ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 4 } }, text(x.model)) : null, arr(x.lines).map((l, k) => lineRow(l, k, si)))),
              arr(form.order_lines).map((l, k) => lineRow(l, `o${k}`, null)),
              h('div', { className: 'rgbsd-ter rgbsd-wrap', style: { fontSize: 12, marginTop: 2 } }, t('qf.priceHint'))) : null,
            arr(form.notes).length ? h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12, marginTop: 6 } }, arr(form.notes).join('；')) : null,
            flags.ask || flags.below || flags.warranty_over ? h('div', { className: 'rgbsd-warn rgbsd-wrap', style: { fontSize: 12, marginTop: 6 } }, [flags.ask ? t('qf.flag.ask', { n: flags.ask }) : '', flags.below ? t('qf.flag.below', { n: flags.below }) : '', flags.warranty_over ? t('qf.warranty.over') : ''].filter(Boolean).join(' ')) : null,
            error ? h('div', { className: 'rgbsd-err rgbsd-wrap', style: { fontSize: 12, marginTop: 6 } }, error) : null,
            h('div', { className: 'rgbsd-row', style: { marginTop: 10 } },
              h('span', { className: 'rgbsd-ter rgbsd-wrap rgbsd-grow', style: { fontSize: 12 } }, rv ? t('qf.hint.revise', { v: rv.from_version }) : t('qf.hint')),
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', disabled: busy === 'create', onClick: () => setGone(true) }, t('qf.cancel')),
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-primary', style: { height: 32 }, disabled: !!busy || !!error, onClick: create }, busy === 'create' ? t('qf.creating') : rv ? t('qf.create.revise', { v: rv.next_version }) : t('qf.create'))));
        }

        // ---------- 询盘 / 待确认邮件 / 邮件 / 草稿 ----------
        const ago = (n, t) => (n == null ? '' : n <= 0 ? t('inq.today') : t('inq.days', { n }));
        /** 「看邮件」: 凡是列出邮件的卡片, 每一封都要能点开看原文(用户 12-17)。没有邮件编号(旧版 CRM / 不在本人邮件范围)就不出。 */
        const ViewMail = ({ x, t, inputActions, subject }) => (x && x.email_id ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost',
          onClick: () => say(inputActions, sayT(t, 'mail.open.say', { date: day(x.sent_at || x.at), subject: subj(subject != null ? subject : x.subject).slice(0, 40), id: x.email_id })) }, t('mail.view')) : null);
        const Btn = ({ label, onClick, ghost }) => h('button', { type: 'button', className: `rgbsd-btn ${ghost ? 'rgbsd-btn-ghost' : ''}`, onClick }, label);

        function InquiriesCard({ m, t, inputActions }) {
          const items = arr(m.items).slice(0, 10);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title' }, t('inq.title', { total: m.total || 0 })),
              m.unreplied ? h('span', { className: 'rgbsd-warn rgbsd-num', style: { fontSize: 12 } }, t('inq.unreplied', { n: m.unreplied })) : null,
              h('span', { className: 'rgbsd-grow' }),
              h(OpenLink, { url: m.url, t })),
            items.length ? h(Paged, { size: 3 }, items.map((x, i) => {
              const name = text(x.company || x.from_name || x.from_addr);
              const v = { n: i + 1, name };
              return h('div', { key: x.thread_key, className: 'rgbsd-static' },
                h('div', { className: 'rgbsd-row' },
                  h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12, flex: 'none' } }, i + 1),
                  h('span', { className: 'rgbsd-name rgbsd-wrap' }, name),
                  h('span', { className: `rgbsd-badge rgbsd-t-${x.existing_customer ? 'd' : 'c'}` }, t(x.existing_customer ? 'inq.old' : 'inq.new')),
                  x.reminded && !x.replied ? h('span', { className: 'rgbsd-badge rgbsd-t-a', title: text(x.reminder_note) || undefined }, t('inq.bossed')) : null,
                  h('span', { className: 'rgbsd-grow' }),
                  h('span', { className: `rgbsd-num ${x.replied ? 'rgbsd-ter' : 'rgbsd-warn'}`, style: { fontSize: 12 } }, [ago(x.days, t), t(x.replied ? 'inq.replied' : 'inq.waiting')].filter(Boolean).join(' · '))),
                h('div', { className: 'rgbsd-wrap rgbsd-clamp', style: { marginTop: 2 } }, text(x.subject)),
                x.summary ? h('div', { className: 'rgbsd-sec rgbsd-wrap rgbsd-clamp', style: { fontSize: 12, marginTop: 2 } }, `${t('ev.summary')}：${x.summary}`) : null,
                x.spec || x.quantity ? h('div', { className: 'rgbsd-ter rgbsd-wrap rgbsd-num', style: { fontSize: 12, marginTop: 2 } }, [x.spec, x.quantity].filter(Boolean).join(' · ')) : null,
                h('div', { className: 'rgbsd-acts' },
                  h(ViewMail, { x, t, inputActions }),
                  h(Btn, { label: t('inq.file'), onClick: () => say(inputActions, sayT(t, 'inq.file.say', v)) }),
                  h(Btn, { label: t('inq.reply'), onClick: () => say(inputActions, sayT(t, 'inq.reply.say', v)) }),
                  h(Btn, { label: t('inq.dismiss'), ghost: true, onClick: () => say(inputActions, sayT(t, 'inq.dismiss.say', v)) })));
            })) : h('div', { className: 'rgbsd-ter' }, t('inq.empty')),
            h(Truncated, { shown: items.length, total: m.total || 0, t }));
        }

        function ReviewCard({ m, t, inputActions }) {
          const items = arr(m.items).slice(0, 10);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title' }, t('rev.title', { total: m.total || 0 })),
              h('span', { className: 'rgbsd-grow' }),
              h(OpenLink, { url: m.url, t })),
            items.length ? h(Paged, { size: 3 }, items.map((x, i) => {
              const v = { n: i + 1, name: text(x.customer) };
              return h('div', { key: x.thread_key, className: 'rgbsd-static' },
                h('div', { className: 'rgbsd-row' },
                  h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12, flex: 'none' } }, i + 1),
                  h('span', { className: 'rgbsd-name rgbsd-wrap' }, text(x.customer)),
                  h('span', { className: 'rgbsd-grow' }),
                  h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12 } }, day(x.sent_at))),
                h('div', { className: 'rgbsd-wrap rgbsd-clamp', style: { marginTop: 2 } }, text(x.subject)),
                x.summary ? h('div', { className: 'rgbsd-sec rgbsd-wrap rgbsd-clamp', style: { fontSize: 12, marginTop: 2 } }, `${t('ev.summary')}：${x.summary}`) : null,
                h('div', { className: 'rgbsd-acts' },
                  h(ViewMail, { x, t, inputActions }),
                  arr(x.candidates).map((c) => h('button', {
                    key: c.project_id, type: 'button', className: 'rgbsd-btn', style: { height: 'auto', minHeight: 28, whiteSpace: 'normal', textAlign: 'left', padding: '4px 10px', flex: '0 1 auto', maxWidth: '100%', overflowWrap: 'anywhere' },
                    title: c.likely ? t('rev.match') : undefined,
                    onClick: () => say(inputActions, sayT(t, 'rev.attach.say', { ...v, project: c.project, id: c.project_id })),
                  }, `${t('rev.attach')} ${text(c.project)}${c.detail ? `（${c.detail}）` : ''}`, c.likely ? h('span', { className: 'rgbsd-ok', style: { marginLeft: 6 } }, t('rev.match')) : null)),
                  h(Btn, { label: t('rev.newProject'), ghost: true, onClick: () => say(inputActions, sayT(t, 'rev.file.say', v)) }),
                  h(Btn, { label: t('inq.dismiss'), ghost: true, onClick: () => say(inputActions, sayT(t, 'rev.dismiss.say', v)) })));
            })) : h('div', { className: 'rgbsd-ter' }, t('rev.empty')),
            h(Truncated, { shown: items.length, total: m.total || 0, t }));
        }

        const dirBadge = (dir, t) => h('span', { className: `rgbsd-badge rgbsd-t-${dir === 'out' ? 'd' : 'ok'}` }, t(dir === 'out' ? 'ev.email.out' : 'ev.email.in'));
        // 来回转了十几轮的主题前缀(Re: 回复：AW: …)收成一个, 清单里才看得见真正的主题
        const subj = (v) => {
          const raw = text(v).trim();
          const core = raw.replace(/^(?:\s*(?:re|aw|fw|fwd|回复|答复|转发)\s*[:：]\s*)+/i, '');
          return core === raw ? raw : `Re: ${core}`;
        };
        const mailTitle = (m, t) => {
          const total = m.total || 0;
          if (m.scope && !m.q && !m.from) return t('mail.titleCustomer', { name: text(m.scope.customer), total });
          if (m.days && !m.q && !m.from && !m.scope) return t('mail.titleRecent', { days: m.days, total });
          return t('mail.titleSearch', { total });
        };
        function EmailsCard({ m, t, inputActions }) {
          const items = arr(m.items).slice(0, 30);
          const offset = m.offset || 0;
          const rest = (m.total || 0) - offset - items.length;
          const filters = [m.scope && (m.q || m.from) ? text(m.scope.customer) : '', m.q ? `「${m.q}」` : '', m.from, m.msg_kind, m.direction ? t(m.direction === 'out' ? 'ev.email.out' : 'ev.email.in') : '',
            m.since || m.until ? `${text(m.since)} ~ ${text(m.until)}` : ''].filter(Boolean).join(' · ');
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title rgbsd-wrap' }, mailTitle(m, t)),
              filters ? h('span', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12 } }, filters) : null),
            items.length ? h(Paged, { className: 'rgbsd-list' }, items.map((x) => h('button', {
              key: x.email_id, type: 'button', className: 'rgbsd-item',
              onClick: () => say(inputActions, sayT(t, 'mail.open.say', { date: day(x.sent_at), subject: subj(x.subject).slice(0, 40), id: x.email_id })),
            },
            h('div', { className: 'rgbsd-row' },
              dirBadge(x.direction, t),
              m.scope ? null : h('span', { className: 'rgbsd-name rgbsd-wrap' }, text(x.party || x.customer || x.from)),
              !m.scope && !x.filed ? h('span', { className: 'rgbsd-badge rgbsd-t-d' }, t('mail.unfiled')) : null,
              h('span', { className: 'rgbsd-grow' }),
              h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12, flex: 'none' } }, day(x.sent_at))),
            h('div', { className: 'rgbsd-wrap rgbsd-clamp', style: { marginTop: 2 } }, subj(x.subject)),
            h('div', { className: 'rgbsd-sec rgbsd-wrap rgbsd-clamp', style: { fontSize: 12, marginTop: 2 } }, x.summary ? text(x.summary) : t('mail.noSummary')))))
              : h('div', { className: 'rgbsd-ter' }, t('mail.empty')),
            !items.length && m.newest_match_at ? h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12, marginTop: 4 } }, t('mail.newest', { date: day(m.newest_match_at) })) : null,
            !items.length && m.hidden_promo ? h('div', { className: 'rgbsd-ter rgbsd-wrap', style: { fontSize: 12, marginTop: 2 } }, t('mail.hiddenPromo', { n: m.hidden_promo })) : null,
            !items.length && m.latest_at && !m.scope && !m.q && !m.from ? h('div', { className: 'rgbsd-ter rgbsd-wrap', style: { fontSize: 12, marginTop: 2 } }, t('mail.latest', { date: day(m.latest_at) })) : null,
            rest > 0 ? h('div', { className: 'rgbsd-row', style: { marginTop: 6 } },
              h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, t('truncated', { shown: offset + items.length, total: m.total })),
              h('span', { className: 'rgbsd-grow' }),
              h(Btn, { label: t('mail.more', { n: Math.min(rest, 10) }), onClick: () => say(inputActions, sayT(t, 'mail.more.say', { n: offset + items.length + 1 })) })) : null);
        }

        // 邮件正文里夹着的 HTML 空格记号(&nbsp; 等)换回普通字符再显示
        const plain = (v) => text(v).replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;/g, "'");
        function EmailCard({ m, t, inputActions }) {
          const thread = arr(m.thread);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              dirBadge(m.direction, t),
              h('span', { className: 'rgbsd-title rgbsd-wrap rgbsd-grow', style: { flexBasis: 200 } }, subj(m.subject)),
              h(OpenLink, { url: m.url, t })),
            h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12 } }, [day(m.sent_at), `${t('mail.from')}：${text(m.from)}`, [m.customer ? `${m.customer}${m.filed === false ? `（${t('mail.unfiled')}）` : ''}` : '', m.project].filter(Boolean).join(' › ')].filter(Boolean).join(' · ')),
            m.to ? h('div', { className: 'rgbsd-ter rgbsd-wrap rgbsd-clamp', style: { fontSize: 12 } }, `${t('mail.to')}：${text(m.to)}`) : null,
            m.summary ? h('div', { className: 'rgbsd-wrap', style: { marginTop: 6 } }, `${t('ev.summary')}：${m.summary}`) : null,
            h('div', { className: 'rgbsd-body' }, plain(m.body)),
            m.truncated ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 4 } }, t('mail.truncated')) : null,
            thread.length ? h(React.Fragment, null,
              h('div', { className: 'rgbsd-label' }, t('mail.thread')),
              h(Paged, { className: 'rgbsd-list' }, thread.map((x) => h('button', {
                key: x.email_id, type: 'button', className: 'rgbsd-item',
                onClick: () => say(inputActions, sayT(t, 'mail.open.say', { date: day(x.sent_at), subject: text(x.subject).slice(0, 40), id: x.email_id })),
              }, h('div', { className: 'rgbsd-row' },
                dirBadge(x.direction, t),
                h('span', { className: 'rgbsd-wrap rgbsd-clamp rgbsd-grow', style: { flexBasis: 160 } }, subj(x.subject)),
                h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12, flex: 'none' } }, day(x.sent_at))))))) : null,
            m.direction === 'out' ? null : h('div', { className: 'rgbsd-acts' }, h(Btn, { label: t('inq.reply'), onClick: () => say(inputActions, sayT(t, 'mail.reply.say', { id: m.email_id })) })));
        }

        function CopyButton({ value, label, t, ghost }) {
          const [done, setDone] = useState(false);
          const copy = () => {
            try { navigator.clipboard.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }, () => {}); } catch (e) { /* 忽略 */ }
          };
          return h('button', { type: 'button', className: `rgbsd-btn ${ghost ? 'rgbsd-btn-ghost' : ''}`, onClick: copy }, done ? t('draft.copied') : label);
        }
        function DraftCard({ m, t }) {
          // 待填处高亮, 提醒业务员发出前补上
          const parts = text(m.body).split(/(【待填[^】]*】)/g);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title' }, t('draft.title')),
              m.customer ? h('span', { className: 'rgbsd-sec rgbsd-wrap' }, text(m.customer)) : null,
              m.todo ? h('span', { className: 'rgbsd-badge rgbsd-t-b' }, t('draft.todo', { n: m.todo })) : null,
              h('span', { className: 'rgbsd-grow' }),
              h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, t('draft.notSent'))),
            m.points ? h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12 } }, `${t('draft.points')}：${m.points}`) : null,
            h('div', { className: 'rgbsd-kv', style: { marginTop: 6 } }, h('span', null, t('draft.subject')), h('span', { className: 'rgbsd-wrap', style: { fontWeight: 600 } }, text(m.subject))),
            h('div', { className: 'rgbsd-body', style: { maxHeight: 280 } }, parts.map((p, i) => (/^【待填/.test(p) ? h('span', { key: i, className: 'rgbsd-todo' }, p) : p))),
            h('div', { className: 'rgbsd-acts' },
              h(CopyButton, { value: text(m.body), label: t('draft.copyBody'), t }),
              h(CopyButton, { value: text(m.subject), label: t('draft.copySubject'), t, ghost: true })));
        }

        /** 一批邮件草稿(开发信 / 推广邮件): 一页一封, 各带复制按钮。只是草稿, 不发信。 */
        function DraftsCard({ m, t }) {
          const drafts = arr(m.drafts);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title' }, t('drafts.title', { n: drafts.length })),
              m.title ? h('span', { className: 'rgbsd-sec rgbsd-wrap' }, text(m.title)) : null,
              m.todo ? h('span', { className: 'rgbsd-badge rgbsd-t-b' }, t('draft.todo', { n: m.todo })) : null,
              h('span', { className: 'rgbsd-grow' }),
              h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, t('draft.notSent'))),
            h(Paged, { size: 1 }, drafts.map((d, i) => {
              const parts = text(d.body).split(/(【待填[^】]*】)/g);
              return h('div', { key: i },
                h('div', { className: 'rgbsd-kv' }, h('span', null, t('drafts.to')), h('span', { className: 'rgbsd-wrap' }, [text(d.customer), text(d.to)].filter(Boolean).join(' · ') || '—')),
                h('div', { className: 'rgbsd-kv' }, h('span', null, t('draft.subject')), h('span', { className: 'rgbsd-wrap', style: { fontWeight: 600 } }, text(d.subject))),
                d.points ? h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12, marginTop: 4 } }, `${t('draft.points')}：${d.points}`) : null,
                h('div', { className: 'rgbsd-body', style: { maxHeight: 280 } }, parts.map((x, k) => (/^【待填/.test(x) ? h('span', { key: k, className: 'rgbsd-todo' }, x) : x))),
                h('div', { className: 'rgbsd-acts' },
                  h(CopyButton, { value: text(d.body), label: t('draft.copyBody'), t }),
                  h(CopyButton, { value: text(d.subject), label: t('draft.copySubject'), t, ghost: true }),
                  d.to ? h(CopyButton, { value: text(d.to), label: t('drafts.copyTo'), t, ghost: true }) : null));
            })));
        }

        /** 写推广邮件 / 开发信用的客户名单。 */
        function OutreachCard({ m, t, inputActions }) {
          const items = arr(m.items);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title' }, t('out.title', { total: m.total || 0 })),
              m.no_email ? h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, t('out.noEmail', { n: m.no_email })) : null),
            h(Paged, { className: 'rgbsd-list', size: 8 }, items.map((c) => h('button', {
              key: c.customer_id, type: 'button', className: 'rgbsd-item', onClick: () => say(inputActions, sayT(t, 'cust.view', { name: c.name, id: c.customer_id })),
            }, h('div', { className: 'rgbsd-row' },
              h('span', { className: levelClass(c.level) }, c.level),
              h('span', { className: 'rgbsd-name rgbsd-wrap rgbsd-grow', style: { flexBasis: 140 } }, text(c.name)),
              h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, text(c.country || c.region)),
              h('span', { className: 'rgbsd-sec rgbsd-num', style: { fontSize: 12, whiteSpace: 'nowrap' } }, c.days_since_contact == null ? t('out.never') : t('out.days', { n: c.days_since_contact }))),
            h('div', { className: 'rgbsd-ter rgbsd-wrap rgbsd-clamp', style: { fontSize: 12, marginTop: 2 } }, [text(c.contact_name), text(c.emails) || t('out.noMail'), c.orders ? t('out.orders', { n: c.orders }) : '', arr(c.models).slice(0, 3).map(text).join(' / ')].filter(Boolean).join(' · '))))),
            m.total > items.length ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 6 } }, t('cust.more', { n: items.length })) : null);
        }

        // ---------- 交表代补客户资料(12-21) ----------
        // 第一步是核对清单(什么都没写), 用户看过点「确认写入」→ 由助理带 apply 再调一次; 写入后每个客户一笔, 可撤销。
        const fillTone = { will: 'c', done: 'ok', same: 'd', miss: 'a', many: 'b', error: 'a', empty: 'd' };
        function FillCard({ m, t, inputActions }) {
          const items = arr(m.items), c = m.counts || {};
          const sums = [[m.applied ? 'done' : 'will', m.applied ? c.done : c.will], ['same', c.same], ['miss', c.miss], ['many', c.many], ['error', c.error]].filter((x) => x[1] > 0);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title' }, t(m.applied ? 'fill.done' : 'fill.preview')),
              h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, sums.map((x) => t(`fill.sum.${x[0]}`, { n: x[1] })).join(' · '))),
            h('div', { className: 'rgbsd-ter', style: { fontSize: 12 } }, t(m.overwrite ? 'fill.note.over' : 'fill.note.fill')),
            h(Paged, { className: 'rgbsd-list', size: 5 }, items.map((x, i) => h('div', { key: i, className: 'rgbsd-static' },
              h('div', { className: 'rgbsd-row' },
                h('span', { className: `rgbsd-badge rgbsd-t-${fillTone[x.state] || 'd'}` }, t(`fill.st.${x.state}`)),
                h('span', { className: 'rgbsd-name rgbsd-wrap rgbsd-grow', style: { flexBasis: 140 } }, text(x.customer || x.said)),
                x.customer && text(x.said) && text(x.said) !== text(x.customer) ? h('span', { className: 'rgbsd-ter rgbsd-wrap', style: { fontSize: 12 } }, text(x.said)) : null),
              h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12, marginTop: 2 } },
                x.state === 'will' || x.state === 'done' ? arr(x.changes).map((ch, j) => h('div', { key: j }, h('span', { className: 'rgbsd-ter' }, `${text(ch.label)}　`), ch.from && ch.from !== '—' ? `${text(ch.from)} → ${text(ch.to)}` : text(ch.to)))
                  : x.state === 'same' ? t('fill.same') : x.state === 'many' ? t('fill.many', { names: arr(x.candidates).map((y) => text(y.name)).join('、') }) : x.state === 'empty' ? t('fill.empty') : x.state === 'miss' ? t('fill.miss') : text(x.message))))),
            !m.applied && c.will > 0 ? h('div', { className: 'rgbsd-row', style: { marginTop: 8 } },
              h('span', { className: 'rgbsd-ter rgbsd-grow', style: { fontSize: 12 } }, t('fill.hint')),
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-solid', onClick: () => say(inputActions, t('fill.go.say')) }, t('fill.go'))) : null);
        }

        // ---------- 客户雷达(§7.205) ----------
        const verdictClass = (v) => `rgbsd-badge rgbsd-t-${({ '合格': 'ok', '低分': 'b', '已淘汰': 'a' })[v] || 'd'}`;
        function RadarCard({ m, t, inputActions }) {
          const items = arr(m.items);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title rgbsd-wrap' }, t('radar.title', { tab: text(m.tab_label), total: m.total || 0 })),
              h('span', { className: 'rgbsd-grow' }), h(OpenLink, { url: m.url, t })),
            h('div', { className: 'rgbsd-ter rgbsd-wrap', style: { fontSize: 12, marginBottom: 4 } }, arr(m.counts).map((c) => `${text(c.label)} ${c.n}`).join(' · ')),
            items.length ? h(Paged, { className: 'rgbsd-list', size: 6 }, items.map((x) => h('button', {
              key: x.lead_id, type: 'button', className: 'rgbsd-item', onClick: () => say(inputActions, sayT(t, 'radar.view', { name: x.name, id: x.lead_id })),
            }, h('div', { className: 'rgbsd-row' },
              h('span', { className: verdictClass(x.verdict) }, text(x.verdict)),
              h('span', { className: 'rgbsd-name rgbsd-wrap rgbsd-grow', style: { flexBasis: 140 } }, text(x.name)),
              h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, text(x.country)),
              x.score != null ? h('span', { className: 'rgbsd-sec rgbsd-num', style: { fontSize: 12, whiteSpace: 'nowrap' } }, t('radar.score', { n: x.score })) : null),
            h('div', { className: 'rgbsd-ter rgbsd-wrap rgbsd-clamp', style: { fontSize: 12, marginTop: 2 } }, [x.locked ? t('radar.locked', { name: text(x.owner) || '—' }) : '', x.status && x.status !== '新线索' ? text(x.status) : '', x.next_touch_at ? t('radar.touch', { date: day(x.next_touch_at) }) : '', text(x.angle)].filter(Boolean).join(' · '))))) : h('div', { className: 'rgbsd-sec' }, t('radar.none')),
            m.total > items.length ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 6 } }, t('cust.more', { n: items.length })) : null);
        }
        function LeadCard({ m, t, inputActions }) {
          const checks = arr(m.checks);
          const ask = (key) => say(inputActions, sayT(t, key, { name: m.name, id: m.lead_id }));
          const mark = (c) => (c.passed == null ? h('span', { className: 'rgbsd-ter', style: { flex: 'none' } }, '—') : h('span', { className: c.passed ? 'rgbsd-ok' : 'rgbsd-warn', style: { flex: 'none', fontWeight: 600 } }, c.passed ? '✓' : '✕'));
          const site = /^https?:\/\//i.test(text(m.website)) ? text(m.website) : '';
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: verdictClass(m.verdict) }, text(m.verdict)),
              h('span', { className: 'rgbsd-title rgbsd-wrap rgbsd-grow', style: { flexBasis: 160 } }, text(m.name)),
              h(OpenLink, { url: m.url, t })),
            h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12 } }, [[text(m.country), text(m.city)].filter(Boolean).join(' '), m.score != null ? t('radar.score', { n: m.score }) : '', `${text(m.tab_label)}${m.status && m.status !== '新线索' ? ` · ${text(m.status)}` : ''}`, m.owner ? t('radar.owner', { name: text(m.owner) }) : '', m.customer ? t('radar.customer', { name: text(m.customer) }) : ''].filter(Boolean).join(' · ')),
            site ? h('div', { className: 'rgbsd-ter rgbsd-wrap', style: { fontSize: 12 } }, site) : null,
            m.angle ? h('div', { className: 'rgbsd-wrap', style: { marginTop: 6 } }, `${t('radar.angle')}：${text(m.angle)}`) : null,
            m.rationale ? h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12, marginTop: 4, whiteSpace: 'pre-wrap' } }, text(m.rationale)) : null,
            m.veto_reason ? h('div', { className: 'rgbsd-warn rgbsd-wrap', style: { fontSize: 12, marginTop: 4 } }, text(m.veto_reason)) : null,
            m.decision_reason || m.defer_reason ? h('div', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12, marginTop: 4 } }, `${t('radar.reason')}：${text(m.decision_reason || m.defer_reason)}`) : null,
            checks.length ? h(React.Fragment, null,
              h('div', { className: 'rgbsd-label' }, t('radar.checks')),
              h(Paged, { size: 5 }, checks.map((c, i) => h('div', { key: i, className: 'rgbsd-static' },
                h('div', { className: 'rgbsd-row', style: { alignItems: 'baseline', flexWrap: 'nowrap' } }, mark(c), h('span', { className: 'rgbsd-wrap rgbsd-grow' }, text(c.label))),
                c.evidence ? h('div', { className: 'rgbsd-ter rgbsd-wrap rgbsd-clamp', style: { fontSize: 12, marginTop: 2 } }, text(c.evidence)) : null)))) : null,
            m.can_act ? h('div', { className: 'rgbsd-acts' },
              m.tab === 'todo' || m.tab === 'defer' ? h(Btn, { label: t('radar.adopt'), onClick: () => ask('radar.adopt.say') }) : null,
              m.tab === 'todo' ? h(Btn, { label: t('radar.defer'), ghost: true, onClick: () => ask('radar.defer.say') }) : null,
              m.tab === 'todo' || m.tab === 'defer' ? h(Btn, { label: t('radar.reject'), ghost: true, onClick: () => ask('radar.reject.say') }) : null,
              m.tab === 'adopt' ? h(Btn, { label: t('radar.mail'), onClick: () => ask('radar.mail.say') }) : null,
              m.tab === 'adopt' && !m.customer_id ? h(Btn, { label: t('radar.convert'), ghost: true, onClick: () => ask('radar.convert.say') }) : null) : m.locked ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 6 } }, t('radar.readonly')) : null);
        }

        function TodayCard({ m, t, inputActions }) {
          const me = m.me || {};
          return h('div', { className: 'rgbsd', style: { maxWidth: 640 } },
            h('div', { className: 'rgbsd-sec', style: { fontSize: 12 } }, who(me, t)),
            h(Tiles, { me, t, onFollowups: () => say(inputActions, sayT(t, 'starter.today')), onInquiries: () => say(inputActions, sayT(t, 'starter.inquiries')), onReview: () => say(inputActions, sayT(t, 'starter.review')) }));
        }

        // ---------- 确认卡: 改价格库 / 删跟进 / 转移 / 指派 / 审批。执行只在这里由人点按钮触发(助理没有对应的工具) ----------
        // 版式从简(用户 12-16: 工具做完后界面统一重排), 只保证信息齐: 办什么、办在谁身上、逐项前后值、要知道的事实、后果、按钮。
        const pendingState = createStore({});
        function PendingCard({ m, t }) {
          const live = useStore(pendingState)[m.pending_id];
          const [busy, setBusy] = useState(false);
          const [error, setError] = useState('');
          const [armed, setArmed] = useState(false); // 审批: 第一次点击之后
          const put = (r) => pendingState.set({ ...pendingState.get(), [m.pending_id]: r });
          const refresh = () => api('/pending/state', { pending_id: m.pending_id }).then(put, () => {});
          useEffect(() => { refresh(); }, [m.pending_id]);
          const cur = live || m;
          const state = cur.state || 'waiting';
          // 审批 / 改价格库: 最后一步在 CRM 网页上凭登录确认(助理和业务台都点不了); 卡片只负责带过去, 并每几秒看一眼结果
          const web = !!m.web_confirm;
          useEffect(() => {
            if (!web || state !== 'waiting') return undefined;
            const timer = setInterval(refresh, 4000);
            return () => clearInterval(timer);
          }, [web, state, m.pending_id]);
          const call = (step, after) => {
            setBusy(true); setError('');
            api(`/pending/${step}`, { pending_id: m.pending_id }).then((r) => { put(r); setBusy(false); if (after) after(r); }, (e) => {
              setError(e.message); setBusy(false);
              api('/pending/state', { pending_id: m.pending_id }).then(put, () => {});
            });
          };
          const lines = arr(m.lines);
          const tone = state === 'done' ? 'rgbsd-ok' : state === 'waiting' ? 'rgbsd-warn' : 'rgbsd-ter';
          const commit = () => call('commit');
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title rgbsd-wrap' }, text(m.title)),
              h('span', { className: 'rgbsd-sec rgbsd-wrap rgbsd-grow', style: { flexBasis: 160 } }, text(m.target)),
              h('span', { className: tone, style: { fontSize: 12, fontWeight: 600, flex: 'none' } }, t(`pend.${state === 'waiting' ? 'wait' : state}`)),
              h(OpenLink, { url: m.url, t })),
            lines.length ? h(Paged, { style: { marginTop: 6 }, size: 8 }, lines.map((l, i) => h('div', { key: i, className: 'rgbsd-static rgbsd-row', style: { alignItems: 'baseline' } },
              h('span', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12, flex: '1 1 160px' } }, text(l.label)),
              h('span', { className: 'rgbsd-wrap rgbsd-num', style: { flex: '2 1 200px' } },
                l.from ? h('span', { className: 'rgbsd-ter' }, `${text(l.from)} → `) : null, text(l.to)),
              l.note ? h('span', { className: 'rgbsd-num rgbsd-sec', style: { fontSize: 12, flex: 'none' } }, text(l.note)) : null))) : null,
            lines.length > 12 || m.total_lines > lines.length ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 4 } }, t(m.total_lines > lines.length ? 'pend.more' : 'pend.all', { total: m.total_lines, n: lines.length })) : null,
            arr(m.facts).map((f, i) => h('div', { key: i, className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12, marginTop: i ? 2 : 8 } }, text(f))),
            h('div', { className: 'rgbsd-wrap', style: { marginTop: 8 } }, text(armed && m.confirm_text ? m.confirm_text : m.consequence)),
            error ? h('div', { className: 'rgbsd-err rgbsd-wrap', style: { fontSize: 12, marginTop: 6 } }, error) : null,
            state === 'waiting' && web ? h('div', { className: 'rgbsd-acts', style: { alignItems: 'center' } },
              webUrl(m.confirm_url) ? h('a', { className: 'rgbsd-btn rgbsd-btn-primary', style: { height: 28, fontSize: 12, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', color: 'var(--dsw-alias-label-primary-foreground)' }, href: webUrl(m.confirm_url), target: '_blank', rel: 'noreferrer' }, t('pend.web.go')) : null,
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', disabled: busy, onClick: refresh }, t('pend.web.check')),
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', disabled: busy, onClick: () => call('cancel') }, t('pend.cancel')),
              h('span', { className: 'rgbsd-ter rgbsd-wrap', style: { fontSize: 12, flex: '1 1 200px' } }, t('pend.web.note')))
            : state === 'waiting' ? h('div', { className: 'rgbsd-acts', style: { alignItems: 'center' } },
              m.strict && !armed
                ? h('button', { type: 'button', className: 'rgbsd-btn', disabled: busy, onClick: () => call('ack', () => setArmed(true)) }, busy ? t('pend.busy') : text(m.confirm_label))
                : h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-primary', style: { height: 28, fontSize: 12 }, disabled: busy, onClick: commit }, busy ? t('pend.busy') : m.strict ? t('pend.final', { label: text(m.confirm_label) }) : text(m.confirm_label)),
              m.strict && armed ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', disabled: busy, onClick: () => setArmed(false) }, t('pend.back')) : null,
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', disabled: busy, onClick: () => call('cancel') }, t('pend.cancel')),
              h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, t('pend.ttl')))
              : state === 'done' ? null : h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 6 } }, t('pend.redo')));
        }

        const meNow = () => { const c = conn.get(); return (c.status === 'ready' && c.connected && c.me) || null; };
        function ApprovalsCard({ m, t, inputActions }) {
          const items = arr(m.items).slice(0, 20);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' },
              h('span', { className: 'rgbsd-title' }, t('appr.title', { total: m.total || 0 })),
              h('span', { className: 'rgbsd-grow' }),
              h(OpenLink, { url: m.url, t })),
            items.length ? h(Paged, { size: 3 }, items.map((x) => {
              const v = { kind: t(x.type === 'pi' ? 'appr.pi' : 'appr.quote'), no: text(x.no) };
              return h('div', { key: `${x.type}${x.no}`, className: 'rgbsd-static' },
                h('div', { className: 'rgbsd-row' },
                  h('span', { className: 'rgbsd-badge rgbsd-t-d' }, v.kind),
                  h('span', { className: 'rgbsd-name rgbsd-wrap rgbsd-num' }, v.no),
                  h('span', { className: 'rgbsd-sec rgbsd-wrap rgbsd-grow', style: { flexBasis: 120 } }, text(x.customer)),
                  h('span', { className: 'rgbsd-num', style: { flex: 'none' } }, `$${Number(x.total_usd || 0).toLocaleString('en-US')}`)),
                h('div', { className: 'rgbsd-row rgbsd-ter', style: { fontSize: 12, marginTop: 2 } },
                  h('span', { className: 'rgbsd-wrap' }, [text(x.title), text(x.created_by), day(x.created_at)].filter(Boolean).join(' · ')),
                  x.below_guide ? h('span', { className: 'rgbsd-warn' }, t('appr.below')) : null,
                  x.discount_usd ? h('span', { className: 'rgbsd-warn rgbsd-num' }, t('appr.discount', { n: x.discount_usd })) : null,
                  x.has_placeholder ? h('span', { className: 'rgbsd-err' }, t('appr.ask')) : null),
                h('div', { className: 'rgbsd-acts' },
                  h(Btn, { label: t('appr.view'), onClick: () => say(inputActions, sayT(t, 'appr.view.say', v)) }),
                  canCode(meNow()) ? h(GoButton, { t, view: 'approvals', focus: { type: x.type, no: v.no }, label: t('dd.act.approve'), solid: true }) : h(Btn, { label: t('appr.approve'), onClick: () => say(inputActions, sayT(t, 'appr.approve.say', v)) }),
                  canCode(meNow()) ? null : h(Btn, { label: t('appr.reject'), ghost: true, onClick: () => say(inputActions, sayT(t, 'appr.reject.say', v)) })));
            })) : h('div', { className: 'rgbsd-ter' }, t('appr.empty')));
        }

        const WRITES = { rgbs_revise_pi: true, rgbs_addon_price_change: true, rgbs_model_listing: true, rgbs_radar_decide: true, rgbs_radar_status: true, rgbs_radar_convert: true, rgbs_archive_project: true, rgbs_delete_followup: true, rgbs_transfer_customer: true, rgbs_assign_inquiry: true, rgbs_price_change: true, rgbs_decide: true, rgbs_draft_quote: true, rgbs_revise_quote: true, rgbs_doc_status: true, rgbs_create_pi: true, rgbs_add_followup: true, rgbs_undo: true, rgbs_update_customer: true, rgbs_create_customer: true, rgbs_create_project: true, rgbs_update_project: true, rgbs_file_inquiry: true, rgbs_dismiss_inquiry: true, rgbs_attach_email: true };
        const VALID = {
          receipt: (m) => m.change_id && (m.customer || m.summary),
          inquiries: (m) => Array.isArray(m.items),
          review: (m) => Array.isArray(m.items),
          emails: (m) => Array.isArray(m.items),
          email: (m) => m.email_id,
          draft: (m) => m.body,
          followups: (m) => Array.isArray(m.items),
          customer: (m) => m.name && m.customer_id,
          choose: (m) => Array.isArray(m.candidates) && m.candidates.length,
          today: (m) => m.me && typeof m.me === 'object',
          undone: (m) => m.summary,
          empty: (m) => m.message,
          // 第三批的四种卡此前漏登记, 在对话里一直没显示成卡片(12-16 补)
          prices: (m) => Array.isArray(m.models),
          customers: (m) => Array.isArray(m.items),
          docs: (m) => Array.isArray(m.items),
          doc: (m) => m.quote_no || m.pi_no,
          pending: (m) => m.pending_id && m.title,
          approvals: (m) => Array.isArray(m.items),
          file: (m) => m.path && m.file,
          quote_form: (m) => m.form_id && m.body && Array.isArray(m.screens),
          // 第五批(§7.205)
          outreach: (m) => Array.isArray(m.items),
          fill: (m) => Array.isArray(m.items),
          drafts: (m) => Array.isArray(m.drafts) && m.drafts.length,
          radar: (m) => Array.isArray(m.items) && Array.isArray(m.counts),
          lead: (m) => m.lead_id && m.name,
          // v0.28
          approve_go: (m) => m.no && m.type,
          sales: (m) => m.kpis && typeof m.kpis === 'object',
          aupdates: (m) => Array.isArray(m.items),
        };
        const validMeta = (m) => !!(m && typeof m === 'object' && VALID[m.kind] && VALID[m.kind](m));
        // 每张卡左上角按种类带一个统一图标(用户 12-17 图标统一 + 卡片版式): 办成的事绿色, 要人确认 / 挑选的橙色, 其余 RGBs 蓝。
        // 图标由这层包装画在卡片左上角, 卡片第一行(标题行)统一让出位置, 各卡片自己不用管。
        const KIND_ICON = { receipt: 'done', file: 'file', quote_form: 'quote', followups: 'follow', customer: 'customer', choose: 'ask', today: 'follow', inquiries: 'inbox', review: 'mail', emails: 'mail', email: 'mail', draft: 'pen', drafts: 'pen', outreach: 'customer', radar: 'radar', lead: 'radar', prices: 'price', customers: 'customer', docs: 'quote', doc: 'quote', pending: 'approve', approvals: 'approve', approve_go: 'approve', sales: 'chart', aupdates: 'project' };
        const KIND_TONE = { receipt: 'ok', file: 'ok', choose: 'warn', pending: 'warn', approve_go: 'warn' };
        function renderCard(m, t, inputActions) {
          const body = renderCardBody(m, t, inputActions);
          const icon = KIND_ICON[m.kind];
          if (!icon) return body;
          const name = (m.kind === 'doc' || m.kind === 'docs') && (m.doc === 'pi' || m.type === 'pi') ? 'pi' : m.kind === 'doc' && m.change_id ? 'done' : icon;
          return h('div', { className: 'rgbsd-cw', 'data-tone': m.kind === 'doc' && m.change_id ? 'ok' : KIND_TONE[m.kind] }, h(Icon, { name, size: 16, className: 'rgbsd-cw-ic' }), body);
        }
        function renderCardBody(m, t, inputActions) {
          if (m.kind === 'receipt') return h(Receipt, { m, t });
          if (m.kind === 'file') return h(FileCard, { m, t });
          if (m.kind === 'quote_form') return h(QuoteFormCard, { m, t, inputActions });
          if (m.kind === 'followups') return h(FollowUpsCard, { m, t, inputActions });
          if (m.kind === 'customer') return h(CustomerCard, { m, t, inputActions });
          if (m.kind === 'choose') return h(ChooseCard, { m, t, inputActions });
          if (m.kind === 'today') return h(TodayCard, { m, t, inputActions });
          if (m.kind === 'inquiries') return h(InquiriesCard, { m, t, inputActions });
          if (m.kind === 'review') return h(ReviewCard, { m, t, inputActions });
          if (m.kind === 'emails') return h(EmailsCard, { m, t, inputActions });
          if (m.kind === 'email') return h(EmailCard, { m, t, inputActions });
          if (m.kind === 'draft') return h(DraftCard, { m, t });
          if (m.kind === 'drafts') return h(DraftsCard, { m, t });
          if (m.kind === 'outreach') return h(OutreachCard, { m, t, inputActions });
          if (m.kind === 'fill') return h(FillCard, { m, t, inputActions });
          if (m.kind === 'radar') return h(RadarCard, { m, t, inputActions });
          if (m.kind === 'lead') return h(LeadCard, { m, t, inputActions });
          if (m.kind === 'prices') return h(PricesCard, { m, t });
          if (m.kind === 'customers') return h(CustomersCard, { m, t, inputActions });
          if (m.kind === 'docs') return h(DocsCard, { m, t, inputActions });
          if (m.kind === 'doc') return h(DocCard, { m, t, inputActions });
          if (m.kind === 'pending') return h(PendingCard, { m, t });
          if (m.kind === 'approvals') return h(ApprovalsCard, { m, t, inputActions });
          if (m.kind === 'approve_go') return h(ApproveGoCard, { m, t });
          if (m.kind === 'sales') return h(SalesCard, { m, t });
          if (m.kind === 'aupdates') return h(AUpdatesCard, { m, t });
          if (m.kind === 'undone') return h('div', { className: 'rgbsd rgbsd-line' }, h('span', { className: 'rgbsd-sec rgbsd-wrap' }, text(m.summary)));
          return h('div', { className: 'rgbsd rgbsd-line rgbsd-sec rgbsd-wrap' }, text(m.message));
        }
        // 一行摘要: 工具行会随「过程」一起被宿主收起, 所以这里只放一句, 完整卡片放在每轮回答末尾(见 TurnCards)
        function summaryOf(m, t) {
          if (m.kind === 'receipt') return text(m.summary) || `${t('card.saved')} · ${text(m.customer)}`;
          if (m.kind === 'inquiries') return t('inq.title', { total: m.total || 0 });
          if (m.kind === 'review') return t('rev.title', { total: m.total || 0 });
          if (m.kind === 'emails') return mailTitle(m, t);
          if (m.kind === 'email') return text(m.subject);
          if (m.kind === 'draft') return `${t('draft.title')} · ${text(m.subject)}`;
          if (m.kind === 'drafts') return t('drafts.title', { n: arr(m.drafts).length });
          if (m.kind === 'outreach') return t('out.title', { total: m.total || 0 });
          if (m.kind === 'fill') return t(m.applied ? 'fill.done' : 'fill.preview');
          if (m.kind === 'radar') return t('radar.title', { tab: text(m.tab_label), total: m.total || 0 });
          if (m.kind === 'lead') return `${t('radar.lead')} · ${text(m.name)}`;
          if (m.kind === 'prices') return t('price.title', { q: text(m.q) });
          if (m.kind === 'customers') return t('cust.title', { total: m.total || 0 });
          if (m.kind === 'docs') return t(m.type === 'pi' ? 'doc.pis' : 'doc.quotes', { total: m.total || 0 });
          if (m.kind === 'doc') return `${t(m.doc === 'pi' ? 'doc.pi' : 'doc.quote')} ${text(m.doc === 'pi' ? m.pi_no : m.quote_no)} · ${text(m.customer)}`;
          if (m.kind === 'followups') return t('card.followups', { total: m.total });
          if (m.kind === 'pending') return `${t('pend.wait')} · ${text(m.summary)}`;
          if (m.kind === 'approvals') return t('appr.title', { total: m.total || 0 });
          if (m.kind === 'approve_go') return `${t('ap.card.title')} · ${text(m.no)} · ${text(m.customer)}`;
          if (m.kind === 'sales') return t('sum.sales');
          if (m.kind === 'aupdates') return t('bu.card.title', { total: m.total || 0, unread: m.unread || 0 });
          if (m.kind === 'customer') return m.name;
          if (m.kind === 'choose') return text(m.message);
          if (m.kind === 'today') return t('sum.today');
          if (m.kind === 'undone') return text(m.summary);
          return text(m.message);
        }
        function ToolRowInner(props) {
          const { phase, block, t } = props;
          if (phase !== 'result') return h('div', { className: 'rgbsd rgbsd-line rgbsd-ter' }, t(WRITES[props.toolName] ? 'card.writing' : 'card.working'));
          const m = block && block.meta;
          if (block.isError || !validMeta(m)) {
            const body = arr(block.content).map((c) => (c && c.type === 'text' ? c.text : '')).join(' ').trim();
            return h('div', { className: 'rgbsd rgbsd-line' },
              block.isError ? h('span', { className: 'rgbsd-err', style: { fontWeight: 600, flex: 'none' } }, t('card.failed')) : null,
              h('span', { className: 'rgbsd-sec rgbsd-wrap rgbsd-clamp' }, body.slice(0, 300)));
          }
          return h('div', { className: 'rgbsd rgbsd-line rgbsd-ter' },
            h('span', { style: { flex: 'none' } }, t('sum.crm')),
            h('span', { className: 'rgbsd-wrap rgbsd-clamp' }, summaryOf(m, t)));
        }
        const ToolCard = (props) => h(Boundary, null, h(ToolRowInner, props));

        // ---------- 每轮回答末尾的结果卡(不随过程收起) ----------
        // Turn Definition: 把本轮 rgbs_* 工具的结果(界面数据在 tool/result 事件的 data.meta)挂到这一轮上
        const TURN_KEY = 'rgbs-desk-cards';
        const turnDefinition = {
          kind: TURN_KEY,
          match(event) {
            if (event.type === 'turn/start') return { id: String(event.data.turn), role: 'start' };
            if (event.type === 'tool/call') return { id: String(event.data.turn), role: 'update' };
            if (event.type === 'tool/result' && event.surfaceOp === 'append') return { id: String(event.data.turn), role: 'update' };
            return null;
          },
          start(_context, match) {
            return { turn: match.event.data.turn, calls: new Map(), cards: [] };
          },
          update(context, match) {
            const state = context.state;
            const event = match.event;
            try {
              if (event.type === 'tool/call') {
                if (TOOLS.indexOf(event.data.name) < 0) return state;
                const calls = new Map(state.calls);
                calls.set(String(event.data.callId), event.data.name);
                return { ...state, calls };
              }
              if (event.type !== 'tool/result') return state;
              const message = event.data.message || {};
              const callId = String((message.source && message.source.callId) || '');
              if (!state.calls.has(callId) || message.isError === true) return state;
              const meta = event.data.meta;
              if (!validMeta(meta)) return state;
              return { ...state, cards: [...state.cards, { seq: event.seq, callId, meta }] };
            } catch (e) {
              return state;
            }
          },
          buildLocationData(context, scope, previous) {
            if (scope !== 'turn' || context.state === undefined) return null;
            if (previous && previous.kind === 'turn' && previous.turn === context.state.turn
              && previous.key === TURN_KEY && previous.value.cards === context.state.cards) return previous;
            return { kind: 'turn', turn: context.state.turn, key: TURN_KEY, value: { cards: context.state.cards } };
          },
        };

        /**
         * 一轮回答末尾显示哪些卡。卡片是给用户看「他要的那个结果」的, 助理为了找答案顺手查的东西不该推到他面前
         * (用户 12-16 两次: 回复下面内容异常多; 助理老把跟进卡片推给我看, 但我没有要看)。
         *   · 写入类(回执、起草的报价 / PI、选项卡、确认单、邮件草稿、文件、撤销)全部保留: 每一张都是办成或待他定的一件事;
         *   · 选择卡只在它是这一轮最后一张时显示(后面已经办了别的 = 问题已过去);
         *   · 这一轮办了事(有上面两类卡) → 查询卡一张都不显示: 那些是办事前的准备;
         *   · 这一轮查了很多次(超过 4 次) → 也不显示: 这是在做分析, 答案在文字里;
         *   · 其余(最多查了 4 次): 留最后三张不同种类的查询卡(如「看看某客户」= 客户 + 邮件 + 报价)。今日待办 / 跟进清单是助理最爱顺手查的背景, 只有这一轮查的全是它们(= 用户问的就是这个)才显示;
         *   · 空结果只在它是唯一一张时显示;
         *   · 同一轮里写了又被助理自己撤掉的, 回执和撤销都不显示。
         */
        function pickTurnCards(cards) {
          const isWrite = (m) => m.kind === 'receipt' || m.kind === 'draft' || m.kind === 'drafts' || m.kind === 'undone' || m.kind === 'pending' || m.kind === 'file' || m.kind === 'quote_form' || m.kind === 'fill' || (m.kind === 'doc' && m.change_id);
          const isEmpty = (m) => m.kind === 'empty' || ((m.kind === 'emails' || m.kind === 'docs' || m.kind === 'inquiries' || m.kind === 'review' || m.kind === 'followups' || m.kind === 'outreach' || m.kind === 'radar') && !arr(m.items).length)
            || (m.kind === 'prices' && !arr(m.models).length && !arr(m.options).length && !arr(m.accessories).length);
          const isBackground = (m) => m.kind === 'today' || m.kind === 'followups';
          const keep = new Set();
          const readIdx = [];
          // 助理在同一轮里自己又撤掉的写入, 结果等于没发生: 原回执和「已撤销」那一行都不显示, 只留最后算数的
          // (生产记录 12-17: 一条跟进先记成两条、撤两条、合并重记, 用户看到三张回执加两行撤销)。
          const gone = new Set();
          cards.forEach((c, i) => {
            const m = c.meta;
            if (m.kind !== 'undone' || !m.change_id) return;
            const j = cards.findIndex((x, k) => k < i && x.meta.kind !== 'undone' && x.meta.change_id === m.change_id);
            if (j >= 0) { gone.add(i); gone.add(j); }
          });
          cards.forEach((c, i) => {
            const m = c.meta;
            if (gone.has(i)) return;
            if (isWrite(m)) keep.add(i);
            else if (m.kind === 'choose') { if (i === cards.length - 1) keep.add(i); }
            else readIdx.push(i);
          });
          if (keep.size || readIdx.length > 4) return cards.filter((_c, i) => keep.has(i));
          const onlyBackground = readIdx.every((i) => isBackground(cards[i].meta) || isEmpty(cards[i].meta));
          const seen = new Set();
          for (let k = readIdx.length - 1; k >= 0 && seen.size < 3; k--) {
            const m = cards[readIdx[k]].meta;
            if (isEmpty(m) && cards.length > 1) continue;
            if (isBackground(m) && !onlyBackground) continue;
            if (seen.has(m.kind)) continue;
            seen.add(m.kind); keep.add(readIdx[k]);
          }
          return cards.filter((_c, i) => keep.has(i));
        }

        function TurnCardsInner({ turn, seq, t, inputActions, sessionId }) {
          const data = turn && turn.data && typeof turn.data.get === 'function' ? turn.data.get(TURN_KEY) : undefined;
          const limit = (turn && turn.end && turn.end.seq) || seq || Number.POSITIVE_INFINITY;
          const cards = arr(data && data.cards).filter((c) => c.seq <= limit);
          const last = cards.length ? cards[cards.length - 1] : null;
          useEffect(() => {
            if (!last || !sessionId) return;
            const m = last.meta;
            if (m.kind === 'receipt' && m.customer && m.action !== 'dismiss_inquiry') noteFocus(sessionId, last.seq, { customer: m.customer, project: m.project || null });
            else if (m.kind === 'customer') noteFocus(sessionId, last.seq, { customer: m.name, project: null });
            // 侧栏的会话标记范围放宽: 这一轮里最后一张写着单个客户的卡(回执 / 客户 / 单据 / 邮件 / 草稿…)都记下
            for (let i = cards.length - 1; i >= 0; i--) {
              const x = cards[i].meta, name = x && (x.kind === 'customer' ? x.name : typeof x.customer === 'string' ? x.customer : '');
              if (name) { rememberTag(sessionId, name); break; }
            }
          }, [last, sessionId]);
          if (!cards.length) return null;
          const shown = pickTurnCards(cards);
          const folded = cards.length - shown.length;
          return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6, margin: '6px 0' } },
            shown.map((c) => h(Boundary, { key: c.callId }, renderCard(c.meta, t, inputActions))),
            folded > 1 ? h('div', { className: 'rgbsd rgbsd-ter', style: { fontSize: 12 } }, t('turn.more', { n: folded })) : null);
        }
        const TurnCards = (props) => h(Boundary, null, h(TurnCardsInner, props));

        // ---------- 输入框上方一条 ----------
        // ---------- 新会话的提示按钮 ----------
        // 先做过「每个功能一个、分五组」, 用户看后说太多, 定为下面七个(12-17)。只列这个账号在 CRM 里办得了的(与 lib/tools.js 的 NEED 同一组条件)。
        // send = 点了直接发出去(不需要补内容的查询); 否则把一句带(括号占位)的话填进输入框, 补完再发。
        // 每种账号各一套(用户 12-17 定按角色分): 要调某个角色的按钮, 改 STARTER_SETS 里那一行的清单和顺序就行。
        const STARTER_DEFS = {
          newCustomer: { need: 'write' }, newProject: { need: 'write' }, mail: { need: 'crm', send: true, mod: 'email' }, price: { need: 'any', mod: 'quote' }, quote: { need: 'any', mod: 'quote' }, revise: { need: 'any', mod: 'quote' }, outreach: { need: 'crm' },
          transfer: { need: 'transfer' }, approvals: { need: 'approve', send: true, count: 'approvals', mod: 'quote' }, priceChange: { need: 'edit_prices', mod: 'quote' },
        };
        const STARTER_SETS = {
          sales: ['newCustomer', 'newProject', 'mail', 'price', 'quote', 'revise', 'outreach'],
          lead: ['newCustomer', 'newProject', 'mail', 'price', 'quote', 'revise', 'outreach', 'transfer'],
          inquiry: ['approvals', 'price', 'quote', 'revise', 'priceChange'],
          admin: ['approvals', 'mail', 'price', 'quote', 'revise', 'outreach'],
        };
        const starterSet = (me) => STARTER_SETS[me.role === 'admin' ? 'admin' : me.role === 'inquiry' ? 'inquiry' : me.is_lead ? 'lead' : 'sales'];
        const starterAllowed = (need, me) => {
          const can = me.can || {};
          if (need === 'any') return true;
          if (need === 'crm') return me.role !== 'inquiry';
          if (need === 'assign') return !!(can.assign_inquiry || can.transfer);
          return !!can[need];
        };
        function Starters({ me, t, inputActions }) {
          // 清单按角色给; 权限这一层照留(角色清单里的事这个账号实际办不了时不显示, 例如权限在 CRM 里被调过)
          const list = starterSet(me).map((k) => ({ k, ...STARTER_DEFS[k] })).filter((x) => starterAllowed(x.need, me) && (!x.mod || modOn(me, x.mod)));
          const counts = me.counts || {};
          if (!list.length) return null;
          return h(React.Fragment, null,
            h('span', { className: 'rgbsd-grow', style: { flexBasis: '100%', height: 0 } }),
            h('div', { className: 'rgbsd-chips' }, list.map((x) => h('button', {
              key: x.k, type: 'button', className: 'rgbsd-chip', title: x.send ? undefined : t(`st.${x.k}.d`),
              onClick: () => (x.send ? say(inputActions, sayT(t, `st.${x.k}.d`)) : inputActions.setDraft(t(`st.${x.k}.d`))),
            }, h(Icon, { name: SLASH_ICON[x.k] || 'desk', size: 13 }), t(`st.${x.k}`), x.count && counts[x.count] ? h('span', { className: 'rgbsd-num rgbsd-warn', style: { marginLeft: 6 } }, counts[x.count]) : null))));
        }

        // ---------- 输入框里的候选(用户 12-17: 「@」和「/」都做) ----------
        // DSH 只在打「@」或「/」时弹候选。「@」: 自己名下的客户 / 项目 / 型号, 选中把准确名称填进去(助理就不会认错);
        // 「/」: 这个账号能办的常用事, 选中把那句话填进输入框(括号里的由用户补)。数据取首页和价格表那两份, 各缓存几分钟。
        const cached = (ms, load) => { let at = 0, p = null; return () => { if (!p || Date.now() - at > ms) { at = Date.now(); p = load().catch(() => { p = null; return null; }); } return p; }; };
        const atHome = cached(2 * 60 * 1000, () => api('/home'));
        const atTable = cached(10 * 60 * 1000, () => api('/price-table'));
        const iconOf = (name) => (props) => h(Icon, { name, size: (props && props.size) || 16, className: props && props.className });
        const AT_ICON = { customer: iconOf('customer'), project: iconOf('project'), model: iconOf('model') };
        const SLASH_ICON = { newCustomer: 'customer', newProject: 'project', mail: 'mail', price: 'price', quote: 'quote', revise: 'pen', outreach: 'mail', transfer: 'swap', approvals: 'approve', priceChange: 'price', log: 'follow', today: 'follow' };
        const SLASH_DEFS = { ...STARTER_DEFS, log: { need: 'write' }, today: { need: 'crm' } };
        const SLASH_ORDER = ['quote', 'revise', 'price', 'log', 'today', 'mail', 'newCustomer', 'newProject', 'outreach', 'transfer', 'approvals', 'priceChange'];
        const hit = (q, ...fields) => !q || fields.some((f) => text(f).toLowerCase().includes(q));
        const connected = () => { const c = conn.get(); return c.status === 'ready' && c.connected ? (c.me || {}) : null; };
        const atSource = {
          trigger: '@', name: 'rgbs-crm', order: 20, showGroupTitle: false,
          async candidates(_session, req) {
            const me = connected();
            if (!me) return [];
            const q = text(req.query).trim().toLowerCase();
            const [home, table] = await Promise.all([me.role === 'inquiry' ? null : atHome(), modOn(me, 'quote') ? atTable() : null]);
            if (req.signal && req.signal.aborted) return [];
            const out = [];
            const customers = arr(home && home.customers && home.customers.items).filter((c) => hit(q, c.name, c.country)).slice(0, q ? 6 : 4);
            customers.forEach((c) => out.push({ name: text(c.name), description: [text(c.country || c.region), c.open_projects ? tr('at.open', { n: c.open_projects }) : ''].filter(Boolean).join(' · '), icon: AT_ICON.customer, section: tr('at.customers'), value: `c:${text(c.name)}` }));
            const projects = arr(home && home.projects && home.projects.items).filter((x) => hit(q, x.project, x.customer)).slice(0, q ? 5 : 3);
            projects.forEach((x) => out.push({ name: text(x.project), description: text(x.customer), icon: AT_ICON.project, section: tr('at.projects'), value: `p:${text(x.customer)} 的项目 ${text(x.project)}` }));
            if (q) {
              const models = [];
              arr(table && table.series).forEach((fam) => arr(fam.rows).forEach((r) => { if (!r.half && hit(q, r.model, fam.family, r.version, `p${r.pitch}`)) models.push({ fam, r }); }));
              models.slice(0, 6).forEach(({ fam, r }) => out.push({ name: text(r.model), description: [`${text(fam.family)} P${r.pitch}`, text(r.version)].filter(Boolean).join(' · '), icon: AT_ICON.model, section: tr('at.models'), value: `m:${text(r.model)}` }));
            }
            return out;
          },
          // 填进输入框的名字来自 CRM(可能源自客户来信): 去掉换行和括号引号、限长; 用户发出前看得见
          onPick(pick) { return { text: `${text(pick.candidate.value).slice(2).replace(/[\r\n\t<>{}\[\]`"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)} ` }; },
        };
        const slashSource = {
          trigger: '/', name: 'rgbs-desk', order: 20, showGroupTitle: true,
          async candidates(_session, req) {
            const me = connected();
            if (!me || req.position !== 'leading') return [];
            const q = text(req.query).trim().toLowerCase();
            return SLASH_ORDER.filter((k) => starterAllowed(SLASH_DEFS[k].need, me) && (!SLASH_DEFS[k].mod || modOn(me, SLASH_DEFS[k].mod)) && hit(q, k, tr(`st.${k}`), tr(`st.${k}.d`)))
              .map((k) => ({ name: tr(`st.${k}`), description: tr(`st.${k}.d`), icon: iconOf(SLASH_ICON[k]), section: tr('slash.title'), value: k }));
          },
          onPick(pick) { const k = text(pick.candidate.value); return SLASH_DEFS[k] ? { text: tr(`st.${k}.d`) } : undefined; },
        };
        if (PREVIEW.capture) PREVIEW.capture.triggers = { atSource, slashSource };
        try {
          ctx.inject(['inputTriggers'], (c) => {
            if (!c.inputTriggers || typeof c.inputTriggers.registerSource !== 'function') return; // 这版 DSH 没有输入候选服务: 不出候选, 其余照常
            c.effect(() => c.inputTriggers.registerSource(atSource));
            c.effect(() => c.inputTriggers.registerSource(slashSource));
          });
        } catch (e) {
          try { console.warn('[rgbs-sales-desk] input triggers failed:', e); } catch (e2) { /* 无 console */ }
        }

        function StripInner({ useSession, inputActions, sessionId, t }) {
          const c = useStore(conn);
          const blank = useSession((s) => !!s.blank);
          const f = useStore(focus)[sessionId];
          useEffect(() => { loadConn(false); }, []);
          if (c.status !== 'ready') return null;
          if (!c.connected) {
            return h('div', { className: 'rgbsd rgbsd-strip' },
              h('span', { className: 'rgbsd-dot rgbsd-dot-off' }), h('span', null, t('disconnected')),
              h('button', { type: 'button', className: 'rgbsd-chip', onClick: () => nav.open && nav.open() }, t('connect.go')));
          }
          const me = c.me || {};
          const counts = me.counts || {};
          return h('div', { className: 'rgbsd rgbsd-strip' },
            h('span', { className: 'rgbsd-dot' }),
            h('span', null, who(me, t)),
            h('span', { className: 'rgbsd-ter' }, t('connected')),
            f && f.customer ? h('span', { className: 'rgbsd-row', style: { gap: 4 } },
              h('span', { className: 'rgbsd-ter' }, `${t('focus')}：`),
              h('span', { className: 'rgbsd-wrap', style: { color: 'var(--dsw-alias-label-primary)' } }, [f.customer, f.project].filter(Boolean).join(' › ')),
              h('button', { type: 'button', className: 'rgbsd-x', 'aria-label': t('focus.clear'), onClick: () => { const next = { ...focus.get() }; next[sessionId] = { seq: Number.MAX_SAFE_INTEGER }; focus.set(next); } }, '×')) : null,
            blank ? h(Starters, { me, t, inputActions }) : null);
        }
        const Strip = (props) => h(Boundary, null, h(StripInner, props));

        // ---------- 主区「今日」页 ----------
        /** 有 Key 但 CRM 一时连不上: 说清楚 Key 还在、不用重填, 给一个重试(不出填 Key 的表单, 免得以为 Key 掉了)。 */
        // v0.32(用户 12-28): 连不上也要有出路——地址填错了(或那台 CRM 已经不在了)光重试没用, 所以写明正在连哪个地址(不是公司正式地址时), 并可以就地换 Key / 地址。
        function Unreachable({ t, state, bare }) {
          const [busy, setBusy] = useState(false);
          const [change, setChange] = useState(!!PREVIEW.connChange);
          const retry = () => { if (busy) return; setBusy(true); loadConn(true).then(() => setBusy(false), () => setBusy(false)); };
          const url = text((state && state.base_url) || '').replace(/\/+$/, ''), custom = url && url !== OFFICIAL_URL;
          return h(React.Fragment, null,
            h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert', style: { marginTop: 20 } },
              h('span', { className: 'rgbsd-wrap rgbsd-grow' }, t('conn.down'), custom ? ` ${t('conn.at', { url })}` : ''),
              h('button', { type: 'button', className: 'rgbsd-btn', disabled: busy, onClick: retry }, busy ? t('loading') : t('retry')),
              change ? null : h('button', { type: 'button', className: 'rgbsd-btn', onClick: () => setChange(true) }, t('conn.change'))),
            change ? h('div', { style: { marginTop: bare ? 14 : 0 } }, h(ConnectForm, { t, state: { base_url: OFFICIAL_URL }, bare, title: t('conn.change') })) : null);
        }
        function ConnectForm({ t, state, bare, title }) {
          const [key, setKey] = useState('');
          const [url, setUrl] = useState(state.base_url || '');
          const [busy, setBusy] = useState(false);
          const [error, setError] = useState(state.error || '');
          const submit = (e) => {
            e.preventDefault();
            if (busy || !key.trim()) return;
            setBusy(true); setError('');
            api('/connect', { key: key.trim(), base_url: url.trim() }).then(
              (s) => { dropSnap(); conn.set({ status: 'ready', ...s }); },
              (err) => { setError(err.message); setBusy(false); });
          };
          return h('form', { className: 'rgbsd-form', onSubmit: submit },
            bare ? null : h('h2', { className: 'rgbsd-title', style: { margin: 0 } }, title || t('connect.title')),
            h('p', { className: 'rgbsd-sec', style: { margin: bare ? 0 : '6px 0 0' } }, t('connect.lead')),
            h('label', { className: 'rgbsd-field' }, h('span', null, t('connect.key')),
              h('input', { className: 'rgbsd-input', type: 'password', autoComplete: 'off', spellCheck: false, value: key, placeholder: 'rgbs_…', onChange: (e) => setKey(e.target.value) })),
            webUrl(url.trim()) ? h('a', { href: `${url.trim().replace(/\/+$/, '')}/desk-key`, target: '_blank', rel: 'noreferrer', className: 'rgbsd-ter', style: { fontSize: 12, display: 'inline-block', marginTop: 6 } }, `${t('connect.get')} ↗`) : null,
            h('label', { className: 'rgbsd-field' }, h('span', null, t('connect.advanced')),
              h('input', { className: 'rgbsd-input', type: 'url', autoComplete: 'off', spellCheck: false, value: url, onChange: (e) => setUrl(e.target.value) })),
            error ? h('div', { className: 'rgbsd-banner rgbsd-wrap', role: 'alert' }, error) : null,
            h('div', { style: { marginTop: 16 } },
              h('button', { type: 'submit', className: 'rgbsd-btn rgbsd-btn-primary', disabled: busy || !key.trim() }, busy ? t('connect.submitting') : t('connect.submit'))));
        }

        /**
         * 业务台首页(用户 12-16: 原来只有跟进提醒; 定位 = 今天的工作台 + 我的业务概览, 另加价格表查看)。
         * 每一块 = 标题 + 分段切换 + 翻页清单; 点一行 = 把这件事交给助理(开一段对话)。某一块账号没有权限(如询价组没有客户)就不出现。
         */
        function Panel({ title, icon, count, tabs, tab, onTab, extra, children }) {
          return h('section', { className: 'rgbsd-panel' },
            h('div', { className: 'rgbsd-panel-top' },
              icon ? h(Icon, { name: icon, size: 16, className: 'rgbsd-panel-ic' }) : null,
              h('h2', { className: 'rgbsd-panel-h' }, title),
              count != null ? h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12 } }, count) : null,
              h('span', { className: 'rgbsd-grow' }),
              extra || null,
              tabs && tabs.length > 1 ? h(Seg, { value: tab, options: tabs, onPick: onTab }) : null),
            children);
        }
        const Blank = ({ children }) => h('div', { className: 'rgbsd-ter', style: { padding: '8px 0' } }, children);

        function MailPanel({ data, t, ask, go }) {
          const inq = arr(data.inquiries && data.inquiries.items), waiting = inq.filter((x) => !x.replied);
          const recent = arr(data.emails && data.emails.items), review = arr(data.review && data.review.items);
          const [tab, setTab] = useState(waiting.length ? 'wait' : 'recent');
          const tabs = [{ value: 'wait', label: t('home.mail.wait', { n: waiting.length }) }, { value: 'recent', label: t('home.mail.recent') }, { value: 'review', label: t('home.mail.review', { n: review.length }) }];
          const row = (key, who, tag, subject, summary, date, onClick) => h('button', { key, type: 'button', className: 'rgbsd-item', onClick },
            h('div', { className: 'rgbsd-row', style: { flexWrap: 'nowrap' } },
              h('span', { className: 'rgbsd-name rgbsd-one rgbsd-grow' }, who), tag || null,
              h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12, flex: 'none' } }, day(date))),
            h('div', { className: 'rgbsd-one', style: { fontSize: 13 } }, subj(subject)),
            summary ? h('div', { className: 'rgbsd-sec rgbsd-one', style: { fontSize: 12 } }, text(summary)) : null);
          const open = (x) => () => (x.email_id ? go.mail(x.email_id) : ask(sayT(t, 'mail.open.say', { date: day(x.sent_at), subject: subj(x.subject).slice(0, 40), id: x.email_id })));
          const list = tab === 'wait' ? waiting.map((x) => row(x.thread_key, text(x.company || x.from_name || x.from_addr), h('span', { className: 'rgbsd-warn', style: { fontSize: 12, flex: 'none' } }, t('inq.days', { n: x.days })), x.subject, x.summary, x.sent_at, open(x)))
            : tab === 'recent' ? recent.map((x) => row(x.email_id, text(x.customer || x.party || x.from), x.filed === false ? h('span', { className: 'rgbsd-badge rgbsd-t-d' }, t('mail.unfiled')) : null, x.subject, x.summary, x.sent_at, open(x)))
              : review.map((x) => row(x.thread_key, text(x.customer), null, x.subject, x.summary, x.sent_at, () => ask(sayT(t, 'starter.review'))));
          return h(Panel, { title: t('home.mail'), icon: 'mail', tabs, tab, onTab: setTab },
            list.length ? h(Paged, { key: tab, className: 'rgbsd-list', size: 4 }, list) : h(Blank, null, t(`home.mail.none.${tab}`)));
        }

        /** 等我审批(询价组 / 管理员): 首页直接列出概要, 点一行让助理调出明细, 批准 / 退回在对话里办(要点确认)。 */
        function ApprovalsPanel({ data, t, go }) {
          const items = arr(data.approvals && data.approvals.items);
          const rows = items.map((x) => {
            const v = { kind: t(x.type === 'pi' ? 'appr.pi' : 'appr.quote'), no: text(x.no) };
            return h('button', { key: `${x.type}${x.no}`, type: 'button', className: 'rgbsd-item', onClick: () => go.approval(x) },
              h('div', { className: 'rgbsd-row', style: { flexWrap: 'nowrap' } },
                h('span', { className: 'rgbsd-badge rgbsd-t-d', style: { flex: 'none' } }, v.kind),
                h('span', { className: 'rgbsd-name rgbsd-one' }, text(x.customer)),
                h('span', { className: 'rgbsd-ter rgbsd-num rgbsd-one rgbsd-grow', style: { fontSize: 12 } }, v.no),
                h('span', { className: 'rgbsd-num', style: { fontWeight: 600, flex: 'none' } }, usd(x.total_usd))),
              h('div', { className: 'rgbsd-row', style: { flexWrap: 'nowrap', fontSize: 12 } },
                h('span', { className: 'rgbsd-sec rgbsd-one rgbsd-grow' }, [text(x.title), text(x.created_by)].filter(Boolean).join(' · ')),
                x.has_placeholder ? h('span', { className: 'rgbsd-err', style: { flex: 'none' } }, t('appr.ask')) : null,
                x.discount_usd ? h('span', { className: 'rgbsd-warn rgbsd-num', style: { flex: 'none' } }, t('appr.discount', { n: x.discount_usd }))
                  : x.below_guide ? h('span', { className: 'rgbsd-warn', style: { flex: 'none' } }, t('appr.below')) : null,
                h('span', { className: 'rgbsd-ter rgbsd-num', style: { flex: 'none' } }, day(x.created_at))));
          });
          return h(Panel, { title: t('home.kpi.approve'), icon: 'approve', count: ((data.approvals && data.approvals.total) || items.length) || null, extra: h(OpenLink, { url: data.approvals && data.approvals.url, t }) },
            rows.length ? h(Paged, { className: 'rgbsd-list', size: 5 }, rows) : h(Blank, null, t('appr.empty')));
        }

        function DocsPanel({ data, t, go }) {
          const quotes = arr(data.quotes && data.quotes.items).filter((x) => !/作废|void/i.test(text(x.status_label)));
          const todo = quotes.filter((x) => /草稿|draft/i.test(text(x.status_label)));
          const pis = arr(data.pis && data.pis.items).filter((x) => !/作废|void/i.test(text(x.status_label)));
          const [tab, setTab] = useState(todo.length ? 'todo' : 'quotes');
          const tabs = [{ value: 'todo', label: t('home.docs.todo', { n: todo.length }) }, { value: 'quotes', label: t('home.docs.quotes') }, { value: 'pis', label: t('home.docs.pis') }];
          const src = tab === 'todo' ? todo : tab === 'quotes' ? quotes : pis;
          const rows = src.map((x) => {
            const no = x.pi_no || x.quote_no;
            const warn = /待审批|已退回|pending|rejected/i.test(text(x.approval_label)) || x.has_placeholder;
            return h('button', { key: `${no}-${x.version}`, type: 'button', className: 'rgbsd-item', onClick: () => go.doc(text(no), x.pi_no ? 'pi' : 'quote') },
              h('div', { className: 'rgbsd-row', style: { flexWrap: 'nowrap' } },
                h('span', { className: 'rgbsd-name rgbsd-one' }, text(x.customer)),
                h('span', { className: 'rgbsd-ter rgbsd-num rgbsd-one rgbsd-grow', style: { fontSize: 12 } }, `${text(no)}${x.version > 1 ? ` V${x.version}` : ''}`),
                h('span', { className: 'rgbsd-num', style: { fontWeight: 600, flex: 'none' } }, usd(x.total_usd))),
              h('div', { className: 'rgbsd-row', style: { flexWrap: 'nowrap', fontSize: 12 } },
                h('span', { className: 'rgbsd-sec rgbsd-one rgbsd-grow' }, text(x.title || x.pay_term)),
                h('span', { className: warn ? 'rgbsd-warn' : 'rgbsd-ter', style: { flex: 'none' } }, [text(x.status_label), text(x.approval_label)].filter(Boolean).join(' · ')),
                h('span', { className: 'rgbsd-ter rgbsd-num', style: { flex: 'none' } }, day(x.created_at))));
          });
          return h(Panel, { title: t('home.docs'), icon: 'quote', tabs, tab, onTab: setTab },
            rows.length ? h(Paged, { key: tab, className: 'rgbsd-list', size: 5 }, rows) : h(Blank, null, t(`home.docs.none.${tab}`)));
        }

        function WorkPanel({ data, t, ask, go }) {
          const due = arr(data.followups && data.followups.items), all = arr(data.projects && data.projects.items), customers = arr(data.customers && data.customers.items);
          const [tab, setTab] = useState(due.length ? 'due' : 'customers');
          const tabs = [{ value: 'due', label: t('home.work.due', { n: (data.followups && data.followups.total) || due.length }) }, { value: 'projects', label: t('home.work.projects') }, { value: 'customers', label: t('home.work.customers') }];
          const pick = (x) => (x.customer_id ? go.customer(x.customer_id, x.customer, x.project_id) : ask(sayT(t, 'row.ask', { customer: x.customer, project: x.project, id: x.project_id })));
          const projects = [...all].sort((x, y) => (y.days_since || 0) - (x.days_since || 0));
          return h(Panel, { title: t('home.work'), icon: 'customer', tabs, tab, onTab: setTab },
            tab === 'customers'
              ? (customers.length ? h(Paged, { key: tab, className: 'rgbsd-list', size: 6 }, customers.map((c) => h('button', { key: c.customer_id, type: 'button', className: 'rgbsd-item', onClick: () => go.customer(c.customer_id, c.name) },
                h('div', { className: 'rgbsd-row', style: { flexWrap: 'nowrap' } },
                  h('span', { className: levelClass(c.level) }, c.level),
                  h('span', { className: 'rgbsd-name rgbsd-one rgbsd-grow' }, text(c.name)),
                  h('span', { className: 'rgbsd-ter rgbsd-one', style: { fontSize: 12, flex: 'none', maxWidth: '45%' } }, [text(c.country || c.region), c.open_projects ? t('home.work.open', { n: c.open_projects }) : ''].filter(Boolean).join(' · ')))))) : h(Blank, null, t('home.work.none.customers')))
              : ((tab === 'due' ? due : projects).length ? h(FollowRows, { key: tab, items: tab === 'due' ? due : projects, onPick: pick }) : h(Blank, null, t(tab === 'due' ? 'today.dueEmpty' : 'home.work.none.projects'))));
        }

        /**
         * 价格表(用户 12-16: 价格表做成一个入口, 点进去像报价系统一样看价格表)。与 CRM 网页「标准价格」同一份数据、同一种看法:
         * 产品价格(系列 → 型号一行、分组列) / 增值项目 / 控制器与配件。只读; null = 需询价, 没有这一格 = 不提供。
         */
        const BASIS_UNIT = { sqm: '/㎡', unit: '/个', set: '/套' };
        function PricesView({ t, me }) {
          const [data, setData] = useState(PREVIEW.table || snap.table || null);
          const [error, setError] = useState('');
          const [tab, setTab] = useState(PREVIEW.tableTab || 'models');
          const [family, setFamily] = useState('');
          const [q, setQ] = useState('');
          const [vendor, setVendor] = useState('');
          const load = useCallback(() => { setError(''); fresh('table', () => api('/price-table'), setData, (e) => setError(e.message)); }, []);
          useEffect(() => { if (!PREVIEW.table) load(); }, [load]);
          if (error) return h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: load }, t('retry')));
          if (!data) return h('div', { className: 'rgbsd-ter', style: { marginTop: 20 } }, t('loading'));
          const series = arr(data.series), options = arr(data.options), accessories = arr(data.accessories);
          const word = q.trim().toLowerCase();
          const hit = (...parts) => !word || word.split(/\s+/).every((w) => parts.join(' ').toLowerCase().includes(w));
          const cur = series.find((x) => x.family === family) || series[0] || { family: '', cols: [], rows: [] };
          // 有搜索词时跨全部系列找, 列取这些系列用得到的并集
          const pool = word ? series : [cur];
          const rows = pool.flatMap((sr) => arr(sr.rows).filter((r) => hit(sr.family, r.model, r.version, r.pitch != null ? `p${r.pitch}` : '')).map((r) => ({ ...r, family: sr.family })));
          const usedCols = new Set(pool.flatMap((sr) => arr(sr.cols)));
          const cols = arr(data.columns).filter((c) => usedCols.has(c.code) && rows.some((r) => c.code in r.cells));
          const groups = [];
          for (const c of cols) { const last = groups[groups.length - 1]; if (last && last.name === c.group) last.n++; else groups.push({ name: c.group, n: 1 }); }
          const groupEnd = new Set(); { let k = 0; for (const g of groups) { k += g.n; groupEnd.add(cols[k - 1] && cols[k - 1].code); } }
          const num = (v, pct) => (pct ? `${v}%` : Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 }));
          const cell = (r, c) => (!(c.code in r.cells) ? h('span', { className: 'rgbsd-pt-na' }, '—')
            : r.cells[c.code] == null ? h('span', { className: 'rgbsd-pt-ask' }, t('price.ask')) : num(r.cells[c.code], c.pct));
          const vendors = [...new Set(accessories.map((x) => text(x.vendor)).filter(Boolean))];
          const accRows = accessories.filter((x) => (!vendor || x.vendor === vendor) && hit(x.vendor, x.category, x.model, x.spec));
          const optRows = options.filter((x) => hit(x.name, x.families));
          const crmUrl = text(data.url);
          const search = h('input', { className: 'rgbsd-input rgbsd-pt-search', value: q, placeholder: t(tab === 'models' ? 'pt.ph.models' : tab === 'options' ? 'pt.ph.options' : 'pt.ph.acc'), 'aria-label': t('home.price'), onChange: (e) => setQ(e.target.value) });
          const price = (v, unit) => (v == null ? h('span', { className: 'rgbsd-pt-ask' }, t('price.ask')) : h(React.Fragment, null, usd(v), unit ? h('span', { className: 'rgbsd-ter', style: { fontWeight: 400 } }, unit) : null));
          return h('div', { className: 'rgbsd-enter' },
            h(PageHead, { title: t('pt.title'), note: text(data.note) }, webUrl(crmUrl) ? h('a', { className: 'rgbsd-btn rgbsd-btn-m', href: crmUrl, target: '_blank', rel: 'noreferrer', style: { textDecoration: 'none' } }, h(Icon, { name: 'external', size: 15 }), t('card.open')) : null),
            h('div', { className: 'rgbsd-tb' },
              h(Seg, { value: tab, onPick: (v) => { setTab(v); setQ(''); }, options: [
                { value: 'models', label: t('pt.tab.models', { n: series.reduce((n, x) => n + arr(x.rows).length, 0) }) },
                { value: 'options', label: t('pt.tab.options', { n: options.length }) },
                { value: 'acc', label: t('pt.tab.acc', { n: accessories.length }) }] }),
              h('span', { className: 'rgbsd-grow' }), search),
            tab === 'models' ? h(React.Fragment, null,
              h('div', { className: 'rgbsd-pills' }, series.map((x) => h('button', { key: x.family, type: 'button', className: 'rgbsd-pill', 'aria-pressed': !word && x.family === cur.family, onClick: () => { setFamily(x.family); setQ(''); } },
                text(x.family), h('span', { className: 'rgbsd-pill-n' }, arr(x.rows).length)))),
              h('div', { className: 'rgbsd-pt-legend' },
                h('span', { className: 'rgbsd-pt-ask' }, t('price.ask')), h('span', null, t('pt.legend.ask')),
                h('span', { className: 'rgbsd-pt-na' }, '—'), h('span', null, t('pt.legend.na')),
                h('span', { className: 'rgbsd-grow' }),
                h('span', null, word ? t('pt.found', { n: rows.length }) : t('pt.count', { family: text(cur.family), n: rows.length }))),
              rows.length ? h('div', { className: 'rgbsd-pt-wrap' }, h('table', { className: 'rgbsd-pt' },
                h('thead', null,
                  h('tr', null, h('th', { className: 'rgbsd-pt-model', rowSpan: 2 }, t('pt.model')), groups.map((g, i) => h('th', { key: i, colSpan: g.n, className: 'rgbsd-pt-group' }, g.name))),
                  h('tr', null, cols.map((c) => h('th', { key: c.code, className: groupEnd.has(c.code) ? 'rgbsd-pt-end' : '' }, c.label, c.unit ? h('span', { className: 'rgbsd-pt-unit' }, c.unit) : null)))),
                h('tbody', null, rows.map((r) => h('tr', { key: r.model },
                  h('td', { className: 'rgbsd-pt-model' },
                    h('div', { className: 'rgbsd-row', style: { gap: 6, flexWrap: 'nowrap' } },
                      h('b', null, text(r.model)), r.pitch != null ? h('span', { className: 'rgbsd-ter rgbsd-num' }, `P${r.pitch}`) : null,
                      r.half ? h('span', { className: 'rgbsd-badge rgbsd-t-d' }, t('pt.half')) : null),
                    h('div', { className: 'rgbsd-ter rgbsd-one', style: { fontSize: 11 } }, word ? `${text(r.family)} · ${text(r.version)}` : text(r.version))),
                  cols.map((c) => h('td', { key: c.code, className: `${groupEnd.has(c.code) ? 'rgbsd-pt-end' : ''} ${c.code === 'price_usd' ? 'rgbsd-pt-main' : ''}` },
                    cell(r, c), c.code === 'price_usd' && r.cells.price_usd != null ? h('span', { className: 'rgbsd-pt-unit' }, text(r.unit)) : null))))))) : h(Blank, null, t('price.none')))
              : tab === 'options' ? (optRows.length ? h('div', { className: 'rgbsd-pt-wrap' }, h('table', { className: 'rgbsd-pt rgbsd-pt-flat' },
                h('thead', null, h('tr', null, h('th', { className: 'rgbsd-pt-l' }, t('pt.opt.name')), h('th', { className: 'rgbsd-pt-l' }, t('pt.opt.families')), h('th', null, t('pt.price')))),
                h('tbody', null, optRows.map((x, i) => h('tr', { key: i },
                  h('td', { className: 'rgbsd-pt-l' }, h('b', null, text(x.name))),
                  h('td', { className: 'rgbsd-pt-l rgbsd-sec', style: { whiteSpace: 'normal' } }, text(x.families) === '*' ? t('pt.opt.all') : text(x.families).split(',').join('、')),
                  h('td', { className: 'rgbsd-pt-main' }, x.per_model ? h('span', { className: 'rgbsd-ter', style: { fontWeight: 400 } }, t('pt.opt.perModel')) : price(x.price_usd, BASIS_UNIT[x.basis] || ''))))))) : h(Blank, null, t('price.none')))
                : h(React.Fragment, null,
                  h('div', { className: 'rgbsd-pills' },
                    h('button', { type: 'button', className: 'rgbsd-pill', 'aria-pressed': !vendor, onClick: () => setVendor('') }, t('pt.acc.all')),
                    vendors.map((v) => h('button', { key: v, type: 'button', className: 'rgbsd-pill', 'aria-pressed': vendor === v, onClick: () => setVendor(v) }, v, h('span', { className: 'rgbsd-pill-n' }, accessories.filter((x) => x.vendor === v).length)))),
                  accRows.length ? h(React.Fragment, null, h('div', { className: 'rgbsd-pt-wrap' }, h('table', { className: 'rgbsd-pt rgbsd-pt-flat' },
                    h('thead', null, h('tr', null, h('th', { className: 'rgbsd-pt-l' }, t('pt.acc.model')), h('th', { className: 'rgbsd-pt-l' }, t('pt.acc.category')), h('th', { className: 'rgbsd-pt-l' }, t('pt.acc.spec')), h('th', null, t('pt.price')))),
                    h(Paged, { as: 'tbody', key: `${vendor}|${word}`, size: 20 }, accRows.map((x, i) => h('tr', { key: i },
                      h('td', { className: 'rgbsd-pt-l' }, h('b', null, text(x.model)), h('span', { className: 'rgbsd-ter', style: { marginLeft: 6 } }, text(x.vendor))),
                      h('td', { className: 'rgbsd-pt-l rgbsd-sec' }, text(x.category)),
                      h('td', { className: 'rgbsd-pt-l rgbsd-sec', style: { whiteSpace: 'normal' } }, text(x.spec)),
                      h('td', { className: 'rgbsd-pt-main' }, price(x.price_usd, x.unit ? `/${text(x.unit)}` : ''))))))) ) : h(Blank, null, t('price.none'))));
        }

        function ChangesPanel({ data, t }) {
          const gone = useStore(undone);
          const changes = arr(data.changes && data.changes.items);
          return h(Panel, { title: t('home.changes'), icon: 'history', count: changes.length || null },
            changes.length ? h(Paged, { size: 7 }, changes.map((c) => {
              const off = c.undone || gone[c.change_id];
              const at = new Date(`${text(c.at).replace(' ', 'T')}Z`);
              return h('div', { key: c.change_id, className: 'rgbsd-static rgbsd-row' },
                h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12, flex: 'none' } }, `${at.toLocaleDateString([], { month: '2-digit', day: '2-digit' })} ${at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`),
                h('span', { className: `rgbsd-wrap rgbsd-grow ${off ? 'rgbsd-struck' : ''}`, style: { flexBasis: 200 } }, c.summary),
                off ? h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, t('card.undone')) : c.undoable === false ? null : h(UndoButton, { changeId: c.change_id, t }),
                h(OpenLink, { url: c.url, t }));
            })) : h(Blank, null, t('today.changesEmpty')));
        }

        function Today({ t, me }) {
          const [data, setData] = useState(PREVIEW.home || snap.home || null);
          const [error, setError] = useState('');
          const [hint, setHint] = useState('');
          const load = useCallback(() => {
            setError('');
            fresh('home', () => api('/home'), setData, (e) => setError(e.message));
          }, []);
          useEffect(() => { load(); }, [load]);
          const ask = (prompt) => { if (!startChat(prompt)) { setHint(t('copied')); setTimeout(() => setHint(''), 4000); } };
          // 点一行进的下一层页面(客户 / 单据 / 邮件), 一层压一层; 首页留在原地不卸掉, 退回来各栏翻到第几页都还在
          const [stack, setStack] = useState(PREVIEW.homeSub ? [PREVIEW.homeSub] : []);
          const push = (x) => setStack((l) => [...l, x]), pop = () => setStack((l) => l.slice(0, -1)), swap = (x) => setStack((l) => [...l.slice(0, -1), x]);
          const go = { list: (list) => push({ kind: 'list', list }), customer: (id, name, focus) => push({ kind: 'customer', id, name, focus }), doc: (no, type, approve) => push({ kind: 'doc', no, type, approve }), mail: (id) => push({ kind: 'mail', id }),
            // 侧栏里的独立页面(审批 / 销售数据 / A 级项目 / 新询盘): 能切过去就切过去, 切不了就当成首页的下一层
            page: (view, focus) => { if (!openPage(view, focus)) push({ kind: 'page', view }); },
            approval: (x) => (canCode(me) ? go.page('approvals', x ? { type: x.type === 'pi' ? 'pi' : 'quote', no: text(x.no) } : null) : x ? go.doc(text(x.no), x.type === 'pi' ? 'pi' : 'quote', true) : go.list('approvals')) };
          // 每一层都留着(下面的藏起来): 从清单点进客户再退回来, 清单的搜索词和翻到第几页都还在
          const layer = (x, i) => {
            const backLabel = i > 0 ? t('md.prev') : t('nav.home');
            return x.kind === 'page' ? h(PageLayer, { backLabel, onBack: pop }, h(x.view === 'approvals' ? ApprovalsView : x.view === 'bsales' ? BossSalesView : x.view === 'aupdates' ? BossUpdatesView : BossInquiriesView, { t }))
              : x.kind === 'list' ? h(HomeList, { t, kind: x.list, seed: data || {}, backLabel, onBack: pop, go })
              : x.kind === 'customer' ? h(CustomerDetail, { t, id: x.id, name: x.name, focus: x.focus, backLabel, onBack: pop })
                : x.kind === 'doc' ? h(DocDetail, { t, no: x.no, type: x.type, approve: x.approve, backLabel, onBack: pop, onOpen: (d) => swap({ kind: 'doc', ...d }) })
                  : h(MailDetail, { t, id: x.id, backLabel, onBack: pop, onMail: (id) => swap({ kind: 'mail', id }), onCustomer: (id, name) => go.customer(id, name) });
          };
          const sub = stack.length ? stack.map((x, i) => h('div', { key: `${i}:${x.kind}:${x.list || x.view || x.id || x.no}`, style: i < stack.length - 1 ? { display: 'none' } : undefined }, layer(x, i))) : null;
          if (error) return h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: load }, t('retry')));
          if (!data) return h('div', { className: 'rgbsd-ter', style: { marginTop: 20 } }, t('loading'));
          const who2 = data.me || me;
          const sales = who2.role !== 'inquiry';
          const mailOn = modOn(who2, 'email'), quoteOn = modOn(who2, 'quote'); // 模块没装: 相应的数字和按钮不出现
          const boss = isBoss(who2), sd = (boss && data.sales_data && data.sales_data.kpis) || null;
          const c = who2.counts || {};
          const drafts = arr(data.quotes && data.quotes.items).filter((x) => /草稿|draft/i.test(text(x.status_label)) && !/作废|void/i.test(text(x.status_label)));
          const waiting = arr(data.inquiries && data.inquiries.items).filter((x) => !x.replied).length;
          const now = new Date();
          const kpi = (label, n, note, onClick, icon) => h('button', { type: 'button', className: 'rgbsd-kpi', onClick },
            h('span', { className: 'rgbsd-kpi-l' }, label, icon ? h(Icon, { name: icon, size: 16 }) : null), h('b', { className: n ? '' : 'rgbsd-zero' }, n || 0), h('span', { className: 'rgbsd-kpi-n' }, note));
          return h(React.Fragment, null, sub, h('div', { className: 'rgbsd-enter', style: sub ? { display: 'none' } : undefined },
            h('div', { className: 'rgbsd-ph' },
              h('div', { className: 'rgbsd-grow' },
                h('h1', null, t('home.title')),
                h('p', null, `${now.toLocaleDateString(t('home.locale'), { month: 'long', day: 'numeric', weekday: 'long' })} · ${who(who2, t)}`)),
              sales ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m', onClick: () => ask(sayT(t, 'starter.logDraft')) }, h(Icon, { name: 'follow', size: 15 }), t('starter.log')) : null,
              sales ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m', onClick: () => ask(sayT(t, 'starter.customerDraft')) }, h(Icon, { name: 'customer', size: 15 }), t('starter.customer')) : null,
              quoteOn ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m rgbsd-btn-solid', onClick: () => ask(sayT(t, 'home.say.quoteDraft')) }, h(Icon, { name: 'quote', size: 15 }), t('home.say.quote')) : null),
            hint ? h('div', { className: 'rgbsd-sec', role: 'status', style: { fontSize: 12, marginBottom: 8 } }, hint) : null,
            boss ? h('div', { className: 'rgbsd-kpis' },
              quoteOn ? kpi(t('home.kpi.approve'), data.approvals ? (data.approvals.total || 0) : c.approvals, t('home.kpi.approve.note'), () => go.approval(), 'approve') : null,
              kpi(t('home.kpi.a'), c.a_unread, t('home.kpi.a.note'), () => go.page('aupdates'), 'project'),
              mailOn ? kpi(t('home.kpi.binq'), c.new_inquiries, waiting ? t('home.kpi.inq.wait', { n: waiting }) : t('home.kpi.binq.note'), () => go.page('binq'), 'inbox') : null,
              kpi(t('home.kpi.open'), sd ? sd.open : 0, t('home.kpi.open.note'), () => go.page('bsales'), 'chart'),
              quoteOn ? kpi(t('home.kpi.drafts'), drafts.length, t('home.kpi.drafts.note'), () => go.list('drafts'), 'quote') : null)
            : h('div', { className: 'rgbsd-kpis' },
              sales ? kpi(t('count.followups'), c.followups_due, t('home.kpi.followups'), () => go.list('followups'), 'follow') : null,
              sales && mailOn ? kpi(t('count.inquiries'), c.new_inquiries, waiting ? t('home.kpi.inq.wait', { n: waiting }) : t('home.kpi.inq'), () => go.list('inquiries'), 'inbox') : null,
              sales && mailOn ? kpi(t('count.review'), c.review_emails, t('home.kpi.review'), () => go.list('review'), 'mail') : null,
              !sales && (who2.can || {}).approve ? kpi(t('home.kpi.approve'), data.approvals ? (data.approvals.total || 0) : c.approvals, t('home.kpi.approve.note'), () => go.approval(), 'approve') : null,
              quoteOn ? kpi(t('home.kpi.drafts'), drafts.length, t('home.kpi.drafts.note'), () => go.list('drafts'), 'quote') : null,
              sales && (who2.can || {}).approve ? kpi(t('home.kpi.approve'), data.approvals ? (data.approvals.total || 0) : c.approvals, t('home.kpi.approve.note'), () => go.approval(), 'approve') : null),
            // 左右两栏按行对齐(用户 12-17: 内容权重不变, 只理排版): 同一行两块等高、翻页条贴底; 哪一栏少一块, 它的最后一块就占满剩下的行, 两栏底边齐平
            (() => {
              const left = [
                data.emails || data.inquiries ? h(MailPanel, { data, t, ask, go }) : null,
                data.followups || data.customers ? h(WorkPanel, { data, t, ask, go }) : null,
                !sales && data.approvals ? h(ApprovalsPanel, { data, t, go }) : null,
                sales ? null : h(ChangesPanel, { data, t })].filter(Boolean);
              const right = [
                sales && data.approvals ? h(ApprovalsPanel, { data, t, go }) : null,
                data.quotes ? h(DocsPanel, { data, t, go }) : null,
                sales ? h(ChangesPanel, { data, t }) : null].filter(Boolean);
              // 总共奇数块时, 「办过的事」单独占一整行, 免得哪一栏底下空出一大块
              const wide = (left.length + right.length) % 2 === 1 ? (sales ? right : left).pop() : null;
              const rows = Math.max(left.length, right.length);
              const cells = (list, side) => list.map((el, i) => h('div', { key: `${side}${i}`, className: `rgbsd-cell rgbsd-cell-${side}`, style: i === list.length - 1 && rows > list.length ? { '--rs': rows - list.length + 1 } : undefined }, el));
              return h('div', { className: 'rgbsd-cols' }, cells(left, 'l'), cells(right, 'r'), wide ? h('div', { key: 'w', className: 'rgbsd-cell rgbsd-cell-w' }, wide) : null);
            })()));
        }

        // 侧栏拆成四个独立入口(用户 12-17): 工作台 / 价格表 / 报价与 PI / 客户, 各是一页; 页头(标志、主题开关、连接状态)四页共用
        // 新版本提示与一键更新: 业务台页面顶部和「插件 → 设置」里共用(v0.32, DSH 0.4 起插件有了自己的设置页)
        function useUpdate() {
          // 有没有新版本(成品仓库里的版本号比本机的新): 给出安装地址, 在 DSH 插件页重新添加一次即更新
          const [upd, setUpd] = useState(PREVIEW.update || null);
          const [copied, setCopied] = useState(false);
          // 一键更新(v0.22): idle → running(装的时候本插件会被换掉, 请求多半回不来, 所以改成轮询) → 页面重载 / restart / failed
          const [phase, setPhase] = useState(PREVIEW.updatePhase || 'idle');
          const [updErr, setUpdErr] = useState('');
          const pollRef = React.useRef(0);
          const watchUpdate = () => {
            const started = Date.now();
            clearInterval(pollRef.current);
            pollRef.current = setInterval(() => {
              api('/update').then((u) => {
                if (u && u.current && !u.newer) { clearInterval(pollRef.current); try { window.location.reload(); } catch (e) { setUpd(u); setPhase('idle'); } }
                else if (u && u.failed) { clearInterval(pollRef.current); setUpd(u); setPhase('failed'); }
              }, () => {}).then(() => { if (Date.now() - started > 240000) { clearInterval(pollRef.current); setPhase('failed'); } });
            }, 3000);
          };
          useEffect(() => {
            if (!PREVIEW.update) api('/update').then((u) => { setUpd(u); if (u && u.updating) { setPhase('running'); watchUpdate(); } else if (u && u.failed && u.newer) setPhase('failed'); }, () => {});
            return () => clearInterval(pollRef.current);
          }, []);
          const runUpdate = () => {
            setUpdErr(''); setPhase('running');
            api('/update/run', {}).then((r) => { if (r && r.restart) setPhase('restart'); else watchUpdate(); },
              // 插件说了原因(连不上下载地址等) = 没动过, 直接告诉人; 请求断了 = 正在换插件, 等它起来
              (e) => { if (e instanceof TypeError || /^HTTP /.test(e.message)) watchUpdate(); else { setUpdErr(e.message); setPhase('failed'); } });
          };
          const copySpec = () => { try { navigator.clipboard.writeText(text(upd.spec)); setCopied(true); setTimeout(() => setCopied(false), 3000); } catch (e) { /* 复制不了就照着地址手填 */ } };
          return { upd, phase, updErr, copied, runUpdate, copySpec };
        }
        function UpdateBar({ t, u }) {
          const { upd, phase, updErr, copied, runUpdate, copySpec } = u;
          return (upd && upd.newer ? h('div', { className: 'rgbsd-update', role: 'status' },
            phase === 'running' ? h(React.Fragment, null, h('span', { className: 'rgbsd-sync' }, h('i', null)), h('span', { className: 'rgbsd-wrap rgbsd-grow' }, t('upd.running')))
              : phase === 'restart' ? h('span', { className: 'rgbsd-wrap rgbsd-grow' }, h('b', null, t('upd.restart')))
                : h(React.Fragment, null,
                  h('span', { className: 'rgbsd-wrap rgbsd-grow' }, h('b', null, t('upd.title', { latest: text(upd.latest) })),
                    h('span', { className: 'rgbsd-sec' }, ` ${phase === 'failed' ? (updErr || t('upd.failed')) : upd.auto ? t('upd.now', { current: text(upd.current) }) : t('upd.how', { current: text(upd.current) })}`)),
                  !upd.auto || phase === 'failed' ? h('code', { className: 'rgbsd-update-spec' }, text(upd.spec)) : null,
                  !upd.auto || phase === 'failed' ? h('button', { type: 'button', className: 'rgbsd-btn' + (upd.auto ? ' rgbsd-btn-ghost' : ''), onClick: copySpec }, copied ? t('upd.copied') : t('upd.copy')) : null,
                  upd.auto ? h('button', { type: 'button', className: 'rgbsd-btn', onClick: runUpdate }, phase === 'failed' ? t('upd.retry') : t('upd.run')) : null))
            : upd && upd.done ? h('div', { className: 'rgbsd-update', role: 'status' }, h('span', { className: 'rgbsd-wrap rgbsd-grow rgbsd-sec' }, t('upd.done', { version: text(upd.done) }))) : null);
        }

        function PageInner({ t, view: fixed }) {
          const c = useStore(conn);
          const view = PREVIEW.view || fixed || 'home'; // home | prices | docs | customers
          useEffect(() => { loadConn(true); }, []);
          const u = useUpdate();
          const disconnect = () => {
            if (!window.confirm(t('disconnect.confirm'))) return;
            api('/disconnect', {}).then(() => { dropSnap(); conn.set({ status: 'ready', connected: false, base_url: c.base_url }); }, () => {});
          };
          const on = c.status === 'ready' && c.connected;
          const themed = useStore(themeOn);
          return h('div', { className: 'rgbsd-pagewrap' }, h(Glow), h('div', { className: 'rgbsd rgbsd-page' }, h('div', { className: 'rgbsd-page-in' },
            h('header', { className: 'rgbsd-top' },
              h(Logo, { height: 18 }),
              h('span', { className: 'rgbsd-title' }, t('brand')),
              h('span', { className: 'rgbsd-grow' }),
              h(RefreshMark, { t }),
              themeState.apply || PREVIEW.themeSwitch ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost rgbsd-theme', role: 'switch', 'aria-checked': themed, title: t('theme.tip'), onClick: () => setTheme(!themed) },
                h('span', { className: 'rgbsd-sw', 'data-on': themed ? '' : undefined }), t('theme')) : null,
              c.status === 'ready' && c.connected ? h(React.Fragment, null,
                h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 } }, h('span', { className: 'rgbsd-dot' }), h('span', { className: 'rgbsd-sec rgbsd-wrap', style: { fontSize: 12 } }, `${who(c.me || {}, t)} · ${t('connected')}`)),
                h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: disconnect }, t('disconnect'))) : null),
            h(UpdateBar, { t, u }),
            c.status === 'ready' && c.connected && (c.me || {}).demo ? h('div', { className: 'rgbsd-update rgbsd-demo', role: 'status' },
              h(Icon, { name: 'warn', size: 16 }), h('span', { className: 'rgbsd-wrap rgbsd-grow' }, h('b', null, t('demo.bar')), h('span', { className: 'rgbsd-sec' }, ` ${t('demo.note')}`))) : null,
            c.status !== 'ready' ? h('div', { className: 'rgbsd-ter', style: { marginTop: 20 } }, t('loading'))
              : c.connected ? (view === 'prices' && modOn(c.me, 'quote') ? h(PricesView, { t, me: c.me || {} }) : view === 'docs' && modOn(c.me, 'quote') ? h(DocsView, { t, me: c.me || {} }) : view === 'customers' ? h(CustomersView, { t, me: c.me || {} })
                : view === 'approvals' && canCode(c.me) ? h(ApprovalsView, { t }) : view === 'bsales' && isBoss(c.me) ? h(BossSalesView, { t }) : view === 'aupdates' && isBoss(c.me) ? h(BossUpdatesView, { t }) : view === 'binq' && isBoss(c.me) && modOn(c.me, 'email') ? h(BossInquiriesView, { t })
                  : h(Today, { t, me: c.me || {} }))
                : c.unreachable ? h(Unreachable, { t, state: c }) : h(ConnectForm, { t, state: c }))));
        }
        const pageOf = (view) => (props) => h(Boundary, null, h(PageInner, { ...props, view }));

        // 整页清单共用的零件: 页头(标题 + 说明 + 右侧动作)、工具行(分段 + 搜索)、表格里可点的行
        const PageHead = ({ title, note, children }) => h('div', { className: 'rgbsd-ph' }, h('div', { className: 'rgbsd-grow' }, h('h1', null, title), note ? h('p', null, note) : null), children || null);
        /** 清单上方那句「显示几条 / 共几条」: 全在这儿了就只写共几条; more = CRM 里还有没拿过来的 */
        const shownNote = (t, shown, total, more) => (shown === total && !more ? t('hl.total', { total }) : `${t('hl.shown', { shown, total })}${more ? ` · ${t('hl.more')}` : ''}`);
        /** 负责人的名字: CRM 有的给账号名(全小写), 显示时首字母大写, 和别处的写法一致 */
        const nm = (s) => { const v = text(s); return /^[a-z][a-z0-9]*$/.test(v) ? v[0].toUpperCase() + v.slice(1) : v; };
        const clickRow = (key, onClick, cells) => h('tr', { key, className: 'rgbsd-click', tabIndex: 0, role: 'button', onClick, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } }, cells);
        const useAsk = (t) => { const [hint, setHint] = useState(''); return [hint, (prompt) => { if (!startChat(prompt)) { setHint(t('copied')); setTimeout(() => setHint(''), 4000); } }]; };

        // 页内「下一层」页面(客户详情、单据详情)共用: 进来回到页顶, 退回时回到原来的位置; Esc 只退最上面那一层
        const backStack = [];
        function useBack(onBack, stay) { // stay = 只接管 Esc, 不动滚动位置(页内的编辑态用)
          const ref = React.useRef(onBack); ref.current = onBack;
          useEffect(() => {
            const el = stay ? null : document.querySelector('.rgbsd-page'), y = el ? el.scrollTop : 0;
            if (el) el.scrollTop = 0;
            const me = {};
            backStack.push(me);
            const esc = (e) => { if (e.key === 'Escape' && !e.defaultPrevented && backStack[backStack.length - 1] === me) ref.current(); };
            window.addEventListener('keydown', esc);
            return () => { window.removeEventListener('keydown', esc); backStack.splice(backStack.indexOf(me), 1); if (el) setTimeout(() => { el.scrollTop = y; }, 0); };
          }, []);
        }
        const BackBtn = ({ label, onBack }) => h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost rgbsd-back', onClick: onBack }, h('span', { 'aria-hidden': true }, '‹'), label);

        /**
         * 单据详情页(v0.25): 一份报价单或 PI 的屏体、逐行价格、合计、条款、审批与状态、印在单据上的买方, 都在页面里看。
         * 导出 PDF / Excel 直接在这里办(只是取文件, 不改 CRM); 要改单据、转 PI 才交给助理。onOpen: 点「来自报价 / 已转 PI」跳到那一份。
         */
        function DocDetail({ t, no, type, backLabel, onBack, onOpen, approve }) {
          const isPi = type === 'pi';
          const money = (v) => (v == null ? '' : `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`); // 单据上的钱一律两位小数
          const key = `doc:${type}:${no}`;
          const [m, setM] = useState((PREVIEW.docDetail && PREVIEW.docDetail[no]) || snap[key] || null);
          const [error, setError] = useState('');
          const [file, setFile] = useState(PREVIEW.docFile || null); // null | { busy: 'pdf' | 'xlsx' } | { error } | 文件信息
          const [hint, ask] = useAsk(t);
          const load = useCallback(() => { setError(''); fresh(key, () => api('/doc', { no, type }), setM, (e) => setError(e.message)); }, [key]);
          useEffect(() => { if (!PREVIEW.docDetail) load(); }, [load]);
          useBack(onBack);
          const back = h(BackBtn, { label: backLabel || t('dd.back'), onBack });
          if (!m) return h('div', { className: 'rgbsd-enter' }, back,
            h(PageHead, { title: text(no) }),
            error ? h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: load }, t('retry')))
              : h('div', { className: 'rgbsd-ter' }, t('loading')));
          const dead = /作废|void/i.test(text(m.status_label)) || m.status === 'void';
          const warn = !dead && (/待审批|已退回|pending|rejected/i.test(text(m.approval_label)) || m.has_placeholder);
          const screens = arr(m.screens), lines = arr(m.lines).filter((l) => l.amount || l.ask), buyer = m.buyer || null;
          const grouped = screens.length > 1;
          const exportFile = (format) => { setFile({ busy: format }); api('/doc/file', { no, type, format }).then(setFile, (e) => setFile({ error: e.message })); };
          const openFile = (reveal) => api('/file/open', { path: file.path, reveal }).then(() => {}, (e) => setFile({ ...file, note: e.message }));
          const busy = file && file.busy;
          const dd = (label, value) => (value ? [h('dt', { key: `${label}-t` }, label), h('dd', { key: `${label}-d` }, value)] : null);
          const link = (n, ty) => (onOpen ? h('button', { key: n, type: 'button', className: 'rgbsd-linkbtn rgbsd-num', style: { marginRight: 10 }, onClick: () => onOpen({ no: n, type: ty }) }, n) : h('span', { key: n, className: 'rgbsd-num', style: { marginRight: 10 } }, n));
          const rows = [];
          let last;
          lines.forEach((l, i) => {
            if (grouped && l.screen !== last) { last = l.screen; rows.push(h('div', { key: `g${i}`, className: 'rgbsd-dl-g' }, l.screen != null && screens[l.screen] ? text(screens[l.screen].name || screens[l.screen].model) : t('dd.order'))); }
            rows.push(h('div', { key: i, className: 'rgbsd-dl' },
              h('span', null, text(l.label), l.below ? h('span', { className: 'rgbsd-warn', style: { fontSize: 12, marginLeft: 6 } }, t('doc.below')) : null,
                l.qty && l.unit_price ? h('span', { className: 'rgbsd-ter rgbsd-num', style: { display: 'block', fontSize: 12 } }, `${Number(l.qty).toLocaleString('en-US')} ${text(l.unit)} × ${money(l.unit_price)}`) : null),
              h('span', { className: 'rgbsd-num' }, l.ask ? h('span', { className: 'rgbsd-warn' }, t('price.ask')) : money(l.amount))));
          });
          return h('div', { className: 'rgbsd-enter' }, back,
            h('div', { className: 'rgbsd-ph' },
              h('div', { className: 'rgbsd-grow' },
                h('h1', { className: 'rgbsd-wrap rgbsd-num', style: dead ? { opacity: .6 } : undefined }, text(isPi ? m.pi_no : m.quote_no),
                  m.version > 1 ? h('span', { className: 'rgbsd-ter', style: { marginLeft: 8, fontSize: 14, fontWeight: 400 } }, `V${m.version}`) : null,
                  h('span', { className: `rgbsd-badge rgbsd-t-${dead ? 'd' : warn ? 'b' : 'c'}`, style: { marginLeft: 8, verticalAlign: 3 } }, dead ? text(m.status_label) : [text(m.status_label), text(m.approval_label)].filter(Boolean).join(' · '))),
                h('p', null, [t(isPi ? 'doc.pi' : 'doc.quote'), text(m.customer), text(m.title)].filter(Boolean).join(' · '))),
              // 从「等我审批」点进来的: 批准 / 退回要在对话里办(要点确认), 这里给入口
              approve ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m rgbsd-btn-solid', onClick: () => { if (!(canCode(meNow()) && openPage('approvals', { type: isPi ? 'pi' : 'quote', no }))) ask(sayT(t, 'appr.view.say', { kind: t(isPi ? 'appr.pi' : 'appr.quote'), no })); } }, t('dd.act.approve')) : null,
              h('button', { type: 'button', className: `rgbsd-btn rgbsd-btn-m ${approve ? '' : 'rgbsd-btn-solid'}`, disabled: !!busy, onClick: () => exportFile('pdf') }, busy === 'pdf' ? t('dd.exporting') : t('dd.pdf')),
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m', disabled: !!busy, onClick: () => exportFile('xlsx') }, busy === 'xlsx' ? t('dd.exporting') : t('dd.xlsx')),
              !dead && m.can_edit !== false && m.latest !== false ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m', onClick: () => ask(sayT(t, isPi ? 'dd.say.revisePi' : 'dd.say.revise', { no })) }, t('dd.act.revise')) : null,
              !dead && !isPi && m.latest !== false ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m', onClick: () => ask(sayT(t, 'dd.say.pi', { no })) }, t('dd.act.pi')) : null,
              webUrl(m.url) ? h('a', { className: 'rgbsd-btn rgbsd-btn-m', href: m.url, target: '_blank', rel: 'noreferrer', style: { textDecoration: 'none' } }, h(Icon, { name: 'external', size: 14 }), t('card.open')) : null),
            hint ? h('div', { className: 'rgbsd-sec', role: 'status', style: { fontSize: 12, marginBottom: 8 } }, hint) : null,
            file && file.error ? h('div', { className: 'rgbsd-banner rgbsd-wrap', role: 'alert', style: { margin: '0 0 12px' } }, file.error) : null,
            file && file.path ? h('div', { className: 'rgbsd-update', role: 'status', style: { margin: '0 0 12px' } },
              h('span', { className: 'rgbsd-wrap rgbsd-grow', style: { flexBasis: 240 } }, h('b', null, t(/\.xlsx$/i.test(text(file.file)) ? 'file.saved.xlsx' : 'file.saved')), ` ${text(file.file)}`,
                h('span', { className: 'rgbsd-sec' }, ` · ${[text(file.status), t('file.where')].filter(Boolean).join(' · ')}`),
                file.note ? h('span', { className: 'rgbsd-warn' }, ` ${file.note}`) : null),
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: () => openFile(true) }, t('file.reveal')),
              h('button', { type: 'button', className: 'rgbsd-btn', onClick: () => openFile(false) }, t('file.open'))) : null,
            h('div', { className: 'rgbsd-dd' },
              h(Panel, { title: t('dd.lines'), icon: 'quote' },
                h('div', { style: { margin: '2px 0 10px' } }, screens.map((x, i) => h('div', { key: i, className: 'rgbsd-wrap', style: { marginBottom: 2 } },
                  h('span', { className: 'rgbsd-name' }, text(x.model)),
                  h('span', { className: 'rgbsd-sec rgbsd-num' }, ` ${x.columns || ''}×${x.rows || ''} · ${x.width_mm}×${x.height_mm} mm · ${x.area_sqm}㎡${x.resolution ? ` · ${x.resolution}` : ''}${x.sets > 1 ? ` · ${t('doc.sets', { n: x.sets })}` : ''}`)))),
                rows,
                m.discount_usd ? h('div', { className: 'rgbsd-dl' }, h('span', null, t('doc.discount'), m.discount_note ? h('span', { className: 'rgbsd-ter', style: { display: 'block', fontSize: 12 } }, text(m.discount_note)) : null), h('span', { className: 'rgbsd-num' }, `−${money(m.discount_usd)}`)) : null,
                h('div', { className: 'rgbsd-dl rgbsd-dl-total' }, h('span', null, t('doc.total')), h('span', { className: 'rgbsd-num' }, money(m.total_usd)))),
              h('div', { className: 'rgbsd-cd-col' },
                h(Panel, { title: t('dd.terms'), icon: 'approve' },
                  h('dl', { className: 'rgbsd-cd-kv' },
                    dd(t('dp.customer'), text(m.customer)),
                    dd(t('cp.project'), text(m.project)),
                    dd(t('doc.status'), h('span', { className: warn ? 'rgbsd-warn' : '' }, [text(m.status_label), m.below_guide ? t('doc.below') : '', m.has_placeholder ? t('doc.placeholder') : '', m.warranty_over ? t('dd.warrantyOver') : ''].filter(Boolean).join(' · '))),
                    dd(t('dd.approval'), [text(m.approval_label), text(m.approval_note)].filter(Boolean).join(' · ')),
                    dd(t('doc.terms'), text(m.price_term)),
                    isPi ? dd(t('doc.pay'), text(m.pay_term)) : dd(t('doc.valid'), text(m.valid_until)),
                    isPi ? dd(t('doc.deposit'), m.deposit_pct != null ? `${m.deposit_pct}%` : '') : null,
                    isPi ? dd(t('doc.bank'), text(m.bank)) : null,
                    dd(t('dd.lead'), text(m.lead_time)),
                    dd(t('dd.warranty'), text(m.warranty)),
                    isPi ? dd(t('doc.from'), m.quote_no ? link(text(m.quote_no), 'quote') : '') : dd(t('doc.pisOf'), arr(m.pis).length ? arr(m.pis).map((p) => link(text(p.pi_no), 'pi')) : ''),
                    dd(t('dd.version'), m.versions > 1 || m.version > 1 ? `${m.versions ? t('dd.ver', { v: m.version, n: m.versions }) : `V${m.version}`}${m.latest === false ? ` · ${t('dd.old')}` : ''}` : ''),
                    dd(t('dd.by'), [text(m.created_by), day(m.created_at)].filter(Boolean).join(' · ')))),
                buyer ? h(Panel, { title: t('dd.buyer'), icon: 'customer', extra: h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, t('dd.buyer.note')) },
                  h('dl', { className: 'rgbsd-cd-kv' },
                    dd(t('dd.company'), text(buyer.company)),
                    [h('dt', { key: 'a-t' }, t('card.address')), h('dd', { key: 'a-d', className: buyer.address ? '' : 'rgbsd-ter' }, text(buyer.address) || t('card.noAddress'))],
                    [h('dt', { key: 'c-t' }, t('card.contact')), h('dd', { key: 'c-d', className: buyer.contact ? '' : 'rgbsd-ter' }, text(buyer.contact) || t('card.noContact'))],
                    dd(t('dd.email'), text(buyer.email)),
                    dd(t('dd.phone'), text(buyer.phone)))) : null)));
        }

        /**
         * 邮件页(v0.25): 工作台「邮件」栏点一封, 在页面里看原文、摘要、同一会话的其它邮件(点了换成那一封)。
         * 起草回复才交给助理。onCustomer: 这封邮件已归到某个客户时, 可以接着去看客户详情。
         */
        function MailDetail({ t, id, backLabel, onBack, onMail, onCustomer }) {
          const key = `mail:${id}`;
          const [m, setM] = useState((PREVIEW.mailDetail && PREVIEW.mailDetail[id]) || snap[key] || null);
          const [error, setError] = useState('');
          const [hint, ask] = useAsk(t);
          const load = useCallback(() => { setError(''); fresh(key, () => api('/mail', { id }), setM, (e) => setError(e.message)); }, [key]);
          useEffect(() => { if (!PREVIEW.mailDetail) load(); }, [load]);
          useBack(onBack);
          const back = h(BackBtn, { label: backLabel || t('nav.home'), onBack });
          if (!m) return h('div', { className: 'rgbsd-enter' }, back,
            h(PageHead, { title: t('md.mail') }),
            error ? h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: load }, t('retry')))
              : h('div', { className: 'rgbsd-ter' }, t('loading')));
          const thread = arr(m.thread);
          const dd = (label, value) => (value ? [h('dt', { key: `${label}-t` }, label), h('dd', { key: `${label}-d` }, value)] : null);
          const main = h(Panel, { title: t('md.mail'), icon: 'mail' },
            h('dl', { className: 'rgbsd-cd-kv' },
              dd(t('mail.from'), text(m.from)), dd(t('mail.to'), text(m.to).replace(/\s*,\s*/g, ', ')), dd(t('md.cc'), text(m.cc).replace(/\s*,\s*/g, ', ')), dd(t('ev.summary'), text(m.summary))),
            h('div', { className: 'rgbsd-body', style: { maxHeight: 'none' } }, plain(m.body) || h('span', { className: 'rgbsd-ter' }, t('md.noBody'))),
            m.truncated ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 4 } }, t('mail.truncated')) : null);
          return h('div', { className: 'rgbsd-enter' }, back,
            h('div', { className: 'rgbsd-ph' },
              h('div', { className: 'rgbsd-grow' },
                h('h1', { className: 'rgbsd-wrap' }, subj(m.subject), h('span', { style: { marginLeft: 8, verticalAlign: 3 } }, dirBadge(m.direction, t))),
                h('p', null, [day(m.sent_at), [m.customer ? `${m.customer}${m.filed === false ? `（${t('mail.unfiled')}）` : ''}` : '', m.project].filter(Boolean).join(' › ')].filter(Boolean).join(' · '))),
              m.direction === 'out' ? null : h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m rgbsd-btn-solid', onClick: () => ask(sayT(t, 'mail.reply.say', { id: m.email_id })) }, t('inq.reply')),
              m.customer_id && onCustomer ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m', onClick: () => onCustomer(m.customer_id, m.customer) }, t('md.customer')) : null,
              webUrl(m.url) ? h('a', { className: 'rgbsd-btn rgbsd-btn-m', href: m.url, target: '_blank', rel: 'noreferrer', style: { textDecoration: 'none' } }, h(Icon, { name: 'external', size: 14 }), t('card.open')) : null),
            hint ? h('div', { className: 'rgbsd-sec', role: 'status', style: { fontSize: 12, marginBottom: 8 } }, hint) : null,
            thread.length ? h('div', { className: 'rgbsd-dd' }, main,
              h(Panel, { title: t('mail.thread'), icon: 'inbox', count: thread.length },
                h(Paged, { className: 'rgbsd-list', size: 8 }, thread.map((x) => h('button', { key: x.email_id, type: 'button', className: 'rgbsd-item', onClick: () => onMail && onMail(x.email_id) },
                  h('div', { className: 'rgbsd-row', style: { flexWrap: 'nowrap' } }, dirBadge(x.direction, t),
                    h('span', { className: 'rgbsd-one rgbsd-grow' }, subj(x.subject)),
                    h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12, flex: 'none' } }, day(x.sent_at))),
                  x.from ? h('div', { className: 'rgbsd-ter rgbsd-one', style: { fontSize: 12, marginTop: 2 } }, text(x.from)) : null))))) : main);
        }

        /**
         * 工作台首页顶上几个数字各自的清单页(v0.26, 用户 12-21「首页顶上那几个数字也做清单吧」): 该跟进 / 新询盘 / 待确认邮件 / 未发出报价 / 等我审批。
         * 先用首页已经取到的那几条垫着, 同时向 CRM 要全的; 本页内搜索; 点一行进客户 / 邮件 / 单据的页面。seed = 首页数据。
         */
        const HL = {
          followups: { title: 'count.followups', note: 'home.kpi.followups', icon: 'follow' },
          inquiries: { title: 'count.inquiries', note: 'home.kpi.inq', icon: 'inbox' },
          review: { title: 'count.review', note: 'home.kpi.review', icon: 'mail' },
          drafts: { title: 'home.kpi.drafts', note: 'home.kpi.drafts.note', icon: 'quote' },
          approvals: { title: 'home.kpi.approve', note: 'home.kpi.approve.note', icon: 'approve' },
        };
        function HomeList({ t, kind, seed, backLabel, onBack, go }) {
          const key = `list:${kind}`;
          const first = kind === 'followups' ? seed.followups : kind === 'inquiries' ? seed.inquiries : kind === 'review' ? seed.review : kind === 'approvals' ? seed.approvals : seed.quotes;
          const [data, setData] = useState((PREVIEW.homeList && PREVIEW.homeList[kind]) || snap[key] || first || null);
          const [error, setError] = useState('');
          const [q, setQ] = useState('');
          const [tab, setTab] = useState('wait');
          const [hint, ask] = useAsk(t);
          const load = useCallback(() => { setError(''); const had = !!data; if (had && snap[key] === undefined) snap[key] = data; fresh(key, () => api('/list', { kind }), setData, (e) => setError(e.message)); }, [key]);
          useEffect(() => { if (!PREVIEW.homeList) load(); }, [load]);
          useBack(onBack);
          const meta = HL[kind];
          const back = h(BackBtn, { label: backLabel || t('nav.home'), onBack });
          if (!data) return h('div', { className: 'rgbsd-enter' }, back, h(PageHead, { title: t(meta.title), note: t(meta.note) }),
            error ? h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: load }, t('retry'))) : h('div', { className: 'rgbsd-ter' }, t('loading')));
          const word = q.trim().toLowerCase();
          const has = (...parts) => !word || word.split(/\s+/).every((w) => parts.join(' ').toLowerCase().includes(w));
          let items = arr(data.items);
          if (kind === 'drafts') items = items.filter((x) => /草稿|draft/i.test(text(x.status_label)) && !/作废|void/i.test(text(x.status_label)));
          const waitN = kind === 'inquiries' ? items.filter((x) => !x.replied).length : 0;
          const th = (label, left, width) => h('th', { className: left ? 'rgbsd-pt-l' : '', style: width ? { width } : undefined }, label);
          const two = (k, main, sub) => h('td', { key: k, className: 'rgbsd-pt-l rgbsd-pt-two' }, h('b', { style: { fontWeight: 600 } }, main), sub ? h('span', { className: 'rgbsd-sec', style: { fontSize: 12 } }, sub) : null);
          let head, rows;
          if (kind === 'followups') {
            head = [th(t('cp.level'), true, 56), th(t('dp.customer'), true), th(t('cp.project'), true), th(t('cp.state'), true), th(t('cp.last'), true)];
            rows = items.filter((x) => has(x.customer, x.project, x.last_note)).map((x) => clickRow(x.project_id, () => go.customer(x.customer_id, x.customer, x.project_id), [
              h('td', { key: 'l', className: 'rgbsd-pt-l' }, h('span', { className: levelClass(x.priority) }, x.priority)),
              h('td', { key: 'c', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 200 } }, h('b', null, text(x.customer))),
              h('td', { key: 'p', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 300 } }, text(x.project)),
              h('td', { key: 's', className: 'rgbsd-pt-l rgbsd-warn' }, text(x.reason)),
              h('td', { key: 'n', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 260 } }, [day(x.last_note_date), text(x.last_note)].filter(Boolean).join(' '))]));
          } else if (kind === 'inquiries') {
            head = [th(t('hl.col.from'), true), th(t('hl.col.subject'), true), th(t('hl.col.spec'), true), th(t('hl.col.when')), th(t('doc.status'), true, 132)];
            rows = items.filter((x) => (tab === 'all' || !x.replied) && has(x.company, x.from_name, x.from_addr, x.subject, x.summary, x.spec)).map((x) => clickRow(x.thread_key, () => go.mail(x.email_id), [
              h('td', { key: 'c', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 200 } }, h('b', null, text(x.company || x.from_name || x.from_addr))),
              two('s', subj(x.subject), text(x.summary)),
              h('td', { key: 'p', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 220 } }, [text(x.spec), text(x.quantity)].filter(Boolean).join(' · ')),
              h('td', { key: 'd' }, t('inq.days', { n: x.days })),
              h('td', { key: 'r', className: `rgbsd-pt-l ${x.replied ? 'rgbsd-ter' : 'rgbsd-warn'}` }, t(x.replied ? 'inq.replied' : 'hl.inq.todo'), x.reminded && !x.replied ? h('span', { className: 'rgbsd-badge rgbsd-t-a', style: { marginLeft: 6 }, title: text(x.reminder_note) || undefined }, t('inq.bossed')) : null)]));
          } else if (kind === 'review') {
            head = [th(t('dp.customer'), true), th(t('hl.col.subject'), true), th(t('hl.col.guess'), true), th(t('hl.col.when'))];
            rows = items.filter((x) => has(x.customer, x.subject, x.summary)).map((x) => clickRow(x.thread_key, () => go.mail(x.email_id), [
              h('td', { key: 'c', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 200 } }, h('b', null, text(x.customer))),
              two('s', subj(x.subject), text(x.summary)),
              h('td', { key: 'g', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 240 } }, text(((arr(x.candidates).find((c) => c.likely) || arr(x.candidates)[0]) || {}).project) || '—'),
              h('td', { key: 'd' }, t('inq.days', { n: x.days }))]));
          } else if (kind === 'approvals') {
            head = [th(t('hl.col.type'), true, 64), th(t('dp.no'), true), th(t('dp.customer'), true), th(t('dp.what'), true), th(t('dp.amount')), th(t('hl.col.flag'), true), th(t('hl.col.by'), true), th(t('dp.date'))];
            rows = items.filter((x) => has(x.no, x.customer, x.title, x.created_by)).map((x) => clickRow(`${x.type}${x.no}`, () => go.doc(text(x.no), x.type === 'pi' ? 'pi' : 'quote', true), [
              h('td', { key: 't', className: 'rgbsd-pt-l' }, h('span', { className: 'rgbsd-badge rgbsd-t-d' }, t(x.type === 'pi' ? 'appr.pi' : 'appr.quote'))),
              h('td', { key: 'n', className: 'rgbsd-pt-l' }, h('b', null, text(x.no))),
              h('td', { key: 'c', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 200 } }, text(x.customer)),
              h('td', { key: 'w', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 260 } }, text(x.title)),
              h('td', { key: 'a', className: 'rgbsd-pt-main' }, usd(x.total_usd)),
              h('td', { key: 'f', className: 'rgbsd-pt-l rgbsd-warn' }, [x.has_placeholder ? t('appr.ask') : '', x.discount_usd ? t('appr.discount', { n: x.discount_usd }) : x.below_guide ? t('appr.below') : ''].filter(Boolean).join(' · ')),
              h('td', { key: 'b', className: 'rgbsd-pt-l' }, text(x.created_by)),
              h('td', { key: 'd' }, day(x.created_at))]));
          } else {
            head = [th(t('dp.no'), true), th(t('dp.customer'), true), th(t('dp.what'), true), th(t('dp.amount')), th(t('doc.status'), true), th(t('dp.date'))];
            rows = items.filter((x) => has(x.quote_no, x.customer, x.title)).map((x) => clickRow(`${x.quote_no}-${x.version}`, () => go.doc(text(x.quote_no), 'quote'), [
              h('td', { key: 'n', className: 'rgbsd-pt-l' }, h('b', null, text(x.quote_no)), x.version > 1 ? h('span', { className: 'rgbsd-ter', style: { marginLeft: 6 } }, `V${x.version}`) : null),
              h('td', { key: 'c', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 200 } }, text(x.customer)),
              h('td', { key: 't', className: 'rgbsd-pt-l rgbsd-pt-clip' }, text(x.title)),
              h('td', { key: 'a', className: 'rgbsd-pt-main' }, usd(x.total_usd)),
              h('td', { key: 's', className: `rgbsd-pt-l ${/待审批|已退回|pending|rejected/i.test(text(x.approval_label)) || x.has_placeholder ? 'rgbsd-warn' : ''}` }, [text(x.status_label), text(x.approval_label)].filter(Boolean).join(' · ')),
              h('td', { key: 'd' }, day(x.created_at))]));
          }
          // 「共多少」: 未发出报价只在取到的 30 份里数; 新询盘的「未回复」一档按 CRM 给的未回复总数; 其余按 CRM 给的总数
          const onWait = kind === 'inquiries' && tab === 'wait';
          const total = kind === 'drafts' ? items.length : onWait ? (data.unreplied != null ? data.unreplied : waitN) : (data.total || items.length);
          const capped = kind !== 'drafts' && total > (onWait ? waitN : items.length);
          return h('div', { className: 'rgbsd-enter' }, back,
            h(PageHead, { title: t(meta.title), note: kind === 'drafts' ? `${t(meta.note)}。${t('hl.drafts.note')}` : t(meta.note) },
              kind === 'review' && items.length ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m rgbsd-btn-solid', onClick: () => ask(sayT(t, 'starter.review')) }, t('hl.review.go')) : null,
              webUrl(data.url) ? h('a', { className: 'rgbsd-btn rgbsd-btn-m', href: data.url, target: '_blank', rel: 'noreferrer', style: { textDecoration: 'none' } }, h(Icon, { name: 'external', size: 14 }), t('card.open')) : null),
            hint ? h('div', { className: 'rgbsd-sec', role: 'status', style: { fontSize: 12, marginBottom: 8 } }, hint) : null,
            h('div', { className: 'rgbsd-tb' },
              kind === 'inquiries' ? h(Seg, { value: tab, onPick: setTab, options: [{ value: 'wait', label: t('hl.inq.wait', { n: waitN }) }, { value: 'all', label: t('hl.inq.all', { n: items.length }) }] }) : null,
              h('span', { className: 'rgbsd-tb-note rgbsd-num' }, shownNote(t, rows.length, total, capped)),
              h('span', { className: 'rgbsd-grow' }),
              h('input', { className: 'rgbsd-input rgbsd-pt-search', value: q, placeholder: t('hl.ph'), 'aria-label': t('hl.ph'), onChange: (e) => setQ(e.target.value) })),
            rows.length ? h('div', { className: 'rgbsd-pt-wrap' }, h('table', { className: 'rgbsd-pt rgbsd-pt-flat' },
              h('thead', null, h('tr', null, head)),
              h(Paged, { as: 'tbody', key: `${tab}|${word}`, size: 12 }, rows))) : h(Blank, null, t('hl.none')));
        }

        /** 报价与 PI 页: 最近 30 份报价单和 PI(CRM 一次最多给 30 份), 搜索交给 CRM 找(能找到更早的); 点一行让助理调出明细。 */
        function DocsView({ t }) {
          const [data, setData] = useState(PREVIEW.docs || snap.docs || null);
          const [error, setError] = useState('');
          const [tab, setTab] = useState(PREVIEW.docsTab || 'quotes');
          const [q, setQ] = useState('');
          const [sel, setSel] = useState(PREVIEW.docSel || null); // { no, type }: 打开着的那份单据
          const [tick, setTick] = useState(0);
          const seq = React.useRef(0);
          useEffect(() => {
            if (PREVIEW.docs) return undefined;
            const word = q.trim(), mine = ++seq.current;
            const got = (d) => { if (mine === seq.current) setData(d); }, bad = (e) => { if (mine === seq.current) setError(e.message); };
            // 不带搜索词的那份(最近的单据)记下来, 切回来先显示; 搜索结果每次现取
            const id = setTimeout(() => { setError(''); if (word) api('/docs', { q: word }).then(got, bad); else fresh('docs', () => api('/docs', { q: '' }), got, bad); }, word ? 300 : 0);
            return () => clearTimeout(id);
          }, [q, tick]);
          if (error) return h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: () => setTick((n) => n + 1) }, t('retry')));
          if (!data) return h('div', { className: 'rgbsd-ter', style: { marginTop: 20 } }, t('loading'));
          // 整页清单连作废的也列(状态一栏写明, 整行变淡); 「未发出」只算还在草稿的
          const dead = (x) => /作废|void/i.test(text(x.status_label));
          const quotes = arr(data.quotes && data.quotes.items), pis = arr(data.pis && data.pis.items), todo = quotes.filter((x) => !dead(x) && /草稿|draft/i.test(text(x.status_label)));
          const rows = tab === 'todo' ? todo : tab === 'pis' ? pis : quotes;
          const src = tab === 'pis' ? data.pis : data.quotes;
          return h(React.Fragment, null, sel ? h(DocDetail, { key: `${sel.type}:${sel.no}`, t, no: sel.no, type: sel.type, onBack: () => setSel(null), onOpen: setSel }) : null, h('div', { className: 'rgbsd-enter', style: sel ? { display: 'none' } : undefined },
            h(PageHead, { title: t('dp.title'), note: t('dp.note') }),
            h('div', { className: 'rgbsd-tb' },
              h(Seg, { value: tab, onPick: setTab, options: [{ value: 'quotes', label: t('dp.tab.quotes', { n: quotes.length }) }, { value: 'todo', label: t('dp.tab.todo', { n: todo.length }) }, { value: 'pis', label: t('dp.tab.pis', { n: pis.length }) }] }),
              h('span', { className: 'rgbsd-tb-note rgbsd-num' }, t('dp.shown', { shown: rows.length, total: (src && src.total) || rows.length })),
              h('span', { className: 'rgbsd-grow' }),
              h('input', { className: 'rgbsd-input rgbsd-pt-search', value: q, placeholder: t('dp.ph'), 'aria-label': t('dp.title'), onChange: (e) => setQ(e.target.value) })),
            rows.length ? h('div', { className: 'rgbsd-pt-wrap' }, h('table', { className: 'rgbsd-pt rgbsd-pt-flat' },
              h('thead', null, h('tr', null, h('th', { className: 'rgbsd-pt-l' }, t('dp.no')), h('th', { className: 'rgbsd-pt-l' }, t('dp.customer')), h('th', { className: 'rgbsd-pt-l' }, t('dp.what')), h('th', null, t('dp.amount')), h('th', { className: 'rgbsd-pt-l' }, t('doc.status')), h('th', null, t('dp.date')))),
              h(Paged, { as: 'tbody', key: `${tab}|${q}`, size: 12 }, rows.map((x) => {
                const no = text(x.pi_no || x.quote_no);
                const warn = !dead(x) && (/待审批|已退回|pending|rejected/i.test(text(x.approval_label)) || x.has_placeholder);
                return clickRow(`${no}-${x.version}`, () => setSel({ no, type: x.pi_no ? 'pi' : 'quote' }), [
                  h('td', { key: 'n', className: 'rgbsd-pt-l', style: dead(x) ? { opacity: .55 } : undefined }, h('b', null, no), x.version > 1 ? h('span', { className: 'rgbsd-ter', style: { marginLeft: 6 } }, `V${x.version}`) : null),
                  h('td', { key: 'c', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 200 } }, text(x.customer)),
                  h('td', { key: 't', className: 'rgbsd-pt-l rgbsd-pt-clip' }, text(x.title || x.pay_term)),
                  h('td', { key: 'a', className: dead(x) ? '' : 'rgbsd-pt-main' }, usd(x.total_usd)),
                  h('td', { key: 's', className: `rgbsd-pt-l ${warn ? 'rgbsd-warn' : ''}` }, dead(x) ? text(x.status_label) : [text(x.status_label), text(x.approval_label)].filter(Boolean).join(' · ')),
                  h('td', { key: 'd' }, day(x.created_at))]);
              })))) : h(Blank, null, t('dp.none'))));
        }

        /**
         * 客户资料就地编辑(v0.27, 用户 12-21「客户资料是否可以直接在客户资料页内编辑」): 地址 / 联系人 / 客户邮箱 / 备注 / 国家 / 等级。
         * 名称和区域不能在这里改(用户定)。只把改过的栏交上去; 联系人动过就整份交。保存 = 一笔可撤销的改动, 与助理改的一样留痕。
         */
        let ceSeq = 0;
        function CustomerEdit({ t, c, onDone, onCancel, dirtyRef }) {
          const contact = c.contact || {};
          const init = { country: text(c.country), level: text(c.level) || 'D', address: text(c.address), contact_emails: text(contact.emails).split(',').map((x) => x.trim()).filter(Boolean).join(', '), notes: text(c.notes) }; // 邮箱之间补上空格, 好读好改(只在开头整理一次, 不在输入时改人打的字)
          const initRows = () => arr(c.contacts).map((x) => ({ key: `c${x.contact_id}`, contact_id: x.contact_id, name: text(x.name), title: text(x.title), email: text(x.email), phone: text(x.phone), primary: !!x.primary }));
          const [f, setF] = useState(init);
          const [rows, setRows] = useState(() => { const r = initRows(); return r.length ? r : [{ key: `n${++ceSeq}`, name: '', title: '', email: '', phone: '', primary: true }]; });
          const [busy, setBusy] = useState(false);
          const [error, setError] = useState('');
          const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
          const setRow = (key, k, v) => setRows((l) => l.map((x) => (x.key === key ? { ...x, [k]: v } : x)));
          const primaryKey = (rows.find((x) => x.primary) || rows[0] || {}).key;
          const diff = () => {
            const fields = {};
            Object.keys(init).forEach((k) => { if (f[k].trim() !== init[k].trim()) fields[k] = f[k]; });
            const pack = (l, pk) => l.filter((x) => x.name.trim() || x.title.trim() || x.email.trim() || x.phone.trim()).map((x) => ({ contact_id: x.contact_id, name: x.name.trim(), title: x.title.trim(), email: x.email.trim(), phone: x.phone.trim(), primary: x.key === pk }));
            const orig = initRows(), now = pack(rows, primaryKey);
            const contacts = JSON.stringify(now) !== JSON.stringify(pack(orig, (orig.find((x) => x.primary) || orig[0] || {}).key)) ? now : undefined; // 联系人没动就不交
            return { fields, contacts, dirty: !!(Object.keys(fields).length || contacts) };
          };
          const cur = diff();
          if (dirtyRef) dirtyRef.current = cur.dirty && !busy;
          // 编辑到一半按 Esc: 退出编辑而不是离开这一页; 改过东西先问一句
          useBack(() => { if (busy) return; if (!dirtyRef || !dirtyRef.current || window.confirm(t('ce.leave'))) onCancel(); }, true);
          useEffect(() => () => { if (dirtyRef) dirtyRef.current = false; }, []);
          const save = () => {
            const { fields, contacts } = cur;
            if (!Object.keys(fields).length && !contacts) { onDone(null); return; }
            setBusy(true); setError('');
            api('/customer/save', { id: c.customer_id, fields, contacts }).then((r) => onDone(r || {}), (e) => { setError(e.message); setBusy(false); });
          };
          const inp = (value, onChange, ph, extra) => h('input', { className: 'rgbsd-input', value, placeholder: ph, 'aria-label': ph, onChange, disabled: busy, ...(extra || {}) });
          return h('form', { className: 'rgbsd-ef', onSubmit: (e) => { e.preventDefault(); save(); } },
            h('label', { htmlFor: 'rgbsd-ce-country' }, t('ce.country')), h('input', { id: 'rgbsd-ce-country', className: 'rgbsd-input', value: f.country, maxLength: 120, onChange: set('country'), disabled: busy }),
            h('span', { className: 'rgbsd-ef-l' }, t('ce.level')), h('div', { style: { display: 'flex', alignItems: 'center', minHeight: 32 } }, h(Seg, { value: f.level, onPick: (v) => setF((x) => ({ ...x, level: v })), options: ['A', 'B', 'C', 'D'].map((v) => ({ value: v, label: v })) })),
            h('label', { htmlFor: 'rgbsd-ce-addr' }, t('card.address')), h('input', { id: 'rgbsd-ce-addr', className: 'rgbsd-input', value: f.address, maxLength: 500, placeholder: t('ce.addr.ph'), onChange: set('address'), disabled: busy }),
            h('span', { className: 'rgbsd-ef-l' }, t('card.contact')), h('div', null,
              rows.map((x) => h('div', { key: x.key, className: 'rgbsd-ef-p' },
                h('div', { className: 'rgbsd-ef-ph' },
                  h('label', null, h('input', { type: 'radio', name: 'rgbsd-ce-primary', checked: x.key === primaryKey, disabled: busy, onChange: () => setRows((l) => l.map((y) => ({ ...y, primary: y.key === x.key }))) }), t('ce.primary')),
                  h('span', { className: 'rgbsd-grow' }),
                  h('button', { type: 'button', className: 'rgbsd-linkbtn', style: { color: 'var(--dsw-alias-label-tertiary)' }, disabled: busy, onClick: () => setRows((l) => l.filter((y) => y.key !== x.key)) }, t('ce.remove'))),
                inp(x.name, (e) => setRow(x.key, 'name', e.target.value), t('ce.name'), { maxLength: 120 }),
                inp(x.title, (e) => setRow(x.key, 'title', e.target.value), t('ce.title'), { maxLength: 120 }),
                inp(x.email, (e) => setRow(x.key, 'email', e.target.value), t('dd.email'), { maxLength: 200, type: 'email' }),
                inp(x.phone, (e) => setRow(x.key, 'phone', e.target.value), t('ce.phone'), { maxLength: 80 }))),
              rows.length < 20 ? h('button', { type: 'button', className: 'rgbsd-btn', style: { marginTop: rows.length ? 8 : 0 }, disabled: busy, onClick: () => setRows((l) => [...l, { key: `n${++ceSeq}`, name: '', title: '', email: '', phone: '', primary: !l.length }]) }, `+ ${t('ce.add')}`) : null),
            h('label', { htmlFor: 'rgbsd-ce-mails' }, t('ce.mails')), h('div', null,
              h('textarea', { id: 'rgbsd-ce-mails', className: 'rgbsd-input', style: { minHeight: 44, overflowWrap: 'anywhere' }, rows: Math.min(4, Math.max(1, Math.ceil(f.contact_emails.length / 38))), value: f.contact_emails, maxLength: 500, onChange: set('contact_emails'), disabled: busy }),
              h('div', { className: 'rgbsd-ef-tip' }, t('ce.mails.tip'))),
            h('label', { htmlFor: 'rgbsd-ce-notes' }, t('cd.notes')), h('textarea', { id: 'rgbsd-ce-notes', className: 'rgbsd-input', rows: 3, value: f.notes, maxLength: 4000, onChange: set('notes'), disabled: busy }),
            error ? h('div', { className: 'rgbsd-warn rgbsd-wrap', role: 'alert', style: { gridColumn: '1 / -1', fontSize: 12 } }, error) : null,
            h('div', { className: 'rgbsd-ef-foot' },
              h('span', { className: 'rgbsd-ter rgbsd-grow', style: { fontSize: 12, flexBasis: 160 } }, t('ce.fixed')),
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m', disabled: busy, onClick: onCancel }, t('ce.cancel')),
              h('button', { type: 'submit', className: 'rgbsd-btn rgbsd-btn-m rgbsd-btn-solid', disabled: busy }, busy ? t('ce.saving') : t('ce.save'))));
        }

        /**
         * 客户详情页(v0.24, 用户 12-21: 点客户应该进详情页, 不是跳去对话): 资料 / 项目 / 往来 / 报价与 PI 都在页面里看,
         * 邮件原文就地展开。只看不改; 要办事(记跟进、起草报价、改资料)才交给助理, 话里带上这个客户。
         * focus = 从「在跟项目」那一行点进来时的项目, 往来先只看它。旧版 CRM 给的是精简的那份(往来 5 条), 照样能显示。
         */
        function CustomerDetail({ t, id, name, focus, onBack, backLabel }) {
          const key = `cust:${id}`;
          const [data, setData] = useState(PREVIEW.customerDetail || snap[key] || null);
          const [error, setError] = useState('');
          const [kind, setKind] = useState('all');
          const [proj, setProj] = useState(focus || null);
          const [ptab, setPtab] = useState('open');
          const [dtab, setDtab] = useState(PREVIEW.detailDocs || 'quotes');
          const [mails, setMails] = useState(PREVIEW.detailMails || {}); // email_id → 'loading' | { error } | 邮件; 没有这一项 = 收起
          const [hint, ask] = useAsk(t);
          const load = useCallback(() => { setError(''); fresh(key, () => api('/customer', { id }), setData, (e) => setError(e.message)); }, [id]);
          useEffect(() => { if (!PREVIEW.customerDetail) load(); }, [load]);
          const [doc, setDoc] = useState(PREVIEW.detailDoc || null); // { no, type }: 从这个客户点开的那份单据
          const [editing, setEditing] = useState(!!PREVIEW.detailEdit);
          const dirtyRef = React.useRef(false); // 编辑表单里有没保存的改动(点返回 / 按 Esc 前问一句)
          const leave = () => { if (!dirtyRef.current || window.confirm(t('ce.leave'))) onBack(); };
          const [saved, setSaved] = useState(PREVIEW.detailSaved || null); // 刚保存的那一笔(可撤销); { same: true } = 没有改动
          const myself = useStore(conn).me || {};
          // 能不能改: 账号有写权限(业务员; 管理员在业务台只看不改) 且 CRM 已支持页内编辑。CRM 还是旧版时退回「改资料」交给助理
          const canWrite = !!(myself.can || {}).write, canEdit = canWrite && arr(myself.features).includes('customer_edit');
          const afterSave = (r) => { setEditing(false); setSaved(r && r.change_id ? r : { same: true }); if (r && r.change_id) { delete snap.customers; delete snap.home; load(); } };
          useBack(() => leave());
          const back = h(BackBtn, { label: backLabel || t('cd.back'), onBack: () => leave() });
          const c = data && data.customer;
          if (!c) return h('div', { className: 'rgbsd-enter' }, back,
            h(PageHead, { title: text(name) }),
            error ? h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: load }, t('retry')))
              : h('div', { className: 'rgbsd-ter' }, t('loading')));
          const who = { name: c.name, id: c.customer_id };
          const open = arr(c.open_projects), closed = arr(c.closed_projects), all = [...open, ...closed];
          const picked = proj != null ? all.find((x) => x.project_id === proj) : null;
          const people = arr(c.contacts), contact = c.contact || {};
          // 客户邮箱里已经挂在某位联系人名下的不再重复列, 剩下的叫「其他邮箱」
          const known = new Set(people.map((x) => text(x.email).trim().toLowerCase()).filter(Boolean));
          const mailList = text(contact.emails).split(',').map((x) => x.trim()).filter((x) => x && !known.has(x.toLowerCase()));
          const recent = arr(c.recent);
          const events = recent.filter((e) => (kind === 'all' || (kind === 'mail' ? e.type === 'email' : e.type !== 'email'))
            && (!picked || (e.project_id != null ? e.project_id === picked.project_id : e.project === picked.project)));
          const toggleMail = (mid) => {
            if (mails[mid]) { setMails((m) => { const n = { ...m }; delete n[mid]; return n; }); return; }
            setMails((m) => ({ ...m, [mid]: 'loading' }));
            api('/mail', { id: mid }).then((r) => setMails((m) => (m[mid] ? { ...m, [mid]: r } : m)), (e) => setMails((m) => (m[mid] ? { ...m, [mid]: { error: e.message } } : m)));
          };
          const quotes = arr(data.quotes && data.quotes.items), pis = arr(data.pis && data.pis.items), docs = dtab === 'pis' ? pis : quotes;
          const dead = (x) => /作废|void/i.test(text(x.status_label));
          const dd = (label, value, empty) => [h('dt', { key: `${label}-t` }, label), h('dd', { key: `${label}-d`, className: value ? '' : 'rgbsd-ter' }, value || empty)];
          const act = (label, sayKey, solid) => h('button', { type: 'button', className: `rgbsd-btn rgbsd-btn-m ${solid ? 'rgbsd-btn-solid' : ''}`, onClick: () => ask(sayT(t, sayKey, who)) }, label);
          return h(React.Fragment, null, doc ? h(DocDetail, { key: `${doc.type}:${doc.no}`, t, no: doc.no, type: doc.type, backLabel: text(c.name), onBack: () => setDoc(null), onOpen: setDoc }) : null, h('div', { className: 'rgbsd-enter', style: doc ? { display: 'none' } : undefined }, back,
            h('div', { className: 'rgbsd-ph' },
              h('div', { className: 'rgbsd-grow' },
                h('h1', { className: 'rgbsd-wrap' }, text(c.name), h('span', { className: levelClass(c.level), style: { marginLeft: 8, verticalAlign: 3 } }, t('card.level', { level: c.level }))),
                h('p', null, [c.country, c.region, c.owner ? `${t('cd.owner')} ${c.owner}` : ''].filter(Boolean).join(' · '))),
              act(t('cd.act.follow'), 'cd.say.follow', true), act(t('cd.act.quote'), 'cd.say.quote'), canEdit || !canWrite ? null : act(t('cd.act.edit'), 'cd.say.edit'), // 能在页内编辑时不再放「改资料」(交给助理的那个)
              webUrl(c.url) ? h('a', { className: 'rgbsd-btn rgbsd-btn-m', href: c.url, target: '_blank', rel: 'noreferrer', style: { textDecoration: 'none' } }, h(Icon, { name: 'external', size: 14 }), t('card.open')) : null),
            hint ? h('div', { className: 'rgbsd-sec', role: 'status', style: { fontSize: 12, marginBottom: 8 } }, hint) : null,
            h('div', { className: 'rgbsd-cd' },
              h('div', { className: 'rgbsd-cd-col' },
                h(Panel, { title: t('cd.info'), icon: 'customer', extra: canEdit && !editing ? h('button', { type: 'button', className: 'rgbsd-btn', onClick: () => { setSaved(null); setEditing(true); } }, h(Icon, { name: 'pen', size: 13 }), h('span', { style: { marginLeft: 4 } }, t('ce.edit'))) : null },
                  saved && !editing ? h('div', { className: 'rgbsd-row rgbsd-sec', role: 'status', style: { fontSize: 12, margin: '0 0 8px', minHeight: 28 } },
                    h('span', { className: saved.same ? '' : 'rgbsd-ok', style: { fontWeight: 600 } }, t(saved.same ? 'ce.same' : 'ce.saved')),
                    saved.same ? null : h('span', { className: 'rgbsd-wrap rgbsd-grow', style: { flexBasis: 120 } }, arr(saved.changes).map((x) => x.label).filter((x, i, l) => l.indexOf(x) === i).join('、')),
                    saved.change_id ? h(UndoButton, { changeId: saved.change_id, t, onDone: () => { setSaved(null); delete snap.customers; delete snap.home; load(); } }) : null) : null,
                  editing ? h(CustomerEdit, { t, c, dirtyRef, onDone: afterSave, onCancel: () => setEditing(false) }) : h('dl', { className: 'rgbsd-cd-kv' },
                    dd(t('card.address'), text(c.address), t('card.noAddress')),
                    dd(t('card.contact'), people.length ? people.map((x, i) => h('div', { key: x.contact_id || i, className: 'rgbsd-cd-person' },
                      h('div', null, h('span', { className: 'rgbsd-name' }, text(x.name) || t('card.noName')),
                        x.title ? h('span', { className: 'rgbsd-sec', style: { marginLeft: 6 } }, text(x.title)) : null,
                        x.primary && people.length > 1 ? h('span', { className: 'rgbsd-badge rgbsd-t-c', style: { marginLeft: 6, verticalAlign: 1 } }, t('card.primary')) : null),
                      x.email || x.phone ? h('div', { className: 'rgbsd-sec rgbsd-num', style: { fontSize: 12 } }, [text(x.email), text(x.phone)].filter(Boolean).join(' · ')) : null))
                      : (Array.isArray(c.contacts) ? '' : [contact.name, contact.phone].filter(Boolean).join(' · ')), t('card.noContact')),
                    known.size && !mailList.length ? null : dd(t(known.size ? 'cd.otherMail' : 'card.custMail'), mailList.length ? mailList.map((x) => h('div', { key: x }, x)) : '', '—'),
                    dd(t('cd.notes'), c.notes ? h('span', { style: { whiteSpace: 'pre-wrap' } }, text(c.notes)) : '', '—'))),
                h(Panel, { title: t('cd.docs'), icon: 'quote', tabs: [{ value: 'quotes', label: t('dp.tab.quotes', { n: quotes.length }) }, { value: 'pis', label: t('dp.tab.pis', { n: pis.length }) }], tab: dtab, onTab: setDtab },
                  docs.length ? h(Paged, { key: dtab, className: 'rgbsd-list', size: 5 }, docs.map((x) => {
                    const no = text(x.pi_no || x.quote_no);
                    const warn = !dead(x) && (/待审批|已退回|pending|rejected/i.test(text(x.approval_label)) || x.has_placeholder);
                    return h('button', { key: `${no}-${x.version}`, type: 'button', className: 'rgbsd-item', style: dead(x) ? { opacity: .55 } : undefined, onClick: () => setDoc({ no, type: dtab === 'pis' ? 'pi' : 'quote' }) },
                      h('div', { className: 'rgbsd-row', style: { flexWrap: 'nowrap', alignItems: 'baseline' } },
                        h('span', { className: 'rgbsd-name rgbsd-num', style: { flex: 'none' } }, no, x.version > 1 ? h('span', { className: 'rgbsd-ter', style: { marginLeft: 6, fontWeight: 400 } }, `V${x.version}`) : null),
                        h('span', { className: 'rgbsd-grow' }),
                        h('span', { className: 'rgbsd-num', style: { flex: 'none', fontWeight: 600 } }, usd(x.total_usd))),
                      h('div', { className: 'rgbsd-row rgbsd-sec', style: { fontSize: 12, marginTop: 2, flexWrap: 'nowrap', alignItems: 'baseline' } },
                        h('span', { style: { minWidth: 0, flex: '1 1 auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, text(x.title || x.pay_term)),
                        h('span', { className: warn ? 'rgbsd-warn' : 'rgbsd-ter', style: { flex: 'none' } }, dead(x) ? text(x.status_label) : [text(x.status_label), text(x.approval_label)].filter(Boolean).join(' · ')),
                        h('span', { className: 'rgbsd-ter rgbsd-num', style: { flex: 'none' } }, day(x.created_at))));
                  })) : h(Blank, null, t(dtab === 'pis' ? 'cd.noPis' : 'cd.noQuotes')))),
              h('div', { className: 'rgbsd-cd-col' },
                h(Panel, { title: t('cd.projects'), icon: 'project', tabs: closed.length ? [{ value: 'open', label: t('cd.tab.open', { n: c.open_total || open.length }) }, { value: 'closed', label: t('cd.tab.closed', { n: closed.length }) }] : null, tab: ptab, onTab: setPtab, count: closed.length ? null : open.length || null },
                  ptab === 'closed'
                    ? h(Paged, { key: 'closed', className: 'rgbsd-list', size: 5 }, closed.map((x) => h('button', { key: x.project_id, type: 'button', className: 'rgbsd-item', title: t('cd.pick.tip'), 'data-on': proj === x.project_id ? '' : undefined, 'aria-pressed': proj === x.project_id, onClick: () => setProj(proj === x.project_id ? null : x.project_id) },
                      h('div', { className: 'rgbsd-row' }, h('span', { className: statusClass(x.status) }, x.status), h('span', { className: 'rgbsd-wrap rgbsd-grow', style: { flexBasis: 160 } }, text(x.project))))))
                    : open.length ? h(Paged, { key: 'open', className: 'rgbsd-list', size: 5 }, open.map((x) => h('button', { key: x.project_id, type: 'button', className: 'rgbsd-item', title: t('cd.pick.tip'), 'data-on': proj === x.project_id ? '' : undefined, 'aria-pressed': proj === x.project_id, onClick: () => setProj(proj === x.project_id ? null : x.project_id) },
                      h('div', { className: 'rgbsd-row' },
                        h('span', { className: statusClass(x.status) }, x.status),
                        h('span', { className: levelClass(x.priority) }, x.priority),
                        h('span', { className: 'rgbsd-name rgbsd-wrap rgbsd-grow', style: { flexBasis: 160 } }, text(x.project)),
                        x.expected_amount ? h('span', { className: 'rgbsd-num rgbsd-sec', style: { fontSize: 12 } }, `${text(x.currency)} ${Number(x.expected_amount).toLocaleString('en-US')}`) : null),
                      h('div', { className: 'rgbsd-row rgbsd-ter rgbsd-num', style: { fontSize: 12, marginTop: 2 } },
                        x.days_since != null ? h('span', null, t('card.days', { n: x.days_since })) : null,
                        x.next_follow_at ? h('span', null, t('card.scheduled', { date: day(x.next_follow_at) })) : null,
                        x.paused ? h('span', null, t('card.paused')) : null,
                        x.win_prob != null ? h('span', null, `${x.win_prob}%`) : null)))) : h(Blank, null, t('card.noProjects'))),
                h(Panel, { title: t('cd.timeline'), icon: 'follow', count: events.length || null, tabs: [{ value: 'all', label: t('cd.f.all') }, { value: 'follow', label: t('cd.f.follow') }, { value: 'mail', label: t('cd.f.mail') }], tab: kind, onTab: setKind },
                  picked ? h('div', { style: { margin: '2px 0 4px' } }, h('span', { className: 'rgbsd-chip' }, h('span', null, `${t('cd.only')} · ${text(picked.project)}`), h('button', { type: 'button', title: t('cd.only.clear'), 'aria-label': t('cd.only.clear'), onClick: () => setProj(null) }, '×'))) : null,
                  events.length ? h(Paged, { key: `${kind}|${proj}`, size: 8 }, events.map((e, i) => {
                    const mail = e.type === 'email' && e.email_id ? mails[e.email_id] : null;
                    return h('div', { key: `${e.at}-${i}`, className: 'rgbsd-ev' },
                      h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12 } }, day(e.at)),
                      h('span', { className: 'rgbsd-sec', style: { fontSize: 12 } }, e.type === 'email' ? t(e.direction === '发出' ? 'ev.email.out' : 'ev.email.in') : t(e.type === 'followup' ? 'ev.followup' : 'ev.annotation')),
                      h('div', null,
                        h('div', { style: e.type === 'email' ? { fontWeight: 600 } : { whiteSpace: 'pre-wrap' } }, e.type === 'email' ? subj(e.text) : text(e.text)),
                        e.ai_summary ? h('div', { className: 'rgbsd-sec', style: { fontSize: 12, marginTop: 2 } }, `${t('ev.summary')}：${e.ai_summary}`) : null,
                        !picked && all.length > 1 && e.project ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 2 } }, `${t('cp.project')}：${text(e.project)}`) : null,
                        mail && mail !== 'loading' && !mail.error ? h(React.Fragment, null,
                          h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 6 } }, `${t('mail.from')}：${text(mail.from)}`),
                          mail.to ? h('div', { className: 'rgbsd-ter rgbsd-clamp', style: { fontSize: 12 } }, `${t('mail.to')}：${text(mail.to)}`) : null,
                          h('div', { className: 'rgbsd-body' }, plain(mail.body)),
                          mail.truncated ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 4 } }, t('mail.truncated')) : null) : null,
                        mail && mail.error ? h('div', { className: 'rgbsd-warn', style: { fontSize: 12, marginTop: 4 } }, mail.error) : null,
                        e.type === 'email' && e.email_id ? h('div', { className: 'rgbsd-acts' },
                          h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', disabled: mail === 'loading', 'aria-expanded': !!mail && mail !== 'loading', onClick: () => toggleMail(e.email_id) }, mail === 'loading' ? t('loading') : mail && !mail.error ? t('cd.mail.close') : t('cd.mail.open')),
                          e.direction !== '发出' && mail && mail !== 'loading' && !mail.error ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: () => ask(sayT(t, 'mail.reply.say', { id: e.email_id })) }, t('inq.reply')) : null) : null));
                  })) : h(Blank, null, recent.length ? t('cd.none') : t('card.noRecent')),
                  recent.length >= 40 ? h('div', { className: 'rgbsd-ter', style: { fontSize: 12, marginTop: 6 } }, t('cd.capped', { n: recent.length })) : null)))));
        }

        /** 客户页: 名下客户与在跟项目两张清单, 本页内搜索; 点一行进这个客户的详情页(清单留在原地不卸掉, 回来时搜索词和翻到第几页都还在)。询价组没有这两样, 说明一句。 */
        function CustomersView({ t, me }) {
          const [data, setData] = useState(PREVIEW.customersPage || snap.customers || null);
          const [error, setError] = useState('');
          const [tab, setTab] = useState(PREVIEW.customersTab || 'customers');
          const [q, setQ] = useState('');
          const [sel, setSel] = useState(PREVIEW.customerDetail ? { id: PREVIEW.customerDetail.customer.customer_id, name: PREVIEW.customerDetail.customer.name, focus: PREVIEW.detailFocus || null } : null);
          const load = useCallback(() => { setError(''); fresh('customers', () => api('/customers'), setData, (e) => setError(e.message)); }, []);
          useEffect(() => { if (!PREVIEW.customersPage && me.role !== 'inquiry') load(); }, [load]);
          if (me.role === 'inquiry') return h('div', { className: 'rgbsd-enter' }, h(PageHead, { title: t('cp.title') }), h(Blank, null, t('cp.na')));
          if (error) return h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: load }, t('retry')));
          if (!data) return h('div', { className: 'rgbsd-ter', style: { marginTop: 20 } }, t('loading'));
          const word = q.trim().toLowerCase();
          const has = (...parts) => !word || word.split(/\s+/).every((w) => parts.join(' ').toLowerCase().includes(w));
          const customers = arr(data.customers && data.customers.items), projects = arr(data.projects && data.projects.items);
          const cRows = customers.filter((c) => has(c.name, c.country, c.region));
          const pRows = [...projects].sort((x, y) => (y.days_since || 0) - (x.days_since || 0)).filter((x) => has(x.customer, x.project, x.last_note));
          return h(React.Fragment, null, sel ? h(CustomerDetail, { key: sel.id, t, id: sel.id, name: sel.name, focus: sel.focus, onBack: () => setSel(null) }) : null, h('div', { className: 'rgbsd-enter', style: sel ? { display: 'none' } : undefined },
            h(PageHead, { title: t('cp.title'), note: t('cp.note') }),
            h('div', { className: 'rgbsd-tb' },
              h(Seg, { value: tab, onPick: setTab, options: [{ value: 'customers', label: t('cp.tab.customers', { n: cRows.length }) }, { value: 'projects', label: t('cp.tab.projects', { n: pRows.length }) }] }),
              h('span', { className: 'rgbsd-grow' }),
              h('input', { className: 'rgbsd-input rgbsd-pt-search', value: q, placeholder: t('cp.ph'), 'aria-label': t('cp.title'), onChange: (e) => setQ(e.target.value) })),
            tab === 'customers'
              ? (cRows.length ? h('div', { className: 'rgbsd-pt-wrap' }, h('table', { className: 'rgbsd-pt rgbsd-pt-flat' },
                h('thead', null, h('tr', null, h('th', { className: 'rgbsd-pt-l', style: { width: 56 } }, t('cp.level')), h('th', { className: 'rgbsd-pt-l' }, t('dp.customer')), h('th', { className: 'rgbsd-pt-l' }, t('cp.country')), h('th', null, t('cp.open')))),
                h(Paged, { as: 'tbody', key: word, size: 12 }, cRows.map((c) => clickRow(c.customer_id, () => setSel({ id: c.customer_id, name: c.name }), [
                  h('td', { key: 'l', className: 'rgbsd-pt-l' }, h('span', { className: levelClass(c.level) }, c.level)),
                  h('td', { key: 'n', className: 'rgbsd-pt-l rgbsd-pt-clip' }, h('b', null, text(c.name))),
                  h('td', { key: 'c', className: 'rgbsd-pt-l' }, [text(c.country), text(c.region)].filter(Boolean).join(' · ')),
                  h('td', { key: 'o', className: c.open_projects ? 'rgbsd-pt-main' : '' }, c.open_projects || 0)]))))) : h(Blank, null, t('cp.none')))
              : (pRows.length ? h('div', { className: 'rgbsd-pt-wrap' }, h('table', { className: 'rgbsd-pt rgbsd-pt-flat' },
                h('thead', null, h('tr', null, h('th', { className: 'rgbsd-pt-l', style: { width: 56 } }, t('cp.level')), h('th', { className: 'rgbsd-pt-l' }, t('dp.customer')), h('th', { className: 'rgbsd-pt-l' }, t('cp.project')), h('th', { className: 'rgbsd-pt-l' }, t('cp.state')), h('th', { className: 'rgbsd-pt-l' }, t('cp.last')))),
                h(Paged, { as: 'tbody', key: word, size: 12 }, pRows.map((x) => clickRow(x.project_id, () => (x.customer_id ? setSel({ id: x.customer_id, name: x.customer, focus: x.project_id }) : startChat(sayT(t, 'row.ask', { customer: x.customer, project: x.project, id: x.project_id }))), [
                  h('td', { key: 'l', className: 'rgbsd-pt-l' }, h('span', { className: levelClass(x.priority) }, x.priority)),
                  h('td', { key: 'c', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 180 } }, h('b', null, text(x.customer))),
                  h('td', { key: 'p', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 300 } }, text(x.project)),
                  h('td', { key: 's', className: `rgbsd-pt-l ${x.state === 'due' ? 'rgbsd-warn' : ''}` }, text(x.reason) || text(x.status)),
                  h('td', { key: 'n', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 260 } }, [day(x.last_note_date), text(x.last_note)].filter(Boolean).join(' '))]))))) : h(Blank, null, t('cp.none')))));
        }

        // ---------- 审批面板 + 老板端(v0.28, 用户 12-21) ----------
        // 审批: 材料在页面里看, 批准 / 退回要照着 CRM 发来的图输 4 位验证码(只有人看得到这张图, 助理看不到), 输完第四位就提交。
        // 老板端(仅管理员): 销售数据 / A 级项目更新 / 新询盘(可催办、指派)。四页都是侧栏独立入口, 按账号权限出现。
        const canCode = (me) => !!(me && (me.can || {}).approve && arr(me.features).includes('approve_code'));
        const isBoss = (me) => !!(me && me.role === 'admin' && arr(me.features).includes('boss'));
        const PAGE_ID = { approvals: `${PANEL}-approvals`, bsales: `${PANEL}-bsales`, aupdates: `${PANEL}-aupdates`, binq: `${PANEL}-binq` };
        const pageFocus = createStore(PREVIEW.pageFocus || null); // { view, type, no, wish, note }: 从别处点进某一页时, 要它开到哪一份
        /** 打开侧栏里的某一页(可带「开到哪一份」)。打不开(没有布局服务 / 这一页没登记)返回 false, 调用方自己退一步。 */
        function openPage(view, focus) {
          pageFocus.set(focus ? { view, ...focus } : null);
          if (!nav.panel) return false;
          try { nav.panel(PAGE_ID[view]); return true; } catch (e) { return false; }
        }
        const apKey = (x) => `${x && x.type === 'pi' ? 'pi' : 'quote'}:${text(x && x.no)}`;
        const usd0 = (v) => (v == null ? '' : `$${Math.round(Number(v)).toLocaleString('en-US')}`); // 清单里的金额: 取整到元, 位数齐
        const money2 = (v) => (v == null ? '—' : `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
        const curLines = (rows) => arr(rows).map((r) => `${text(r.currency)} ${Number(r.total || 0).toLocaleString('en-US')}`);
        /** 从首页点进来、而侧栏那一页打不开时的退路: 同一页当成首页的下一层显示, 左上带返回。 */
        function PageLayer({ backLabel, onBack, children }) { useBack(onBack); return h('div', null, h(BackBtn, { label: backLabel, onBack }), children); }

        /**
         * 验证码确认条: 就地展开, 不弹窗。要一张验证码图 → 四个格子, 输完第四位自动提交 → 对了才执行。
         * 输错清空重输(CRM 记次数, 3 次作废); 过期 / 作废就换一张。Esc = 取消。批准时可以顺手写一句意见(可不填)。
         */
        function CodeStrip({ t, items, decision, note, title, sub, onDone, onCancel }) {
          const pv = PREVIEW.code || null;
          const [phase, setPhase] = useState(pv ? pv.phase || 'ready' : 'loading'); // loading | ready | checking | dead
          const [ch, setCh] = useState(pv);
          const [digits, setDigits] = useState(pv && pv.digits ? pv.digits : ['', '', '', '']);
          const [msg, setMsg] = useState(pv ? pv.msg || '' : '');
          const [left, setLeft] = useState(pv ? pv.left || 112 : 0);
          const [opinion, setOpinion] = useState(text(decision === 'approved' ? note : ''));
          const [shake, setShake] = useState(0);
          const boxes = React.useRef([]), until = React.useRef(0), seq = React.useRef(0);
          const focusBox = (i) => setTimeout(() => { const el = boxes.current[i]; if (el) { try { el.focus(); el.select(); } catch (e) { /* 已卸载 */ } } }, 0);
          const request = useCallback(() => {
            const mine = ++seq.current;
            setPhase('loading'); setMsg(''); setDigits(['', '', '', '']);
            api('/approval/challenge', { items, decision, note: decision === 'rejected' ? note : undefined }).then((r) => {
              if (mine !== seq.current) return;
              until.current = Date.now() + (Number(r.expires_in) || 120) * 1000;
              setCh(r); setLeft(Number(r.expires_in) || 120); setPhase('ready');
            }, (e) => { if (mine === seq.current) { setPhase('dead'); setMsg(e.message); } });
          }, []);
          useEffect(() => { if (!pv) request(); return () => { seq.current++; }; }, []);
          // 图出来 / 输错清空之后, 光标回到第一格(等这一轮画完再放, 那时格子才可输入)
          useEffect(() => { if (phase === 'ready' && !pv) focusBox(0); }, [phase, shake]);
          useEffect(() => {
            if (phase !== 'ready' || pv) return undefined;
            const id = setInterval(() => { const s = Math.max(0, Math.ceil((until.current - Date.now()) / 1000)); setLeft(s); if (s <= 0) { setPhase('dead'); setMsg(t('ap.code.expired')); } }, 500);
            return () => clearInterval(id);
          }, [phase]);
          useBack(onCancel, true);
          const root = React.useRef(null);
          useEffect(() => { const el = root.current; if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 老内核 */ } } }, [phase === 'loading']);
          const submit = (code) => {
            setPhase('checking'); setMsg('');
            api('/approval/confirm', { challenge_id: ch.challenge_id, code, note: decision === 'approved' ? opinion.trim() : undefined }).then(onDone, (e) => {
              if (e.code === 'code_wrong' || e.code === 'code_format') { setDigits(['', '', '', '']); setMsg(e.message); setShake((n) => n + 1); setPhase('ready'); }
              else { setPhase('dead'); setMsg(e.message); }
            });
          };
          const put = (i, raw) => {
            let d = String(raw).replace(/\D/g, '');
            // 格子里已有一位又敲了一位: 取新敲的那一位
            if (digits[i] && d.length === 2) d = d[0] === digits[i] ? d[1] : d[0];
            const next = digits.slice();
            if (!d) { next[i] = ''; setDigits(next); return; }
            d.split('').slice(0, 4 - i).forEach((c, k) => { next[i + k] = c; }); // 一次进来几位(粘贴): 从这一格往后依次填
            setDigits(next);
            if (next.every(Boolean)) submit(next.join('')); else focusBox(Math.min(3, i + d.length));
          };
          const onKey = (i, e) => {
            if (e.key === 'Backspace' && !digits[i] && i > 0) { e.preventDefault(); const next = digits.slice(); next[i - 1] = ''; setDigits(next); focusBox(i - 1); }
            else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); focusBox(i - 1); }
            else if (e.key === 'ArrowRight' && i < 3) { e.preventDefault(); focusBox(i + 1); }
          };
          const busy = phase === 'checking', loading = phase === 'loading';
          const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
          return h('div', { ref: root, className: 'rgbsd-code rgbsd-enter', 'data-tone': decision === 'rejected' ? 'reject' : 'approve', role: 'group', 'aria-label': title },
            h('div', { className: 'rgbsd-code-what' },
              h('b', { className: 'rgbsd-wrap' }, title),
              sub ? h('span', { className: 'rgbsd-sec rgbsd-wrap' }, sub) : null,
              decision === 'approved' && phase !== 'dead' ? h('input', { className: 'rgbsd-input rgbsd-code-note', value: opinion, maxLength: 500, disabled: busy, placeholder: t('ap.opinion.ph'), 'aria-label': t('ap.opinion.ph'), onChange: (e) => setOpinion(e.target.value) }) : null),
            phase === 'dead'
              ? h('div', { className: 'rgbsd-code-dead', role: 'alert' },
                h('span', { className: 'rgbsd-wrap rgbsd-warn' }, msg),
                h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m', onClick: request }, t('ap.code.again')))
              : h('div', { className: 'rgbsd-code-enter' },
                h('div', { className: 'rgbsd-code-img' }, ch && ch.image && !loading
                  ? h('img', { src: ch.image, width: ch.image_width || 168, height: ch.image_height || 66, alt: t('ap.code.alt'), draggable: false })
                  : h('span', { className: 'rgbsd-sync' }, h('i', { 'aria-hidden': true }), t('ap.code.loading'))),
                h('div', { key: shake, className: 'rgbsd-code-boxes', 'data-shake': shake ? '' : undefined }, digits.map((d, i) => h('input', {
                  key: i, ref: (el) => { boxes.current[i] = el; }, className: 'rgbsd-code-box', value: d, disabled: busy || loading, inputMode: 'numeric', autoComplete: 'off', maxLength: 4,
                  'aria-label': t('ap.code.box', { n: i + 1 }), 'aria-invalid': msg ? true : undefined,
                  onChange: (e) => put(i, e.target.value), onKeyDown: (e) => onKey(i, e), onFocus: (e) => { try { e.target.select(); } catch (er) { /* 忽略 */ } },
                  onPaste: (e) => { const s = (e.clipboardData && e.clipboardData.getData('text')) || ''; if (/\d/.test(s)) { e.preventDefault(); put(i, s.replace(/\D/g, '').slice(0, 4)); } },
                }))),
                h('div', { className: 'rgbsd-code-hint', role: 'status' },
                  busy ? h('span', { className: 'rgbsd-sync' }, h('i', { 'aria-hidden': true }), t('ap.code.checking'))
                    : h(React.Fragment, null,
                      h('span', { className: msg ? 'rgbsd-warn' : '' }, msg || t('ap.code.hint')),
                      loading ? null : h('span', { className: 'rgbsd-num' }, t('ap.code.left', { t: clock })),
                      loading ? null : h('button', { type: 'button', className: 'rgbsd-linkbtn', onClick: request }, t('ap.code.swap'))))),
            h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost rgbsd-code-x', disabled: busy, onClick: onCancel }, t('ap.cancel')));
        }

        /** 一份单据的审批材料: 三个数(合计 / 让价 / 低于指导价几行) → 逐行对比 → 备注与条款 → 同项目以往报价。foot(m) = 底部的动作区, 由外面给。 */
        function ApprovalMaterial({ t, doc, decided, onFull, foot }) {
          const key = `apm:${apKey(doc)}`;
          const [m, setM] = useState((PREVIEW.apMaterial && PREVIEW.apMaterial[text(doc.no)]) || snap[key] || null);
          const [error, setError] = useState('');
          const load = useCallback(() => { setError(''); fresh(key, () => api('/approval/material', { type: doc.type, no: doc.no }), setM, (e) => setError(e.message)); }, [key]);
          useEffect(() => { if (!PREVIEW.apMaterial) load(); }, [load]);
          if (!m) return h('div', { className: 'rgbsd-ap-body' }, h('h2', { className: 'rgbsd-ap-no rgbsd-num' }, text(doc.no)),
            error ? h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: load }, t('retry')))
              : h('div', { className: 'rgbsd-ter' }, t('loading')));
          const gl = text(m.guide_label) === '指导价' ? t('ap.guide') : text(m.guide_label) === '报价单价' ? t('ap.guideq') : text(m.guide_label); // CRM 给的是中文叫法, 英文界面换成英文
          const isPi = m.type === 'pi', below = arr(m.below), worst = below.reduce((a, x) => (x.pct != null && x.pct < a ? x.pct : a), 0);
          const stat = (label, value, note, warn) => h('div', { className: 'rgbsd-ap-stat' }, h('span', null, label), h('b', { className: `rgbsd-num ${warn ? 'rgbsd-warn' : ''}` }, value), note ? h('span', { className: 'rgbsd-num' }, note) : null);
          const state = !m.pending ? (decided ? `${t(decided.decision === 'approved' ? 'ap.done.ok' : 'ap.done.back')} · ${[text(decided.decided_by), day(decided.decided_at)].filter(Boolean).join(' · ')}`
            : m.approval === 'approved' ? t('ap.state.approved') : m.approval === 'rejected' ? t('ap.state.rejected') : t('ap.state.gone')) : '';
          return h('div', { className: 'rgbsd-ap-body' },
            h('div', { className: 'rgbsd-ap-top' },
              h('div', { className: 'rgbsd-grow' },
                h('h2', { className: 'rgbsd-ap-no rgbsd-num rgbsd-wrap' }, text(m.no), m.version > 1 ? h('span', { className: 'rgbsd-ter' }, ` V${m.version}`) : null,
                  h('span', { className: 'rgbsd-badge rgbsd-t-d' }, t(isPi ? 'appr.pi' : 'appr.quote')),
                  !m.pending ? h('span', { className: `rgbsd-badge rgbsd-t-${m.approval === 'approved' ? 'ok' : m.approval === 'rejected' ? 'b' : 'd'}` }, t(m.approval === 'approved' ? 'ap.done.ok' : m.approval === 'rejected' ? 'ap.done.back' : 'ap.state.goneShort')) : null),
                h('p', { className: 'rgbsd-wrap' }, h('b', null, text(m.customer)), [text(m.project), text(m.title)].filter(Boolean).map((x) => ` · ${x}`).join('')),
                h('p', { className: 'rgbsd-ter rgbsd-wrap' }, t('ap.by', { who: text(m.created_by), date: day(m.created_at) }))),
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m', onClick: () => onFull({ no: text(m.no), type: m.type }) }, h(Icon, { name: isPi ? 'pi' : 'quote', size: 14 }), t('ap.full'))),
            h('div', { className: 'rgbsd-ap-stats' },
              stat(t('doc.total'), money2(m.total_usd), m.gap_usd ? t('ap.total.base', { base: gl, v: money2(Number(m.total_usd) + Number(m.gap_usd)) }) : ''),
              stat(t('ap.gap', { base: gl }), m.gap_usd ? money2(m.gap_usd) : '—', m.gap_usd && m.gap_pct != null ? t('ap.gap.pct', { n: m.gap_pct, base: gl }) : t('ap.gap.none'), !!m.gap_usd),
              isPi && m.discount_usd ? stat(t('doc.discount'), money2(m.discount_usd), text(m.discount_note), true)
                : stat(t('ap.lines', { base: gl }), t('ap.lines.n', { n: m.below_total || 0 }), worst < 0 ? t('ap.lines.worst', { n: Math.abs(worst) }) : '', !!m.below_total)),
            m.block_reason ? h('div', { className: 'rgbsd-banner rgbsd-wrap', role: 'alert', style: { margin: '0 0 12px' } }, text(m.block_reason)) : null,
            m.warranty_over ? h('div', { className: 'rgbsd-ap-flag rgbsd-warn' }, h(Icon, { name: 'warn', size: 14 }), t('ap.warranty', { w: text(m.warranty) })) : null,
            below.length ? h('div', { className: 'rgbsd-ap-tw' }, h('table', { className: 'rgbsd-apt' },
              h('thead', null, h('tr', null, h('th', { className: 'rgbsd-pt-l' }, t('ap.col.item')), h('th', null, t('ap.col.qty')), h('th', null, gl), h('th', null, t('ap.col.price')), h('th', null, t('ap.col.diff')), h('th', null, t('ap.col.gap')))),
              h('tbody', null, below.map((x, i) => h('tr', { key: i },
                h('td', { className: 'rgbsd-pt-l' }, text(x.label)),
                h('td', { 'data-l': t('ap.col.qty') }, `${Number(x.qty).toLocaleString('en-US')} ${text(x.unit)}`),
                h('td', { className: 'rgbsd-ter', 'data-l': gl }, money2(x.guide)),
                h('td', { 'data-l': t('ap.col.price') }, h('b', null, money2(x.price))),
                h('td', { className: 'rgbsd-warn', 'data-l': t('ap.col.diff') }, x.pct != null ? `${x.pct}%` : '—'),
                h('td', { className: 'rgbsd-warn', 'data-l': t('ap.col.gap') }, x.gap != null ? `−${money2(x.gap)}` : '—')))))) : null,
            h('dl', { className: 'rgbsd-cd-kv rgbsd-ap-kv' },
              [h('dt', { key: 'n-t' }, t('ap.note')), h('dd', { key: 'n-d', className: m.note ? 'rgbsd-wrap' : 'rgbsd-ter' }, text(m.note) || t('ap.note.none'))],
              arr(m.terms).length ? [h('dt', { key: 't-t' }, t('doc.terms')), h('dd', { key: 't-d' }, arr(m.terms).map(text).join(' · '))] : null,
              m.approval_note && !m.pending ? [h('dt', { key: 'a-t' }, t('ap.opinion')), h('dd', { key: 'a-d', className: 'rgbsd-wrap' }, text(m.approval_note))] : null,
              arr(m.history).length ? [h('dt', { key: 'h-t' }, t('ap.history', { of: ({ 客户: t('ap.of.customer'), 项目: t('ap.of.project') })[text(m.history_of)] || text(m.history_of) })), h('dd', { key: 'h-d' }, arr(m.history).map((x, i) => h('div', { key: i, className: 'rgbsd-ap-h' },
                h('span', { className: 'rgbsd-num' }, text(x.no)), h('span', { className: 'rgbsd-num' }, money2(x.total_usd)), h('span', { className: x.below ? 'rgbsd-warn' : 'rgbsd-ter' }, [text(x.status), x.below ? t('appr.below') : ''].filter(Boolean).join(' · ')), h('span', { className: 'rgbsd-ter rgbsd-num' }, day(x.date)))))] : null),
            !m.pending ? h('div', { className: 'rgbsd-ap-foot' }, h('span', { className: 'rgbsd-sec rgbsd-wrap rgbsd-grow' }, state), webUrl(m.url) ? h(OpenLink, { url: m.url, t }) : null) : foot(m));
        }

        /** 审批面板: 左边清单(待审批 / 已处理), 右边摆着选中那一份的材料, 底部就地批准 / 退回。窄屏先看清单, 点一份进材料。 */
        function ApprovalsView({ t }) {
          const pf = useStore(pageFocus);
          const [data, setData] = useState(PREVIEW.approvalsPage || snap.approvals || null);
          const [error, setError] = useState('');
          const [tab, setTab] = useState(PREVIEW.apTab || 'wait');
          const [sel, setSel] = useState(PREVIEW.apSel || null);       // 右边摆着的那一份 { type, no }
          const [open, setOpen] = useState(!!PREVIEW.apOpen);          // 窄屏: 是不是进到了材料那一层
          const [picked, setPicked] = useState(PREVIEW.apPicked || {}); // 勾了要一起批的
          const [act, setAct] = useState(PREVIEW.apAct || null);       // null | { mode: 'approved' | 'reason' | 'rejected', batch, note }
          const [flash, setFlash] = useState(PREVIEW.apFlash || null);
          const [full, setFull] = useState(PREVIEW.apFull || null);    // 整份单据
          const load = useCallback(() => { setError(''); fresh('approvals', () => api('/approvals'), setData, (e) => setError(e.message)); }, []);
          useEffect(() => { if (!PREVIEW.approvalsPage) load(); }, [load]);
          const wait = arr(data && data.pending && data.pending.items), done = arr(data && data.recent && data.recent.items);
          const list = tab === 'done' ? done : wait;
          // 从别处带着「开到哪一份」进来(首页的待审批、对话里的卡片)
          useEffect(() => {
            if (!pf || pf.view !== 'approvals') return;
            if (pf.no) { setTab('wait'); setSel({ type: pf.type === 'pi' ? 'pi' : 'quote', no: text(pf.no) }); setOpen(true); setAct(pf.wish === 'rejected' ? { mode: 'reason', note: text(pf.note) } : pf.wish === 'approved' ? { mode: 'approved', note: text(pf.note) } : null); }
            pageFocus.set(null);
          }, [pf]);
          // 没选中哪一份时, 右边先摆第一份(只是摆出来看; 窄屏不因此跳进材料)
          useEffect(() => { if (!sel && list[0] && !(pf && pf.view === 'approvals')) setSel({ type: list[0].type, no: text(list[0].no) }); }, [data, tab]);
          if (error) return h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: load }, t('retry')));
          if (!data) return h('div', { className: 'rgbsd-ter', style: { marginTop: 20 } }, t('loading'));
          const pickedList = wait.filter((x) => picked[apKey(x)]);
          const pickedSum = pickedList.reduce((a, x) => a + Number(x.total_usd || 0), 0);
          const batch = !!(act && act.batch);
          const flags = (x) => [x.has_placeholder ? h('span', { key: 'a', className: 'rgbsd-err' }, t('appr.ask')) : null,
            x.discount_usd ? h('span', { key: 'd', className: 'rgbsd-warn rgbsd-num' }, t('appr.discount', { n: x.discount_usd })) : x.below_guide ? h('span', { key: 'b', className: 'rgbsd-warn' }, t('appr.below')) : null];
          const pick = (x) => { setSel({ type: x.type, no: text(x.no) }); setOpen(true); setAct(null); };
          const finish = (r) => {
            const ok = new Set(arr(r.done).map(apKey));
            const rest = wait.filter((x) => !ok.has(apKey(x)));
            ok.forEach((k) => { delete snap[`apm:${k}`]; });
            const next = { ...data, pending: { ...(data.pending || {}), items: rest, total: rest.length } };
            snap.approvals = next; setData(next);
            setFlash(r); setAct(null); setPicked({}); setOpen(false);
            setSel(rest[0] ? { type: rest[0].type, no: text(rest[0].no) } : null);
            if (!PREVIEW.approvalsPage) { load(); loadConn(true); }
          };
          const strip = (items, decision, note, title, sub) => h(CodeStrip, { key: `${decision}:${items.map(apKey).join(',')}:${note || ''}`, t, items, decision, note, title, sub, onDone: finish, onCancel: () => setAct(null) });
          const foot = (m) => {
            const item = { type: m.type, no: text(m.no) }, name = `${t(m.type === 'pi' ? 'appr.pi' : 'appr.quote')} ${text(m.no)}`;
            if (act && !act.batch && act.mode === 'approved' && m.can_approve) return strip([item], 'approved', act.note, t('ap.do.approve', { name }), t('ap.do.approve.sub', { total: money2(m.total_usd) }));
            if (act && !act.batch && act.mode === 'rejected') return strip([item], 'rejected', act.note, t('ap.do.reject', { name }), t('ap.do.reject.sub', { note: text(act.note) }));
            if (act && !act.batch && act.mode === 'reason') return h(RejectReason, { t, name, note: act.note, onNext: (note) => setAct({ mode: 'rejected', note }), onCancel: () => setAct(null) });
            return h('div', { className: 'rgbsd-ap-foot' },
              h('span', { className: 'rgbsd-ter rgbsd-wrap rgbsd-grow' }, t('ap.foot.note')),
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m', onClick: () => setAct({ mode: 'reason', note: '' }) }, t('appr.reject')),
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m rgbsd-btn-solid', disabled: !m.can_approve, title: m.can_approve ? undefined : text(m.block_reason), onClick: () => setAct({ mode: 'approved' }) }, h(Icon, { name: 'approve', size: 15 }), t('appr.approve')));
          };
          const row = (x) => {
            const k = apKey(x), on = !batch && sel && apKey(sel) === k;
            return h('div', { key: k, className: 'rgbsd-ap-row', 'data-on': on ? '' : undefined },
              tab === 'wait' ? h('input', { type: 'checkbox', className: 'rgbsd-ap-ck', checked: !!picked[k], disabled: !!x.has_placeholder, title: x.has_placeholder ? t('ap.ck.no') : t('ap.ck'), 'aria-label': `${t('ap.ck')} ${text(x.no)}`, onChange: (e) => { setPicked((p) => { const n = { ...p }; if (e.target.checked) n[k] = true; else delete n[k]; return n; }); if (batch) setAct(null); } }) : null,
              h('button', { type: 'button', className: 'rgbsd-ap-rowb', 'aria-current': on ? 'true' : undefined, onClick: () => pick(x) },
                h('span', { className: 'rgbsd-ap-r1' },
                  h('span', { className: 'rgbsd-badge rgbsd-t-d' }, t(x.type === 'pi' ? 'appr.pi' : 'appr.quote')),
                  h('b', { className: 'rgbsd-one rgbsd-grow' }, text(x.customer)),
                  h('span', { className: 'rgbsd-num', style: { fontWeight: 600, flex: 'none' } }, usd0(x.total_usd))),
                h('span', { className: 'rgbsd-ap-r2' },
                  h('span', { className: 'rgbsd-one rgbsd-grow rgbsd-num' }, [text(x.no), text(x.created_by)].filter(Boolean).join(' · ')),
                  tab === 'done' ? h('span', { className: `rgbsd-badge rgbsd-t-${x.decision === 'approved' ? 'ok' : 'b'}` }, t(x.decision === 'approved' ? 'ap.done.ok' : 'ap.done.back')) : flags(x),
                  h('span', { className: 'rgbsd-ter rgbsd-num', style: { flex: 'none' } }, day(tab === 'done' ? x.decided_at : x.created_at)))));
          };
          const decided = tab === 'done' && sel ? done.find((x) => apKey(x) === apKey(sel)) : null;
          return h(React.Fragment, null,
            full ? h(DocDetail, { key: `${full.type}:${full.no}`, t, no: full.no, type: full.type, backLabel: t('nav.approvals'), onBack: () => setFull(null), onOpen: setFull }) : null,
            h('div', { className: 'rgbsd-enter', style: full ? { display: 'none' } : undefined },
              h(PageHead, { title: t('nav.approvals'), note: t('ap.note.page') },
                webUrl(data.pending && data.pending.url) ? h('a', { className: 'rgbsd-btn rgbsd-btn-m', href: data.pending.url, target: '_blank', rel: 'noreferrer', style: { textDecoration: 'none' } }, h(Icon, { name: 'external', size: 14 }), t('card.open')) : null),
              flash ? h('div', { className: `rgbsd-update rgbsd-ap-flash ${arr(flash.failed).length ? '' : 'rgbsd-ap-ok'}`, role: 'status' },
                h(Icon, { name: arr(flash.failed).length ? 'warn' : 'done', size: 16 }),
                h('span', { className: 'rgbsd-wrap rgbsd-grow' },
                  arr(flash.done).length ? h('b', null, t(flash.decision === 'rejected' ? 'ap.flash.back' : 'ap.flash.ok', { n: arr(flash.done).length })) : null,
                  arr(flash.done).length ? h('span', { className: 'rgbsd-sec rgbsd-num' }, ` ${arr(flash.done).map((x) => text(x.no)).join('、')}`) : null,
                  arr(flash.failed).map((x, i) => h('span', { key: i, className: 'rgbsd-warn', style: { display: 'block' } }, t('ap.flash.fail', { no: text(x.no), reason: text(x.reason) })))),
                h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: () => setFlash(null) }, t('ap.flash.x'))) : null,
              h('div', { className: 'rgbsd-ap', 'data-open': open ? '' : undefined },
                h('section', { className: 'rgbsd-panel rgbsd-ap-list' },
                  h('div', { className: 'rgbsd-panel-top' },
                    h(Seg, { value: tab, onPick: (v) => { setTab(v); setSel(null); setAct(null); setOpen(false); }, options: [{ value: 'wait', label: t('ap.tab.wait', { n: wait.length }) }, { value: 'done', label: t('ap.tab.done') }] })),
                  list.length ? h(Paged, { key: tab, className: 'rgbsd-ap-rows', size: 7 }, list.map(row))
                    : h('div', { className: 'rgbsd-ap-empty' }, h(Icon, { name: tab === 'done' ? 'history' : 'done', size: 22 }), h('span', null, t(tab === 'done' ? 'ap.empty.done' : 'appr.empty'))),
                  tab === 'wait' && pickedList.length ? h('div', { className: 'rgbsd-ap-batch' },
                    h('span', { className: 'rgbsd-grow rgbsd-num' }, t('ap.batch.n', { n: pickedList.length, total: money2(pickedSum) })),
                    h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: () => { setPicked({}); if (batch) setAct(null); } }, t('ap.batch.clear')),
                    h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m rgbsd-btn-solid', onClick: () => { setAct({ mode: 'approved', batch: true }); setOpen(true); } }, t('ap.batch.go'))) : null),
                h('section', { className: 'rgbsd-panel rgbsd-ap-main' },
                  h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost rgbsd-back rgbsd-ap-up', onClick: () => { setOpen(false); setAct(null); } }, h('span', { 'aria-hidden': true }, '‹'), t('ap.up')),
                  batch ? h('div', { className: 'rgbsd-ap-body' },
                    h('h2', { className: 'rgbsd-ap-no' }, t('ap.batch.title', { n: pickedList.length })),
                    h('p', { className: 'rgbsd-ter', style: { margin: '2px 0 10px', fontSize: 12 } }, t('ap.batch.note')),
                    h('div', { className: 'rgbsd-ap-tw' }, h('table', { className: 'rgbsd-apt' },
                      h('tbody', null, pickedList.map((x) => h('tr', { key: apKey(x) },
                        h('td', { className: 'rgbsd-pt-l' }, h('b', null, text(x.customer)), h('span', { className: 'rgbsd-ter rgbsd-num', style: { display: 'block', fontSize: 12 } }, [t(x.type === 'pi' ? 'appr.pi' : 'appr.quote'), text(x.no), text(x.created_by)].join(' · '))),
                        h('td', { className: 'rgbsd-pt-l' }, flags(x)),
                        h('td', null, h('b', null, money2(x.total_usd)))))))),
                    strip(pickedList.map((x) => ({ type: x.type, no: text(x.no) })), 'approved', '', t('ap.batch.do', { n: pickedList.length }), t('ap.do.approve.sub', { total: money2(pickedSum) })))
                    : sel ? h(ApprovalMaterial, { key: apKey(sel), t, doc: sel, decided, onFull: setFull, foot })
                      : h('div', { className: 'rgbsd-ap-empty' }, h(Icon, { name: 'approve', size: 22 }), h('span', null, t(tab === 'done' ? 'ap.empty.done' : 'appr.empty')))))));
        }
        /** 退回: 先写原因(业务会看到), 再去输验证码。 */
        function RejectReason({ t, name, note, onNext, onCancel }) {
          const [v, setV] = useState(text(note));
          useBack(onCancel, true);
          const ok = v.trim().length > 0;
          return h('div', { className: 'rgbsd-code rgbsd-enter', 'data-tone': 'reject' },
            h('div', { className: 'rgbsd-code-what', style: { gridColumn: '1 / -1' } },
              h('b', { className: 'rgbsd-wrap' }, t('ap.do.reject', { name })),
              h('textarea', { className: 'rgbsd-input rgbsd-code-reason', value: v, maxLength: 500, autoFocus: true, rows: 2, placeholder: t('ap.reason.ph'), 'aria-label': t('ap.reason.ph'), onChange: (e) => setV(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && ok) onNext(v.trim()); } })),
            h('div', { className: 'rgbsd-code-acts' },
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: onCancel }, t('ap.cancel')),
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m rgbsd-btn-solid', disabled: !ok, onClick: () => onNext(v.trim()) }, t('ap.reason.next'))));
        }

        // ---------- 老板端: 销售数据 ----------
        /** 每月询盘: 一个系列的柱图。只在最高的那个月和当月上面标数字, 其余鼠标停留 / 键盘聚焦时看; 还没到的月份留空。 */
        function MonthBars({ t, trend }) {
          const years = arr(trend.years);
          const [year, setYear] = useState(text(trend.year));
          const vals = arr((trend.by_year || {})[year]).length ? (trend.by_year || {})[year] : new Array(12).fill(0);
          const max = Math.max(1, ...vals), total = vals.reduce((a, n) => a + n, 0);
          const cur = year === text(trend.year) ? Number(trend.month) : 12;
          const peak = vals.indexOf(Math.max(...vals));
          return h(Panel, { title: t('bs.trend'), icon: 'inbox', count: t('bs.trend.total', { n: total }), extra: years.length > 1 ? h(Seg, { value: year, onPick: setYear, options: years.map((y) => ({ value: y, label: y })) }) : null },
            h('div', { className: 'rgbsd-bars', role: 'list', 'aria-label': t('bs.trend') }, vals.map((n, i) => {
              const future = i + 1 > cur, label = t('bs.trend.tip', { m: i + 1, n });
              return h('div', { key: i, className: 'rgbsd-bar', role: 'listitem', tabIndex: future ? -1 : 0, 'aria-label': future ? t('bs.trend.future', { m: i + 1 }) : label, 'data-tip': future ? undefined : label, 'data-now': i + 1 === cur && year === text(trend.year) ? '' : undefined },
                h('span', { className: 'rgbsd-bar-v rgbsd-num' }, !future && n > 0 && (i === peak || i + 1 === cur) ? n : ''),
                h('i', { className: 'rgbsd-bar-f', style: future || !n ? { height: 0 } : { '--p': (n / max).toFixed(4) } }),
                h('span', { className: 'rgbsd-bar-x rgbsd-num' }, i + 1));
            })),
            h('div', { className: 'rgbsd-ter', style: { fontSize: 11, marginTop: 6 } }, `${t('bs.trend.note')}${trend.no_date ? t('bs.trend.nodate', { n: trend.no_date }) : ''}`));
        }
        function BossSalesView({ t }) {
          const [data, setData] = useState(PREVIEW.bossSales || snap.bsales || null);
          const [error, setError] = useState('');
          const load = useCallback(() => { setError(''); fresh('bsales', () => api('/boss/sales'), setData, (e) => setError(e.message)); }, []);
          useEffect(() => { if (!PREVIEW.bossSales) load(); }, [load]);
          if (error) return h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: load }, t('retry')));
          if (!data) return h('div', { className: 'rgbsd-ter', style: { marginTop: 20 } }, t('loading'));
          const k = data.kpis || {}, wk = data.week || {};
          const week = (n, key) => (n > 0 ? t(key, { n }) : t('bs.week.none'));
          const tile = (label, icon, value, note, small) => h('div', { className: 'rgbsd-kpi rgbsd-kpi-flat' },
            h('span', { className: 'rgbsd-kpi-l' }, label, h(Icon, { name: icon, size: 16 })),
            small ? h('div', { className: 'rgbsd-kpi-money rgbsd-num' }, arr(value).length ? arr(value).map((x, i) => h('b', { key: i }, x)) : h('b', { className: 'rgbsd-zero' }, '—')) : h('b', { className: value ? '' : 'rgbsd-zero' }, value || 0),
            h('span', { className: 'rgbsd-kpi-n' }, note));
          const meter = (label, n, d) => { const p = d > 0 ? Math.round((n / d) * 100) : 0; return h('div', { className: 'rgbsd-meter' },
            h('div', { className: 'rgbsd-meter-t' }, h('span', null, label), h('b', { className: 'rgbsd-num' }, `${p}%`), h('span', { className: 'rgbsd-ter rgbsd-num' }, `${n} / ${d}`)),
            h('div', { className: 'rgbsd-meter-b', role: 'img', 'aria-label': `${label} ${p}%` }, h('i', { style: { width: `${p}%` } }))); };
          const regions = arr(data.regions);
          const money = (rows) => (arr(rows).length ? curLines(rows).map((x, i) => h('span', { key: i, style: { display: 'block' } }, x)) : h('span', { className: 'rgbsd-pt-na' }, '—'));
          return h('div', { className: 'rgbsd-enter' },
            h(PageHead, { title: t('nav.bsales'), note: t('bs.note', { date: text(data.as_of) }) },
              webUrl(data.url) ? h('a', { className: 'rgbsd-btn rgbsd-btn-m', href: data.url, target: '_blank', rel: 'noreferrer', style: { textDecoration: 'none' } }, h(Icon, { name: 'external', size: 14 }), t('card.open')) : null),
            h('div', { className: 'rgbsd-kpis' },
              tile(t('bs.open'), 'project', k.open, week(wk.open, 'bs.week.new')),
              tile(t('bs.a'), 'follow', k.a, week(wk.a, 'bs.week.new')),
              tile(t('bs.won'), 'done', k.won, `${t('bs.rate', { n: k.win_rate == null ? '—' : k.win_rate })} · ${week(wk.won, 'bs.week.won')}`),
              tile(t('bs.pipe'), 'price', curLines(data.pipeline), t('bs.pipe.note'), true),
              tile(t('bs.wonAmt'), 'pi', curLines(data.won_amount), t('bs.cur.note'), true)),
            h('div', { className: 'rgbsd-bs2' },
              h(Panel, { title: t('bs.funnel'), icon: 'approve', count: t('bs.funnel.total', { n: k.total || 0 }) },
                h('div', { className: 'rgbsd-meters' }, meter(t('bs.quoted'), k.quoted || 0, k.total || 0), meter(t('bs.drawing'), k.has_drawing || 0, k.total || 0), meter(t('bs.wonRate'), k.won || 0, k.total || 0)),
                h('div', { className: 'rgbsd-ter', style: { fontSize: 11, marginTop: 8 } }, t('bs.funnel.note', { paused: k.paused || 0, lost: k.lost || 0 }))),
              data.trend ? h(MonthBars, { t, trend: data.trend }) : null),
            h('div', { className: 'rgbsd-panel-top', style: { margin: '18px 2px 8px' } }, h(Icon, { name: 'customer', size: 16, className: 'rgbsd-panel-ic' }), h('h2', { className: 'rgbsd-panel-h' }, t('bs.regions')), h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, t('bs.cur.note'))),
            h('div', { className: 'rgbsd-pt-wrap rgbsd-pt-auto' }, h('table', { className: 'rgbsd-pt rgbsd-pt-flat rgbsd-pt-cards' },
              h('thead', null, h('tr', null, h('th', { className: 'rgbsd-pt-l' }, t('bs.col.region')), h('th', null, t('bs.col.total')), h('th', null, t('bs.open')), h('th', null, t('bs.quoted')), h('th', null, t('bs.col.todo')), h('th', null, t('bs.drawing')), h('th', null, t('bs.won')), h('th', null, t('bs.col.lost')), h('th', null, t('bs.col.rate')), h('th', null, t('bs.pipe')), h('th', null, t('bs.wonAmt')))),
              h('tbody', null, regions.map((r) => h('tr', { key: r.region, style: r.total ? undefined : { opacity: .5 } },
                h('td', { className: 'rgbsd-pt-l' }, h('b', null, text(r.region))),
                h('td', { className: 'rgbsd-pt-main', 'data-l': t('bs.col.total') }, r.total), h('td', { 'data-l': t('bs.open') }, r.open), h('td', { 'data-l': t('bs.quoted') }, r.quoted), h('td', { 'data-l': t('bs.col.todo') }, r.pending_quote), h('td', { 'data-l': t('bs.drawing') }, r.has_drawing),
                h('td', { className: r.won ? 'rgbsd-pt-main' : '', 'data-l': t('bs.won') }, r.won), h('td', { 'data-l': t('bs.col.lost') }, r.lost),
                h('td', { 'data-l': t('bs.col.rate') }, r.win_rate == null ? h('span', { className: 'rgbsd-pt-na' }, '—') : `${r.win_rate}%`),
                h('td', { className: 'rgbsd-pt-money', 'data-l': t('bs.pipe') }, money(r.pipeline)), h('td', { className: 'rgbsd-pt-money', 'data-l': t('bs.wonAmt') }, money(r.won_amount))))))));
        }

        // ---------- 老板端: A 级项目更新 ----------
        function BossUpdatesView({ t }) {
          const [data, setData] = useState(PREVIEW.bossUpdates || snap.aupdates || null);
          const [error, setError] = useState('');
          const [tab, setTab] = useState(PREVIEW.buTab || '');
          const [q, setQ] = useState('');
          const [sel, setSel] = useState(PREVIEW.buSel || null);
          const load = useCallback(() => { setError(''); fresh('aupdates', () => api('/boss/updates'), setData, (e) => setError(e.message)); }, []);
          useEffect(() => { if (!PREVIEW.bossUpdates) load(); }, [load]);
          if (error) return h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: load }, t('retry')));
          if (!data) return h('div', { className: 'rgbsd-ter', style: { marginTop: 20 } }, t('loading'));
          const items = arr(data.items), unread = items.filter((x) => x.unread), stale = items.filter((x) => x.stale);
          const cur = tab || (unread.length ? 'unread' : 'all'); // 有新进展就先看新进展, 没有就看全部
          const word = q.trim().toLowerCase();
          const has = (...parts) => !word || word.split(/\s+/).every((w) => parts.join(' ').toLowerCase().includes(w));
          const rows = (cur === 'unread' ? unread : cur === 'stale' ? stale : items).filter((x) => has(x.customer, x.project, x.owner, x.region, x.last_note));
          const open = (x) => {
            setSel({ id: x.customer_id, name: x.customer, focus: x.project_id });
            if (!x.unread || PREVIEW.bossUpdates) return;
            // 点开 = 看过: 与 CRM 网页点开项目一样, 红点一起消
            api('/boss/seen', { project_id: x.project_id }).then(() => {
              const next = { ...data, unread: Math.max(0, (data.unread || 0) - 1), items: items.map((y) => (y.project_id === x.project_id ? { ...y, unread: false } : y)) };
              snap.aupdates = next; setData(next); loadConn(true);
            }, () => {});
          };
          return h(React.Fragment, null, sel ? h(CustomerDetail, { key: `${sel.id}:${sel.focus}`, t, id: sel.id, name: sel.name, focus: sel.focus, backLabel: t('nav.aupdates'), onBack: () => setSel(null) }) : null, h('div', { className: 'rgbsd-enter', style: sel ? { display: 'none' } : undefined },
            h(PageHead, { title: t('nav.aupdates'), note: t('bu.note') },
              webUrl(data.url) ? h('a', { className: 'rgbsd-btn rgbsd-btn-m', href: data.url, target: '_blank', rel: 'noreferrer', style: { textDecoration: 'none' } }, h(Icon, { name: 'external', size: 14 }), t('card.open')) : null),
            h('div', { className: 'rgbsd-tb' },
              h(Seg, { value: cur, onPick: setTab, options: [{ value: 'unread', label: t('bu.tab.unread', { n: unread.length }) }, { value: 'stale', label: t('bu.tab.stale', { n: stale.length }) }, { value: 'all', label: t('bu.tab.all', { n: items.length }) }] }),
              h('span', { className: 'rgbsd-grow' }),
              h('input', { className: 'rgbsd-input rgbsd-pt-search', value: q, placeholder: t('bu.ph'), 'aria-label': t('bu.ph'), onChange: (e) => setQ(e.target.value) })),
            rows.length ? h('div', { className: 'rgbsd-pt-wrap' }, h('table', { className: 'rgbsd-pt rgbsd-pt-flat rgbsd-pt-cards' },
              h('thead', null, h('tr', null, h('th', { className: 'rgbsd-pt-l' }, t('dp.customer')), h('th', { className: 'rgbsd-pt-l' }, t('cp.project')), h('th', { className: 'rgbsd-pt-l' }, t('bu.col.owner')), h('th', { className: 'rgbsd-pt-l' }, t('bu.col.last')), h('th', null, t('bu.col.gap')), h('th', null, t('bu.col.amount')), h('th', null, t('bu.col.prob')))),
              h(Paged, { as: 'tbody', key: `${cur}|${word}`, size: 10 }, rows.map((x) => clickRow(x.project_id, () => open(x), [
                h('td', { key: 'c', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 220 } }, h('span', { className: 'rgbsd-newrow' }, h('b', null, text(x.customer)), x.unread ? h('span', { className: 'rgbsd-new', role: 'img', title: t('bu.unread'), 'aria-label': t('bu.unread') }) : null)),
                h('td', { key: 'p', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 220 } }, text(x.project)),
                h('td', { key: 'o', className: 'rgbsd-pt-l', 'data-l': t('bu.col.owner') }, [text(x.owner) || t('bi.unowned'), text(x.region)].filter(Boolean).join(' · ')),
                h('td', { key: 'n', className: 'rgbsd-pt-l rgbsd-pt-two' }, x.last_date ? h(React.Fragment, null, h('b', { className: 'rgbsd-num', style: { fontWeight: 600 } }, day(x.last_date)), h('span', { className: 'rgbsd-sec', style: { fontSize: 12 } }, text(x.last_note))) : h('span', { className: 'rgbsd-ter' }, t('bu.nolog'))),
                h('td', { key: 'g', className: x.stale ? 'rgbsd-warn' : '', 'data-l': t('bu.col.gap') }, x.days_since == null ? '—' : t('inq.days', { n: x.days_since })),
                h('td', { key: 'a', 'data-l': t('bu.col.amount') }, x.amount ? `${text(x.currency)} ${Number(x.amount).toLocaleString('en-US')}` : h('span', { className: 'rgbsd-pt-na' }, '—')),
                h('td', { key: 'w', 'data-l': t('bu.col.prob') }, x.win_prob == null ? h('span', { className: 'rgbsd-pt-na' }, '—') : `${x.win_prob}%`)]))))) : h(Blank, null, t(cur === 'unread' ? 'bu.none.unread' : 'hl.none'))));
        }

        // ---------- 老板端: 新询盘(催办 / 指派) ----------
        function BossInquiriesView({ t }) {
          const [data, setData] = useState(PREVIEW.bossInq || snap.binq || null);
          const [error, setError] = useState('');
          const [tab, setTab] = useState(PREVIEW.biTab || 'wait');
          const [q, setQ] = useState('');
          const [mail, setMail] = useState(null);
          const [cust, setCust] = useState(null);
          const [ex, setEx] = useState(PREVIEW.biEx || null); // 展开着的那一行 { key, mode: 'remind' | 'assign', note, who, pending, busy, err }
          const [flash, setFlash] = useState(PREVIEW.biFlash || '');
          const load = useCallback(() => { setError(''); fresh('binq', () => api('/boss/inquiries'), setData, (e) => setError(e.message)); }, []);
          useEffect(() => { if (!PREVIEW.bossInq) load(); }, [load]);
          if (error) return h('div', { className: 'rgbsd-banner rgbsd-row', role: 'alert' }, h('span', { className: 'rgbsd-wrap rgbsd-grow' }, error), h('button', { type: 'button', className: 'rgbsd-btn', onClick: load }, t('retry')));
          if (!data) return h('div', { className: 'rgbsd-ter', style: { marginTop: 20 } }, t('loading'));
          const items = arr(data.items), people = arr(data.assignable);
          const wait = items.filter((x) => !x.replied), unowned = items.filter((x) => x.unowned);
          const word = q.trim().toLowerCase();
          const has = (...parts) => !word || word.split(/\s+/).every((w) => parts.join(' ').toLowerCase().includes(w));
          const rows = (tab === 'unowned' ? unowned : tab === 'all' ? items : wait).filter((x) => has(x.company, x.from_name, x.from_addr, x.subject, x.summary, x.spec, x.owner));
          // 这一档在 CRM 里一共几条 / 这里拿到了几条: 拿全了就只写「共 N 条」
          const tabHave = tab === 'unowned' ? unowned.length : tab === 'all' ? items.length : wait.length;
          const tabTotal = Math.max(tabHave, tab === 'wait' ? Number(data.unreplied) || 0 : tab === 'all' ? Number(data.total) || 0 : 0);
          const fail = (e) => setEx((s) => (s ? { ...s, busy: false, err: e.message } : s));
          const after = (message) => { setEx(null); setFlash(message); load(); loadConn(true); };
          const remind = (x) => { setEx((s) => ({ ...s, busy: true, err: '' })); api('/boss/remind', { thread_key: x.thread_key, note: text(ex.note).trim() }).then((r) => after(text(r.summary)), fail); };
          const prepare = (x) => { setEx((s) => ({ ...s, busy: true, err: '' })); api('/boss/assign', { thread_key: x.thread_key, assignee: ex.who, note: text(ex.note).trim() }).then((p) => setEx((s) => (s ? { ...s, busy: false, pending: p } : s)), fail); };
          const commit = () => { setEx((s) => ({ ...s, busy: true, err: '' })); api('/pending/commit', { pending_id: ex.pending.pending_id }).then((r) => after(text(r.summary)), fail); };
          const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
          const toggle = (x, mode) => setEx(ex && ex.key === x.thread_key && ex.mode === mode ? null : { key: x.thread_key, mode, note: '', who: '' });
          const sub = (x) => {
            if (!ex || ex.key !== x.thread_key) return null;
            const name = text(x.company || x.from_name || x.from_addr);
            const line = ex.pending && arr(ex.pending.lines).find((l) => l.from && l.to);
            return h('tr', { key: 'sub', className: 'rgbsd-pt-sub' }, h('td', { colSpan: 7 },
              h('div', { className: 'rgbsd-bi-form' },
                h('b', { className: 'rgbsd-wrap' }, ex.mode === 'remind' ? t(x.reminded ? 'bi.remind.again' : 'bi.remind.title', { who: nm(x.owner), name }) : t('bi.assign.title', { name })),
                ex.pending ? h('span', { className: 'rgbsd-sec rgbsd-wrap', style: { flexBasis: '100%' } }, [line ? `${text(line.label)}：${text(line.from)} → ${text(line.to)}` : text(ex.pending.summary), text(ex.pending.consequence)].filter(Boolean).join('。'))
                  : h(React.Fragment, null,
                    ex.mode === 'assign' ? h('select', { className: 'rgbsd-input rgbsd-bi-who', value: ex.who, 'aria-label': t('bi.assign.who'), disabled: ex.busy, autoFocus: true, onChange: (e) => setEx({ ...ex, who: e.target.value, err: '' }) },
                      h('option', { value: '' }, t('bi.assign.who')), people.map((p) => h('option', { key: p.username, value: p.username }, text(p.name)))) : null,
                    h('input', { className: 'rgbsd-input rgbsd-bi-note', value: ex.note, maxLength: 300, disabled: ex.busy, autoFocus: ex.mode === 'remind', placeholder: t('bi.note.ph'), 'aria-label': t('bi.note.ph'), onChange: (e) => setEx({ ...ex, note: e.target.value }), onKeyDown: (e) => { if (e.key === 'Enter' && ex.mode === 'remind') remind(x); else if (e.key === 'Escape') { e.preventDefault(); setEx(null); } } })),
                ex.err ? h('span', { className: 'rgbsd-err rgbsd-wrap', role: 'alert', style: { flexBasis: '100%' } }, ex.err) : null,
                h('span', { className: 'rgbsd-grow' }),
                h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', disabled: ex.busy, onClick: () => setEx(null) }, t('ap.cancel')),
                ex.mode === 'remind' ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m rgbsd-btn-solid', disabled: ex.busy, onClick: () => remind(x) }, t(ex.busy ? 'bi.sending' : 'bi.remind.go'))
                  : ex.pending ? h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m rgbsd-btn-solid', disabled: ex.busy, onClick: commit }, text(ex.pending.confirm_label) || t('bi.assign.confirm'))
                    : h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-m rgbsd-btn-solid', disabled: ex.busy || !ex.who, onClick: () => prepare(x) }, t('bi.assign.next')))));
          };
          const layer = mail ? h(MailDetail, { key: `m${mail}`, t, id: mail, backLabel: t('nav.binq'), onBack: () => setMail(null), onMail: setMail, onCustomer: (id, name) => { setCust({ id, name }); } }) : null;
          return h(React.Fragment, null,
            cust ? h(CustomerDetail, { key: `c${cust.id}`, t, id: cust.id, name: cust.name, backLabel: t('md.prev'), onBack: () => setCust(null) }) : null,
            h('div', { style: cust ? { display: 'none' } : undefined }, layer),
            h('div', { className: 'rgbsd-enter', style: mail || cust ? { display: 'none' } : undefined },
              h(PageHead, { title: t('nav.binq'), note: t('bi.note') },
                webUrl(data.url) ? h('a', { className: 'rgbsd-btn rgbsd-btn-m', href: data.url, target: '_blank', rel: 'noreferrer', style: { textDecoration: 'none' } }, h(Icon, { name: 'external', size: 14 }), t('card.open')) : null),
              flash ? h('div', { className: 'rgbsd-update rgbsd-ap-flash rgbsd-ap-ok', role: 'status' }, h(Icon, { name: 'done', size: 16 }), h('span', { className: 'rgbsd-wrap rgbsd-grow' }, flash), h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: () => setFlash('') }, t('ap.flash.x'))) : null,
              h('div', { className: 'rgbsd-tb' },
                h(Seg, { value: tab, onPick: (v) => { setTab(v); setEx(null); }, options: [{ value: 'wait', label: t('hl.inq.wait', { n: wait.length }) }, { value: 'unowned', label: t('bi.tab.unowned', { n: unowned.length }) }, { value: 'all', label: t('hl.inq.all', { n: items.length }) }] }),
                h('span', { className: 'rgbsd-tb-note rgbsd-num' }, shownNote(t, rows.length, tabTotal, tabTotal > tabHave)),
                h('span', { className: 'rgbsd-grow' }),
                h('input', { className: 'rgbsd-input rgbsd-pt-search', value: q, placeholder: t('hl.ph'), 'aria-label': t('hl.ph'), onChange: (e) => setQ(e.target.value) })),
              rows.length ? h('div', { className: 'rgbsd-pt-wrap' }, h('table', { className: 'rgbsd-pt rgbsd-pt-flat rgbsd-pt-cards' },
                h('thead', null, h('tr', null, h('th', { className: 'rgbsd-pt-l' }, t('hl.col.from')), h('th', { className: 'rgbsd-pt-l' }, t('hl.col.subject')), h('th', { className: 'rgbsd-pt-l' }, t('bi.col.owner')), h('th', null, t('hl.col.when')), h('th', { className: 'rgbsd-pt-l' }, t('doc.status')), h('th', { className: 'rgbsd-pt-l', colSpan: 2 }, t('bi.col.act')))),
                h(Paged, { as: 'tbody', key: `${tab}|${word}`, size: 10 }, rows.map((x) => h(React.Fragment, { key: x.thread_key },
                  clickRow('row', () => setMail(x.email_id), [
                    h('td', { key: 'c', className: 'rgbsd-pt-l rgbsd-pt-clip', style: { maxWidth: 200 } }, h('b', null, text(x.company || x.from_name || x.from_addr))),
                    h('td', { key: 's', className: 'rgbsd-pt-l rgbsd-pt-two' }, h('b', { style: { fontWeight: 600 } }, subj(x.subject)), h('span', { className: 'rgbsd-sec', style: { fontSize: 12 } }, [text(x.spec), text(x.summary)].filter(Boolean).join(' · '))),
                    h('td', { key: 'o', className: `rgbsd-pt-l ${x.unowned ? 'rgbsd-warn' : ''}`, 'data-l': t('bi.col.owner') }, x.unowned ? t('bi.unowned') : nm(x.owner)),
                    h('td', { key: 'd', 'data-l': t('hl.col.when') }, t('inq.days', { n: x.days })),
                    h('td', { key: 'r', className: 'rgbsd-pt-l' }, h('span', { className: x.replied ? 'rgbsd-ter' : 'rgbsd-warn' }, t(x.replied ? 'inq.replied' : 'hl.inq.todo')), x.reminded ? h('span', { className: 'rgbsd-badge rgbsd-t-c', style: { marginLeft: 6 }, title: text(x.reminder_note) || undefined }, t('bi.reminded')) : null),
                    h('td', { key: 'a', className: 'rgbsd-pt-l rgbsd-bi-acts', colSpan: 2 },
                      h('button', { type: 'button', className: 'rgbsd-btn', disabled: !!x.unowned, title: x.unowned ? t('bi.remind.no') : undefined, onClick: stop(() => toggle(x, 'remind')), onKeyDown: (e) => e.stopPropagation() }, t(x.reminded ? 'bi.remind.more' : 'bi.remind')),
                      h('button', { type: 'button', className: 'rgbsd-btn', onClick: stop(() => toggle(x, 'assign')), onKeyDown: (e) => e.stopPropagation() }, t('bi.assign')))]),
                  sub(x)))))) : h(Blank, null, t('hl.none'))));
        }

        // ---------- 对话里的三张新卡: 审批材料(带「去审批」入口) / 销售数据 / A 级项目更新 ----------
        function GoButton({ t, view, focus, label, solid }) {
          const [miss, setMiss] = useState(false);
          return h(React.Fragment, null,
            h('button', { type: 'button', className: `rgbsd-btn ${solid ? 'rgbsd-btn-go' : ''}`, onClick: () => { if (!openPage(view, focus)) setMiss(true); } }, label),
            miss ? h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, t('go.miss', { page: t(`nav.${view}`) })) : null);
        }
        function ApproveGoCard({ m, t }) {
          const kind = t(m.type === 'pi' ? 'appr.pi' : 'appr.quote');
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' }, h('span', { className: 'rgbsd-title' }, t('ap.card.title')), h('span', { className: 'rgbsd-grow' })),
            h('div', { className: 'rgbsd-row' },
              h('span', { className: 'rgbsd-badge rgbsd-t-d' }, kind),
              h('span', { className: 'rgbsd-name rgbsd-wrap rgbsd-num' }, text(m.no)),
              h('span', { className: 'rgbsd-sec rgbsd-wrap rgbsd-grow', style: { flexBasis: 120 } }, text(m.customer)),
              h('span', { className: 'rgbsd-num', style: { flex: 'none', fontWeight: 600 } }, usd(m.total_usd))),
            h('div', { className: 'rgbsd-row rgbsd-ter', style: { fontSize: 12, marginTop: 2 } },
              h('span', { className: 'rgbsd-wrap' }, [text(m.title), text(m.created_by)].filter(Boolean).join(' · ')),
              m.below_total ? h('span', { className: 'rgbsd-warn rgbsd-num' }, t('ap.card.below', { n: m.below_total, gap: usd(m.gap_usd), pct: m.gap_pct == null ? '' : m.gap_pct })) : null,
              m.discount_usd ? h('span', { className: 'rgbsd-warn rgbsd-num' }, t('appr.discount', { n: m.discount_usd })) : null),
            m.block ? h('div', { className: 'rgbsd-err rgbsd-wrap', style: { fontSize: 12, marginTop: 4 } }, text(m.block)) : null,
            h('div', { className: 'rgbsd-acts' }, m.pending
              ? h(GoButton, { t, view: 'approvals', focus: { type: m.type, no: text(m.no), wish: m.wish, note: text(m.note) }, label: t(m.wish === 'approved' ? 'ap.card.go.ok' : m.wish === 'rejected' ? 'ap.card.go.back' : 'dd.act.approve'), solid: true })
              : h('span', { className: 'rgbsd-ter', style: { fontSize: 12 } }, t('ap.state.gone'))));
        }
        function SalesCard({ m, t }) {
          const k = m.kpis || {}, wk = m.week || {};
          const cell = (label, value, note) => h('div', { className: 'rgbsd-sc-cell' }, h('span', null, label), h('b', { className: 'rgbsd-num' }, value), note ? h('span', { className: 'rgbsd-num' }, note) : null);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' }, h('span', { className: 'rgbsd-title' }, t('nav.bsales')), h('span', { className: 'rgbsd-ter rgbsd-num', style: { fontSize: 12 } }, text(m.as_of)), h('span', { className: 'rgbsd-grow' }), h(OpenLink, { url: m.url, t })),
            h('div', { className: 'rgbsd-sc' },
              cell(t('bs.open'), k.open || 0, wk.open ? t('bs.week.new', { n: wk.open }) : ''),
              cell(t('bs.a'), k.a || 0, wk.a ? t('bs.week.new', { n: wk.a }) : ''),
              cell(t('bs.won'), k.won || 0, wk.won ? t('bs.week.won', { n: wk.won }) : ''),
              cell(t('bs.col.rate'), k.win_rate == null ? '—' : `${k.win_rate}%`, '')),
            h('div', { className: 'rgbsd-ter rgbsd-wrap rgbsd-num', style: { fontSize: 12, marginTop: 6 } }, `${t('bs.pipe')} ${curLines(m.pipeline).join(' + ') || '—'} · ${t('bs.wonAmt')} ${curLines(m.won_amount).join(' + ') || '—'}`),
            h('div', { className: 'rgbsd-acts' }, h(GoButton, { t, view: 'bsales', label: t('bs.card.go') })));
        }
        function AUpdatesCard({ m, t }) {
          const items = arr(m.items);
          return h('div', { className: 'rgbsd rgbsd-card' },
            h('div', { className: 'rgbsd-head' }, h('span', { className: 'rgbsd-title' }, t('bu.card.title', { total: m.total || 0, unread: m.unread || 0 })), h('span', { className: 'rgbsd-grow' })),
            items.length ? h(Paged, { size: 3 }, items.map((x) => h('div', { key: x.project_id, className: 'rgbsd-static' },
              h('div', { className: 'rgbsd-row' },
                h('span', { className: 'rgbsd-name rgbsd-wrap' }, text(x.customer)),
                x.unread ? h('span', { className: 'rgbsd-new', role: 'img', title: t('bu.unread'), 'aria-label': t('bu.unread') }) : null,
                h('span', { className: 'rgbsd-sec rgbsd-wrap rgbsd-grow', style: { flexBasis: 120 } }, text(x.project)),
                h('span', { className: `rgbsd-num ${x.stale ? 'rgbsd-warn' : 'rgbsd-ter'}`, style: { flex: 'none', fontSize: 12 } }, x.days_since == null ? '' : t('inq.days', { n: x.days_since }))),
              h('div', { className: 'rgbsd-ter rgbsd-wrap', style: { fontSize: 12, marginTop: 2 } }, [[text(x.owner), text(x.region)].filter(Boolean).join(' · '), x.last_date ? `${day(x.last_date)} ${text(x.last_note)}` : t('bu.nolog')].filter(Boolean).join(' ｜ '))))) : h('div', { className: 'rgbsd-ter' }, t('hl.none')),
            h('div', { className: 'rgbsd-acts' }, h(GoButton, { t, view: 'aupdates', label: t('bu.card.go') })));
        }

        /** 侧栏入口后面的数字: 待审批几份 / A 级项目几个有新进展 / 新询盘几条没回。没有就不出现。 */
        function NavCount({ view }) {
          const c = useStore(conn);
          const n = ((c.status === 'ready' && c.connected && c.me && c.me.counts) || {})[{ approvals: 'approvals', aupdates: 'a_unread', binq: 'new_inquiries' }[view]] || 0;
          return n ? h('span', { className: 'rgbsd-navn' }, n > 99 ? '99+' : n) : null;
        }

        /** 侧栏会话列表里的小标记: 这段对话在办哪个客户的事(鼠标停留显示名字)。没办过客户的事就不出现。 */
        function SessionMark({ sessionId, t }) {
          const name = useStore(tags)[sessionId];
          return name ? h('span', { className: 'rgbsd-smark', title: t('mark.tip', { name }), 'aria-label': t('mark.tip', { name }) }, h(Icon, { name: 'customer', size: 12 })) : null;
        }
        const SessionMarkSafe = (props) => h(Boundary, null, h(SessionMark, props));

        /** 输入框里的灰字提示(用户 12-17: DSH 自带的「描述你想构建的内容」不适合业务助理): 换成办事的说法, 顺带告诉 @ 和 / 能用。 */
        function InputHint({ t }) {
          const c = useStore(conn);
          const on = c.status === 'ready' && c.connected;
          return t(c.status === 'ready' && !on ? 'ph.off' : on && (c.me || {}).role === 'inquiry' ? 'ph.inquiry' : 'ph.sales');
        }

        // ---------- 侧栏图标与品牌 ----------
        const NavIcon = ({ size }) => h(Icon, { name: 'desk', size });
        /**
         * 侧栏底部、设置上面的一行快捷入口(用户 12-17): 打开 CRM 网页; 能审批的账号多一个「待审批」带数字, 点了让助理列出来。
         * 没连接时这一行是「连接 CRM」, 点了去业务台页。侧栏收成窄条时只剩图标。
         */
        function FootInner({ wide, t }) {
          const c = useStore(conn);
          useEffect(() => {
            // 每 5 分钟取一次, 为的是「待审批」数字不旧。只在有人在用的时候取: 窗口看不见、或 10 分钟没有任何操作就跳过,
            // 人回来(点了、按了键、窗口重新露出)再补一次。原来不分昼夜一直取, 一台开着的电脑一天要连 CRM 近 300 次。
            loadConn(false);
            const EVERY = 5 * 60 * 1000, IDLE = 10 * 60 * 1000;
            let at = Date.now(), active = Date.now();
            const refresh = () => { if (document.hidden || Date.now() - at < EVERY - 1000) return; at = Date.now(); loadConn(true); };
            const id = setInterval(() => { if (Date.now() - active < IDLE) refresh(); }, EVERY);
            const alive = () => { active = Date.now(); refresh(); };
            const evs = ['pointerdown', 'keydown', 'focus'];
            evs.forEach((e) => window.addEventListener(e, alive, { passive: true }));
            document.addEventListener('visibilitychange', alive);
            return () => { clearInterval(id); evs.forEach((e) => window.removeEventListener(e, alive)); document.removeEventListener('visibilitychange', alive); };
          }, []);
          if (c.status !== 'ready') return null;
          const rail = wide ? undefined : '';
          const label = (s2) => (wide ? h('span', { className: 'rgbsd-one' }, s2) : null);
          if (!c.connected) {
            return h('div', { className: 'rgbsd-foot', 'data-rail': rail },
              h('button', { type: 'button', className: 'rgbsd-foot-b rgbsd-foot-main', title: t('foot.connect'), 'aria-label': t('foot.connect'), onClick: () => nav.open && nav.open() }, h(Icon, { name: 'key', size: 18 }), label(t('foot.connect'))));
          }
          const me = c.me || {}, n = (me.counts || {}).approvals || 0, url = webUrl(me.crm_url);
          return h('div', { className: 'rgbsd-foot', 'data-rail': rail },
            url ? h('a', { className: 'rgbsd-foot-b rgbsd-foot-main', href: url, target: '_blank', rel: 'noreferrer', title: t('foot.crm'), 'aria-label': t('foot.crm') }, h(Icon, { name: 'external', size: 18 }), label(t('foot.crm'))) : null,
            (me.can || {}).approve ? h('button', { type: 'button', className: 'rgbsd-foot-b', title: t(canCode(me) ? 'foot.appr.go' : 'foot.appr.tip', { n }), 'aria-label': t(canCode(me) ? 'foot.appr.go' : 'foot.appr.tip', { n }), onClick: () => { if (!(canCode(me) && openPage('approvals'))) startChat(sayT(t, 'home.say.approvals')); } },
              h(Icon, { name: 'approve', size: 18 }), label(t('foot.appr')), n ? h('span', { className: 'rgbsd-foot-n' }, n > 99 ? '99+' : n) : null) : null);
        }
        const FootAction = (props) => h(Boundary, null, h(FootInner, props));
        // 侧栏展开时(品牌名在场)显示完整 RGBs 标志, 收起时只显示方形的 R 标; 用 :has 在两者间切换
        const markSize = createStore(24);
        const fullHeight = (size) => Math.round(size * 0.62);
        function BrandMark({ size }) {
          useEffect(() => { if (size && markSize.get() !== size) markSize.set(size); }, [size]);
          const fh = fullHeight(size);
          return h('span', { className: 'rgbsd-mark', role: 'img', 'aria-label': 'RGBs', style: { width: size, height: size } },
            h('span', { className: 'rgbsd-mark-r', style: { width: size, height: size } }),
            h('span', { className: 'rgbsd-mark-full', style: { width: Math.round(fh * 3.2), height: fh } }));
        }
        function BrandName({ t }) {
          const size = useStore(markSize);
          const overflow = Math.max(0, Math.round(fullHeight(size) * 3.2) - size);
          return h('span', { className: 'rgbsd rgbsd-brandname', style: { fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', paddingLeft: overflow, color: 'var(--dsw-alias-label-secondary)' } }, t('brand'));
        }

        // ---------- 新会话首页的标题(用户 12-17: 「探索未至之境」换成问候; 鲸鱼去掉、不放固定标志; 鼠标进入对话区时 RGBs 标志以大号马赛克在背景浮现并不规律闪动, 见 HeroMosaic) ----------
        // DSH 不让改它那句标题(同一命名空间的字典不能重复注册), 所以占品牌标志位(conversation.hero.brand.mark)自己画问候, 再用 CSS 把紧跟在后面的原标题藏起来(注意 DSH 会在槽位内容外面包一层 [data-slot] 的壳, 选择器要隔着它找)
        const greetKey = (hour) => (hour < 5 ? 'night' : hour < 11 ? 'morning' : hour < 13 ? 'noon' : hour < 18 ? 'afternoon' : hour < 23 ? 'evening' : 'night');
        function HeroTitle({ t }) {
          const c = useStore(conn);
          useEffect(() => { if (c.status === 'loading') loadConn(); }, []);
          const [hour, setHour] = useState(() => (PREVIEW.hour != null ? PREVIEW.hour : new Date().getHours()));
          useEffect(() => { const id = setInterval(() => setHour(new Date().getHours()), 5 * 60 * 1000); return () => clearInterval(id); }, []);
          const on = c.status === 'ready' && c.connected, me = (on && c.me) || {}, n = me.counts || {};
          const g = t(`hero.g.${greetKey(hour)}`);
          const sub = c.status !== 'ready' ? '' : !on ? t('hero.sub.off') : me.role === 'inquiry' ? (n.approvals ? t('hero.sub.appr', { n: n.approvals }) : '') : (n.followups_due ? t('hero.sub.due', { n: n.followups_due }) : '');
          return h('span', { className: 'rgbsd-hero' },
            h('span', { className: 'rgbsd-hero-t' }, me.name ? t('hero.named', { g, name: text(me.name) }) : g),
            sub ? h('span', { className: 'rgbsd-hero-s' }, sub) : null);
        }

        // ---------- 「插件 → 业务台 → 设置」里的一块(DSH 0.4 起; v0.32) ----------
        // 与业务台页头是同一套东西(连接 / 配色 / 更新), 只是换了个地方也能办; 0.3 没有这个位置, 登记了也不会出现。
        function SettingsInner({ t, view }) {
          const c = useStore(conn);
          const themed = useStore(themeOn);
          const u = useUpdate();
          useEffect(() => { loadConn(false); }, []);
          if (view === 'summary') return t('set.summary');
          const ready = c.status === 'ready', on = ready && c.connected;
          const disconnect = () => {
            if (!window.confirm(t('disconnect.confirm'))) return;
            api('/disconnect', {}).then(() => { dropSnap(); conn.set({ status: 'ready', connected: false, base_url: c.base_url }); }, () => {});
          };
          const custom = on && c.base_url && c.base_url.replace(/\/+$/, '') !== OFFICIAL_URL;
          const upd = u.upd;
          const row = (key, title, desc, control) => h('div', { key, className: 'rgbsd-set-row' },
            h('div', { className: 'rgbsd-set-txt' }, h('div', { className: 'rgbsd-set-h' }, title), desc ? h('div', { className: 'rgbsd-set-d' }, desc) : null),
            control || null);
          return h('div', { className: 'rgbsd rgbsd-set' },
            row('conn', t('set.conn'),
              !ready ? t('loading') : on ? [`${who(c.me || {}, t)} · ${t('connected')}`, custom ? t('set.conn.at', { url: text(c.base_url) }) : ''].filter(Boolean).join(' · ') : c.unreachable ? '' : t('set.conn.off'),
              on ? h('button', { type: 'button', className: 'rgbsd-btn', onClick: disconnect }, t('disconnect')) : null),
            ready && !on ? h('div', { key: 'connf', className: 'rgbsd-set-sub' }, c.unreachable ? h(Unreachable, { t, state: c, bare: true }) : h(ConnectForm, { t, state: c, bare: true })) : null,
            themeState.apply || PREVIEW.themeSwitch ? row('theme', t('set.theme'), t('set.theme.d'),
              h('button', { type: 'button', className: 'rgbsd-set-swbtn', role: 'switch', 'aria-checked': themed, 'aria-label': t('set.theme'), onClick: () => setTheme(!themed) }, h('span', { className: 'rgbsd-sw', 'data-on': themed ? '' : undefined }))) : null,
            row('ver', t('set.ver'),
              !upd ? t('set.ver.checking') : `${t('set.ver.cur', { v: text(upd.current) })} · ${upd.newer ? t('set.ver.new', { latest: text(upd.latest) }) : t('set.ver.latest')}`, null),
            upd && (upd.newer || upd.done) ? h('div', { key: 'updb', className: 'rgbsd-set-sub' }, h(UpdateBar, { t, u })) : null,
            nav.open ? row('open', t('set.open.h'), t('set.open.d'), h('button', { type: 'button', className: 'rgbsd-btn', onClick: () => { try { nav.open(); } catch (e) { /* 打不开就算了 */ } } }, t('set.open'))) : null);
        }
        const SettingsBlock = (props) => h(Boundary, null, h(SettingsInner, props));
        // 启用插件之后的一句引导: 没填 Key 才出现; 填过的(或正在读)不打扰
        function ActivationInner({ t, onDismiss, onOpenDetails }) {
          const c = useStore(conn);
          useEffect(() => { loadConn(false); }, []);
          const need = c.status === 'ready' && !c.connected && !c.unreachable;
          useEffect(() => { if (c.status === 'ready' && !need) { try { onDismiss(); } catch (e) { /* 已关 */ } } }, [c.status, need]);
          if (!need) return null;
          return h('div', { className: 'rgbsd rgbsd-act', role: 'dialog', 'aria-label': t('act.title') },
            h('div', { className: 'rgbsd-act-h' }, t('act.title')),
            h('div', { className: 'rgbsd-act-b' }, t('act.body')),
            h('div', { className: 'rgbsd-act-f' },
              h('button', { type: 'button', className: 'rgbsd-btn rgbsd-btn-ghost', onClick: onDismiss }, t('act.later')),
              h('button', { type: 'button', className: 'rgbsd-btn', onClick: onOpenDetails }, t('act.go'))));
        }
        const ActivationCard = (props) => h(Boundary, null, h(ActivationInner, props));

        // ---------- 注册 ----------
        // 每个位置单独注册: 某一处注册失败只影响它自己, 不拖垮其余界面
        const reg = (slot, options, component) => {
          try {
            ctx.slots.inject(slot, () => ctx.slots.register({ name: slot, locale: NS, ...options }, component));
          } catch (e) {
            try { console.warn('[rgbs-sales-desk] slot registration failed:', slot, e); } catch (e2) { /* 无 console */ }
          }
        };
        const PAGES = [[PANEL, 'home', 'desk'], [`${PANEL}-prices`, 'prices', 'price'], [`${PANEL}-docs`, 'docs', 'quote'], [`${PANEL}-customers`, 'customers', 'customer']];
        // 价格表、报价与 PI 属于 CRM 的报价模块: 模块没装就不摆这两个入口(用户 12-28), 登记放到下面跟着连接状态走; 工作台和客户两页常在
        const MODULE_PAGES = { prices: 'quote', docs: 'quote' };
        PAGES.forEach(([id, view, icon], i) => {
          if (MODULE_PAGES[view]) return;
          reg('main', { key: id }, pageOf(view));
          reg('sidebar.panellist', { id, order: 5 + i, label: () => tr(`nav.${view}`) }, ({ size }) => h(Icon, { name: icon, size }));
        });
        // v0.28: 审批 / 销售数据 / A 级项目 / 新询盘 四个入口按账号权限出现(审批人才有审批, 管理员才有后三个)。
        // 权限要连上 CRM 才知道, 所以跟着连接状态登记 / 撤掉; 上次的结果记在本机, 下次一开就先摆出来, 不用等。
        const SEEN_KEY = 'rgbsd.pages';
        const lastPages = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch (e) { return []; } };
        const allowedPage = { approvals: canCode, bsales: isBoss, aupdates: isBoss, binq: (me) => isBoss(me) && modOn(me, 'email') };
        const pageOn = (view) => { const c = conn.get(); return c.status === 'ready' && !c.unreachable ? !!(c.connected && allowedPage[view](c.me)) : lastPages().includes(view); };
        // 模块页(价格表 / 报价与 PI): 平时一直在(没连接时点进去是连接页, 与原来一样); 只有连上了、CRM 说这个模块没装, 才撤掉。上次撤过的记在本机, 下次一开就先不摆。
        const OFF_KEY = 'rgbsd.pagesOff';
        const lastOff = () => { try { return JSON.parse(localStorage.getItem(OFF_KEY) || '[]'); } catch (e) { return []; } };
        const modulePageOn = (view) => { const c = conn.get(); return c.status === 'ready' && !c.unreachable ? !(c.connected && !modOn(c.me, MODULE_PAGES[view])) : !lastOff().includes(view); };
        try { conn.subscribe(() => { const c = conn.get(); if (c.status !== 'ready' || c.unreachable) return; try { localStorage.setItem(OFF_KEY, JSON.stringify(Object.keys(MODULE_PAGES).filter((v) => c.connected && !modOn(c.me, MODULE_PAGES[v])))); } catch (e) { /* 存不了就每次等连接 */ } }); } catch (e) { /* 忽略 */ }
        try { conn.subscribe(() => { const c = conn.get(); if (c.status !== 'ready' || c.unreachable) return; try { localStorage.setItem(SEEN_KEY, JSON.stringify(Object.keys(allowedPage).filter((v) => c.connected && allowedPage[v](c.me)))); } catch (e) { /* 存不了就每次等连接 */ } }); } catch (e) { /* 忽略 */ }
        const regWhen = (slot, view, options, component) => {
          try {
            ctx.slots.inject(slot, () => {
              let off = null;
              const sync = () => {
                const on = MODULE_PAGES[view] ? modulePageOn(view) : pageOn(view);
                if (on && !off) { try { off = ctx.slots.register({ name: slot, locale: NS, ...options }, component) || (() => {}); } catch (e) { try { console.warn('[rgbs-sales-desk] slot registration failed:', slot, view, e); } catch (e2) { /* 无 console */ } } }
                else if (!on && off) { try { off(); } catch (e) { /* 已撤 */ } off = null; }
              };
              sync();
              const un = conn.subscribe(sync);
              return () => { un(); if (off) { try { off(); } catch (e) { /* 已撤 */ } off = null; } };
            });
          } catch (e) {
            try { console.warn('[rgbs-sales-desk] slot registration failed:', slot, view, e); } catch (e2) { /* 无 console */ }
          }
        };
        PAGES.forEach(([id, view, icon], i) => {
          if (!MODULE_PAGES[view]) return;
          regWhen('main', view, { key: id }, pageOf(view));
          regWhen('sidebar.panellist', view, { id, order: 5 + i, label: () => tr(`nav.${view}`) }, ({ size }) => h(Icon, { name: icon, size }));
        });
        [['approvals', 'approve'], ['bsales', 'chart'], ['aupdates', 'project'], ['binq', 'inbox']].forEach(([view, icon], i) => {
          const id = PAGE_ID[view];
          regWhen('main', view, { key: id }, pageOf(view));
          regWhen('sidebar.panellist', view, { id, order: 9 + i, label: () => tr(`nav.${view}`) }, ({ size }) => h(Icon, { name: icon, size }));
          if (view !== 'bsales') regWhen('sidebar.panellist.trailing', view, { id }, () => h(Boundary, null, h(NavCount, { view })));
        });
        // DSH 0.4 的插件详情页: 设置标签里放连接 / 配色 / 版本; 启用后没填 Key 的给一句引导。键 = 包名
        reg('plugins.bundle.config', { key: '@rgbs/sales-desk' }, SettingsBlock);
        reg('plugins.bundle.activation', { key: '@rgbs/sales-desk' }, ActivationCard);
        reg('sidebar.session.row.leading', { id: 'rgbs-desk-mark' }, SessionMarkSafe);
        // chain 槽: select 返回非空就由我们来写这句提示; 优先级取小, 排在自带提示之前
        reg('conversation.input.placeholder', { id: 'rgbs-desk-hint', priority: -10, select: () => true }, InputHint);
        reg('conversation.input.dock', { id: 'rgbs-desk-strip', order: 90 }, Strip);
        TOOLS.forEach((name) => reg('tool.call.toolview', { key: name }, ToolCard));
try {
          ctx.inject(['uiConversation'], (c) => {
            const off = c.uiConversation.events.register(turnDefinition);
            if (typeof off === 'function') c.effect(() => off);
          });
        } catch (e) {
          try { console.warn('[rgbs-sales-desk] turn definition failed:', e); } catch (e2) { /* 无 console */ }
        }
        reg('conversation.chat.turnTail', { id: 'rgbs-desk-cards', order: 10 }, TurnCards);
        // 品牌位是 single 槽, 官方已占 priority 0; 用更小的 priority 盖过它(最小的渲染)
        reg('conversation.hero.frame', { id: 'rgbs-desk-glow' }, HeroGlow);
        reg('conversation.hero.brand.mark', { priority: -10 }, HeroTitle);
        reg('sidebar.footer.action', { id: 'rgbs-desk-foot', order: 5 }, FootAction);
        reg('sidebar.brand.mark', { priority: -10 }, BrandMark);
        reg('sidebar.brand.name', { priority: -10 }, BrandName);
      },
    };
  },
});

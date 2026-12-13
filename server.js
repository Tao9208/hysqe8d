'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const PORT = Number(process.env.PORT || 8000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const DAY = 86400000;

/* ------------------------------------------------------------------ */
/* 存储层                                                              */
/* ------------------------------------------------------------------ */

function tryWritable(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, '.write-test');
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    return true;
  } catch (e) {
    return false;
  }
}

let DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
if (!tryWritable(DATA_DIR)) {
  DATA_DIR = path.join(os.tmpdir(), 'sqe-qms-data');
  tryWritable(DATA_DIR);
}
const DB_FILE = path.join(DATA_DIR, 'db.json');
const BUNDLED_DB = path.join(__dirname, 'data', 'db.json');

let db = null;
let saveTimer = null;

function uid(prefix) {
  return prefix + '-' + crypto.randomBytes(5).toString('hex');
}

function genToken() {
  return crypto.randomBytes(12).toString('base64url');
}

function genPasscode() {
  return String(crypto.randomInt(100000, 1000000));
}

/* 无状态签名/加密令牌：保证多实例部署时登录态与链接在所有实例一致 */
const APP_SECRET = process.env.APP_SECRET || 'sqe-qms::supplier-quality::2026::v1';
const SEAL_KEY = crypto.createHash('sha256').update(APP_SECRET).digest();

function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', APP_SECRET).update(body).digest('base64url');
  return body + '.' + sig;
}

function verifyToken(token) {
  if (typeof token !== 'string' || token.indexOf('.') === -1) return null;
  const idx = token.lastIndexOf('.');
  const body = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expect = crypto.createHmac('sha256', APP_SECRET).update(body).digest('base64url');
  if (sig !== expect) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!data || typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return data;
  } catch (e) {
    return null;
  }
}

function sealToken(payload) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', SEAL_KEY, iv);
  const enc = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64url');
}

function openToken(token) {
  if (typeof token !== 'string' || token.length < 40) return null;
  try {
    const buf = Buffer.from(token, 'base64url');
    if (buf.length < 29) return null;
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const data = buf.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', SEAL_KEY, iv);
    decipher.setAuthTag(tag);
    const out = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
    return JSON.parse(out);
  } catch (e) {
    return null;
  }
}

function monthKey(offset) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - offset);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

function makeLink(days, reportId) {
  const passcode = genPasscode();
  const expiry = Date.now() + days * DAY;
  return {
    token: sealToken({ k: 'link', r: reportId, p: passcode, e: expiry }),
    passcode: passcode,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(expiry).toISOString()
  };
}

function makeViewToken(reportId) {
  return sealToken({ k: 'view', r: reportId });
}

function seedDB() {
  const now = Date.now();
  const iso = (msAgo) => new Date(now - msAgo).toISOString();
  const year = new Date().getFullYear();

  const suppliers = [
    { id: 'sup-001', code: 'SUP-001', name: '华晟精密五金', category: '结构件', contact: '李建国', phone: '138-2200-1188', status: 'active' },
    { id: 'sup-002', code: 'SUP-002', name: '瑞泰电子科技', category: '电子元件', contact: '王敏', phone: '139-6688-2210', status: 'active' },
    { id: 'sup-003', code: 'SUP-003', name: '宏远塑胶制品', category: '塑胶件', contact: '陈志强', phone: '137-5511-9032', status: 'active' },
    { id: 'sup-004', code: 'SUP-004', name: '立信线束', category: '线束组件', contact: '赵倩', phone: '136-7744-6621', status: 'active' },
    { id: 'sup-005', code: 'SUP-005', name: '三和包装材料', category: '包装材料', contact: '刘洋', phone: '135-2211-4477', status: 'active' },
    { id: 'sup-006', code: 'SUP-006', name: '恒达表面处理', category: '表面处理', contact: '周凯', phone: '133-9988-5520', status: 'active' }
  ];

  const exceptions = [
    {
      id: 'exc-001', no: 'EX-' + year + '-041',
      title: '连接器端子氧化导致接触不良',
      supplierId: 'sup-002', category: '来料不良', severity: '严重', status: '待验证',
      batchNo: 'RT-241128-02', defectQty: 320, foundAt: iso(9 * DAY), dueAt: iso(-3 * DAY),
      owner: '张启明', description: 'IQC 抽检发现端子表面存在明显氧化发黑，插入力测试 3.2% 不合格，影响主板装配导通性。',
      createdAt: iso(9 * DAY), updatedAt: iso(2 * DAY),
      timeline: [
        { stage: '登记', at: iso(9 * DAY), note: 'IQC 抽检异常登记，冻结库存 12,000pcs', by: '张启明' },
        { stage: '通知供应商', at: iso(8 * DAY), note: '已邮件+电话通知供应商质量负责人', by: '张启明' },
        { stage: '8D启动', at: iso(8 * DAY), note: '供应商成立专项小组，D1/D2 已确认', by: '供应商' },
        { stage: '报告提交', at: iso(2 * DAY), note: '供应商提交完整 8D 报告，待效果验证', by: '供应商' }
      ]
    },
    {
      id: 'exc-002', no: 'EX-' + year + '-042',
      title: '外壳注塑件缩水超出公差范围',
      supplierId: 'sup-003', category: '来料不良', severity: '一般', status: '处理中',
      batchNo: 'HY-241201-11', defectQty: 86, foundAt: iso(5 * DAY), dueAt: iso(-2 * DAY),
      owner: '林晓', description: '注塑外壳 A 面出现缩水凹陷，尺寸实测 42.35mm，超出图纸公差 42.00±0.20mm。',
      createdAt: iso(5 * DAY), updatedAt: iso(3 * DAY),
      timeline: [
        { stage: '登记', at: iso(5 * DAY), note: '来料检验发现尺寸超差，判定批次不合格', by: '林晓' },
        { stage: '通知供应商', at: iso(4 * DAY), note: 'SQE 已发出异常通知单，要求 48h 内回复临时措施', by: '林晓' },
        { stage: '8D启动', at: iso(3 * DAY), note: '供应商已接受任务并登录填报', by: '供应商' }
      ]
    },
    {
      id: 'exc-003', no: 'EX-' + year + '-043',
      title: '装配线束长度与图纸不符',
      supplierId: 'sup-004', category: '制程异常', severity: '一般', status: '处理中',
      batchNo: 'LX-241129-07', defectQty: 154, foundAt: iso(3 * DAY), dueAt: iso(-4 * DAY),
      owner: '周航', description: '总装工位反馈线束分支长度短 8mm，导致走线张紧，存在长期疲劳断裂风险。',
      createdAt: iso(3 * DAY), updatedAt: iso(1 * DAY),
      timeline: [
        { stage: '登记', at: iso(3 * DAY), note: '总装线停线 25 分钟，异常登记并隔离', by: '周航' },
        { stage: '通知供应商', at: iso(2 * DAY), note: '已通知供应商到厂确认', by: '周航' }
      ]
    },
    {
      id: 'exc-004', no: 'EX-' + year + '-044',
      title: '客户投诉成品包装破损',
      supplierId: 'sup-005', category: '客户投诉', severity: '严重', status: '处理中',
      batchNo: 'SH-241120-03', defectQty: 24, foundAt: iso(7 * DAY), dueAt: iso(-1 * DAY),
      owner: '陈立', description: '海外客户反馈到货纸箱塌陷、内衬断裂，导致 24 台整机外观划伤，客户要求 8D 回复。',
      createdAt: iso(7 * DAY), updatedAt: iso(1 * DAY),
      timeline: [
        { stage: '登记', at: iso(7 * DAY), note: '客户投诉录入，升级为严重异常', by: '陈立' },
        { stage: '通知供应商', at: iso(6 * DAY), note: '供应商质量经理已确认，启动 8D', by: '陈立' }
      ]
    },
    {
      id: 'exc-005', no: 'EX-' + year + '-045',
      title: '表面处理盐雾测试不合格',
      supplierId: 'sup-006', category: '来料不良', severity: '严重', status: '待处理',
      batchNo: 'HD-241203-05', defectQty: 500, foundAt: iso(2 * DAY), dueAt: iso(-5 * DAY),
      owner: '张启明', description: '72h 中性盐雾测试出现红锈，镀层厚度 5.2μm 低于要求的 8μm。',
      createdAt: iso(2 * DAY), updatedAt: iso(2 * DAY),
      timeline: [
        { stage: '登记', at: iso(2 * DAY), note: '实验室测试不合格，批次扣留', by: '张启明' }
      ]
    },
    {
      id: 'exc-006', no: 'EX-' + year + '-046',
      title: '五金件螺纹通规不通',
      supplierId: 'sup-001', category: '来料不良', severity: '一般', status: '已关闭',
      batchNo: 'HS-241110-01', defectQty: 60, foundAt: iso(26 * DAY), dueAt: iso(19 * DAY),
      owner: '林晓', description: 'M6 螺纹通规无法通过，判定攻牙工序刀具磨损导致。',
      createdAt: iso(26 * DAY), updatedAt: iso(12 * DAY),
      timeline: [
        { stage: '登记', at: iso(26 * DAY), note: '来料抽检发现螺纹不良', by: '林晓' },
        { stage: '通知供应商', at: iso(25 * DAY), note: '已发出异常通知', by: '林晓' },
        { stage: '8D启动', at: iso(24 * DAY), note: '供应商启动 8D', by: '供应商' },
        { stage: '报告提交', at: iso(18 * DAY), note: '8D 报告提交并通过初审', by: '供应商' },
        { stage: '效果验证', at: iso(14 * DAY), note: '连续 3 批来料验证合格', by: '张启明' },
        { stage: '结案', at: iso(12 * DAY), note: '问题关闭，纳入月度绩效统计', by: '张启明' }
      ]
    },
    {
      id: 'exc-007', no: 'EX-' + year + '-047',
      title: '电子料混料风险（体系问题）',
      supplierId: 'sup-002', category: '体系问题', severity: '严重', status: '已关闭',
      batchNo: 'RT-241015-09', defectQty: 0, foundAt: iso(48 * DAY), dueAt: iso(41 * DAY),
      owner: '周航', description: '供应商仓库同规格不同阻值物料未做物理隔离，存在混料流出风险。',
      createdAt: iso(48 * DAY), updatedAt: iso(35 * DAY),
      timeline: [
        { stage: '登记', at: iso(48 * DAY), note: '二方审核发现混料风险', by: '周航' },
        { stage: '通知供应商', at: iso(47 * DAY), note: '要求制定整改计划', by: '周航' },
        { stage: '报告提交', at: iso(38 * DAY), note: '提交整改报告与照片证据', by: '供应商' },
        { stage: '效果验证', at: iso(36 * DAY), note: '现场复核通过', by: '周航' },
        { stage: '结案', at: iso(35 * DAY), note: '问题关闭', by: '周航' }
      ]
    },
    {
      id: 'exc-008', no: 'EX-' + year + '-048',
      title: '塑胶件色差 ΔE 超标',
      supplierId: 'sup-003', category: '来料不良', severity: '轻微', status: '待处理',
      batchNo: 'HY-241206-02', defectQty: 45, foundAt: iso(1 * DAY), dueAt: iso(-13 * DAY),
      owner: '陈立', description: '与标准色板比对 ΔE=3.4，超出 ΔE≤1.5 的允收标准，集中在外壳侧边。',
      createdAt: iso(1 * DAY), updatedAt: iso(1 * DAY),
      timeline: [
        { stage: '登记', at: iso(1 * DAY), note: 'IQC 色差检验不合格，待供应商回复', by: '陈立' }
      ]
    }
  ];

  const sampleContent = {
    d1: '<p><strong>组长：</strong>王敏（供应商质量经理）　<strong>副组长：</strong>张启明（SQE）</p><table><thead><tr><th>成员</th><th>部门</th><th>职责</th></tr></thead><tbody><tr><td>李强</td><td>工艺工程</td><td>制程参数分析</td></tr><tr><td>孙悦</td><td>品质部</td><td>数据分析与验证</td></tr><tr><td>陈立</td><td>采购</td><td>供应商协调</td></tr></tbody></table>',
    d2: '<p>2026 年 11 月 28 日，客户产线反馈连接器插装后出现间歇性通讯中断。经定位，失效品端子表面存在氧化发黑现象。</p><table><thead><tr><th>项目</th><th>标准要求</th><th>实测结果</th></tr></thead><tbody><tr><td>插入力</td><td>≤ 25N</td><td>31.6N</td></tr><tr><td>接触电阻</td><td>≤ 20mΩ</td><td>48mΩ</td></tr><tr><td>不良率</td><td>≤ 500ppm</td><td>32000ppm</td></tr></tbody></table><p>影响范围：批次 RT-241128-02，共 12,000pcs，已全部冻结。</p>',
    d3: '<ul><li>冻结在库 12,000pcs，全部 100% 全检并分选。</li><li>已流出至客户端的 2,000pcs 安排换货，运输在途品就地封存。</li><li>增加 IQC 端子外观与接触电阻加严抽检，AQL 由 0.65 收紧至 0.25。</li><li>临时要求供应商出货前增加 100% 插拔力测试并提供报告。</li></ul>',
    d4: '<p><strong>根本原因：</strong>电镀后烘烤工序温度设定偏低（实际 85℃，工艺要求 120±5℃），钝化膜未完全固化，在高温高湿仓储环境下加速氧化。</p><table><thead><tr><th>Why</th><th>分析结论</th></tr></thead><tbody><tr><td>Why1 为何接触不良</td><td>端子表面氧化，接触电阻升高</td></tr><tr><td>Why2 为何氧化</td><td>钝化膜致密性不足</td></tr><tr><td>Why3 为何膜层不足</td><td>烘烤温度未达到工艺要求</td></tr><tr><td>Why4 为何温度不足</td><td>烘箱温控探头漂移，未按期校准</td></tr><tr><td>Why5 为何未校准</td><td>设备校准计划遗漏该烘箱</td></tr></tbody></table>',
    d5: '<ol><li>重新设定烘烤温度 120±5℃，增加双探头温度记录仪。</li><li>修订设备年度校准计划，将烘箱纳入季度校准清单。</li><li>在 MES 中增加烘烤温度超差自动报警与批次锁定逻辑。</li><li>更新作业指导书并对全体操作员进行再培训与考核。</li></ol>',
    d6: '<p>2026 年 12 月 5 日起连续 3 批（共 18,000pcs）验证：</p><ul><li>接触电阻 100% 符合 ≤20mΩ；</li><li>插入力均值 21.4N，CPK=1.52；</li><li>盐雾 48h 无氧化，客户产线无同类不良反馈。</li></ul><p>验证结论：措施有效，可解除临时全检。</p>',
    d7: '<ul><li>将烘烤温度、探头校准纳入关键控制点（CCP）清单，月度稽核。</li><li>PFMEA 更新：新增“温控失效”失效模式，探测度由 7 降至 3。</li><li>控制计划同步修订，并横向展开至另外两条电镀产线。</li><li>建立设备校准到期前 30 天自动提醒机制。</li></ul>',
    d8: '<p>感谢跨职能小组的高效协作，本次问题从发生到措施关闭共 7 天。经 SQE 与客户共同确认，报告关闭。</p><p><strong>经验固化：</strong>已将烘烤工序温控校验纳入供应商年度过程审核 checklist，防止同类问题重复发生。</p>'
  };

  const link1 = makeLink(5, 'rpt-001');
  link1.createdAt = iso(2 * DAY);

  const link2 = makeLink(6, 'rpt-002');
  link2.createdAt = iso(1 * DAY);

  const reports = [
    {
      id: 'rpt-001', no: '8D-' + year + '-001', exceptionId: 'exc-001',
      status: 'submitted', viewToken: makeViewToken('rpt-001'), link: link1, linkHistory: [],
      sections: sampleContent,
      meta: {
        champion: '王敏', team: '工艺 / 品质 / 采购 / SQE',
        targetDate: iso(-2 * DAY).slice(0, 10), supplierRep: '王敏', submittedAt: iso(2 * DAY)
      },
      createdAt: iso(8 * DAY), updatedAt: iso(2 * DAY), submittedAt: iso(2 * DAY)
    },
    {
      id: 'rpt-002', no: '8D-' + year + '-002', exceptionId: 'exc-002',
      status: 'draft', viewToken: makeViewToken('rpt-002'), link: link2, linkHistory: [],
      sections: {
        d1: '<p>组长：陈志强（品质经理）　副组长：林晓（SQE）</p>',
        d2: '<p>注塑外壳 A 面缩水凹陷，尺寸 42.35mm，超出 42.00±0.20mm 公差。</p>',
        d3: '', d4: '', d5: '', d6: '', d7: '', d8: ''
      },
      meta: { champion: '陈志强', team: '', targetDate: '', supplierRep: '陈志强', submittedAt: '' },
      createdAt: iso(3 * DAY), updatedAt: iso(1 * DAY), submittedAt: ''
    }
  ];

  const perfValues = [
    { s: 'sup-001', passRate: [99.2, 98.7, 99.0], ppm: [180, 260, 220], resp: [3.5, 4.0, 3.2], time: [100, 96, 100], comp: [0, 0, 0] },
    { s: 'sup-002', passRate: [96.1, 95.4, 94.8], ppm: [2100, 2650, 3200], resp: [18, 26, 32], time: [78, 72, 66], comp: [2, 2, 3] },
    { s: 'sup-003', passRate: [97.8, 97.2, 96.9], ppm: [620, 780, 940], resp: [9, 12, 14], time: [92, 88, 84], comp: [1, 1, 1] },
    { s: 'sup-004', passRate: [98.4, 98.1, 97.6], ppm: [410, 520, 680], resp: [6, 7, 9], time: [95, 90, 86], comp: [0, 1, 1] },
    { s: 'sup-005', passRate: [97.1, 96.6, 96.2], ppm: [760, 920, 1180], resp: [12, 16, 20], time: [85, 80, 76], comp: [1, 2, 2] },
    { s: 'sup-006', passRate: [95.8, 96.2, 95.1], ppm: [1500, 1250, 1780], resp: [22, 18, 24], time: [70, 76, 68], comp: [2, 1, 2] }
  ];

  const performance = [];
  for (let offset = 2; offset >= 0; offset--) {
    const month = monthKey(offset);
    const idx = 2 - offset;
    perfValues.forEach((row) => {
      performance.push({
        id: uid('perf'),
        supplierId: row.s,
        month,
        passRate: row.passRate[idx],
        ppm: row.ppm[idx],
        responseHours: row.resp[idx],
        timeliness: row.time[idx],
        complaints: row.comp[idx],
        note: ''
      });
    });
  }

  return {
    version: 1,
    settings: {
      companyName: '启明精密制造有限公司',
      adminPassword: 'sqe123456',
      linkDays: 7,
      weights: { passRate: 30, ppm: 25, response: 15, timeliness: 20, complaint: 10 }
    },
    suppliers,
    exceptions,
    reports,
    performance
  };
}

function loadDB() {
  try {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    if (!db || !db.settings || !Array.isArray(db.exceptions)) throw new Error('bad db');
  } catch (e) {
    // 运行目录不可写时，优先从随包发布的快照初始化，保证已生成的链接继续有效
    try {
      if (path.resolve(BUNDLED_DB) !== path.resolve(DB_FILE) && fs.existsSync(BUNDLED_DB)) {
        fs.copyFileSync(BUNDLED_DB, DB_FILE);
        db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        if (db && db.settings && Array.isArray(db.exceptions)) {
          console.log('[store] initialized from bundled snapshot');
          return;
        }
      }
    } catch (e2) {
      console.warn('[store] bundled snapshot unavailable:', e2.message);
    }
    db = seedDB();
    persistNow();
  }
}

function persistNow() {
  try {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DB_FILE);
  } catch (e) {
    console.error('[store] persist failed:', e.message);
  }
}

function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persistNow, 200);
}

/* ------------------------------------------------------------------ */
/* 会话                                                                */
/* ------------------------------------------------------------------ */

function newAdminToken() {
  return signToken({ k: 'admin', exp: Date.now() + 12 * 3600 * 1000 });
}

function isAdmin(req) {
  const auth = String(req.headers['authorization'] || '');
  const token = auth.replace(/^Bearer\s+/i, '');
  const data = verifyToken(token);
  return !!data && data.k === 'admin';
}

function issueReportSession(report, token, expiryMs) {
  return signToken({
    k: 'rpt',
    id: report.id,
    t: token,
    exp: Math.min(expiryMs || Date.now() + 2 * 3600 * 1000, Date.now() + 2 * 3600 * 1000)
  });
}

function sessionFor(req) {
  const sid = String(req.headers['x-report-session'] || '');
  const data = verifyToken(sid);
  return data && data.k === 'rpt' ? data : null;
}

/* ------------------------------------------------------------------ */
/* 工具函数                                                            */
/* ------------------------------------------------------------------ */

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readBody(req, limit = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (e) {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeHtml(html) {
  if (typeof html !== 'string') return '';
  return html
    .slice(0, 3000000)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<script[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}

function linkExpired(report) {
  return Date.now() > new Date(report.link.expiresAt).getTime();
}

/* 链接令牌解析：优先匹配数据库，其次解析加密令牌（多实例下仍可定位报告） */
function findReportByLinkToken(token) {
  const direct = db.reports.find((r) => r.link.token === token);
  if (direct) return { report: direct, sealed: null };
  const p = openToken(token);
  if (p && p.k === 'link' && p.r) {
    const report = db.reports.find((r) => r.id === p.r);
    if (report) return { report, sealed: p };
  }
  return null;
}

function findReportByViewToken(token) {
  const direct = db.reports.find((r) => r.viewToken === token);
  if (direct) return { report: direct, sealed: null };
  const p = openToken(token);
  if (p && p.k === 'view' && p.r) {
    const report = db.reports.find((r) => r.id === p.r);
    if (report) return { report, sealed: p };
  }
  return null;
}

function linkExpiryOf(report, sealed) {
  if (sealed && typeof sealed.e === 'number') return sealed.e;
  return new Date(report.link.expiresAt).getTime();
}

function linkPasscodeOf(report, sealed) {
  if (sealed && sealed.p) return String(sealed.p);
  return String(report.link.passcode);
}

function linkExpiredBy(report, sealed) {
  return Date.now() > linkExpiryOf(report, sealed);
}

function publicPayload(report, mode) {
  const exc = db.exceptions.find((e) => e.id === report.exceptionId) || {};
  const sup = db.suppliers.find((s) => s.id === exc.supplierId) || {};
  return {
    mode,
    company: db.settings.companyName,
    report: {
      id: report.id,
      no: report.no,
      status: report.status,
      sections: report.sections,
      meta: report.meta,
      submittedAt: report.submittedAt,
      updatedAt: report.updatedAt
    },
    exception: {
      no: exc.no,
      title: exc.title,
      category: exc.category,
      severity: exc.severity,
      batchNo: exc.batchNo,
      defectQty: exc.defectQty,
      foundAt: exc.foundAt,
      owner: exc.owner,
      description: exc.description,
      status: exc.status
    },
    supplier: { code: sup.code, name: sup.name },
    expiry: report.link.expiresAt
  };
}

function createReportForException(exc) {
  const year = new Date().getFullYear();
  const no = '8D-' + year + '-' + String(db.reports.length + 1).padStart(3, '0');
  const reportId = uid('rpt');
  const report = {
    id: reportId,
    no,
    exceptionId: exc.id,
    status: 'pending',
    viewToken: makeViewToken(reportId),
    link: makeLink(db.settings.linkDays, reportId),
    linkHistory: [],
    sections: { d1: '', d2: '', d3: '', d4: '', d5: '', d6: '', d7: '', d8: '' },
    meta: { champion: '', team: '', targetDate: '', supplierRep: '', submittedAt: '' },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    submittedAt: ''
  };
  db.reports.push(report);
  return report;
}

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */

async function handleApi(req, res, u) {
  const p = u.pathname;
  const m = req.method;

  /* --- 登录 --- */
  if (p === '/api/login' && m === 'POST') {
    const body = await readBody(req);
    if (String(body.password || '') !== db.settings.adminPassword) {
      return json(res, 403, { error: '管理员口令不正确' });
    }
    return json(res, 200, { token: newAdminToken() });
  }

  /* --- 公共（供应商 / 报告阅读） --- */
  if (p.startsWith('/api/public/')) {
    return handlePublic(req, res, u);
  }

  if (!isAdmin(req)) return json(res, 401, { error: 'UNAUTHORIZED' });

  /* --- 状态 --- */
  if (p === '/api/state' && m === 'GET') {
    const settings = { ...db.settings };
    delete settings.adminPassword;
    return json(res, 200, {
      settings,
      suppliers: db.suppliers,
      exceptions: db.exceptions,
      reports: db.reports,
      performance: db.performance
    });
  }

  if (p === '/api/logout' && m === 'POST') {
    return json(res, 200, { ok: true });
  }

  /* --- 设置 --- */
  if (p === '/api/settings' && m === 'PUT') {
    const body = await readBody(req);
    const s = db.settings;
    if (typeof body.companyName === 'string' && body.companyName.trim()) s.companyName = body.companyName.trim().slice(0, 80);
    if (body.linkDays != null) s.linkDays = Math.min(30, Math.max(1, Number(body.linkDays) || 7));
    if (body.adminPassword) s.adminPassword = String(body.adminPassword).slice(0, 64);
    if (body.weights && typeof body.weights === 'object') {
      const keys = ['passRate', 'ppm', 'response', 'timeliness', 'complaint'];
      const next = {};
      let sum = 0;
      keys.forEach((k) => {
        next[k] = Math.max(0, Number(body.weights[k]) || 0);
        sum += next[k];
      });
      if (sum > 0) s.weights = next;
    }
    persist();
    return json(res, 200, { ok: true, settings: (() => { const c = { ...s }; delete c.adminPassword; return c; })() });
  }

  /* --- 供应商 --- */
  if (p === '/api/suppliers' && m === 'POST') {
    const b = await readBody(req);
    if (!b.name) return json(res, 400, { error: '供应商名称必填' });
    const sup = {
      id: uid('sup'),
      code: String(b.code || 'SUP-' + String(db.suppliers.length + 1).padStart(3, '0')).slice(0, 30),
      name: String(b.name).slice(0, 80),
      category: String(b.category || '其他').slice(0, 30),
      contact: String(b.contact || '').slice(0, 40),
      phone: String(b.phone || '').slice(0, 40),
      status: b.status === 'inactive' ? 'inactive' : 'active'
    };
    db.suppliers.push(sup);
    persist();
    return json(res, 200, sup);
  }

  let match = p.match(/^\/api\/suppliers\/([^/]+)$/);
  if (match && (m === 'PUT' || m === 'DELETE')) {
    const sup = db.suppliers.find((s) => s.id === match[1]);
    if (!sup) return json(res, 404, { error: '供应商不存在' });
    if (m === 'DELETE') {
      db.suppliers = db.suppliers.filter((s) => s.id !== sup.id);
      persist();
      return json(res, 200, { ok: true });
    }
    const b = await readBody(req);
    ['name', 'code', 'category', 'contact', 'phone'].forEach((k) => {
      if (b[k] != null) sup[k] = String(b[k]).slice(0, 80);
    });
    if (b.status) sup.status = b.status === 'inactive' ? 'inactive' : 'active';
    persist();
    return json(res, 200, sup);
  }

  /* --- 异常 --- */
  if (p === '/api/exceptions' && m === 'POST') {
    const b = await readBody(req);
    if (!b.title || !b.supplierId) return json(res, 400, { error: '异常标题与供应商必填' });
    const year = new Date().getFullYear();
    const seq = db.exceptions.length + 41;
    const nowIso = new Date().toISOString();
    const severity = ['严重', '一般', '轻微'].includes(b.severity) ? b.severity : '一般';
    const slaDays = severity === '严重' ? 3 : severity === '一般' ? 7 : 15;
    const exc = {
      id: uid('exc'),
      no: 'EX-' + year + '-' + String(seq).padStart(3, '0'),
      title: String(b.title).slice(0, 120),
      supplierId: b.supplierId,
      category: ['来料不良', '制程异常', '客户投诉', '体系问题', '其他'].includes(b.category) ? b.category : '来料不良',
      severity,
      status: '待处理',
      batchNo: String(b.batchNo || '').slice(0, 60),
      defectQty: Number(b.defectQty) || 0,
      foundAt: b.foundAt ? new Date(b.foundAt).toISOString() : nowIso,
      dueAt: new Date(Date.now() + slaDays * DAY).toISOString(),
      owner: String(b.owner || '管理员').slice(0, 40),
      description: String(b.description || '').slice(0, 2000),
      createdAt: nowIso,
      updatedAt: nowIso,
      timeline: [{ stage: '登记', at: nowIso, note: '异常登记完成，等待通知供应商', by: String(b.owner || '管理员') }]
    };
    db.exceptions.push(exc);
    const report = createReportForException(exc);
    persist();
    return json(res, 200, { exception: exc, report });
  }

  match = p.match(/^\/api\/exceptions\/([^/]+)\/timeline$/);
  if (match && m === 'POST') {
    const exc = db.exceptions.find((e) => e.id === match[1]);
    if (!exc) return json(res, 404, { error: '异常不存在' });
    const b = await readBody(req);
    const stage = String(b.stage || '处理记录');
    const nowIso = new Date().toISOString();
    exc.timeline.push({ stage, at: nowIso, note: String(b.note || '').slice(0, 500), by: String(b.by || '管理员') });
    if (stage === '通知供应商' && exc.status === '待处理') exc.status = '处理中';
    if (stage === '报告提交') exc.status = '待验证';
    if (stage === '效果验证' && exc.status !== '已关闭') exc.status = '待验证';
    if (stage === '结案') exc.status = '已关闭';
    exc.updatedAt = nowIso;
    persist();
    return json(res, 200, exc);
  }

  match = p.match(/^\/api\/exceptions\/([^/]+)\/report$/);
  if (match && m === 'POST') {
    const exc = db.exceptions.find((e) => e.id === match[1]);
    if (!exc) return json(res, 404, { error: '异常不存在' });
    let report = db.reports.find((r) => r.exceptionId === exc.id);
    if (!report) {
      report = createReportForException(exc);
      persist();
    }
    return json(res, 200, report);
  }

  match = p.match(/^\/api\/exceptions\/([^/]+)$/);
  if (match && (m === 'PUT' || m === 'DELETE')) {
    const exc = db.exceptions.find((e) => e.id === match[1]);
    if (!exc) return json(res, 404, { error: '异常不存在' });
    if (m === 'DELETE') {
      db.exceptions = db.exceptions.filter((e) => e.id !== exc.id);
      db.reports = db.reports.filter((r) => r.exceptionId !== exc.id);
      persist();
      return json(res, 200, { ok: true });
    }
    const b = await readBody(req);
    const fields = ['title', 'category', 'severity', 'batchNo', 'owner', 'description', 'status'];
    fields.forEach((k) => {
      if (b[k] != null) exc[k] = String(b[k]).slice(0, 2000);
    });
    if (b.supplierId) exc.supplierId = b.supplierId;
    if (b.defectQty != null) exc.defectQty = Number(b.defectQty) || 0;
    if (b.foundAt) exc.foundAt = new Date(b.foundAt).toISOString();
    if (b.dueAt) exc.dueAt = new Date(b.dueAt).toISOString();
    exc.updatedAt = new Date().toISOString();
    persist();
    return json(res, 200, exc);
  }

  /* --- 8D 报告 --- */
  match = p.match(/^\/api\/reports\/([^/]+)\/regenerate$/);
  if (match && m === 'POST') {
    const report = db.reports.find((r) => r.id === match[1]);
    if (!report) return json(res, 404, { error: '报告不存在' });
    report.linkHistory.push({ ...report.link, revokedAt: new Date().toISOString() });
    report.link = makeLink(db.settings.linkDays, report.id);
    report.updatedAt = new Date().toISOString();
    persist();
    return json(res, 200, report);
  }

  match = p.match(/^\/api\/reports\/([^/]+)$/);
  if (match && m === 'GET') {
    const report = db.reports.find((r) => r.id === match[1]);
    if (!report) return json(res, 404, { error: '报告不存在' });
    return json(res, 200, report);
  }
  if (match && m === 'PUT') {
    const report = db.reports.find((r) => r.id === match[1]);
    if (!report) return json(res, 404, { error: '报告不存在' });
    const b = await readBody(req);
    if (b.sections && typeof b.sections === 'object') {
      ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8'].forEach((k) => {
        if (typeof b.sections[k] === 'string') report.sections[k] = sanitizeHtml(b.sections[k]);
      });
    }
    if (b.meta && typeof b.meta === 'object') {
      ['champion', 'team', 'targetDate', 'supplierRep'].forEach((k) => {
        if (b.meta[k] != null) report.meta[k] = String(b.meta[k]).slice(0, 300);
      });
    }
    if (b.status && ['pending', 'draft', 'submitted'].includes(b.status)) {
      report.status = b.status;
      if (b.status === 'submitted' && !report.submittedAt) {
        report.submittedAt = new Date().toISOString();
        report.meta.submittedAt = report.submittedAt;
        const exc = db.exceptions.find((e) => e.id === report.exceptionId);
        if (exc) {
          exc.timeline.push({ stage: '报告提交', at: report.submittedAt, note: '管理员确认报告提交', by: '管理员' });
          exc.status = '待验证';
          exc.updatedAt = report.submittedAt;
        }
      }
    }
    report.updatedAt = new Date().toISOString();
    persist();
    return json(res, 200, report);
  }

  /* --- 绩效 --- */
  if (p === '/api/performance' && m === 'POST') {
    const b = await readBody(req);
    if (!b.supplierId || !b.month) return json(res, 400, { error: '供应商与月份必填' });
    const exists = db.performance.find((r) => r.supplierId === b.supplierId && r.month === b.month);
    if (exists) return json(res, 409, { error: '该供应商本月绩效已录入' });
    const row = {
      id: uid('perf'),
      supplierId: b.supplierId,
      month: String(b.month).slice(0, 7),
      passRate: Number(b.passRate) || 0,
      ppm: Number(b.ppm) || 0,
      responseHours: Number(b.responseHours) || 0,
      timeliness: Number(b.timeliness) || 0,
      complaints: Number(b.complaints) || 0,
      note: String(b.note || '').slice(0, 500)
    };
    db.performance.push(row);
    persist();
    return json(res, 200, row);
  }

  match = p.match(/^\/api\/performance\/([^/]+)$/);
  if (match && (m === 'PUT' || m === 'DELETE')) {
    const row = db.performance.find((r) => r.id === match[1]);
    if (!row) return json(res, 404, { error: '绩效记录不存在' });
    if (m === 'DELETE') {
      db.performance = db.performance.filter((r) => r.id !== row.id);
      persist();
      return json(res, 200, { ok: true });
    }
    const b = await readBody(req);
    ['passRate', 'ppm', 'responseHours', 'timeliness', 'complaints'].forEach((k) => {
      if (b[k] != null) row[k] = Number(b[k]) || 0;
    });
    if (b.note != null) row.note = String(b.note).slice(0, 500);
    persist();
    return json(res, 200, row);
  }

  return json(res, 404, { error: 'NOT_FOUND' });
}

async function handlePublic(req, res, u) {
  const p = u.pathname;
  const m = req.method;

  let match = p.match(/^\/api\/public\/report\/([^/]+)\/login$/);
  if (match && m === 'POST') {
    const token = decodeURIComponent(match[1]);
    const found = findReportByLinkToken(token);
    if (!found) return json(res, 404, { error: '链接不存在或已失效' });
    const report = found.report;
    const expiryMs = linkExpiryOf(report, found.sealed);
    if (Date.now() > expiryMs) return json(res, 410, { error: '链接已过期，请联系 SQE 重新生成' });
    const body = await readBody(req);
    if (String(body.passcode || '') !== linkPasscodeOf(report, found.sealed)) {
      return json(res, 403, { error: '访问口令不正确' });
    }
    return json(res, 200, {
      session: issueReportSession(report, token, expiryMs),
      expiresAt: new Date(expiryMs).toISOString()
    });
  }

  // 从独立报告链接凭口令解锁编辑（供供应商编制 8D）
  match = p.match(/^\/api\/public\/report\/([^/]+)\/unlock$/);
  if (match && m === 'POST') {
    const token = decodeURIComponent(match[1]);
    const found = findReportByViewToken(token) || findReportByLinkToken(token);
    if (!found) return json(res, 404, { error: '链接不存在或已失效' });
    const report = found.report;
    const expiryMs = linkExpiryOf(report, found.sealed);
    if (Date.now() > expiryMs) return json(res, 410, { error: '填报链接已过期，请联系 SQE 重新生成' });
    const body = await readBody(req);
    const passcode = linkPasscodeOf(report, found.sealed);
    if (String(body.passcode || '') !== passcode) {
      return json(res, 403, { error: '访问口令不正确' });
    }
    const editToken = sealToken({ k: 'link', r: report.id, p: passcode, e: expiryMs });
    return json(res, 200, {
      editToken,
      session: issueReportSession(report, editToken, expiryMs),
      expiresAt: new Date(expiryMs).toISOString()
    });
  }

  match = p.match(/^\/api\/public\/report\/([^/]+)\/submit$/);
  if (match && m === 'POST') {
    const token = decodeURIComponent(match[1]);
    const found = findReportByLinkToken(token);
    if (!found) return json(res, 404, { error: '链接不存在或已被重新生成，请使用 SQE 提供的最新链接' });
    const report = found.report;
    if (Date.now() > linkExpiryOf(report, found.sealed)) return json(res, 410, { error: '链接已过期，无法提交' });
    const session = sessionFor(req);
    if (!session || session.id !== report.id) return json(res, 401, { error: '登录状态已失效' });
    const b = await readBody(req);
    if (b && b.sections && typeof b.sections === 'object') {
      ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8'].forEach((k) => {
        if (typeof b.sections[k] === 'string') report.sections[k] = sanitizeHtml(b.sections[k]);
      });
    }
    if (b && b.meta && typeof b.meta === 'object') {
      ['champion', 'team', 'targetDate', 'supplierRep'].forEach((k) => {
        if (b.meta[k] != null) report.meta[k] = String(b.meta[k]).slice(0, 300);
      });
    }
    const nowIso = new Date().toISOString();
    report.status = 'submitted';
    report.submittedAt = nowIso;
    report.meta.submittedAt = nowIso;
    report.updatedAt = nowIso;
    const exc = db.exceptions.find((e) => e.id === report.exceptionId);
    if (exc) {
      exc.timeline.push({ stage: '报告提交', at: nowIso, note: '供应商在线提交 8D 报告', by: '供应商' });
      exc.status = '待验证';
      exc.updatedAt = nowIso;
    }
    persist();
    return json(res, 200, { ok: true, submittedAt: nowIso });
  }

  match = p.match(/^\/api\/public\/report\/([^/]+)$/);
  if (match) {
    const token = decodeURIComponent(match[1]);

    const viewFound = findReportByViewToken(token);
    if (viewFound) {
      if (m !== 'GET') return json(res, 405, { error: '只读链接' });
      return json(res, 200, publicPayload(viewFound.report, 'view'));
    }

    // 历史链接兜底：已重新生成替换的旧链接仍可只读查看报告
    const legacyReport = db.reports.find((r) => (r.linkHistory || []).some((h) => h.token === token));
    if (legacyReport) {
      if (m !== 'GET') return json(res, 405, { error: '只读链接' });
      return json(res, 200, Object.assign(publicPayload(legacyReport, 'view'), {
        notice: '该链接为历史版本，已失效并被新链接替换。当前仅可只读查看，如需编辑请联系 SQE 获取最新链接。'
      }));
    }

    const found = findReportByLinkToken(token);
    if (!found) return json(res, 404, { error: '链接不存在或已被重新生成，请使用 SQE 提供的最新链接' });

    const report = found.report;
    const exc = db.exceptions.find((e) => e.id === report.exceptionId) || {};
    const expiryMs = linkExpiryOf(report, found.sealed);
    const expiryIso = new Date(expiryMs).toISOString();

    if (Date.now() > expiryMs) {
      return json(res, 410, {
        error: '链接已过期（有效期 ' + db.settings.linkDays + ' 天），请联系 SQE 重新生成',
        exception: { no: exc.no, title: exc.title },
        expired: true
      });
    }

    const session = sessionFor(req);
    if (!session || session.id !== report.id) {
      return json(res, 401, {
        needPasscode: true,
        exception: { no: exc.no, title: exc.title },
        supplier: { name: (db.suppliers.find((s) => s.id === exc.supplierId) || {}).name },
        expiry: expiryIso,
        status: report.status
      });
    }

    if (m === 'GET') {
      const payload = publicPayload(report, 'edit');
      payload.expiry = expiryIso;
      return json(res, 200, payload);
    }

    if (m === 'PUT') {
      const b = await readBody(req);
      if (b.sections && typeof b.sections === 'object') {
        ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8'].forEach((k) => {
          if (typeof b.sections[k] === 'string') report.sections[k] = sanitizeHtml(b.sections[k]);
        });
      }
      if (b.meta && typeof b.meta === 'object') {
        ['champion', 'team', 'targetDate', 'supplierRep'].forEach((k) => {
          if (b.meta[k] != null) report.meta[k] = String(b.meta[k]).slice(0, 300);
        });
      }
      if (report.status === 'pending') report.status = 'draft';
      report.updatedAt = new Date().toISOString();
      persist();
      return json(res, 200, { ok: true, updatedAt: report.updatedAt });
    }

    return json(res, 405, { error: 'METHOD_NOT_ALLOWED' });
  }

  return json(res, 404, { error: 'NOT_FOUND' });
}

/* ------------------------------------------------------------------ */
/* 静态文件                                                            */
/* ------------------------------------------------------------------ */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4'
};

function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    return res.end('Method Not Allowed');
  }
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';

  const isSpa = rel.startsWith('/s/') || rel.startsWith('/r/');
  if (isSpa) rel = '/index.html';

  const filePath = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      // SPA 回退
      if (!path.extname(rel)) {
        return sendFile(req, res, path.join(PUBLIC_DIR, 'index.html'));
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    sendFile(req, res, filePath, stat);
  });
}

function sendFile(req, res, filePath, stat) {
  fs.stat(filePath, (err, st) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not Found');
    }
    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const cache = ext === '.html' ? 'no-cache' : 'public, max-age=300';
    res.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': cache,
      'Content-Length': st.size
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(filePath).pipe(res);
  });
}

/* ------------------------------------------------------------------ */
/* 启动                                                                */
/* ------------------------------------------------------------------ */

loadDB();

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  try {
    if (u.pathname.startsWith('/api/')) {
      await handleApi(req, res, u);
      return;
    }
    serveStatic(req, res, u.pathname);
  } catch (e) {
    const code = e.message === 'PAYLOAD_TOO_LARGE' ? 413 : 500;
    if (!res.headersSent) json(res, code, { error: e.message || 'SERVER_ERROR' });
    else res.end();
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('[sqe-qms] listening on http://0.0.0.0:' + PORT + '  data=' + DATA_DIR);
});

process.on('SIGTERM', () => {
  persistNow();
  server.close(() => process.exit(0));
});
process.on('SIGINT', () => {
  persistNow();
  server.close(() => process.exit(0));
});

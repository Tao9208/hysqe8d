/* SQE 供应商质量管理平台 —— 前端应用 */
(function () {
  'use strict';

  /* ================================================================
   * 常量与工具
   * ================================================================ */

  const SECTION_DEFS = [
    { key: 'd1', code: 'D1', title: '成立团队', hint: '跨职能小组成员、职责与联系方式' },
    { key: 'd2', code: 'D2', title: '描述问题', hint: '问题现象、批次、数量与判定标准' },
    { key: 'd3', code: 'D3', title: '临时围堵措施', hint: '隔离、全检、客户端保护等临时对策' },
    { key: 'd4', code: 'D4', title: '根本原因分析', hint: '5Why / 鱼骨图 / 失效机理' },
    { key: 'd5', code: 'D5', title: '永久纠正措施', hint: '针对根因的永久对策与责任人' },
    { key: 'd6', code: 'D6', title: '实施并验证', hint: '验证数据、样本量与有效性结论' },
    { key: 'd7', code: 'D7', title: '预防再发生', hint: '体系文件、PFMEA、控制计划更新' },
    { key: 'd8', code: 'D8', title: '团队认可与结案', hint: '经验固化、团队致谢与关闭结论' }
  ];
  const STAGES = ['登记', '通知供应商', '8D启动', '报告提交', '效果验证', '结案'];
  const CATEGORIES = ['来料不良', '制程异常', '客户投诉', '体系问题', '其他'];
  const EXC_STATUS_CLS = { '待处理': 'amber', '处理中': 'blue', '待验证': 'violet', '已关闭': 'green' };
  const RPT_STATUS = { pending: { label: '待填报', cls: 'amber' }, draft: { label: '填报中', cls: 'blue' }, submitted: { label: '已提交', cls: 'green' } };
  const DIM_DEFS = [
    { key: 'passRate', label: '来料合格率', short: '合格率' },
    { key: 'ppm', label: '过程 PPM', short: 'PPM' },
    { key: 'response', label: '响应时间', short: '响应' },
    { key: 'timeliness', label: '回复及时性', short: '及时性' },
    { key: 'complaint', label: '客户投诉', short: '客诉' }
  ];

  const ICONS = {
    pulse: '<path d="M2 12h4l2.5-7 4 14L15 12h7"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    alert: '<path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
    print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14 21 3"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>'
  };

  function icon(name, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function fmtDate(iso, withTime) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    const base = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    return withTime === false ? base : base + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function fromNow(iso) {
    if (!iso) return '';
    const diff = Date.now() - new Date(iso).getTime();
    if (diff < 0) return '即将';
    const m = Math.floor(diff / 60000);
    if (m < 1) return '刚刚';
    if (m < 60) return m + ' 分钟前';
    const h = Math.floor(m / 60);
    if (h < 24) return h + ' 小时前';
    const d = Math.floor(h / 24);
    if (d < 30) return d + ' 天前';
    return fmtDate(iso, false);
  }

  function remainText(iso) {
    const ms = new Date(iso).getTime() - Date.now();
    if (ms <= 0) return { text: '已过期', state: 'dead' };
    const d = Math.floor(ms / 86400000);
    const h = Math.floor((ms % 86400000) / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    let text;
    if (d > 0) text = '剩余 ' + d + ' 天 ' + h + ' 小时';
    else if (h > 0) text = '剩余 ' + h + ' 小时 ' + m + ' 分钟';
    else text = '剩余 ' + Math.max(1, m) + ' 分钟';
    const state = ms < 86400000 ? 'warn' : '';
    return { text, state };
  }

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  function monthLabel(key) {
    if (!key) return '';
    const parts = key.split('-');
    return parts[0] + '年' + Number(parts[1]) + '月';
  }

  function lastMonths(n) {
    const arr = [];
    const now = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      arr.push(d.getFullYear() + '-' + pad(d.getMonth() + 1));
    }
    return arr;
  }

  const store = {
    token: localStorage.getItem('sqe:token') || '',
    data: null,
    ui: { excFilter: { q: '', status: '', category: '', supplierId: '' }, perfTab: 'monthly', perfMonth: '', perfYear: '', perfExpand: null }
  };

  /* ================================================================
   * API
   * ================================================================ */

  async function api(path, opts) {
    opts = opts || {};
    const headers = {};
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (store.token) headers['Authorization'] = 'Bearer ' + store.token;
    if (opts.headers) Object.assign(headers, opts.headers);
    const res = await fetch(path, {
      method: opts.method || (opts.body !== undefined ? 'POST' : 'GET'),
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
    });
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (res.status === 401 && !path.startsWith('/api/public/')) {
      logout(true);
      throw new Error('登录已失效');
    }
    if (!res.ok) {
      const err = new Error((data && data.error) || '请求失败（' + res.status + '）');
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function supplierById(id) {
    return (store.data.suppliers || []).find(function (s) { return s.id === id; }) || { name: '未知供应商', code: '—' };
  }

  function reportById(id) {
    return (store.data.reports || []).find(function (r) { return r.id === id; });
  }

  function reportOfException(excId) {
    return (store.data.reports || []).find(function (r) { return r.exceptionId === excId; });
  }

  function scoreMetrics(row, weights) {
    const w = weights || { passRate: 30, ppm: 25, response: 15, timeliness: 20, complaint: 10 };
    const passScore = clamp(((row.passRate - 92) / 7) * 100, 0, 100);
    const ppmScore = row.ppm <= 200 ? 100 : row.ppm <= 500 ? 90 : row.ppm <= 1000 ? 78 : row.ppm <= 2000 ? 62 : row.ppm <= 4000 ? 42 : 22;
    const respScore = row.responseHours <= 4 ? 100 : row.responseHours <= 8 ? 94 : row.responseHours <= 24 ? 82 : row.responseHours <= 48 ? 66 : row.responseHours <= 72 ? 50 : 32;
    const timeScore = clamp(row.timeliness, 0, 100);
    const compScore = row.complaints <= 0 ? 100 : row.complaints === 1 ? 80 : row.complaints === 2 ? 62 : row.complaints === 3 ? 45 : 25;
    const dims = { passRate: passScore, ppm: ppmScore, response: respScore, timeliness: timeScore, complaint: compScore };
    let total = 0;
    DIM_DEFS.forEach(function (d) { total += dims[d.key] * (w[d.key] || 0); });
    return { dims: dims, total: Math.round((total / 100) * 10) / 10 };
  }

  function gradeOf(score) {
    if (score >= 90) return { g: 'A', label: '优秀' };
    if (score >= 80) return { g: 'B', label: '良好' };
    if (score >= 70) return { g: 'C', label: '合格' };
    return { g: 'D', label: '待改进' };
  }

  function enrichedPerformance() {
    const w = (store.data && store.data.settings && store.data.settings.weights) || null;
    return (store.data.performance || []).map(function (r) {
      const s = scoreMetrics(r, w);
      return Object.assign({}, r, { dims: s.dims, total: s.total });
    });
  }

  /* ================================================================
   * 通用 UI
   * ================================================================ */

  function toast(msg, type) {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' error' : '');
    el.innerHTML = icon(type === 'error' ? 'alert' : 'check') + '<span>' + esc(msg) + '</span>';
    root.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      el.style.transition = 'all .25s';
    }, 2600);
    setTimeout(function () { el.remove(); }, 3000);
  }

  function openModal(opts) {
    const root = document.getElementById('modal-root');
    root.innerHTML =
      '<div class="modal-backdrop" data-backdrop>' +
        '<div class="modal ' + (opts.wide ? 'wide' : '') + '">' +
          '<div class="modal-head"><h3>' + esc(opts.title) + '</h3><button class="icon-btn" data-close type="button">' + icon('x') + '</button></div>' +
          '<form class="modal-body" id="modal-form">' + opts.body + '</form>' +
          '<div class="modal-foot">' +
            '<button class="btn" data-close type="button">取消</button>' +
            '<button class="btn primary" data-submit type="button">' + esc(opts.submitText || '保存') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    function close() { root.innerHTML = ''; }
    root.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = close; });
    const backdrop = root.querySelector('[data-backdrop]');
    backdrop.addEventListener('mousedown', function (e) { if (e.target === backdrop) close(); });

    async function submit() {
      const form = root.querySelector('#modal-form');
      const fd = new FormData(form);
      const data = {};
      fd.forEach(function (v, k) { data[k] = v; });
      try {
        await opts.onSubmit(data, close);
      } catch (e) {
        toast(e.message, 'error');
      }
    }
    root.querySelector('[data-submit]').onclick = function () {
      const form = root.querySelector('#modal-form');
      if (form.reportValidity && !form.reportValidity()) return;
      submit();
    };
    root.querySelector('#modal-form').addEventListener('submit', function (e) {
      e.preventDefault();
      submit();
    });
    const first = root.querySelector('input, select, textarea');
    if (first) setTimeout(function () { first.focus(); }, 30);
    return { close: close };
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast('已复制到剪贴板');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast('已复制到剪贴板'); }
      catch (err) { toast('复制失败，请手动复制', 'error'); }
      ta.remove();
    }
  }

  function pill(text, cls, noDot) {
    return '<span class="pill ' + (cls || '') + (noDot ? ' no-dot' : '') + '">' + esc(text) + '</span>';
  }

  function emptyState(title, desc, iconName) {
    return '<div class="empty"><div class="ico">' + icon(iconName || 'doc') + '</div><h4>' + esc(title) + '</h4><p>' + esc(desc || '') + '</p></div>';
  }

  /* ================================================================
   * 图表
   * ================================================================ */

  function barChart(labels, series) {
    const W = 640, H = 220, padL = 34, padR = 12, padT = 14, padB = 30;
    const vals = [];
    series.forEach(function (s) { s.values.forEach(function (v) { vals.push(v); }); });
    const rawMax = Math.max(1, vals.length ? Math.max.apply(null, vals) : 1);
    const max = Math.max(4, Math.ceil(rawMax / 4) * 4);
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const gw = plotW / Math.max(1, labels.length);
    const barW = Math.min(24, (gw - 16) / series.length);
    let out = '';
    for (let i = 0; i <= 4; i++) {
      const y = padT + plotH - (plotH * i) / 4;
      out += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="#eef2f5"/>';
      out += '<text x="' + (padL - 8) + '" y="' + (y + 3) + '" text-anchor="end" class="axis-label">' + Math.round((max * i) / 4) + '</text>';
    }
    labels.forEach(function (label, i) {
      const cx = padL + gw * i + gw / 2;
      series.forEach(function (s, j) {
        const v = s.values[i] || 0;
        const h = Math.max(v > 0 ? 3 : 0, (v / max) * plotH);
        const x = cx - (series.length * barW) / 2 + j * barW;
        out += '<rect class="bar-rect" x="' + x + '" y="' + (padT + plotH - h) + '" width="' + Math.max(3, barW - 3) + '" height="' + h + '" rx="3" fill="' + s.color + '"><title>' + esc(label + ' · ' + s.name + '：' + v) + '</title></rect>';
      });
      out += '<text x="' + cx + '" y="' + (H - 10) + '" text-anchor="middle" class="axis-label">' + esc(label) + '</text>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img">' + out + '</svg>';
  }

  function lineChart(labels, values, color) {
    const W = 640, H = 210, padL = 34, padR = 16, padT = 18, padB = 30;
    const min = 50, max = 100;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const step = labels.length > 1 ? plotW / (labels.length - 1) : 0;
    const points = values.map(function (v, i) {
      return [padL + step * i, padT + plotH - ((v - min) / (max - min)) * plotH];
    });
    let out = '';
    for (let i = 0; i <= 4; i++) {
      const y = padT + plotH - (plotH * i) / 4;
      out += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="#eef2f5"/>';
      out += '<text x="' + (padL - 8) + '" y="' + (y + 3) + '" text-anchor="end" class="axis-label">' + Math.round(min + ((max - min) * i) / 4) + '</text>';
    }
    if (points.length) {
      const area = points.map(function (p) { return p.join(','); }).join(' ');
      out += '<polygon points="' + padL + ',' + (padT + plotH) + ' ' + area + ' ' + (padL + step * (points.length - 1)) + ',' + (padT + plotH) + '" fill="' + color + '" opacity="0.08"/>';
      out += '<polyline points="' + area + '" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
      points.forEach(function (p, i) {
        out += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.6" fill="#fff" stroke="' + color + '" stroke-width="2"><title>' + esc(labels[i] + '：' + values[i]) + '</title></circle>';
      });
    }
    labels.forEach(function (label, i) {
      if (labels.length > 8 && i % 2) return;
      out += '<text x="' + (padL + step * i) + '" y="' + (H - 10) + '" text-anchor="middle" class="axis-label">' + esc(label) + '</text>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img">' + out + '</svg>';
  }

  function donut(total, parts) {
    const r = 54, c = 2 * Math.PI * r;
    let offset = 0;
    let segs = '';
    parts.forEach(function (p) {
      const len = total ? (p.value / total) * c : 0;
      segs += '<circle r="' + r + '" cx="80" cy="80" fill="none" stroke="' + p.color + '" stroke-width="16" stroke-dasharray="' + len + ' ' + (c - len) + '" stroke-dashoffset="' + (-offset) + '" transform="rotate(-90 80 80)"/>';
      offset += len;
    });
    return '<svg viewBox="0 0 160 160" width="164" height="164" role="img">' + segs +
      '<text x="80" y="78" text-anchor="middle" font-size="26" font-weight="650" fill="#101c2c">' + total + '</text>' +
      '<text x="80" y="98" text-anchor="middle" font-size="10.5" fill="#8b9aab">异常总数</text></svg>';
  }

  /* ================================================================
   * 外壳与路由
   * ================================================================ */

  const NAV = [
    { key: 'dashboard', label: '总览看板', icon: 'grid' },
    { key: 'exceptions', label: '异常登记', icon: 'alert' },
    { key: 'reports', label: '8D 工作台', icon: 'doc' },
    { key: 'performance', label: '供应商绩效', icon: 'chart' },
    { key: 'settings', label: '系统设置', icon: 'gear' }
  ];

  function shell(active, header, body) {
    const openCount = store.data.exceptions.filter(function (e) { return e.status !== '已关闭'; }).length;
    const app = document.getElementById('app');
    const navPref = localStorage.getItem('sqe:nav');
    const collapsed = navPref === '1' || (navPref === null && window.innerWidth < 1280);
    app.innerHTML =
      '<div class="shell' + (collapsed ? ' nav-collapsed' : '') + '" id="shell">' +
        '<aside class="side">' +
          '<div class="brand">' +
            '<div class="brand-mark">' + icon('pulse') + '</div>' +
            '<div><div class="brand-name">SQE 质量中枢</div><div class="brand-sub">Supplier Quality</div></div>' +
          '</div>' +
          '<button class="side-toggle" id="nav-toggle" type="button" title="收起 / 展开导航">' + icon('menu') + '<span>收起导航</span></button>' +
          '<div class="nav-label">工作区</div>' +
          NAV.map(function (n) {
            return '<a class="nav-item ' + (active === n.key ? 'active' : '') + '" data-nav="' + n.key + '" title="' + esc(n.label) + '">' +
              icon(n.icon) + '<span class="nav-text">' + n.label + '</span>' +
              (n.key === 'exceptions' && openCount ? '<span class="nav-badge">' + openCount + '</span>' : '') +
            '</a>';
          }).join('') +
          '<div class="side-foot">' +
            '<div class="side-user"><div class="avatar">管</div><div><div class="side-user-name">质量管理员</div><div class="side-user-sub">SQE Team</div></div></div>' +
            '<button class="side-logout" id="logout-btn">退出登录</button>' +
          '</div>' +
        '</aside>' +
        '<div class="main">' +
          '<header class="topbar" id="topbar"><div><div class="kicker">' + esc(header.kicker || '') + '</div><h1>' + esc(header.title) + '</h1></div><div class="top-actions">' + (header.actions || '') + '</div></header>' +
          '<div class="content">' + body + '</div>' +
        '</div>' +
      '</div>';

    app.querySelectorAll('[data-nav]').forEach(function (el) {
      el.onclick = function () { location.hash = '#/' + el.getAttribute('data-nav'); };
    });
    const lo = document.getElementById('logout-btn');
    if (lo) lo.onclick = function () { logout(); };
    const navToggle = document.getElementById('nav-toggle');
    if (navToggle) {
      navToggle.onclick = function () {
        const shellEl = document.getElementById('shell');
        const next = shellEl.classList.toggle('nav-collapsed');
        localStorage.setItem('sqe:nav', next ? '1' : '0');
      };
    }
    window.onscroll = function () {
      const tb = document.getElementById('topbar');
      if (tb) tb.classList.toggle('scrolled', window.scrollY > 4);
    };
    if (header.bind) header.bind();
  }

  function router() {
    if (!store.data) return;
    const hash = location.hash.replace(/^#\/?/, '');
    const parts = hash.split('/');
    const page = parts[0] || 'dashboard';
    const id = parts[1];
    window.scrollTo({ top: 0 });
    switch (page) {
      case 'exceptions': return id ? exceptionDetailPage(id) : exceptionsPage();
      case 'reports': return id ? reportWorkbenchPage(id) : reportsPage();
      case 'performance': return performancePage();
      case 'settings': return settingsPage();
      default: return dashboardPage();
    }
  }

  async function loadState() {
    store.data = await api('/api/state');
    return store.data;
  }

  async function refresh() {
    await loadState();
    router();
  }

  function logout(silent) {
    if (!silent && store.token) {
      api('/api/logout', { body: {} }).catch(function () {});
    }
    store.token = '';
    store.data = null;
    localStorage.removeItem('sqe:token');
    location.hash = '';
    renderLogin();
  }

  /* ================================================================
   * 登录
   * ================================================================ */

  function renderLogin() {
    const app = document.getElementById('app');
    app.innerHTML =
      '<div class="login-wrap">' +
        '<div class="login-visual">' +
          '<div class="brand"><div class="brand-mark">' + icon('pulse') + '</div><div><div class="brand-name">SQE 质量中枢</div><div class="brand-sub">Supplier Quality Console</div></div></div>' +
          '<div>' +
            '<div class="login-slogan">把每一次异常，<br>变成供应链的<em>确定性</em>。</div>' +
            '<p class="login-note">异常登记、8D 在线协同、供应商绩效评分，一体化闭环管理。让质量问题可追溯、可度量、可改善。</p>' +
          '</div>' +
          '<div class="login-stats">' +
            '<div class="login-stat"><div class="n">8D</div><div class="t">问题解决工作台</div></div>' +
            '<div class="login-stat"><div class="n">7 天</div><div class="t">临时链接有效期</div></div>' +
            '<div class="login-stat"><div class="n">5D</div><div class="t">供应商业绩维度</div></div>' +
          '</div>' +
        '</div>' +
        '<div class="login-form-side">' +
          '<div class="login-card">' +
            '<h2>登录管理后台</h2>' +
            '<p class="sub">使用管理员口令进入 SQE 质量中枢</p>' +
            '<form id="login-form">' +
              '<div class="field"><label>管理员口令</label><input class="input" type="password" name="password" placeholder="请输入口令" autocomplete="current-password" required></div>' +
              '<div id="login-error" style="color:var(--red);font-size:12.5px;margin-bottom:10px;display:none"></div>' +
              '<button class="btn primary" type="submit" style="width:100%;height:42px">进入系统</button>' +
            '</form>' +
            '<div class="login-tip">初始口令：sqe123456　（可在「系统设置」中修改）</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.getElementById('login-form').onsubmit = async function (e) {
      e.preventDefault();
      const errEl = document.getElementById('login-error');
      errEl.style.display = 'none';
      const pwd = e.target.password.value;
      try {
        const r = await api('/api/login', { body: { password: pwd } });
        store.token = r.token;
        localStorage.setItem('sqe:token', r.token);
        await loadState();
        if (!location.hash) location.hash = '#/dashboard';
        router();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
      }
    };
  }

  /* ================================================================
   * 总览看板
   * ================================================================ */

  function dashboardPage() {
    const exps = store.data.exceptions;
    const reports = store.data.reports;
    const perf = enrichedPerformance();
    const open = exps.filter(function (e) { return e.status !== '已关闭'; });
    const overdue = open.filter(function (e) { return e.dueAt && new Date(e.dueAt).getTime() < Date.now(); });
    const pending8d = reports.filter(function (r) { return r.status !== 'submitted'; });

    const months = lastMonths(6);
    const openedSeries = months.map(function (m) {
      return exps.filter(function (e) { return String(e.createdAt).slice(0, 7) === m; }).length;
    });
    const closedSeries = months.map(function (m) {
      return exps.filter(function (e) {
        return (e.timeline || []).some(function (t) { return t.stage === '结案' && String(t.at).slice(0, 7) === m; });
      }).length;
    });
    const labels = months.map(function (m) { return Number(m.slice(5)) + '月'; });

    const catColors = ['#0f766e', '#2dd4bf', '#f59e0b', '#8b5cf6', '#94a3b8'];
    const cats = CATEGORIES.map(function (c, i) {
      return { label: c, value: exps.filter(function (e) { return e.category === c; }).length, color: catColors[i] };
    }).filter(function (c) { return c.value > 0; });

    const latestMonth = perf.length ? perf.map(function (r) { return r.month; }).sort().pop() : null;
    const monthRows = perf.filter(function (r) { return r.month === latestMonth; }).sort(function (a, b) { return b.total - a.total; });
    const avgScore = monthRows.length ? Math.round((monthRows.reduce(function (s, r) { return s + r.total; }, 0) / monthRows.length) * 10) / 10 : 0;

    const activities = [];
    exps.forEach(function (e) {
      (e.timeline || []).forEach(function (t) {
        activities.push({ at: t.at, stage: t.stage, note: t.note, by: t.by, no: e.no, id: e.id, title: e.title });
      });
    });
    activities.sort(function (a, b) { return new Date(b.at) - new Date(a.at); });

    const kpis =
      '<div class="grid grid-4">' +
        '<div class="card kpi"><div class="kpi-top"><span>开放异常</span><span class="kpi-ico amber">' + icon('alert') + '</span></div><div class="kpi-val num">' + open.length + '<small>项</small></div><div class="kpi-foot">共登记 ' + exps.length + ' 项异常</div></div>' +
        '<div class="card kpi"><div class="kpi-top"><span>待回复 8D</span><span class="kpi-ico blue">' + icon('doc') + '</span></div><div class="kpi-val num">' + pending8d.length + '<small>份</small></div><div class="kpi-foot">已提交 ' + (reports.length - pending8d.length) + ' 份报告</div></div>' +
        '<div class="card kpi"><div class="kpi-top"><span>本期平均绩效</span><span class="kpi-ico">' + icon('chart') + '</span></div><div class="kpi-val num">' + (avgScore || '—') + '<small>分</small></div><div class="kpi-foot">' + (latestMonth ? monthLabel(latestMonth) + ' 评比' : '暂无绩效数据') + '</div></div>' +
        '<div class="card kpi"><div class="kpi-top"><span>超期未关闭</span><span class="kpi-ico red">' + icon('clock') + '</span></div><div class="kpi-val num">' + overdue.length + '<small>项</small></div><div class="kpi-foot">' + (overdue.length ? '<span class="trend-down">需重点关注</span>' : '当前无超期异常') + '</div></div>' +
      '</div>';

    const trendCard =
      '<div class="card"><div class="card-head"><div><h3>异常趋势</h3><div class="sub">近 6 个月登记与结案对比</div></div>' +
        '<div class="legend"><span><i style="background:#0f766e"></i>新登记</span><span><i style="background:#99e0d3"></i>已结案</span></div></div>' +
        '<div class="card-body">' + barChart(labels, [
          { name: '新登记', color: '#0f766e', values: openedSeries },
          { name: '已结案', color: '#99e0d3', values: closedSeries }
        ]) + '</div></div>';

    const catCard =
      '<div class="card"><div class="card-head"><div><h3>异常分类</h3><div class="sub">按来源分布</div></div></div>' +
        '<div class="card-body" style="display:flex;align-items:center;gap:20px;flex-wrap:wrap">' +
          donut(exps.length, cats) +
          '<div style="flex:1;min-width:120px">' +
            cats.map(function (c) {
              return '<div class="rail-kv"><span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' + c.color + ';margin-right:7px"></i>' + c.label + '</span><strong class="num">' + c.value + '</strong></div>';
            }).join('') +
          '</div>' +
        '</div></div>';

    const rankCard =
      '<div class="card"><div class="card-head"><div><h3>供应商绩效 TOP 5</h3><div class="sub">' + (latestMonth ? monthLabel(latestMonth) : '暂无数据') + '</div></div><a href="#/performance" style="font-size:12px">全部绩效 →</a></div>' +
        '<div class="card-body" style="padding-top:10px">' +
          (monthRows.length ? monthRows.slice(0, 5).map(function (r, i) {
            const sup = supplierById(r.supplierId);
            const g = gradeOf(r.total);
            return '<div style="display:flex;align-items:center;gap:11px;padding:8px 0;border-bottom:' + (i < 4 ? '1px solid #f1f4f6' : 'none') + '">' +
              '<span class="rank ' + (i < 3 ? 'r' + (i + 1) : '') + '">' + (i + 1) + '</span>' +
              '<div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:550;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(sup.name) + '</div>' +
                '<div class="bar" style="margin-top:6px"><i style="width:' + r.total + '%"></i></div></div>' +
              '<span class="score-val num">' + r.total.toFixed(1) + '</span>' +
              '<span class="grade ' + g.g + '">' + g.g + '</span>' +
            '</div>';
          }).join('') : emptyState('暂无绩效数据', '请先在供应商绩效中录入本月数据', 'chart')) +
        '</div></div>';

    const pendingCard =
      '<div class="card"><div class="card-head"><div><h3>8D 报告跟进</h3><div class="sub">待供应商提交</div></div><a href="#/reports" style="font-size:12px">工作台 →</a></div>' +
        '<div class="card-body" style="padding-top:8px">' +
          (pending8d.length ? pending8d.slice(0, 5).map(function (r) {
            const exc = exps.find(function (e) { return e.id === r.exceptionId; }) || {};
            const sup = supplierById(exc.supplierId);
            const rm = remainText(r.link.expiresAt);
            return '<div style="padding:9px 0;border-bottom:1px solid #f1f4f6" class="pending-row" data-report="' + esc(r.id) + '" role="button">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
                '<span style="font-size:13px;font-weight:550">' + esc(exc.no || r.no) + ' · ' + esc(sup.name) + '</span>' +
                pill(RPT_STATUS[r.status].label, RPT_STATUS[r.status].cls) +
              '</div>' +
              '<div style="font-size:11.5px;color:var(--muted);margin-top:3px;display:flex;justify-content:space-between;gap:10px">' +
                '<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(exc.title || '') + '</span>' +
                '<span style="flex:none;color:' + (rm.state === 'dead' ? 'var(--red)' : rm.state === 'warn' ? 'var(--amber)' : 'var(--muted-2)') + '">' + rm.text + '</span>' +
              '</div>' +
            '</div>';
          }).join('') : '<div style="padding:16px 0;text-align:center;color:var(--muted-2);font-size:12.5px">所有 8D 报告均已提交</div>') +
        '</div></div>';

    const actCard =
      '<div class="card"><div class="card-head"><div><h3>最近动态</h3><div class="sub">异常处理时间线</div></div></div>' +
        '<div class="card-body" style="padding-top:16px">' +
          '<div class="timeline">' +
            activities.slice(0, 5).map(function (a) {
              return '<div class="tl-item"><div class="tl-head"><span class="tl-stage">' + esc(a.stage) + '</span><span class="tl-time">' + fromNow(a.at) + '</span></div>' +
                '<div class="tl-note">' + esc(a.no) + ' · ' + esc(a.note || a.title) + '</div></div>';
            }).join('') +
          '</div>' +
        '</div></div>';

    shell('dashboard', {
      kicker: 'OPERATIONS OVERVIEW',
      title: '总览看板',
      actions: '<button class="btn" id="dash-refresh">' + icon('refresh') + '刷新</button><button class="btn primary" id="dash-new">' + icon('plus') + '登记异常</button>'
    }, kpis + '<div class="grid grid-2" style="margin-top:16px">' + trendCard + catCard + '</div>' +
       '<div class="grid grid-3" style="margin-top:16px">' + rankCard + pendingCard + actCard + '</div>');

    document.getElementById('dash-refresh').onclick = function () { refresh().then(function () { toast('数据已刷新'); }); };
    document.getElementById('dash-new').onclick = function () { openExceptionForm(); };
    document.querySelectorAll('[data-report]').forEach(function (el) {
      el.onclick = function () { location.hash = '#/reports/' + el.getAttribute('data-report'); };
    });
  }

  /* ================================================================
   * 异常登记
   * ================================================================ */

  function exceptionsPage() {
    const f = store.ui.excFilter;
    const body =
      '<div class="filter-bar">' +
        '<div class="search">' + icon('search') + '<input class="input" id="f-q" placeholder="搜索异常编号 / 标题 / 批次号" value="' + esc(f.q) + '"></div>' +
        '<select class="input" id="f-status"><option value="">全部状态</option>' + ['待处理', '处理中', '待验证', '已关闭'].map(function (s) { return '<option ' + (f.status === s ? 'selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
        '<select class="input" id="f-cat"><option value="">全部分类</option>' + CATEGORIES.map(function (c) { return '<option ' + (f.category === c ? 'selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' +
        '<select class="input" id="f-sup"><option value="">全部供应商</option>' + store.data.suppliers.map(function (s) { return '<option value="' + s.id + '" ' + (f.supplierId === s.id ? 'selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' +
        '<div style="margin-left:auto;display:flex;gap:10px">' +
          '<span id="f-count" style="font-size:12.5px;color:var(--muted);align-self:center"></span>' +
          '<button class="btn primary" id="new-exc">' + icon('plus') + '新建异常</button>' +
        '</div>' +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table class="data">' +
        '<thead><tr><th>异常编号</th><th>异常描述</th><th>供应商</th><th>分类</th><th>严重度</th><th>状态</th><th>处理时效</th><th>负责人</th><th style="text-align:right">操作</th></tr></thead>' +
        '<tbody id="exc-rows"></tbody>' +
      '</table></div></div>';

    shell('exceptions', {
      kicker: 'EXCEPTION REGISTRY',
      title: '异常登记',
      actions: '<button class="btn" id="exc-export">' + icon('download') + '导出清单</button>'
    }, body);

    function renderRows() {
      const q = (store.ui.excFilter.q || '').trim().toLowerCase();
      const ff = store.ui.excFilter;
      const rows = store.data.exceptions.filter(function (e) {
        if (ff.status && e.status !== ff.status) return false;
        if (ff.category && e.category !== ff.category) return false;
        if (ff.supplierId && e.supplierId !== ff.supplierId) return false;
        if (q) {
          const hay = (e.no + ' ' + e.title + ' ' + (e.batchNo || '')).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });

      document.getElementById('f-count').textContent = '共 ' + rows.length + ' 条记录';
      const tbody = document.getElementById('exc-rows');
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="9">' + emptyState('没有匹配的异常', '调整筛选条件或登记一条新异常', 'alert') + '</td></tr>';
        return;
      }
      tbody.innerHTML = rows.map(function (e) {
        const sup = supplierById(e.supplierId);
        const overdue = e.status !== '已关闭' && e.dueAt && new Date(e.dueAt).getTime() < Date.now();
        const days = Math.max(0, Math.round((Date.now() - new Date(e.createdAt).getTime()) / 86400000));
        const sevCls = e.severity === '严重' ? 'red' : e.severity === '一般' ? 'amber' : '';
        return '<tr class="clickable" data-id="' + e.id + '">' +
          '<td><span class="cell-mono">' + esc(e.no) + '</span></td>' +
          '<td><div class="cell-main">' + esc(e.title) + '</div><div class="cell-sub">批次 ' + esc(e.batchNo || '—') + ' · 不良 ' + e.defectQty + ' pcs</div></td>' +
          '<td>' + esc(sup.name) + '</td>' +
          '<td><span class="cell-sub" style="margin:0">' + esc(e.category) + '</span></td>' +
          '<td>' + pill(e.severity, sevCls) + '</td>' +
          '<td>' + pill(e.status, EXC_STATUS_CLS[e.status]) + '</td>' +
          '<td><span class="num" style="font-size:12.5px;' + (overdue ? 'color:var(--red);font-weight:600' : '') + '">' + days + ' 天' + (overdue ? ' · 超期' : '') + '</span></td>' +
          '<td>' + esc(e.owner || '—') + '</td>' +
          '<td style="text-align:right"><button class="btn sm" data-open="' + e.id + '">查看</button></td>' +
        '</tr>';
      }).join('');

      tbody.querySelectorAll('[data-id]').forEach(function (tr) {
        tr.onclick = function (ev) {
          if (ev.target.closest('[data-open]')) return;
          location.hash = '#/exceptions/' + tr.getAttribute('data-id');
        };
      });
      tbody.querySelectorAll('[data-open]').forEach(function (b) {
        b.onclick = function (ev) { ev.stopPropagation(); location.hash = '#/exceptions/' + b.getAttribute('data-open'); };
      });
    }

    const qEl = document.getElementById('f-q');
    let qt = null;
    qEl.oninput = function () {
      clearTimeout(qt);
      qt = setTimeout(function () { store.ui.excFilter.q = qEl.value; renderRows(); }, 160);
    };
    document.getElementById('f-status').onchange = function (e) { store.ui.excFilter.status = e.target.value; renderRows(); };
    document.getElementById('f-cat').onchange = function (e) { store.ui.excFilter.category = e.target.value; renderRows(); };
    document.getElementById('f-sup').onchange = function (e) { store.ui.excFilter.supplierId = e.target.value; renderRows(); };
    document.getElementById('new-exc').onclick = function () { openExceptionForm(); };
    document.getElementById('exc-export').onclick = exportExceptionsCsv;

    renderRows();
  }

  function exportExceptionsCsv() {
    const rows = [['异常编号', '标题', '供应商', '分类', '严重度', '状态', '批次号', '不良数量', '检出日期', '负责人', '创建时间']];
    store.data.exceptions.forEach(function (e) {
      rows.push([e.no, e.title, supplierById(e.supplierId).name, e.category, e.severity, e.status, e.batchNo, e.defectQty, fmtDate(e.foundAt, false), e.owner, fmtDate(e.createdAt)]);
    });
    const csv = '\ufeff' + rows.map(function (r) {
      return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '异常登记清单_' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    URL.revokeObjectURL(a.href);
    toast('异常清单已导出');
  }

  function exceptionFormHtml(exc) {
    return '<div class="form-grid">' +
      '<div class="field full"><label>异常标题 *</label><input class="input" name="title" required maxlength="120" value="' + esc(exc ? exc.title : '') + '" placeholder="例如：连接器端子氧化导致接触不良"></div>' +
      '<div class="field"><label>供应商 *</label><select class="input" name="supplierId" required>' + store.data.suppliers.map(function (s) {
        return '<option value="' + s.id + '" ' + (exc && exc.supplierId === s.id ? 'selected' : '') + '>' + esc(s.name) + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>异常分类</label><select class="input" name="category">' + CATEGORIES.map(function (c) {
        return '<option ' + (exc && exc.category === c ? 'selected' : '') + '>' + c + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>严重程度</label><select class="input" name="severity">' + ['严重', '一般', '轻微'].map(function (c) {
        return '<option ' + (exc && exc.severity === c ? 'selected' : '') + '>' + c + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>责任人</label><input class="input" name="owner" value="' + esc(exc ? exc.owner : '') + '" placeholder="SQE 负责人"></div>' +
      '<div class="field"><label>批次号</label><input class="input" name="batchNo" value="' + esc(exc ? exc.batchNo : '') + '" placeholder="例如：RT-241128-02"></div>' +
      '<div class="field"><label>不良数量（pcs）</label><input class="input" type="number" min="0" name="defectQty" value="' + (exc ? exc.defectQty : 0) + '"></div>' +
      '<div class="field"><label>检出日期</label><input class="input" type="date" name="foundAt" value="' + String(exc ? exc.foundAt : new Date().toISOString()).slice(0, 10) + '"></div>' +
      '<div class="field full"><label>异常描述</label><textarea class="input" name="description" rows="3" placeholder="描述异常现象、影响范围与初步判定">' + esc(exc ? exc.description : '') + '</textarea></div>' +
    '</div>' +
    '<div style="font-size:11.5px;color:var(--muted-2);margin-top:-2px">新建异常后系统将自动生成 8D 报告草稿与带口令的供应商填报链接（默认 7 天有效）。</div>';
  }

  function openExceptionForm(exc) {
    openModal({
      title: exc ? '编辑异常' : '登记新异常',
      wide: true,
      submitText: exc ? '保存修改' : '登记并生成 8D',
      body: exceptionFormHtml(exc),
      onSubmit: async function (data, close) {
        if (exc) {
          await api('/api/exceptions/' + exc.id, { method: 'PUT', body: data });
          close();
          await refresh();
          toast('异常信息已更新');
        } else {
          const r = await api('/api/exceptions', { body: data });
          close();
          await refresh();
          toast('异常已登记，8D 填报链接已生成');
          location.hash = '#/exceptions/' + r.exception.id;
        }
      }
    });
  }

  /* ================================================================
   * 异常详情
   * ================================================================ */

  function exceptionDetailPage(id) {
    const exc = store.data.exceptions.find(function (e) { return e.id === id; });
    if (!exc) {
      toast('异常不存在', 'error');
      location.hash = '#/exceptions';
      return;
    }
    const sup = supplierById(exc.supplierId);
    const report = reportOfException(exc.id);

    const timelineMap = {};
    (exc.timeline || []).forEach(function (t) {
      if (!timelineMap[t.stage]) timelineMap[t.stage] = t;
    });

    const steps = STAGES.map(function (s) {
      const hit = timelineMap[s];
      return '<div class="step ' + (hit ? 'done' : '') + '"><span class="dot"></span><div class="label">' + s + '</div><div class="time">' + (hit ? fmtDate(hit.at) : '—') + '</div></div>';
    }).join('');

    const overdue = exc.status !== '已关闭' && exc.dueAt && new Date(exc.dueAt).getTime() < Date.now();
    const duration = Math.max(0, Math.round((Date.now() - new Date(exc.createdAt).getTime()) / 86400000));
    const sevCls = exc.severity === '严重' ? 'red' : exc.severity === '一般' ? 'amber' : '';

    const headerCard =
      '<div class="card" style="padding:22px 24px;margin-bottom:16px">' +
        '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap">' +
          '<div>' +
            '<div class="cell-mono" style="margin-bottom:6px">' + esc(exc.no) + '</div>' +
            '<h2 style="font-size:21px;line-height:1.4">' + esc(exc.title) + '</h2>' +
            '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">' + pill(exc.status, EXC_STATUS_CLS[exc.status]) + pill(exc.severity + '异常', sevCls) + pill(exc.category, 'teal') + (overdue ? pill('已超期', 'red') : '') + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:9px;flex-wrap:wrap">' +
            '<button class="btn" id="add-timeline">' + icon('clock') + '添加处理记录</button>' +
            '<button class="btn" id="edit-exc">' + icon('edit') + '编辑</button>' +
            (exc.status !== '已关闭' ? '<button class="btn danger" id="close-exc">' + icon('check') + '关闭异常</button>' : '') +
          '</div>' +
        '</div>' +
        '<div style="margin-top:22px" class="stepper">' + steps + '</div>' +
      '</div>';

    const infoCard =
      '<div class="card" style="padding:20px 24px;margin-bottom:16px">' +
        '<div class="info-grid">' +
          infoItem('供应商', esc(sup.name)) +
          infoItem('供应商编码', esc(sup.code), true) +
          infoItem('批次号', esc(exc.batchNo || '—'), true) +
          infoItem('不良数量', exc.defectQty + ' pcs') +
          infoItem('检出日期', fmtDate(exc.foundAt, false)) +
          infoItem('处理时限', fmtDate(exc.dueAt, false) + (overdue ? '（已超期）' : '')) +
          infoItem('负责人', esc(exc.owner || '—')) +
          infoItem('已处理时长', duration + ' 天') +
        '</div>' +
        (exc.description ? '<div class="desc-box">' + esc(exc.description) + '</div>' : '') +
      '</div>';

    const timelineCard =
      '<div class="card" style="padding:20px 24px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px"><h3 style="font-size:14.5px">处理时间线</h3><span style="font-size:12px;color:var(--muted)">共 ' + (exc.timeline || []).length + ' 条记录</span></div>' +
        '<div class="timeline">' +
          (exc.timeline || []).slice().sort(function (a, b) { return new Date(a.at) - new Date(b.at); }).map(function (t) {
            return '<div class="tl-item"><div class="tl-head"><span class="tl-stage">' + esc(t.stage) + '</span><span class="tl-time">' + fmtDate(t.at) + ' · ' + esc(t.by || '管理员') + '</span></div><div class="tl-note">' + esc(t.note || '') + '</div></div>';
          }).join('') +
        '</div>' +
      '</div>';

    const rail =
      '<div class="sticky-rail">' +
        '<div class="card rail-card"><div class="rail-title">关联 8D 报告<span>' + (report ? pill(RPT_STATUS[report.status].label, RPT_STATUS[report.status].cls) : pill('未创建', '')) + '</span></div>' +
          (report ? reportLinkPanel(report, true) + '<button class="btn sm" id="open-wb" style="margin-top:10px;width:100%">' + icon('doc') + '打开 8D 工作台</button>' : '<div style="font-size:12.5px;color:var(--muted);margin-bottom:12px">尚未创建 8D 报告</div><button class="btn primary sm" id="create-report">' + icon('plus') + '创建 8D 报告</button>') +
        '</div>' +
        '<div class="card rail-card"><div class="rail-title">时效概览</div>' +
          '<div class="rail-kv"><span>登记时间</span><strong>' + fmtDate(exc.createdAt) + '</strong></div>' +
          '<div class="rail-kv"><span>处理时限</span><strong style="' + (overdue ? 'color:var(--red)' : '') + '">' + fmtDate(exc.dueAt, false) + '</strong></div>' +
          '<div class="rail-kv"><span>已处理</span><strong>' + duration + ' 天</strong></div>' +
          '<div class="rail-kv"><span>当前阶段</span><strong>' + esc(exc.status) + '</strong></div>' +
        '</div>' +
      '</div>';

    shell('exceptions', {
      kicker: 'EXCEPTION DETAIL',
      title: exc.no,
      actions: '<button class="btn" id="back-list">' + icon('arrowLeft') + '返回列表</button>'
    }, '<div class="split"><div>' + headerCard + infoCard + timelineCard + '</div>' + rail + '</div>');

    document.getElementById('back-list').onclick = function () { location.hash = '#/exceptions'; };
    document.getElementById('edit-exc').onclick = function () { openExceptionForm(exc); };
    document.getElementById('add-timeline').onclick = function () { openTimelineForm(exc); };
    const closeBtn = document.getElementById('close-exc');
    if (closeBtn) closeBtn.onclick = function () {
      openModal({
        title: '关闭异常',
        submitText: '确认关闭',
        body: '<div class="field"><label>处理结论</label><textarea class="input" name="note" rows="3" placeholder="例如：连续 3 批验证合格，问题关闭"></textarea></div>',
        onSubmit: async function (data, close) {
          await api('/api/exceptions/' + exc.id + '/timeline', { body: { stage: '结案', note: data.note || '异常关闭' } });
          close();
          await refresh();
          toast('异常已关闭');
        }
      });
    };
    if (!report) {
      const btn = document.getElementById('create-report');
      if (btn) btn.onclick = async function () {
        await api('/api/exceptions/' + exc.id + '/report', { body: {} });
        await refresh();
        toast('8D 报告已创建');
      };
    } else {
      const wb = document.getElementById('open-wb');
      if (wb) wb.onclick = function () { location.hash = '#/reports/' + report.id; };
    }
    bindReportLinkPanel(report);
  }

  function infoItem(k, v, mono) {
    return '<div class="info-item"><div class="k">' + esc(k) + '</div><div class="v ' + (mono ? 'mono' : '') + '">' + v + '</div></div>';
  }

  function openTimelineForm(exc) {
    openModal({
      title: '添加处理记录',
      submitText: '保存记录',
      body: '<div class="field"><label>处理环节</label><select class="input" name="stage">' + STAGES.filter(function (s) { return s !== '登记'; }).map(function (s) {
          return '<option>' + s + '</option>';
        }).join('') + '</select><div class="hint">选择「结案」将自动关闭该异常，「报告提交」将进入待验证状态。</div></div>' +
        '<div class="field"><label>处理说明</label><textarea class="input" name="note" rows="3" placeholder="记录本环节的处理动作、责任人、结果"></textarea></div>',
      onSubmit: async function (data, close) {
        await api('/api/exceptions/' + exc.id + '/timeline', { body: { stage: data.stage, note: data.note } });
        close();
        await refresh();
        toast('处理记录已添加');
      }
    });
  }

  /* ================================================================
   * 链接面板
   * ================================================================ */

  function reportLinkPanel(report, inRail) {
    if (!report) return '';
    const rm = remainText(report.link.expiresAt);
    const url = location.origin + '/s/' + report.link.token;
    const viewUrl = location.origin + '/r/' + report.viewToken;

    if (rm.state === 'dead') {
      return '<div class="link-panel" style="border-color:#f0c2ca;background:#fff8f9">' +
        '<div style="display:flex;align-items:center;gap:8px;color:var(--red);font-size:13px;font-weight:600;margin-bottom:8px">' + icon('clock') + '链接已过期</div>' +
        '<p style="font-size:12px;color:var(--muted);margin-bottom:12px">临时链接与口令已失效，供应商无法继续访问。可重新生成一组新的链接与口令。</p>' +
        '<button class="btn sm" data-regen>' + icon('refresh') + '重新生成链接与口令</button>' +
      '</div>';
    }

    return '<div class="link-panel">' +
      '<div class="link-row" style="margin-bottom:6px"><span class="lab">填报链接</span><div class="link-box">' + esc(url) + '</div>' +
        '<button class="icon-btn" data-copy="' + esc(url) + '" title="复制链接" style="width:30px;height:30px">' + icon('copy') + '</button>' +
        '<button class="icon-btn" data-openlink="' + esc(url) + '" title="打开链接" style="width:30px;height:30px">' + icon('external') + '</button>' +
      '</div>' +
      '<div class="link-row" style="margin-bottom:8px"><span class="lab">访问口令</span><span class="passcode">' + esc(report.link.passcode) + '</span>' +
        '<button class="icon-btn" data-copy="' + esc(report.link.passcode) + '" title="复制口令" style="width:30px;height:30px;margin-left:auto">' + icon('copy') + '</button>' +
      '</div>' +
      '<div class="countdown ' + rm.state + '" style="margin-bottom:12px">' + icon('clock') + '有效期至 ' + fmtDate(report.link.expiresAt) + ' · ' + rm.text + '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button class="btn sm" data-regen>' + icon('refresh') + '重新生成</button>' +
        '<button class="btn sm" data-openreport="' + esc(viewUrl) + '">' + icon('external') + '报告查看链接</button>' +
        '<button class="btn sm" data-copy="' + esc(viewUrl) + '">' + icon('copy') + '复制报告链接</button>' +
      '</div>' +
      '<div style="font-size:11px;color:var(--muted-2);margin-top:10px;line-height:1.6">供应商也可从报告链接凭口令进入编辑与提交；链接与口令到期后自动失效，可随时重新生成。</div>' +
      (inRail && report.submittedAt ? '<div style="font-size:11.5px;color:var(--green);margin-top:10px">供应商已于 ' + fmtDate(report.submittedAt) + ' 提交</div>' : '') +
    '</div>';
  }

  function bindReportLinkPanel(report) {
    document.querySelectorAll('[data-copy]').forEach(function (b) {
      b.onclick = function () { copyText(b.getAttribute('data-copy')); };
    });
    document.querySelectorAll('[data-openlink]').forEach(function (b) {
      b.onclick = function () { window.open(b.getAttribute('data-openlink'), '_blank'); };
    });
    document.querySelectorAll('[data-openreport]').forEach(function (b) {
      b.onclick = function () { window.open(b.getAttribute('data-openreport'), '_blank'); };
    });
    document.querySelectorAll('[data-regen]').forEach(function (b) {
      b.onclick = function () { regenerateLink(report); };
    });
  }

  async function regenerateLink(report) {
    if (!confirm('重新生成后，原有链接与口令将立即失效，确定继续？')) return;
    await api('/api/reports/' + report.id + '/regenerate', { body: {} });
    await refresh();
    toast('已生成新的填报链接与口令，报告查看链接保持不变');
  }

  /* ================================================================
   * 8D 报告列表
   * ================================================================ */

  function reportsPage() {
    const reports = store.data.reports.slice().sort(function (a, b) {
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
    const body =
      '<div class="grid grid-3" style="margin-bottom:16px">' +
        reportStat('待供应商填报', reports.filter(function (r) { return r.status === 'pending'; }).length, 'amber', 'clock') +
        reportStat('填报中', reports.filter(function (r) { return r.status === 'draft'; }).length, 'blue', 'edit') +
        reportStat('已提交', reports.filter(function (r) { return r.status === 'submitted'; }).length, 'green', 'check') +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table class="data">' +
        '<thead><tr><th>8D 编号</th><th>关联异常</th><th>供应商</th><th>状态</th><th>链接有效期</th><th>更新时间</th><th style="text-align:right">操作</th></tr></thead>' +
        '<tbody>' + (reports.length ? reports.map(function (r) {
          const exc = store.data.exceptions.find(function (e) { return e.id === r.exceptionId; }) || {};
          const sup = supplierById(exc.supplierId);
          const rm = remainText(r.link.expiresAt);
          return '<tr class="clickable" data-report-row="' + r.id + '">' +
            '<td><span class="cell-mono">' + esc(r.no) + '</span></td>' +
            '<td><div class="cell-main">' + esc(exc.title || '—') + '</div><div class="cell-sub">' + esc(exc.no || '') + '</div></td>' +
            '<td>' + esc(sup.name) + '</td>' +
            '<td>' + pill(RPT_STATUS[r.status].label, RPT_STATUS[r.status].cls) + '</td>' +
            '<td><span class="num" style="font-size:12.5px;' + (rm.state === 'dead' ? 'color:var(--red)' : rm.state === 'warn' ? 'color:var(--amber)' : '') + '">' + (rm.state === 'dead' ? '已过期' : rm.text) + '</span></td>' +
            '<td><span class="cell-sub" style="margin:0">' + fromNow(r.updatedAt) + '</span></td>' +
            '<td style="text-align:right;white-space:nowrap">' +
              '<button class="btn sm" data-open-report="' + r.id + '">工作台</button> ' +
              '<button class="btn sm" data-print-report="' + r.id + '">PDF</button>' +
            '</td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="7">' + emptyState('暂无 8D 报告', '登记异常后系统会自动创建 8D 报告', 'doc') + '</td></tr>') + '</tbody>' +
      '</table></div></div>';

    shell('reports', {
      kicker: '8D WORKBENCH',
      title: '8D 报告工作台',
      actions: '<button class="btn primary" id="to-exceptions">' + icon('plus') + '从异常创建</button>'
    }, body);

    const toExc = document.getElementById('to-exceptions');
    if (toExc) toExc.onclick = function () { location.hash = '#/exceptions'; };
    document.querySelectorAll('[data-report-row]').forEach(function (tr) {
      tr.onclick = function (ev) {
        if (ev.target.closest('button')) return;
        location.hash = '#/reports/' + tr.getAttribute('data-report-row');
      };
    });
    document.querySelectorAll('[data-open-report]').forEach(function (b) {
      b.onclick = function (ev) { ev.stopPropagation(); location.hash = '#/reports/' + b.getAttribute('data-open-report'); };
    });
    document.querySelectorAll('[data-print-report]').forEach(function (b) {
      b.onclick = function (ev) {
        ev.stopPropagation();
        const r = reportById(b.getAttribute('data-print-report'));
        const exc = store.data.exceptions.find(function (e) { return e.id === r.exceptionId; });
        printPayload({ report: r, exception: exc, supplier: supplierById(exc.supplierId), company: store.data.settings.companyName });
      };
    });
  }

  function reportStat(label, n, cls, ic) {
    return '<div class="card kpi"><div class="kpi-top"><span>' + label + '</span><span class="kpi-ico ' + cls + '">' + icon(ic) + '</span></div><div class="kpi-val num">' + n + '<small>份</small></div></div>';
  }

  /* ================================================================
   * 8D 工作台
   * ================================================================ */

  function reportWorkbenchPage(id) {
    const report = reportById(id);
    if (!report) {
      toast('报告不存在', 'error');
      location.hash = '#/reports';
      return;
    }
    const exc = store.data.exceptions.find(function (e) { return e.id === report.exceptionId; }) || {};
    const sup = supplierById(exc.supplierId);
    const editors = [];

    const sectionCards = SECTION_DEFS.map(function (def, i) {
      return '<div class="card section-card"><div class="sec-head"><span class="sec-code">' + def.code + '</span>' +
        '<div><div class="sec-title">' + def.title + '</div></div>' +
        '<div class="sec-hint">' + def.hint + '</div>' +
        '<span class="sec-todo" id="sec-dot-' + def.key + '"></span></div>' +
        '<div class="rte-host" data-sec="' + def.key + '"></div></div>';
    }).join('');

    const body =
      '<div class="workbench-head">' +
        '<div class="card" style="padding:16px 20px;flex:1;min-width:280px">' +
          '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span class="cell-mono">' + esc(exc.no || '') + '</span>' + pill(report.status === 'submitted' ? '已提交' : report.status === 'draft' ? '填报中' : '待填报', RPT_STATUS[report.status].cls) + '<span style="font-size:12px;color:var(--muted)">· ' + esc(sup.name) + '</span></div>' +
          '<div style="font-size:15px;font-weight:600;margin-top:4px">' + esc(exc.title || '关联异常') + '</div>' +
        '</div>' +
        '<div style="display:flex;gap:9px;flex-wrap:wrap;align-items:center">' +
          '<span id="dirty-chip" class="pill no-dot" style="display:none">未保存</span>' +
          '<button class="btn" id="btn-save">' + icon('check') + '保存草稿</button>' +
          '<button class="btn" id="btn-preview">' + icon('external') + '预览报告</button>' +
          '<button class="btn primary" id="btn-pdf">' + icon('print') + '导出 PDF</button>' +
        '</div>' +
      '</div>' +
      '<div class="split">' +
        '<div>' + sectionCards + '</div>' +
        '<div class="sticky-rail">' +
          '<div class="card rail-card"><div class="rail-title">供应商填报链接</div><div id="link-panel-host">' + reportLinkPanel(report) + '</div></div>' +
          '<div class="card rail-card"><div class="rail-title">报告信息</div>' +
            '<div class="field" style="margin-bottom:10px"><label>8D 组长</label><input class="input" id="meta-champion" value="' + esc(report.meta.champion || '') + '" placeholder="供应商负责人"></div>' +
            '<div class="field" style="margin-bottom:10px"><label>小组成员</label><input class="input" id="meta-team" value="' + esc(report.meta.team || '') + '" placeholder="工艺 / 品质 / 采购"></div>' +
            '<div class="field" style="margin-bottom:10px"><label>目标完成日期</label><input class="input" type="date" id="meta-target" value="' + esc(report.meta.targetDate || '') + '"></div>' +
            '<div class="field" style="margin-bottom:0"><label>供应商代表</label><input class="input" id="meta-rep" value="' + esc(report.meta.supplierRep || '') + '"></div>' +
          '</div>' +
          '<div class="card rail-card"><div class="rail-title">填报完成度<span id="progress-text" style="font-weight:600;color:var(--ink)">0 / 8</span></div>' +
            '<div class="progress"><i id="progress-bar" style="width:0%"></i></div>' +
            '<div style="font-size:11.5px;color:var(--muted-2);margin-top:10px" id="progress-hint">填写各环节内容后保存草稿</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    shell('reports', {
      kicker: '8D REPORT WORKBENCH',
      title: report.no,
      actions: '<button class="btn" id="back-reports">' + icon('arrowLeft') + '返回列表</button>'
    }, body);

    let dirty = false;
    function markDirty() {
      dirty = true;
      const chip = document.getElementById('dirty-chip');
      if (chip) chip.style.display = '';
    }
    function updateProgress() {
      let filled = 0;
      editors.forEach(function (ed) {
        if (ed && !ed.isEmpty()) filled++;
      });
      document.getElementById('progress-text').textContent = filled + ' / 8';
      document.getElementById('progress-bar').style.width = (filled / 8) * 100 + '%';
      document.getElementById('progress-hint').textContent = filled === 8 ? '所有环节已填写，可提交或导出报告' : '已填写 ' + filled + ' 个环节，建议补齐后提交';
    }

    document.querySelectorAll('[data-sec]').forEach(function (host) {
      const key = host.getAttribute('data-sec');
      const def = SECTION_DEFS.find(function (d) { return d.key === key; });
      const ed = RichEditor.create(host, {
        value: report.sections[key] || '',
        placeholder: '填写 ' + def.code + ' ' + def.title + ' … 支持粘贴图片、视频与表格',
        onChange: function () {
          markDirty();
          updateProgress();
          const dot = document.getElementById('sec-dot-' + key);
          if (dot) {
            const filled = !ed.isEmpty();
            dot.className = filled ? 'sec-done' : 'sec-todo';
          }
        }
      });
      editors.push(ed);
      const dot = document.getElementById('sec-dot-' + key);
      if (dot) dot.className = ed.isEmpty() ? 'sec-todo' : 'sec-done';
    });

    ['meta-champion', 'meta-team', 'meta-target', 'meta-rep'].forEach(function (mid) {
      const el = document.getElementById(mid);
      if (el) el.oninput = markDirty;
    });

    updateProgress();

    function collect() {
      const sections = {};
      SECTION_DEFS.forEach(function (def, i) { sections[def.key] = editors[i].getHTML(); });
      return {
        sections: sections,
        meta: {
          champion: document.getElementById('meta-champion').value,
          team: document.getElementById('meta-team').value,
          targetDate: document.getElementById('meta-target').value,
          supplierRep: document.getElementById('meta-rep').value
        }
      };
    }

    async function save(status) {
      const payload = collect();
      if (status) payload.status = status;
      const updated = await api('/api/reports/' + report.id, { method: 'PUT', body: payload });
      Object.assign(report, updated);
      dirty = false;
      const chip = document.getElementById('dirty-chip');
      if (chip) chip.style.display = 'none';
      return report;
    }

    document.getElementById('btn-save').onclick = async function () {
      try {
        await save();
        toast('报告已保存');
        await refresh();
      } catch (e) { toast(e.message, 'error'); }
    };

    document.getElementById('btn-pdf').onclick = function () {
      const payload = collect();
      printPayload({
        report: Object.assign({}, report, { sections: payload.sections, meta: Object.assign({}, report.meta, payload.meta) }),
        exception: exc,
        supplier: sup,
        company: store.data.settings.companyName
      });
    };

    document.getElementById('btn-preview').onclick = function () {
      window.open('/r/' + report.viewToken, '_blank');
    };

    document.getElementById('back-reports').onclick = function () { location.hash = '#/reports'; };

    bindReportLinkPanel(report);
    const regenBtns = document.querySelectorAll('[data-regen]');
    regenBtns.forEach(function (btn) {
      btn.onclick = async function () {
        if (!confirm('重新生成后原链接与口令立即失效，确定继续？未保存的编辑内容会先自动保存。')) return;
        try {
          if (dirty) await save();
          await api('/api/reports/' + report.id + '/regenerate', { body: {} });
          await refresh();
          toast('已生成新的填报链接与口令，报告查看链接保持不变');
        } catch (e) { toast(e.message, 'error'); }
      };
    });
  }

  /* ================================================================
   * 供应商绩效
   * ================================================================ */

  function performancePage() {
    const perf = enrichedPerformance();
    const settings = store.data.settings;
    const weights = settings.weights;
    const months = Array.from(new Set(perf.map(function (r) { return r.month; }))).sort().reverse();
    if (!store.ui.perfMonth || months.indexOf(store.ui.perfMonth) === -1) {
      store.ui.perfMonth = months[0] || new Date().toISOString().slice(0, 7);
    }
    const years = Array.from(new Set(perf.map(function (r) { return r.month.slice(0, 4); }))).sort().reverse();
    if (!store.ui.perfYear || years.indexOf(store.ui.perfYear) === -1) {
      store.ui.perfYear = years[0] || String(new Date().getFullYear());
    }

    const tabs =
      '<div class="seg" style="margin-bottom:16px">' +
        '<button class="' + (store.ui.perfTab === 'monthly' ? 'active' : '') + '" data-tab="monthly">月度评比</button>' +
        '<button class="' + (store.ui.perfTab === 'yearly' ? 'active' : '') + '" data-tab="yearly">年度统计</button>' +
      '</div>';

    const head =
      '<div class="card" style="padding:16px 20px;margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap">' +
        '<div><div style="font-size:12px;color:var(--muted);margin-bottom:6px">评分维度权重</div><div class="weight-chips">' +
          DIM_DEFS.map(function (d) { return '<span class="weight-chip">' + d.label + '<b>' + (weights[d.key] || 0) + '%</b></span>'; }).join('') +
        '</div></div>' +
        '<div style="display:flex;gap:10px;align-items:center">' +
          (store.ui.perfTab === 'monthly'
            ? '<input class="input" type="month" id="perf-month" value="' + store.ui.perfMonth + '" style="width:160px">'
            : '<select class="input" id="perf-year" style="width:120px">' + years.map(function (y) { return '<option ' + (y === store.ui.perfYear ? 'selected' : '') + '>' + y + '</option>'; }).join('') + '</select>') +
          '<a class="btn" href="#/settings">调整权重</a>' +
        '</div>' +
      '</div>';

    const body = head + tabs + '<div id="perf-content"></div>';

    shell('performance', {
      kicker: 'SUPPLIER PERFORMANCE',
      title: '供应商绩效',
      actions: '<button class="btn primary" id="add-perf">' + icon('plus') + '录入绩效数据</button>'
    }, body);

    document.querySelectorAll('[data-tab]').forEach(function (b) {
      b.onclick = function () { store.ui.perfTab = b.getAttribute('data-tab'); performancePage(); };
    });
    const monthEl = document.getElementById('perf-month');
    if (monthEl) monthEl.onchange = function () { store.ui.perfMonth = monthEl.value; performancePage(); };
    const yearEl = document.getElementById('perf-year');
    if (yearEl) yearEl.onchange = function () { store.ui.perfYear = yearEl.value; performancePage(); };
    document.getElementById('add-perf').onclick = function () { openPerfForm(null, store.ui.perfMonth); };

    if (store.ui.perfTab === 'monthly') renderMonthly(); else renderYearly();

    function renderMonthly() {
      const month = store.ui.perfMonth;
      const rows = perf.filter(function (r) { return r.month === month; });
      const bySupplier = {};
      rows.forEach(function (r) { bySupplier[r.supplierId] = r; });
      const list = store.data.suppliers.map(function (s) {
        return { supplier: s, row: bySupplier[s.id] || null };
      }).sort(function (a, b) {
        if (!a.row) return 1;
        if (!b.row) return -1;
        return b.row.total - a.row.total;
      });

      const avg = rows.length ? rows.reduce(function (s, r) { return s + r.total; }, 0) / rows.length : 0;
      const best = rows.slice().sort(function (a, b) { return b.total - a.total; })[0];

      const summary =
        '<div class="grid grid-4" style="margin-bottom:16px">' +
          '<div class="card kpi"><div class="kpi-top"><span>参评供应商</span></div><div class="kpi-val num">' + rows.length + '<small>家</small></div><div class="kpi-foot">' + monthLabel(month) + '</div></div>' +
          '<div class="card kpi"><div class="kpi-top"><span>平均得分</span></div><div class="kpi-val num">' + (avg ? avg.toFixed(1) : '—') + '<small>分</small></div><div class="kpi-foot">综合加权评分</div></div>' +
          '<div class="card kpi"><div class="kpi-top"><span>最高得分</span></div><div class="kpi-val num">' + (best ? best.total.toFixed(1) : '—') + '<small>分</small></div><div class="kpi-foot">' + (best ? esc(supplierById(best.supplierId).name) : '—') + '</div></div>' +
          '<div class="card kpi"><div class="kpi-top"><span>年度累计月份</span></div><div class="kpi-val num">' + months.length + '<small>个月</small></div><div class="kpi-foot">可用于年度统计</div></div>' +
        '</div>';

      let rank = 0;
      const table =
        '<div class="card"><div class="table-wrap"><table class="data">' +
          '<thead><tr><th>排名</th><th>供应商</th><th>来料合格率</th><th>过程 PPM</th><th>响应时长</th><th>报告及时率</th><th>客诉</th><th>综合得分</th><th>等级</th><th style="text-align:right">操作</th></tr></thead><tbody>' +
          list.map(function (item) {
            const s = item.supplier;
            const r = item.row;
            if (!r) {
              return '<tr><td><span class="rank">—</span></td><td><div class="cell-main">' + esc(s.name) + '</div><div class="cell-sub">' + esc(s.category) + '</div></td>' +
                '<td colspan="7" style="color:var(--muted-2);font-size:12.5px">本月绩效数据未录入</td>' +
                '<td style="text-align:right"><button class="btn sm" data-enter="' + s.id + '">录入</button></td></tr>';
            }
            rank++;
            const g = gradeOf(r.total);
            const rankCls = rank <= 3 ? 'r' + rank : '';
            const detailId = 'dim-' + s.id + '-' + r.id;
            return '<tr class="perf-row"><td><span class="rank ' + rankCls + '">' + rank + '</span></td>' +
              '<td><div class="cell-main">' + esc(s.name) + '</div><div class="cell-sub">' + esc(s.code) + ' · ' + esc(s.category) + '</div></td>' +
              '<td class="num">' + r.passRate.toFixed(1) + '%</td>' +
              '<td class="num">' + r.ppm + '</td>' +
              '<td class="num">' + r.responseHours + ' h</td>' +
              '<td class="num">' + r.timeliness + '%</td>' +
              '<td class="num">' + r.complaints + '</td>' +
              '<td><div class="score-cell"><span class="score-val num">' + r.total.toFixed(1) + '</span><div class="bar" style="width:64px"><i class="' + (r.total < 70 ? 'bad' : r.total < 80 ? 'warn' : '') + '" style="width:' + r.total + '%"></i></div></div></td>' +
              '<td><span class="grade ' + g.g + '">' + g.g + '</span></td>' +
              '<td style="text-align:right;white-space:nowrap"><button class="btn sm subtle" data-detail="' + detailId + '">明细</button><button class="btn sm" data-editperf="' + r.id + '">编辑</button></td></tr>' +
              '<tr class="dim-detail" id="' + detailId + '" style="display:none"><td></td><td colspan="9" style="background:#fafcfc">' +
                '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:6px 26px;padding:4px 2px">' +
                  DIM_DEFS.map(function (d) {
                    const sc = Math.round(r.dims[d.key] * 10) / 10;
                    return '<div class="dim-row"><span class="dim-name">' + d.label + ' ×' + (weights[d.key] || 0) + '%</span><div class="bar"><i class="' + (sc < 60 ? 'bad' : sc < 80 ? 'warn' : '') + '" style="width:' + sc + '%"></i></div><span class="dim-score num">' + sc.toFixed(1) + '</span></div>';
                  }).join('') +
                '</div></td></tr>';
          }).join('') +
        '</tbody></table></div></div>';

      document.getElementById('perf-content').innerHTML = summary + table;

      document.querySelectorAll('[data-editperf]').forEach(function (b) {
        b.onclick = function () {
          const row = perf.find(function (x) { return x.id === b.getAttribute('data-editperf'); });
          openPerfForm(row, month);
        };
      });
      document.querySelectorAll('[data-enter]').forEach(function (b) {
        b.onclick = function () { openPerfForm(null, month, b.getAttribute('data-enter')); };
      });
      document.querySelectorAll('[data-detail]').forEach(function (b) {
        b.onclick = function () {
          const tr = document.getElementById(b.getAttribute('data-detail'));
          if (tr) tr.style.display = tr.style.display === 'none' ? '' : 'none';
        };
      });
    }

    function renderYearly() {
      const year = store.ui.perfYear;
      const yearRows = perf.filter(function (r) { return r.month.slice(0, 4) === year; });
      const monthKeys = Array.from(new Set(yearRows.map(function (r) { return r.month; }))).sort();
      const bySupplier = {};
      store.data.suppliers.forEach(function (s) { bySupplier[s.id] = []; });
      yearRows.forEach(function (r) { (bySupplier[r.supplierId] = bySupplier[r.supplierId] || []).push(r); });

      const items = store.data.suppliers.map(function (s) {
        const rr = bySupplier[s.id] || [];
        const avg = rr.length ? rr.reduce(function (a, r) { return a + r.total; }, 0) / rr.length : 0;
        const passAvg = rr.length ? rr.reduce(function (a, r) { return a + r.passRate; }, 0) / rr.length : 0;
        const ppmAvg = rr.length ? Math.round(rr.reduce(function (a, r) { return a + r.ppm; }, 0) / rr.length) : 0;
        const complaints = rr.reduce(function (a, r) { return a + r.complaints; }, 0);
        return { supplier: s, rows: rr, avg: Math.round(avg * 10) / 10, passAvg: Math.round(passAvg * 10) / 10, ppmAvg: ppmAvg, complaints: complaints };
      }).sort(function (a, b) { return b.avg - a.avg; });

      const avgByMonth = monthKeys.map(function (m) {
        const rr = yearRows.filter(function (r) { return r.month === m; });
        return rr.length ? Math.round((rr.reduce(function (a, r) { return a + r.total; }, 0) / rr.length) * 10) / 10 : 0;
      });
      const chart = monthKeys.length
        ? lineChart(monthKeys.map(function (m) { return Number(m.slice(5)) + '月'; }), avgByMonth, '#0f766e')
        : emptyState('本年度暂无绩效数据', '录入月度绩效后将自动生成年度趋势', 'chart');

      const table =
        '<div class="card"><div class="card-head" style="padding-bottom:6px"><div><h3>年度绩效统计 · ' + esc(year) + '</h3><div class="sub">按年度月均综合得分排序</div></div></div>' +
        '<div class="table-wrap" style="margin-top:8px"><table class="data">' +
          '<thead><tr><th>排名</th><th>供应商</th><th>月度得分趋势</th><th>年均得分</th><th>平均合格率</th><th>平均 PPM</th><th>年度客诉</th><th>等级</th></tr></thead><tbody>' +
          items.map(function (it, i) {
            const g = gradeOf(it.avg);
            const scores = monthKeys.map(function (m) {
              const hit = it.rows.find(function (r) { return r.month === m; });
              return hit ? hit.total : null;
            });
            const maxScore = 100;
            return '<tr><td><span class="rank ' + (i < 3 ? 'r' + (i + 1) : '') + '">' + (i + 1) + '</span></td>' +
              '<td><div class="cell-main">' + esc(it.supplier.name) + '</div><div class="cell-sub">' + esc(it.supplier.code) + '</div></td>' +
              '<td><div class="mini-bars">' +
                scores.map(function (sc, j) {
                  const h = sc == null ? 3 : Math.max(4, (sc / maxScore) * 26);
                  return '<i class="' + (sc != null && sc >= 85 ? 'hot' : '') + '" style="height:' + h + 'px" title="' + esc(monthKeys[j] + '：' + (sc == null ? '未录入' : sc + ' 分')) + '"></i>';
                }).join('') +
              '</div><div class="cell-sub" style="margin-top:3px">' + monthKeys.length + ' 个月数据</div></td>' +
              '<td><span class="score-val num">' + (it.avg ? it.avg.toFixed(1) : '—') + '</span></td>' +
              '<td class="num">' + (it.passAvg ? it.passAvg.toFixed(1) + '%' : '—') + '</td>' +
              '<td class="num">' + (it.ppmAvg || '—') + '</td>' +
              '<td class="num">' + it.complaints + '</td>' +
              '<td>' + (it.avg ? '<span class="grade ' + g.g + '">' + g.g + '</span>' : '—') + '</td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div></div>';

      const chartCard = '<div class="card" style="margin-bottom:16px"><div class="card-head"><div><h3>年度平均得分趋势</h3><div class="sub">全体供应商月均综合得分</div></div></div><div class="card-body">' + chart + '</div></div>';

      document.getElementById('perf-content').innerHTML = chartCard + table;
    }

    function openPerfForm(row, month, presetSupplier) {
      const isEdit = !!row;
      const supOptions = store.data.suppliers.map(function (s) {
        return '<option value="' + s.id + '" ' + ((row && row.supplierId === s.id) || presetSupplier === s.id ? 'selected' : '') + '>' + esc(s.name) + '</option>';
      }).join('');
      openModal({
        title: isEdit ? '编辑绩效数据' : '录入绩效数据',
        wide: true,
        submitText: '保存',
        body: '<div class="form-grid">' +
          '<div class="field"><label>供应商</label><select class="input" name="supplierId" ' + (isEdit ? 'disabled' : '') + '>' + supOptions + '</select></div>' +
          '<div class="field"><label>统计月份</label><input class="input" type="month" name="month" value="' + (row ? row.month : month) + '" ' + (isEdit ? 'disabled' : '') + ' required></div>' +
          '<div class="field"><label>来料合格率（%）</label><input class="input" type="number" step="0.1" min="0" max="100" name="passRate" value="' + (row ? row.passRate : 98) + '" required></div>' +
          '<div class="field"><label>过程 PPM</label><input class="input" type="number" min="0" step="10" name="ppm" value="' + (row ? row.ppm : 500) + '" required></div>' +
          '<div class="field"><label>异常平均响应（小时）</label><input class="input" type="number" min="0" step="0.5" name="responseHours" value="' + (row ? row.responseHours : 8) + '" required></div>' +
          '<div class="field"><label>8D 回复及时率（%）</label><input class="input" type="number" min="0" max="100" name="timeliness" value="' + (row ? row.timeliness : 95) + '" required></div>' +
          '<div class="field"><label>客户投诉次数</label><input class="input" type="number" min="0" step="1" name="complaints" value="' + (row ? row.complaints : 0) + '" required></div>' +
          '<div class="field"><label>备注</label><input class="input" name="note" value="' + esc(row ? row.note : '') + '" placeholder="选填"></div>' +
        '</div>' +
        '<div style="font-size:11.5px;color:var(--muted-2)">评分规则：合格率 ≥99% 满分；PPM ≤200 满分；响应 ≤4h 满分；及时率按比例计分；零客诉满分。</div>',
        onSubmit: async function (data, close) {
          if (isEdit) {
            await api('/api/performance/' + row.id, { method: 'PUT', body: data });
          } else {
            await api('/api/performance', { body: data });
          }
          close();
          await refresh();
          toast('绩效数据已保存');
        }
      });
    }
  }

  /* ================================================================
   * 系统设置
   * ================================================================ */

  function settingsPage() {
    const s = store.data.settings;
    const w = s.weights;

    const body =
      '<div class="grid grid-2" style="align-items:start">' +
        '<div class="card"><div class="card-head"><div><h3>基础配置</h3><div class="sub">企业信息与链接策略</div></div></div>' +
          '<div class="card-body">' +
            '<div class="field"><label>企业名称</label><input class="input" id="set-company" value="' + esc(s.companyName) + '"></div>' +
            '<div class="field"><label>临时链接有效期（天）</label><input class="input" type="number" min="1" max="30" id="set-days" value="' + s.linkDays + '"><div class="hint">供应商填报链接与口令到期后自动失效，管理员可随时重新生成。</div></div>' +
            '<div class="field"><label>修改管理员口令</label><input class="input" type="password" id="set-pwd" placeholder="留空则不修改"><div class="hint">默认口令 sqe123456，建议交付前修改。</div></div>' +
            '<button class="btn primary" id="save-basic">保存基础配置</button>' +
          '</div>' +
        '</div>' +
        '<div class="card"><div class="card-head"><div><h3>绩效评分权重</h3><div class="sub">各维度占比可自由调整，保存时自动归一至 100%</div></div></div>' +
          '<div class="card-body">' +
            DIM_DEFS.map(function (d) {
              return '<div style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:5px"><span>' + d.label + '</span><b id="wv-' + d.key + '" class="num">' + (w[d.key] || 0) + '%</b></div>' +
                '<input type="range" min="0" max="60" step="5" value="' + (w[d.key] || 0) + '" data-weight="' + d.key + '" style="width:100%;accent-color:#0f766e"></div>';
            }).join('') +
            '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin:4px 0 16px"><span style="color:var(--muted)">当前合计</span><b id="w-sum" class="num">' + DIM_DEFS.reduce(function (a, d) { return a + (w[d.key] || 0); }, 0) + '%</b></div>' +
            '<button class="btn primary" id="save-weights">保存权重配置</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="card" style="margin-top:16px"><div class="card-head"><div><h3>供应商档案</h3><div class="sub">绩效评分与异常登记的基础数据</div></div><button class="btn sm" id="add-sup">' + icon('plus') + '新增供应商</button></div>' +
        '<div class="table-wrap" style="margin-top:10px"><table class="data"><thead><tr><th>编码</th><th>供应商名称</th><th>品类</th><th>联系人</th><th>联系电话</th><th>状态</th><th style="text-align:right">操作</th></tr></thead><tbody>' +
          store.data.suppliers.map(function (sup) {
            return '<tr><td><span class="cell-mono">' + esc(sup.code) + '</span></td><td><span class="cell-main">' + esc(sup.name) + '</span></td><td>' + esc(sup.category) + '</td><td>' + esc(sup.contact || '—') + '</td><td>' + esc(sup.phone || '—') + '</td><td>' + pill(sup.status === 'active' ? '合作中' : '已停用', sup.status === 'active' ? 'green' : '') + '</td>' +
              '<td style="text-align:right;white-space:nowrap"><button class="btn sm" data-editsup="' + sup.id + '">编辑</button> <button class="btn sm danger" data-delsup="' + sup.id + '">删除</button></td></tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</div>';

    shell('settings', {
      kicker: 'SYSTEM SETTINGS',
      title: '系统设置',
      actions: ''
    }, body);

    document.getElementById('save-basic').onclick = async function () {
      try {
        const payload = {
          companyName: document.getElementById('set-company').value,
          linkDays: Number(document.getElementById('set-days').value)
        };
        const pwd = document.getElementById('set-pwd').value;
        if (pwd) payload.adminPassword = pwd;
        await api('/api/settings', { method: 'PUT', body: payload });
        document.getElementById('set-pwd').value = '';
        await refresh();
        toast('基础配置已保存');
      } catch (e) { toast(e.message, 'error'); }
    };

    const ranges = document.querySelectorAll('[data-weight]');
    function updateSum() {
      let sum = 0;
      ranges.forEach(function (r) {
        const v = Number(r.value);
        const key = r.getAttribute('data-weight');
        document.getElementById('wv-' + key).textContent = v + '%';
        sum += v;
      });
      document.getElementById('w-sum').textContent = sum + '%';
      document.getElementById('w-sum').style.color = sum === 100 ? 'var(--green)' : 'var(--amber)';
    }
    ranges.forEach(function (r) { r.oninput = updateSum; });
    updateSum();

    document.getElementById('save-weights').onclick = async function () {
      const raw = {};
      let sum = 0;
      ranges.forEach(function (r) {
        raw[r.getAttribute('data-weight')] = Number(r.value);
        sum += Number(r.value);
      });
      if (sum <= 0) return toast('权重合计不能为 0', 'error');
      const keys = Object.keys(raw);
      const normalized = {};
      let acc = 0;
      keys.forEach(function (k, i) {
        if (i === keys.length - 1) normalized[k] = Math.round((100 - acc) * 10) / 10;
        else {
          normalized[k] = Math.round((raw[k] / sum) * 1000) / 10;
          acc += normalized[k];
        }
      });
      try {
        await api('/api/settings', { method: 'PUT', body: { weights: normalized } });
        await refresh();
        toast('权重已保存并归一至 100%');
      } catch (e) { toast(e.message, 'error'); }
    };

    document.getElementById('add-sup').onclick = function () { openSupplierForm(null); };
    document.querySelectorAll('[data-editsup]').forEach(function (b) {
      b.onclick = function () { openSupplierForm(store.data.suppliers.find(function (s2) { return s2.id === b.getAttribute('data-editsup'); })); };
    });
    document.querySelectorAll('[data-delsup]').forEach(function (b) {
      b.onclick = async function () {
        const sup = store.data.suppliers.find(function (s2) { return s2.id === b.getAttribute('data-delsup'); });
        if (!confirm('确定删除供应商「' + sup.name + '」？其历史异常与绩效数据将保留但不再显示关联名称。')) return;
        await api('/api/suppliers/' + sup.id, { method: 'DELETE' });
        await refresh();
        toast('供应商已删除');
      };
    });
  }

  function openSupplierForm(sup) {
    openModal({
      title: sup ? '编辑供应商' : '新增供应商',
      submitText: '保存',
      body: '<div class="form-grid">' +
        '<div class="field"><label>供应商编码</label><input class="input" name="code" value="' + esc(sup ? sup.code : '') + '" placeholder="SUP-007"></div>' +
        '<div class="field"><label>供应商名称 *</label><input class="input" name="name" required value="' + esc(sup ? sup.name : '') + '"></div>' +
        '<div class="field"><label>供货品类</label><input class="input" name="category" value="' + esc(sup ? sup.category : '') + '" placeholder="电子元件 / 结构件"></div>' +
        '<div class="field"><label>联系人</label><input class="input" name="contact" value="' + esc(sup ? sup.contact : '') + '"></div>' +
        '<div class="field"><label>联系电话</label><input class="input" name="phone" value="' + esc(sup ? sup.phone : '') + '"></div>' +
        '<div class="field"><label>合作状态</label><select class="input" name="status"><option value="active" ' + (!sup || sup.status === 'active' ? 'selected' : '') + '>合作中</option><option value="inactive" ' + (sup && sup.status === 'inactive' ? 'selected' : '') + '>已停用</option></select></div>' +
      '</div>',
      onSubmit: async function (data, close) {
        if (sup) await api('/api/suppliers/' + sup.id, { method: 'PUT', body: data });
        else await api('/api/suppliers', { body: data });
        close();
        await refresh();
        toast('供应商已保存');
      }
    });
  }

  /* ================================================================
   * 供应商门户（临时链接 + 口令）
   * ================================================================ */

  function portalTop(company, right) {
    return '<div class="portal-top">' +
      '<div class="brand"><div class="brand-mark">' + icon('pulse') + '</div><div><div class="brand-name">' + esc(company || 'SQE 质量中枢') + '</div><div class="brand-sub">8D Report Portal</div></div></div>' +
      '<div style="display:flex;gap:9px;align-items:center">' + (right || '') + '</div>' +
    '</div>';
  }

  function portalError(title, desc, iconName) {
    document.getElementById('app').innerHTML =
      '<div class="gate-wrap"><div class="card gate" style="text-align:center">' +
        '<div class="ico" style="margin:0 auto 16px">' + icon(iconName || 'alert') + '</div>' +
        '<h2>' + esc(title) + '</h2><p>' + esc(desc || '') + '</p>' +
        '<div style="margin-top:18px;font-size:11.5px;color:var(--muted-2)">如需协助，请联系对接的 SQE 工程师</div>' +
      '</div></div>';
  }

  function renderGate(token, meta) {
    const rm = meta.expiry ? remainText(meta.expiry) : null;
    document.getElementById('app').innerHTML =
      '<div class="gate-wrap"><div class="card gate">' +
        '<div class="ico">' + icon('shield') + '</div>' +
        '<h2>8D 报告在线填报</h2>' +
        '<p>请输入 SQE 提供的访问口令以继续</p>' +
        '<div class="gate-meta">' +
          '<div class="row"><span>异常编号</span><b>' + esc(meta.exception ? meta.exception.no : '') + '</b></div>' +
          '<div class="row"><span>异常主题</span><b style="max-width:220px;text-align:right">' + esc(meta.exception ? meta.exception.title : '') + '</b></div>' +
          '<div class="row"><span>供应商</span><b>' + esc(meta.supplier ? meta.supplier.name : '') + '</b></div>' +
          (rm ? '<div class="row"><span>链接状态</span><b style="color:' + (rm.state === 'warn' ? 'var(--amber)' : 'var(--brand)') + '">' + fmtDate(meta.expiry) + ' · ' + rm.text + '</b></div>' : '') +
        '</div>' +
        '<form id="gate-form">' +
          '<input class="input" name="passcode" inputmode="numeric" maxlength="6" placeholder="6 位访问口令" autocomplete="one-time-code" required>' +
          '<div id="gate-err" style="color:var(--red);font-size:12.5px;margin-top:10px;display:none"></div>' +
          '<button class="btn primary" type="submit" style="width:100%;height:44px;margin-top:14px">验证并进入填报</button>' +
        '</form>' +
        '<div style="margin-top:14px;font-size:11.5px;color:var(--muted-2);text-align:center">链接与口令有效期 7 天，到期后自动失效</div>' +
      '</div></div>';

    document.getElementById('gate-form').onsubmit = async function (e) {
      e.preventDefault();
      const errEl = document.getElementById('gate-err');
      errEl.style.display = 'none';
      const passcode = e.target.passcode.value.trim();
      try {
        const r = await fetch('/api/public/report/' + encodeURIComponent(token) + '/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode: passcode })
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || '验证失败');
        sessionStorage.setItem('sqe:rs:' + token, data.session);
        await supplierPortal(token);
      } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
      }
    };
  }

  function renderExpired(data) {
    document.getElementById('app').innerHTML =
      '<div class="gate-wrap"><div class="card gate" style="text-align:center">' +
        '<div class="ico" style="margin:0 auto 16px;background:var(--red-soft);color:var(--red)">' + icon('clock') + '</div>' +
        '<h2>链接已过期</h2>' +
        '<p>' + esc((data && data.error) || '该临时链接已超过有效期，无法继续访问。') + '</p>' +
        (data && data.exception ? '<div class="gate-meta" style="text-align:left"><div class="row"><span>异常编号</span><b>' + esc(data.exception.no) + '</b></div><div class="row"><span>异常主题</span><b style="max-width:220px;text-align:right">' + esc(data.exception.title || '') + '</b></div></div>' : '') +
        '<div style="margin-top:16px;font-size:12px;color:var(--muted)">请联系 SQE 管理员重新生成填报链接与口令。</div>' +
      '</div></div>';
  }

  async function supplierPortal(token) {
    const sid = sessionStorage.getItem('sqe:rs:' + token);
    const headers = {};
    if (sid) headers['x-report-session'] = sid;
    let res, data;
    try {
      res = await fetch('/api/public/report/' + encodeURIComponent(token), { headers: headers });
      data = await res.json();
    } catch (e) {
      return portalError('网络异常', '暂时无法连接服务器，请稍后重试', 'alert');
    }
    if (res.status === 410) return renderExpired(data);
    if (res.status === 401 && data.needPasscode) return renderGate(token, data);
    if (res.status === 404) return portalError('链接不存在', data.error || '该链接无效或已被重置', 'link');
    if (!res.ok) return portalError('无法打开报告', data.error || '', 'alert');
    renderSupplierEditor(token, data);
  }

  function renderSupplierEditor(token, data) {
    const sections = SECTION_DEFS.map(function (def) {
      return '<div class="card section-card"><div class="sec-head"><span class="sec-code">' + def.code + '</span><div><div class="sec-title">' + def.title + '</div></div><div class="sec-hint">' + def.hint + '</div><span class="sec-todo" id="sec-dot-' + def.key + '"></span></div><div class="rte-host" data-sec="' + def.key + '"></div></div>';
    }).join('');
    const rm = remainText(data.expiry);
    const submitted = data.report.status === 'submitted';

    document.getElementById('app').innerHTML =
      '<div class="portal">' +
        portalTop(data.company, '<span style="font-size:12px;color:#9fb6b9">供应商在线填报</span>') +
        '<div class="portal-main">' +
          '<div class="public-head"><div><div class="kicker" style="color:var(--muted-2)">8D PROBLEM SOLVING REPORT</div><h1>' + esc(data.exception.no) + ' · ' + esc(data.exception.title) + '</h1></div>' +
            '<div style="display:flex;gap:8px;align-items:center">' + pill(submitted ? '已提交' : '待提交', submitted ? 'green' : 'amber') + '</div></div>' +
          '<div class="card public-meta">' +
            '<span>供应商 <b>' + esc(data.supplier.name) + '</b></span>' +
            '<span>分类 <b>' + esc(data.exception.category) + '</b></span>' +
            '<span>严重度 <b>' + esc(data.exception.severity) + '</b></span>' +
            '<span>批次 <b>' + esc(data.exception.batchNo || '—') + '</b></span>' +
            '<span>不良数量 <b>' + data.exception.defectQty + ' pcs</b></span>' +
            '<span>链接有效期至 <b>' + fmtDate(data.expiry) + '</b></span>' +
          '</div>' +
          '<div class="notice ' + (rm.state === 'warn' ? '' : 'info') + '">' + icon('clock') + '<span>' + rm.text + '，到期后链接与口令将自动失效。请及时完成 8D 报告并提交。</span></div>' +
          (submitted ? '<div class="notice green">' + icon('check') + '<span>报告已于 ' + fmtDate(data.report.submittedAt || data.report.updatedAt) + ' 提交。如需修正，可继续编辑并再次提交。</span></div>' : '') +
          '<div class="card" style="padding:18px 20px;margin-bottom:16px"><div class="form-grid" style="margin-bottom:0">' +
            '<div class="field" style="margin-bottom:10px"><label>8D 组长</label><input class="input" id="p-champion" value="' + esc(data.report.meta.champion || '') + '" placeholder="供应商质量负责人"></div>' +
            '<div class="field" style="margin-bottom:10px"><label>小组成员</label><input class="input" id="p-team" value="' + esc(data.report.meta.team || '') + '" placeholder="工艺 / 品质 / 生产"></div>' +
            '<div class="field" style="margin-bottom:0"><label>目标完成日期</label><input class="input" type="date" id="p-target" value="' + esc(data.report.meta.targetDate || '') + '"></div>' +
            '<div class="field" style="margin-bottom:0"><label>供应商代表</label><input class="input" id="p-rep" value="' + esc(data.report.meta.supplierRep || '') + '" placeholder="签署人姓名"></div>' +
          '</div></div>' +
          sections +
          '<div style="position:sticky;bottom:16px;margin-top:20px" class="card"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;flex-wrap:wrap">' +
            '<div style="font-size:12px;color:var(--muted)"><span id="p-status">内容编辑中</span> · 支持粘贴图片 / 视频 / 表格</div>' +
            '<div style="display:flex;gap:9px"><button class="btn" id="p-save">保存草稿</button><button class="btn primary" id="p-submit">' + icon('send') + '提交 8D 报告</button></div>' +
          '</div></div>' +
        '</div>' +
      '</div>';

    const editors = [];
    document.querySelectorAll('[data-sec]').forEach(function (host) {
      const key = host.getAttribute('data-sec');
      const def = SECTION_DEFS.find(function (d) { return d.key === key; });
      const ed = RichEditor.create(host, {
        value: data.report.sections[key] || '',
        placeholder: '填写 ' + def.code + ' ' + def.title + ' …',
        onChange: function () {
          const dot = document.getElementById('sec-dot-' + key);
          if (dot) dot.className = ed.isEmpty() ? 'sec-todo' : 'sec-done';
          const st = document.getElementById('p-status');
          if (st) st.textContent = '有未保存的修改';
        }
      });
      editors.push(ed);
      const dot = document.getElementById('sec-dot-' + key);
      if (dot) dot.className = ed.isEmpty() ? 'sec-todo' : 'sec-done';
    });

    function collect() {
      const secs = {};
      SECTION_DEFS.forEach(function (def, i) { secs[def.key] = editors[i].getHTML(); });
      return {
        sections: secs,
        meta: {
          champion: document.getElementById('p-champion').value,
          team: document.getElementById('p-team').value,
          targetDate: document.getElementById('p-target').value,
          supplierRep: document.getElementById('p-rep').value
        }
      };
    }

    async function save() {
      const payload = collect();
      const r = await fetch('/api/public/report/' + encodeURIComponent(token), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-report-session': sessionStorage.getItem('sqe:rs:' + token) || '' },
        body: JSON.stringify(payload)
      });
      const res = await r.json();
      if (!r.ok) throw new Error(res.error || '保存失败');
      const st = document.getElementById('p-status');
      if (st) st.textContent = '草稿已保存 ' + fmtDate(new Date().toISOString());
    }

    document.getElementById('p-save').onclick = async function () {
      try { await save(); toast('草稿已保存'); } catch (e) { toast(e.message, 'error'); }
    };

    document.getElementById('p-submit').onclick = async function () {
      if (!confirm('提交后报告将进入 SQE 审核，确定提交吗？')) return;
      try {
        const payload = collect();
        const r = await fetch('/api/public/report/' + encodeURIComponent(token) + '/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-report-session': sessionStorage.getItem('sqe:rs:' + token) || '' },
          body: JSON.stringify(payload)
        });
        const res = await r.json();
        if (!r.ok) throw new Error(res.error || '提交失败');
        await supplierPortal(token);
        toast('8D 报告已提交，感谢配合');
      } catch (e) { toast(e.message, 'error'); }
    };
  }

  /* ================================================================
   * 独立报告阅读页
   * ================================================================ */

  async function publicReportView(token) {
    let res, data;
    try {
      res = await fetch('/api/public/report/' + encodeURIComponent(token));
      data = await res.json();
    } catch (e) {
      return portalError('网络异常', '暂时无法加载报告', 'alert');
    }
    if (!res.ok) return portalError('报告不可访问', data.error || '', 'link');
    renderPublicReport(data, token);
  }

  function renderPublicReport(payload, token) {
    const r = payload.report;
    const exc = payload.exception;
    const sup = payload.supplier;
    const expired = payload.expiry && new Date(payload.expiry).getTime() < Date.now();
    const sections = SECTION_DEFS.map(function (def) {
      const html = r.sections[def.key] || '';
      return '<div class="section-view"><div class="sec-head"><span class="sec-code">' + def.code + '</span><h3>' + def.title + '</h3></div>' +
        (html ? '<div class="readonly-body">' + html + '</div>' : '<div class="section-empty">该环节暂无内容</div>') +
      '</div>';
    }).join('');

    document.getElementById('app').innerHTML =
      '<div class="portal">' +
        portalTop(payload.company,
          '<button class="btn sm primary" id="pub-edit">' + icon('edit') + '编辑 8D 报告</button>' +
          '<button class="btn sm" id="pub-print">' + icon('print') + '导出 PDF</button>') +
        '<div class="portal-main" style="max-width:960px">' +
          '<div class="card report-cover">' +
            '<div class="rno">' + esc(r.no) + '</div>' +
            '<h1>' + esc(exc.title) + '</h1>' +
            '<div class="cover-grid">' +
              '<div><div class="k">供应商</div><div class="v">' + esc(sup.name) + '（' + esc(sup.code || '') + '）</div></div>' +
              '<div><div class="k">异常编号</div><div class="v">' + esc(exc.no) + '</div></div>' +
              '<div><div class="k">异常分类</div><div class="v">' + esc(exc.category) + ' · ' + esc(exc.severity) + '</div></div>' +
              '<div><div class="k">批次号</div><div class="v">' + esc(exc.batchNo || '—') + '</div></div>' +
              '<div><div class="k">8D 组长</div><div class="v">' + esc(r.meta.champion || '—') + '</div></div>' +
              '<div><div class="k">提交时间</div><div class="v">' + fmtDate(r.submittedAt || r.updatedAt) + '</div></div>' +
            '</div>' +
          '</div>' +
          (payload.notice ? '<div class="notice">' + icon('alert') + '<span>' + esc(payload.notice) + '</span></div>' : '') +
          (expired
            ? '<div class="notice">' + icon('clock') + '<span>该报告的临时填报链接已过期，当前为只读查看。如需继续编制，请联系 SQE 重新生成链接与口令。</span></div>'
            : '<div class="notice info">' + icon('shield') + '<span>需要编制或修改 8D 报告？点击右上角「编辑 8D 报告」，输入 SQE 提供的 6 位口令即可进入在线编辑。</span></div>') +
          '<div class="card">' + sections + '</div>' +
          '<div style="text-align:center;font-size:11.5px;color:var(--muted-2);margin-top:18px">本报告由 ' + esc(payload.company) + ' SQE 团队与供应商共同确认</div>' +
        '</div>' +
      '</div>';

    document.getElementById('pub-print').onclick = function () { printPayload(payload); };
    document.getElementById('pub-edit').onclick = function () { openEditUnlock(token, payload.expiry); };
  }

  function openEditUnlock(token, expiry) {
    if (expiry && new Date(expiry).getTime() < Date.now()) {
      toast('填报链接已过期，请联系 SQE 重新生成', 'error');
      return;
    }
    openModal({
      title: '进入 8D 报告编辑',
      submitText: '验证并进入编辑',
      body:
        '<div class="notice info" style="margin-bottom:14px">' + icon('shield') + '<span>请输入 SQE 提供的 6 位访问口令。验证通过后将进入在线编辑模式，可直接保存草稿并提交 8D 报告。</span></div>' +
        '<div class="field"><label>访问口令</label><input class="input" name="passcode" inputmode="numeric" maxlength="6" placeholder="6 位数字口令" required style="letter-spacing:.35em;text-align:center;font-size:18px"></div>' +
        '<div class="hint" style="font-size:11.5px;color:var(--muted-2)">报告链接与口令有效期至 ' + fmtDate(expiry) + '，到期后自动失效。</div>',
      onSubmit: async function (data, close) {
        const res = await fetch('/api/public/report/' + encodeURIComponent(token) + '/unlock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode: String(data.passcode || '').trim() })
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || '验证失败');
        sessionStorage.setItem('sqe:rs:' + d.editToken, d.session);
        close();
        location.href = '/s/' + d.editToken;
      }
    });
  }

  /* ================================================================
   * PDF 排版导出
   * ================================================================ */

  function printPayload(payload) {
    const w = window.open('', '_blank');
    if (!w) {
      toast('浏览器拦截了弹出窗口，请允许弹窗后重试', 'error');
      return;
    }
    w.document.open();
    w.document.write(buildPrintDoc(payload));
    w.document.close();
    w.focus();
    setTimeout(function () { w.print(); }, 450);
  }

  function buildPrintDoc(payload) {
    const r = payload.report;
    const exc = payload.exception || {};
    const sup = payload.supplier || {};
    const company = payload.company || '';
    const sections = SECTION_DEFS.map(function (def) {
      const html = r.sections[def.key] || '';
      return '<section class="ps"><div class="ps-head"><span class="ps-code">' + def.code + '</span><span class="ps-title">' + def.title + '</span></div>' +
        '<div class="ps-body">' + (html || '<p class="muted">—</p>') + '</div></section>';
    }).join('');

    return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
      '<title>' + esc(r.no + ' ' + (exc.title || '8D 报告')) + '</title>' +
      '<style>' +
        '@page { size: A4; margin: 14mm 13mm 14mm; }' +
        '* { box-sizing: border-box; }' +
        'body { margin:0; font-family: "PingFang SC","Microsoft YaHei","Noto Sans SC",-apple-system,sans-serif; color:#16222f; font-size:10.5pt; line-height:1.7; }' +
        '.cover { border-bottom: 2.5pt solid #0f766e; padding-bottom: 12pt; margin-bottom: 14pt; position: relative; }' +
        '.brandline { display:flex; align-items:center; justify-content:space-between; font-size:8.5pt; color:#5b6b7a; letter-spacing:.08em; text-transform:uppercase; }' +
        '.brandline b { color:#0f766e; font-size:11pt; letter-spacing:.02em; }' +
        '.doc-title { font-size: 22pt; font-weight: 700; margin: 16pt 0 4pt; letter-spacing: .02em; }' +
        '.doc-sub { font-size: 12pt; color:#485a6a; margin-bottom: 12pt; }' +
        '.meta { display:grid; grid-template-columns: 1fr 1fr 1fr; gap: 7pt 14pt; padding: 10pt 12pt; background:#f5f8f8; border:1px solid #e1e9e8; border-radius: 4pt; }' +
        '.meta .k { font-size: 7.5pt; color:#7b8b9a; letter-spacing:.06em; }' +
        '.meta .v { font-size: 9.8pt; font-weight:600; margin-top:1pt; word-break: break-all; }' +
        '.status { position:absolute; right:0; top:2pt; font-size:8pt; padding:2pt 8pt; border:1px solid #0f766e; color:#0f766e; border-radius:20pt; }' +
        '.ps { margin-bottom: 11pt; break-inside: auto; }' +
        '.ps-head { display:flex; align-items:center; gap:7pt; background:#0f766e; color:#fff; padding:5pt 9pt; border-radius:3pt 3pt 0 0; break-after:avoid; }' +
        '.ps-code { font-size:9pt; font-weight:700; background:rgba(255,255,255,.18); padding:1pt 6pt; border-radius:2pt; }' +
        '.ps-title { font-size:10.5pt; font-weight:600; }' +
        '.ps-body { border:1px solid #dbe5e4; border-top:none; padding:8pt 10pt; border-radius:0 0 3pt 3pt; }' +
        '.ps-body p { margin: 0 0 5pt; }' +
        '.ps-body ul, .ps-body ol { margin: 4pt 0 6pt; padding-left: 16pt; }' +
        '.ps-body table { width:100%; border-collapse: collapse; margin: 4pt 0 7pt; font-size:9.3pt; }' +
        '.ps-body th, .ps-body td { border:1px solid #cdd9d8; padding:4pt 6pt; text-align:left; vertical-align:top; }' +
        '.ps-body th { background:#eef5f4; font-weight:600; }' +
        '.ps-body img { max-width:100%; max-height: 110mm; object-fit: contain; display:block; margin:4pt 0; }' +
        '.ps-body video, .ps-body iframe { width:100%; height: 70mm; border:none; }' +
        '.ps-body h2 { font-size:12pt; margin:6pt 0 3pt; } .ps-body h3 { font-size:11pt; margin:5pt 0 3pt; }' +
        '.muted { color:#9aa8b5; }' +
        '.sign { margin-top: 18pt; display:grid; grid-template-columns: 1fr 1fr 1fr; gap: 14pt; }' +
        '.sign .box { border-top: 1px solid #9fb0be; padding-top: 5pt; font-size: 8.5pt; color:#5b6b7a; }' +
        '.sign .box b { display:block; color:#16222f; font-size: 9.5pt; margin-bottom: 14pt; }' +
        '.foot { margin-top: 16pt; padding-top: 6pt; border-top: 1px solid #e1e9e8; display:flex; justify-content:space-between; font-size: 8pt; color:#8a99a8; }' +
        'table { page-break-inside: auto; } tr { page-break-inside: avoid; }' +
        'img { page-break-inside: avoid; }' +
        '@media print { .no-print { display:none !important; } }' +
      '</style></head><body>' +
        '<div class="no-print" style="background:#0f766e;color:#fff;font-size:9pt;padding:6pt 12pt;text-align:center;font-family:sans-serif">导出提示：在打印对话框中选择「另存为 PDF」即可生成排版优化后的 PDF 文件</div>' +
        '<div class="cover" style="margin-top:14pt">' +
          '<div class="limit" style="font-size:8pt;color:#7b8b9a;margin-bottom:6pt">受控文件 · 仅限客户与供应商质量沟通使用</div>' +
          '<div class="brandline"><b>' + esc(company || 'SQE 质量中枢') + '</b><span>Supplier Quality Engineering</span></div>' +
          '<div class="doc-title">8D 问题解决报告</div>' +
          '<div class="doc-sub">' + esc(r.no) + '　|　' + esc(exc.title || '') + '</div>' +
          '<div class="status">' + (r.status === 'submitted' ? '已提交' : '编辑中') + '</div>' +
          '<div class="meta">' +
            printMeta('供应商', sup.name) + printMeta('异常编号', exc.no) +
            printMeta('异常分类', (exc.category || '') + ' · ' + (exc.severity || '')) +
            printMeta('产品批次', exc.batchNo || '—') + printMeta('不良数量', (exc.defectQty || 0) + ' pcs') +
            printMeta('检出日期', fmtDate(exc.foundAt, false)) +
            printMeta('8D 组长', r.meta.champion || '—') + printMeta('小组成员', r.meta.team || '—') +
            printMeta('提交时间', fmtDate(r.submittedAt || r.updatedAt)) +
          '</div>' +
        '</div>' +
        sections +
        '<div class="sign">' +
          '<div class="box"><b>供应商代表：' + esc(r.meta.supplierRep || r.meta.champion || '') + '</b>签字 / 日期</div>' +
          '<div class="box"><b>SQE 工程师：' + esc(exc.owner || '') + '</b>审核 / 日期</div>' +
          '<div class="box"><b>质量经理：</b>批准 / 日期</div>' +
        '</div>' +
        '<div class="foot"><span>' + esc(company || '') + ' · 供应商质量管理</span><span>导出时间：' + fmtDate(new Date().toISOString()) + '</span></div>' +
      '</body></html>';
  }

  function printMeta(k, v) {
    return '<div><div class="k">' + esc(k) + '</div><div class="v">' + esc(v || '—') + '</div></div>';
  }

  /* ================================================================
   * 启动
   * ================================================================ */

  function boot() {
    const p = location.pathname;
    if (p.indexOf('/s/') === 0) {
      const token = decodeURIComponent(p.slice(3).replace(/\/$/, ''));
      supplierPortal(token);
      return;
    }
    if (p.indexOf('/r/') === 0) {
      const token = decodeURIComponent(p.slice(3).replace(/\/$/, ''));
      publicReportView(token);
      return;
    }

    if (!store.token) return renderLogin();

    loadState()
      .then(function () {
        if (!location.hash) location.hash = '#/dashboard';
        router();
      })
      .catch(function () {
        renderLogin();
      });
  }

  window.addEventListener('hashchange', function () {
    router();
  });

  document.addEventListener('DOMContentLoaded', boot);
})();

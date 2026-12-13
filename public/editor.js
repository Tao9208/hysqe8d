/* 富文本编辑器：支持图片粘贴、视频、表格、基础排版 */
(function () {
  'use strict';

  function escapeAttr(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function sanitizePaste(html) {
    return String(html || '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '');
  }

  function compressImage(file, cb) {
    const reader = new FileReader();
    reader.onload = function (e) {
      const dataUrl = e.target.result;
      if (!/^data:image\//.test(dataUrl) || dataUrl.length < 60000) return cb(dataUrl);
      const img = new Image();
      img.onload = function () {
        const max = 1280;
        let w = img.width;
        let h = img.height;
        if (w > max) {
          h = Math.round((h * max) / w);
          w = max;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        try {
          cb(canvas.toDataURL('image/jpeg', 0.82));
        } catch (err) {
          cb(dataUrl);
        }
      };
      img.onerror = function () { cb(dataUrl); };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  function videoHtml(url) {
    const u = String(url || '').trim();
    if (!u) return '';
    let yt = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
    if (yt) {
      return '<div class="rte-media"><iframe src="https://www.youtube.com/embed/' + yt[1] + '" allowfullscreen></iframe></div>';
    }
    let bv = u.match(/bilibili\.com\/video\/(BV[\w]+)/);
    if (bv) {
      return '<div class="rte-media"><iframe src="//player.bilibili.com/player.html?bvid=' + bv[1] + '&autoplay=0" allowfullscreen></iframe></div>';
    }
    if (/\.(mp4|webm|ogg)(\?|$)/i.test(u)) {
      return '<div class="rte-media"><video controls src="' + escapeAttr(u) + '"></video></div>';
    }
    return '<div class="rte-media"><iframe src="' + escapeAttr(u) + '" allowfullscreen></iframe></div>';
  }

  function toolbarHtml() {
    return [
      '<div class="rte-toolbar">',
      '<select class="rte-select" data-role="block" title="段落样式">',
      '<option value="p">正文</option><option value="h2">一级标题</option><option value="h3">二级标题</option>',
      '</select>',
      '<span class="rte-sep"></span>',
      '<button type="button" data-cmd="bold" title="加粗"><b>B</b></button>',
      '<button type="button" data-cmd="italic" title="斜体"><i>I</i></button>',
      '<button type="button" data-cmd="underline" title="下划线"><u>U</u></button>',
      '<button type="button" data-cmd="strikeThrough" title="删除线"><s>S</s></button>',
      '<span class="rte-sep"></span>',
      '<button type="button" data-cmd="insertUnorderedList" title="无序列表">• 列表</button>',
      '<button type="button" data-cmd="insertOrderedList" title="有序列表">1. 列表</button>',
      '<span class="rte-sep"></span>',
      '<button type="button" data-cmd="justifyLeft" title="左对齐">左</button>',
      '<button type="button" data-cmd="justifyCenter" title="居中">中</button>',
      '<button type="button" data-cmd="justifyRight" title="右对齐">右</button>',
      '<span class="rte-sep"></span>',
      '<button type="button" data-act="table" title="插入或编辑表格">▦ 表格</button>',
      '<button type="button" data-act="image" title="插入图片">▣ 图片</button>',
      '<button type="button" data-act="video" title="插入视频">▶ 视频</button>',
      '<button type="button" data-act="link" title="插入链接">🔗 链接</button>',
      '<span class="rte-sep"></span>',
      '<button type="button" data-act="clear" title="清除格式">清除格式</button>',
      '</div>'
    ].join('');
  }

  function create(host, opts) {
    opts = opts || {};
    host.classList.add('rte');
    host.innerHTML =
      toolbarHtml() +
      '<div class="rte-body" contenteditable="true" data-placeholder="' + escapeAttr(opts.placeholder || '') + '"></div>' +
      '<input type="file" accept="image/*" class="rte-file" hidden>';

    const body = host.querySelector('.rte-body');
    const fileInput = host.querySelector('.rte-file');
    const toolbar = host.querySelector('.rte-toolbar');
    body.innerHTML = opts.value || '';

    let notify = opts.onChange || function () {};
    let timer = null;
    function changed() {
      clearTimeout(timer);
      timer = setTimeout(function () { notify(body.innerHTML); }, 260);
    }

    function insertHtml(html) {
      body.focus();
      document.execCommand('insertHTML', false, html);
      changed();
    }

    /* ---------- 表格：自定义行列 + 单元格编辑 ---------- */
    let tablePop = null;
    let savedRange = null;
    let lastCell = null;

    function closestCell(node) {
      let el = node && node.nodeType === 3 ? node.parentElement : node;
      while (el && el !== body) {
        if (el.tagName === 'TD' || el.tagName === 'TH') return el;
        el = el.parentElement;
      }
      return null;
    }

    function saveSelection() {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return null;
      const r = sel.getRangeAt(0);
      if (!body.contains(r.commonAncestorContainer)) return null;
      return r.cloneRange();
    }

    function restoreSelection() {
      if (!savedRange) return;
      try {
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(savedRange);
        body.focus();
      } catch (e) { /* ignore */ }
    }

    function placeCaret(el) {
      if (!el) return;
      const r = document.createRange();
      r.selectNodeContents(el);
      r.collapse(true);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      body.focus();
      savedRange = r.cloneRange();
    }

    function closeTablePop() {
      if (!tablePop) return;
      tablePop.remove();
      tablePop = null;
      document.removeEventListener('mousedown', onDocDown, true);
      document.removeEventListener('keydown', onDocKey, true);
    }

    function onDocDown(e) {
      if (!tablePop) return;
      if (tablePop.contains(e.target)) return;
      const tableBtn = e.target.closest && e.target.closest('[data-act="table"]');
      if (tableBtn && host.contains(tableBtn)) return;
      closeTablePop();
    }

    function onDocKey(e) {
      if (e.key === 'Escape') closeTablePop();
    }

    function buildTable(rows, cols, withHeader) {
      const colCount = Math.max(1, Math.min(12, cols));
      const rowCount = Math.max(1, Math.min(30, rows));
      let html = '<table class="rte-table">';
      let bodyRows = rowCount;
      if (withHeader) {
        html += '<thead><tr>';
        for (let c = 0; c < colCount; c++) html += '<th><br></th>';
        html += '</tr></thead>';
        bodyRows = Math.max(0, rowCount - 1);
      }
      html += '<tbody>';
      for (let r = 0; r < bodyRows; r++) {
        html += '<tr>';
        for (let c = 0; c < colCount; c++) html += '<td><br></td>';
        html += '</tr>';
      }
      html += '</tbody></table><p><br></p>';
      return html;
    }

    function makeCell(isHead) {
      const cell = document.createElement(isHead ? 'th' : 'td');
      cell.innerHTML = '<br>';
      return cell;
    }

    function tableAction(act) {
      const cell = (savedRange && closestCell(savedRange.startContainer)) || (lastCell && body.contains(lastCell) ? lastCell : null);
      if (!cell) return;
      const table = cell.closest('table');
      if (!table) return;
      const row = cell.parentElement;
      const rows = Array.prototype.slice.call(table.querySelectorAll('tr'));
      const cellIndex = Array.prototype.indexOf.call(row.children, cell);
      const rowIndex = rows.indexOf(row);

      if (act === 'row-above' || act === 'row-below') {
        const isHead = row.parentElement.tagName === 'THEAD';
        const newRow = document.createElement('tr');
        for (let i = 0; i < row.children.length; i++) newRow.appendChild(makeCell(isHead));
        row.parentElement.insertBefore(newRow, act === 'row-above' ? row : row.nextSibling);
        placeCaret(newRow.children[Math.min(cellIndex, newRow.children.length - 1)]);
      } else if (act === 'col-left' || act === 'col-right') {
        rows.forEach(function (tr) {
          const isHead = tr.parentElement.tagName === 'THEAD';
          const ref = tr.children[cellIndex];
          if (!ref) {
            tr.appendChild(makeCell(isHead));
            return;
          }
          tr.insertBefore(makeCell(isHead), act === 'col-left' ? ref : ref.nextSibling);
        });
        const current = rows[Math.max(0, rowIndex)];
        if (current) placeCaret(current.children[Math.max(0, act === 'col-left' ? cellIndex : cellIndex + 1)]);
      } else if (act === 'row-delete') {
        row.remove();
        const first = table.querySelector('tr');
        if (!first) table.remove();
        else placeCaret(first.children[0]);
      } else if (act === 'col-delete') {
        rows.forEach(function (tr) {
          const c = tr.children[cellIndex];
          if (c) c.remove();
        });
        const remains = table.querySelector('td,th');
        if (!remains) table.remove();
        else placeCaret(remains);
      } else if (act === 'table-delete') {
        table.remove();
        lastCell = null;
        body.focus();
      }
      if (savedRange) lastCell = closestCell(savedRange.startContainer) || lastCell;
      changed();
    }

    function openTablePop(anchor) {
      if (tablePop) {
        closeTablePop();
        return;
      }
      savedRange = saveSelection();
      let cell = savedRange ? closestCell(savedRange.startContainer) : null;
      if (!cell && lastCell && body.contains(lastCell)) cell = lastCell;
      if (cell) lastCell = cell;

      tablePop = document.createElement('div');
      tablePop.className = 'rte-pop';
      tablePop.innerHTML =
        '<div class="rte-pop-sec">' +
          '<div class="rte-pop-label">插入表格</div>' +
          '<div class="rte-pop-inline">' +
            '<label>行 <input type="number" min="1" max="30" value="3" data-rows></label>' +
            '<label>列 <input type="number" min="1" max="12" value="3" data-cols></label>' +
            '<button type="button" class="rte-pop-btn primary" data-insert>插入</button>' +
          '</div>' +
          '<label class="rte-pop-check"><input type="checkbox" data-header checked> 首行为表头</label>' +
        '</div>' +
        '<div class="rte-pop-sec ' + (cell ? '' : 'disabled') + '" data-cell-sec>' +
          '<div class="rte-pop-label">编辑表格 <span class="rte-pop-hint">' + (cell ? '第 ' + (cell.parentElement.rowIndex + 1) + ' 行 · 第 ' + (cell.cellIndex + 1) + ' 列' : '光标需位于表格单元格内') + '</span></div>' +
          '<div class="rte-pop-grid">' +
            '<button type="button" data-tact="row-above">上方插行</button>' +
            '<button type="button" data-tact="row-below">下方插行</button>' +
            '<button type="button" data-tact="col-left">左侧插列</button>' +
            '<button type="button" data-tact="col-right">右侧插列</button>' +
            '<button type="button" data-tact="row-delete" class="danger">删除当前行</button>' +
            '<button type="button" data-tact="col-delete" class="danger">删除当前列</button>' +
            '<button type="button" data-tact="table-delete" class="danger">删除表格</button>' +
          '</div>' +
        '</div>';

      document.body.appendChild(tablePop);

      const rect = anchor.getBoundingClientRect();
      const width = 306;
      let left = rect.left;
      if (left + width > window.innerWidth - 12) left = window.innerWidth - width - 12;
      tablePop.style.left = Math.max(12, left) + 'px';
      let top = rect.bottom + 8;
      const height = tablePop.offsetHeight;
      if (top + height > window.innerHeight - 10) top = Math.max(10, rect.top - height - 8);
      tablePop.style.top = top + 'px';

      tablePop.addEventListener('mousedown', function (e) {
        if (e.target.closest('button')) e.preventDefault();
      });

      tablePop.querySelector('[data-insert]').onclick = function () {
        const rows = Math.max(1, Math.min(30, Number(tablePop.querySelector('[data-rows]').value) || 3));
        const cols = Math.max(1, Math.min(12, Number(tablePop.querySelector('[data-cols]').value) || 3));
        const withHeader = tablePop.querySelector('[data-header]').checked;
        const html = buildTable(rows, cols, withHeader);
        restoreSelection();
        insertHtml(html);
        closeTablePop();
      };

      tablePop.querySelectorAll('[data-tact]').forEach(function (b) {
        b.onclick = function () {
          if (!cell) {
            const hint = tablePop && tablePop.querySelector('.rte-pop-hint');
            if (hint) hint.textContent = '请先将光标置于表格单元格内';
            return;
          }
          tableAction(b.getAttribute('data-tact'));
        };
      });

      document.addEventListener('mousedown', onDocDown, true);
      document.addEventListener('keydown', onDocKey, true);
    }

    toolbar.addEventListener('mousedown', function (e) {
      if (e.target.closest('button')) e.preventDefault();
    });

    toolbar.addEventListener('click', function (e) {
      const btn = e.target.closest('button');
      if (!btn) return;
      const cmd = btn.getAttribute('data-cmd');
      const act = btn.getAttribute('data-act');

      if (cmd) {
        document.execCommand(cmd, false, null);
        changed();
        return;
      }
      if (act === 'table') {
        openTablePop(btn);
        return;
      }
      if (act === 'image') {
        fileInput.click();
        return;
      }
      if (act === 'video') {
        const url = window.prompt('输入视频地址（支持 mp4 / YouTube / Bilibili 链接）', '');
        if (url) insertHtml(videoHtml(url) + '<p><br></p>');
        return;
      }
      if (act === 'link') {
        const url = window.prompt('输入链接地址', 'https://');
        if (url) {
          const text = window.getSelection().toString() || url;
          insertHtml('<a href="' + escapeAttr(url) + '" target="_blank" rel="noopener">' + escapeAttr(text) + '</a>');
        }
        return;
      }
      if (act === 'clear') {
        document.execCommand('removeFormat', false, null);
        document.execCommand('formatBlock', false, 'p');
        changed();
      }
    });

    toolbar.querySelector('[data-role="block"]').addEventListener('change', function (e) {
      document.execCommand('formatBlock', false, e.target.value);
      changed();
    });

    fileInput.addEventListener('change', function () {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      compressImage(file, function (url) {
        insertHtml('<img src="' + url + '" alt="' + escapeAttr(file.name) + '"><p><br></p>');
      });
      fileInput.value = '';
    });

    body.addEventListener('paste', function (e) {
      const cd = e.clipboardData;
      if (!cd) return;
      const items = Array.prototype.slice.call(cd.items || []);
      const imgItem = items.find(function (it) { return it.type && it.type.indexOf('image/') === 0; });
      if (imgItem) {
        e.preventDefault();
        const file = imgItem.getAsFile();
        if (!file) return;
        compressImage(file, function (url) {
          insertHtml('<img src="' + url + '" alt="粘贴图片"><p><br></p>');
        });
        return;
      }
      const html = cd.getData('text/html');
      if (html && /<table|<h[1-6]|<ul|<ol|<img|<iframe/i.test(html)) {
        e.preventDefault();
        insertHtml(sanitizePaste(html));
      }
    });

    body.addEventListener('drop', function (e) {
      const dt = e.dataTransfer;
      if (!dt || !dt.files || !dt.files.length) return;
      const file = dt.files[0];
      if (file.type.indexOf('image/') === 0) {
        e.preventDefault();
        compressImage(file, function (url) {
          insertHtml('<img src="' + url + '" alt="拖入图片"><p><br></p>');
        });
      } else if (/^video\//.test(file.type)) {
        e.preventDefault();
        if (file.size > 15 * 1024 * 1024) {
          window.alert('视频文件请小于 15MB，或使用视频链接插入。');
          return;
        }
        const reader = new FileReader();
        reader.onload = function (ev) {
          insertHtml('<div class="rte-media"><video controls src="' + ev.target.result + '"></video></div><p><br></p>');
        };
        reader.readAsDataURL(file);
      }
    });

    body.addEventListener('input', changed);
    body.addEventListener('mouseup', function (e) {
      const sel = window.getSelection();
      const c = closestCell(sel && sel.anchorNode) || closestCell(e.target);
      if (c) lastCell = c;
    });
    body.addEventListener('blur', function () { notify(body.innerHTML); });

    return {
      host: host,
      getHTML: function () { return body.innerHTML; },
      setHTML: function (html) { body.innerHTML = html || ''; },
      setReadOnly: function (flag) { body.setAttribute('contenteditable', flag ? 'false' : 'true'); },
      focus: function () { body.focus(); },
      isEmpty: function () {
        const text = body.textContent.replace(/\s/g, '');
        return !text && !body.querySelector('img,table,video,iframe');
      }
    };
  }

  window.RichEditor = { create: create };
})();

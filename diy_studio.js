// 《方寸时令》方寸工坊 · 用户自由邮票设计台引擎
(function () {
  const PALETTES = window.DIY_PALETTES || [];
  const PATTERNS = window.DIY_PATTERNS || [];
  const FRAMES = window.DIY_FRAMES || [];
  const CATEGORIES = window.DIY_CATEGORIES || [];
  const STICKERS = window.DIY_STICKERS || [];
  const TEMPLATES = window.DIY_TEMPLATES || [];
  const TERMS = window.SOLAR_TERMS || [];

  const STORAGE_CUSTOM = 'fcsl_custom_stamps_v1';

  const diyState = {
    paletteId: 'qingdai',
    customTop: '#28464B',
    customBottom: '#D98E94',
    customInk: '#FFFDF8',
    patternId: 'ecliptic',
    frameId: 'classic',
    bgImageTermId: '', // 可选叠加官方24枚AI画底
    bgImageObj: null,
    title: '惊蛰',
    deg: '345°',
    subtitle: '一雷惊蛰始 · 桃始华',
    code: 'DIY-03',
    showPostalMark: true,
    activePanelTab: 'assets',
    activeCat: 'all',
    items: [],
    selectedUid: null,
    history: [],
    savedStamps: loadSavedStamps()
  };

  let uidCounter = 1;
  let dragging = false;
  let dragOffsetX = 0;
  let dragOffsetY = 0;

  function loadSavedStamps() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_CUSTOM));
      if (Array.isArray(raw)) return raw;
    } catch (e) {}
    return [];
  }

  function persistSavedStamps() {
    localStorage.setItem(STORAGE_CUSTOM, JSON.stringify(diyState.savedStamps));
  }

  let lastEditKey = null;
  let lastEditTime = 0;

  function snapshotHistory() {
    lastEditKey = null;
    diyState.history.push(JSON.stringify({
      paletteId: diyState.paletteId,
      customTop: diyState.customTop,
      customBottom: diyState.customBottom,
      customInk: diyState.customInk,
      patternId: diyState.patternId,
      frameId: diyState.frameId,
      bgImageTermId: diyState.bgImageTermId,
      showPostalMark: diyState.showPostalMark,
      title: diyState.title,
      deg: diyState.deg,
      subtitle: diyState.subtitle,
      code: diyState.code,
      items: diyState.items
    }));
    if (diyState.history.length > 25) diyState.history.shift();
  }

  function snapshotForControl(controlKey) {
    const now = Date.now();
    if (controlKey !== lastEditKey || (now - lastEditTime) > 1200) {
      snapshotHistory();
    }
    lastEditKey = controlKey;
    lastEditTime = now;
  }

  function loadBgImageByTermId(tid) {
    if (!tid) {
      diyState.bgImageObj = null;
      renderDiyCanvas();
      return;
    }
    const term = TERMS.find(t => t.id === tid);
    if (term) {
      const img = new Image();
      img.onload = () => {
        if (diyState.bgImageTermId === tid) {
          diyState.bgImageObj = img;
          renderDiyCanvas();
        }
      };
      img.src = `stamps/ai/${term.code}_${term.id}.png`;
    }
  }

  function undo() {
    if (!diyState.history.length) return;
    lastEditKey = null;
    const prev = JSON.parse(diyState.history.pop());
    const prevBgId = diyState.bgImageTermId;
    Object.assign(diyState, prev);
    diyState.selectedUid = null;
    syncControlInputs();
    renderPaletteSwatches();
    if (diyState.bgImageTermId !== prevBgId) {
      loadBgImageByTermId(diyState.bgImageTermId);
    } else {
      renderDiyCanvas();
    }
    renderSelectedInspector();
  }

  function getStickerDef(id) {
    return STICKERS.find(s => s.id === id);
  }

  function getSelectedItem() {
    return diyState.items.find(it => it.uid === diyState.selectedUid) || null;
  }

  function applyTemplate(tpl, recordHistory = true) {
    if (recordHistory) snapshotHistory();
    const pal = PALETTES.find(p => p.id === tpl.palette) || PALETTES[0];
    diyState.paletteId = pal.id;
    diyState.customTop = pal.top;
    diyState.customBottom = pal.bottom;
    diyState.customInk = pal.ink;
    diyState.patternId = tpl.pattern;
    diyState.frameId = tpl.frame;
    diyState.bgImageTermId = '';
    diyState.bgImageObj = null;
    diyState.title = tpl.title;
    diyState.deg = tpl.deg;
    diyState.subtitle = tpl.subtitle;
    diyState.code = tpl.code;
    diyState.items = tpl.items.map(it => ({ ...it, uid: uidCounter++ }));
    diyState.selectedUid = null;
    syncControlInputs();
    renderDiyCanvas();
    renderSelectedInspector();
  }

  function addSticker(stickerId) {
    const def = getStickerDef(stickerId);
    if (!def) return;
    snapshotHistory();
    const item = {
      uid: uidCounter++,
      stickerId: def.id,
      x: 260 + Math.round((Math.random() - 0.5) * 90),
      y: 370 + Math.round((Math.random() - 0.5) * 90),
      scale: 1.5,
      rot: 0,
      color: def.defaultColor,
      opacity: 1
    };
    diyState.items.push(item);
    diyState.selectedUid = item.uid;
    renderDiyCanvas();
    renderSelectedInspector();
  }

  function randomizeDesign() {
    snapshotHistory();
    const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const pat = PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
    const frm = FRAMES[Math.floor(Math.random() * FRAMES.length)];
    const term = TERMS[Math.floor(Math.random() * TERMS.length)];
    diyState.paletteId = pal.id;
    diyState.customTop = pal.top;
    diyState.customBottom = pal.bottom;
    diyState.customInk = pal.ink;
    diyState.patternId = pat.id;
    diyState.frameId = frm.id;
    diyState.bgImageTermId = '';
    diyState.bgImageObj = null;
    diyState.title = term.name;
    diyState.deg = `${term.longitude}°`;
    diyState.subtitle = `${term.phenology[0].name} · ${term.phenology[1].name}`;
    diyState.code = `DIY-${String(term.index).padStart(2, '0')}`;

    const pick = cat => {
      const pool = STICKERS.filter(s => s.cat === cat);
      return pool[Math.floor(Math.random() * pool.length)];
    };
    const sAstro = pick('astro');
    const sNature = pick('nature');
    const sFlora = pick('flora');
    const sFauna = pick('fauna');
    const sSeal = pick('seal');

    diyState.items = [
      { uid: uidCounter++, stickerId: sAstro.id, x: 295, y: 345, scale: 2.3, rot: 0, color: sAstro.defaultColor, opacity: 0.65 },
      { uid: uidCounter++, stickerId: sNature.id, x: 300, y: 500, scale: 2.5, rot: 0, color: sNature.defaultColor, opacity: 0.78 },
      { uid: uidCounter++, stickerId: sFlora.id, x: 280, y: 405, scale: 2.1, rot: Math.round((Math.random() - 0.5) * 20), color: sFlora.defaultColor, opacity: 0.98 },
      { uid: uidCounter++, stickerId: sFauna.id, x: 370, y: 295, scale: 1.15, rot: 0, color: sFauna.defaultColor, opacity: 0.95 },
      { uid: uidCounter++, stickerId: sSeal.id, x: 446, y: 588, scale: 0.85, rot: -10, color: '#B83B2A', opacity: 0.95 }
    ];
    diyState.selectedUid = null;
    syncControlInputs();
    renderDiyCanvas();
    renderSelectedInspector();
  }

  // ---------- 600x800 高清邮票渲染器（支持离屏无污染导出） ----------
  function renderDiyCanvas(forExport = false, targetCanvas = null, includeBg = true) {
    const canvas = targetCanvas || document.getElementById('diyStampCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = 600, H = 800;

    ctx.clearRect(0, 0, W, H);

    // 1. 绘制带真实半圆齿孔的白色邮票纸基
    ctx.save();
    drawPerforatedStampPaper(ctx, W, H);
    ctx.restore();

    // 2. 内画芯裁切区域 (60, 60, 480, 680)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(60, 60, 480, 680, 4);
    ctx.clip();

    // 渐变底色
    if (diyState.frameId === 'split') {
      ctx.fillStyle = diyState.customTop;
      ctx.fillRect(60, 60, 480, 350);
      ctx.fillStyle = diyState.customBottom;
      ctx.fillRect(60, 410, 480, 330);
    } else {
      const grad = ctx.createLinearGradient(60, 60, 460, 740);
      grad.addColorStop(0, diyState.customTop);
      grad.addColorStop(1, diyState.customBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(60, 60, 480, 680);
    }

    // 可选叠加官方AI底图作为二创底稿
    if (includeBg && diyState.bgImageObj && diyState.bgImageObj.complete) {
      ctx.save();
      ctx.globalAlpha = 0.86;
      ctx.drawImage(diyState.bgImageObj, 30, 30, 540, 740);
      ctx.restore();
    }

    // 艺术程序化底纹
    drawBackgroundPattern(ctx, diyState.patternId, diyState.customInk);

    // 画框装饰（底层）
    drawStampFrameDecoration(ctx, diyState.frameId, diyState.customInk);

    // 3. 逐层绘制用户摆放的矢量素材
    diyState.items.forEach(item => {
      const def = getStickerDef(item.stickerId);
      if (!def) return;
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate((item.rot * Math.PI) / 180);
      ctx.scale(item.scale, item.scale);
      ctx.globalAlpha = item.opacity;
      def.draw(ctx, item.color);
      ctx.restore();
    });

    // 上下轻暗角以保证文字可读性（浅色宣纸底除外）
    if (diyState.customInk === '#FFFDF8' || diyState.customInk === '#F4DFB0') {
      const topShade = ctx.createLinearGradient(0, 60, 0, 210);
      topShade.addColorStop(0, 'rgba(0,0,0,0.22)');
      topShade.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topShade;
      ctx.fillRect(60, 60, 480, 150);

      const botShade = ctx.createLinearGradient(0, 610, 0, 740);
      botShade.addColorStop(0, 'rgba(0,0,0,0)');
      botShade.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = botShade;
      ctx.fillRect(60, 610, 480, 130);
    }

    // 4. 绘制邮票文字、太阳黄经面值与铭记
    drawStampTypography(ctx);

    // 5. 若非导出模式且有选中元素，绘制轻量交互选中框
    if (!forExport && diyState.selectedUid) {
      const sel = getSelectedItem();
      if (sel) {
        const boxR = 54 * sel.scale;
        ctx.save();
        ctx.translate(sel.x, sel.y);
        ctx.rotate((sel.rot * Math.PI) / 180);
        ctx.strokeStyle = '#FFFDF8';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(-boxR, -boxR, boxR * 2, boxR * 2);
        ctx.strokeStyle = '#B83B2A';
        ctx.lineDashOffset = 5;
        ctx.strokeRect(-boxR, -boxR, boxR * 2, boxR * 2);
        ctx.setLineDash([]);
        // 中心定位小圆点
        ctx.fillStyle = '#B83B2A';
        ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  function drawPerforatedStampPaper(ctx, W, H) {
    // 使用离屏临时画布精确挖出半圆齿孔，导出 PNG 时四周自动透明！
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const octx = off.getContext('2d');
    octx.fillStyle = '#FFFDF8';
    octx.fillRect(14, 14, W - 28, H - 28);

    octx.globalCompositeOperation = 'destination-out';
    for (let x = 30; x <= W - 30; x += 28) {
      octx.beginPath(); octx.arc(x, 14, 8.5, 0, Math.PI * 2); octx.fill();
      octx.beginPath(); octx.arc(x, H - 14, 8.5, 0, Math.PI * 2); octx.fill();
    }
    for (let y = 40; y <= H - 40; y += 28) {
      octx.beginPath(); octx.arc(14, y, 8.5, 0, Math.PI * 2); octx.fill();
      octx.beginPath(); octx.arc(W - 14, y, 8.5, 0, Math.PI * 2); octx.fill();
    }

    ctx.shadowColor = 'rgba(31, 36, 33, 0.18)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.drawImage(off, 0, 0);
  }

  function drawBackgroundPattern(ctx, patternId, ink) {
    if (patternId === 'none') return;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    if (patternId === 'ricepaper') {
      ctx.globalAlpha = 0.08;
      for (let i = 0; i < 65; i++) {
        const x = 60 + ((i * 73) % 480);
        const y = 60 + ((i * 137) % 680);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 25, y - 8, x + 48, y + 6); ctx.stroke();
      }
    } else if (patternId === 'ecliptic') {
      ctx.globalAlpha = 0.16; ctx.lineWidth = 1.4;
      [110, 175, 240].forEach(r => { ctx.beginPath(); ctx.arc(300, 400, r, 0, Math.PI * 2); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(300, 130); ctx.lineTo(300, 670); ctx.moveTo(75, 400); ctx.lineTo(525, 400); ctx.stroke();
    } else if (patternId === 'waves') {
      ctx.globalAlpha = 0.12; ctx.lineWidth = 1.5;
      for (let y = 120; y <= 700; y += 36) {
        ctx.beginPath();
        for (let x = 60; x <= 540; x += 20) {
          const wy = y + Math.sin(x * 0.04 + y) * 6;
          x === 60 ? ctx.moveTo(x, wy) : ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
    } else if (patternId === 'rain') {
      ctx.globalAlpha = 0.18; ctx.lineWidth = 1.2;
      for (let i = 0; i < 42; i++) {
        const x = 80 + ((i * 53) % 460);
        const y = 80 + ((i * 97) % 620);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 16, y + 48); ctx.stroke();
      }
    } else if (patternId === 'snow') {
      ctx.globalAlpha = 0.25;
      for (let i = 0; i < 55; i++) {
        const x = 70 + ((i * 89) % 460);
        const y = 70 + ((i * 113) % 640);
        const r = 1.5 + (i % 4);
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    } else if (patternId === 'contours') {
      ctx.globalAlpha = 0.12; ctx.lineWidth = 1.4;
      for (let i = 0; i < 9; i++) {
        ctx.beginPath(); ctx.ellipse(300, 560, 90 + i * 32, 35 + i * 16, 0, Math.PI, Math.PI * 2); ctx.stroke();
      }
    } else if (patternId === 'grid') {
      ctx.globalAlpha = 0.14; ctx.lineWidth = 1;
      for (let x = 110; x < 540; x += 55) {
        ctx.beginPath(); ctx.moveTo(x, 80); ctx.lineTo(x, 720); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawStampFrameDecoration(ctx, frameId, ink) {
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.45;
    if (frameId === 'classic') {
      ctx.lineWidth = 1.8; ctx.strokeRect(76, 76, 448, 648);
      ctx.lineWidth = 0.8; ctx.strokeRect(83, 83, 434, 634);
    } else if (frameId === 'moon') {
      ctx.lineWidth = 2; ctx.strokeRect(76, 76, 448, 648);
      ctx.beginPath(); ctx.arc(300, 400, 196, 0, Math.PI * 2); ctx.stroke();
    } else if (frameId === 'arch') {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(92, 708); ctx.lineTo(92, 260); ctx.arc(300, 260, 208, Math.PI, 0); ctx.lineTo(508, 708); ctx.closePath();
      ctx.stroke();
    } else if (frameId === 'ecliptic') {
      ctx.lineWidth = 1.6; ctx.strokeRect(76, 76, 448, 648);
      for (let i = 0; i < 24; i++) {
        const a = (i * 15 * Math.PI) / 180;
        ctx.beginPath(); ctx.moveTo(300 + Math.cos(a) * 195, 400 + Math.sin(a) * 195); ctx.lineTo(300 + Math.cos(a) * 208, 400 + Math.sin(a) * 208); ctx.stroke();
      }
    } else if (frameId === 'split') {
      ctx.lineWidth = 1.8; ctx.strokeRect(76, 76, 448, 648);
      ctx.setLineDash([8, 5]); ctx.beginPath(); ctx.moveTo(76, 410); ctx.lineTo(524, 410); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawStampTypography(ctx) {
    const ink = diyState.customInk;
    ctx.save();
    ctx.fillStyle = ink;

    // 左上角：太阳黄经面值
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(diyState.deg || '', 96, 140);
    if (diyState.deg) {
      ctx.font = '15px sans-serif';
      ctx.globalAlpha = 0.85;
      ctx.fillText('☉ 太阳黄经面值', 98, 166);
      ctx.globalAlpha = 1;
    }

    // 右上角：竖排节气/主题名
    const chars = [...(diyState.title || '')];
    ctx.font = 'bold 52px "Noto Serif SC", "Songti SC", "SimSun", serif';
    ctx.textAlign = 'center';
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, 484, 148 + idx * 60);
    });

    // 底部铭记与诗意副标
    ctx.textAlign = 'left';
    if (diyState.showPostalMark) {
      ctx.font = 'bold 21px "Noto Serif SC", "Songti SC", serif';
      ctx.fillText('中国时令邮驿 · 方寸工坊', 96, 668);
    }
    ctx.font = '15px sans-serif';
    ctx.globalAlpha = 0.86;
    ctx.fillText(diyState.subtitle || '', 96, 696);
    ctx.font = '13px monospace';
    ctx.globalAlpha = 0.72;
    ctx.fillText(diyState.code || '', 96, 718);
    ctx.restore();
  }

  // ---------- 画布直接点选与拖拽 ----------
  function getCanvasCoords(e) {
    const canvas = document.getElementById('diyStampCanvas');
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 600,
      y: ((e.clientY - rect.top) / rect.height) * 800
    };
  }

  function bindCanvasDrag() {
    const canvas = document.getElementById('diyStampCanvas');
    if (!canvas) return;

    canvas.addEventListener('pointerdown', e => {
      const pt = getCanvasCoords(e);
      let hit = null;
      // 从顶层倒序命中检测
      for (let i = diyState.items.length - 1; i >= 0; i--) {
        const it = diyState.items[i];
        const r = Math.max(36, 52 * it.scale);
        if (Math.hypot(pt.x - it.x, pt.y - it.y) <= r) {
          hit = it;
          break;
        }
      }
      if (hit) {
        snapshotHistory();
        diyState.selectedUid = hit.uid;
        dragging = true;
        dragOffsetX = pt.x - hit.x;
        dragOffsetY = pt.y - hit.y;
        canvas.setPointerCapture(e.pointerId);
      } else {
        diyState.selectedUid = null;
      }
      renderDiyCanvas();
      renderSelectedInspector();
    });

    canvas.addEventListener('pointermove', e => {
      if (!dragging || !diyState.selectedUid) return;
      const sel = getSelectedItem();
      if (!sel) return;
      const pt = getCanvasCoords(e);
      sel.x = Math.max(70, Math.min(530, Math.round(pt.x - dragOffsetX)));
      sel.y = Math.max(70, Math.min(730, Math.round(pt.y - dragOffsetY)));
      renderDiyCanvas();
    });

    canvas.addEventListener('pointerup', () => {
      dragging = false;
    });
  }

  // ---------- 渲染素材缩略图与属性面板 ----------
  function renderPaletteSwatches() {
    const box = document.getElementById('diyPaletteGrid');
    if (!box) return;
    box.innerHTML = PALETTES.map(p => `
      <button class="diy-swatch ${diyState.paletteId === p.id ? 'active' : ''}" data-pal="${p.id}" title="${p.name}">
        <span class="diy-swatch-color" style="background: linear-gradient(135deg, ${p.top}, ${p.bottom});"></span>
        <span>${p.name}</span>
      </button>
    `).join('');
    box.querySelectorAll('[data-pal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pal = PALETTES.find(x => x.id === btn.dataset.pal);
        if (!pal) return;
        snapshotHistory();
        diyState.paletteId = pal.id;
        diyState.customTop = pal.top;
        diyState.customBottom = pal.bottom;
        diyState.customInk = pal.ink;
        syncControlInputs();
        renderPaletteSwatches();
        renderDiyCanvas();
      });
    });
  }

  function renderStickerLibrary() {
    const catBar = document.getElementById('diyCatTabs');
    const grid = document.getElementById('diyStickerGrid');
    if (!catBar || !grid) return;

    catBar.innerHTML = CATEGORIES.map(c => `
      <button class="chip ${diyState.activeCat === c.id ? 'active' : ''}" data-diy-cat="${c.id}" style="padding: 0.28rem 0.65rem; font-size: 0.76rem;">${c.name}</button>
    `).join('');

    catBar.querySelectorAll('[data-diy-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        diyState.activeCat = btn.dataset.diyCat;
        renderStickerLibrary();
      });
    });

    const filtered = diyState.activeCat === 'all'
      ? STICKERS
      : STICKERS.filter(s => s.cat === diyState.activeCat);

    grid.innerHTML = '';
    filtered.forEach(st => {
      const card = document.createElement('button');
      card.className = 'diy-sticker-btn';
      card.title = `点击添加「${st.name}」到画布`;

      const cv = document.createElement('canvas');
      cv.width = 96; cv.height = 96;
      const c = cv.getContext('2d');
      c.save();
      c.translate(48, 48);
      c.scale(0.68, 0.68);
      st.draw(c, st.defaultColor);
      c.restore();

      const lbl = document.createElement('span');
      lbl.textContent = st.name;

      card.appendChild(cv);
      card.appendChild(lbl);
      card.addEventListener('click', () => addSticker(st.id));
      grid.appendChild(card);
    });
  }

  function renderSelectedInspector() {
    const box = document.getElementById('diySelectedInspector');
    if (!box) return;
    const sel = getSelectedItem();
    if (!sel) {
      box.innerHTML = `<div style="font-size: 0.82rem; color: var(--ink-muted); text-align: center; padding: 0.4rem 0;">
        提示：在左侧点击任意素材添加到画布，在画布中直接<strong>点选并拖拽</strong>调整位置；选中素材后可在此调节缩放、旋转、颜色与图层顺序。
      </div>`;
      return;
    }
    const def = getStickerDef(sel.stickerId);
    box.innerHTML = `
      <div class="diy-inspector-row">
        <strong style="font-family: var(--font-serif); color: var(--jade);">已选：${def ? def.name : '素材'}</strong>
        <label class="diy-mini-ctrl">配色 <input type="color" id="insColor" value="${sel.color}" /></label>
        <label class="diy-mini-ctrl">缩放 <input type="range" id="insScale" min="0.4" max="4.2" step="0.05" value="${sel.scale}" /></label>
        <label class="diy-mini-ctrl">旋转 <input type="range" id="insRot" min="-180" max="180" step="1" value="${sel.rot}" /></label>
        <label class="diy-mini-ctrl">透明 <input type="range" id="insAlpha" min="0.15" max="1" step="0.05" value="${sel.opacity}" /></label>
      </div>
      <div class="diy-inspector-actions">
        <button class="btn" id="insLayerUp">上移一层</button>
        <button class="btn" id="insLayerDown">下移一层</button>
        <button class="btn" id="insDuplicate">复制</button>
        <button class="btn" id="insDelete" style="color: var(--cinnabar); border-color: rgba(184,59,42,0.35);">删除素材</button>
      </div>
    `;

    document.getElementById('insColor').addEventListener('input', e => { sel.color = e.target.value; renderDiyCanvas(); });
    document.getElementById('insScale').addEventListener('input', e => { sel.scale = Number(e.target.value); renderDiyCanvas(); });
    document.getElementById('insRot').addEventListener('input', e => { sel.rot = Number(e.target.value); renderDiyCanvas(); });
    document.getElementById('insAlpha').addEventListener('input', e => { sel.opacity = Number(e.target.value); renderDiyCanvas(); });

    document.getElementById('insLayerUp').addEventListener('click', () => {
      const idx = diyState.items.indexOf(sel);
      if (idx < diyState.items.length - 1) {
        [diyState.items[idx], diyState.items[idx + 1]] = [diyState.items[idx + 1], diyState.items[idx]];
        renderDiyCanvas();
      }
    });
    document.getElementById('insLayerDown').addEventListener('click', () => {
      const idx = diyState.items.indexOf(sel);
      if (idx > 0) {
        [diyState.items[idx], diyState.items[idx - 1]] = [diyState.items[idx - 1], diyState.items[idx]];
        renderDiyCanvas();
      }
    });
    document.getElementById('insDuplicate').addEventListener('click', () => {
      snapshotHistory();
      const copy = { ...sel, uid: uidCounter++, x: Math.min(510, sel.x + 28), y: Math.min(700, sel.y + 28) };
      diyState.items.push(copy);
      diyState.selectedUid = copy.uid;
      renderDiyCanvas();
      renderSelectedInspector();
    });
    document.getElementById('insDelete').addEventListener('click', () => {
      snapshotHistory();
      diyState.items = diyState.items.filter(it => it.uid !== sel.uid);
      diyState.selectedUid = null;
      renderDiyCanvas();
      renderSelectedInspector();
    });
  }

  function renderSavedGallery() {
    const el = document.getElementById('diySavedList');
    if (!el) return;
    if (!diyState.savedStamps.length) {
      el.innerHTML = `<div style="font-size: 0.82rem; color: var(--ink-muted);">暂未保存自创邮票。设计完成后点击「保存至我的作品集」或「直接贴入节气慢递」即可在此查看。</div>`;
      return;
    }
    el.innerHTML = diyState.savedStamps.map(s => `
      <div class="diy-saved-card">
        <img src="${s.dataUrl}" alt="${s.title}" />
        <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
          <strong style="font-family:var(--font-serif); font-size:0.88rem;">${s.title}</strong>
          <span style="font-size:0.72rem; color:var(--cinnabar);">${s.deg}</span>
        </div>
        <div style="display:flex; gap:0.35rem; width:100%;">
          <button class="btn" style="flex:1; justify-content:center; padding:0.25rem 0.4rem; font-size:0.74rem;" data-use-saved="${s.id}">贴入慢递</button>
          <a class="btn" style="padding:0.25rem 0.45rem; font-size:0.74rem; text-decoration:none;" href="${s.dataUrl}" download="自创邮票_${s.title}.png">下载</a>
        </div>
      </div>
    `).join('');

    el.querySelectorAll('[data-use-saved]').forEach(btn => {
      btn.addEventListener('click', () => {
        const found = diyState.savedStamps.find(x => x.id === btn.dataset.useSaved);
        if (found && window.FCSL_APP && window.FCSL_APP.applyCustomStampToMail) {
          window.FCSL_APP.applyCustomStampToMail(found);
        }
      });
    });
  }

  function syncControlInputs() {
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    setVal('diyColorTop', diyState.customTop);
    setVal('diyColorBottom', diyState.customBottom);
    setVal('diyColorInk', diyState.customInk);
    setVal('diyPatternSelect', diyState.patternId);
    setVal('diyFrameSelect', diyState.frameId);
    setVal('diyBgTermSelect', diyState.bgImageTermId);
    setVal('diyTitleInput', diyState.title);
    setVal('diyDegInput', diyState.deg);
    setVal('diySubInput', diyState.subtitle);
    setVal('diyCodeInput', diyState.code);
    const chk = document.getElementById('diyShowMarkChk');
    if (chk) chk.checked = diyState.showPostalMark;
  }

  function exportCleanStamp() {
    // 每次导出都使用全新离屏画布，避免原画布在 file:// 叠加图片后被永久污染导致后续无法导出
    const off = document.createElement('canvas');
    off.width = 600;
    off.height = 800;
    renderDiyCanvas(true, off, true);
    try {
      return { url: off.toDataURL('image/png'), fallbackUsed: false };
    } catch (err) {
      const cleanOff = document.createElement('canvas');
      cleanOff.width = 600;
      cleanOff.height = 800;
      renderDiyCanvas(true, cleanOff, false);
      return { url: cleanOff.toDataURL('image/png'), fallbackUsed: true };
    }
  }

  function saveCurrentStamp() {
    const { url: dataUrl, fallbackUsed } = exportCleanStamp();
    const record = {
      id: 'diy-' + Date.now(),
      title: diyState.title || '自创时令',
      deg: diyState.deg || 'DIY',
      subtitle: diyState.subtitle || '用户共创作品',
      code: diyState.code || 'DIY',
      dataUrl
    };
    diyState.savedStamps.unshift(record);
    if (diyState.savedStamps.length > 12) diyState.savedStamps.pop();
    persistSavedStamps();
    renderSavedGallery();
    return { record, fallbackUsed };
  }

  function initDiyStudio() {
    if (!document.getElementById('diyStampCanvas')) return;

    // 填充底纹、画框、官方AI底图与预设模板
    document.getElementById('diyPatternSelect').innerHTML = PATTERNS.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    document.getElementById('diyFrameSelect').innerHTML = FRAMES.map(f => `<option value="${f.id}">${f.name}</option>`).join('');
    document.getElementById('diyBgTermSelect').innerHTML =
      `<option value="">纯色票基（不叠加官方底图）</option>` +
      TERMS.map(t => `<option value="${t.id}">叠加官方插画：${t.code} ${t.name}</option>`).join('');

    const tplBar = document.getElementById('diyTemplatesBar');
    tplBar.innerHTML = TEMPLATES.map((t, i) => `<button class="chip" data-diy-tpl="${i}">${t.name}</button>`).join('');
    tplBar.querySelectorAll('[data-diy-tpl]').forEach(btn => {
      btn.addEventListener('click', () => {
        applyTemplate(TEMPLATES[Number(btn.dataset.diyTpl)]);
        if (window.FCSL_APP) window.FCSL_APP.toast(`已套用「${TEMPLATES[Number(btn.dataset.diyTpl)].name}」灵感模板`);
      });
    });

    // 左侧面板 Tab 切换（素材库 / 票基与画框 / 文字与铭记）
    document.querySelectorAll('[data-diy-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        diyState.activePanelTab = btn.dataset.diyTab;
        document.querySelectorAll('[data-diy-tab]').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.diy-panel-pane').forEach(p => {
          p.style.display = p.id === `diyPane-${diyState.activePanelTab}` ? 'block' : 'none';
        });
      });
    });

    // 绑定票基/文字控件（变更前均记录历史快照，支持一键撤销）
    document.getElementById('diyColorTop').addEventListener('input', e => { snapshotForControl('colorTop'); diyState.customTop = e.target.value; renderDiyCanvas(); });
    document.getElementById('diyColorBottom').addEventListener('input', e => { snapshotForControl('colorBottom'); diyState.customBottom = e.target.value; renderDiyCanvas(); });
    document.getElementById('diyColorInk').addEventListener('input', e => { snapshotForControl('colorInk'); diyState.customInk = e.target.value; renderDiyCanvas(); });
    document.getElementById('diyPatternSelect').addEventListener('change', e => { snapshotHistory(); diyState.patternId = e.target.value; renderDiyCanvas(); });
    document.getElementById('diyFrameSelect').addEventListener('change', e => { snapshotHistory(); diyState.frameId = e.target.value; renderDiyCanvas(); });
    document.getElementById('diyBgTermSelect').addEventListener('change', e => {
      snapshotHistory();
      const tid = e.target.value;
      diyState.bgImageTermId = tid;
      loadBgImageByTermId(tid);
    });

    document.getElementById('diyTitleInput').addEventListener('input', e => { snapshotForControl('title'); diyState.title = e.target.value; renderDiyCanvas(); });
    document.getElementById('diyDegInput').addEventListener('input', e => { snapshotForControl('deg'); diyState.deg = e.target.value; renderDiyCanvas(); });
    document.getElementById('diySubInput').addEventListener('input', e => { snapshotForControl('subtitle'); diyState.subtitle = e.target.value; renderDiyCanvas(); });
    document.getElementById('diyCodeInput').addEventListener('input', e => { snapshotForControl('code'); diyState.code = e.target.value; renderDiyCanvas(); });
    document.getElementById('diyShowMarkChk').addEventListener('change', e => { snapshotHistory(); diyState.showPostalMark = e.target.checked; renderDiyCanvas(); });

    // 工具栏按钮
    document.getElementById('diyUndoBtn').addEventListener('click', undo);
    document.getElementById('diyRandomBtn').addEventListener('click', () => {
      randomizeDesign();
      if (window.FCSL_APP) window.FCSL_APP.toast('已随机生成一枚节气灵感邮票，可继续拖拽微调');
    });
    document.getElementById('diyClearBtn').addEventListener('click', () => {
      snapshotHistory();
      diyState.items = [];
      diyState.selectedUid = null;
      renderDiyCanvas();
      renderSelectedInspector();
    });

    document.getElementById('diyExportBtn').addEventListener('click', () => {
      const { url, fallbackUsed } = exportCleanStamp();
      const a = document.createElement('a');
      a.download = `方寸工坊自创邮票_${diyState.title || '时令'}.png`;
      a.href = url;
      a.click();
      if (window.FCSL_APP) {
        window.FCSL_APP.toast(fallbackUsed
          ? '已导出纯矢量自创邮票（本地离线模式自动跳过外部底图）'
          : '高清透明齿孔 PNG 邮票已导出');
      }
    });

    document.getElementById('diySaveBtn').addEventListener('click', () => {
      const { record, fallbackUsed } = saveCurrentStamp();
      if (window.FCSL_APP) {
        window.FCSL_APP.toast(fallbackUsed
          ? `已保存纯矢量版「${record.title}」（本地离线模式自动跳过外部底图）`
          : `已保存「${record.title}」至我的自创邮票集`);
      }
    });

    document.getElementById('diySendToMailBtn').addEventListener('click', () => {
      const { record } = saveCurrentStamp();
      if (window.FCSL_APP && window.FCSL_APP.applyCustomStampToMail) {
        window.FCSL_APP.applyCustomStampToMail(record);
      }
    });

    renderPaletteSwatches();
    renderStickerLibrary();
    renderSavedGallery();
    bindCanvasDrag();
    applyTemplate(TEMPLATES[0], false);
  }

  window.DIY_STUDIO = {
    init: initDiyStudio,
    render: () => renderDiyCanvas(false),
    getSavedStamps: () => diyState.savedStamps
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDiyStudio);
  } else {
    initDiyStudio();
  }
})();

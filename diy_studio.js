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
    photoDataUrl: '', // 用户上传的本地窗外照片
    photoImg: null,
    photoFilter: 'song',
    photoScale: 1,
    paperTexture: true,
    fontFamily: 'songti',
    brushMode: false,
    brushColor: '#1F2421',
    brushSize: 5,
    strokes: [],
    previewPostmark: false,
    exportWithPostmark: false,
    title: '惊蛰',
    deg: '345°',
    subtitle: '你那边的桃花开了吗？',
    code: '长春→南方',
    showPostalMark: true,
    activePanelTab: 'assets',
    activeCat: 'all',
    items: [],
    selectedUid: null,
    history: [],
    savedStamps: loadSavedStamps()
  };

  let uidCounter = 1;
  let dragMode = null; // 'move' | 'scale' | 'rotate' | 'brush'
  let activeStroke = null;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let snapGuideX = false;
  let snapGuideY = false;
  const customImagesCache = new Map();

  function getFontStack() {
    if (diyState.fontFamily === 'kaiti') return '"Kaiti SC", "STKaiti", "KaiTi", "FangSong", serif';
    if (diyState.fontFamily === 'fangsong') return '"FangSong", "STFangsong", "Songti SC", serif';
    return '"Noto Serif SC", "Songti SC", "STSong", "SimSun", Georgia, serif';
  }

  function escapeHtmlDiy(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadSavedStamps() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_CUSTOM));
      if (Array.isArray(raw)) return raw.filter(s => s && typeof s.dataUrl === 'string' && s.dataUrl.startsWith('data:image/'));
    } catch (e) {}
    return [];
  }

  function persistSavedStamps() {
    try {
      localStorage.setItem(STORAGE_CUSTOM, JSON.stringify(diyState.savedStamps));
      return true;
    } catch (e) {
      return false;
    }
  }

  let lastEditKey = null;
  let lastEditTime = 0;
  const photoImageCache = new Map();

  function snapshotHistory() {
    lastEditKey = null;
    if (diyState.photoDataUrl && diyState.photoImg) {
      photoImageCache.set(diyState.photoDataUrl, diyState.photoImg);
    }
    diyState.history.push(JSON.stringify({
      paletteId: diyState.paletteId,
      customTop: diyState.customTop,
      customBottom: diyState.customBottom,
      customInk: diyState.customInk,
      patternId: diyState.patternId,
      frameId: diyState.frameId,
      bgImageTermId: diyState.bgImageTermId,
      photoDataUrl: diyState.photoDataUrl || '',
      photoFilter: diyState.photoFilter,
      photoScale: diyState.photoScale,
      paperTexture: diyState.paperTexture,
      previewPostmark: !!diyState.previewPostmark,
      fontFamily: diyState.fontFamily,
      strokes: diyState.strokes,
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
      img.src = `stamps/ai/${term.code}_${term.id}.png?v=9`;
    }
  }

  function undo() {
    if (!diyState.history.length) return;
    lastEditKey = null;
    const prev = JSON.parse(diyState.history.pop());
    const prevBgId = diyState.bgImageTermId;
    Object.assign(diyState, prev);
    diyState.selectedUid = null;
    if (diyState.photoDataUrl) {
      const cached = photoImageCache.get(diyState.photoDataUrl);
      if (cached) {
        diyState.photoImg = cached;
      } else {
        const restoredImg = new Image();
        restoredImg.onload = () => {
          diyState.photoImg = restoredImg;
          photoImageCache.set(diyState.photoDataUrl, restoredImg);
          renderDiyCanvas();
        };
        restoredImg.src = diyState.photoDataUrl;
      }
    } else {
      diyState.photoImg = null;
    }
    syncControlInputs();
    const pmChk = document.getElementById('diyPreviewPostmarkChk');
    if (pmChk) pmChk.checked = !!diyState.previewPostmark;
    renderPaletteSwatches();
    if (diyState.bgImageTermId !== prevBgId) {
      loadBgImageByTermId(diyState.bgImageTermId);
    } else {
      renderDiyCanvas();
    }
    renderSelectedInspector();
    renderLayerList();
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
    renderPaletteSwatches();
    renderDiyCanvas();
    renderSelectedInspector();
    renderLayerList();
  }

  function addVerticalPoem(text) {
    const clean = (text || '').trim();
    if (!clean) return;
    snapshotHistory();
    const item = {
      uid: uidCounter++,
      stickerId: '__vertical_poem__',
      poemText: clean,
      x: 146,
      y: 365,
      scale: 1,
      rot: 0,
      color: diyState.customInk || '#FFFDF8',
      opacity: 0.94
    };
    diyState.items.push(item);
    diyState.selectedUid = item.uid;
    renderDiyCanvas();
    renderSelectedInspector();
    renderLayerList();
  }

  function addCustomImageSticker(dataUrl, img, fileName) {
    customImagesCache.set(dataUrl, img);
    snapshotHistory();
    const item = {
      uid: uidCounter++,
      stickerId: '__custom_image__',
      imageUrl: dataUrl,
      imageName: (fileName || '贴纸').replace(/\.[^.]+$/, '').slice(0, 8),
      x: 300,
      y: 380,
      scale: 1.5,
      rot: 0,
      color: '#FFFFFF',
      opacity: 1
    };
    diyState.items.push(item);
    diyState.selectedUid = item.uid;
    renderDiyCanvas();
    renderSelectedInspector();
    renderLayerList();
  }

  function addCustomSeal(text, style) {
    const clean = (text || '').trim().slice(0, 4);
    if (!clean) return;
    snapshotHistory();
    const item = {
      uid: uidCounter++,
      stickerId: '__custom_seal__',
      sealText: clean,
      sealStyle: style || 'baiwen',
      x: 440,
      y: 580,
      scale: 0.92,
      rot: -8,
      color: '#B83B2A',
      opacity: 0.96
    };
    diyState.items.push(item);
    diyState.selectedUid = item.uid;
    renderDiyCanvas();
    renderSelectedInspector();
    renderLayerList();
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
    renderLayerList();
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

    // 用户上传的本地窗外照片 + 中式艺术滤镜（dataURL 永不污染画布，离线可导出）
    if (diyState.photoImg && diyState.photoImg.complete) {
      ctx.save();
      const filterMap = {
        song: 'sepia(28%) contrast(95%) saturate(84%) brightness(102%)',
        qinglv: 'hue-rotate(-14deg) saturate(112%) sepia(14%) contrast(98%)',
        ink: 'grayscale(92%) contrast(124%) sepia(18%) brightness(102%)',
        none: 'none'
      };
      ctx.filter = filterMap[diyState.photoFilter] || 'none';
      const boxW = 480, boxH = 680;
      const iw = diyState.photoImg.naturalWidth || 480;
      const ih = diyState.photoImg.naturalHeight || 680;
      const baseScale = Math.max(boxW / iw, boxH / ih) * (diyState.photoScale || 1);
      const dw = iw * baseScale;
      const dh = ih * baseScale;
      ctx.drawImage(diyState.photoImg, 300 - dw / 2, 400 - dh / 2, dw, dh);
      ctx.filter = 'none';
      ctx.restore();
    }

    // 艺术程序化底纹
    drawBackgroundPattern(ctx, diyState.patternId, diyState.customInk);

    // 画框装饰（底层）
    drawStampFrameDecoration(ctx, diyState.frameId, diyState.customInk);

    // 3. 逐层绘制用户摆放的矢量素材、自定义闲章、竖排题跋与上传透明贴纸
    diyState.items.forEach(item => {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate((item.rot * Math.PI) / 180);
      ctx.scale(item.scale, item.scale);
      ctx.globalAlpha = item.opacity;
      if (item.stickerId === '__custom_seal__') {
        drawCustomSeal(ctx, item);
      } else if (item.stickerId === '__vertical_poem__') {
        drawVerticalPoem(ctx, item);
      } else if (item.stickerId === '__custom_image__') {
        drawCustomImageItem(ctx, item);
      } else {
        const def = getStickerDef(item.stickerId);
        if (def) def.draw(ctx, item.color);
      }
      ctx.restore();
    });

    // 3.5 毛笔自由手写签名笔迹层
    if (diyState.strokes && diyState.strokes.length) {
      diyState.strokes.forEach(st => drawCalligraphyStroke(ctx, st));
    }

    // 淡淡的宣纸丝绢肌理叠加（统一拼贴质感）
    if (diyState.paperTexture) {
      ctx.save();
      ctx.globalAlpha = 0.06;
      ctx.strokeStyle = '#6E5A42';
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 48; i++) {
        const rx = 64 + ((i * 97) % 470);
        const ry = 64 + ((i * 151) % 670);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.quadraticCurveTo(rx + 18, ry - 4, rx + 34, ry + 3);
        ctx.stroke();
      }
      ctx.restore();
    }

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

    // 4.5 可选叠盖实时气象邮戳预览（或随导出一起盖印）
    const shouldDrawPm = (!forExport && diyState.previewPostmark) || (forExport && diyState.previewPostmark && diyState.exportWithPostmark);
    if (shouldDrawPm) {
      const pmCanvas = document.getElementById('postmarkCanvas');
      if (pmCanvas) {
        ctx.save();
        ctx.globalAlpha = 0.84;
        ctx.drawImage(pmCanvas, 344, 488, 184, 184);
        ctx.restore();
      }
    }

    // 5. 若非导出模式且有选中元素，绘制轻量交互选中框、角点缩放手柄、顶部旋转手柄与磁吸对齐线
    if (!forExport) {
      if (snapGuideX) {
        ctx.save();
        ctx.strokeStyle = 'rgba(184, 59, 42, 0.78)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(300, 60); ctx.lineTo(300, 740); ctx.stroke();
        ctx.restore();
      }
      if (snapGuideY) {
        ctx.save();
        ctx.strokeStyle = 'rgba(184, 59, 42, 0.78)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(60, 400); ctx.lineTo(540, 400); ctx.stroke();
        ctx.restore();
      }
      if (diyState.selectedUid) {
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

          // 顶部旋转手柄（青黛圆点）
          ctx.strokeStyle = '#28464B';
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(0, -boxR); ctx.lineTo(0, -boxR - 26); ctx.stroke();
          ctx.fillStyle = '#28464B';
          ctx.beginPath(); ctx.arc(0, -boxR - 26, 9, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#FFFDF8'; ctx.lineWidth = 2; ctx.stroke();

          // 右下角缩放手柄（朱砂圆点）
          ctx.fillStyle = '#B83B2A';
          ctx.beginPath(); ctx.arc(boxR, boxR, 9, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#FFFDF8'; ctx.lineWidth = 2; ctx.stroke();

          ctx.restore();
        }
      }
    }

    ctx.restore();
  }

  function drawVerticalPoem(ctx, item) {
    const cols = (item.poemText || '').split(/[，。；、\s]+/).filter(Boolean);
    if (!cols.length) return;
    ctx.save();
    ctx.fillStyle = item.color || '#FFFDF8';
    ctx.font = `600 22px ${getFontStack()}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const colGap = 32;
    const charGap = 26;
    cols.forEach((line, ci) => {
      const x = ((cols.length - 1) / 2 - ci) * colGap;
      const chars = [...line];
      chars.forEach((ch, ri) => {
        const y = (ri - (chars.length - 1) / 2) * charGap;
        ctx.fillText(ch, x, y);
      });
    });
    ctx.restore();
  }

  function drawCustomImageItem(ctx, item) {
    let img = customImagesCache.get(item.imageUrl);
    if (!img && item.imageUrl) {
      img = new Image();
      img.onload = () => renderDiyCanvas();
      img.src = item.imageUrl;
      customImagesCache.set(item.imageUrl, img);
    }
    if (img && img.complete && img.naturalWidth) {
      const maxDim = 104;
      const sc = Math.min(maxDim / img.naturalWidth, maxDim / img.naturalHeight);
      const dw = img.naturalWidth * sc;
      const dh = img.naturalHeight * sc;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    }
  }

  function drawCalligraphyStroke(ctx, st) {
    if (!st.pts || st.pts.length < 1) return;
    ctx.save();
    ctx.strokeStyle = st.color || '#1F2421';
    ctx.fillStyle = st.color || '#1F2421';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (st.pts.length === 1) {
      ctx.beginPath();
      ctx.arc(st.pts[0].x, st.pts[0].y, (st.size || 5) * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    for (let i = 1; i < st.pts.length; i++) {
      const p0 = st.pts[i - 1];
      const p1 = st.pts[i];
      ctx.lineWidth = p1.w || st.size || 5;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCustomSeal(ctx, item) {
    const col = item.color || '#B83B2A';
    const isZhu = item.sealStyle === 'zhuwen';
    const chars = [...(item.sealText || '顺时')];

    ctx.save();
    if (isZhu) {
      ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
      ctx.beginPath(); ctx.roundRect(-30, -30, 60, 60, 5); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 3.2;
      ctx.strokeRect(-26, -26, 52, 52);
      ctx.fillStyle = col;
    } else {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.roundRect(-30, -30, 60, 60, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 253, 248, 0.85)'; ctx.lineWidth = 1.8;
      ctx.strokeRect(-24, -24, 48, 48);
      ctx.fillStyle = '#FFFDF8';
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (chars.length === 1) {
      ctx.font = 'bold 30px "Noto Serif SC", "Songti SC", serif';
      ctx.fillText(chars[0], 0, 2);
    } else if (chars.length === 2) {
      ctx.font = 'bold 21px "Noto Serif SC", "Songti SC", serif';
      ctx.fillText(chars[0], 11, 2);
      ctx.fillText(chars[1], -11, 2);
    } else if (chars.length === 3) {
      ctx.font = 'bold 17px "Noto Serif SC", "Songti SC", serif';
      ctx.fillText(chars[0], 11, -10);
      ctx.fillText(chars[1], 11, 11);
      ctx.fillText(chars[2], -11, 1);
    } else {
      ctx.font = 'bold 17px "Noto Serif SC", "Songti SC", serif';
      ctx.fillText(chars[0], 11, -10);
      ctx.fillText(chars[1], 11, 11);
      ctx.fillText(chars[2], -11, -10);
      ctx.fillText(chars[3], -11, 11);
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
    ctx.font = `bold 52px ${getFontStack()}`;
    ctx.textAlign = 'center';
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, 484, 148 + idx * 60);
    });

    // 底部铭记与诗意副标
    ctx.textAlign = 'left';
    if (diyState.showPostalMark) {
      ctx.font = `bold 21px ${getFontStack()}`;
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

  // ---------- 画布直接点选、拖拽、角点缩放、顶部旋转与磁吸对齐 ----------
  function getCanvasCoords(e) {
    const canvas = document.getElementById('diyStampCanvas');
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 600,
      y: ((e.clientY - rect.top) / rect.height) * 800
    };
  }

  function toItemLocal(pt, item) {
    const dx = pt.x - item.x;
    const dy = pt.y - item.y;
    const rad = (-item.rot * Math.PI) / 180;
    return {
      lx: dx * Math.cos(rad) - dy * Math.sin(rad),
      ly: dx * Math.sin(rad) + dy * Math.cos(rad)
    };
  }

  function bindCanvasDrag() {
    const canvas = document.getElementById('diyStampCanvas');
    if (!canvas) return;
    let activePointerId = null;

    const resetDragState = () => {
      if (dragMode || activePointerId !== null) {
        dragMode = null;
        activeStroke = null;
        activePointerId = null;
        snapGuideX = false;
        snapGuideY = false;
        renderDiyCanvas();
        renderSelectedInspector();
      }
    };

    canvas.addEventListener('pointerdown', e => {
      if (activePointerId !== null && activePointerId !== e.pointerId) return;
      const pt = getCanvasCoords(e);

      // 0. 毛笔手绘签名模式
      if (diyState.brushMode) {
        snapshotHistory();
        dragMode = 'brush';
        activePointerId = e.pointerId;
        activeStroke = {
          color: diyState.brushColor,
          size: diyState.brushSize,
          pts: [{ x: pt.x, y: pt.y, w: diyState.brushSize }]
        };
        diyState.strokes.push(activeStroke);
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        renderDiyCanvas();
        return;
      }

      const currentSel = getSelectedItem();

      // 1. 优先命中当前选中元素的旋转手柄 / 缩放手柄
      if (currentSel) {
        const boxR = 54 * currentSel.scale;
        const { lx, ly } = toItemLocal(pt, currentSel);
        if (Math.hypot(lx, ly - (-boxR - 26)) <= 16) {
          snapshotHistory();
          dragMode = 'rotate';
          activePointerId = e.pointerId;
          try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
          return;
        }
        if (Math.hypot(lx - boxR, ly - boxR) <= 16) {
          snapshotHistory();
          dragMode = 'scale';
          activePointerId = e.pointerId;
          try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
          return;
        }
      }

      // 2. 从顶层倒序命中素材本体
      let hit = null;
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
        dragMode = 'move';
        activePointerId = e.pointerId;
        dragOffsetX = pt.x - hit.x;
        dragOffsetY = pt.y - hit.y;
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      } else {
        diyState.selectedUid = null;
        dragMode = null;
        activePointerId = null;
      }
      renderDiyCanvas();
      renderSelectedInspector();
      renderLayerList();
    });

    canvas.addEventListener('pointermove', e => {
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      if (dragMode === 'brush' && activeStroke) {
        const pt = getCanvasCoords(e);
        const last = activeStroke.pts[activeStroke.pts.length - 1];
        const dist = Math.hypot(pt.x - last.x, pt.y - last.y);
        if (dist >= 2) {
          // 模拟毛笔笔锋：速度慢时略粗，速度快时略收锋
          const dynW = Math.max(1.5, Math.min(activeStroke.size * 1.45, activeStroke.size * (1.28 - Math.min(0.55, dist / 45))));
          activeStroke.pts.push({ x: pt.x, y: pt.y, w: Number(dynW.toFixed(2)) });
          renderDiyCanvas();
        }
        return;
      }
      if (!dragMode || !diyState.selectedUid) return;
      const sel = getSelectedItem();
      if (!sel) return;
      const pt = getCanvasCoords(e);

      if (dragMode === 'move') {
        let nx = Math.max(70, Math.min(530, Math.round(pt.x - dragOffsetX)));
        let ny = Math.max(70, Math.min(730, Math.round(pt.y - dragOffsetY)));
        snapGuideX = Math.abs(nx - 300) < 10;
        snapGuideY = Math.abs(ny - 400) < 10;
        if (snapGuideX) nx = 300;
        if (snapGuideY) ny = 400;
        sel.x = nx;
        sel.y = ny;
      } else if (dragMode === 'scale') {
        const dist = Math.hypot(pt.x - sel.x, pt.y - sel.y);
        sel.scale = Number(Math.max(0.35, Math.min(4.2, dist / (54 * 1.414))).toFixed(2));
      } else if (dragMode === 'rotate') {
        const deg = Math.round((Math.atan2(pt.y - sel.y, pt.x - sel.x) * 180) / Math.PI + 90);
        sel.rot = ((deg + 180) % 360 + 360) % 360 - 180;
      }
      renderDiyCanvas();
    });

    canvas.addEventListener('pointerup', e => {
      if (activePointerId === null || e.pointerId === activePointerId) resetDragState();
    });
    canvas.addEventListener('pointercancel', resetDragState);
    canvas.addEventListener('lostpointercapture', resetDragState);
  }

  function getItemDisplayName(item) {
    if (item.stickerId === '__custom_seal__') return `自刻闲章·${item.sealText}`;
    if (item.stickerId === '__vertical_poem__') return `竖排题跋·${(item.poemText || '').slice(0, 4)}`;
    if (item.stickerId === '__custom_image__') return `自传贴纸·${item.imageName || '图'}`;
    const def = getStickerDef(item.stickerId);
    return def ? def.name : '素材';
  }

  function renderLayerList() {
    const el = document.getElementById('diyLayerList');
    if (!el) return;
    if (!diyState.items.length) {
      el.innerHTML = `<span style="color: var(--ink-muted);">图层（0）：点击左侧素材或自刻闲章即可添加</span>`;
      return;
    }
    const pills = [...diyState.items].reverse().map(it => `
      <span class="diy-layer-pill ${it.uid === diyState.selectedUid ? 'active' : ''}" data-layer-sel="${it.uid}">
        ${getItemDisplayName(it)}
        <span class="diy-layer-del" data-layer-del="${it.uid}" title="删除此图层">×</span>
      </span>
    `).join('');
    el.innerHTML = `<span style="color: var(--ink-muted); font-weight: 600;">图层 (${diyState.items.length})：</span>` + pills;

    el.querySelectorAll('[data-layer-sel]').forEach(pill => {
      pill.addEventListener('click', e => {
        if (e.target.dataset.layerDel) return;
        diyState.selectedUid = Number(pill.dataset.layerSel);
        renderDiyCanvas();
        renderSelectedInspector();
        renderLayerList();
      });
    });
    el.querySelectorAll('[data-layer-del]').forEach(del => {
      del.addEventListener('click', e => {
        e.stopPropagation();
        snapshotHistory();
        const uid = Number(del.dataset.layerDel);
        diyState.items = diyState.items.filter(it => it.uid !== uid);
        if (diyState.selectedUid === uid) diyState.selectedUid = null;
        renderDiyCanvas();
        renderSelectedInspector();
        renderLayerList();
      });
    });
  }

  // 一键导出实体打样与 25mm NFC 定位双面打印卡 (1400x960 PNG)
  function exportPrintNfcCard() {
    const { url, fallbackUsed } = exportCleanStamp();
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = 1400; cv.height = 960;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#F7F3EA';
      ctx.fillRect(0, 0, 1400, 960);

      // 顶部工艺说明标题
      ctx.fillStyle = '#1F2421';
      ctx.font = 'bold 26px "Noto Serif SC", "Microsoft YaHei", serif';
      ctx.fillText(`《方寸时令》实体打样与 NFC 贴片定位打印卡 · ${diyState.title || '自创邮票'}`, 60, 62);
      ctx.fillStyle = '#6A726C';
      ctx.font = '15px sans-serif';
      ctx.fillText('建议 300g 微纹棉纸 / 宣纸艺术纸彩色打印 · 成品尺寸 42mm × 56mm · 背面居中贴装 25mm NTAG215 圆形 NFC 贴片', 60, 92);

      // 左侧：邮票正面 + 裁切十字线
      const lx = 110, ly = 145, sw = 510, sh = 680;
      ctx.drawImage(img, lx, ly, sw, sh);
      drawCropMarks(ctx, lx, ly, sw, sh);
      ctx.fillStyle = '#28464B'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('【正面】票面印刷区（42mm × 56mm 比例）', lx + sw / 2, ly + sh + 42);

      // 中央对折虚线
      ctx.strokeStyle = '#B8AFA0'; ctx.lineWidth = 1.6; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(700, 125); ctx.lineTo(700, 885); ctx.stroke();
      ctx.setLineDash([]);

      // 右侧：邮票背面 + 25mm NFC 贴片定位圆
      const rx = 780, ry = 145;
      ctx.fillStyle = '#FFFDF8';
      ctx.fillRect(rx, ry, sw, sh);
      ctx.strokeStyle = '#C7B9A0'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
      ctx.strokeRect(rx + 14, ry + 14, sw - 28, sh - 28);
      ctx.setLineDash([]);
      drawCropMarks(ctx, rx, ry, sw, sh);

      // 25mm NFC 圆形定位区（占 42mm 宽度的 25/42 ≈ 59.5%）
      const nfcR = Math.round((sw * (25 / 42)) / 2);
      const nfcCx = rx + sw / 2, nfcCy = ry + sh / 2 - 20;
      ctx.strokeStyle = '#B83B2A'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.arc(nfcCx, nfcCy, nfcR, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(184, 59, 42, 0.06)';
      ctx.beginPath(); ctx.arc(nfcCx, nfcCy, nfcR, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#B83B2A'; ctx.font = 'bold 22px serif';
      ctx.fillText('NTAG215 NFC 芯片粘贴位', nfcCx, nfcCy - 10);
      ctx.font = '15px sans-serif';
      ctx.fillText('直径 25mm 圆形贴片居中对齐', nfcCx, nfcCy + 20);

      ctx.fillStyle = '#4A524D'; ctx.font = '14px monospace';
      ctx.fillText('写入 URL：https://minnerlee.github.io/fangcun-shiling/', nfcCx, ry + sh - 78);
      ctx.fillStyle = '#7B827C'; ctx.font = '13px sans-serif';
      ctx.fillText(`编号：${diyState.code || 'DIY'}  |  ${diyState.subtitle || '方寸时令共创作品'}`, nfcCx, ry + sh - 46);

      ctx.fillStyle = '#28464B'; ctx.font = 'bold 16px sans-serif';
      ctx.fillText('【背面】NFC 定位与典籍注脚区', rx + sw / 2, ry + sh + 42);

      const a = document.createElement('a');
      a.download = `方寸工坊_实体打印NFC定位卡_${diyState.title || '时令'}.png`;
      a.href = cv.toDataURL('image/png');
      a.click();
      if (window.FCSL_APP) {
        window.FCSL_APP.toast(fallbackUsed
          ? '双面打印卡已导出（离线 file:// 模式不含官方插画底图；在线版可完整保留）'
          : '实体打印与 NFC 定位卡（双面）已导出');
      }
    };
    img.src = url;
  }

  function drawCropMarks(ctx, x, y, w, h) {
    ctx.strokeStyle = '#2B302D'; ctx.lineWidth = 1.4;
    const len = 18, off = 8;
    // 左上、右上、左下、右下裁切准星
    [[x, y, -1, -1], [x + w, y, 1, -1], [x, y + h, -1, 1], [x + w, y + h, 1, 1]].forEach(([px, py, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(px + dx * off, py); ctx.lineTo(px + dx * (off + len), py);
      ctx.moveTo(px, py + dy * off); ctx.lineTo(px, py + dy * (off + len));
      ctx.stroke();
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
    box.innerHTML = `
      <div class="diy-inspector-row">
        <strong style="font-family: var(--font-serif); color: var(--jade);">已选：${getItemDisplayName(sel)}</strong>
        <label class="diy-mini-ctrl">配色 <input type="color" id="insColor" value="${sel.color}" /></label>
        <label class="diy-mini-ctrl">缩放 <input type="range" id="insScale" min="0.35" max="4.2" step="0.05" value="${sel.scale}" /></label>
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

    document.getElementById('insColor').addEventListener('input', e => { snapshotForControl('insColor'); sel.color = e.target.value; renderDiyCanvas(); });
    document.getElementById('insScale').addEventListener('input', e => { snapshotForControl('insScale'); sel.scale = Number(e.target.value); renderDiyCanvas(); });
    document.getElementById('insRot').addEventListener('input', e => { snapshotForControl('insRot'); sel.rot = Number(e.target.value); renderDiyCanvas(); });
    document.getElementById('insAlpha').addEventListener('input', e => { snapshotForControl('insAlpha'); sel.opacity = Number(e.target.value); renderDiyCanvas(); });

    document.getElementById('insLayerUp').addEventListener('click', () => {
      const idx = diyState.items.indexOf(sel);
      if (idx < diyState.items.length - 1) {
        snapshotHistory();
        [diyState.items[idx], diyState.items[idx + 1]] = [diyState.items[idx + 1], diyState.items[idx]];
        renderDiyCanvas();
        renderLayerList();
      }
    });
    document.getElementById('insLayerDown').addEventListener('click', () => {
      const idx = diyState.items.indexOf(sel);
      if (idx > 0) {
        snapshotHistory();
        [diyState.items[idx], diyState.items[idx - 1]] = [diyState.items[idx - 1], diyState.items[idx]];
        renderDiyCanvas();
        renderLayerList();
      }
    });
    document.getElementById('insDuplicate').addEventListener('click', () => {
      snapshotHistory();
      const copy = { ...sel, uid: uidCounter++, x: Math.min(510, sel.x + 28), y: Math.min(700, sel.y + 28) };
      diyState.items.push(copy);
      diyState.selectedUid = copy.uid;
      renderDiyCanvas();
      renderSelectedInspector();
      renderLayerList();
    });
    document.getElementById('insDelete').addEventListener('click', () => {
      snapshotHistory();
      diyState.items = diyState.items.filter(it => it.uid !== sel.uid);
      diyState.selectedUid = null;
      renderDiyCanvas();
      renderSelectedInspector();
      renderLayerList();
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
        <img src="${s.dataUrl}" alt="${escapeHtmlDiy(s.title)}" />
        <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
          <strong style="font-family:var(--font-serif); font-size:0.88rem;">${escapeHtmlDiy(s.title)}</strong>
          <span style="font-size:0.72rem; color:var(--cinnabar);">${escapeHtmlDiy(s.deg)}</span>
        </div>
        <div style="display:flex; gap:0.35rem; width:100%;">
          <button class="btn" style="flex:1; justify-content:center; padding:0.25rem 0.4rem; font-size:0.74rem;" data-use-saved="${escapeHtmlDiy(s.id)}">贴入慢递</button>
          <a class="btn" style="padding:0.25rem 0.45rem; font-size:0.74rem; text-decoration:none;" href="${s.dataUrl}" download="自创邮票_${escapeHtmlDiy(s.title)}.png">下载</a>
          <button class="btn" style="padding:0.25rem 0.4rem; font-size:0.74rem;" data-del-saved="${escapeHtmlDiy(s.id)}" title="删除">×</button>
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
    el.querySelectorAll('[data-del-saved]').forEach(btn => {
      btn.addEventListener('click', () => {
        diyState.savedStamps = diyState.savedStamps.filter(x => x.id !== btn.dataset.delSaved);
        persistSavedStamps();
        renderSavedGallery();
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
    const pChk = document.getElementById('diyPaperTextureChk');
    if (pChk) pChk.checked = diyState.paperTexture;
    setVal('diyPhotoFilter', diyState.photoFilter);
    setVal('diyPhotoScale', diyState.photoScale);
    setVal('diyFontSelect', diyState.fontFamily);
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

  function buildCurrentStampRecord() {
    const { url: dataUrl, fallbackUsed } = exportCleanStamp();
    const record = {
      id: 'diy-' + Date.now(),
      title: diyState.title || '自创时令',
      deg: diyState.deg || 'DIY',
      subtitle: diyState.subtitle || '用户共创作品',
      code: diyState.code || 'DIY',
      dataUrl
    };
    return { record, fallbackUsed };
  }

  function saveCurrentStamp() {
    const { record, fallbackUsed } = buildCurrentStampRecord();
    diyState.savedStamps.unshift(record);
    if (diyState.savedStamps.length > 12) diyState.savedStamps.pop();
    const persisted = persistSavedStamps();
    renderSavedGallery();
    return { record, fallbackUsed, persisted };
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
    document.getElementById('diyPaperTextureChk').addEventListener('change', e => { snapshotHistory(); diyState.paperTexture = e.target.checked; renderDiyCanvas(); });
    document.getElementById('diyFontSelect').addEventListener('change', e => { snapshotHistory(); diyState.fontFamily = e.target.value; renderDiyCanvas(); });

    // 添加竖排题跋诗句
    document.getElementById('diyAddPoemBtn').addEventListener('click', () => {
      const txt = document.getElementById('diyPoemTextInput').value.trim();
      if (!txt) {
        if (window.FCSL_APP) window.FCSL_APP.toast('请先输入诗句或题跋文字');
        return;
      }
      addVerticalPoem(txt);
      if (window.FCSL_APP) window.FCSL_APP.toast('已添加可拖拽的竖排题跋诗句');
    });

    // 上传自定义透明贴纸 / 校徽 PNG
    document.getElementById('diyStickerUpload').addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          addCustomImageSticker(ev.target.result, img, file.name);
          if (window.FCSL_APP) window.FCSL_APP.toast(`已添加自定义贴纸「${file.name}」，可自由缩放旋转`);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });

    // 毛笔自由手写签名控制
    const brushToggleBtn = document.getElementById('diyBrushToggleBtn');
    const brushBar = document.getElementById('diyBrushBar');
    const stampCv = document.getElementById('diyStampCanvas');
    brushToggleBtn.addEventListener('click', () => {
      diyState.brushMode = !diyState.brushMode;
      brushToggleBtn.textContent = diyState.brushMode ? '毛笔手绘：开' : '毛笔手绘：关';
      brushToggleBtn.classList.toggle('btn-primary', diyState.brushMode);
      brushBar.style.display = diyState.brushMode ? 'flex' : 'none';
      stampCv.classList.toggle('brush-active', diyState.brushMode);
      if (diyState.brushMode) {
        diyState.selectedUid = null;
        renderDiyCanvas();
        renderSelectedInspector();
        renderLayerList();
      }
    });

    document.querySelectorAll('[data-brush-col]').forEach(dot => {
      dot.addEventListener('click', () => {
        diyState.brushColor = dot.dataset.brushCol;
        document.querySelectorAll('[data-brush-col]').forEach(d => d.classList.toggle('active', d === dot));
      });
    });

    document.getElementById('diyBrushSize').addEventListener('input', e => {
      diyState.brushSize = Number(e.target.value);
    });

    document.getElementById('diyUndoStrokeBtn').addEventListener('click', () => {
      if (!diyState.strokes.length) return;
      snapshotHistory();
      diyState.strokes.pop();
      renderDiyCanvas();
    });

    document.getElementById('diyClearStrokesBtn').addEventListener('click', () => {
      if (!diyState.strokes.length) return;
      snapshotHistory();
      diyState.strokes = [];
      renderDiyCanvas();
    });

    // 实时气象邮戳叠加预览开关
    document.getElementById('diyPostmarkPreviewChk').addEventListener('change', e => {
      diyState.previewPostmark = e.target.checked;
      document.getElementById('diyExportWithPmWrap').style.display = diyState.previewPostmark ? 'inline-flex' : 'none';
      renderDiyCanvas();
    });
    document.getElementById('diyExportWithPostmarkChk').addEventListener('change', e => {
      diyState.exportWithPostmark = e.target.checked;
    });

    // 自定义刻字金石闲章
    document.getElementById('diyAddCustomSealBtn').addEventListener('click', () => {
      const txt = document.getElementById('diyCustomSealText').value.trim();
      const sty = document.getElementById('diyCustomSealStyle').value;
      if (!txt) {
        if (window.FCSL_APP) window.FCSL_APP.toast('请输入 1–4 个汉字用于刻章');
        return;
      }
      addCustomSeal(txt, sty);
      if (window.FCSL_APP) window.FCSL_APP.toast(`已盖入自刻闲章「${txt}」`);
    });

    // 上传本地窗外照片 + 中式滤镜融合
    document.getElementById('diyPhotoUpload').addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          snapshotHistory();
          diyState.photoDataUrl = ev.target.result;
          diyState.photoImg = img;
          diyState.bgImageTermId = '';
          diyState.bgImageObj = null;
          syncControlInputs();
          renderDiyCanvas();
          if (window.FCSL_APP) window.FCSL_APP.toast('已载入本地照片，可切换中式艺术滤镜');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('diyClearPhotoBtn').addEventListener('click', () => {
      if (diyState.photoDataUrl || diyState.photoImg) snapshotHistory();
      diyState.photoDataUrl = '';
      diyState.photoImg = null;
      const inp = document.getElementById('diyPhotoUpload');
      if (inp) inp.value = '';
      renderDiyCanvas();
    });

    document.getElementById('diyPhotoFilter').addEventListener('change', e => {
      snapshotHistory();
      diyState.photoFilter = e.target.value;
      renderDiyCanvas();
    });

    document.getElementById('diyPhotoScale').addEventListener('input', e => {
      snapshotForControl('photoScale');
      diyState.photoScale = Number(e.target.value);
      renderDiyCanvas();
    });

    // 工具栏按钮
    document.getElementById('diyUndoBtn').addEventListener('click', undo);
    document.getElementById('diyRandomBtn').addEventListener('click', () => {
      randomizeDesign();
      renderLayerList();
      if (window.FCSL_APP) window.FCSL_APP.toast('已随机生成一枚节气灵感邮票，可继续拖拽微调');
    });
    document.getElementById('diyClearBtn').addEventListener('click', () => {
      snapshotHistory();
      diyState.items = [];
      diyState.selectedUid = null;
      renderDiyCanvas();
      renderSelectedInspector();
      renderLayerList();
    });

    document.getElementById('diyPrintCardBtn').addEventListener('click', exportPrintNfcCard);

    // 快捷键：Ctrl+Z 撤销、Delete/Backspace 删除选中素材
    document.addEventListener('keydown', e => {
      const diySec = document.getElementById('view-diy');
      if (!diySec || !diySec.classList.contains('active')) return;
      const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && diyState.selectedUid) {
        e.preventDefault();
        snapshotHistory();
        diyState.items = diyState.items.filter(it => it.uid !== diyState.selectedUid);
        diyState.selectedUid = null;
        renderDiyCanvas();
        renderSelectedInspector();
        renderLayerList();
      }
    });

    document.getElementById('diyExportBtn').addEventListener('click', () => {
      const { url, fallbackUsed } = exportCleanStamp();
      const a = document.createElement('a');
      a.download = `方寸工坊自创邮票_${diyState.title || '时令'}.png`;
      a.href = url;
      a.click();
      if (window.FCSL_APP) {
        window.FCSL_APP.toast(fallbackUsed
          ? 'PNG 已导出（离线 file:// 模式受限，本次不含官方插画底图；在线版可完整保留）'
          : '高清透明齿孔 PNG 邮票已导出');
      }
    });

    document.getElementById('diySaveBtn').addEventListener('click', () => {
      const { record, fallbackUsed, persisted } = saveCurrentStamp();
      if (window.FCSL_APP) {
        if (!persisted) {
          window.FCSL_APP.toast(`本地存储空间不足或已禁用，「${record.title}」仅保留在本次页面内存（可直接下载 PNG）`);
        } else {
          window.FCSL_APP.toast(fallbackUsed
            ? `已保存「${record.title}」（离线 file:// 模式不含官方插画底图）`
            : `已保存「${record.title}」至我的自创邮票集（本机浏览器存储）`);
        }
      }
    });

    document.getElementById('diySendToMailBtn').addEventListener('click', () => {
      const { record, fallbackUsed, persisted } = saveCurrentStamp();
      if (window.FCSL_APP && window.FCSL_APP.applyCustomStampToMail) {
        window.FCSL_APP.applyCustomStampToMail(record);
        if (fallbackUsed) {
          window.FCSL_APP.toast(`已贴入「${record.title}」（离线 file:// 模式不含官方插画底图）`);
        } else if (!persisted) {
          window.FCSL_APP.toast(`已贴入「${record.title}」（本机存储不可用，作品集未持久化）`);
        }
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
    getSavedStamps: () => diyState.savedStamps,
    loadBaseTerm(tid) {
      const term = TERMS.find(t => t.id === tid);
      if (!term) return;
      snapshotHistory();
      diyState.bgImageTermId = tid;
      diyState.photoDataUrl = '';
      diyState.photoImg = null;
      diyState.title = term.name;
      diyState.deg = `${term.longitude}°`;
      diyState.subtitle = term.phenology.map(p => p.name).join(' · ');
      diyState.code = `${term.code} DIY`;
      diyState.items = [];
      diyState.strokes = [];
      diyState.selectedUid = null;
      syncControlInputs();
      loadBgImageByTermId(tid);
      renderSelectedInspector();
      renderLayerList();
      if (window.FCSL_APP) window.FCSL_APP.toast(`已载入「${term.name}」为底图，可自由添画题跋与贴纸`);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDiyStudio);
  } else {
    initDiyStudio();
  }
})();

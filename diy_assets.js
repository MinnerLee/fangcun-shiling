// 《方寸时令》方寸工坊 · 邮票自由设计素材库
// 包含：12套中国传统色票基、8种程序化艺术底纹、6种邮票画框、6大类共60枚可自由换色/缩放/旋转的矢量素材、5套一键灵感模板

window.DIY_PALETTES = [
  { id: 'qingdai', name: '青黛桃夭', top: '#28464B', bottom: '#D98E94', ink: '#FFFDF8' },
  { id: 'maijin', name: '麦金秧绿', top: '#C89232', bottom: '#3D6E52', ink: '#FFFDF8' },
  { id: 'bailu', name: '芦灰月白', top: '#4D626E', bottom: '#BFD0DA', ink: '#FFFDF8' },
  { id: 'xuandian', name: '玄靛霜雪', top: '#1B2E45', bottom: '#466280', ink: '#FFFDF8' },
  { id: 'xuanzhi', name: '宣纸留白', top: '#F7F1E3', bottom: '#E9DEC8', ink: '#262B28' },
  { id: 'songshi', name: '松石春青', top: '#2F6857', bottom: '#9CC4B2', ink: '#FFFDF8' },
  { id: 'zhusha', name: '朱砂丹枫', top: '#9E382D', bottom: '#D88D6D', ink: '#FFFDF8' },
  { id: 'qiuxiang', name: '秋香桂金', top: '#8E6234', bottom: '#DFB975', ink: '#FFFDF8' },
  { id: 'shuiqing', name: '烟雨黛蓝', top: '#3D5C6E', bottom: '#93B2C2', ink: '#FFFDF8' },
  { id: 'hefeng', name: '碧荷粉黛', top: '#2E6E5E', bottom: '#E39887', ink: '#FFFDF8' },
  { id: 'mozhu', name: '徽墨冷金', top: '#232826', bottom: '#4C544E', ink: '#F4DFB0' },
  { id: 'chayun', name: '茶褐暖玉', top: '#6D4C3D', bottom: '#C7A98B', ink: '#FFFDF8' }
];

window.DIY_PATTERNS = [
  { id: 'none', name: '素面无纹' },
  { id: 'ricepaper', name: '宣纸云丝' },
  { id: 'ecliptic', name: '黄道星轨' },
  { id: 'waves', name: '沧浪水纹' },
  { id: 'rain', name: '斜织细雨' },
  { id: 'snow', name: '微雪轻点' },
  { id: 'contours', name: '山川等高' },
  { id: 'grid', name: '古籍乌丝栏' }
];

window.DIY_FRAMES = [
  { id: 'classic', name: '经典双线方框' },
  { id: 'moon', name: '园林圆月花窗' },
  { id: 'arch', name: '中式拱门龛框' },
  { id: 'ecliptic', name: '天文黄道刻度框' },
  { id: 'split', name: '南北双境分割框' },
  { id: 'minimal', name: '无框满版出血' }
];

window.DIY_CATEGORIES = [
  { id: 'all', name: '全部素材 (68)' },
  { id: 'heritage', name: '★ 典故器物 (8)' },
  { id: 'flora', name: '花木植栽 (12)' },
  { id: 'fauna', name: '飞禽灵物 (10)' },
  { id: 'astro', name: '天文历法 (10)' },
  { id: 'nature', name: '山水气象 (10)' },
  { id: 'culture', name: '人文邮政 (10)' },
  { id: 'seal', name: '吉语闲章 (8)' }
];

// 68 枚矢量素材清单（含 8 枚高文化底蕴典故器物），每枚提供矢量绘制函数 draw(ctx, color)
window.DIY_STICKERS = [
  // ================= 0. 典故器物 (8) =================
  {
    id: 'fu_hexagram', cat: 'heritage', name: '周易·复卦', defaultColor: '#E8C56E',
    draw(ctx, col) {
      ctx.fillStyle = col;
      // 上五阴爻（断）、最底一阳爻（连）：一阳来复
      for (let i = 0; i < 6; i++) {
        const y = -44 + i * 16;
        if (i === 5) {
          ctx.fillRect(-38, y, 76, 8);
        } else {
          ctx.fillRect(-38, y, 32, 8);
          ctx.fillRect(6, y, 32, 8);
        }
      }
    }
  },
  {
    id: 'thunder_drum', cat: 'heritage', name: '汉画·雷公鼓', defaultColor: '#D6B36A',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.fillStyle = col;
      ctx.globalAlpha = 0.22; ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * 45 * Math.PI) / 180;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32); ctx.stroke();
      }
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(-28, 36, 12, Math.PI, 0); ctx.arc(-10, 36, 15, Math.PI, 0); ctx.arc(10, 36, 12, Math.PI, 0); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  },
  {
    id: 'dengfeng_tower', cat: 'heritage', name: '登封观星台', defaultColor: '#D8CFC0',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-36, 36); ctx.lineTo(-22, -36); ctx.lineTo(22, -36); ctx.lineTo(36, 36); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2A333B'; ctx.fillRect(-5, -24, 10, 60);
      ctx.fillStyle = col; ctx.fillRect(-26, -44, 52, 9);
      ctx.strokeStyle = '#C83E31'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 36); ctx.lineTo(0, 56); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,253,248,0.6)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-48, 36); ctx.lineTo(48, 36); ctx.stroke();
    }
  },
  {
    id: 'waterwheel', cat: 'heritage', name: '天工·龙骨水车', defaultColor: '#C89B5B',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * 45 * Math.PI) / 180;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 48, Math.sin(a) * 48); ctx.stroke();
      }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#9BC8D4'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-46, 46); ctx.quadraticCurveTo(0, 36, 46, 46); ctx.stroke();
    }
  },
  {
    id: 'ru_vase', cat: 'heritage', name: '宋代·汝窑青瓷', defaultColor: '#9AC2BE',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-14, -44); ctx.lineTo(14, -44); ctx.quadraticCurveTo(10, -18, 28, 4);
      ctx.quadraticCurveTo(32, 34, 14, 46); ctx.lineTo(-14, 46); ctx.quadraticCurveTo(-32, 34, -28, 4);
      ctx.quadraticCurveTo(-10, -18, -14, -44); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,253,248,0.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(4, 14); ctx.lineTo(-4, 30); ctx.moveTo(4, 14); ctx.lineTo(18, 8); ctx.stroke();
    }
  },
  {
    id: 'lattice_window', cat: 'heritage', name: '中式花格木窗', defaultColor: '#7A5438',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 3.5;
      ctx.strokeRect(-38, -48, 76, 96);
      ctx.lineWidth = 2;
      ctx.strokeRect(-28, -38, 56, 76);
      ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(0, 38); ctx.moveTo(-28, 0); ctx.lineTo(28, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
    }
  },
  {
    id: 'winnow_basket', cat: 'heritage', name: '农具·竹编簸箕', defaultColor: '#D4B072',
    draw(ctx, col) {
      ctx.fillStyle = col; ctx.strokeStyle = '#6E5028'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-42, 16); ctx.quadraticCurveTo(0, 42, 42, 16); ctx.lineTo(30, -24); ctx.quadraticCurveTo(0, -14, -30, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(110,80,40,0.45)'; ctx.lineWidth = 1.2;
      for (let x = -22; x <= 22; x += 11) { ctx.beginPath(); ctx.moveTo(x, -16); ctx.lineTo(x * 1.2, 24); ctx.stroke(); }
    }
  },
  {
    id: 'bronze_warmer', cat: 'heritage', name: '明清·铜手炉', defaultColor: '#B89452',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 14, 34, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, -2, 28, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = '#3B2C18'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 2, 24, 8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#F2C65A'; ctx.beginPath(); ctx.arc(-6, 2, 2.5, 0, Math.PI * 2); ctx.arc(6, 2, 2.5, 0, Math.PI * 2); ctx.arc(0, 2, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  },

  // ================= 1. 花木植栽 (12) =================
  {
    id: 'peach_branch', cat: 'flora', name: '桃花斜枝', defaultColor: '#F6B8C0',
    draw(ctx, col) {
      ctx.strokeStyle = '#2B2320'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-62, 34); ctx.quadraticCurveTo(-5, 5, 58, -32); ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-10, 8); ctx.quadraticCurveTo(8, -18, 22, -46); ctx.stroke();
      [[-32, 18, 12], [6, -2, 14], [38, -20, 11], [16, -34, 10]].forEach(([x, y, r]) => {
        ctx.fillStyle = col;
        for (let i = 0; i < 5; i++) {
          const a = (i * 72 * Math.PI) / 180;
          ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.48, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#E8BE5E'; ctx.beginPath(); ctx.arc(x, y, r * 0.25, 0, Math.PI * 2); ctx.fill();
      });
    }
  },
  {
    id: 'willow', cat: 'flora', name: '垂柳嫩枝', defaultColor: '#B8E0A8',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      [[-24, -55, -34, 52], [0, -58, -6, 56], [26, -52, 22, 48]].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(x1 + 12, 0, x2, y2); ctx.stroke();
        for (let t = 0.2; t <= 0.85; t += 0.2) {
          const lx = x1 + (x2 - x1) * t + 4;
          const ly = y1 + (y2 - y1) * t;
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.ellipse(lx + 7, ly, 8, 3, 0.45, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(lx - 7, ly + 4, 8, 3, -0.45, 0, Math.PI * 2); ctx.fill();
        }
      });
    }
  },
  {
    id: 'peony', cat: 'flora', name: '国色牡丹', defaultColor: '#DF7A82',
    draw(ctx, col) {
      for (let i = 0; i < 6; i++) {
        const a = (i * 60 * Math.PI) / 180;
        ctx.fillStyle = col; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 24, Math.sin(a) * 24, 24, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.fillStyle = '#F7CDD0';
      for (let i = 0; i < 5; i++) {
        const a = (i * 72 * Math.PI) / 180 + 0.3;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 12, Math.sin(a) * 12, 15, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#F2CA52'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    }
  },
  {
    id: 'lotus', cat: 'flora', name: '夏池红莲', defaultColor: '#F09D8C',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(0, -48); ctx.quadraticCurveTo(24, -10, 0, 26); ctx.quadraticCurveTo(-24, -10, 0, -48); ctx.fill();
      [-1, 1].forEach(dir => {
        ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.moveTo(0, 24); ctx.quadraticCurveTo(dir * 38, -22, dir * 50, 2); ctx.quadraticCurveTo(dir * 28, 34, 0, 24); ctx.fill();
        ctx.globalAlpha = 0.65;
        ctx.beginPath(); ctx.moveTo(0, 24); ctx.quadraticCurveTo(dir * 45, 2, dir * 60, 22); ctx.quadraticCurveTo(dir * 30, 42, 0, 24); ctx.fill();
      });
      ctx.globalAlpha = 1; ctx.fillStyle = '#F6D56A'; ctx.beginPath(); ctx.arc(0, 8, 8, 0, Math.PI * 2); ctx.fill();
    }
  },
  {
    id: 'lotus_leaf', cat: 'flora', name: '田田荷叶', defaultColor: '#3E7A5C',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 6, 52, 34, -0.1, 0.25, Math.PI * 2 - 0.12); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,253,248,0.45)'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 7; i++) {
        const a = 0.4 + i * 0.8;
        ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(Math.cos(a) * 44, 6 + Math.sin(a) * 28); ctx.stroke();
      }
    }
  },
  {
    id: 'wheat', cat: 'flora', name: '芒种麦穗', defaultColor: '#F2CE6E',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-12, 56); ctx.quadraticCurveTo(-8, 5, 18, -50); ctx.stroke();
      ctx.fillStyle = col;
      for (let i = 0; i < 6; i++) {
        const y = -42 + i * 13;
        const x = 14 - i * 3.5;
        ctx.beginPath(); ctx.ellipse(x - 7, y, 5, 10, -0.45, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + 7, y + 3, 5, 10, 0.45, 0, Math.PI * 2); ctx.fill();
      }
    }
  },
  {
    id: 'rice_seedling', cat: 'flora', name: '江南青秧', defaultColor: '#76C288',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
      [[-24, 30], [0, 34], [24, 30]].forEach(([bx, by]) => {
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx - 12, by - 25, bx - 18, by - 48); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx, by - 28, bx + 2, by - 56); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 12, by - 22, bx + 18, by - 42); ctx.stroke();
      });
      ctx.strokeStyle = 'rgba(255,253,248,0.4)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-52, 36); ctx.lineTo(52, 36); ctx.stroke();
    }
  },
  {
    id: 'wutong_leaf', cat: 'flora', name: '一叶梧桐', defaultColor: '#E0A854',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -52); ctx.lineTo(15, -20); ctx.lineTo(50, -24); ctx.lineTo(24, 5);
      ctx.lineTo(38, 38); ctx.lineTo(0, 22); ctx.lineTo(-38, 38); ctx.lineTo(-24, 5);
      ctx.lineTo(-50, -24); ctx.lineTo(-15, -20); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(70,40,18,0.55)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, -45); ctx.lineTo(0, 54); ctx.moveTo(0, 0); ctx.lineTo(32, -14); ctx.moveTo(0, 0); ctx.lineTo(-32, -14); ctx.stroke();
    }
  },
  {
    id: 'osmanthus', cat: 'flora', name: '秋分金桂', defaultColor: '#F5D678',
    draw(ctx, col) {
      ctx.strokeStyle = '#5B4631'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-45, 35); ctx.quadraticCurveTo(0, 5, 45, -35); ctx.stroke();
      [[-20, 18], [-12, 8], [4, 2], [14, -8], [26, -18], [18, -24], [-4, -4]].forEach(([x, y]) => {
        ctx.fillStyle = col;
        for (let i = 0; i < 4; i++) {
          const a = (i * 90 * Math.PI) / 180;
          ctx.beginPath(); ctx.arc(x + Math.cos(a) * 4.5, y + Math.sin(a) * 4.5, 3.8, 0, Math.PI * 2); ctx.fill();
        }
      });
    }
  },
  {
    id: 'chrysanthemum', cat: 'flora', name: '寒露秋菊', defaultColor: '#EBB64D',
    draw(ctx, col) {
      for (let i = 0; i < 12; i++) {
        const a = (i * 30 * Math.PI) / 180;
        ctx.save(); ctx.rotate(a);
        ctx.fillStyle = col; ctx.globalAlpha = i % 2 === 0 ? 0.95 : 0.72;
        ctx.beginPath(); ctx.ellipse(0, -32, 7.5, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1; ctx.fillStyle = '#B84A27'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
    }
  },
  {
    id: 'maple_leaf', cat: 'flora', name: '霜降丹枫', defaultColor: '#D64535',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -56); ctx.lineTo(12, -20); ctx.lineTo(48, -34); ctx.lineTo(25, -2);
      ctx.lineTo(54, 16); ctx.lineTo(18, 22); ctx.lineTo(24, 46); ctx.lineTo(0, 28);
      ctx.lineTo(-24, 46); ctx.lineTo(-18, 22); ctx.lineTo(-54, 16); ctx.lineTo(-25, -2);
      ctx.lineTo(-48, -34); ctx.lineTo(-12, -20); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,250,240,0.65)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(0, 56); ctx.stroke();
    }
  },
  {
    id: 'plum_blossom', cat: 'flora', name: '岁寒红梅', defaultColor: '#C83E31',
    draw(ctx, col) {
      ctx.strokeStyle = '#1E242B'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-55, 38); ctx.lineTo(0, 8); ctx.lineTo(52, -32); ctx.stroke();
      [[-24, 22, 13], [16, -6, 16], [42, -26, 11]].forEach(([x, y, r]) => {
        ctx.fillStyle = col;
        for (let i = 0; i < 5; i++) {
          const a = (i * 72 * Math.PI) / 180;
          ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.56, r * 0.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#F6D77B'; ctx.beginPath(); ctx.arc(x, y, r * 0.28, 0, Math.PI * 2); ctx.fill();
      });
    }
  },

  // ================= 2. 飞禽灵物 (10) =================
  {
    id: 'carp', cat: 'fauna', name: '负冰锦鲤', defaultColor: '#E06D53',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-46, 12); ctx.quadraticCurveTo(-4, -36, 36, 6); ctx.quadraticCurveTo(-4, 18, -46, 12); ctx.fill();
      ctx.beginPath(); ctx.moveTo(32, 4); ctx.lineTo(56, -16); ctx.lineTo(50, 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFFDF8'; ctx.beginPath(); ctx.arc(-22, 2, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  },
  {
    id: 'swallow', cat: 'fauna', name: '春分双燕', defaultColor: '#212A2E',
    draw(ctx, col) {
      [[-18, -14, 1], [18, 18, -0.85]].forEach(([ox, oy, sc]) => {
        ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, Math.abs(sc));
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(-36, -6); ctx.quadraticCurveTo(-4, -28, 22, -2); ctx.quadraticCurveTo(-2, 4, -22, 24); ctx.quadraticCurveTo(-12, 2, -36, -6); ctx.fill();
        ctx.fillStyle = '#FFFDF8'; ctx.beginPath(); ctx.ellipse(-4, -4, 8, 4, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
    }
  },
  {
    id: 'wild_geese', cat: 'fauna', name: '南飞雁阵', defaultColor: '#FFFDF8',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
      [[-36, 14, 1], [-12, -2, 1.1], [16, -18, 1.2], [32, 4, 0.9], [4, 22, 0.85]].forEach(([x, y, s]) => {
        ctx.beginPath();
        ctx.moveTo(x - 14 * s, y + 4 * s);
        ctx.quadraticCurveTo(x - 5 * s, y - 8 * s, x, y);
        ctx.quadraticCurveTo(x + 5 * s, y - 8 * s, x + 14 * s, y + 4 * s);
        ctx.stroke();
      });
    }
  },
  {
    id: 'magpie', cat: 'fauna', name: '小寒喜鹊', defaultColor: '#1E272E',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(-6, 4, 24, 14, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-24, -10, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-34, -11); ctx.lineTo(-44, -8); ctx.lineTo(-33, -6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(14, 6); ctx.lineTo(52, 26); ctx.stroke();
      ctx.fillStyle = '#FFFDF8'; ctx.beginPath(); ctx.ellipse(-4, 7, 13, 7, -0.2, 0, Math.PI * 2); ctx.fill();
    }
  },
  {
    id: 'fireflies', cat: 'fauna', name: '大暑夜萤', defaultColor: '#FBE178',
    draw(ctx, col) {
      [[-32, -22, 6], [10, -34, 8], [34, -4, 5], [-16, 18, 7], [22, 28, 6], [0, -2, 9]].forEach(([x, y, r]) => {
        ctx.fillStyle = col; ctx.globalAlpha = 0.25;
        ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      });
    }
  },
  {
    id: 'frog', cat: 'fauna', name: '初夏鸣蛙', defaultColor: '#6FB06E',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 10, 26, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-12, -8, 8, 0, Math.PI * 2); ctx.arc(12, -8, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1F2421';
      ctx.beginPath(); ctx.arc(-12, -9, 3.5, 0, Math.PI * 2); ctx.arc(12, -9, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-24, 18); ctx.quadraticCurveTo(-38, 28, -22, 34); ctx.moveTo(24, 18); ctx.quadraticCurveTo(38, 28, 22, 34); ctx.stroke();
    }
  },
  {
    id: 'butterfly', cat: 'fauna', name: '春风彩蝶', defaultColor: '#F2B880',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(-20, -14, 24, 18, -0.45, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(20, -14, 24, 18, 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.ellipse(-16, 16, 16, 14, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(16, 16, 16, 14, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = '#2B2420'; ctx.fillRect(-2.5, -24, 5, 48);
    }
  },
  {
    id: 'crane', cat: 'fauna', name: '云间仙鹤', defaultColor: '#FFFDF8',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 6, 26, 11, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(-48, -38, -54, -8); ctx.quadraticCurveTo(-24, 10, -10, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.quadraticCurveTo(46, -42, 54, -12); ctx.quadraticCurveTo(22, 10, 8, 0); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(48, -14); ctx.stroke();
      ctx.fillStyle = '#C83E31'; ctx.beginPath(); ctx.arc(46, -16, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  },
  {
    id: 'deer', cat: 'fauna', name: '至日麋鹿', defaultColor: '#D9A76A',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(0, 12, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-16, 6); ctx.lineTo(-24, -18); ctx.lineTo(-34, -22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-22, -20); ctx.lineTo(-16, -42); ctx.moveTo(-19, -32); ctx.lineTo(-8, -38); ctx.moveTo(-24, -20); ctx.lineTo(-32, -40); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-14, 20); ctx.lineTo(-16, 46); ctx.moveTo(14, 20); ctx.lineTo(18, 46); ctx.stroke();
    }
  },
  {
    id: 'cicada', cat: 'fauna', name: '清夏鸣蝉', defaultColor: '#8FB996',
    draw(ctx, col) {
      ctx.fillStyle = '#3B4A3E'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col; ctx.globalAlpha = 0.72;
      ctx.beginPath(); ctx.ellipse(-16, 8, 12, 34, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(16, 8, 12, 34, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  },

  // ================= 3. 天文历法 (10) =================
  {
    id: 'ecliptic_ring', cat: 'astro', name: '黄道星轨环', defaultColor: '#F3D27A',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      for (let i = 0; i < 12; i++) {
        const a = (i * 30 * Math.PI) / 180;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 44, Math.sin(a) * 44); ctx.lineTo(Math.cos(a) * 54, Math.sin(a) * 54); ctx.stroke();
      }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(36, -34, 6, 0, Math.PI * 2); ctx.fill();
    }
  },
  {
    id: 'gnomon', cat: 'astro', name: '登封圭表台', defaultColor: '#FFFDF8',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-54, 34); ctx.lineTo(54, 34); ctx.stroke();
      ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-26, 34); ctx.lineTo(-26, -34); ctx.stroke();
      ctx.strokeStyle = '#C83E31'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-26, 34); ctx.lineTo(48, 34); ctx.stroke();
      ctx.fillStyle = '#F2CF78'; ctx.beginPath(); ctx.arc(-44, -42, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(242,207,120,0.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(-44, -42); ctx.lineTo(48, 34); ctx.stroke(); ctx.setLineDash([]);
    }
  },
  {
    id: 'sundial', cat: 'astro', name: '赤道日晷', defaultColor: '#F4CE78',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 12, 46, 26, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 12, 34, 18, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -34); ctx.stroke();
      ctx.strokeStyle = '#B83B2A'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(28, 18); ctx.stroke();
    }
  },
  {
    id: 'full_moon', cat: 'astro', name: '清辉明月', defaultColor: '#FFF9E8',
    draw(ctx, col) {
      ctx.fillStyle = col; ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fill();
    }
  },
  {
    id: 'equinox_disc', cat: 'astro', name: '昼夜均分轮', defaultColor: '#F0C569',
    draw(ctx, col) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 44, -Math.PI / 2, Math.PI / 2); ctx.fill();
      ctx.fillStyle = '#1E2C36'; ctx.beginPath(); ctx.arc(0, 0, 44, Math.PI / 2, Math.PI * 1.5); ctx.fill();
      ctx.strokeStyle = '#FFFDF8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
    }
  },
  {
    id: 'radiant_sun', cat: 'astro', name: '夏至骄阳', defaultColor: '#F5B84B',
    draw(ctx, col) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2.5;
      for (let i = 0; i < 16; i++) {
        const a = (i * 22.5 * Math.PI) / 180;
        const r2 = i % 2 === 0 ? 52 : 42;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32); ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke();
      }
    }
  },
  {
    id: 'constellation', cat: 'astro', name: '北斗星宿', defaultColor: '#FFFDF8',
    draw(ctx, col) {
      const pts = [[-48, -16], [-26, -12], [-8, -2], [12, 8], [16, 28], [42, 24], [46, 2]];
      ctx.strokeStyle = col; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.8;
      ctx.beginPath(); pts.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = col;
      pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill(); });
    }
  },
  {
    id: 'armillary', cat: 'astro', name: '浑天仪环', defaultColor: '#E8C56E',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, 44, 16, 0.35, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, 16, 44, 0.35, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    }
  },
  {
    id: 'rainbow', cat: 'astro', name: '清明虹霓', defaultColor: '#E9B97A',
    draw(ctx, col) {
      [col, '#E48A78', '#8FC4AE'].forEach((c, idx) => {
        ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.globalAlpha = 0.78;
        ctx.beginPath(); ctx.arc(0, 28, 52 - idx * 9, Math.PI, 0); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
  },
  {
    id: 'auspicious_cloud', cat: 'astro', name: '处暑祥云', defaultColor: '#FFFDF8',
    draw(ctx, col) {
      ctx.fillStyle = col; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(-24, 6, 16, 0, Math.PI * 2); ctx.arc(0, -4, 22, 0, Math.PI * 2); ctx.arc(26, 6, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-26, 6, 54, 16);
      ctx.globalAlpha = 1;
    }
  },

  // ================= 4. 山水气象 (10) =================
  {
    id: 'mountains', cat: 'nature', name: '层峦远山', defaultColor: '#2B424D',
    draw(ctx, col) {
      ctx.fillStyle = col; ctx.globalAlpha = 0.65;
      ctx.beginPath(); ctx.moveTo(-62, 36); ctx.lineTo(-24, -22); ctx.lineTo(10, 10); ctx.lineTo(36, -34); ctx.lineTo(62, 36); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.92;
      ctx.beginPath(); ctx.moveTo(-62, 36); ctx.lineTo(-34, 2); ctx.lineTo(-2, 22); ctx.lineTo(24, -6); ctx.lineTo(62, 36); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
  },
  {
    id: 'terraces', cat: 'nature', name: '农耕梯田', defaultColor: '#568B64',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 5;
      for (let i = 0; i < 5; i++) {
        const y = -22 + i * 14;
        ctx.globalAlpha = 0.45 + i * 0.12;
        ctx.beginPath(); ctx.moveTo(-58, y + 6); ctx.quadraticCurveTo(0, y - 14, 58, y + 6); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  },
  {
    id: 'water_ripples', cat: 'nature', name: '雨水涟漪', defaultColor: '#DCECF2',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.2;
      [18, 34, 52].forEach((rx, i) => {
        ctx.globalAlpha = 0.9 - i * 0.25;
        ctx.beginPath(); ctx.ellipse(0, 0, rx, rx * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
  },
  {
    id: 'thunder_waves', cat: 'nature', name: '惊蛰声波', defaultColor: '#E5B95C',
    draw(ctx, col) {
      ctx.strokeStyle = col;
      [14, 28, 42, 56].forEach((r, i) => {
        ctx.lineWidth = i === 0 ? 3 : 1.8; ctx.globalAlpha = 0.95 - i * 0.2;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    }
  },
  {
    id: 'rain_streaks', cat: 'nature', name: '斜织春雨', defaultColor: '#E2F0F5',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      [[-36, -34], [-12, -46], [14, -30], [36, -40], [-24, 4], [4, -4], [28, 8]].forEach(([x, y]) => {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 14, y + 36); ctx.stroke();
      });
    }
  },
  {
    id: 'snowflake', cat: 'nature', name: '六棱雪花', defaultColor: '#FFFFFF',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i * 60 * Math.PI) / 180;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 46, Math.sin(a) * 46); ctx.stroke();
        const bx = Math.cos(a) * 30, by = Math.sin(a) * 30;
        ctx.beginPath();
        ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a + 0.65) * 14, by + Math.sin(a + 0.65) * 14);
        ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a - 0.65) * 14, by + Math.sin(a - 0.65) * 14);
        ctx.stroke();
      }
    }
  },
  {
    id: 'frost_crystal', cat: 'nature', name: '霜降寒晶', defaultColor: '#E6F2F8',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * 60 * Math.PI) / 180;
        const x = Math.cos(a) * 44, y = Math.sin(a) * 44;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * 60 * Math.PI) / 180;
        ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
      }
      ctx.stroke();
    }
  },
  {
    id: 'dew_drops', cat: 'nature', name: '白露珠光', defaultColor: '#FFFFFF',
    draw(ctx, col) {
      [[-24, -12, 13], [12, -20, 17], [-6, 20, 15], [30, 14, 10]].forEach(([x, y, r]) => {
        ctx.fillStyle = col; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
  },
  {
    id: 'ice_facets', cat: 'nature', name: '水泽冰纹', defaultColor: '#CFE2F0',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2;
      ctx.globalAlpha = 0.25;
      ctx.beginPath(); ctx.moveTo(-54, 12); ctx.lineTo(-10, -24); ctx.lineTo(20, 6); ctx.lineTo(-22, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, 6); ctx.lineTo(54, -16); ctx.lineTo(42, 30); ctx.lineTo(-22, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  },
  {
    id: 'wind_ribbons', cat: 'nature', name: '季风清流', defaultColor: '#FFFDF8',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      [-22, 0, 22].forEach((y, i) => {
        ctx.beginPath(); ctx.moveTo(-54, y + 6); ctx.quadraticCurveTo(-12, y - 16, 28, y + 4); ctx.quadraticCurveTo(46, y + 12, 54 - i * 8, y - 8); ctx.stroke();
      });
    }
  },

  // ================= 5. 人文邮政 (10) =================
  {
    id: 'lantern', cat: 'culture', name: '岁终红灯', defaultColor: '#D44234',
    draw(ctx, col) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 32, 38, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#F5CF6B'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 37, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#F5CF6B'; ctx.fillRect(-14, -44, 28, 8); ctx.fillRect(-14, 36, 28, 8);
      ctx.strokeStyle = '#F5CF6B'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(0, 60); ctx.stroke();
    }
  },
  {
    id: 'persimmon', cat: 'culture', name: '事事如意柿', defaultColor: '#E36C34',
    draw(ctx, col) {
      [[-14, 6, 24], [20, 14, 20]].forEach(([x, y, r]) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#4A6340'; ctx.beginPath(); ctx.ellipse(x, y - r * 0.8, r * 0.42, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      });
    }
  },
  {
    id: 'teacup', cat: 'culture', name: '谷雨青瓷茶', defaultColor: '#A8D0C2',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-34, -4); ctx.quadraticCurveTo(-28, 36, 0, 36); ctx.quadraticCurveTo(28, 36, 34, -4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#FFFDF8'; ctx.lineWidth = 2; ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.moveTo(-10, -14); ctx.quadraticCurveTo(-16, -28, -8, -42); ctx.moveTo(10, -14); ctx.quadraticCurveTo(16, -28, 8, -42); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  },
  {
    id: 'umbrella', cat: 'culture', name: '烟雨油纸伞', defaultColor: '#D97B66',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-50, 8); ctx.quadraticCurveTo(0, -44, 50, 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3E2E24'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 48); ctx.arc(6, 48, 6, Math.PI, 0, true); ctx.stroke();
    }
  },
  {
    id: 'postbox', cat: 'culture', name: '时令邮筒', defaultColor: '#2E6B4E',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(0, -22, 24, Math.PI, 0); ctx.lineTo(24, 44); ctx.lineTo(-24, 44); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFFDF8'; ctx.fillRect(-14, -14, 28, 6);
      ctx.strokeStyle = '#FFFDF8'; ctx.lineWidth = 2; ctx.strokeRect(-14, 2, 28, 20);
    }
  },
  {
    id: 'envelope', cat: 'culture', name: '见字如面信封', defaultColor: '#FAF3E3',
    draw(ctx, col) {
      ctx.fillStyle = col; ctx.fillRect(-44, -28, 88, 56);
      ctx.strokeStyle = '#8C7B66'; ctx.lineWidth = 2.5; ctx.strokeRect(-44, -28, 88, 56);
      ctx.beginPath(); ctx.moveTo(-44, -28); ctx.lineTo(0, 6); ctx.lineTo(44, -28); ctx.stroke();
      ctx.fillStyle = '#B83B2A'; ctx.beginPath(); ctx.arc(0, 6, 8, 0, Math.PI * 2); ctx.fill();
    }
  },
  {
    id: 'paper_plane', cat: 'culture', name: '数智传书纸鸢', defaultColor: '#FFFDF8',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(48, -28); ctx.lineTo(-46, -2); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.72;
      ctx.beginPath(); ctx.moveTo(48, -28); ctx.lineTo(-10, 12); ctx.lineTo(4, 34); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
  },
  {
    id: 'scroll', cat: 'culture', name: '农书古籍卷轴', defaultColor: '#EFE3CA',
    draw(ctx, col) {
      ctx.fillStyle = col; ctx.fillRect(-38, -28, 76, 56);
      ctx.fillStyle = '#8C5E3C'; ctx.fillRect(-46, -34, 10, 68); ctx.fillRect(36, -34, 10, 68);
      ctx.strokeStyle = '#7A6855'; ctx.lineWidth = 1.6;
      [-18, 0, 18].forEach(x => { ctx.beginPath(); ctx.moveTo(x, -18); ctx.lineTo(x, 18); ctx.stroke(); });
    }
  },
  {
    id: 'postmark_ring', cat: 'culture', name: '古典日戳虚环', defaultColor: '#B83B2A',
    draw(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-32, -10); ctx.lineTo(32, -10); ctx.moveTo(-32, 10); ctx.lineTo(32, 10); ctx.stroke();
      ctx.fillStyle = col; ctx.font = 'bold 13px serif'; ctx.textAlign = 'center'; ctx.fillText('时令日戳', 0, 5);
    }
  },
  {
    id: 'warm_stove', cat: 'culture', name: '立冬围炉', defaultColor: '#D9663B',
    draw(ctx, col) {
      ctx.fillStyle = '#3B3632'; ctx.beginPath(); ctx.moveTo(-34, 4); ctx.lineTo(34, 4); ctx.lineTo(24, 38); ctx.lineTo(-24, 38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 2, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F7C95C'; ctx.beginPath(); ctx.arc(-6, -12, 8, 0, Math.PI * 2); ctx.arc(8, -16, 10, 0, Math.PI * 2); ctx.fill();
    }
  },

  // ================= 6. 吉语闲章 (8) =================
  ...([
    ['seal_shunshi', '顺时'],
    ['seal_suian', '岁安'],
    ['seal_jianzi', '见字\n如面'],
    ['seal_yaji', '方寸\n雅集'],
    ['seal_chunqi', '春祺'],
    ['seal_xiaan', '夏安'],
    ['seal_qiusui', '秋绥'],
    ['seal_dongxi', '冬禧']
  ].map(([id, text]) => ({
    id, cat: 'seal', name: `闲章·${text.replace('\n', '')}`, defaultColor: '#B83B2A',
    draw(ctx, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.roundRect(-28, -28, 56, 56, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(255,253,248,0.85)'; ctx.lineWidth = 2;
      ctx.strokeRect(-22, -22, 44, 44);
      ctx.fillStyle = '#FFFDF8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const lines = text.split('\n');
      if (lines.length === 1) {
        ctx.font = 'bold 21px serif';
        ctx.fillText(lines[0], 0, 2);
      } else {
        ctx.font = 'bold 17px serif';
        ctx.fillText(lines[0], 0, -10);
        ctx.fillText(lines[1], 0, 11);
      }
    }
  })))
];

// 6 套一键灵感预设模板（首推「长春惊蛰·桃枝落雪」两地物候混搭情境）
window.DIY_TEMPLATES = [
  {
    name: '★ 长春惊蛰·桃枝落雪',
    palette: 'qingdai', pattern: 'ecliptic', frame: 'classic',
    title: '惊蛰', deg: '345°', subtitle: '你那边的桃花开了吗？', code: '长春→南方',
    items: [
      { stickerId: 'thunder_drum', x: 205, y: 270, scale: 1.55, rot: 0, color: '#D8B66E', opacity: 0.9 },
      { stickerId: 'peach_branch', x: 300, y: 445, scale: 2.65, rot: -6, color: '#F6B8C0', opacity: 1 },
      { stickerId: 'snowflake', x: 405, y: 310, scale: 0.92, rot: 15, color: '#FFFFFF', opacity: 0.92 },
      { stickerId: 'snowflake', x: 165, y: 505, scale: 0.58, rot: 30, color: '#FFFFFF', opacity: 0.75 },
      { stickerId: '__custom_seal__', sealText: '长春雪', sealStyle: 'baiwen', x: 448, y: 585, scale: 0.9, rot: -8, color: '#B83B2A', opacity: 0.95 }
    ]
  },
  {
    name: '异地冬至·复卦消寒',
    palette: 'xuandian', pattern: 'snow', frame: 'ecliptic',
    title: '冬至', deg: '270°', subtitle: '一阳来复 · 九九消寒待春归', code: 'DIY-22',
    items: [
      { stickerId: 'fu_hexagram', x: 300, y: 265, scale: 1.3, rot: 0, color: '#E8C56E', opacity: 0.95 },
      { stickerId: 'plum_blossom', x: 295, y: 450, scale: 2.4, rot: 4, color: '#D14536', opacity: 0.98 },
      { stickerId: 'lantern', x: 175, y: 345, scale: 0.72, rot: 0, color: '#D44234', opacity: 0.92 },
      { stickerId: '__custom_seal__', sealText: '岁安', sealStyle: 'zhuwen', x: 445, y: 588, scale: 0.88, rot: -10, color: '#B83B2A', opacity: 0.95 }
    ]
  },
  {
    name: '芒种双境',
    palette: 'maijin', pattern: 'contours', frame: 'split',
    title: '芒种', deg: '75°', subtitle: '北收冬麦 · 南插新秧', code: 'DIY-09',
    items: [
      { stickerId: 'wheat', x: 215, y: 285, scale: 1.9, rot: 12, color: '#FCE69B', opacity: 0.95 },
      { stickerId: 'wheat', x: 350, y: 290, scale: 2.1, rot: 8, color: '#FFF0B8', opacity: 0.9 },
      { stickerId: 'rice_seedling', x: 230, y: 525, scale: 1.6, rot: 0, color: '#9BE0A8', opacity: 0.95 },
      { stickerId: 'rice_seedling', x: 385, y: 535, scale: 1.45, rot: 0, color: '#86D195', opacity: 0.9 },
      { stickerId: 'seal_shunshi', x: 445, y: 595, scale: 0.85, rot: -8, color: '#B83B2A', opacity: 0.95 }
    ]
  },
  {
    name: '白露望月',
    palette: 'bailu', pattern: 'ricepaper', frame: 'moon',
    title: '白露', deg: '165°', subtitle: '露从今夜白 · 鸿雁南飞', code: 'DIY-15',
    items: [
      { stickerId: 'full_moon', x: 210, y: 275, scale: 1.45, rot: 0, color: '#FFFDF5', opacity: 0.95 },
      { stickerId: 'wild_geese', x: 365, y: 315, scale: 1.4, rot: -4, color: '#FFFDF8', opacity: 0.92 },
      { stickerId: 'mountains', x: 300, y: 510, scale: 3.4, rot: 0, color: '#273A45', opacity: 0.82 },
      { stickerId: 'dew_drops', x: 315, y: 440, scale: 1.7, rot: 0, color: '#FFFFFF', opacity: 0.9 },
      { stickerId: 'seal_qiusui', x: 442, y: 590, scale: 0.85, rot: -12, color: '#B83B2A', opacity: 0.95 }
    ]
  },
  {
    name: '大雪测影',
    palette: 'xuandian', pattern: 'snow', frame: 'ecliptic',
    title: '大雪', deg: '255°', subtitle: '登封高表测影 · 瑞雪兆丰年', code: 'DIY-21',
    items: [
      { stickerId: 'ecliptic_ring', x: 300, y: 360, scale: 2.7, rot: 0, color: '#E8C56E', opacity: 0.48 },
      { stickerId: 'gnomon', x: 285, y: 455, scale: 2.5, rot: 0, color: '#FFFDF8', opacity: 1 },
      { stickerId: 'plum_blossom', x: 405, y: 305, scale: 1.5, rot: 12, color: '#D14536', opacity: 0.96 },
      { stickerId: 'snowflake', x: 165, y: 285, scale: 0.72, rot: 15, color: '#FFFFFF', opacity: 0.82 },
      { stickerId: 'seal_dongxi', x: 445, y: 590, scale: 0.85, rot: -8, color: '#B83B2A', opacity: 0.95 }
    ]
  },
  {
    name: '宣纸素雅',
    palette: 'xuanzhi', pattern: 'grid', frame: 'arch',
    title: '见字如面', deg: '0°', subtitle: '尺素传情 · 方寸见四时', code: 'DIY-00',
    items: [
      { stickerId: 'crane', x: 295, y: 340, scale: 2.1, rot: -8, color: '#28464B', opacity: 0.9 },
      { stickerId: 'plum_blossom', x: 240, y: 510, scale: 2.2, rot: 4, color: '#B83B2A', opacity: 0.95 },
      { stickerId: 'postmark_ring', x: 415, y: 525, scale: 1.15, rot: -14, color: '#B83B2A', opacity: 0.75 },
      { stickerId: 'seal_jianzi', x: 165, y: 265, scale: 0.9, rot: 0, color: '#B83B2A', opacity: 0.95 }
    ]
  }
];

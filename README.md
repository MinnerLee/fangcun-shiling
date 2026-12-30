# 方寸时令 · Fangcun Shiling

> 数智时代二十四节气交互邮票与时空图谱  
> 《ICT与艺术》课程项目 —— 数智时代邮政 / 邮票的价值再创（就是为了完成小组作业）

把邮票和二十四节气这两种“记录时间的媒介”结合起来，用 NFC、信息可视化、生成艺术、Web Audio 和电子邮件协议，重新激活邮票的四个基因：**方寸边界、邮戳、寄递、集邮**。

## 在线体验

纯前端、零依赖，直接用浏览器打开 `index.html` 就能运行（离线可用）。

启用 GitHub Pages 后可在线访问：https://minnerlee.github.io/fangcun-shiling/

## 五大模块：赏 · 悟 · 创 · 印 · 寄

| 模块 | 说明 |
| :--- | :--- |
| **时空集邮册**（赏） | 24 节气黄道圆盘 / 邮票矩阵双视图，南北气候教学示意曲线图谱；2026 年采用香港天文台精确交节时刻表（超出区间按常见公历日期估算） |
| **方寸苏醒**（悟） | 24 枚宋画工笔概念邮票叠加物候艺术化动效：惊蛰春雷、芒种风场、白露凝露、大雪圭表测影；3D 翻转典籍暗纹；24 篇「票面设计解码」；Web Audio 节气声景 |
| **方寸工坊 DIY**（创） | 用户自创邮票：7 大类 68 枚中式矢量贴纸、12 套中国色、8 种底纹、6 种画框、6 套模板；支持自刻朱文/白文闲章、本地照片中式滤镜、透明 PNG 贴纸上传、毛笔手写签名、竖排题跋、字体切换、邮戳叠加预览与双面 NFC 打印卡导出 |
| **气象邮戳台**（印） | 手动设定城市经纬度、气温与天气主题（演示参数），用算法生成晴 / 雨 / 风 / 雪 / 雾五种几何邮戳（640×640 PNG） |
| **节气慢递**（寄） | 贴上官方或自创邮票、盖上气象邮戳，可保存至本机浏览器信箱（明文记录，无远端自动投递），或导出标准 MIME `.eml` 邮件草稿（RFC 2047 折叠主题 + `text/plain` 备份 + CID 内嵌双图，支持桌面邮件客户端打开查看/编辑） |

> **说明与边界**：本作品为《ICT与艺术》课程非官方概念交互邮票原型，票面太阳黄经度数为天文视觉刻度，非邮政面值或邮资；24 枚基础插画为 AI 辅助绘制并经人工精修。当前版本为纯前端静态原型，气象邮戳与模拟 NFC 为本地演示参数，实体 NFC 贴纸读取与桌面邮件客户端导入需在对应真机/客户端实测。

## 目录结构

```
├── index.html            主交互原型（五模块 + ?stamp / ?mail / ?diy 深链）
├── stamps_gallery.html   24 枚邮票全集图鉴
├── stamp/<id>/           24 枚邮票独立数字微展厅（lichun ～ dahan，NFC 专属展页）
├── s/01/ ～ s/24/        24 条可维护的 NFC 固定短链跳转页（采用 49 字节 URL 写入 NTAG215/213）
├── app.js                主逻辑（可视化、动效、声景、邮戳、.eml 导出）
├── data.js               24 节气数据（黄经、精确交节表、三候、古籍、先贤、气候）
├── design_stories.js     24 枚邮票「票面设计解码」策展导览文案
├── stamp_culture.js      24 枚邮票六大深度文化底蕴库（星宿卦象、诗词赏析、博物对照、民俗食单、传统色卡、书信灵感）
├── stamp_page.js / .css  24 个独立数字微展厅共用交互与展陈引擎
├── diy_assets.js         方寸工坊素材库（7 大类 68 枚贴纸、6 套模板等）
├── diy_studio.js         方寸工坊设计台引擎
├── styles.css            全局样式
├── stamps/
│   ├── sheets/           四季大版张（春夏秋冬各 6 枚）
│   └── ai/               24 枚宋画工笔单票 PNG（统一 600×800）
└── docs/                 方案介绍、讲解文案、邮票档案总表
```

## NFC 实体邮票与 24 枚独立微展厅网址

每枚实体邮票背面可贴装 **NTAG215 / NTAG213** NFC 贴纸，推荐写入**可维护的 NFC 固定短链（采用 49 字节 URL 作为标签写入内容，轻触后跳转至对应展页，保持短链地址不变时可更新跳转目标）**：

| 序号 | 节气 | 黄经 | 推荐写入 NFC 短链 | 独立微展厅直达地址 |
| :--- | :--- | :--- | :--- | :--- |
| 01 | 立春 | 315° | `https://minnerlee.github.io/fangcun-shiling/s/01/` | `…/stamp/lichun/` |
| 02 | 雨水 | 330° | `https://minnerlee.github.io/fangcun-shiling/s/02/` | `…/stamp/yushui/` |
| 03 | ★ 惊蛰 | 345° | `https://minnerlee.github.io/fangcun-shiling/s/03/` | `…/stamp/jingzhe/` |
| 04 | 春分 | 0° | `https://minnerlee.github.io/fangcun-shiling/s/04/` | `…/stamp/chunfen/` |
| 05 | 清明 | 15° | `https://minnerlee.github.io/fangcun-shiling/s/05/` | `…/stamp/qingming/` |
| 06 | 谷雨 | 30° | `https://minnerlee.github.io/fangcun-shiling/s/06/` | `…/stamp/guyu/` |
| 07 | 立夏 | 45° | `https://minnerlee.github.io/fangcun-shiling/s/07/` | `…/stamp/lixia/` |
| 08 | 小满 | 60° | `https://minnerlee.github.io/fangcun-shiling/s/08/` | `…/stamp/xiaoman/` |
| 09 | ★ 芒种 | 75° | `https://minnerlee.github.io/fangcun-shiling/s/09/` | `…/stamp/mangzhong/` |
| 10 | 夏至 | 90° | `https://minnerlee.github.io/fangcun-shiling/s/10/` | `…/stamp/xiazhi/` |
| 11 | 小暑 | 105° | `https://minnerlee.github.io/fangcun-shiling/s/11/` | `…/stamp/xiaoshu/` |
| 12 | 大暑 | 120° | `https://minnerlee.github.io/fangcun-shiling/s/12/` | `…/stamp/dashu/` |
| 13 | 立秋 | 135° | `https://minnerlee.github.io/fangcun-shiling/s/13/` | `…/stamp/liqiu/` |
| 14 | 处暑 | 150° | `https://minnerlee.github.io/fangcun-shiling/s/14/` | `…/stamp/chushu/` |
| 15 | ★ 白露 | 165° | `https://minnerlee.github.io/fangcun-shiling/s/15/` | `…/stamp/bailu/` |
| 16 | 秋分 | 180° | `https://minnerlee.github.io/fangcun-shiling/s/16/` | `…/stamp/qiufen/` |
| 17 | 寒露 | 195° | `https://minnerlee.github.io/fangcun-shiling/s/17/` | `…/stamp/hanlu/` |
| 18 | 霜降 | 210° | `https://minnerlee.github.io/fangcun-shiling/s/18/` | `…/stamp/shuangjiang/` |
| 19 | 立冬 | 225° | `https://minnerlee.github.io/fangcun-shiling/s/19/` | `…/stamp/lidong/` |
| 20 | 小雪 | 240° | `https://minnerlee.github.io/fangcun-shiling/s/20/` | `…/stamp/xiaoxue/` |
| 21 | ★ 大雪 | 255° | `https://minnerlee.github.io/fangcun-shiling/s/21/` | `…/stamp/daxue/` |
| 22 | 冬至 | 270° | `https://minnerlee.github.io/fangcun-shiling/s/22/` | `…/stamp/dongzhi/` |
| 23 | 小寒 | 285° | `https://minnerlee.github.io/fangcun-shiling/s/23/` | `…/stamp/xiaohan/` |
| 24 | 大寒 | 300° | `https://minnerlee.github.io/fangcun-shiling/s/24/` | `…/stamp/dahan/` |

> 仍兼容旧版主站深链：`?stamp=jingzhe`（直达总馆「方寸苏醒」）、`?mail=jingzhe`（带该票与寄语开场白进入慢递）、`?diy=jingzhe`（以该票为底图进入工坊二创）。

## 技术栈

HTML5 / CSS3 / 原生 JavaScript · SVG / Canvas 可视化 · Canvas 粒子与生成艺术 · Web Audio API · MIME `multipart/related` 邮件编码 · localStorage

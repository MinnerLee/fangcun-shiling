# 方寸时令 · Fangcun Shiling

> 数智时代二十四节气交互邮票与时空图谱  
> 《ICT与艺术》课程项目 —— 数智时代邮政 / 邮票的价值再创

把邮票和二十四节气这两种“记录时间的媒介”结合起来，用 NFC、信息可视化、生成艺术、Web Audio 和电子邮件协议，重新激活邮票的四个基因：**方寸边界、邮戳、寄递、集邮**。

## 在线体验

纯前端、零依赖，直接用浏览器打开 `index.html` 就能运行（离线可用）。

启用 GitHub Pages 后可在线访问：https://minnerlee.github.io/fangcun-shiling/

## 五大模块：赏 · 悟 · 创 · 印 · 寄

| 模块 | 说明 |
| :--- | :--- |
| **时空集邮册**（赏） | 24 节气黄道圆盘 / 邮票矩阵双视图，南北气温与降水交互图谱 |
| **方寸苏醒**（悟） | 24 枚木版画邮票叠加实时物候动效：惊蛰春雷、芒种麦浪、白露凝露、大雪圭表测影；3D 翻转典籍暗纹；Web Audio 节气声景 |
| **方寸工坊 DIY**（创） | 用户自己设计邮票：6 大类 60 枚矢量素材、12 套中国色、8 种底纹、6 种画框、5 套模板，可拖拽排版并导出透明齿孔 PNG |
| **气象邮戳台**（印） | 根据经纬度与天气，用算法生成晴 / 雨 / 风 / 雪 / 雾五种几何邮戳 |
| **节气慢递**（寄） | 贴上官方或自创邮票、盖上气象邮戳，导出符合 RFC 5322 标准的 `.eml` 邮件（邮票以 CID 内嵌），用邮件客户端双击即可发送 |

## 目录结构

```
├── index.html            主交互原型
├── stamps_gallery.html   24 枚邮票全集图鉴
├── app.js                主逻辑（可视化、动效、声景、邮戳、.eml 导出）
├── data.js               24 节气数据（黄经、三候、古籍、先贤、气候）
├── diy_assets.js         方寸工坊素材库
├── diy_studio.js         方寸工坊设计台引擎
├── styles.css            样式
├── stamps/
│   ├── sheets/           四季大版张（春夏秋冬各 6 枚）
│   ├── ai/               24 枚木版画单票 PNG
│   └── *.svg             24 枚参数化矢量单票
└── docs/                 方案介绍、讲解文案、邮票档案总表
```

## NFC 实体邮票

在实体邮票背面贴 NTAG215 NFC 贴纸，写入带参数的网址即可“一碰唤醒”对应节气：

```
https://minnerlee.github.io/fangcun-shiling/index.html?stamp=jingzhe
```

可用的节气 ID：`lichun` `yushui` `jingzhe` `chunfen` `qingming` `guyu` `lixia` `xiaoman` `mangzhong` `xiazhi` `xiaoshu` `dashu` `liqiu` `chushu` `bailu` `qiufen` `hanlu` `shuangjiang` `lidong` `xiaoxue` `daxue` `dongzhi` `xiaohan` `dahan`

## 技术栈

HTML5 / CSS3 / 原生 JavaScript · SVG / Canvas 可视化 · Canvas 粒子与生成艺术 · Web Audio API · MIME `multipart/related` 邮件编码 · localStorage

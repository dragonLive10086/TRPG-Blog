// 生成本仓库的 index.html：博客式首页，一个期团一篇。
// 版式参照主流博客主题的首页：Hexo Butterfly（横幅、封面左右交替的文章卡、侧栏卡片：站点卡、公告、分类、标签、站点资讯）、
// Hexo Fluid（封面配文字、#标签）、Hugo Stack（卡片加侧栏小部件）。只借版式，不用它们的代码和素材。
// 期团从本仓库里的战役记录网页自动找：<战役>/<n期团>/战役记录/【战役记录】<战役> <n期团>.html，拷进来就会出现在首页。
// 封面取各战役主题（板头底、板头字、衬字体、底板纹理、徽记），期团名取期团样式文件，两者都在资料库「数据管理/团报相关」下；
// 正文从各期团战役记录网页里嵌入的数据只读摘出：回数、最新一回回名、游戏内当前时间、概要第一段、在队角色、各类条数。不改战役记录网页。
// 用法（在本仓库根目录）：node 生成首页.js
//   可选参数：node 生成首页.js [主题数据根] [战役记录网页根] [输出文件]
//   默认：主题数据根 ../TRPG-Library/数据管理/团报相关，网页根为本仓库，输出本仓库 index.html
//   「首页更新于」写生成当天的日期，所以每次生成只有这一处会变。
const fs = require('fs'), path = require('path');
const 本 = __dirname;
const [主题根 = path.join(本, '..', 'TRPG-Library', '数据管理', '团报相关'), 记录根 = 本, 出 = path.join(本, 'index.html')] = process.argv.slice(2);
// 已知战役的顺序和 50×50 徽记；新战役没写在这里时排在后面，徽记取主题数据里的板头主图
const 已知 = [
  { 名: '深水城：龙金劫',
    徽: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 50 50'><g transform='translate(4 4) scale(.42)'><circle cx='50' cy='50' r='46' fill='#B8892B'/><circle cx='50' cy='50' r='36' fill='none' stroke='#6D4D17' stroke-width='4'/><path d='M36 26v48m0-44 29 14-29 10m12-6 19 25' fill='none' stroke='#6D4D17' stroke-width='6'/></g></svg>` },
  { 名: '歪曲之月',
    徽: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 50 50'><g transform='translate(-2 2) scale(.5)'><path d='M67 4C36 8 20 33 29 59S62 94 84 80C57 85 39 65 41 45C42 26 50 13 67 4Z' fill='#B8CDD7'/><path d='M65 8C49 20 43 29 43 43' fill='none' stroke='#D6E1E4' stroke-width='3'/></g></svg>` },
  { 名: '溟渊的呼唤',
    徽: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 50 50'><g transform='translate(1 1) scale(.4)'><circle cx='60' cy='60' r='58' fill='#B74036' opacity='0.13'/><circle cx='60' cy='60' r='50' fill='#B74036'/><circle cx='60' cy='60' r='49.5' fill='none' stroke='#C66A5D' stroke-opacity='0.4' stroke-width='2'/></g></svg>` },
  { 名: '风骸岛之龙',
    徽: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 50 50'><g transform='translate(-75 16) scale(.5)'><path d='M0 60 28 54 60 56 95 43 131 45 158 29 184 30 184 16 193 16 193 9 202 9 202 16 214 16 214 30 228 30 228 20 237 20 237 30 254 30 254 37 282 37 305 46 329 45 351 51 385 50 420 60Z' fill='#56646B'/></g></svg>` },
];
const 读 = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const 图 = s => 'url("data:image/svg+xml,' + encodeURIComponent(s).replace(/'/g, '%27') + '")';
const 转义 = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// 主色按 sRGB 通道乘 0.60，和主题里故事线到线索那条线的派生法一样
const 深一档 = hex => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.6).toString(16).padStart(2, '0')).join('').toUpperCase();
// 网页路径照资料库「团报相关」下的原样：<战役>/<期团>/战役记录/【战役记录】<战役> <期团>.html
const 相对 = (战役, 期团) => [战役, 期团, '战役记录', '【战役记录】' + 战役 + ' ' + 期团 + '.html'];
const 链接 = (战役, 期团) => 相对(战役, 期团).join('/').replace(/ /g, '%20');
function 记录数据(战役, 期团) {
  const h = fs.readFileSync(path.join(记录根, ...相对(战役, 期团)), 'utf8');
  const m = h.match(/<script[^>]*id="数据"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error(战役 + ' ' + 期团 + ' 找不到嵌入数据');
  return JSON.parse(m[1]);
}
const 数 = x => Array.isArray(x) ? x.length : x && typeof x === 'object' ? Object.keys(x).length : 0;
const 读或空 = p => fs.existsSync(p) ? 读(p) : {};

// 找网页根下有哪些期团：只认路径和文件名都照上面格式的
const 找到 = new Map();
for (const 战役 of fs.readdirSync(记录根, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('.')).map(d => d.name)) {
  for (const 期 of fs.readdirSync(path.join(记录根, 战役), { withFileTypes: true }).filter(d => d.isDirectory() && /^\d+期团$/.test(d.name)).map(d => d.name)) {
    if (fs.existsSync(path.join(记录根, ...相对(战役, 期)))) { if (!找到.has(战役)) 找到.set(战役, []); 找到.get(战役).push(期); }
  }
}
if (!找到.size) throw new Error('在 ' + 记录根 + ' 下没找到战役记录网页');
const 顺 = 名 => { const i = 已知.findIndex(c => c.名 === 名); return i < 0 ? 已知.length : i; };
const 战役们 = [...找到.keys()].sort((a, b) => 顺(a) - 顺(b) || a.localeCompare(b, 'zh'))
  .map(名 => ({ 名, 期团: 找到.get(名).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)), 徽: 已知.find(c => c.名 === 名)?.徽 }));

// 小图标：只作装饰，读屏跳过
const 标 = {
  回: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3.5h4.5a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 0-1.5-1.5H2zM14 3.5H9.5A1.5 1.5 0 0 0 8 5v8a1.5 1.5 0 0 1 1.5-1.5H14z"/></svg>',
  名: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 14V2.5M3.5 3h8l-1.8 2.8L11.5 8.5h-8"/></svg>',
  时: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2.2A6 6 0 1 0 13.8 9.8 4.7 4.7 0 0 1 10.5 2.2z"/></svg>',
};

let 样式们 = '', 文章们 = '', 幅条 = '', 目录 = '', 云 = '', 期团总 = 0, 回总 = 0, 线索总 = 0, 序 = 0;
战役们.forEach((c, i) => {
  const 主题 = 读或空(path.join(主题根, c.名, '战役记录网页主题.json')), v = 主题.变量 || {}, 形 = 主题.图形 || {}, 键 = 't' + (i + 1);
  if (!主题.变量) console.warn('没找到主题数据，用素色：' + c.名);
  const 徽 = c.徽 || 形.板头主图;
  样式们 += `.${键}{--头底:${v.板头底 || v.牌底 || '#2B3036'};--头字:${v.板头字 || v.牌字 || '#F4F5F6'};--头距:${v.板头字距 || '0px'};--衬:${v.衬 || 'var(--宋)'};--纸:${v.纸 || '#FBFBFA'};--墨:${v.墨 || '#191C20'};--灰:${v.灰 || '#596069'};--金:${v.金 || '#596069'};--圆:${v.圆角 || '0px'};--底色:${v.烛光 || '#9AA1A8'};--底图:${形.底板纹理 ? 图(形.底板纹理) : 'none'};--徽:${徽 ? 图(徽) : 'none'}}\n`;
  幅条 += `<span class="幅条 ${键}"><span class="幅徽"></span></span>`;
  目录 += `<li><a class="目 ${键}" href="#c${i + 1}"><span class="目徽" aria-hidden="true"></span><span class="目名">${转义(c.名)}</span><span class="目数">${c.期团.length}</span></a></li>`;
  c.期团.forEach((期, j) => {
    期团总++; 序++;
    const 样 = 读或空(path.join(主题根, c.名, 期, '战役记录网页样式.json')), D = 记录数据(c.名, 期);
    回总 += +D.N || 0; 线索总 += 数(D.C);
    const 别名 = 样.名称 && 样.名称 !== c.名 ? 样.名称 : '';
    const 条 = 样.期团主色 ? `--条:${深一档(样.期团主色)};` : '';
    const 首段 = String(D.gist || '').split('\n').map(s => s.trim()).find(Boolean) || '';
    const 回名 = D.R && D.R[D.N] ? D.R[D.N] : '';
    const 号 = `p${i + 1}-${j + 1}`, 址 = 链接(c.名, 期), 标题 = c.名 + '　' + 期;
    const 队 = (D.partyNow || []).map(n => `<li>#${转义(n)}</li>`).join('');
    (D.partyNow || []).forEach(n => { 云 += `<a class="${键}" href="#${号}" title="${转义(标题)}">${转义(n)}</a>`; });
    文章们 += `<article class="文 ${键}" id="${号}" style="${条}" aria-labelledby="${号}t">
${j === 0 ? `<span class="锚" id="c${i + 1}"></span>` : ''}<a class="封" href="${址}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><span class="封头">${转义(c.名)}</span><span class="封面"><span class="封签"><b>${转义(期)}</b>${别名 ? `<small>${转义(别名)}</small>` : ''}</span></span></a>
<div class="文体">
<h2 id="${号}t"><a href="${址}" target="_blank" rel="noopener">${转义(标题)}<span class="隐">（新标签页打开）</span></a></h2>
<p class="元"><span>${标.回}已跑 ${D.N} 回</span>${回名 ? `<span>${标.名}最新一回「${转义(回名)}」</span>` : ''}<span>${标.时}游戏内 ${转义(D.now)}</span></p>
<p class="摘">${转义(首段)}</p>
${队 ? `<ul class="签" aria-label="在队角色">${队}</ul>` : ''}
<p class="计"><span>${数(D.S)} 条故事线</span><span>${数(D.C)} 条线索</span><span>${数(D.I)} 件未决事项</span><span>${数(D.O)} 个对象术语</span></p>
</div>
</article>
`;
  });
});
const 今 = new Date(), 日期 = 今.getFullYear() + '-' + String(今.getMonth() + 1).padStart(2, '0') + '-' + String(今.getDate()).padStart(2, '0');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>战役记录</title>
<meta name="description" content="各期团的战役记录：跑过的人物、线索和故事线，按回次回看。">
<style>
*{box-sizing:border-box;margin:0;padding:0}
:root{--页:#EEF0F2;--卡:#FFFFFF;--字:#1D2126;--次:#67707A;--线:#DDE1E5;--签:#F1F3F5;--影:0 3px 10px rgba(30,38,46,.07);--影重:0 10px 26px rgba(30,38,46,.16);--黑:"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif;--宋:"Noto Serif SC","Source Han Serif SC","Songti SC","SimSun",serif}
@media (prefers-color-scheme:dark){:root{--页:#15181C;--卡:#1F2328;--字:#E4E7EA;--次:#9AA3AD;--线:#30363D;--签:#282D33;--影:0 3px 10px rgba(0,0,0,.35);--影重:0 10px 26px rgba(0,0,0,.55)}}
html{scroll-behavior:smooth}
body{background:var(--页);color:var(--字);font:400 15px/1.7 var(--黑)}
a{color:inherit;text-decoration:none}
a:focus-visible{outline:3px solid #3B82C4;outline-offset:3px;border-radius:4px}
.隐{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
${样式们}
/* 横幅：四个战役的底板并排作墙，上面压站名 */
.横幅{position:relative;height:clamp(340px,60vh,580px);overflow:hidden;color:#fff}
.幅墙{position:absolute;inset:0;display:grid;grid-template-columns:repeat(${战役们.length},1fr)}
.幅条{display:flex;justify-content:center;padding-top:clamp(64px,13vh,120px);background:var(--底图) 0 0/100% 100% no-repeat,var(--底色)}
.幅徽{width:clamp(48px,7vw,96px);height:clamp(48px,7vw,96px);background:var(--徽) center/contain no-repeat;opacity:.85}
.横幅::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,12,16,.5) 0,rgba(10,12,16,.25) 40%,rgba(10,12,16,.7) 100%)}
.导航{position:absolute;z-index:2;top:0;left:0;right:0;display:flex;align-items:center;justify-content:space-between;gap:16px;max-width:1200px;margin:0 auto;padding:18px 28px}
.站名{font:700 18px/1 var(--宋);letter-spacing:2px}
.导航 ul{display:flex;gap:22px;list-style:none;font-size:14px}
.导航 a:hover{text-decoration:underline;text-underline-offset:6px}
.幅字{position:absolute;z-index:2;left:0;right:0;top:62%;transform:translateY(-50%);padding:0 24px;text-align:center;text-shadow:0 2px 12px rgba(0,0,0,.45)}
.幅字 h1{font:700 clamp(40px,6vw,64px)/1.15 var(--宋);letter-spacing:.2em;margin-right:-.2em}
.幅字 p{margin-top:14px;font-size:clamp(14px,1.6vw,17px);letter-spacing:1px;opacity:.92}
.往下{position:absolute;z-index:2;left:50%;bottom:22px;width:36px;height:36px;margin-left:-18px;display:grid;place-items:center;border-radius:50%;animation:浮 2s ease-in-out infinite}
.往下 svg{width:26px;height:26px;fill:none;stroke:#fff;stroke-width:2}
@keyframes 浮{50%{transform:translateY(6px)}}
/* 主体：左边文章，右边侧栏卡片 */
.身{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:24px;max-width:1200px;margin:0 auto;padding:32px 28px 64px}
.流{display:flex;flex-direction:column;gap:22px}
.文{position:relative;display:grid;grid-template-columns:44% minmax(0,1fr);min-height:270px;overflow:hidden;border-radius:12px;background:var(--卡);box-shadow:var(--影);transition:box-shadow .25s}
.文:nth-of-type(even){grid-template-columns:minmax(0,1fr) 44%}
.文:nth-of-type(even) .封{order:2}
.文:hover{box-shadow:var(--影重)}
.锚{position:absolute;top:-24px}
.封{display:flex;flex-direction:column;overflow:hidden}
.封头{display:flex;align-items:center;min-height:46px;padding:0 14px 0 52px;background:var(--徽) 4px 3px/40px 40px no-repeat,var(--头底);color:var(--头字);font:700 15px/1.3 var(--衬);letter-spacing:var(--头距)}
.封面{flex:1;display:flex;align-items:center;justify-content:center;min-height:180px;background:var(--底图) 0 0/100% 100% no-repeat,var(--底色);transition:transform .5s}
.文:hover .封面{transform:scale(1.05)}
.封签{display:flex;flex-direction:column;align-items:flex-start;min-width:130px;padding:10px 18px 10px 22px;border-radius:var(--圆);background:var(--纸);color:var(--墨);box-shadow:inset 5px 0 0 var(--条,var(--金)),0 3px 8px rgba(0,0,0,.3)}
.封签 b{font:700 20px/1.3 var(--衬)}
.封签 small{color:var(--灰);font-size:12px}
.文体{display:flex;flex-direction:column;justify-content:center;min-width:0;padding:26px 30px}
.文体 h2{font:700 23px/1.4 var(--宋)}
.文体 h2 a{transition:color .2s}
.文体 h2 a:hover{color:#3B82C4}
.元{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:8px;color:var(--次);font-size:13px}
.元 span{display:inline-flex;align-items:center;gap:5px}
.元 svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linejoin:round}
.摘{margin-top:12px;font:400 15px/1.85 var(--宋);text-align:justify;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.签{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px;list-style:none;font-size:12.5px}
.签 li{padding:1px 10px;border-radius:999px;background:var(--签);color:var(--次)}
.计{display:flex;flex-wrap:wrap;gap:2px 14px;margin-top:12px;color:var(--次);font-size:12px}
/* 侧栏卡片 */
.侧{display:flex;flex-direction:column;gap:20px}
.卡{padding:20px 22px;border-radius:12px;background:var(--卡);box-shadow:var(--影)}
.卡 h3{display:flex;align-items:center;gap:8px;margin-bottom:12px;font:700 15px/1.4 var(--宋);letter-spacing:1px}
.卡 h3::before{content:"";width:4px;height:14px;border-radius:2px;background:var(--字)}
.站卡{text-align:center}
.站徽{display:grid;grid-template-columns:repeat(${Math.min(战役们.length, 4)},40px);justify-content:center;gap:6px}
.站徽 span{width:40px;height:40px;border-radius:50%;background:var(--徽) center/34px 34px no-repeat,var(--头底);box-shadow:0 0 0 2px var(--卡)}
.站卡 b{display:block;margin-top:12px;font:700 20px/1.3 var(--宋);letter-spacing:2px}
.站卡 p{margin-top:6px;color:var(--次);font-size:13px}
.站计{display:grid;grid-template-columns:repeat(3,1fr);margin-top:16px}
.站计 div{display:flex;flex-direction:column}
.站计 dt{order:2;color:var(--次);font-size:12px}
.站计 dd{font:700 20px/1.3 var(--宋)}
.卡 > p{color:var(--次);font-size:13.5px;line-height:1.8}
.目录{list-style:none}
.目{display:flex;align-items:center;gap:10px;padding:7px 8px;margin:0 -8px;border-radius:8px;transition:background .2s}
.目:hover{background:var(--签)}
.目徽{flex:none;width:28px;height:28px;border-radius:6px;background:var(--徽) center/24px 24px no-repeat,var(--头底)}
.目名{flex:1;font-size:14px}
.目数{color:var(--次);font-size:12px}
.云{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13.5px}
.云 a{display:inline-flex;align-items:center;gap:5px;color:var(--次);transition:color .2s}
.云 a::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--金)}
.云 a:hover{color:var(--字)}
.资讯{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;font-size:13px}
.资讯 dt{color:var(--次)}
.资讯 dd{text-align:right}
.页脚{padding:28px 20px 36px;color:var(--次);font-size:13px;text-align:center}
.回顶{position:fixed;right:20px;bottom:20px;width:40px;height:40px;display:grid;place-items:center;border-radius:50%;background:var(--卡);box-shadow:var(--影重);opacity:0;pointer-events:none;transition:opacity .3s}
.回顶.现{opacity:1;pointer-events:auto}
.回顶 svg{width:20px;height:20px;fill:none;stroke:var(--字);stroke-width:2}
@media (max-width:1000px){.身{grid-template-columns:1fr}.侧{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));align-items:start}}
@media (max-width:720px){.导航{padding:14px 18px}.导航 ul{gap:14px;font-size:13px}.身{padding:20px 14px 48px}.文,.文:nth-of-type(even){grid-template-columns:1fr;min-height:0}.文:nth-of-type(even) .封{order:0}.封面{min-height:130px}.文体{padding:18px 18px 20px}.文体 h2{font-size:20px}.摘{-webkit-line-clamp:4}}
@media (max-width:420px){.站名{display:none}.导航{justify-content:center}}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.往下{animation:none}.封面,.文,.回顶{transition:none}.文:hover .封面{transform:none}}
</style>
</head>
<body>
<header class="横幅" id="top">
<nav class="导航" aria-label="站内"><a class="站名" href="#top">战役记录</a><ul><li><a href="#期团">期团</a></li><li><a href="#战役">战役</a></li><li><a href="#角色">角色</a></li><li><a href="#关于">关于</a></li></ul></nav>
<div class="幅墙" aria-hidden="true">${幅条}</div>
<div class="幅字"><h1>战役记录</h1><p>各期团跑过的人物、线索和故事线，按回次回看</p></div>
<a class="往下" href="#期团" aria-label="往下看期团"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></a>
</header>
<div class="身" id="期团">
<main class="流">
${文章们}</main>
<aside class="侧">
<section class="卡 站卡"><div class="站徽" aria-hidden="true">${战役们.slice(0, 4).map((c, i) => `<span class="t${i + 1}"></span>`).join('')}</div><b>战役记录</b><p>跑团各期团的人物、线索和故事线</p>
<dl class="站计"><div><dt>战役</dt><dd>${战役们.length}</dd></div><div><dt>期团</dt><dd>${期团总}</dd></div><div><dt>回</dt><dd>${回总}</dd></div></dl></section>
<section class="卡" id="关于"><h3>关于</h3><p>点开一个期团，可以按回次看当时出现的线索，打开人物、故事线和未决事项的详情。战役记录在新标签页打开，这一页留着，随时回来换别的期团。</p></section>
<section class="卡" id="战役"><h3>战役</h3><ul class="目录">${目录}</ul></section>
<section class="卡" id="角色"><h3>在队角色</h3><div class="云">${云}</div></section>
<section class="卡"><h3>站点资讯</h3><dl class="资讯"><dt>期团</dt><dd>${期团总} 个</dd><dt>已跑</dt><dd>${回总} 回</dd><dt>线索</dt><dd>${线索总} 条</dd><dt>首页更新于</dt><dd>${日期}</dd></dl></section>
</aside>
</div>
<footer class="页脚">© ${今.getFullYear()} 战役记录</footer>
<a class="回顶" href="#top" aria-label="回到顶部"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></a>
<script>(()=>{const b=document.querySelector('.回顶'),f=()=>b.classList.toggle('现',scrollY>400);addEventListener('scroll',f,{passive:true});f();})();</script>
</body>
</html>
`;
fs.writeFileSync(出, html);
console.log('ok', html.length, '期团', 期团总);

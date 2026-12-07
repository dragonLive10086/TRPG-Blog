// 生成本仓库的 index.html：博客式首页，一个期团一篇。
// 期团从本仓库里的战役记录网页自动找：<战役>/<n期团>/战役记录/【战役记录】<战役> <n期团>.html，拷进来就会出现在首页。
// 封面取各战役主题（板头底、板头字、衬字体、底板纹理、徽记），期团名取期团样式文件，两者都在资料库「数据管理/团报相关」下；
// 正文从各期团战役记录网页里嵌入的数据只读摘出：回数、最新一回回名、游戏内当前时间、概要第一段、在队角色、各类条数。不改战役记录网页。
// 用法（在本仓库根目录）：node 生成首页.js
//   可选参数：node 生成首页.js [主题数据根] [战役记录网页根] [输出文件]
//   默认：主题数据根 ../TRPG-Library/数据管理/团报相关，网页根为本仓库，输出本仓库 index.html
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

let 样式们 = '', 文章们 = '', 目录 = '', 期团总 = 0;
战役们.forEach((c, i) => {
  const 主题 = 读或空(path.join(主题根, c.名, '战役记录网页主题.json')), v = 主题.变量 || {}, 形 = 主题.图形 || {}, 键 = 't' + (i + 1);
  if (!主题.变量) console.warn('没找到主题数据，用素色：' + c.名);
  const 徽 = c.徽 || 形.板头主图;
  样式们 += `.${键}{--头底:${v.板头底 || v.牌底 || '#2B3036'};--头字:${v.板头字 || v.牌字 || '#F4F5F6'};--头距:${v.板头字距 || '0px'};--衬:${v.衬 || 'var(--宋)'};--纸:${v.纸 || '#FBFBFA'};--墨:${v.墨 || '#191C20'};--灰:${v.灰 || '#596069'};--金:${v.金 || '#596069'};--圆:${v.圆角 || '0px'};--底色:${v.烛光 || '#9AA1A8'};--底图:${形.底板纹理 ? 图(形.底板纹理) : 'none'};--徽:${徽 ? 图(徽) : 'none'}}\n`;
  目录 += `<li><a class="目 ${键}" href="#c${i + 1}"><span class="目徽" aria-hidden="true"></span><span class="目名">${转义(c.名)}</span><span class="目数">${c.期团.length} 个期团</span></a></li>`;
  c.期团.forEach((期, j) => {
    期团总++;
    const 样 = 读或空(path.join(主题根, c.名, 期, '战役记录网页样式.json')), D = 记录数据(c.名, 期);
    const 别名 = 样.名称 && 样.名称 !== c.名 ? 样.名称 : '';
    const 条 = 样.期团主色 ? `--条:${深一档(样.期团主色)};` : '';
    const 首段 = String(D.gist || '').split('\n').map(s => s.trim()).find(Boolean) || '';
    const 回名 = D.R && D.R[D.N] ? D.R[D.N] : '';
    const 队 = (D.partyNow || []).map(n => `<li>${转义(n)}</li>`).join('');
    const 址 = 链接(c.名, 期), 标题 = c.名 + '　' + 期;
    文章们 += `<article class="文 ${键}"${j === 0 ? ` id="c${i + 1}"` : ''} style="${条}" aria-labelledby="a${i + 1}-${j + 1}">
<a class="封" href="${址}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><span class="封头">${转义(c.名)}</span><span class="封面"><span class="封签"><b>${转义(期)}</b>${别名 ? `<small>${转义(别名)}</small>` : ''}</span></span></a>
<div class="文体">
<h2 id="a${i + 1}-${j + 1}"><a href="${址}" target="_blank" rel="noopener">${转义(标题)}<span class="隐">（新标签页打开）</span></a></h2>
<p class="元"><span>已跑 ${D.N} 回${回名 ? `，最新一回「${转义(回名)}」` : ''}</span><span>游戏内 ${转义(D.now)}</span></p>
<p class="摘">${转义(首段)}</p>
${队 ? `<div class="队"><span class="队名">在队</span><ul>${队}</ul></div>` : ''}
<p class="计"><span>${数(D.S)} 条故事线</span><span>${数(D.C)} 条线索</span><span>${数(D.I)} 件未决事项</span><span>${数(D.O)} 个对象术语</span></p>
<a class="开" href="${址}" target="_blank" rel="noopener">打开战役记录<span class="隐">（新标签页打开）</span></a>
</div>
</article>
`;
  });
});

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>战役记录</title>
<meta name="description" content="各期团的战役记录：跑过的人物、线索和故事线，按回次回看。">
<style>
*{box-sizing:border-box;margin:0;padding:0}
:root{--页:#E8EAEC;--面:#F6F7F8;--字:#191C20;--次:#596069;--线:#C8CDD2;--黑:"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif;--宋:"Noto Serif SC","Source Han Serif SC","Songti SC","SimSun",serif}
html{scroll-behavior:smooth}
body{background:var(--页);color:var(--字);font:400 15px/1.7 var(--黑)}
a{color:inherit}
.隐{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.页框{max-width:1120px;margin:0 auto;padding:0 28px}
.刊头{padding:64px 0 28px;border-bottom:2px solid var(--字)}
.刊头 h1{font:700 48px/1.15 var(--宋);letter-spacing:4px}
.刊头 p{margin-top:12px;max-width:34em;color:var(--次);font-size:16px}
.刊头 .总{margin-top:18px;display:flex;gap:20px;color:var(--次);font-size:13px}
.身{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:56px;padding:40px 0 80px}
.流{display:flex;flex-direction:column;gap:40px}
${样式们}.文{display:grid;grid-template-columns:260px minmax(0,1fr);gap:28px;scroll-margin-top:24px}
.封{display:flex;flex-direction:column;align-self:start;overflow:hidden;border-radius:4px;text-decoration:none;box-shadow:0 1px 2px rgba(20,24,28,.22),0 12px 24px -14px rgba(20,24,28,.5)}
.封头{display:flex;align-items:center;min-height:44px;padding:0 12px 0 50px;background:var(--徽) 3px 2px/40px 40px no-repeat,var(--头底);color:var(--头字);font:700 15px/1.3 var(--衬);letter-spacing:var(--头距)}
.封面{display:flex;align-items:center;justify-content:center;height:150px;background:var(--底图) 0 0/100% 100% no-repeat,var(--底色)}
.封签{display:flex;flex-direction:column;align-items:flex-start;min-width:120px;padding:10px 16px 10px 20px;border-radius:var(--圆);background:var(--纸);color:var(--墨);box-shadow:inset 5px 0 0 var(--条,var(--金)),0 2px 6px rgba(0,0,0,.3);transition:transform .15s}
.封签 b{font:700 19px/1.3 var(--衬)}
.封签 small{color:var(--灰);font-size:12px}
.文:hover .封签{transform:translateY(-2px) rotate(-1deg)}
.文体{min-width:0;padding-top:2px}
.文体 h2{font:700 24px/1.35 var(--宋)}
.文体 h2 a{text-decoration:none}
.文体 h2 a:hover{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px}
.元{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:6px;color:var(--次);font-size:13px}
.摘{margin-top:12px;font:400 15.5px/1.9 var(--宋);text-align:justify;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden}
.队{display:flex;align-items:baseline;gap:10px;margin-top:14px;font-size:13px}
.队名{flex:none;color:var(--次)}
.队 ul{display:flex;flex-wrap:wrap;gap:6px;list-style:none}
.队 li{padding:1px 9px;border:1px solid var(--线);border-radius:999px;background:var(--面)}
.计{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:12px;color:var(--次);font-size:12.5px}
.开{display:inline-block;margin-top:16px;padding:7px 18px;border:1px solid var(--字);border-radius:3px;font-size:14px;text-decoration:none;transition:background .15s,color .15s}
.开:hover{background:var(--字);color:var(--页)}
a:focus-visible{outline:3px solid #2F6FB5;outline-offset:3px;border-radius:3px}
.侧{align-self:start;position:sticky;top:28px;display:flex;flex-direction:column;gap:32px}
.侧 h3{padding-bottom:8px;border-bottom:1px solid var(--线);font:700 15px/1.4 var(--宋);letter-spacing:2px}
.侧 ul{list-style:none}
.目{display:grid;grid-template-columns:32px minmax(0,1fr);grid-template-rows:auto auto;column-gap:10px;padding:10px 0;border-bottom:1px solid var(--线);text-decoration:none}
.目徽{grid-row:span 2;width:32px;height:32px;border-radius:3px;background:var(--徽) center/30px 30px no-repeat,var(--头底)}
.目名{font:700 15px/1.4 var(--宋)}
.目数{color:var(--次);font-size:12px}
.目:hover .目名{text-decoration:underline;text-underline-offset:4px}
.侧 p{margin-top:12px;color:var(--次);font-size:13.5px;line-height:1.8}
.脚{padding:20px 0 40px;border-top:1px solid var(--线);color:var(--次);font-size:12.5px}
@media (max-width:960px){.身{grid-template-columns:1fr;gap:40px}.侧{position:static;order:-1;gap:20px}.侧 .关{display:none}.侧 ul{display:flex;flex-wrap:wrap;gap:8px}.目{display:flex;align-items:center;gap:8px;padding:6px 12px 6px 6px;border:1px solid var(--线);border-radius:999px;background:var(--面)}.目徽{width:24px;height:24px;border-radius:50%;background-size:22px 22px}.目数{display:none}}
@media (max-width:640px){.页框{padding:0 18px}.刊头{padding-top:40px}.刊头 h1{font-size:36px}.文{grid-template-columns:1fr;gap:16px}.封面{height:120px}.文体 h2{font-size:21px}.摘{-webkit-line-clamp:5}}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.封签,.开{transition:none}.文:hover .封签{transform:none}}
</style>
</head>
<body>
<div class="页框">
<header class="刊头">
<h1>战役记录</h1>
<p>各期团的战役记录：跑过的人物、线索和故事线，都能按回次回看。</p>
<p class="总"><span>${战役们.length} 个战役</span><span>${期团总} 个期团</span></p>
</header>
<div class="身">
<main class="流">
${文章们}</main>
<aside class="侧">
<nav aria-label="战役"><h3>战役</h3><ul>${目录}</ul></nav>
<section class="关"><h3>关于</h3><p>这里收着各期团的战役记录。打开一份，可以按回次看当时出现的线索，打开人物、故事线和未决事项的详情。</p></section>
</aside>
</div>
<footer class="脚">战役记录</footer>
</div>
</body>
</html>
`;
fs.writeFileSync(出, html);
console.log('ok', html.length, '期团', 期团总);

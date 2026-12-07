/* 共用站点脚本：头部同步设配色，其余等DOM就绪；只操作当前页面和配色记录，不发网络请求。
 * 片段采用URLSearchParams语法，单一筛选链接不携带旧页码；浏览器历史由hash原生维护。
 */
(() => {
  'use strict';
  // root、key、media：根元素、配色记录键和系统明暗；preference：当前页手动选择，存储故障时仍保留。
  const root = document.documentElement, key = '冒险者集会所配色', media = matchMedia('(prefers-color-scheme: dark)');
  let preference = null;
  try { const stored = localStorage.getItem(key); if (stored === 'light' || stored === 'dark') preference = stored; } catch {}
  // applyScheme：配色仅在没有明确选择时跟随系统。
  const applyScheme = () => root.setAttribute('data-scheme', preference || (media.matches ? 'dark' : 'light'));
  applyScheme();
  media.addEventListener('change', () => { if (!preference) applyScheme(); });
  addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      preference = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null;
      applyScheme();
    }
  });
  document.addEventListener('DOMContentLoaded', () => {
    // button：JS不可用时保持hidden；切换成功与否都以本页选择为准。
    const button = document.getElementById('换色');
    if (button) {
      button.hidden = false;
      button.addEventListener('click', () => {
        preference = root.getAttribute('data-scheme') === 'dark' ? 'light' : 'dark';
        applyScheme();
        try { localStorage.setItem(key, preference); } catch {}
      });
    }
    // back：回到顶部保持原href，JS开启时使用滚动；尊重减少动态效果设置。
    const back = document.querySelector('.回顶');
    if (back) back.addEventListener('click', event => {
      event.preventDefault();
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    // contents、headings：目录及其实际标题；滚动按标题位置确定最后一个已越过顶部的栏目。
    const contents = [...document.querySelectorAll('.目次 a')];
    const headings = contents.map(link => document.getElementById(link.getAttribute('href').slice(1)));
    const highlight = () => {
      let active = -1;
      headings.forEach((heading, index) => { if (heading && (heading.getBoundingClientRect().top <= 120 || active < 0)) active = index; });
      contents.forEach((link, index) => { if (index === active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current'); });
    };
    if (contents.length) { highlight(); addEventListener('scroll', highlight, { passive: true }); }
    // blog：只在首页启动列表控制；页面原始HTML列出全部文章，脚本没有加载也可浏览。
    const blog = document.getElementById('博客');
    if (!blog) return;
    const cards = [...blog.querySelectorAll('.篇')], list = document.getElementById('文章流'), archive = document.getElementById('归档视图');
    const pager = document.getElementById('分页'), empty = document.getElementById('没有找到'), description = document.getElementById('视图说明');
    const form = document.getElementById('搜索'), search = document.getElementById('搜索词');
    const size = Math.max(1, Number(blog.getAttribute('data-每页')) || 10);
    form.hidden = false;
    // append：动态分页复用HTML模板，不向innerHTML插入数据。
    const append = (parent, template, label, href) => {
      const node = document.getElementById(template).content.firstElementChild.cloneNode(true);
      if (label !== null) node.textContent = label;
      if (href) node.setAttribute('href', href);
      parent.appendChild(node);
    };
    const view = () => {
      // params、known：当前片段与允许键；非法键或非法分类回默认首页。
      let params = new URLSearchParams(location.hash.slice(1));
      const known = new Set(['分类', '期团', '页', '搜', '归档']);
      if ([...params.keys()].some(name => !known.has(name)) || (params.has('分类') && !['战役记录', '进度报告'].includes(params.get('分类')))) params = new URLSearchParams();
      const archived = params.has('归档'), category = params.get('分类') || '', party = params.get('期团') || '', query = params.get('搜') || '';
      const term = query.trim().toLowerCase();
      const filtered = cards.filter(card => (!category || card.getAttribute('data-分类') === category)
        && (!party || card.getAttribute('data-战役') + ' ' + card.getAttribute('data-期团') === party)
        && (!term || (card.querySelector('h2').textContent + '\n' + card.querySelector('.摘').textContent).toLowerCase().includes(term)));
      const pages = Math.ceil(filtered.length / size);
      let page = Number(params.get('页') || 1);
      if (!Number.isInteger(page) || page < 1 || page > pages) page = 1;
      // visible：当前页文章集合；HTML中原头条仅在默认首页第1页出现。
      const visible = new Set(filtered.slice((page - 1) * size, page * size));
      cards.forEach((card, index) => {
        card.hidden = archived || !visible.has(card);
        const featured = !archived && !category && !party && !term && page === 1 && index === 0;
        card.classList.toggle('头条', featured);
        const label = card.querySelector('.头签'); if (label) label.hidden = !featured;
      });
      list.hidden = archived; archive.hidden = !archived;
      empty.hidden = archived || filtered.length > 0;
      pager.hidden = archived || pages <= 1;
      description.hidden = false;
      description.textContent = archived ? '全部文章，按战役和期团归档' : (category || party || (term ? '搜索：' + query : '全部文章')) + ' · ' + filtered.length + ' 篇';
      search.value = query;
      // current：顶栏视图高亮，归档优先。
      document.querySelectorAll('.顶栏 nav a').forEach((link, index) => {
        const current = archived ? index === 3 : category ? index === (category === '战役记录' ? 1 : 2) : index === 0;
        if (current) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
      });
      // href：保留筛选与搜索，只改变页码；页数不写入任何文件。
      const href = number => { const next = new URLSearchParams(params); next.delete('归档'); next.set('页', number); return '#' + next.toString(); };
      const previous = document.getElementById('上一页'), numbers = document.getElementById('页码'), next = document.getElementById('下一页');
      [previous, numbers, next].forEach(node => node.replaceChildren());
      if (page > 1) append(previous, '页码链接', '← 上一页', href(page - 1));
      let last = 0;
      for (let number = 1; number <= pages; number++) if (number === 1 || number === pages || Math.abs(number - page) <= 2) {
        if (last && number - last > 1) append(numbers, '页码间隔', null);
        append(numbers, number === page ? '当前页码' : '页码链接', String(number), number === page ? null : href(number));
        last = number;
      }
      if (page < pages) append(next, '页码链接', '下一页 →', href(page + 1));
    };
    form.addEventListener('submit', event => { event.preventDefault(); location.hash = search.value.trim() ? '搜=' + encodeURIComponent(search.value.trim()) : ''; });
    addEventListener('hashchange', view);
    view();
  });
})();

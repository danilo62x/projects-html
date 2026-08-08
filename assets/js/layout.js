/* ===== Projects layout (three shells) + shared component library =====
   Renders a PUBLIC shell (navbar + footer), an APP shell (sidebar + topbar) for
   app-*.html, or a BLANK shell (auth / 404). Chooses by <body data-shell>.
   Exposes UI.* render helpers (kpiCard, dataTable, kanbanBoard/column/taskCard,
   taskModal, labelPill, priorityPill, avatar/avatarGroup, progressBar, checklist,
   calendarGrid, timelineGantt, tabs, modal, badge, pagination, emptyState, toast)
   and wires theme/lang/menu/native-DnD handlers. Mirrors the React layouts. */
(function (global) {
  const SHELL = (document.body.getAttribute('data-shell') || 'public').toLowerCase();

  function t(key, opts) {
    return global.I18n ? global.I18n.t(key, opts) : key;
  }
  function lang() {
    return global.I18n ? global.I18n.getLang() : 'pt-BR';
  }
  function fmtDate(v) {
    return Data.formatDate(v, lang());
  }
  function fromNow(v) {
    return Data.fromNow(v, lang());
  }

  const LANGS = global.I18n ? global.I18n.LANGUAGES : [{ code: 'pt-BR', flag: '🇧🇷', label: 'Português' }];

  // Load shared scripts once (pwa).
  (function loadScriptsOnce() {
    ['assets/js/pwa.js'].forEach((src) => {
      if (!document.querySelector(`script[src="${src}"]`)) {
        const sc = document.createElement('script');
        sc.src = src;
        document.head.appendChild(sc);
      }
    });
  })();

  // ============================================================
  // Shared render helpers
  // ============================================================
  function langMenu() {
    return LANGS.map(
      (l) =>
        `<button type="button" class="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 ${
          l.code === lang() ? 'font-medium text-brand-600' : 'text-body'
        }" data-action="set-lang" data-lang="${l.code}"><span>${l.flag}</span> ${l.label}${
          l.code === lang() ? icon('check', { size: 14, className: 'ml-auto' }) : ''
        }</button>`
    ).join('');
  }

  function langDropdown(id) {
    return (
      `<div class="relative" id="${id}"><button type="button" data-action="toggle-lang" data-menu="#${id}-menu" aria-label="${t(
        'common.language'
      )}" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-base hover:bg-gray-50 dark:hover:bg-gray-800">${
        LANGS.find((l) => l.code === lang()).flag
      }</button><div id="${id}-menu" class="surface-card absolute right-0 mt-3 w-44 rounded-xl border py-1 shadow-theme-lg hidden z-50">${langMenu()}</div></div>`
    );
  }

  const AVATAR_SIZE = {
    xs: 'h-7 w-7 text-[10px]',
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-16 w-16 text-lg',
  };
  function initials(name) {
    if (!name) return '?';
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => (p[0] || '').toUpperCase())
      .join('');
  }
  // avatar(name, size) or avatar({ src, name, size })
  function avatar(a, size) {
    let src, name;
    if (a && typeof a === 'object') {
      src = a.src;
      name = a.name;
      size = a.size || size;
    } else {
      name = a;
    }
    const dims = AVATAR_SIZE[size] || AVATAR_SIZE.md;
    if (src) {
      return `<img src="${src}" alt="${name || ''}" class="shrink-0 rounded-full object-cover ${dims}"/>`;
    }
    return `<span class="flex shrink-0 items-center justify-center rounded-full bg-brand-500 font-bold text-white ${dims}">${initials(name)}</span>`;
  }

  // avatarGroup(members, { size, max }) — overlapping circle stack.
  function avatarGroup(members, opts) {
    opts = opts || {};
    const size = opts.size || 'xs';
    const max = opts.max || 4;
    const shown = members.slice(0, max);
    const extra = members.length > max ? members.length - max : 0;
    const ring = 'ring-2 ring-[var(--tx-card-bg)]';
    const dims = AVATAR_SIZE[size] || AVATAR_SIZE.xs;
    const items = shown
      .map((m) => `<span class="${ring} inline-block rounded-full">${avatar({ src: m.avatar, name: m.name, size })}</span>`)
      .join('');
    const extraEl = extra
      ? `<span class="${ring} ${dims} flex items-center justify-center rounded-full bg-gray-100 font-medium text-muted dark:bg-gray-700">+${extra}</span>`
      : '';
    return `<div class="flex -space-x-2.5">${items}${extraEl}</div>`;
  }

  const BADGE_COLORS = {
    success: 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500',
    warning: 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500',
    error: 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500',
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400',
    gray: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  };
  function badge(label, color) {
    color = color || 'gray';
    return `<span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
      BADGE_COLORS[color] || BADGE_COLORS.gray
    }">${label}</span>`;
  }

  // labelPill(id, size) — colored pill for a card label.
  function labelPill(id, size) {
    const label = Data.getLabel(id);
    if (!label) return '';
    const pad = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';
    return (
      `<span class="inline-flex items-center gap-1.5 rounded-full font-medium ${pad}" style="background-color:${label.color}1f;color:${label.color}">` +
      `<span class="h-1.5 w-1.5 rounded-full" style="background-color:${label.color}"></span>${t('labels.' + label.nameKey)}</span>`
    );
  }

  const PRIORITY_ICON = { low: 'arrow-down', medium: 'minus', high: 'arrow-up', urgent: 'flag' };
  // priorityPill(priority, { size, iconOnly })
  function priorityPill(priority, opts) {
    opts = opts || {};
    const p = Data.getPriority(priority);
    const size = opts.size || 'md';
    if (opts.iconOnly) {
      return `<span title="${t('priorities.' + p.nameKey)}" style="color:${p.color}" class="inline-flex">${icon(
        PRIORITY_ICON[priority],
        { size: size === 'sm' ? 14 : 16, strokeWidth: 2.4 }
      )}</span>`;
    }
    const pad = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';
    return (
      `<span class="inline-flex items-center gap-1 rounded-full font-medium ${pad}" style="background-color:${p.color}1f;color:${p.color}">` +
      icon(PRIORITY_ICON[priority], { size: size === 'sm' ? 11 : 13, strokeWidth: 2.4 }) +
      t('priorities.' + p.nameKey) +
      `</span>`
    );
  }

  // progressBar(value, { color, showLabel, size })
  function progressBar(value, opts) {
    opts = opts || {};
    const pct = Math.max(0, Math.min(100, value));
    const color = opts.color || '#465fff';
    const h = opts.size === 'sm' ? 'h-1.5' : 'h-2';
    return (
      `<div class="flex items-center gap-2"><div class="w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800 ${h}">` +
      `<div class="${h} rounded-full transition-all" style="width:${pct}%;background-color:${color}"></div></div>` +
      (opts.showLabel ? `<span class="shrink-0 text-xs font-medium text-muted">${pct}%</span>` : '') +
      `</div>`
    );
  }

  const STATS_ACCENT = {
    brand: 'bg-brand-50 text-brand-500 dark:bg-brand-500/15',
    success: 'bg-success-50 text-success-600 dark:bg-success-500/15',
    warning: 'bg-warning-50 text-warning-600 dark:bg-warning-500/15',
    error: 'bg-error-50 text-error-600 dark:bg-error-500/15',
    info: 'bg-blue-light-50 text-blue-light-500 dark:bg-blue-light-500/15',
  };
  // kpiCard(o) — o: { title, value, icon, accent, trend, trendValue }
  function kpiCard(o) {
    const trendUp = o.trend === 'up';
    const trendColor = trendUp ? 'text-success-600' : 'text-error-600';
    const trendIcon = trendUp ? 'trending-up' : 'trending-down';
    return (
      `<div class="surface-card rounded-2xl border p-5">` +
      `<div class="flex items-start justify-between">` +
      `<span class="flex h-11 w-11 items-center justify-center rounded-xl ${STATS_ACCENT[o.accent] || STATS_ACCENT.brand}">${icon(o.icon, { size: 22 })}</span>` +
      (o.trendValue
        ? `<span class="inline-flex items-center gap-1 text-xs font-medium ${trendColor}">${icon(trendIcon, { size: 14 })}${o.trendValue}</span>`
        : '') +
      `</div>` +
      `<p class="mt-4 text-sm text-muted">${o.title}</p>` +
      `<p class="mt-1 text-2xl font-bold text-heading">${o.value}</p>` +
      `</div>`
    );
  }

  function emptyState(o) {
    o = o || {};
    return (
      `<div class="surface-card flex flex-col items-center justify-center rounded-2xl border py-16 text-center">` +
      `<span class="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon(o.icon || 'folder', { size: 28 })}</span>` +
      `<h3 class="mt-5 text-lg font-semibold text-heading">${o.title || ''}</h3>` +
      (o.description ? `<p class="mt-2 max-w-sm text-sm text-muted">${o.description}</p>` : '') +
      (o.action ? `<div class="mt-6">${o.action}</div>` : '') +
      `</div>`
    );
  }

  function breadcrumb(items) {
    const lis = items
      .map((item, i) => {
        const last = i === items.length - 1;
        const content =
          item.href && !last
            ? `<a href="${item.href}" class="text-muted transition hover:text-brand-600 dark:hover:text-brand-400">${item.label}</a>`
            : `<span ${last ? 'aria-current="page"' : ''} class="${last ? 'font-medium text-heading' : 'text-muted'}">${item.label}</span>`;
        const sep = !last ? icon('chevron-right', { size: 14, className: 'text-gray-400' }) : '';
        return `<li class="flex items-center gap-1.5">${content}${sep}</li>`;
      })
      .join('');
    return `<nav aria-label="Breadcrumb"><ol class="flex flex-wrap items-center gap-1.5 text-sm">${lis}</ol></nav>`;
  }

  function pageHeader(o) {
    return (
      `<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">` +
      `<div>` +
      (o.crumbs && o.crumbs.length ? `<div class="mb-2">${breadcrumb(o.crumbs)}</div>` : '') +
      `<h1 class="text-2xl font-bold text-heading">${o.title}</h1>` +
      (o.subtitle ? `<p class="mt-1 text-sm text-muted">${o.subtitle}</p>` : '') +
      `</div>` +
      (o.action ? `<div class="shrink-0">${o.action}</div>` : '') +
      `</div>`
    );
  }

  function switchToggle(checked, attrs) {
    return (
      `<button type="button" role="switch" aria-checked="${!!checked}" ${attrs || ''} class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
        checked ? 'bg-brand-500' : 'bg-gray-300 dark:bg-gray-700'
      }"><span class="inline-block h-4 w-4 transform rounded-full bg-white shadow-theme-xs transition ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }"></span></button>`
    );
  }

  // ---- Kanban ----
  // taskCard(card) — draggable Kanban card.
  function taskCard(card) {
    const st = PM.get();
    const assignees = Query.membersByIds(st.members, card.assigneeIds);
    const pct = Query.checklistPercent(card);
    const overdue = Query.isOverdue(card.dueDate) && card.list !== 'done';
    const checkDone = card.checklist.filter((i) => i.done).length;

    const labels = card.labelIds.length
      ? `<div class="mb-2 flex flex-wrap gap-1">${card.labelIds.map((id) => labelPill(id, 'sm')).join('')}</div>`
      : '';
    const meta =
      `<div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">` +
      priorityPill(card.priority, { size: 'sm' }) +
      (card.dueDate
        ? `<span class="inline-flex items-center gap-1 ${overdue ? 'text-error-500' : ''}">${icon('calendar', { size: 13 })}${fmtDate(card.dueDate)}</span>`
        : '') +
      (card.checklist.length
        ? `<span class="inline-flex items-center gap-1">${icon('list-checks', { size: 13 })}${checkDone}/${card.checklist.length}</span>`
        : '') +
      (card.comments.length
        ? `<span class="inline-flex items-center gap-1">${icon('message-square', { size: 13 })}${card.comments.length}</span>`
        : '') +
      (card.attachments.length
        ? `<span class="inline-flex items-center gap-1">${icon('paperclip', { size: 13 })}${card.attachments.length}</span>`
        : '') +
      `</div>`;
    const bar =
      card.checklist.length && pct > 0
        ? `<div class="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><div class="h-1.5 rounded-full bg-success-500" style="width:${pct}%"></div></div>`
        : '';
    const foot = assignees.length
      ? `<div class="mt-3 flex items-center justify-end border-t border-themed pt-2.5">${avatarGroup(assignees, { size: 'xs', max: 3 })}</div>`
      : '';

    return (
      `<div draggable="true" data-card-id="${card.id}" class="surface-card cursor-grab rounded-xl border p-3 shadow-theme-xs transition active:cursor-grabbing hover:shadow-theme-md">` +
      labels +
      `<p class="text-sm font-medium text-heading">${card.title}</p>` +
      meta +
      bar +
      foot +
      `</div>`
    );
  }

  // kanbanColumn(list, cards) — one column with header, drop zone and add-card.
  function kanbanColumn(list, cards) {
    const items = cards
      .map((card) => `<div data-card-wrap data-index="${card.order}" data-card-id="${card.id}">${taskCard(card)}</div>`)
      .join('');
    const empty = `<div class="flex flex-1 items-center justify-center rounded-xl border border-dashed border-themed py-6 text-xs text-muted">${t('board.dropHere')}</div>`;
    return (
      `<div data-list="${list.id}" class="flex max-h-full w-72 shrink-0 flex-col rounded-2xl border border-themed bg-card-bg surface-card p-3 transition">` +
      `<div class="mb-3 flex items-center justify-between"><div class="flex items-center gap-2">` +
      `<span class="h-2.5 w-2.5 rounded-full" style="background-color:${list.color}"></span>` +
      `<span class="text-sm font-semibold text-heading">${t('lists.' + list.nameKey)}</span>` +
      `<span class="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-muted dark:bg-gray-800">${cards.length}</span></div>` +
      `<button type="button" data-add-card="${list.id}" class="text-muted transition hover:text-brand-500" aria-label="${t('board.addCard')}">${icon('plus', { size: 16 })}</button></div>` +
      `<div data-list-body class="flex flex-1 flex-col gap-2.5 overflow-y-auto no-scrollbar" style="min-height:60px">${items || empty}</div>` +
      `<button type="button" data-add-card="${list.id}" class="mt-2.5 flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-muted transition hover:bg-gray-50 hover:text-brand-500 dark:hover:bg-white/5">${icon('plus', { size: 15 })} ${t('board.addCard')}</button>` +
      `</div>`
    );
  }

  // kanbanBoard(boardId, filters) — full Kanban with all lists + add-column placeholder.
  function kanbanBoard(boardId, filters) {
    const st = PM.get();
    const filtered = Query.filterCards(st.cards, filters || {});
    const grouped = Query.cardsByList(filtered, boardId);
    const cols = Data.LISTS.map((list) => kanbanColumn(list, grouped[list.id] || [])).join('');
    const addCol =
      `<div class="flex w-72 shrink-0 items-start"><button type="button" disabled title="${t('board.fixedListsHint')}" class="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-themed py-3 text-sm font-medium text-muted opacity-60">${icon('plus', { size: 16 })} ${t('board.addColumn')}</button></div>`;
    return `<div data-board class="flex flex-1 gap-4 overflow-x-auto overflow-y-hidden pb-4">${cols}${addCol}</div>`;
  }

  // ---- Calendar ----
  // calendarGrid(cursor) — monthly grid; cards rendered from PM store by dueDate.
  function calendarGrid(cursor) {
    const st = PM.get();
    const dated = st.cards.filter((c) => c.dueDate);
    const locale = Data.intlLocale(lang());
    const wdFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    const weekdays = Array.from({ length: 7 }, (_, i) => wdFmt.format(new Date(2023, 0, 1 + i)));

    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const start = new Date(year, month, 1 - startOffset);
    const today = new Date();

    const head = weekdays
      .map((d) => `<div class="px-2 py-2.5 text-center text-xs font-semibold uppercase text-muted">${d}</div>`)
      .join('');

    const cells = Array.from({ length: 42 }, (_, i) => {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      const inMonth = date.getMonth() === month;
      const isToday = Query.sameDay(date, today);
      const items = dated.filter((c) => Query.sameDay(new Date(c.dueDate), date));
      const chips = items
        .slice(0, 3)
        .map(
          (c) =>
            `<a href="app-tarefa.html?id=${c.id}" class="block truncate rounded px-1.5 py-0.5 text-[11px] font-medium text-white" style="background-color:${Data.getList(c.list).color}" title="${c.title}">${c.title}</a>`
        )
        .join('');
      const more = items.length > 3 ? `<p class="px-1 text-[11px] text-muted">+${items.length - 3}</p>` : '';
      return (
        `<div class="min-h-[104px] border-b border-r border-themed p-1.5 last:border-r-0 [&:nth-child(7n)]:border-r-0 ${inMonth ? '' : 'bg-gray-50/50 dark:bg-white/[0.02]'}">` +
        `<div class="mb-1 flex justify-end"><span class="flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
          isToday ? 'bg-brand-500 text-white' : inMonth ? 'text-heading' : 'text-gray-400'
        }">${date.getDate()}</span></div>` +
        `<div class="space-y-1">${chips}${more}</div></div>`
      );
    }).join('');

    return (
      `<div class="surface-card overflow-hidden rounded-2xl border">` +
      `<div class="grid grid-cols-7 border-b border-themed">${head}</div>` +
      `<div class="grid grid-cols-7">${cells}</div></div>`
    );
  }

  // ---- Timeline (gantt) ----
  function timelineGantt() {
    const st = PM.get();
    const projects = st.projects;
    const starts = projects.map((p) => new Date(p.createdAt).getTime());
    const ends = projects.map((p) => new Date(p.dueDate).getTime());
    const minD = new Date(Math.min.apply(null, starts));
    const start = new Date(minD.getFullYear(), minD.getMonth(), 1);
    const maxD = new Date(Math.max.apply(null, ends));
    const end = new Date(maxD.getFullYear(), maxD.getMonth() + 1, 1);
    const months = [];
    const cur = new Date(start);
    while (cur < end) {
      months.push(new Date(cur));
      cur.setMonth(cur.getMonth() + 1);
    }
    const min = start.getTime();
    const span = end.getTime() - start.getTime();
    const pct = (t0) => ((t0 - min) / span) * 100;
    const monthFmt = new Intl.DateTimeFormat(Data.intlLocale(lang()), { month: 'short' });

    const header = months
      .map((m) => `<div class="flex-1 text-center text-xs font-medium capitalize text-muted">${monthFmt.format(m)}</div>`)
      .join('');

    const rows = projects
      .map((p) => {
        const startPct = pct(new Date(p.createdAt).getTime());
        const endPct = pct(new Date(p.dueDate).getTime());
        const width = Math.max(2, endPct - startPct);
        const progress = Query.projectProgress(st.cards, p);
        const grid = months.map(() => `<div class="flex-1 border-l border-themed/60 first:border-l-0"></div>`).join('');
        return (
          `<div class="flex items-center"><div class="w-48 shrink-0 pr-3">` +
          `<a href="app-quadro.html?id=${p.id}" class="flex items-center gap-2"><span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white" style="background-color:${p.color}">${p.key}</span>` +
          `<span class="truncate text-sm font-medium text-heading">${p.name}</span></a></div>` +
          `<div class="relative h-9 flex-1"><div class="absolute inset-0 flex">${grid}</div>` +
          `<div class="absolute top-1.5 flex h-6 items-center overflow-hidden rounded-md" style="left:${startPct}%;width:${width}%;background-color:${p.color}33" title="${fmtDate(p.createdAt)} → ${fmtDate(p.dueDate)}">` +
          `<div class="h-full rounded-md" style="width:${progress}%;background-color:${p.color}"></div>` +
          `<span class="absolute left-2 text-[11px] font-medium text-heading">${progress}%</span></div></div></div>`
        );
      })
      .join('');

    return (
      `<div class="surface-card overflow-x-auto rounded-2xl border p-5"><div class="min-w-[760px]">` +
      `<div class="flex border-b border-themed pb-2 pl-48">${header}</div>` +
      `<div class="mt-3 space-y-3">${rows}</div></div></div>`
    );
  }

  // ---- Checklist (interactive, in the task modal/detail) ----
  function checklist(card) {
    const items = card.checklist;
    const done = items.filter((i) => i.done).length;
    const pct = items.length === 0 ? 0 : Math.round((done / items.length) * 100);
    const list = items
      .map(
        (item) =>
          `<li data-check-item class="group flex items-center gap-2.5 rounded-lg px-1 py-1 hover:bg-gray-50 dark:hover:bg-white/5">` +
          `<button type="button" data-check-toggle="${item.id}" class="flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
            item.done ? 'border-success-500 bg-success-500 text-white' : 'border-themed'
          }" aria-pressed="${item.done}">${item.done ? icon('check', { size: 11, strokeWidth: 3 }) : ''}</button>` +
          `<span class="flex-1 text-sm ${item.done ? 'text-muted line-through' : 'text-body'}">${item.text}</span>` +
          `<button type="button" data-check-remove="${item.id}" class="text-gray-400 opacity-0 transition hover:text-error-500 group-hover:opacity-100" aria-label="${t('common.delete')}">${icon('x', { size: 14 })}</button></li>`
      )
      .join('');
    return (
      `<div data-checklist="${card.id}">` +
      `<div class="mb-2 flex items-center justify-between"><span class="text-xs font-medium text-muted">${done}/${items.length} ${t('task.checklistDone')}</span><span class="text-xs font-semibold text-heading">${pct}%</span></div>` +
      progressBar(pct, { size: 'sm', color: '#12b76a' }) +
      `<ul class="mt-3 space-y-1.5">${list}</ul>` +
      `<form data-check-form class="mt-3 flex gap-2"><input data-check-input placeholder="${t('task.checklistPlaceholder')}" class="focus-ring h-9 flex-1 rounded-lg border border-themed bg-transparent px-3 text-sm text-body placeholder:text-muted"/>` +
      `<button type="submit" class="rounded-lg border border-themed px-3 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">${t('common.add')}</button></form>` +
      `</div>`
    );
  }

  function commentList(card) {
    const st = PM.get();
    const me = st.members.find((m) => m.id === st.currentMemberId);
    const list = card.comments.length
      ? card.comments
          .map((cm) => {
            const author = st.members.find((m) => m.id === cm.authorId);
            return (
              `<li class="flex gap-3">${avatar({ src: author && author.avatar, name: author && author.name, size: 'sm' })}` +
              `<div class="flex-1"><div class="flex items-center gap-2"><span class="text-sm font-medium text-heading">${
                author ? author.name : '—'
              }</span><span class="text-xs text-muted">${fromNow(cm.createdAt)}</span></div>` +
              `<p class="mt-0.5 text-sm text-body">${cm.body}</p></div></li>`
            );
          })
          .join('')
      : `<li class="text-sm text-muted">${t('task.noComments')}</li>`;
    return (
      `<div data-comments="${card.id}"><ul class="space-y-4">${list}</ul>` +
      `<form data-comment-form class="mt-4 flex gap-3">${avatar({ src: me && me.avatar, name: me && me.name, size: 'sm' })}` +
      `<div class="relative flex-1"><input data-comment-input placeholder="${t('task.commentPlaceholder')}" class="focus-ring h-10 w-full rounded-lg border border-themed bg-transparent pl-3 pr-10 text-sm text-body placeholder:text-muted"/>` +
      `<button type="submit" class="absolute right-2 top-1/2 -translate-y-1/2 text-brand-500 hover:text-brand-600" aria-label="${t('task.send')}">${icon('send', { size: 18 })}</button></div></form></div>`
    );
  }

  // tabs(items, active) — items: [{ label, icon, content(HTML string) }].
  function tabs(items, active) {
    active = active || 0;
    const heads = items
      .map(
        (it, i) =>
          `<button type="button" data-tab="${i}" class="-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            i === active ? 'border-brand-500 text-brand-600 dark:text-brand-400' : 'border-transparent text-muted hover:border-gray-300 hover:text-body dark:hover:border-gray-700'
          }">${it.icon ? icon(it.icon, { size: 16 }) : ''}${it.label}</button>`
      )
      .join('');
    return (
      `<div data-tabs><div class="flex gap-1 overflow-x-auto border-b border-themed no-scrollbar" role="tablist">${heads}</div>` +
      `<div data-tab-panel class="pt-5 text-sm text-body" role="tabpanel">${items[active] ? items[active].content : ''}</div></div>`
    );
  }

  // modal(id, opts) — opts: { title, body, footer, size }. Hidden by default.
  const MODAL_SIZE = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-5xl' };
  function modal(id, opts) {
    opts = opts || {};
    return (
      `<div id="${id}" class="fixed inset-0 z-[80] hidden" data-modal>` +
      `<div class="absolute inset-0 bg-gray-900/50" data-modal-close></div>` +
      `<div class="relative flex min-h-full items-center justify-center p-4"><div class="surface-card w-full ${
        MODAL_SIZE[opts.size] || MODAL_SIZE.md
      } rounded-2xl border shadow-theme-xl">` +
      `<div class="flex items-center justify-between border-b border-themed px-6 py-4"><h2 class="text-lg font-semibold text-heading">${
        opts.title || ''
      }</h2><button type="button" data-modal-close class="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-heading" aria-label="${t(
        'common.close'
      )}">${icon('x', { size: 20 })}</button></div>` +
      `<div class="px-6 py-5" data-modal-body>${opts.body || ''}</div>` +
      (opts.footer ? `<div class="flex justify-end gap-3 border-t border-themed px-6 py-4" data-modal-footer>${opts.footer}</div>` : '') +
      `</div></div></div>`
    );
  }
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }
  function closeModal(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.add('hidden');
  }

  // dataTable(opts) — opts: { id, columns:[{key,header,sortable,render}], rows, pageSize, searchable, searchKeys }
  const TABLES = {};
  function dataTable(opts) {
    const id = opts.id;
    TABLES[id] = { ...opts, page: 1, sortKey: null, sortDir: 'asc', search: '' };
    return `<div id="${id}" data-table></div>`;
  }
  function pagination(page, pages) {
    if (pages <= 1) return '';
    return (
      `<div class="flex items-center justify-between border-t border-themed px-5 py-3"><span class="text-xs text-muted">${page} / ${pages}</span><div class="flex gap-2"><button type="button" data-table-prev ${
        page <= 1 ? 'disabled' : ''
      } class="flex h-9 items-center gap-1 rounded-lg border border-themed px-3 text-sm text-body disabled:opacity-40">${icon('chevron-right', {
        size: 14,
        className: 'rotate-180',
      })}${t('common.previous')}</button><button type="button" data-table-next ${
        page >= pages ? 'disabled' : ''
      } class="flex h-9 items-center gap-1 rounded-lg border border-themed px-3 text-sm text-body disabled:opacity-40">${t('common.next')}${icon('chevron-right', {
        size: 14,
      })}</button></div></div>`
    );
  }
  function renderTable(id) {
    const cfg = TABLES[id];
    const wrap = document.getElementById(id);
    if (!cfg || !wrap) return;
    const pageSize = cfg.pageSize || 10;
    const searchable = cfg.searchable !== false;
    const searchKeys = cfg.searchKeys || cfg.columns.filter((c) => c.key).map((c) => c.key);

    let rows = cfg.rows;
    if (searchable) rows = Query.searchRows(rows, cfg.search, searchKeys);
    rows = Query.sortRows(rows, cfg.sortKey, cfg.sortDir);
    const total = rows.length;
    const pages = Query.pageCount(total, pageSize);
    if (cfg.page > pages) cfg.page = pages;
    const view = Query.paginate(rows, cfg.page, pageSize);

    const head = cfg.columns
      .map((c) => {
        const sortable = c.sortable !== false && c.key;
        const arrow =
          sortable && cfg.sortKey === c.key ? icon(cfg.sortDir === 'asc' ? 'arrow-up' : 'arrow-down', { size: 12 }) : '';
        return `<th class="px-5 py-3.5 text-left font-medium text-muted ${sortable ? 'cursor-pointer select-none' : ''}" ${
          sortable ? `data-sort="${c.key}"` : ''
        }><span class="inline-flex items-center gap-1.5">${c.header}${arrow}</span></th>`;
      })
      .join('');

    const body = view.length
      ? view
          .map(
            (row, i) =>
              `<tr class="border-b border-themed last:border-0">` +
              cfg.columns.map((c) => `<td class="px-5 py-3.5 text-sm text-body">${c.render ? c.render(row, i) : row[c.key]}</td>`).join('') +
              `</tr>`
          )
          .join('')
      : `<tr><td colspan="${cfg.columns.length}" class="px-5 py-12 text-center text-sm text-muted">${t('common.noResults')}</td></tr>`;

    wrap.innerHTML =
      (searchable
        ? `<div class="mb-4"><div class="relative max-w-xs"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">${icon(
            'search',
            { size: 16 }
          )}</span><input type="search" data-table-search value="${cfg.search}" placeholder="${t(
            'common.search'
          )}" class="h-10 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body outline-none focus:border-brand-300 focus-ring"/></div></div>`
        : '') +
      `<div class="surface-card overflow-hidden rounded-2xl border"><div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b border-themed bg-gray-50/50 dark:bg-gray-900/30">${head}</tr></thead><tbody>${body}</tbody></table></div>${pagination(
        cfg.page,
        pages
      )}</div>`;
  }

  // ============================================================
  // Chrome: public navbar / footer
  // ============================================================
  function renderPublicNavbar() {
    const dark = UIState.get().darkMode;
    const isAuth = Auth.isAuthenticated();
    const here = window.location.pathname.split('/').pop() || 'index.html';
    const isHome = here === 'index.html' || here === '';
    const LINKS = isHome
      ? [
          { href: '#features', key: 'nav.features' },
          { href: '#how', key: 'nav.how' },
          { href: '#faq', key: 'nav.faq' },
          { href: 'contato.html', key: 'nav.contact' },
        ]
      : [{ href: 'contato.html', key: 'nav.contact' }];
    const links = LINKS.map(
      (l) => `<a href="${l.href}" class="rounded-lg px-3 py-2 text-sm font-medium text-body transition hover:text-heading">${t(l.key)}</a>`
    ).join('');
    const mobileLinks = LINKS.map(
      (l) => `<a href="${l.href}" class="rounded-lg px-3 py-2.5 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">${t(l.key)}</a>`
    ).join('');
    const cta = isAuth
      ? `<a href="app.html" class="hidden h-10 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">${t('nav.dashboard')}</a>`
      : `<a href="login.html" class="hidden h-10 items-center rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800 sm:flex">${t('nav.login')}</a><a href="registro.html" class="hidden h-10 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">${t('nav.getStarted')}</a>`;
    const mobileCta = isAuth
      ? `<a href="app.html" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white">${t('nav.dashboard')}</a>`
      : `<a href="login.html" class="flex h-11 items-center justify-center rounded-lg border border-themed text-sm font-medium text-body">${t('nav.login')}</a><a href="registro.html" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white">${t('nav.getStarted')}</a>`;

    return (
      `<div class="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">` +
      `<a href="index.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-theme-md">${icon(
        'columns',
        { size: 18 }
      )}</span><span class="text-lg font-bold text-heading">${t('brand')}</span></a>` +
      `<nav class="ml-6 hidden items-center gap-1 lg:flex">${links}</nav>` +
      `<div class="ml-auto flex items-center gap-1 sm:gap-2">` +
      `<button type="button" data-action="toggle-dark" aria-label="${t('common.theme')}" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${icon(
        dark ? 'sun' : 'moon',
        { size: 18 }
      )}</button>` +
      langDropdown('tx-lang') +
      cta +
      `<button type="button" data-action="toggle-mobile-menu" class="flex h-10 w-10 items-center justify-center rounded-lg text-body lg:hidden" aria-label="Menu">${icon('menu', { size: 22 })}</button>` +
      `</div></div>` +
      `<div id="tx-mobile-menu" class="surface-card border-t border-themed lg:hidden hidden"><nav class="flex flex-col gap-1 px-4 py-4 sm:px-6">${mobileLinks}<div class="mt-2 flex flex-col gap-2 border-t border-themed pt-3">${mobileCta}</div></nav></div>`
    );
  }

  function renderPublicFooter() {
    const year = new Date().getFullYear();
    const links = [
      ['nav.contact', 'contato.html'],
      ['nav.login', 'login.html'],
      ['nav.getStarted', 'registro.html'],
      ['landing.footer.privacy', '#'],
    ]
      .map((l) => `<a href="${l[1]}" class="text-muted transition hover:text-brand-600">${t(l[0])}</a>`)
      .join('');
    const social = ['github', 'slack', 'globe']
      .map(
        (ic) =>
          `<a href="#" aria-label="${ic}" class="flex h-9 w-9 items-center justify-center rounded-full border border-themed text-muted transition hover:text-brand-500">${icon(ic, { size: 16 })}</a>`
      )
      .join('');
    return (
      `<div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">` +
      `<div class="flex flex-col items-start justify-between gap-8 lg:flex-row">` +
      `<div class="max-w-sm"><a href="index.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">${icon(
        'columns',
        { size: 18 }
      )}</span><span class="text-lg font-bold text-heading">${t('brand')}</span></a><p class="mt-4 text-sm text-muted">${t('landing.footer.tagline')}</p></div>` +
      `<div class="flex flex-wrap gap-x-10 gap-y-2 text-sm">${links}</div></div>` +
      `<div class="mt-10 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row"><p class="text-xs text-muted">© ${year} ${t('brand')}. ${t('landing.footer.rights')}</p><div class="flex items-center gap-3">${social}</div></div>` +
      `</div>`
    );
  }

  // ============================================================
  // Chrome: app sidebar / topbar / footer
  // ============================================================
  const APP_SECTIONS = [
    {
      titleKey: 'appNav.main',
      items: [
        { href: 'app.html', labelKey: 'appNav.dashboard', icon: 'dashboard' },
        { href: 'app-projetos.html', labelKey: 'appNav.projects', icon: 'folder', match: ['app-projetos.html', 'app-quadro.html', 'app-tarefa.html'] },
        { href: 'app-minhas-tarefas.html', labelKey: 'appNav.myTasks', icon: 'check-circle' },
      ],
    },
    {
      titleKey: 'appNav.planning',
      items: [
        { href: 'app-calendario.html', labelKey: 'appNav.calendar', icon: 'calendar' },
        { href: 'app-timeline.html', labelKey: 'appNav.timeline', icon: 'gantt' },
      ],
    },
    {
      titleKey: 'appNav.workspace',
      items: [
        { href: 'app-equipe.html', labelKey: 'appNav.team', icon: 'users' },
        { href: 'app-configuracoes.html', labelKey: 'appNav.settings', icon: 'settings' },
      ],
    },
  ];

  function renderSidebar() {
    const collapsed = UIState.get().sidebarCollapsed;
    const here = window.location.pathname.split('/').pop() || 'app.html';
    const navCls = (active) =>
      `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${collapsed ? 'justify-center' : ''} ${
        active ? 'is-sidebar-active' : 'is-sidebar-inactive'
      }`;

    const sections = APP_SECTIONS.map(
      (section) =>
        `<nav>${
          collapsed ? '' : `<h3 class="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider">${t(section.titleKey)}</h3>`
        }<ul class="flex flex-col gap-1">${section.items
          .map((item) => {
            const active = item.match ? item.match.indexOf(here) !== -1 : item.href === here;
            return `<li><a href="${item.href}" class="${navCls(active)}" ${collapsed ? `title="${t(item.labelKey)}"` : ''}>${icon(item.icon, {
              size: 20,
            })}${collapsed ? '' : `<span class="flex-1">${t(item.labelKey)}</span>`}</a></li>`;
          })
          .join('')}</ul></nav>`
    ).join('');

    return (
      `<div class="flex items-center pt-7 pb-6 ${collapsed ? 'justify-center' : 'justify-between'}">` +
      `<a href="app.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white shadow-theme-sm">${icon(
        'columns',
        { size: 18 }
      )}</span>${collapsed ? '' : `<span data-brand-text class="text-lg font-semibold">${t('brand')}</span>`}</a>` +
      (collapsed
        ? ''
        : `<button type="button" data-action="toggle-sidebar" class="is-sidebar-inactive hidden h-8 w-8 items-center justify-center rounded-lg border border-themed lg:flex" title="${t('appNav.collapse')}">${icon('chevron-right', { size: 14, className: 'rotate-180' })}</button>`) +
      `</div>` +
      `<div class="flex flex-col gap-5 overflow-y-auto no-scrollbar pb-4">${sections}</div>` +
      `<div class="mt-auto space-y-3 border-t border-themed py-4">` +
      (collapsed
        ? ''
        : `<div class="rounded-xl bg-brand-50 p-4 dark:bg-brand-500/10"><p class="text-xs font-medium text-muted">${t('appNav.proTitle')}</p><p class="mt-0.5 text-sm font-semibold text-heading">${t('appNav.proDesc')}</p><a href="app-projetos.html" class="mt-3 flex h-9 w-full items-center justify-center rounded-lg bg-brand-500 text-xs font-medium text-white transition hover:bg-brand-600">${t('appNav.viewProjects')}</a></div>`) +
      `<button type="button" data-action="logout" class="${navCls(false)} w-full" ${collapsed ? `title="${t('appNav.logout')}"` : ''}>${icon('logout', {
        size: 20,
      })}${collapsed ? '' : `<span>${t('appNav.logout')}</span>`}</button>` +
      `</div>`
    );
  }

  const NOTIFICATIONS = [
    { id: 1, key: 'assigned', name: 'Componente de tabela', time: 'Há 8 min', read: false },
    { id: 2, key: 'comment', name: 'Crash no scroll da lista', time: 'Há 41 min', read: false },
    { id: 3, key: 'due', name: 'Corrigir contraste no modo escuro', time: 'Há 1 hora', read: false },
  ];

  function renderTopbar() {
    const dark = UIState.get().darkMode;
    const user = Auth.getUser();
    const notifs = NOTIFICATIONS.map(
      (n) =>
        `<li class="flex gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800"><span class="mt-1 flex h-2 w-2 shrink-0 rounded-full ${
          n.read ? 'bg-gray-300' : 'bg-brand-500'
        }"></span><div class="flex-1"><p class="text-sm font-medium text-heading">${t('notifications.' + n.key, {
          name: n.name,
        })}</p><p class="text-xs text-muted">${n.time}</p></div></li>`
    ).join('');

    return (
      `<div class="flex flex-grow items-center justify-between gap-4 px-4 py-3 md:px-6 2xl:px-10">` +
      `<div class="flex items-center gap-3">` +
      `<button type="button" data-action="toggle-sidebar-responsive" class="flex h-10 w-10 items-center justify-center rounded-lg border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="Toggle sidebar">${icon('menu', { size: 20 })}</button>` +
      `<div class="hidden md:block"><div class="relative"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">${icon('search', { size: 18 })}</span><input type="text" placeholder="${t('appNav.searchPlaceholder')}" class="h-10 w-[260px] rounded-lg border border-themed bg-gray-50 pl-10 pr-12 text-sm text-body outline-none focus:border-brand-300 focus-ring dark:bg-gray-900 xl:w-[360px]"/><kbd class="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-themed bg-white px-1.5 py-0.5 text-xs text-muted dark:bg-gray-900">⌘ K</kbd></div></div>` +
      `</div>` +
      `<div class="flex items-center gap-2">` +
      langDropdown('tx-app-lang') +
      `<button type="button" data-action="toggle-dark" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="${t('common.theme')}">${icon(
        dark ? 'sun' : 'moon',
        { size: 18 }
      )}</button>` +
      `<div class="relative" id="tx-notif"><button type="button" data-action="toggle-menu" data-menu="#tx-notif-menu" class="relative flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="${t('appNav.notifications')}">${icon('bell', { size: 18 })}<span class="absolute top-1.5 right-1.5 flex h-2 w-2"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-error-400 opacity-75"></span><span class="relative inline-flex h-2 w-2 rounded-full bg-error-500"></span></span></button><div id="tx-notif-menu" class="surface-card absolute right-0 mt-3 w-80 rounded-xl border shadow-theme-lg hidden z-50"><div class="flex items-center justify-between border-b border-themed px-4 py-3"><p class="text-sm font-semibold text-heading">${t('appNav.notifications')}</p></div><ul class="max-h-72 divide-themed overflow-y-auto">${notifs}</ul></div></div>` +
      `<div class="relative" id="tx-profile"><button type="button" data-action="toggle-menu" data-menu="#tx-profile-menu" class="ml-1 flex items-center gap-3"><span class="hidden text-right lg:block"><span class="block text-sm font-medium text-heading">${
        (user && user.name) || 'Convidado'
      }</span><span class="block text-xs text-muted">${(user && user.role) || '—'}</span></span>${avatar((user && user.name) || '?', 'md')}${icon(
        'chevron-down',
        { size: 16, className: 'text-muted' }
      )}</button><div id="tx-profile-menu" class="surface-card absolute right-0 mt-3 w-56 rounded-xl border shadow-theme-lg hidden z-50"><div class="border-b border-themed px-4 py-3"><p class="text-sm font-medium text-heading">${
        (user && user.name) || 'Convidado'
      }</p><p class="text-xs text-muted">${(user && user.email) || ''}</p></div><ul class="py-1"><li><a href="app-configuracoes.html" class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800">${icon('settings', { size: 16 })} ${t('appNav.settings')}</a></li></ul><div class="border-t border-themed py-1"><button type="button" data-action="logout" class="flex w-full items-center gap-2 px-4 py-2 text-sm text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10">${icon('logout', { size: 16 })} ${t('appNav.logout')}</button></div></div></div>` +
      `</div></div>`
    );
  }

  function renderAppFooter() {
    const year = new Date().getFullYear();
    return (
      `<div class="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center"><p class="text-xs text-muted">© ${year} ${t('brand')}. ${t('landing.footer.rights')}</p><div class="flex items-center gap-4 text-xs text-muted"><a href="#" class="hover:text-brand-500">${t('landing.footer.docs')}</a><a href="#" class="hover:text-brand-500">${t('landing.footer.help')}</a></div></div>`
    );
  }

  // ============================================================
  // Cookie banner + toasts
  // ============================================================
  function renderCookieBanner() {
    const ui = UIState.get();
    if (ui.cookiesAccepted && !ui.showCookieBanner) return '';
    if (!ui.showCookieBanner && ui.cookiesAccepted) return '';
    return (
      `<div class="surface-card fixed bottom-4 left-1/2 z-[90] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-2xl border p-5 shadow-theme-xl">` +
      `<div class="flex gap-3"><span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon('cookie', { size: 20 })}</span>` +
      `<div class="flex-1"><p class="text-sm font-semibold text-heading">${t('cookie.title')}</p><p class="mt-1 text-xs text-muted">${t('cookie.desc')} <a href="#" class="text-brand-500 hover:underline">${t('cookie.policy')}</a></p>` +
      `<div class="mt-3 flex gap-2"><button type="button" data-action="accept-cookies" class="h-9 rounded-lg bg-brand-500 px-4 text-xs font-medium text-white hover:bg-brand-600">${t('cookie.accept')}</button><button type="button" data-action="decline-cookies" class="h-9 rounded-lg border border-themed px-4 text-xs font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">${t('cookie.decline')}</button></div></div></div></div>`
    );
  }
  function updateCookieBanner() {
    const el = document.getElementById('tx-cookie');
    if (el) el.innerHTML = renderCookieBanner();
  }

  const TOAST_STYLES = {
    success: { border: 'border-success-200 dark:border-success-500/30', icon: 'check-circle', color: 'text-success-500' },
    error: { border: 'border-error-200 dark:border-error-500/30', icon: 'x', color: 'text-error-500' },
    warning: { border: 'border-warning-200 dark:border-warning-500/30', icon: 'bell', color: 'text-warning-500' },
    info: { border: 'border-blue-light-200 dark:border-blue-light-500/30', icon: 'bell', color: 'text-blue-light-500' },
  };
  function notify(message, type, duration) {
    type = type || 'info';
    duration = duration || 4000;
    const s = TOAST_STYLES[type] || TOAST_STYLES.info;
    const stack = document.getElementById('tx-toast-stack');
    if (!stack) {
      console.log('[notify]', message);
      return;
    }
    const el = document.createElement('div');
    el.className = 'pointer-events-auto flex w-80 items-start gap-3 rounded-lg border bg-white p-4 shadow-theme-md dark:bg-gray-dark ' + s.border;
    el.innerHTML =
      '<span class="' + s.color + '">' + icon(s.icon, { size: 20 }) + '</span>' +
      '<div class="flex-1"><p class="text-sm font-medium text-heading">' + message + '</p></div>' +
      '<button type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">' + icon('x', { size: 16 }) + '</button>';
    el.querySelector('button').addEventListener('click', () => el.remove());
    stack.appendChild(el);
    setTimeout(() => el.remove(), duration);
  }

  // ============================================================
  // DOM update helpers
  // ============================================================
  function updateNavbar() {
    const el = document.getElementById('tx-navbar');
    if (el) el.innerHTML = renderPublicNavbar();
  }
  function updateFooter() {
    const el = document.getElementById('tx-footer');
    if (el) el.innerHTML = renderPublicFooter();
  }
  function updateSidebar() {
    const el = document.getElementById('tx-sidebar');
    if (!el) return;
    el.style.width = UIState.get().sidebarCollapsed ? '90px' : '280px';
    el.innerHTML = renderSidebar();
  }
  function updateTopbar() {
    const el = document.getElementById('tx-topbar');
    if (el) el.innerHTML = renderTopbar();
  }
  function updateAppFooter() {
    const el = document.getElementById('tx-app-footer');
    if (el) el.innerHTML = renderAppFooter();
  }
  function updateSidebarMobile() {
    const el = document.getElementById('tx-sidebar');
    const overlay = document.getElementById('tx-sidebar-overlay');
    if (!el) return;
    const open = UIState.get().sidebarMobileOpen;
    el.classList.toggle('translate-x-0', open);
    el.classList.toggle('-translate-x-full', !open);
    if (overlay) overlay.classList.toggle('hidden', !open);
  }

  // ============================================================
  // Event delegation
  // ============================================================
  function closeAllMenus(except) {
    document.querySelectorAll('[id$="-menu"]').forEach((m) => {
      if (m !== except) m.classList.add('hidden');
    });
  }

  function handleClick(e) {
    const trigger = e.target.closest(
      '[data-action], [data-sort], [data-table-prev], [data-table-next], [data-tab], [data-modal-close]'
    );

    if (!trigger || ((trigger.getAttribute('data-action') || '').indexOf('toggle-menu') === -1 && trigger.getAttribute('data-action') !== 'toggle-lang')) {
      closeAllMenus();
    }
    if (!trigger) return;

    // Tab switching (delegated to page handler).
    if (trigger.hasAttribute('data-tab')) {
      const wrap = trigger.closest('[data-tabs]');
      if (wrap && typeof global.onTabChange === 'function') {
        global.onTabChange(Number(trigger.getAttribute('data-tab')), wrap);
      }
      return;
    }

    // Table interactions.
    if (trigger.hasAttribute('data-sort')) {
      const wrap = trigger.closest('[data-table]');
      const cfg = TABLES[wrap.id];
      const key = trigger.getAttribute('data-sort');
      if (cfg.sortKey === key) cfg.sortDir = cfg.sortDir === 'asc' ? 'desc' : 'asc';
      else {
        cfg.sortKey = key;
        cfg.sortDir = 'asc';
      }
      renderTable(wrap.id);
      return;
    }
    if (trigger.hasAttribute('data-table-prev') || trigger.hasAttribute('data-table-next')) {
      const wrap = trigger.closest('[data-table]');
      const cfg = TABLES[wrap.id];
      cfg.page += trigger.hasAttribute('data-table-next') ? 1 : -1;
      renderTable(wrap.id);
      return;
    }

    // Modal close.
    if (trigger.hasAttribute('data-modal-close')) {
      closeModal(trigger.closest('[data-modal]'));
      return;
    }

    const action = trigger.getAttribute('data-action');
    switch (action) {
      case 'toggle-dark':
        UIState.toggleDarkMode();
        if (SHELL === 'public') updateNavbar();
        else if (SHELL === 'app') updateTopbar();
        if (typeof global.onThemeChange === 'function') setTimeout(global.onThemeChange, 50);
        break;
      case 'toggle-lang':
      case 'toggle-menu': {
        e.stopPropagation();
        const sel = trigger.getAttribute('data-menu');
        const menu = sel && document.querySelector(sel);
        closeAllMenus(menu);
        if (menu) menu.classList.toggle('hidden');
        break;
      }
      case 'set-lang':
        e.stopPropagation();
        closeAllMenus();
        if (global.I18n) global.I18n.setLang(trigger.getAttribute('data-lang'));
        break;
      case 'toggle-mobile-menu':
        document.getElementById('tx-mobile-menu') && document.getElementById('tx-mobile-menu').classList.toggle('hidden');
        break;
      case 'toggle-sidebar':
        UIState.toggleSidebar();
        updateSidebar();
        break;
      case 'toggle-sidebar-responsive':
        if (window.innerWidth < 1024) UIState.toggleSidebarMobile();
        else {
          UIState.toggleSidebar();
          updateSidebar();
        }
        break;
      case 'close-sidebar-mobile':
        UIState.toggleSidebarMobile(false);
        break;
      case 'logout':
        Auth.logout();
        window.location.href = 'login.html';
        break;
      case 'accept-cookies':
        UIState.acceptCookies();
        updateCookieBanner();
        break;
      case 'decline-cookies':
        UIState.declineCookies();
        updateCookieBanner();
        break;
      case 'open-cookie-banner':
        UIState.openCookieBanner();
        updateCookieBanner();
        break;
    }
  }

  function handleInput(e) {
    const search = e.target.closest('[data-table-search]');
    if (search) {
      const wrap = search.closest('[data-table]');
      const cfg = TABLES[wrap.id];
      cfg.search = search.value;
      cfg.page = 1;
      renderTable(wrap.id);
      const input = document.querySelector(`#${wrap.id} [data-table-search]`);
      if (input) {
        input.focus();
        const v = input.value;
        input.setSelectionRange(v.length, v.length);
      }
    }
  }

  // ---- Kanban native HTML5 drag-and-drop (reorder + cross-column) ----
  let dragId = null;
  let dropList = null;
  let dropIndex = null;

  function clearColumnHighlight() {
    document.querySelectorAll('[data-list]').forEach((c) =>
      c.classList.remove('border-brand-400', 'bg-brand-50/60', 'dark:bg-brand-500/10')
    );
    document.querySelectorAll('[data-drop-marker]').forEach((m) => m.remove());
  }

  function handleDragStart(e) {
    const card = e.target.closest('[data-card-id]');
    if (!card || !card.closest('[data-board]')) return;
    dragId = Number(card.getAttribute('data-card-id'));
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(dragId));
    const inner = card.querySelector('[draggable]') || card;
    inner.classList.add('opacity-40');
  }
  function handleDragEnd() {
    document.querySelectorAll('[data-card-id] .opacity-40, [data-card-id].opacity-40').forEach((el) => el.classList.remove('opacity-40'));
    clearColumnHighlight();
    dragId = null;
    dropList = null;
    dropIndex = null;
  }
  function handleDragOver(e) {
    if (dragId == null) return;
    const col = e.target.closest('[data-list]');
    if (!col || !col.closest('[data-board]')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    dropList = col.getAttribute('data-list');

    document.querySelectorAll('[data-list]').forEach((c) => {
      const on = c === col;
      c.classList.toggle('border-brand-400', on);
      c.classList.toggle('bg-brand-50/60', on);
      c.classList.toggle('dark:bg-brand-500/10', on);
    });

    // Compute the target index from the cursor position over the wraps.
    const body = col.querySelector('[data-list-body]');
    document.querySelectorAll('[data-drop-marker]').forEach((m) => m.remove());
    const wraps = Array.from(col.querySelectorAll('[data-card-wrap]')).filter((w) => Number(w.getAttribute('data-card-id')) !== dragId);
    let index = wraps.length;
    let beforeEl = null;
    for (let i = 0; i < wraps.length; i++) {
      const rect = wraps[i].getBoundingClientRect();
      if (e.clientY < rect.top + rect.height / 2) {
        index = i;
        beforeEl = wraps[i];
        break;
      }
    }
    dropIndex = index;
    if (body) {
      const marker = document.createElement('div');
      marker.setAttribute('data-drop-marker', '');
      marker.className = 'my-1 h-0.5 rounded-full bg-brand-500';
      if (beforeEl) body.insertBefore(marker, beforeEl);
      else body.appendChild(marker);
    }
  }
  function handleDrop(e) {
    if (dragId == null || dropList == null) {
      handleDragEnd();
      return;
    }
    const col = e.target.closest('[data-list]');
    if (!col || !col.closest('[data-board]')) {
      handleDragEnd();
      return;
    }
    e.preventDefault();
    const card = PM.get().cards.find((c) => c.id === dragId);
    const changedList = card && card.list !== dropList;
    PM.moveCard(dragId, dropList, dropIndex == null ? undefined : dropIndex);
    if (changedList) notify(t('board.moved', { list: t('lists.' + Data.getList(dropList).nameKey) }), 'success');
    const id = dragId;
    handleDragEnd();
    if (typeof global.renderPage === 'function') global.renderPage();
    void id;
  }

  // ============================================================
  // Init
  // ============================================================
  function buildPublicShell(inner) {
    return (
      `<div class="flex min-h-screen flex-col" style="background-color:var(--tx-body-bg)">` +
      `<header id="tx-navbar" class="surface-header sticky top-0 z-40 border-b border-themed backdrop-blur"></header>` +
      `<main id="tx-main" class="flex-1">${inner}</main>` +
      `<footer id="tx-footer" class="border-t border-themed surface-card"></footer>` +
      `<div id="tx-cookie"></div>` +
      `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>` +
      `</div>`
    );
  }

  function buildAppShell(inner) {
    return (
      `<div class="flex h-screen overflow-hidden" style="background-color:var(--tx-body-bg)">` +
      `<aside id="tx-sidebar" class="surface-sidebar fixed left-0 top-0 z-50 flex h-screen flex-col overflow-y-hidden border-r px-4 transition-transform duration-300 -translate-x-full lg:static lg:translate-x-0" style="width:280px"></aside>` +
      `<div id="tx-sidebar-overlay" class="fixed inset-0 z-40 bg-gray-900/50 lg:hidden hidden" data-action="close-sidebar-mobile"></div>` +
      `<div class="relative flex flex-1 flex-col overflow-x-hidden overflow-y-auto">` +
      `<header id="tx-topbar" class="surface-header sticky top-0 z-30 flex w-full border-b"></header>` +
      `<main class="flex-1"><div class="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">${inner}</div></main>` +
      `<footer id="tx-app-footer" class="surface-header border-t px-4 py-4 md:px-6 2xl:px-10"></footer>` +
      `</div>` +
      `<div id="tx-cookie"></div>` +
      `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>` +
      `</div>`
    );
  }

  function buildBlankShell(inner) {
    return inner + `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>`;
  }

  function init() {
    const app = document.getElementById('app');
    if (!app) return;

    // Guard app shell + any page with data-guard="true".
    if (SHELL === 'app' || document.body.getAttribute('data-guard') === 'true') {
      if (!Auth.requireAuth()) return;
    }

    const inner = app.innerHTML;
    if (SHELL === 'app') app.outerHTML = buildAppShell(inner);
    else if (SHELL === 'blank') app.outerHTML = buildBlankShell(inner);
    else app.outerHTML = buildPublicShell(inner);

    global.UIToast = notify;
    global.notify = notify;

    const renderChrome = () => {
      if (SHELL === 'public') {
        updateNavbar();
        updateFooter();
        updateCookieBanner();
      } else if (SHELL === 'app') {
        updateSidebar();
        updateTopbar();
        updateAppFooter();
        updateSidebarMobile();
        updateCookieBanner();
      }
    };
    renderChrome();

    document.addEventListener('i18n:changed', () => {
      renderChrome();
      if (typeof global.renderPage === 'function') global.renderPage();
    });

    UIState.subscribe(() => {
      if (SHELL === 'app') updateSidebarMobile();
    });

    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('dragend', handleDragEnd);
    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('drop', handleDrop);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllMenus();
        document.querySelectorAll('[data-modal]:not(.hidden)').forEach((m) => m.classList.add('hidden'));
        if (UIState.get().sidebarMobileOpen) UIState.toggleSidebarMobile(false);
      }
    });

    if (global.I18n) global.I18n.whenReady(() => typeof global.renderPage === 'function' && global.renderPage());
    else if (typeof global.renderPage === 'function') global.renderPage();
  }

  // Expose helpers for pages.
  global.UI = {
    t,
    lang,
    fmtDate,
    fromNow,
    icon,
    notify,
    avatar,
    avatarGroup,
    badge,
    labelPill,
    priorityPill,
    progressBar,
    kpiCard,
    emptyState,
    breadcrumb,
    pageHeader,
    switchToggle,
    taskCard,
    kanbanColumn,
    kanbanBoard,
    calendarGrid,
    timelineGantt,
    checklist,
    commentList,
    tabs,
    modal,
    openModal,
    closeModal,
    dataTable,
    renderTable,
    pagination,
  };
  global.Layout = { init, updateSidebar, updateTopbar, updateNavbar, updateFooter };

  if (document.getElementById('app')) init();
  else document.addEventListener('DOMContentLoaded', init);
})(window);

/* ===== Query helpers — table search/sort/paginate + PM domain filters & metrics =====
   Ports React src/data/query.ts; generic table helpers back the DataTable. */
(function (global) {
  // ---- Generic table helpers (search / sort / paginate) ----
  function getValue(row, key) {
    return key.split('.').reduce((o, k) => (o == null ? o : o[k]), row);
  }

  function searchRows(list, query, keys) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) =>
      keys.some((k) => {
        const v = getValue(row, k);
        return v != null && String(v).toLowerCase().includes(q);
      })
    );
  }

  function sortRows(list, key, dir) {
    if (!key) return list;
    const out = [...list];
    out.sort((a, b) => {
      const av = getValue(a, key);
      const bv = getValue(b, key);
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return dir === 'desc' ? bv - av : av - bv;
      const cmp = String(av).localeCompare(String(bv));
      return dir === 'desc' ? -cmp : cmp;
    });
    return out;
  }

  function paginate(list, page, perPage) {
    const start = (page - 1) * perPage;
    return list.slice(start, start + perPage);
  }

  function pageCount(total, perPage) {
    return Math.max(1, Math.ceil(total / perPage));
  }

  // ---- Members ----
  function memberName(members, id) {
    const m = members.find((mm) => mm.id === id);
    return m ? m.name : '—';
  }

  function membersByIds(members, ids) {
    return ids.map((id) => members.find((m) => m.id === id)).filter(Boolean);
  }

  // ---- Cards / board ----
  // filterCards(cards, { query, assigneeId, labelId })
  function filterCards(cards, f) {
    f = f || {};
    let out = cards;
    if (f.query) {
      const q = f.query.trim().toLowerCase();
      out = out.filter((c) => c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q));
    }
    if (f.assigneeId != null) out = out.filter((c) => c.assigneeIds.includes(f.assigneeId));
    if (f.labelId) out = out.filter((c) => c.labelIds.includes(f.labelId));
    return out;
  }

  /** Cards of a board grouped by list id, each sorted by `order`. */
  function cardsByList(cards, boardId) {
    const out = {};
    for (const l of Data.LISTS) out[l.id] = [];
    for (const card of cards) {
      if (card.boardId !== boardId) continue;
      (out[card.list] = out[card.list] || []).push(card);
    }
    for (const l of Data.LISTS) out[l.id].sort((a, b) => a.order - b.order);
    return out;
  }

  /** Checklist completion percentage for a card (0–100). */
  function checklistPercent(card) {
    if (card.checklist.length === 0) return 0;
    const done = card.checklist.filter((i) => i.done).length;
    return Math.round((done / card.checklist.length) * 100);
  }

  /** Project progress = % of its cards in the "done" list (0–100). */
  function projectProgress(cards, project) {
    const list = cards.filter((c) => c.boardId === project.boardId);
    if (list.length === 0) return 0;
    const done = list.filter((c) => c.list === 'done').length;
    return Math.round((done / list.length) * 100);
  }

  function projectCardCount(cards, project) {
    return cards.filter((c) => c.boardId === project.boardId).length;
  }

  // ---- Dates ----
  function isOverdue(iso) {
    if (!iso) return false;
    const due = new Date(iso);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return due < now;
  }

  function isToday(iso) {
    if (!iso) return false;
    return new Date(iso).toDateString() === new Date().toDateString();
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  // ---- Dashboard metrics ----
  function computeMetrics(cards, projects) {
    const open = cards.filter((c) => c.list !== 'done');
    const weekAgo = Date.now() - 7 * 86400000;
    const completedThisWeek = cards.filter(
      (c) => c.list === 'done' && new Date(c.createdAt).getTime() >= weekAgo - 30 * 86400000
    ).length;
    return {
      openTasks: open.length,
      completedThisWeek: Math.max(completedThisWeek, cards.filter((c) => c.list === 'done').length),
      overdue: open.filter((c) => isOverdue(c.dueDate)).length,
      activeProjects: projects.filter((p) => p.status === 'active' || p.status === 'planning').length,
    };
  }

  /** Count of cards per list across all boards (for the status chart). */
  function tasksByList(cards) {
    return Data.LISTS.map((list) => ({ list, count: cards.filter((c) => c.list === list.id).length }));
  }

  global.Query = {
    searchRows,
    sortRows,
    paginate,
    pageCount,
    memberName,
    membersByIds,
    filterCards,
    cardsByList,
    checklistPercent,
    projectProgress,
    projectCardCount,
    isOverdue,
    isToday,
    sameDay,
    computeMetrics,
    tasksByList,
  };
})(window);

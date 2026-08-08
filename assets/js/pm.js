/* ===== PM store — mirrors React usePmStore. Persist key: "pm-data" =====
   Holds mutable members/projects/cards/activity collections and exposes CRUD +
   moveCard (Kanban reorder within a column AND move across columns).
   subscribe() lets pages re-render after a change. */
(function (global) {
  const STORAGE_KEY = 'pm-data';
  const PEOPLE = ['1500648767791-00dcc994a43e', '1494790108377-be9c29b29330', '1507003211169-0a1dd7228f2d', '1438761681033-6461ffad8d80', '1633332755192-727a05c4013d', '1573496359142-b8d87734a5a2'];
  function imgHash(s) { s = String(s); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function unsplash(id, w, h) { return `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=70&auto=format`; }
  const av = (seed) => unsplash(PEOPLE[imgHash('person-' + seed) % PEOPLE.length], 96, 96);

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  let state = {
    members: clone(Data.MEMBERS),
    projects: clone(Data.PROJECTS),
    cards: clone(Data.CARDS),
    activity: clone(Data.ACTIVITY),
    currentMemberId: Data.CURRENT_MEMBER_ID,
  };

  const listeners = new Set();
  let seq = 5000;
  const nextId = () => ++seq;

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        state = {
          members: p.members || state.members,
          projects: p.projects || state.projects,
          cards: p.cards || state.cards,
          activity: p.activity || state.activity,
          currentMemberId: p.currentMemberId != null ? p.currentMemberId : state.currentMemberId,
        };
        const maxId = Math.max(
          5000,
          ...state.members.map((x) => x.id),
          ...state.projects.map((x) => x.id),
          ...state.cards.map((x) => x.id),
          ...state.activity.map((x) => x.id)
        );
        if (maxId >= seq) seq = maxId + 1;
      }
    } catch (_) {}
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function emit() {
    persist();
    listeners.forEach((cb) => cb(state));
  }

  function get() {
    return state;
  }
  function subscribe(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  const todayISO = () => new Date().toISOString().slice(0, 10);
  const nowISO = () => new Date().toISOString();

  /** Cards of a board+list sorted by current order. */
  function listCards(cards, boardId, list) {
    return cards.filter((c) => c.boardId === boardId && c.list === list).sort((a, b) => a.order - b.order);
  }

  // ---- Projects ----
  function addProject(p) {
    const id = nextId();
    const project = Object.assign({}, p, { id, boardId: id, createdAt: todayISO() });
    state.projects = [project, ...state.projects];
    emit();
    return project;
  }
  function updateProject(id, patch) {
    state.projects = state.projects.map((p) => (p.id === id ? { ...p, ...patch } : p));
    emit();
  }
  function removeProject(id) {
    const project = state.projects.find((p) => p.id === id);
    state.projects = state.projects.filter((p) => p.id !== id);
    if (project) state.cards = state.cards.filter((c) => c.boardId !== project.boardId);
    emit();
  }

  // ---- Cards ----
  function addCard(boardId, list, data) {
    const id = nextId();
    const order = listCards(state.cards, boardId, list).length;
    const card = {
      id,
      boardId,
      list,
      order,
      title: data.title,
      description: data.description || '',
      labelIds: data.labelIds || [],
      assigneeIds: data.assigneeIds || [],
      priority: data.priority || 'medium',
      dueDate: data.dueDate != null ? data.dueDate : null,
      checklist: data.checklist || [],
      comments: data.comments || [],
      attachments: data.attachments || [],
      createdAt: nowISO(),
    };
    const project = state.projects.find((p) => p.boardId === boardId);
    state.cards = [...state.cards, card];
    state.activity = [
      { id: nextId(), kind: 'created', memberId: state.currentMemberId, cardTitle: card.title, projectId: project ? project.id : 0, createdAt: nowISO() },
      ...state.activity,
    ];
    emit();
    return card;
  }
  function updateCard(id, patch) {
    state.cards = state.cards.map((c) => (c.id === id ? { ...c, ...patch } : c));
    emit();
  }
  function removeCard(id) {
    state.cards = state.cards.filter((c) => c.id !== id);
    emit();
  }

  /**
   * Kanban move: relocate a card to `toList` at index `toIndex` (append when
   * undefined), re-sequencing `order` on source and target lists so reordering
   * within a column AND moving across columns both work.
   */
  function moveCard(cardId, toList, toIndex) {
    const cards = state.cards;
    const card = cards.find((c) => c.id === cardId);
    if (!card) return;
    const boardId = card.boardId;
    const fromList = card.list;

    const target = listCards(cards, boardId, toList).filter((c) => c.id !== cardId);
    const index = toIndex == null || toIndex > target.length ? target.length : Math.max(0, toIndex);
    const newTarget = [...target.slice(0, index), card, ...target.slice(index)];

    const orderMap = new Map();
    newTarget.forEach((c, i) => orderMap.set(c.id, { list: toList, order: i }));
    if (fromList !== toList) {
      listCards(cards, boardId, fromList)
        .filter((c) => c.id !== cardId)
        .forEach((c, i) => orderMap.set(c.id, { list: fromList, order: i }));
    }

    const moved = fromList !== toList;
    const project = state.projects.find((p) => p.boardId === boardId);
    state.cards = cards.map((c) => {
      const o = orderMap.get(c.id);
      return o ? { ...c, list: o.list, order: o.order } : c;
    });
    if (moved) {
      state.activity = [
        {
          id: nextId(),
          kind: toList === 'done' ? 'completed' : 'moved',
          memberId: state.currentMemberId,
          cardTitle: card.title,
          projectId: project ? project.id : 0,
          createdAt: nowISO(),
          meta: toList,
        },
        ...state.activity,
      ];
    }
    emit();
  }

  // ---- Checklist ----
  function toggleChecklistItem(cardId, itemId) {
    state.cards = state.cards.map((c) =>
      c.id === cardId
        ? { ...c, checklist: c.checklist.map((i) => (i.id === itemId ? { ...i, done: !i.done } : i)) }
        : c
    );
    emit();
  }
  function addChecklistItem(cardId, text) {
    const item = { id: nextId(), text, done: false };
    state.cards = state.cards.map((c) => (c.id === cardId ? { ...c, checklist: [...c.checklist, item] } : c));
    emit();
  }
  function removeChecklistItem(cardId, itemId) {
    state.cards = state.cards.map((c) =>
      c.id === cardId ? { ...c, checklist: c.checklist.filter((i) => i.id !== itemId) } : c
    );
    emit();
  }

  // ---- Comments ----
  function addComment(cardId, body) {
    const comment = { id: nextId(), authorId: state.currentMemberId, body, createdAt: nowISO() };
    state.cards = state.cards.map((c) => (c.id === cardId ? { ...c, comments: [...c.comments, comment] } : c));
    emit();
  }

  // ---- Members ----
  function addMember(m) {
    const id = nextId();
    const member = Object.assign({}, m, { id, avatar: av(id) });
    state.members = [...state.members, member];
    emit();
    return member;
  }

  function reset() {
    state = {
      members: clone(Data.MEMBERS),
      projects: clone(Data.PROJECTS),
      cards: clone(Data.CARDS),
      activity: clone(Data.ACTIVITY),
      currentMemberId: Data.CURRENT_MEMBER_ID,
    };
    emit();
  }

  load();

  global.PM = {
    get,
    subscribe,
    addProject,
    updateProject,
    removeProject,
    addCard,
    updateCard,
    removeCard,
    moveCard,
    toggleChecklistItem,
    addChecklistItem,
    removeChecklistItem,
    addComment,
    addMember,
    reset,
  };
})(window);

/* FamilyWall — app PWA, 100% client-side (localStorage) */
(() => {
  "use strict";

  const STORE_KEY = "familywall_state_v1";
  const MONTHS = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  const DOWS = ["D","S","T","Q","Q","S","S"];

  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2));
  const todayISO = () => new Date().toISOString().slice(0,10);
  const $ = (sel, el=document) => el.querySelector(sel);
  const $$ = (sel, el=document) => Array.from(el.querySelectorAll(sel));

  function loadState(){
    try{
      const raw = localStorage.getItem(STORE_KEY);
      if(raw) return JSON.parse(raw);
    }catch(e){ console.warn("Falha ao ler dados salvos", e); }
    return null;
  }

  function defaultState(){
    return {
      profile: null, // {name, circleName, createdAt}
      events: [],    // {id, title, date(YYYY-MM-DD), time, notes}
      lists: [ { id: uid(), name: "Supermercado", items: [] } ],
      tasks: [],     // {id, title, assignee, dueDate, done}
    };
  }

  let state = loadState() || defaultState();

  function save(){
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  }

  function toast(msg){
    const el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 2200);
  }

  // ---------------- Router ----------------
  const views = ["dashboard","calendar","shopping","tasks","settings"];
  let currentView = "dashboard";
  let calendarCursor = new Date(); // month being viewed
  let calendarSelected = todayISO();

  function navigate(view){
    if(!views.includes(view)) view = "dashboard";
    currentView = view;
    location.hash = "#/" + view;
    render();
  }

  window.addEventListener("hashchange", () => {
    const v = location.hash.replace("#/","");
    if(views.includes(v)){ currentView = v; render(); }
  });

  // ---------------- Root render ----------------
  function render(){
    const app = $("#app");
    const tabbar = $("#tabbar");

    if(!state.profile){
      tabbar.hidden = true;
      app.innerHTML = onboardingHTML();
      wireOnboarding();
      return;
    }

    tabbar.hidden = false;
    $$(".tab").forEach(t => t.classList.toggle("active", t.dataset.view === currentView));

    let html = "";
    if(currentView === "dashboard") html = dashboardHTML();
    else if(currentView === "calendar") html = calendarHTML();
    else if(currentView === "shopping") html = shoppingHTML();
    else if(currentView === "tasks") html = tasksHTML();
    else if(currentView === "settings") html = settingsHTML();

    app.innerHTML = html;
    wireView(currentView);
  }

  // ---------------- Onboarding ----------------
  function onboardingHTML(){
    return `
    <div class="onboard">
      <div class="logo">
        <svg viewBox="0 0 24 24" stroke="white"><path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"/></svg>
      </div>
      <h1>Bem-vindo ao FamilyWall</h1>
      <p class="sub">Um mural digital para sua família: calendário compartilhado, listas de compras e tarefas — tudo em um lugar só.</p>
      <div class="field">
        <label>Seu nome</label>
        <input id="ob-name" type="text" placeholder="Ex: Heitor" autocomplete="given-name">
      </div>
      <div class="field">
        <label>Nome do círculo da família</label>
        <input id="ob-circle" type="text" placeholder="Ex: Família Lins" autocomplete="off">
      </div>
      <button class="btn" id="ob-submit">Criar meu mural</button>
      <p class="sub" style="margin-top:16px;font-size:12.5px">
        Aviso: seus dados ficam salvos apenas <b>neste aparelho/navegador</b> (armazenamento local). Não há sincronização automática entre celulares diferentes nesta versão.
      </p>
    </div>`;
  }

  function wireOnboarding(){
    $("#ob-submit").addEventListener("click", () => {
      const name = $("#ob-name").value.trim();
      const circle = $("#ob-circle").value.trim();
      if(!name || !circle){
        toast("Preencha seu nome e o nome do círculo.");
        return;
      }
      state.profile = { name, circleName: circle, createdAt: new Date().toISOString() };
      save();
      navigate("dashboard");
    });
  }

  // ---------------- Dashboard ----------------
  function dashboardHTML(){
    const upcoming = upcomingEvents(3);
    const pendingTasks = state.tasks.filter(t => !t.done).length;
    const totalItems = state.lists.reduce((s,l) => s + l.items.filter(i=>!i.checked).length, 0);
    const initials = state.profile.name.trim().slice(0,1).toUpperCase();

    return `
    <div class="header">
      <div>
        <div class="greeting">Olá, ${escapeHTML(state.profile.name)} 👋</div>
        <div class="circle-name">${escapeHTML(state.profile.circleName)}</div>
      </div>
      <div class="avatar">${initials}</div>
    </div>

    <div class="stat-row">
      <div class="stat-card">
        <div class="num">${upcoming.length}</div>
        <div class="label">Próximos eventos</div>
      </div>
      <div class="stat-card">
        <div class="num">${pendingTasks}</div>
        <div class="label">Tarefas pendentes</div>
      </div>
    </div>
    <div class="stat-row">
      <div class="stat-card">
        <div class="num">${totalItems}</div>
        <div class="label">Itens de compra</div>
      </div>
      <div class="stat-card">
        <div class="num">${state.lists.length}</div>
        <div class="label">Listas ativas</div>
      </div>
    </div>

    <div class="section-title">Próximos eventos</div>
    <div class="card">
      ${upcoming.length ? upcoming.map(ev => `
        <div class="list-row">
          <div class="icon-bubble">
            <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></svg>
          </div>
          <div class="content">
            <div class="title">${escapeHTML(ev.title)}</div>
            <div class="meta">${formatDatePT(ev.date)}${ev.time ? " · " + ev.time : ""}</div>
          </div>
        </div>
      `).join("") : `<div class="empty-state"><p>Nenhum evento agendado ainda.</p></div>`}
    </div>

    <div class="section-title">Tarefas pendentes</div>
    <div class="card">
      ${pendingTasks ? state.tasks.filter(t=>!t.done).slice(0,4).map(t => `
        <div class="list-row">
          <button class="checkbox" data-toggle-task="${t.id}"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></button>
          <div class="content">
            <div class="title">${escapeHTML(t.title)}</div>
            <div class="meta">${t.assignee ? escapeHTML(t.assignee) : "Sem responsável"}${t.dueDate ? " · " + formatDatePT(t.dueDate) : ""}</div>
          </div>
        </div>
      `).join("") : `<div class="empty-state"><p>Nenhuma tarefa pendente.</p></div>`}
    </div>
    `;
  }

  function upcomingEvents(n){
    const today = todayISO();
    return state.events
      .filter(e => e.date >= today)
      .sort((a,b) => (a.date + (a.time||"")).localeCompare(b.date + (b.time||"")))
      .slice(0, n);
  }

  // ---------------- Calendar ----------------
  function calendarHTML(){
    const y = calendarCursor.getFullYear();
    const m = calendarCursor.getMonth();
    const first = new Date(y, m, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(y, m+1, 0).getDate();
    const daysInPrevMonth = new Date(y, m, 0).getDate();

    const cells = [];
    for(let i=startDow-1;i>=0;i--) cells.push({d: daysInPrevMonth-i, muted:true});
    for(let d=1; d<=daysInMonth; d++) cells.push({d, muted:false});
    let trail = 1;
    while(cells.length % 7 !== 0) cells.push({d: trail++, muted:true});

    const iso = (d) => `${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    const eventDates = new Set(state.events.map(e => e.date));

    const dayEvents = state.events.filter(e => e.date === calendarSelected)
      .sort((a,b) => (a.time||"").localeCompare(b.time||""));

    return `
    <div class="header">
      <div>
        <div class="greeting">Agenda</div>
        <div class="circle-name">${escapeHTML(state.profile.circleName)}</div>
      </div>
      <div class="avatar">${state.profile.name.slice(0,1).toUpperCase()}</div>
    </div>

    <div class="card">
      <div class="cal-header">
        <h2>${MONTHS[m]} ${y}</h2>
        <div class="cal-nav">
          <button class="icon-btn" id="cal-prev"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
          <button class="icon-btn" id="cal-today"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg></button>
          <button class="icon-btn" id="cal-next"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
        </div>
      </div>
      <div class="grid7">
        ${DOWS.map(d => `<div class="dow">${d}</div>`).join("")}
      </div>
      <div class="grid7">
        ${cells.map(c => {
          if(c.muted) return `<div class="day-cell muted">${c.d}</div>`;
          const dateISO = iso(c.d);
          const isToday = dateISO === todayISO();
          const isSel = dateISO === calendarSelected;
          const hasEvt = eventDates.has(dateISO);
          return `<div class="day-cell ${isToday?"today":""} ${isSel?"selected":""}" data-date="${dateISO}">${c.d}${hasEvt?'<span class="dot"></span>':''}</div>`;
        }).join("")}
      </div>
    </div>

    <div class="section-title">${formatDatePT(calendarSelected)}</div>
    <div class="card">
      ${dayEvents.length ? dayEvents.map(ev => `
        <div class="list-row">
          <div class="icon-bubble"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></svg></div>
          <div class="content">
            <div class="title">${escapeHTML(ev.title)}</div>
            <div class="meta">${ev.time ? ev.time + " · " : ""}${ev.notes ? escapeHTML(ev.notes) : "Sem notas"}</div>
          </div>
          <button class="icon-btn" data-del-event="${ev.id}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        </div>
      `).join("") : `<div class="empty-state"><p>Nenhum evento neste dia.</p></div>`}
    </div>

    <button class="fab" id="fab-add"><svg viewBox="0 0 24 24" stroke="white"><path d="M12 5v14M5 12h14"/></svg></button>
    `;
  }

  // ---------------- Shopping ----------------
  let activeListId = null;

  function shoppingHTML(){
    if(!activeListId || !state.lists.find(l=>l.id===activeListId)){
      activeListId = state.lists[0] ? state.lists[0].id : null;
    }
    const list = state.lists.find(l => l.id === activeListId);

    return `
    <div class="header">
      <div>
        <div class="greeting">Compras</div>
        <div class="circle-name">${escapeHTML(state.profile.circleName)}</div>
      </div>
      <div class="avatar">${state.profile.name.slice(0,1).toUpperCase()}</div>
    </div>

    <div class="chip-row" id="list-chips">
      ${state.lists.map(l => `<div class="chip ${l.id===activeListId?"active":""}" data-list="${l.id}">${escapeHTML(l.name)} (${l.items.filter(i=>!i.checked).length})</div>`).join("")}
      <div class="chip" id="new-list-chip">+ Nova lista</div>
    </div>

    ${list ? `
    <div class="card">
      ${list.items.length ? list.items.slice().sort((a,b)=> (a.checked===b.checked?0:a.checked?1:-1)).map(item => `
        <div class="list-row">
          <button class="checkbox ${item.checked?"checked":""}" data-toggle-item="${item.id}"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></button>
          <div class="content">
            <div class="title ${item.checked?"done":""}">${escapeHTML(item.name)}</div>
          </div>
          <button class="icon-btn" data-del-item="${item.id}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        </div>
      `).join("") : `<div class="empty-state"><p>Lista vazia. Adicione o primeiro item.</p></div>`}
    </div>
    ` : `<div class="empty-state"><p>Crie sua primeira lista.</p></div>`}

    <button class="fab" id="fab-add"><svg viewBox="0 0 24 24" stroke="white"><path d="M12 5v14M5 12h14"/></svg></button>
    `;
  }

  // ---------------- Tasks ----------------
  let taskFilter = "pending"; // pending | done | all

  function tasksHTML(){
    const filtered = state.tasks.filter(t => taskFilter==="all" ? true : taskFilter==="done" ? t.done : !t.done);
    return `
    <div class="header">
      <div>
        <div class="greeting">Tarefas</div>
        <div class="circle-name">${escapeHTML(state.profile.circleName)}</div>
      </div>
      <div class="avatar">${state.profile.name.slice(0,1).toUpperCase()}</div>
    </div>

    <div class="chip-row">
      <div class="chip ${taskFilter==="pending"?"active":""}" data-filter="pending">Pendentes</div>
      <div class="chip ${taskFilter==="done"?"active":""}" data-filter="done">Concluídas</div>
      <div class="chip ${taskFilter==="all"?"active":""}" data-filter="all">Todas</div>
    </div>

    <div class="card">
      ${filtered.length ? filtered.slice().sort((a,b)=>(a.dueDate||"9999").localeCompare(b.dueDate||"9999")).map(t => `
        <div class="list-row">
          <button class="checkbox ${t.done?"checked":""}" data-toggle-task="${t.id}"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></button>
          <div class="content">
            <div class="title ${t.done?"done":""}">${escapeHTML(t.title)}</div>
            <div class="meta">${t.assignee ? escapeHTML(t.assignee) : "Sem responsável"}${t.dueDate ? " · " + formatDatePT(t.dueDate) : ""}</div>
          </div>
          <button class="icon-btn" data-del-task="${t.id}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        </div>
      `).join("") : `<div class="empty-state"><p>Nada por aqui.</p></div>`}
    </div>

    <button class="fab" id="fab-add"><svg viewBox="0 0 24 24" stroke="white"><path d="M12 5v14M5 12h14"/></svg></button>
    `;
  }

  // ---------------- Settings ----------------
  function settingsHTML(){
    return `
    <div class="header">
      <div>
        <div class="greeting">Perfil</div>
        <div class="circle-name">Configurações</div>
      </div>
      <div class="avatar">${state.profile.name.slice(0,1).toUpperCase()}</div>
    </div>

    <div class="section-title">Seus dados</div>
    <div class="card">
      <div class="field"><label>Seu nome</label><input id="set-name" value="${escapeHTML(state.profile.name)}"></div>
      <div class="field" style="margin-bottom:0"><label>Nome do círculo</label><input id="set-circle" value="${escapeHTML(state.profile.circleName)}"></div>
    </div>
    <button class="btn" id="save-profile" style="margin-bottom:24px">Salvar alterações</button>

    <div class="section-title">Sobre este app</div>
    <div class="card" style="font-size:13.5px;color:var(--text-dim);line-height:1.6">
      FamilyWall funciona 100% offline e guarda os dados apenas neste navegador/aparelho.
      Para instalar como app: no Android use o menu do Chrome → "Adicionar à tela inicial";
      no iPhone use o botão de compartilhar no Safari → "Adicionar à Tela de Início".
    </div>

    <div class="section-title">Zona de risco</div>
    <div class="card">
      <div class="settings-item">
        <div class="label">Apagar todos os dados</div>
        <button class="btn danger" id="wipe-data" style="width:auto;padding:8px 16px;font-size:13px">Apagar</button>
      </div>
    </div>
    `;
  }

  // ---------------- Wiring per view ----------------
  function wireView(view){
    $$(".tab").forEach(t => t.addEventListener("click", () => navigate(t.dataset.view)));

    const fab = $("#fab-add");
    if(fab) fab.addEventListener("click", () => openAddSheet(view));

    if(view === "dashboard"){
      $$("[data-toggle-task]").forEach(b => b.addEventListener("click", () => toggleTask(b.dataset.toggleTask)));
    }

    if(view === "calendar"){
      $("#cal-prev").addEventListener("click", () => { calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth()-1, 1); render(); });
      $("#cal-next").addEventListener("click", () => { calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth()+1, 1); render(); });
      $("#cal-today").addEventListener("click", () => { calendarCursor = new Date(); calendarSelected = todayISO(); render(); });
      $$(".day-cell[data-date]").forEach(c => c.addEventListener("click", () => { calendarSelected = c.dataset.date; render(); }));
      $$("[data-del-event]").forEach(b => b.addEventListener("click", () => deleteEvent(b.dataset.delEvent)));
    }

    if(view === "shopping"){
      $$("[data-list]").forEach(c => c.addEventListener("click", () => { activeListId = c.dataset.list; render(); }));
      const newListChip = $("#new-list-chip");
      if(newListChip) newListChip.addEventListener("click", promptNewList);
      $$("[data-toggle-item]").forEach(b => b.addEventListener("click", () => toggleItem(b.dataset.toggleItem)));
      $$("[data-del-item]").forEach(b => b.addEventListener("click", () => deleteItem(b.dataset.delItem)));
    }

    if(view === "tasks"){
      $$("[data-filter]").forEach(c => c.addEventListener("click", () => { taskFilter = c.dataset.filter; render(); }));
      $$("[data-toggle-task]").forEach(b => b.addEventListener("click", () => toggleTask(b.dataset.toggleTask)));
      $$("[data-del-task]").forEach(b => b.addEventListener("click", () => deleteTask(b.dataset.delTask)));
    }

    if(view === "settings"){
      $("#save-profile").addEventListener("click", () => {
        const name = $("#set-name").value.trim();
        const circle = $("#set-circle").value.trim();
        if(!name || !circle){ toast("Preencha os dois campos."); return; }
        state.profile.name = name; state.profile.circleName = circle;
        save(); toast("Perfil atualizado."); render();
      });
      $("#wipe-data").addEventListener("click", () => {
        if(confirm("Tem certeza? Isso apaga todos os eventos, listas e tarefas deste aparelho.")){
          localStorage.removeItem(STORE_KEY);
          state = defaultState();
          navigate("dashboard");
        }
      });
    }
  }

  // ---------------- Mutations ----------------
  function toggleTask(id){
    const t = state.tasks.find(x=>x.id===id);
    if(t){ t.done = !t.done; save(); render(); }
  }
  function deleteTask(id){
    state.tasks = state.tasks.filter(t=>t.id!==id); save(); render();
  }
  function toggleItem(id){
    const list = state.lists.find(l=>l.id===activeListId);
    const item = list && list.items.find(i=>i.id===id);
    if(item){ item.checked = !item.checked; save(); render(); }
  }
  function deleteItem(id){
    const list = state.lists.find(l=>l.id===activeListId);
    if(list){ list.items = list.items.filter(i=>i.id!==id); save(); render(); }
  }
  function deleteEvent(id){
    state.events = state.events.filter(e=>e.id!==id); save(); render();
  }
  function promptNewList(){
    const name = prompt("Nome da nova lista:");
    if(name && name.trim()){
      const l = { id: uid(), name: name.trim(), items: [] };
      state.lists.push(l);
      activeListId = l.id;
      save(); render();
    }
  }

  // ---------------- Add sheet (bottom modal) ----------------
  function openAddSheet(view){
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.addEventListener("click", (e) => { if(e.target === backdrop) backdrop.remove(); });

    let inner = "";
    if(view === "calendar"){
      inner = `
        <h2>Novo evento</h2>
        <div class="field"><label>Título</label><input id="in-title" placeholder="Ex: Jantar em família"></div>
        <div class="field"><label>Data</label><input id="in-date" type="date" value="${calendarSelected}"></div>
        <div class="field"><label>Horário (opcional)</label><input id="in-time" type="time"></div>
        <div class="field" style="margin-bottom:0"><label>Notas (opcional)</label><input id="in-notes" placeholder="Detalhes"></div>
        <div class="row-actions">
          <button class="btn secondary" id="sheet-cancel">Cancelar</button>
          <button class="btn" id="sheet-save">Salvar</button>
        </div>`;
    } else if(view === "shopping"){
      inner = `
        <h2>Novo item</h2>
        <div class="field" style="margin-bottom:0"><label>O que precisa comprar?</label><input id="in-item" placeholder="Ex: Leite"></div>
        <div class="row-actions">
          <button class="btn secondary" id="sheet-cancel">Cancelar</button>
          <button class="btn" id="sheet-save">Adicionar</button>
        </div>`;
    } else if(view === "tasks"){
      inner = `
        <h2>Nova tarefa</h2>
        <div class="field"><label>Título</label><input id="in-title" placeholder="Ex: Levar o cachorro ao veterinário"></div>
        <div class="field"><label>Responsável (opcional)</label><input id="in-assignee" placeholder="Ex: Ana"></div>
        <div class="field" style="margin-bottom:0"><label>Prazo (opcional)</label><input id="in-due" type="date"></div>
        <div class="row-actions">
          <button class="btn secondary" id="sheet-cancel">Cancelar</button>
          <button class="btn" id="sheet-save">Salvar</button>
        </div>`;
    }

    backdrop.innerHTML = `<div class="sheet"><div class="handle"></div>${inner}</div>`;
    document.body.appendChild(backdrop);

    $("#sheet-cancel", backdrop).addEventListener("click", () => backdrop.remove());
    $("#sheet-save", backdrop).addEventListener("click", () => {
      if(view === "calendar"){
        const title = $("#in-title", backdrop).value.trim();
        const date = $("#in-date", backdrop).value;
        const time = $("#in-time", backdrop).value;
        const notes = $("#in-notes", backdrop).value.trim();
        if(!title || !date){ toast("Preencha título e data."); return; }
        state.events.push({ id: uid(), title, date, time, notes });
        calendarSelected = date;
      } else if(view === "shopping"){
        const name = $("#in-item", backdrop).value.trim();
        if(!name){ toast("Digite um item."); return; }
        const list = state.lists.find(l=>l.id===activeListId);
        if(list) list.items.push({ id: uid(), name, checked:false });
      } else if(view === "tasks"){
        const title = $("#in-title", backdrop).value.trim();
        const assignee = $("#in-assignee", backdrop).value.trim();
        const dueDate = $("#in-due", backdrop).value;
        if(!title){ toast("Digite um título."); return; }
        state.tasks.push({ id: uid(), title, assignee, dueDate, done:false });
      }
      save();
      backdrop.remove();
      render();
    });
  }

  // ---------------- Helpers ----------------
  function escapeHTML(s){
    return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function formatDatePT(iso){
    if(!iso) return "";
    const [y,m,d] = iso.split("-").map(Number);
    const dt = new Date(y, m-1, d);
    const weekday = ["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"][dt.getDay()];
    return `${d} de ${MONTHS[m-1]} · ${weekday}`;
  }

  // ---------------- Boot ----------------
  document.addEventListener("DOMContentLoaded", () => {
    const hashView = location.hash.replace("#/","");
    if(views.includes(hashView)) currentView = hashView;
    render();

    if("serviceWorker" in navigator){
      navigator.serviceWorker.register("sw.js").catch(()=>{});
    }
  });
})();

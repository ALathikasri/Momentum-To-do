/* MOMENTUM app logic — tasks, filters, achievements, streaks and focus timer */
(() => {
  "use strict";
  const TASKS_KEY = "momentum.tasks.v2";
  const OLD_TASKS_KEY = "daymark.tasks.v1";
  const SETTINGS_KEY = "momentum.settings.v1";
  const HISTORY_KEY = "momentum.completions.v1";
  const $ = (id) => document.getElementById(id);
  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  };
  const dateLabel = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric"});
  const safeRead = (key, fallback) => {
    try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
    catch (error) { console.warn(`Could not read ${key}`, error); return fallback; }
  };
  const safeWrite = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (error) { showToast("Storage is unavailable. Your changes may not persist."); console.warn(error); return false; }
  };

  let tasks = safeRead(TASKS_KEY, null);
  if (!Array.isArray(tasks)) {
    const oldTasks = safeRead(OLD_TASKS_KEY, []);
    tasks = Array.isArray(oldTasks) ? oldTasks.map((t) => ({
      id: String(t.id || (Date.now()+Math.random())), text: String(t.text || t.title || ""),
      done: Boolean(t.done || t.completed), priority: "medium", category: "Other",
      dueDate: "", createdAt: new Date().toISOString(), completedAt: t.done || t.completed ? todayISO() : null
    })) : [];
    safeWrite(TASKS_KEY, tasks);
  }
  tasks = tasks.filter(t => t && typeof t.text === "string").map(t => ({
    id: String(t.id || (Date.now()+Math.random())), text:t.text, done:Boolean(t.done),
    priority:["high","medium","low"].includes(t.priority)?t.priority:"medium",
    category:["Study","Personal","Work","Other"].includes(t.category)?t.category:"Other",
    dueDate:typeof t.dueDate==="string"?t.dueDate:"", createdAt:t.createdAt || new Date().toISOString(),
    completedAt:t.completedAt || null
  }));
  let history = safeRead(HISTORY_KEY, {});
  if (!history || typeof history !== "object" || Array.isArray(history)) history = {};
  let settings = safeRead(SETTINGS_KEY, {theme:"light"});
  if (!settings || typeof settings !== "object") settings = {theme:"light"};
  let currentFilter = "all";
  let toastTimer;
  let timerInterval = null;
  const FOCUS_SECONDS = 25 * 60;
  let remainingSeconds = FOCUS_SECONDS;
  let timerEndAt = null;

  function persist() { safeWrite(TASKS_KEY, tasks); safeWrite(HISTORY_KEY, history); }
  function showToast(message) {
    const toast = $("toast"); toast.textContent = message; toast.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }
  function completionCount() { return tasks.filter(t => t.done).length; }
  function activeCount() { return tasks.filter(t => !t.done).length; }
  function dailyCount(iso) { return Number(history[iso] || 0); }
  function recordCompletion(iso) { history[iso] = dailyCount(iso) + 1; }
  function getStreak() {
    let streak = 0; const d = new Date(`${todayISO()}T00:00:00`);
    if (!dailyCount(todayISO())) d.setDate(d.getDate()-1);
    while (dailyCount(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`) > 0) {
      streak++; d.setDate(d.getDate()-1);
    }
    return streak;
  }
  function getScore() { return completionCount() * 10 + getStreak() * 5; }
  function renderStats() {
    const done=completionCount(), active=activeCount(), total=tasks.length, rate=total?Math.round(done/total*100):0;
    $("completedStat").textContent=done; $("remainingStat").textContent=active;
    $("scoreStat").innerHTML=`${getScore()}<span class="score-unit"> pts</span>`;
    $("rateStat").textContent=`${rate}%`; $("rateCaption").textContent=total?`${done} of ${total} completed`:"Let's get started";
    $("taskTotal").textContent=`${total} TASK${total===1?"":"S"}`;
    $("navTaskCount").textContent=active; $("allCount").textContent=total; $("activeCount").textContent=active; $("doneCount").textContent=done;
    $("streakCount").textContent=getStreak();
    $("bannerProgress").textContent=`${rate}%`; $("bannerProgressBar").style.width=`${rate}%`;
  }
  function renderTasks() {
    const list=$("taskList"); list.textContent="";
    const filtered=tasks.filter(t=>currentFilter==="all"||(currentFilter==="active"&&!t.done)||(currentFilter==="done"&&t.done));
    filtered.sort((a,b)=>Number(a.done)-Number(b.done) || new Date(b.createdAt)-new Date(a.createdAt));
    $("emptyState").hidden=filtered.length>0;
    if (!filtered.length) {
      $("emptyState").querySelector("strong").textContent = tasks.length ? "Nothing to see here" : "Your next win starts here";
      $("emptyState").querySelector("p").textContent = tasks.length ? "Try another filter or add a new task." : "Add a task and build your momentum.";
    }
    filtered.forEach(task=>{
      const item=document.createElement("article"); item.className=`task-item${task.done?" completed":""}`; item.dataset.id=task.id;
      const check=document.createElement("input"); check.type="checkbox"; check.className="task-check"; check.checked=task.done; check.setAttribute("aria-label",`Mark ${task.text} ${task.done?"active":"complete"}`);
      const main=document.createElement("div"); main.className="task-main";
      const title=document.createElement("span"); title.className="task-title"; title.textContent=task.text; main.append(title);
      const meta=document.createElement("div"); meta.className="task-meta";
      const priority=document.createElement("span"); priority.className=`meta-chip priority-chip priority-${task.priority}`; priority.textContent=`${task.priority[0].toUpperCase()+task.priority.slice(1)} priority`; meta.append(priority);
      const category=document.createElement("span"); category.className="meta-chip"; category.textContent=({Study:"📚 Study",Personal:"🌱 Personal",Work:"💻 Work",Other:"✨ Other"})[task.category]; meta.append(category);
      if(task.dueDate){const due=document.createElement("span");const overdue=!task.done&&task.dueDate<todayISO();due.className=`meta-chip${overdue?" due-overdue":""}`;due.textContent=`${overdue?"Overdue · ":"Due "}${dateLabel(task.dueDate)}`;meta.append(due);}
      main.append(meta);
      const del=document.createElement("button");del.type="button";del.className="delete-task";del.dataset.action="delete";del.setAttribute("aria-label",`Delete ${task.text}`);del.textContent="×";
      item.append(check,main,del); list.append(item);
    });
    renderStats(); renderAchievements(); renderWeek(); renderCalendar();
  }
  function renderAchievements() {
    const total=completionCount(), streak=getStreak();
    const achievements=[
      {id:"first",icon:"🌱",title:"First step",desc:"Complete your first task",earned:total>=1},
      {id:"five",icon:"⭐",title:"On a roll",desc:"Complete 5 tasks",earned:total>=5},
      {id:"ten",icon:"🚀",title:"Momentum maker",desc:"Complete 10 tasks",earned:total>=10},
      {id:"streak",icon:"🔥",title:"Consistency club",desc:"Build a 3-day streak",earned:streak>=3},
      {id:"all",icon:"🏆",title:"Clean slate",desc:"Complete every task on your list",earned:tasks.length>0&&activeCount()===0}
    ];
    const wrap=$("achievementList");wrap.textContent="";
    achievements.forEach(a=>{const row=document.createElement("div");row.className=`achievement${a.earned?" unlocked":""}`;
      const ico=document.createElement("span");ico.className="achievement-icon";ico.textContent=a.icon;
      const copy=document.createElement("div");const strong=document.createElement("strong");strong.textContent=a.title;const small=document.createElement("small");small.textContent=a.desc;copy.append(strong,small);
      const status=document.createElement("span");status.className="achievement-status";status.textContent=a.earned?"UNLOCKED":"LOCKED";row.append(ico,copy,status);wrap.append(row);
    });
  }
  function renderWeek() {
    const wrap=$("weekDays");wrap.textContent="";const now=new Date();const day=now.getDay();const mondayOffset=(day+6)%7;
    const monday=new Date(now);monday.setDate(now.getDate()-mondayOffset);let total=0;
    const labels=["M","T","W","T","F","S","S"];
    for(let i=0;i<7;i++){const d=new Date(monday);d.setDate(monday.getDate()+i);const iso=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;const count=dailyCount(iso);total+=count;
      const col=document.createElement("div");col.className=`day-column${iso===todayISO()?" today":""}`;const barWrap=document.createElement("div");barWrap.className="day-bar-wrap";const bar=document.createElement("div");bar.className="day-bar";bar.style.height=`${Math.min(100,count*25)}%`;barWrap.append(bar);const label=document.createElement("span");label.textContent=labels[i];col.append(barWrap,label);wrap.append(col);}
    $("weekTotal").textContent=`${total} this week`;
  }
  function addTask(text,priority,category,dueDate){
    const clean=text.trim();if(!clean){$("formError").textContent="Please enter a task before adding it."; $("taskInput").focus();return;}
    if(tasks.some(t=>!t.done&&t.text.toLowerCase()===clean.toLowerCase())){$("formError").textContent="That task is already on your active list.";return;}
    $("formError").textContent="";
    tasks.unshift({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random()),text:clean,done:false,priority,category,dueDate,createdAt:new Date().toISOString(),completedAt:null});
    persist();renderTasks();$("taskInput").value="";$("taskInput").focus();showToast("Task added. Your next win awaits! ✨");
  }
  function toggleTask(id,done){
    const task=tasks.find(t=>t.id===id);if(!task)return;
    task.done=done;task.completedAt=done?todayISO():null;
    if(done){recordCompletion(todayISO());showToast("Nice work! +10 momentum points 🎉");}
    persist();renderTasks();
  }
  function deleteTask(id){tasks=tasks.filter(t=>t.id!==id);persist();renderTasks();showToast("Task removed.");}


  // Sticky notes are saved separately from tasks, so they remain after refresh.
  const NOTES_KEY = "momentum.notes.v1";
  let notes = safeRead(NOTES_KEY, []);
  if (!Array.isArray(notes)) notes = [];
  notes = notes.filter(n => n && typeof n.text === "string");

  function renderNotes() {
    const wrap = $("stickyNotesList");
    wrap.textContent = "";
    $("notesEmpty").hidden = notes.length > 0;
    notes.forEach(note => {
      const card = document.createElement("article");
      card.className = "sticky-note";
      card.dataset.id = note.id;
      const text = document.createElement("p");
      text.textContent = note.text;
      const date = document.createElement("small");
      date.textContent = note.createdAt ? new Date(note.createdAt).toLocaleDateString(undefined,{month:"short",day:"numeric"}) : "Saved note";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "note-delete";
      remove.dataset.action = "delete-note";
      remove.setAttribute("aria-label", "Delete note");
      remove.textContent = "×";
      card.append(text, date, remove);
      wrap.append(card);
    });
  }
  $("noteInput").addEventListener("input", () => {
    $("noteCharCount").textContent = `${$("noteInput").value.length} / 500`;
    $("noteError").textContent = "";
  });
  $("noteForm").addEventListener("submit", e => {
    e.preventDefault();
    const value = $("noteInput").value.trim();
    if (!value) { $("noteError").textContent = "Write something before saving your note."; $("noteInput").focus(); return; }
    notes.unshift({id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()+Math.random()), text:value, createdAt:new Date().toISOString()});
    safeWrite(NOTES_KEY, notes);
    $("noteInput").value = "";
    $("noteCharCount").textContent = "0 / 500";
    $("noteError").textContent = "";
    renderNotes();
    showToast("Note saved in your sticky notes corner. 📝");
  });
  $("stickyNotesList").addEventListener("click", e => {
    const button = e.target.closest('[data-action="delete-note"]');
    if (!button) return;
    const id = button.closest(".sticky-note").dataset.id;
    notes = notes.filter(note => note.id !== id);
    safeWrite(NOTES_KEY, notes);
    renderNotes();
    showToast("Note deleted.");
  });

  // Monthly calendar: tasks appear on their due dates; selecting a day shows its task list.
  let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let selectedCalendarDate = todayISO();
  const toISO = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  function renderCalendar() {
    const grid = $("calendarGrid");
    if (!grid) return;
    grid.textContent = "";
    $("calendarMonthLabel").textContent = calendarMonth.toLocaleDateString(undefined,{month:"long",year:"numeric"});
    const first = new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),1);
    const start = new Date(first);
    start.setDate(first.getDate()-((first.getDay()+6)%7));
    for (let i=0;i<42;i++) {
      const date = new Date(start); date.setDate(start.getDate()+i);
      const iso = toISO(date);
      const dayTasks = tasks.filter(t=>t.dueDate===iso);
      const button = document.createElement("button"); button.type="button";
      button.className = `calendar-day${date.getMonth()!==calendarMonth.getMonth()?" outside":""}${iso===todayISO()?" today":""}${iso===selectedCalendarDate?" selected":""}${dayTasks.length&&dayTasks.every(t=>t.done)?" all-done":""}`;
      button.setAttribute("aria-label",`${date.toLocaleDateString(undefined,{month:"long",day:"numeric",year:"numeric"})}, ${dayTasks.length} tasks`);
      const number=document.createElement("span");number.className="day-number";number.textContent=date.getDate();button.append(number);
      if(dayTasks.length){const dot=document.createElement("i");dot.className="day-indicator";button.append(dot);}
      button.addEventListener("click",()=>{selectedCalendarDate=iso;calendarMonth=new Date(date.getFullYear(),date.getMonth(),1);renderCalendar();});
      grid.append(button);
    }
    const selected = new Date(`${selectedCalendarDate}T00:00:00`);
    $("selectedDateLabel").textContent=selected.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"});
    const dayTasks=tasks.filter(t=>t.dueDate===selectedCalendarDate);
    $("selectedDateCount").textContent=dayTasks.length?`${dayTasks.length} task${dayTasks.length===1?"":"s"} scheduled`:"No tasks scheduled";
    const list=$("calendarDayTasks");list.textContent="";
    if(!dayTasks.length){const empty=document.createElement("div");empty.className="calendar-no-tasks";empty.textContent="Nothing planned for this day. Enjoy the breathing room!";list.append(empty);return;}
    dayTasks.forEach(task=>{const row=document.createElement("div");row.className=`calendar-task-row${task.done?" done":""}`;const title=document.createElement("span");title.className="calendar-task-title";title.textContent=task.text;const priority=document.createElement("span");priority.className="calendar-task-priority";priority.textContent=task.priority.toUpperCase();row.append(title,priority);list.append(row);});
  }
  $("calendarPrev").addEventListener("click",()=>{calendarMonth.setMonth(calendarMonth.getMonth()-1);renderCalendar();});
  $("calendarNext").addEventListener("click",()=>{calendarMonth.setMonth(calendarMonth.getMonth()+1);renderCalendar();});

  // A daily affirmation is selected once per date; users can request another at any time.
  const AFFIRMATION_KEY="momentum.affirmation.v1";
  const affirmations=[
    "I am capable of making meaningful progress, one step at a time.",
    "I do not need to be perfect; I only need to keep showing up.",
    "My effort today is building the future I want.",
    "I can learn difficult things with patience and practice.",
    "Small actions, repeated consistently, create big changes.",
    "I give myself permission to grow at my own pace.",
    "I have the focus to begin and the strength to keep going.",
    "Every challenge is a chance to become more capable.",
    "I am proud of the progress I make, however small it seems.",
    "Today, I choose progress over procrastination."
  ];
  let affirmationState=safeRead(AFFIRMATION_KEY,{});
  if(!affirmationState||typeof affirmationState!=="object")affirmationState={};
  function showAffirmation(forceNew=false){
    const today=todayISO();let index=Number(affirmationState.date===today?affirmationState.index:NaN);
    if(!Number.isInteger(index)||index<0||index>=affirmations.length)index=Math.floor(Math.random()*affirmations.length);
    if(forceNew&&affirmations.length>1){let next=index;while(next===index)next=Math.floor(Math.random()*affirmations.length);index=next;}
    affirmationState={date:today,index};safeWrite(AFFIRMATION_KEY,affirmationState);$("affirmationText").textContent=affirmations[index];
  }
  $("newAffirmation").addEventListener("click",()=>{showAffirmation(true);showToast("A fresh reminder, just for you. ✨");});

  // Export and restore data locally; no information is uploaded to a server.
  function downloadFile(filename,content,type){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);}
  function exportFullBackup(){const backup={app:"MOMENTUM",version:3,exportedAt:new Date().toISOString(),tasks,notes,history,settings};downloadFile(`momentum-backup-${todayISO()}.json`,JSON.stringify(backup,null,2),"application/json");showToast("Your full MOMENTUM backup is ready. 💾");}
  function csvCell(value){let text=String(value??"");if(/^[=+\-@\t\r]/.test(text))text="'"+text;return `"${text.replace(/"/g,'""')}"`;}
  function exportTasksCsv(){const rows=[["Task","Status","Priority","Category","Due date","Created at","Completed at"],...tasks.map(t=>[t.text,t.done?"Done":"Active",t.priority,t.category,t.dueDate,t.createdAt,t.completedAt||""])];downloadFile(`momentum-tasks-${todayISO()}.csv`,rows.map(row=>row.map(csvCell).join(",")).join("\r\n"),"text/csv;charset=utf-8");showToast("Tasks exported as CSV.");}
  $("exportBackup").addEventListener("click",exportFullBackup);
  $("exportCsv").addEventListener("click",exportTasksCsv);
  $("importBackup").addEventListener("change",async e=>{
    const file=e.target.files&&e.target.files[0];if(!file)return;
    try{
      if(file.size>5*1024*1024)throw new Error("Backup file is larger than 5 MB.");
      const data=JSON.parse(await file.text());
      if(!data||data.app!=="MOMENTUM"||!Array.isArray(data.tasks)||!Array.isArray(data.notes)||!data.history||typeof data.history!=="object"||Array.isArray(data.history))throw new Error("This doesn't look like a valid MOMENTUM backup.");
      if(!confirm("Restoring this backup will replace your current tasks, sticky notes and completion history. Continue?"))return;
      tasks=data.tasks.filter(t=>t&&typeof t.text==="string").map(t=>({id:String(t.id||Date.now()+Math.random()),text:t.text.slice(0,120),done:Boolean(t.done),priority:["high","medium","low"].includes(t.priority)?t.priority:"medium",category:["Study","Personal","Work","Other"].includes(t.category)?t.category:"Other",dueDate:typeof t.dueDate==="string"?t.dueDate:"",createdAt:t.createdAt||new Date().toISOString(),completedAt:t.completedAt||null}));
      notes=data.notes.filter(n=>n&&typeof n.text==="string").map(n=>({id:String(n.id||Date.now()+Math.random()),text:n.text.slice(0,500),createdAt:n.createdAt||new Date().toISOString()}));
      history=data.history; if(data.settings&&typeof data.settings==="object"&&["light","dark"].includes(data.settings.theme))settings={...settings,theme:data.settings.theme};
      persist();safeWrite(NOTES_KEY,notes);safeWrite(SETTINGS_KEY,settings);applyTheme();renderTasks();renderNotes();showToast("Backup restored successfully. Welcome back! 💚");
    }catch(error){showToast(error.message||"Could not restore that backup.");}
    finally{e.target.value="";}
  });

  $("taskForm").addEventListener("submit",e=>{e.preventDefault();addTask($("taskInput").value,$("priorityInput").value,$("categoryInput").value,$("dueDateInput").value);});
  $("taskList").addEventListener("change",e=>{if(e.target.classList.contains("task-check"))toggleTask(e.target.closest(".task-item").dataset.id,e.target.checked);});
  $("taskList").addEventListener("click",e=>{const btn=e.target.closest('[data-action="delete"]');if(btn)deleteTask(btn.closest(".task-item").dataset.id);});
  document.querySelectorAll(".filter-btn").forEach(btn=>btn.addEventListener("click",()=>{currentFilter=btn.dataset.filter;document.querySelectorAll(".filter-btn").forEach(b=>b.classList.toggle("active",b===btn));renderTasks();}));
  $("clearCompleted").addEventListener("click",()=>{const before=tasks.length;tasks=tasks.filter(t=>!t.done);if(before!==tasks.length){persist();renderTasks();showToast("Completed tasks cleared.");}});
  $("themeToggle").addEventListener("click",()=>{settings.theme=settings.theme==="dark"?"light":"dark";applyTheme();safeWrite(SETTINGS_KEY,settings);});
  function applyTheme(){const dark=settings.theme==="dark";document.body.classList.toggle("dark",dark);$("themeIcon").textContent=dark?"☀":"☾";$("themeText").textContent=dark?"Light mode":"Dark mode";}
  $("todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase();

  function updateTimerUI(){const mins=Math.floor(remainingSeconds/60),secs=remainingSeconds%60;$("timerDisplay").textContent=`${String(mins).padStart(2,"0")}:${String(secs).padStart(2,"0")}`;$("timerProgress").style.strokeDashoffset=490.1*(1-remainingSeconds/FOCUS_SECONDS);}
  function stopTimer(){if(timerInterval){clearInterval(timerInterval);timerInterval=null;}}
  function tick(){if(timerEndAt){remainingSeconds=Math.max(0,Math.ceil((timerEndAt-Date.now())/1000));updateTimerUI();if(remainingSeconds<=0){stopTimer();timerEndAt=null;$("timerStart").textContent="▶ Start focus";$("timerStatus").textContent="SESSION COMPLETE";showToast("Focus session complete. Amazing work! 🏆");}}}
  $("timerStart").addEventListener("click",()=>{if(timerInterval){stopTimer();timerEndAt=null;$("timerStart").textContent="▶ Resume focus";$("timerStatus").textContent="PAUSED";return;}if(remainingSeconds<=0)remainingSeconds=FOCUS_SECONDS;timerEndAt=Date.now()+remainingSeconds*1000;$("timerStart").textContent="Ⅱ Pause";$("timerStatus").textContent="YOU'RE IN THE ZONE";timerInterval=setInterval(tick,250);});
  $("timerReset").addEventListener("click",()=>{stopTimer();timerEndAt=null;remainingSeconds=FOCUS_SECONDS;$("timerStart").textContent="▶ Start focus";$("timerStatus").textContent="READY WHEN YOU ARE";updateTimerUI();});
  applyTheme();updateTimerUI();renderTasks();renderNotes();showAffirmation();renderCalendar();
})();
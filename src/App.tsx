import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen, Briefcase, Building2, Check, ChevronRight, Coffee, Download,
  ExternalLink, Heart, Home, Lightbulb, Link2, MessageCircle, Newspaper,
  Plus, Sprout, Trash2, Users, Wallet, X, Youtube,
} from "lucide-react";
import "./App.css";

type Tab = "today" | "areas" | "ideas" | "people" | "learn";
type Period = "today" | "tomorrow" | "week";
type Profession = "none" | "teacher" | "medical" | "business";
type Area = "health" | "work" | "business" | "money" | "home" | "people" | "growth" | "rest";
type Task = { id: string; title: string; area: Area; period: Period; done: boolean };
type Idea = { id: string; title: string; area: Area | "all" };
type Person = { id: string; name: string; birthday: string; note: string; phone: string };
type Material = { id: string; title: string; url: string; note: string };
type Data = {
  tasks: Task[];
  ideas: Idea[];
  contacts: Person[];
  materials: Material[];
  profession: Profession;
  focus: string;
  topic: string;
  learnedWeek: string;
};

const KEY = "moe-life-window-v1";
const AREAS: { id: Area; label: string; icon: typeof Heart; emoji: string; shade: string }[] = [
  { id: "health", label: "Здоровье", icon: Heart, emoji: "🌿", shade: "sage" },
  { id: "work", label: "Работа", icon: Briefcase, emoji: "🧭", shade: "blue" },
  { id: "business", label: "Бизнес", icon: Building2, emoji: "✨", shade: "gold" },
  { id: "money", label: "Деньги", icon: Wallet, emoji: "🪙", shade: "green" },
  { id: "home", label: "Дом", icon: Home, emoji: "🏡", shade: "peach" },
  { id: "people", label: "Близкие", icon: Users, emoji: "💛", shade: "pink" },
  { id: "growth", label: "Развитие", icon: Sprout, emoji: "🌱", shade: "mint" },
  { id: "rest", label: "Отдых", icon: Coffee, emoji: "☕", shade: "lilac" },
];
const PERIODS: { id: Period; label: string }[] = [
  { id: "today", label: "Сегодня" }, { id: "tomorrow", label: "Завтра" }, { id: "week", label: "На неделе" },
];
const TOPICS = [
  ["health", "Здоровье", "Что помогает лучше высыпаться?"],
  ["science", "Наука", "Какая научная идея изменила обычную жизнь?"],
  ["money", "Деньги", "Как устроить простой личный бюджет?"],
  ["psychology", "Психология", "Как отдыхать без чувства вины?"],
  ["history", "История", "Какое событие изменило XX век?"],
  ["nature", "Природа", "Какие растения и животные живут рядом?"],
  ["technology", "Технологии", "Как нейросеть превращает вопрос в ответ?"],
  ["business", "Бизнес", "Как проверить идею до больших вложений?"],
  ["learning", "Обучение", "Как учиться понемногу и не бросать?"],
  ["culture", "Культура", "Почему одни здания запоминаются?"],
] as const;
const EMPTY: Data = { tasks: [], ideas: [], contacts: [], materials: [], profession: "none", focus: "", topic: "health", learnedWeek: "" };

function uid() { return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2); }
function periodLabel(value: Period) { return PERIODS.find((item) => item.id === value)?.label ?? "Сегодня"; }
function dateKey(date = new Date()) { return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-"); }
function currentWeek() {
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dateKey(d);
}
function validArea(value: unknown): value is Area { return AREAS.some((item) => item.id === value); }
function parseDate(value: unknown) {
  if (typeof value !== "string") return "";
  const s = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?$/);
  if (!m) return "";
  return [Number(m[3] || 2000), String(Number(m[1])).padStart(2, "0"), String(Number(m[2])).padStart(2, "0")].join("-");
}
function normalize(value: unknown): Data {
  if (!value || typeof value !== "object") return { ...EMPTY };
  const raw = value as Record<string, unknown>;
  const arr = (v: unknown) => Array.isArray(v) ? v : [];
  const tasks: Task[] = arr(raw.tasks).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const x = item as Record<string, unknown>; const title = String(x.title ?? x.text ?? "").trim();
    if (!title) return [];
    const oldArea = String(x.area ?? x.areaId ?? "");
    const oldPeriod = String(x.period ?? x.when ?? "");
    return [{ id: String(x.id ?? uid()), title, area: validArea(oldArea) ? oldArea : oldArea === "close" ? "people" : "health", period: oldPeriod === "tomorrow" ? "tomorrow" : oldPeriod === "week" || oldPeriod === "thisWeek" ? "week" : "today", done: Boolean(x.done ?? x.completed) }];
  });
  const ideas: Idea[] = arr(raw.ideas).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const x = item as Record<string, unknown>; const title = String(x.title ?? x.text ?? "").trim();
    if (!title) return [];
    const area = String(x.area ?? x.areaId ?? "all");
    return [{ id: String(x.id ?? uid()), title, area: validArea(area) ? area : "all" }];
  });
  const contacts: Person[] = arr(raw.contacts ?? raw.people).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const x = item as Record<string, unknown>; const name = String(x.name ?? "").trim();
    return name ? [{ id: String(x.id ?? uid()), name, birthday: parseDate(x.birthday), note: String(x.note ?? x.notes ?? ""), phone: String(x.phone ?? "") }] : [];
  });
  const materials: Material[] = arr(raw.materials ?? raw.news).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const x = item as Record<string, unknown>; const title = String(x.title ?? x.name ?? "").trim();
    return title ? [{ id: String(x.id ?? uid()), title, url: String(x.url ?? ""), note: String(x.note ?? x.text ?? "") }] : [];
  });
  const profession = raw.profession === "teacher" || raw.profession === "medical" || raw.profession === "business" ? raw.profession : "none";
  const topic = String(raw.topic ?? raw.selectedTopicId ?? "health");
  return { tasks, ideas, contacts, materials, profession, focus: String(raw.focus ?? raw.weeklyFocus ?? ""), topic: TOPICS.some((t) => t[0] === topic) ? topic : "health", learnedWeek: String(raw.learnedWeek ?? raw.learnedWeekKey ?? "") };
}
function csvRows(text: string) {
  const rows: string[][] = []; let row: string[] = []; let value = ""; let quoted = false; const source = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '"') { if (quoted && source[i + 1] === '"') { value += '"'; i++; } else quoted = !quoted; }
    else if (c === "," && !quoted) { row.push(value.trim()); value = ""; }
    else if ((c === "\n" || c === "\r") && !quoted) { if (c === "\r" && source[i + 1] === "\n") i++; row.push(value.trim()); if (row.some(Boolean)) rows.push(row); row = []; value = ""; }
    else value += c;
  }
  row.push(value.trim()); if (row.some(Boolean)) rows.push(row); return rows;
}
function upcomingBirthday(value: string) {
  const s = parseDate(value); if (!s) return null;
  const [, monthText, dayText] = s.split("-"); const month = Number(monthText); const day = Number(dayText);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let date = new Date(today.getFullYear(), month - 1, day);
  if (date.getMonth() !== month - 1) date = new Date(today.getFullYear(), month, 0);
  if (date < today) { date = new Date(today.getFullYear() + 1, month - 1, day); if (date.getMonth() !== month - 1) date = new Date(today.getFullYear() + 1, month, 0); }
  const days = Math.round((date.getTime() - today.getTime()) / 86400000);
  return { date, days, label: days === 0 ? "Сегодня" : days === 1 ? "Завтра" : "через " + days + " дн." };
}
function niceDate(date: Date) { return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(date); }
function holidaysFor(profession: Profession) {
  const common = [
    { name: "Новый год", month: 1, day: 1 }, { name: "День защитника Отечества", month: 2, day: 23 },
    { name: "8 Марта", month: 3, day: 8 }, { name: "День Победы", month: 5, day: 9 },
    { name: "День России", month: 6, day: 12 }, { name: "День народного единства", month: 11, day: 4 },
  ];
  const extra = profession === "teacher" ? [{ name: "Начало учебного года", month: 9, day: 1 }, { name: "День учителя", month: 10, day: 5 }]
    : profession === "business" ? [{ name: "День российского предпринимательства", month: 5, day: 26 }]
    : profession === "medical" ? [{ name: "День медицинского работника", month: 6, day: 15, thirdSunday: true }]
    : [];
  return [...common, ...extra].map((item) => {
    const year = new Date().getFullYear();
    let date = new Date(year, item.month - 1, item.day);
    if ("thirdSunday" in item && item.thirdSunday) {
      const first = new Date(year, 5, 1); const offset = (7 - first.getDay()) % 7; date = new Date(year, 5, 1 + offset + 14);
    }
    const now = new Date(); now.setHours(0, 0, 0, 0);
    if (date < now) {
      const nextYear = year + 1; date = new Date(nextYear, item.month - 1, item.day);
      if ("thirdSunday" in item && item.thirdSunday) { const first = new Date(nextYear, 5, 1); date = new Date(nextYear, 5, 1 + ((7 - first.getDay()) % 7) + 14); }
    }
    return { name: item.name, date };
  }).sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 3);
}
function App() {
  const [data, setData] = useState<Data>({ ...EMPTY });
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("today");
  const [period, setPeriod] = useState<Period>("today");
  const [areaFilter, setAreaFilter] = useState<Area | "all">("all");
  const [taskArea, setTaskArea] = useState<Area>("health");
  const [taskText, setTaskText] = useState("");
  const [ideaText, setIdeaText] = useState("");
  const [ideaArea, setIdeaArea] = useState<Area | "all">("all");
  const [ideaSection, setIdeaSection] = useState<"ideas" | "materials">("ideas");
  const [materialTitle, setMaterialTitle] = useState("");
  const [materialUrl, setMaterialUrl] = useState("");
  const [materialNote, setMaterialNote] = useState("");
  const [contactModal, setContactModal] = useState(false);
  const [contact, setContact] = useState({ name: "", birthday: "", phone: "", note: "" });
  const [notice, setNotice] = useState("");
  const [showDone, setShowDone] = useState(false);
  const csvRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try { const saved = localStorage.getItem(KEY); if (saved) setData(normalize(JSON.parse(saved))); }
    catch { setNotice("Не получилось прочитать записи."); }
    finally { setReady(true); }
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(data)); }, [data, ready]);
  useEffect(() => {
    if (!ready) return;
    const url = new URL(location.href); const title = url.searchParams.get("shared_title") || ""; const text = url.searchParams.get("shared_text") || ""; const link = url.searchParams.get("shared_url") || "";
    if (!title && !text && !link) return;
    setData((old) => ({ ...old, materials: [{ id: uid(), title: (title || text || link).slice(0, 150), url: link, note: title && text ? text : "" }, ...old.materials] }));
    history.replaceState({}, "", url.pathname); setNotice("Ссылка сохранена в банке новостей.");
  }, [ready]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(""), 3000); return () => clearTimeout(timer); }, [notice]);

  const openTasks = useMemo(() => data.tasks.filter((task) => !task.done), [data.tasks]);
  const tasks = openTasks.filter((task) => task.period === period && (areaFilter === "all" || task.area === areaFilter));
  const finished = data.tasks.filter((task) => task.done);
  const birthdays = data.contacts.map((person) => ({ person, next: upcomingBirthday(person.birthday) })).filter((item) => item.next).sort((a, b) => (a.next?.days ?? 999) - (b.next?.days ?? 999));
  const holidays = holidaysFor(data.profession);
  const topic = TOPICS.find((item) => item[0] === data.topic) ?? TOPICS[0];
  const learned = data.learnedWeek === currentWeek();

  function addTask(event: React.FormEvent) {
    event.preventDefault(); const title = taskText.trim(); if (!title) return;
    setData((old) => ({ ...old, tasks: [{ id: uid(), title, area: areaFilter === "all" ? taskArea : areaFilter, period, done: false }, ...old.tasks] }));
    setTaskText(""); setNotice("Дело добавлено.");
  }
  function toggleTask(id: string) { setData((old) => ({ ...old, tasks: old.tasks.map((item) => item.id === id ? { ...item, done: !item.done } : item) })); }
  function addIdea(event: React.FormEvent) {
    event.preventDefault(); const title = ideaText.trim(); if (!title) return;
    setData((old) => ({ ...old, ideas: [{ id: uid(), title, area: ideaArea }, ...old.ideas] })); setIdeaText(""); setNotice("Идея сохранена.");
  }
  function ideaToTask(idea: Idea) {
    setData((old) => ({ ...old, tasks: [{ id: uid(), title: idea.title, area: idea.area === "all" ? "growth" : idea.area, period: "today", done: false }, ...old.tasks], ideas: old.ideas.filter((item) => item.id !== idea.id) }));
    setPeriod("today"); setAreaFilter("all"); setTab("today"); setNotice("Идея стала делом.");
  }
  function saveMaterial(event: React.FormEvent) {
    event.preventDefault(); const title = materialTitle.trim(); if (!title) return;
    let url = materialUrl.trim(); if (url && !/^https?:\/\//i.test(url)) url = "https://" + url;
    setData((old) => ({ ...old, materials: [{ id: uid(), title, url, note: materialNote.trim() }, ...old.materials] }));
    setMaterialTitle(""); setMaterialUrl(""); setMaterialNote(""); setNotice("Материал сохранён.");
  }
  function addContact(event: React.FormEvent) {
    event.preventDefault(); if (!contact.name.trim()) return;
    setData((old) => ({ ...old, contacts: [{ id: uid(), name: contact.name.trim(), birthday: parseDate(contact.birthday), phone: contact.phone.trim(), note: contact.note.trim() }, ...old.contacts] }));
    setContact({ name: "", birthday: "", phone: "", note: "" }); setContactModal(false); setNotice("Контакт добавлен.");
  }
  function saveCopy() {
    const blob = new Blob([JSON.stringify({ version: 1, ...data }, null, 2)], { type: "application/json" });
    const objectUrl = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = objectUrl; a.download = "moe-plan-" + dateKey() + ".json"; a.click(); setTimeout(() => URL.revokeObjectURL(objectUrl), 1000); setNotice("Копия сохранена.");
  }
  async function restoreCopy(file: File) {
    try { const value = JSON.parse(await file.text()); if (!confirm("Заменить текущие записи данными из копии?")) return; setData(normalize(value)); setNotice("Копия восстановлена."); }
    catch { setNotice("Не получилось открыть эту копию."); }
  }
  async function importCsv(file: File) {
    try {
      const rows = csvRows(await file.text()); if (rows.length < 2) { setNotice("В CSV нет строк с контактами."); return; }
      const headers = rows[0].map((item) => item.toLocaleLowerCase("ru-RU"));
      const find = (keys: string[]) => headers.findIndex((header) => keys.some((key) => header.includes(key)));
      const ni = find(["name", "имя", "полное имя"]); const bi = find(["birthday", "день рождения", "дата рождения"]); const pi = find(["phone", "телефон"]); const ti = find(["notes", "заметка", "заметки"]);
      const added: Person[] = rows.slice(1).flatMap((row) => {
        const name = row[ni] || ""; if (!name.trim()) return [];
        const phone = pi >= 0 ? row[pi] || "" : ""; const key = name.toLocaleLowerCase("ru-RU");
        const existing = data.contacts.find((person) => person.name.toLocaleLowerCase("ru-RU") === key && (!phone || person.phone === phone));
        if (existing) return [];
        return [{ id: uid(), name: name.trim(), birthday: bi >= 0 ? parseDate(row[bi]) : "", phone, note: ti >= 0 ? row[ti] || "" : "" }];
      });
      setData((old) => ({ ...old, contacts: [...added, ...old.contacts] })); setNotice("Добавлено контактов: " + added.length + ".");
    } catch { setNotice("Не получилось прочитать CSV-файл."); }
  }

  function taskRow(task: Task) {
    const area = AREAS.find((item) => item.id === task.area) ?? AREAS[0];
    return <article className={"task-row" + (task.done ? " done" : "")} key={task.id}>
      <button className="check-button" type="button" aria-label="Отметить дело выполненным" onClick={() => toggleTask(task.id)}>{task.done ? <Check size={15} /> : null}</button>
      <div className="task-body"><b>{task.title}</b><small>{area.emoji} {area.label}</small></div>
      <button className="delete-button" type="button" aria-label="Удалить дело" onClick={() => setData((old) => ({ ...old, tasks: old.tasks.filter((item) => item.id !== task.id) }))}><X size={16} /></button>
    </article>;
  }

  const nav: { id: Tab; label: string; icon: typeof Heart }[] = [
    { id: "today", label: "Дела", icon: Check }, { id: "areas", label: "Сферы", icon: Sprout },
    { id: "ideas", label: "Идеи", icon: Lightbulb }, { id: "people", label: "Люди", icon: Users }, { id: "learn", label: "Узнавать", icon: BookOpen },
  ];

  return <div className="app">
    <header className="topbar"><button className="brand" type="button" onClick={() => { setTab("today"); setAreaFilter("all"); }}><span className="brand-mark">м</span><span><b>моё</b><small>пространство жизни</small></span></button><span className="top-note">бережно к себе <i>✦</i></span></header>
    <main className="content">
      {tab === "today" && <>
        <div className="intro"><p className="eyebrow">ТВОЁ ПРОСТРАНСТВО</p><h1>Пусть важное будет рядом.</h1><p>Один ясный шаг — уже достаточно.</p></div>
        <section className="focus-card"><div className="focus-label"><span>✦</span> Фокус недели</div><input value={data.focus} onChange={(event) => setData((old) => ({ ...old, focus: event.target.value }))} placeholder="На чём хочу сосредоточиться?" aria-label="Фокус недели" maxLength={100} /><div className="progress"><span style={{ width: (data.tasks.length ? Math.round(finished.length / data.tasks.length * 100) : 0) + "%" }} /></div></section>
        <div className="period-tabs">{PERIODS.map((item) => <button key={item.id} className={period === item.id ? "selected" : ""} type="button" onClick={() => setPeriod(item.id)}>{item.label}</button>)}</div>
        <div className="task-filter"><select value={areaFilter} onChange={(event) => setAreaFilter(event.target.value as Area | "all")} aria-label="Выбрать сферу"><option value="all">Все сферы</option>{AREAS.map((area) => <option key={area.id} value={area.id}>{area.label}</option>)}</select><small>{tasks.length ? tasks.length + " дел" : "спокойный список"}</small></div>
        <form className="quick-add" onSubmit={addTask}><span className="plus-tile"><Plus size={18} /></span><input value={taskText} onChange={(event) => setTaskText(event.target.value)} placeholder="Добавить дело…" aria-label="Новое дело" maxLength={140} /><select value={taskArea} onChange={(event) => setTaskArea(event.target.value as Area)} disabled={areaFilter !== "all"} aria-label="Сфера дела">{AREAS.map((area) => <option key={area.id} value={area.id}>{area.label}</option>)}</select><button className="add-button" type="submit" disabled={!taskText.trim()} aria-label="Добавить дело"><Plus size={18} /></button></form>
        <section className="section"><div className="section-head"><div><p className="eyebrow">{periodLabel(period).toLocaleUpperCase("ru-RU")}</p><h2>{period === "today" ? "Что сейчас важно" : period === "tomorrow" ? "Оставь место на завтра" : "Большие шаги недели"}</h2></div><span className="count">{String(tasks.length).padStart(2, "0")}</span></div>
          {tasks.length ? <div className="task-list">{tasks.map(taskRow)}</div> : <div className="empty"><span>{period === "today" ? "🌤️" : period === "tomorrow" ? "🌙" : "🌱"}</span><div><b>Пока свободно</b><p>Добавь дело, когда оно появится в голове.</p></div></div>}
          {finished.length > 0 && <div className="finished"><button type="button" onClick={() => setShowDone(!showDone)}>{showDone ? "Скрыть выполненное" : "Выполнено"} <span>{finished.length}</span><ChevronRight size={16} className={showDone ? "turned" : ""} /></button>{showDone && <div className="task-list">{finished.map(taskRow)}</div>}</div>}
        </section>
        <div className="shortcuts"><button type="button" onClick={() => setTab("ideas")}><span className="shortcut-icon peach"><Lightbulb size={18} /></span><span><b>Банк идей</b><small>{data.ideas.length ? data.ideas.length + " задумок" : "Сохрани мысль"}</small></span><ChevronRight size={16} /></button><button type="button" onClick={() => setTab("people")}><span className="shortcut-icon pink"><Users size={18} /></span><span><b>Люди рядом</b><small>{birthdays.length ? "Скоро: " + birthdays[0].person.name : "Дни рождения и заметки"}</small></span><ChevronRight size={16} /></button></div>
      </>}

      {tab === "areas" && <>
        <div className="intro"><p className="eyebrow">КАРТА ЖИЗНИ</p><h1>Твои сферы.</h1><p>Не нужно успевать всё. Замечай, что сейчас просит внимания.</p></div>
        <div className="areas-grid">{AREAS.map((area) => { const Icon = area.icon; const count = openTasks.filter((task) => task.area === area.id).length; const ideaCount = data.ideas.filter((idea) => idea.area === area.id).length; return <button className={"area-card " + area.shade} type="button" key={area.id} onClick={() => { setAreaFilter(area.id); setTab("today"); }}><span className="area-icon"><Icon size={20} /></span><b>{area.label}</b><small>{count ? count + " дел" : "свободно"}{ideaCount ? " · " + ideaCount + " ид." : ""}</small><ChevronRight size={16} /></button>; })}</div>
        <div className="soft-note"><span>✦</span><p>«Бизнес» уже есть среди сфер. Дела по разным направлениям остаются в одном простом списке.</p></div>
      </>}

      {tab === "ideas" && <>
        <div className="intro"><p className="eyebrow">МЫСЛИ И МАТЕРИАЛЫ</p><h1>Банк идей.</h1><p>Сохраняй быстро. Разбирать можно потом.</p></div>
        <div className="subtabs"><button className={ideaSection === "ideas" ? "active" : ""} type="button" onClick={() => setIdeaSection("ideas")}><Lightbulb size={15} /> Идеи <span>{data.ideas.length}</span></button><button className={ideaSection === "materials" ? "active" : ""} type="button" onClick={() => setIdeaSection("materials")}><Newspaper size={15} /> Банк новостей <span>{data.materials.length}</span></button></div>
        {ideaSection === "ideas" ? <>
          <form className="capture" onSubmit={addIdea}><label htmlFor="idea">Запиши, чтобы не потерять</label><div className="capture-row"><input id="idea" value={ideaText} onChange={(event) => setIdeaText(event.target.value)} placeholder="Мысль, задумка или план…" maxLength={180} /><button className="add-button" type="submit" disabled={!ideaText.trim()} aria-label="Сохранить идею"><Plus size={18} /></button></div><div className="capture-foot"><span>Сфера</span><select value={ideaArea} onChange={(event) => setIdeaArea(event.target.value as Area | "all")}><option value="all">Любая</option>{AREAS.map((area) => <option value={area.id} key={area.id}>{area.label}</option>)}</select></div></form>
          <div className="section-head list-head"><div><p className="eyebrow">НА ПОТОМ</p><h2>Твои идеи</h2></div><span className="count">{String(data.ideas.length).padStart(2, "0")}</span></div>
          {data.ideas.length ? <div className="list-card">{data.ideas.map((idea) => <div className="idea-row" key={idea.id}><span className="gold-dot">✦</span><div className="idea-text"><b>{idea.title}</b><small>{idea.area === "all" ? "Все сферы" : AREAS.find((area) => area.id === idea.area)?.label}</small></div><button className="small-action" type="button" aria-label="Запланировать как дело" onClick={() => ideaToTask(idea)}><Check size={16} /></button><button className="delete-button" type="button" aria-label="Удалить идею" onClick={() => setData((old) => ({ ...old, ideas: old.ideas.filter((item) => item.id !== idea.id) }))}><X size={16} /></button></div>)}</div> : <div className="empty"><span>💡</span><div><b>Пока пусто — это нормально</b><p>Оставь задумку здесь одним коротким сообщением.</p></div></div>}
        </> : <>
          <form className="capture material-capture" onSubmit={saveMaterial}><label htmlFor="material-title">Сохрани статью, новость или видео</label><input id="material-title" value={materialTitle} onChange={(event) => setMaterialTitle(event.target.value)} placeholder="О чём материал?" maxLength={140} /><div className="capture-row url-row"><Link2 size={16} /><input value={materialUrl} onChange={(event) => setMaterialUrl(event.target.value)} placeholder="Ссылка (если есть)" inputMode="url" /></div><div className="capture-row"><input value={materialNote} onChange={(event) => setMaterialNote(event.target.value)} placeholder="Короткая заметка — по желанию" maxLength={180} /><button className="add-button" type="submit" disabled={!materialTitle.trim()} aria-label="Сохранить материал"><Plus size={18} /></button></div></form>
          <div className="section-head list-head"><div><p className="eyebrow">СОХРАНЁННОЕ</p><h2>Банк новостей</h2></div><span className="count">{String(data.materials.length).padStart(2, "0")}</span></div>
          {data.materials.length ? <div className="list-card">{data.materials.map((material) => <article className="material-row" key={material.id}><span className="material-icon">{material.url.includes("youtube") ? <Youtube size={17} /> : <Newspaper size={17} />}</span><div className="material-text"><b>{material.title}</b>{material.note ? <p>{material.note}</p> : null}{material.url ? <a href={material.url} target="_blank" rel="noreferrer">Открыть <ExternalLink size={12} /></a> : <small>Без ссылки</small>}</div><button className="delete-button" type="button" aria-label="Удалить материал" onClick={() => setData((old) => ({ ...old, materials: old.materials.filter((item) => item.id !== material.id) }))}><X size={16} /></button></article>)}</div> : <div className="empty"><span>🗂️</span><div><b>Складывай сюда находки</b><p>Полезные ссылки и видео будут ждать в одном месте.</p></div></div>}
        </>}
      </>}

      {tab === "people" && <>
        <div className="intro"><p className="eyebrow">ТВОЙ КРУГ</p><h1>Люди рядом.</h1><p>Дни рождения и маленькие заметки о важных людях.</p></div>
        <section className="panel"><div className="section-head"><div><p className="eyebrow">НЕ ЗАБЫТЬ ПОЗДРАВИТЬ</p><h2>Ближайшие дни рождения</h2></div><button className="add-round" type="button" aria-label="Добавить контакт" onClick={() => setContactModal(true)}><Plus size={18} /></button></div>
          {birthdays.length ? birthdays.slice(0, 3).map(({ person, next }) => <div className="birthday-row" key={person.id}><span>🎂</span><div><b>{person.name}</b><small>{next?.label} · {next ? niceDate(next.date) : ""}</small></div></div>) : <div className="birthday-empty"><span>🎈</span><p>Добавь дату рождения — и она появится здесь.</p></div>}
        </section>
        <section className="holiday-panel"><div className="holiday-head"><span>📌</span><div><b>Праздники и поводы</b><small>Подсказки по твоей сфере</small></div></div><select aria-label="Профессия" value={data.profession} onChange={(event) => setData((old) => ({ ...old, profession: event.target.value as Profession }))}><option value="none">Общие</option><option value="teacher">Учитель</option><option value="medical">Медицина</option><option value="business">Бизнес</option></select><div className="holiday-list">{holidays.map((item) => <div key={item.name}><span>{item.name}</span><small>{niceDate(item.date)}</small></div>)}</div></section>
        <div className="section-head list-head"><div><p className="eyebrow">ТВОИ КОНТАКТЫ</p><h2>Короткие записки</h2></div><span className="count">{String(data.contacts.length).padStart(2, "0")}</span></div>
        <div className="people-tools"><button className="button primary" type="button" onClick={() => setContactModal(true)}><Plus size={16} /> Добавить человека</button><button className="button secondary" type="button" onClick={() => csvRef.current?.click()}><Users size={16} /> Импорт CSV</button><input ref={csvRef} className="hidden" type="file" accept=".csv,text/csv" aria-label="Выбрать CSV из Google Контактов" onChange={(event) => { const file = event.target.files?.[0]; if (file) void importCsv(file); event.currentTarget.value = ""; }} /></div>
        {data.contacts.length ? <div className="list-card">{data.contacts.map((person) => <article className="person-row" key={person.id}><span className="avatar">{person.name.slice(0, 1).toLocaleUpperCase("ru-RU")}</span><div><b>{person.name}</b>{person.birthday ? <small>🎂 {niceDate(upcomingBirthday(person.birthday)?.date ?? new Date(person.birthday))}</small> : null}{person.phone ? <small>{person.phone}</small> : null}{person.note ? <p>{person.note}</p> : null}</div><button className="delete-button" type="button" aria-label="Удалить контакт" onClick={() => setData((old) => ({ ...old, contacts: old.contacts.filter((item) => item.id !== person.id) }))}><X size={16} /></button></article>)}</div> : <div className="empty"><span>💌</span><div><b>Здесь будут важные люди</b><p>Добавь вручную или перенеси Google Контакты файлом CSV.</p></div></div>}
        <section className="backup-panel"><div className="backup-head"><span className="backup-icon"><Download size={17} /></span><div><b>Твои записи — у тебя</b><small>Сделай копию перед сменой телефона или браузера.</small></div></div><div className="backup-actions"><button className="button secondary" type="button" onClick={saveCopy}><Download size={15} /> Скачать копию</button><button className="text-button" type="button" onClick={() => backupRef.current?.click()}>Восстановить</button><input ref={backupRef} className="hidden" type="file" accept=".json,application/json" aria-label="Выбрать резервную копию" onChange={(event) => { const file = event.target.files?.[0]; if (file) void restoreCopy(file); event.currentTarget.value = ""; }} /></div><p className="privacy">Данные остаются в этом браузере и не отправляются в GitHub.</p></section>
      </>}

      {tab === "learn" && <>
        <div className="intro"><p className="eyebrow">ПОНЕМНОГУ КАЖДУЮ НЕДЕЛЮ</p><h1>Узнавать новое.</h1><p>Не бесконечная лента. Одна интересная тема за раз.</p></div>
        <section className="learning-card"><span className="sparkle">✦</span><p className="eyebrow">ТЕМА НЕДЕЛИ · {topic[1].toLocaleUpperCase("ru-RU")}</p><h2>{topic[2]}</h2><p>Найди короткое объяснение, посмотри или почитай — и сохрани главное для себя.</p><div className="learning-actions"><a className="button youtube" href={"https://www.youtube.com/results?search_query=" + encodeURIComponent(topic[2])} target="_blank" rel="noreferrer"><Youtube size={16} /> Найти на YouTube</a><button className={learned ? "button marked" : "button secondary"} type="button" onClick={() => setData((old) => ({ ...old, learnedWeek: currentWeek() }))}>{learned ? <Check size={16} /> : <BookOpen size={16} />}{learned ? "На эту неделю готово" : "Узнал — отметить"}</button></div></section>
        <div className="section-head list-head"><div><p className="eyebrow">10 НАПРАВЛЕНИЙ</p><h2>Выбери, что любопытно</h2></div><span className="count">10</span></div>
        <div className="list-card topics">{TOPICS.map((item, index) => <div className={"topic-row" + (data.topic === item[0] ? " chosen" : "")} key={item[0]}><button type="button" onClick={() => setData((old) => ({ ...old, topic: item[0] }))}><span>{String(index + 1).padStart(2, "0")}</span><div><small>{item[1]}</small><b>{item[2]}</b></div><ChevronRight size={16} /></button><button className="save-topic" type="button" aria-label="Добавить тему в идеи" onClick={() => { setData((old) => ({ ...old, ideas: [{ id: uid(), title: item[2], area: "growth" }, ...old.ideas] })); setNotice("Тема добавлена в банк идей."); }}><Plus size={15} /></button></div>)}</div>
        <section className="panel apps-panel"><div className="section-head"><div><p className="eyebrow">БЫСТРЫЙ ДОСТУП</p><h2>Приложения рядом</h2></div></div><div className="messengers"><a href="https://t.me/" target="_blank" rel="noreferrer"><span className="telegram">➤</span><b>Telegram</b><ExternalLink size={12} /></a><a href="https://wa.me/" target="_blank" rel="noreferrer"><span className="whatsapp">◔</span><b>WhatsApp</b><ExternalLink size={12} /></a><a href="https://www.wechat.com/" target="_blank" rel="noreferrer"><span className="wechat">◎</span><b>WeChat</b><ExternalLink size={12} /></a></div><p className="privacy">Быстрые ссылки открывают приложения. Чаты не подключаются и не читаются.</p></section>
      </>}
    </main>
    <nav className="bottom-nav" aria-label="Разделы">{nav.map((item) => { const Icon = item.icon; return <button key={item.id} className={tab === item.id ? "active" : ""} type="button" onClick={() => setTab(item.id)}><Icon size={19} /><span>{item.label}</span></button>; })}</nav>

    {contactModal ? <div className="backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setContactModal(false); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-title"><div><p className="eyebrow">ЛЮДИ РЯДОМ</p><h2 id="modal-title">Новый контакт</h2></div><button className="delete-button" type="button" aria-label="Закрыть" onClick={() => setContactModal(false)}><X size={18} /></button></div><form onSubmit={addContact}><label>Имя<input autoFocus required value={contact.name} onChange={(event) => setContact((old) => ({ ...old, name: event.target.value }))} placeholder="Например, Маша" maxLength={80} /></label><label>День рождения<input type="date" value={contact.birthday} onChange={(event) => setContact((old) => ({ ...old, birthday: event.target.value }))} /></label><label>Телефон — если нужно<input type="tel" value={contact.phone} onChange={(event) => setContact((old) => ({ ...old, phone: event.target.value }))} placeholder="+7…" /></label><label>Короткая записка<textarea rows={3} value={contact.note} onChange={(event) => setContact((old) => ({ ...old, note: event.target.value }))} placeholder="Что важно помнить?" maxLength={220} /></label><button className="button primary submit" type="submit"><Plus size={16} /> Сохранить</button></form></section></div> : null}
    {notice ? <div className="toast" role="status">{notice}</div> : null}
  </div>;
}

export default App;

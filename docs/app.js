// MicroHabits iPhone PWA — Quiet Minimalism + Modo Rescate + Scriptable Sync

const STORAGE_KEY = "microhabits_v1_state";

const PALETTE = [
  { name: "Salvia", hex: "#4F8A6E" },
  { name: "Terracota", hex: "#D96B43" },
  { name: "Índigo", hex: "#4F63D2" },
  { name: "Ámbar", hex: "#D99B26" },
  { name: "Ciruela", hex: "#9B59B6" },
  { name: "Grafito", hex: "#52525B" }
];

const ICONS = [
  { id: "book", emoji: "📖", label: "Leer" },
  { id: "water", emoji: "💧", label: "Agua" },
  { id: "walk", emoji: "🚶", label: "Caminar" },
  { id: "mind", emoji: "🧘", label: "Mente" },
  { id: "gym", emoji: "🏋️", label: "Fuerza" },
  { id: "sleep", emoji: "😴", label: "Sueño" },
  { id: "pill", emoji: "💊", label: "Vitamina" },
  { id: "write", emoji: "✍️", label: "Escribir" },
  { id: "leaf", emoji: "🌿", label: "Salud" },
  { id: "tea", emoji: "🍵", label: "Infusión" },
  { id: "code", emoji: "💻", label: "Código" },
  { id: "spark", emoji: "✨", label: "Enfoque" }
];

const STATUS = { NONE: 0, RESCUE: 1, FULL: 2 };

// --- Date helpers (local timezone normalized YYYY-MM-DD) ---
function toDayKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDayKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(date, delta) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + delta);
  return copy;
}

function todayDate() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function nextInCycle(status) {
  if (status === STATUS.NONE) return STATUS.FULL;
  if (status === STATUS.FULL) return STATUS.RESCUE;
  return STATUS.NONE;
}

// --- State ---
let state = loadState();
let showYesterday = false;
let widgetMode = "medium"; // "medium" | "small"
let showArchivedList = false;
let editingHabitId = null;
let detailHabitId = null;
let detailMonthDate = todayDate();
let formSelectedIcon = ICONS[0].id;
let formSelectedColor = PALETTE[0].hex;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.habits)) return parsed;
    }
  } catch (_) {}
  return { habits: [] };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getEmoji(iconId) {
  return (ICONS.find((i) => i.id === iconId) || ICONS[0]).emoji;
}

// --- Flexible Streak & Stats Engine (matches Swift HabitModels.swift) ---
function getStatus(habit, date) {
  const key = typeof date === "string" ? date : toDayKey(date);
  return habit.logs?.[key] || STATUS.NONE;
}

function setStatus(habit, date, newStatus) {
  const key = typeof date === "string" ? date : toDayKey(date);
  if (!habit.logs) habit.logs = {};
  if (newStatus === STATUS.NONE) {
    delete habit.logs[key];
  } else {
    habit.logs[key] = newStatus;
  }
  saveState();
  playMicroFeedback();
}

function currentStreak(habit, refDate = todayDate()) {
  const completedKeys = Object.keys(habit.logs || {}).filter((k) => habit.logs[k] > 0).sort();
  if (completedKeys.length === 0) return 0;

  const completedSet = new Set(completedKeys);
  const earliest = parseDayKey(completedKeys[0]);
  const today = refDate;
  const todayKey = toDayKey(today);
  const weeklyGoal = Math.min(Math.max(habit.weeklyGoalDays || 7, 5), 7);
  const allowedRest = 7 - weeklyGoal;

  let cursor = completedSet.has(todayKey) ? today : addDays(today, -1);
  let streak = 0;

  while (cursor >= earliest) {
    const cKey = toDayKey(cursor);
    if (completedSet.has(cKey)) {
      streak += 1;
    } else {
      let missedInWindow = 0;
      for (let offset = 0; offset < 7; offset++) {
        const candidate = addDays(cursor, offset);
        if (candidate <= today && !completedSet.has(toDayKey(candidate))) {
          missedInWindow += 1;
        }
      }
      if (missedInWindow > allowedRest) break;
    }
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function bestStreak(habit) {
  const keys = Object.keys(habit.logs || {}).filter((k) => habit.logs[k] > 0).sort();
  if (keys.length === 0) return 0;
  const weeklyGoal = Math.min(Math.max(habit.weeklyGoalDays || 7, 5), 7);
  const allowedGap = 7 - weeklyGoal + 1;

  let best = 1;
  let cur = 1;
  for (let i = 1; i < keys.length; i++) {
    const prev = parseDayKey(keys[i - 1]);
    const next = parseDayKey(keys[i]);
    const diff = Math.round((next - prev) / 86400000);
    if (diff <= allowedGap) {
      cur += 1;
      if (cur > best) best = cur;
    } else {
      cur = 1;
    }
  }
  return Math.max(best, currentStreak(habit));
}

function stats30Days(habit) {
  const today = todayDate();
  const created = habit.createdAt ? parseDayKey(habit.createdAt) : today;
  const start = created > addDays(today, -29) ? created : addDays(today, -29);
  const totalDays = Math.max(1, Math.round((today - start) / 86400000) + 1);

  let completed = 0;
  let rescues = 0;
  for (let i = 0; i < 30; i++) {
    const st = getStatus(habit, addDays(today, -i));
    if (i < totalDays && st > 0) completed += 1;
    if (st === STATUS.RESCUE) rescues += 1;
  }
  return {
    rate: Math.round((completed / totalDays) * 100),
    rescues
  };
}

function lastSevenDays(habit) {
  const today = todayDate();
  const res = [];
  for (let i = 6; i >= 0; i--) {
    res.push(getStatus(habit, addDays(today, -i)));
  }
  return res;
}

// --- SVG Glyph Renderer (○ Pending, ◐ Rescue, ● Full) ---
function renderGlyphSVG(status, hex, size = 36) {
  const stroke = Math.max(1.6, size * 0.068).toFixed(2);
  const r = (size / 2 - stroke).toFixed(2);
  const c = (size / 2).toFixed(2);

  if (status === STATUS.FULL) {
    const showCheck = size >= 16;
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <circle cx="${c}" cy="${c}" r="${size / 2}" fill="${hex}" />
        ${showCheck ? `<path d="M ${size * 0.30} ${size * 0.52} L ${size * 0.45} ${size * 0.66} L ${size * 0.71} ${size * 0.36}" fill="none" stroke="#FFFFFF" stroke-width="${Math.max(2, size * 0.095)}" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
      </svg>`;
  }

  if (status === STATUS.RESCUE) {
    const innerR = Math.max(2, size / 2 - stroke * 1.9).toFixed(2);
    const clipId = `half-${size}-${hex.replace("#", "")}`;
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <defs>
          <clipPath id="${clipId}">
            <rect x="0" y="0" width="${c}" height="${size}" />
          </clipPath>
        </defs>
        <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${hex}" stroke-width="${stroke}" />
        <circle cx="${c}" cy="${c}" r="${innerR}" fill="${hex}" opacity="0.88" clip-path="url(#${clipId})" />
      </svg>`;
  }

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="${stroke}" />
    </svg>`;
}

// --- Subtle Tactile Feedback ---
let audioCtx = null;
function playMicroFeedback() {
  if (navigator.vibrate) navigator.vibrate(10);
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.025, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.045);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.05);
  } catch (_) {}
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.add("hidden"), 2400);
}

// --- Starter Demo Habits ---
function loadStarterHabits() {
  const today = todayDate();
  const demo = [
    {
      id: crypto.randomUUID(),
      title: "Leer 20 min",
      microTitle: "Leer 2 páginas",
      icon: "book",
      colorHex: "#4F8A6E",
      weeklyGoalDays: 6,
      isArchived: false,
      createdAt: toDayKey(addDays(today, -6)),
      logs: {
        [toDayKey(addDays(today, -5))]: STATUS.FULL,
        [toDayKey(addDays(today, -4))]: STATUS.FULL,
        [toDayKey(addDays(today, -3))]: STATUS.RESCUE,
        [toDayKey(addDays(today, -2))]: STATUS.FULL,
        [toDayKey(addDays(today, -1))]: STATUS.FULL
      }
    },
    {
      id: crypto.randomUUID(),
      title: "Hidratación",
      microTitle: "1 vaso al despertar",
      icon: "water",
      colorHex: "#4F63D2",
      weeklyGoalDays: 7,
      isArchived: false,
      createdAt: toDayKey(addDays(today, -4)),
      logs: {
        [toDayKey(addDays(today, -3))]: STATUS.FULL,
        [toDayKey(addDays(today, -2))]: STATUS.FULL,
        [toDayKey(addDays(today, -1))]: STATUS.FULL,
        [toDayKey(today)]: STATUS.RESCUE
      }
    },
    {
      id: crypto.randomUUID(),
      title: "Estirar espalda",
      microTitle: "1 minuto de movilidad",
      icon: "mind",
      colorHex: "#D96B43",
      weeklyGoalDays: 5,
      isArchived: false,
      createdAt: toDayKey(addDays(today, -3)),
      logs: {
        [toDayKey(addDays(today, -2))]: STATUS.FULL,
        [toDayKey(addDays(today, -1))]: STATUS.FULL
      }
    }
  ];
  state.habits = demo;
  saveState();
  renderAll();
  showToast("3 microhábitos de ejemplo cargados");
}

// --- Rendering ---
function selectedDate() {
  return showYesterday ? addDays(todayDate(), -1) : todayDate();
}

function renderAll() {
  const active = state.habits.filter((h) => !h.isArchived);
  const archived = state.habits.filter((h) => h.isArchived);
  const selDate = selectedDate();

  document.getElementById("pageTitle").textContent = showYesterday ? "Ayer" : "Hoy";
  document.getElementById("btnToggleDay").textContent = showYesterday ? "Volver a Hoy" : "Editar Ayer";

  const fmt = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long" });
  document.getElementById("dateSubtitle").textContent = fmt.format(selDate);

  const doneCount = active.filter((h) => getStatus(h, selDate) > 0).length;
  const counterEl = document.getElementById("dailyCounter");
  const trackEl = document.getElementById("progressTrack");
  const fillEl = document.getElementById("progressFill");

  if (active.length > 0) {
    counterEl.textContent = `${doneCount} / ${active.length}`;
    trackEl.classList.remove("hidden");
    fillEl.style.width = `${Math.round((doneCount / active.length) * 100)}%`;
  } else {
    counterEl.textContent = "";
    trackEl.classList.add("hidden");
  }

  renderWidgetPreview(active);
  renderHabitsList(active, selDate);
  renderArchived(archived);
}

function renderWidgetPreview(active) {
  const showcase = document.getElementById("widgetShowcase");
  const container = document.getElementById("widgetContainer");
  if (active.length === 0) {
    showcase.classList.add("hidden");
    return;
  }
  showcase.classList.remove("hidden");

  const today = todayDate();
  const top3 = active.slice(0, 3);
  const doneToday = top3.filter((h) => getStatus(h, today) > 0).length;
  const shortDate = new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric" })
    .format(today)
    .toUpperCase();

  if (widgetMode === "medium") {
    container.innerHTML = `
      <div class="ios-widget-medium">
        <div class="widget-top-meta">
          <span>HOY · ${doneToday}/${top3.length}</span>
          <span>${shortDate}</span>
        </div>
        <div class="widget-medium-grid">
          ${top3
            .map((h) => {
              const st = getStatus(h, today);
              return `
                <button class="widget-tile" type="button" data-widget-cycle="${h.id}">
                  <div class="widget-tile-top">
                    <span>${getEmoji(h.icon)}</span>
                    <span>🔥${currentStreak(h)}</span>
                  </div>
                  ${renderGlyphSVG(st, h.colorHex, 38)}
                  <span class="widget-tile-title">${escapeHTML(h.title)}</span>
                </button>`;
            })
            .join("")}
        </div>
      </div>`;
  } else {
    const first = top3[0];
    const st = getStatus(first, today);
    const seven = lastSevenDays(first);
    container.innerHTML = `
      <div class="ios-widget-small-wrap">
        <div class="ios-widget-small">
          <div class="small-top">
            <div class="small-top-left">
              <span>${getEmoji(first.icon)}</span>
              <span>${escapeHTML(first.title)}</span>
            </div>
            <span style="color:var(--text-secondary);font-size:11px">🔥${currentStreak(first)}</span>
          </div>
          <button class="small-center-btn" type="button" data-widget-full="${first.id}">
            ${renderGlyphSVG(st, first.colorHex, 54)}
          </button>
          <div class="small-bottom">
            <div class="seven-dots">
              ${seven.map((s) => renderGlyphSVG(s, first.colorHex, 11)).join("")}
            </div>
            <button class="rescue-btn" style="width:24px;height:24px;font-size:11px;${st === STATUS.RESCUE ? `background:${first.colorHex}33;color:${first.colorHex}` : ""}" type="button" data-widget-rescue="${first.id}">½</button>
          </div>
        </div>
      </div>`;
  }
}

function renderHabitsList(active, selDate) {
  const listEl = document.getElementById("habitsList");
  if (active.length === 0) {
    listEl.innerHTML = `
      <div class="empty-card">
        <div style="font-size:34px">✨</div>
        <h3>Empieza con 1 a 3 microhábitos</h3>
        <p>Define una meta diaria sencilla y una versión micro de rescate (<strong>½</strong>) para mantener tu racha viva incluso en los días difíciles.</p>
        <div class="stack-buttons">
          <button id="btnEmptyCreate" class="action-btn primary-btn" type="button">Crear primer microhábito</button>
          <button id="btnLoadDemo" class="action-btn secondary-btn" type="button">Probar con 3 ejemplos</button>
        </div>
      </div>`;
    document.getElementById("btnEmptyCreate")?.addEventListener("click", () => openFormModal());
    document.getElementById("btnLoadDemo")?.addEventListener("click", loadStarterHabits);
    return;
  }

  listEl.innerHTML = active
    .map((h) => {
      const st = getStatus(h, selDate);
      const streak = currentStreak(h);
      const rescueActive = st === STATUS.RESCUE;
      return `
        <article class="habit-card">
          <div class="habit-card-main" data-open-detail="${h.id}">
            <div class="habit-icon-box" style="background:${h.colorHex}22">
              <span style="font-size:20px">${getEmoji(h.icon)}</span>
            </div>
            <div class="habit-info">
              <h3 class="habit-title">${escapeHTML(h.title)}</h3>
              <p class="habit-meta">
                🔥 ${streak}${h.microTitle ? ` · Rescate: ${escapeHTML(h.microTitle)}` : ""}
              </p>
            </div>
          </div>
          <div class="habit-actions">
            <button
              class="rescue-btn"
              type="button"
              data-toggle-rescue="${h.id}"
              style="${rescueActive ? `background:${h.colorHex}33;color:${h.colorHex}` : ""}"
              aria-label="Modo rescate"
            >½</button>
            <button
              class="glyph-btn"
              type="button"
              data-toggle-full="${h.id}"
              aria-label="Completar hábito"
            >${renderGlyphSVG(st, h.colorHex, 36)}</button>
          </div>
        </article>`;
    })
    .join("");
}

function renderArchived(archived) {
  const sec = document.getElementById("archivedSection");
  const list = document.getElementById("archivedList");
  if (archived.length === 0) {
    sec.classList.add("hidden");
    return;
  }
  sec.classList.remove("hidden");
  document.getElementById("archivedLabel").textContent = `Archivados (${archived.length})`;
  document.getElementById("archivedChevron").textContent = showArchivedList ? "▴" : "▾";
  list.classList.toggle("hidden", !showArchivedList);
  list.innerHTML = archived
    .map(
      (h) => `
      <div class="archived-item">
        <span>${getEmoji(h.icon)} ${escapeHTML(h.title)}</span>
        <button class="text-btn primary" type="button" data-restore="${h.id}">Restaurar</button>
      </div>`
    )
    .join("");
}

// --- Detail Modal & Monthly Heatmap ---
function openDetailModal(habitId) {
  detailHabitId = habitId;
  detailMonthDate = todayDate();
  renderDetailModal();
  document.getElementById("detailModal").classList.remove("hidden");
}

function renderDetailModal() {
  const habit = state.habits.find((h) => h.id === detailHabitId);
  if (!habit) return;

  document.getElementById("detailNavTitle").textContent = habit.title;
  const { rate, rescues } = stats30Days(habit);

  const year = detailMonthDate.getFullYear();
  const month = detailMonthDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingEmpty = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
  const today = todayDate();
  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();
  const monthTitle = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(firstOfMonth);

  const weekdays = ["L", "M", "X", "J", "V", "S", "D"];
  let cellsHTML = weekdays.map((w) => `<div class="cal-weekday">${w}</div>`).join("");
  for (let i = 0; i < leadingEmpty; i++) {
    cellsHTML += `<div></div>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const cellDate = new Date(year, month, d);
    const key = toDayKey(cellDate);
    const isFuture = cellDate > today;
    const st = getStatus(habit, key);
    cellsHTML += `
      <button class="cal-day-btn" type="button" data-cal-day="${key}" ${isFuture ? "disabled" : ""}>
        ${renderGlyphSVG(st, habit.colorHex, 24)}
        <span class="cal-day-num">${d}</span>
      </button>`;
  }

  document.getElementById("detailBody").innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Racha actual</div>
        <div class="stat-value">🔥 ${currentStreak(habit)} d</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Mejor racha</div>
        <div class="stat-value">${bestStreak(habit)} d</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Consistencia 30d</div>
        <div class="stat-value">${rate} %</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Rescates 30d</div>
        <div class="stat-value">◐ ${rescues}</div>
      </div>
    </div>

    <div class="calendar-card">
      <div class="cal-header">
        <button class="cal-nav-btn" type="button" id="btnPrevMonth">‹</button>
        <span>${monthTitle}</span>
        <button class="cal-nav-btn" type="button" id="btnNextMonth" ${isCurrentMonth ? "disabled" : ""}>›</button>
      </div>
      <div class="cal-grid">${cellsHTML}</div>
      <p class="small-note" style="margin:12px 0 0">Toca cualquier día pasado o de hoy para alternar Completo, Rescate o Pendiente.</p>
    </div>

    <div class="legend-row">
      <span class="legend-item">${renderGlyphSVG(STATUS.FULL, habit.colorHex, 13)} Completo</span>
      <span class="legend-item">${renderGlyphSVG(STATUS.RESCUE, habit.colorHex, 13)} Rescate (mantiene racha)</span>
      <span class="legend-item">${renderGlyphSVG(STATUS.NONE, habit.colorHex, 13)} Pendiente</span>
    </div>

    <div class="stack-buttons">
      <button class="action-btn secondary-btn" type="button" id="btnExportICS">Añadir recordatorio al Calendario de iPhone (.ics)</button>
      <button class="action-btn secondary-btn" type="button" id="btnArchiveHabit">${habit.isArchived ? "Restaurar hábito" : "Archivar hábito"}</button>
      <button class="action-btn danger-btn" type="button" id="btnDeleteHabit">Eliminar hábito</button>
    </div>
  `;

  document.getElementById("btnPrevMonth").onclick = () => {
    detailMonthDate = new Date(year, month - 1, 1);
    renderDetailModal();
  };
  document.getElementById("btnNextMonth").onclick = () => {
    if (!isCurrentMonth) {
      detailMonthDate = new Date(year, month + 1, 1);
      renderDetailModal();
    }
  };
  document.getElementById("detailBody").querySelectorAll("[data-cal-day]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-cal-day");
      const next = nextInCycle(getStatus(habit, key));
      setStatus(habit, key, next);
      renderDetailModal();
      renderAll();
    });
  });
  document.getElementById("btnExportICS").onclick = () => downloadHabitICS(habit);
  document.getElementById("btnArchiveHabit").onclick = () => {
    habit.isArchived = !habit.isArchived;
    saveState();
    document.getElementById("detailModal").classList.add("hidden");
    renderAll();
  };
  document.getElementById("btnDeleteHabit").onclick = () => {
    if (confirm(`¿Eliminar "${habit.title}" y todo su historial?`)) {
      state.habits = state.habits.filter((h) => h.id !== habit.id);
      saveState();
      document.getElementById("detailModal").classList.add("hidden");
      renderAll();
    }
  };
}

// --- Native iPhone Calendar (.ics) Reminder Generator ---
function downloadHabitICS(habit) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const desc = habit.microTitle
    ? `Si hoy fue un día caótico, cumple tu rescate: ${habit.microTitle}`
    : "Marca tu microhábito de hoy en MicroHabits.";

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MicroHabits//iPhone PWA//ES",
    "BEGIN:VEVENT",
    `UID:microhabits-${habit.id}@illeras.local`,
    `DTSTAMP:${y}${m}${d}T120000Z`,
    `DTSTART:${y}${m}${d}T203000`,
    "DURATION:PT10M",
    "RRULE:FREQ=DAILY",
    `SUMMARY:MicroHabits · ${habit.title}`,
    `DESCRIPTION:${desc}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT0M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${habit.title}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${habit.title.toLowerCase().replace(/[^a-z0-9]+/gi, "-")}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

// --- Create / Edit Form Modal ---
function openFormModal(habit = null) {
  editingHabitId = habit ? habit.id : null;
  document.getElementById("formTitle").textContent = habit ? "Editar microhábito" : "Nuevo microhábito";
  document.getElementById("inputTitle").value = habit ? habit.title : "";
  document.getElementById("inputMicro").value = habit ? habit.microTitle || "" : "";
  document.getElementById("selectGoal").value = String(habit ? habit.weeklyGoalDays || 7 : 7);
  formSelectedIcon = habit ? habit.icon : ICONS[0].id;
  formSelectedColor = habit ? habit.colorHex : PALETTE[0].hex;
  updateGoalHint();
  renderFormPickers();
  document.getElementById("formModal").classList.remove("hidden");
}

function updateGoalHint() {
  const val = Number(document.getElementById("selectGoal").value);
  const rest = 7 - val;
  document.getElementById("goalHint").textContent =
    rest === 0
      ? "La racha requiere completar el hábito o su rescate todos los días."
      : `Permite hasta ${rest} ${rest === 1 ? "día" : "días"} de descanso por semana sin romper la racha.`;
}

function renderFormPickers() {
  const iconEl = document.getElementById("iconPicker");
  iconEl.innerHTML = ICONS.map((ic) => {
    const sel = ic.id === formSelectedIcon;
    return `
      <button
        type="button"
        class="icon-choice"
        data-pick-icon="${ic.id}"
        style="${sel ? `background:${formSelectedColor}33;outline:2px solid ${formSelectedColor}` : ""}"
        title="${ic.label}"
      ><span style="font-size:20px">${ic.emoji}</span></button>`;
  }).join("");

  const colorEl = document.getElementById("colorPicker");
  colorEl.innerHTML = PALETTE.map((p) => {
    const sel = p.hex === formSelectedColor;
    return `<button type="button" class="color-swatch ${sel ? "selected" : ""}" style="background:${p.hex}" data-pick-color="${p.hex}" aria-label="${p.name}"></button>`;
  }).join("");
}

function saveForm() {
  const title = document.getElementById("inputTitle").value.trim();
  const microTitle = document.getElementById("inputMicro").value.trim();
  const weeklyGoalDays = Number(document.getElementById("selectGoal").value);
  if (!title) {
    showToast("Escribe un nombre para el hábito");
    return;
  }

  if (editingHabitId) {
    const existing = state.habits.find((h) => h.id === editingHabitId);
    if (existing) {
      existing.title = title;
      existing.microTitle = microTitle;
      existing.weeklyGoalDays = weeklyGoalDays;
      existing.icon = formSelectedIcon;
      existing.colorHex = formSelectedColor;
    }
  } else {
    state.habits.push({
      id: crypto.randomUUID(),
      title,
      microTitle,
      icon: formSelectedIcon,
      colorHex: formSelectedColor,
      weeklyGoalDays,
      isArchived: false,
      createdAt: toDayKey(todayDate()),
      logs: {}
    });
  }

  saveState();
  document.getElementById("formModal").classList.add("hidden");
  if (detailHabitId && detailHabitId === editingHabitId) {
    renderDetailModal();
  }
  renderAll();
}

// --- Scriptable Sync & JSON Backup ---
async function copyScriptableCode() {
  try {
    const res = await fetch("./scriptable/MicroHabits.js");
    const code = await res.text();
    await navigator.clipboard.writeText(code);
    showToast("Código de Scriptable copiado al portapapeles");
  } catch (_) {
    showToast("No se pudo copiar automáticamente");
  }
}

function syncToScriptable() {
  const today = todayDate();
  const active = state.habits.filter((h) => !h.isArchived).slice(0, 3);
  const payload = {
    updatedAt: toDayKey(today),
    habits: active.map((h) => ({
      id: h.id,
      title: h.title,
      microTitle: h.microTitle || "",
      emoji: getEmoji(h.icon),
      colorHex: h.colorHex,
      status: getStatus(h, today),
      streak: currentStreak(h),
      last7: lastSevenDays(h)
    }))
  };
  const encoded = encodeURIComponent(JSON.stringify(payload));
  window.location.href = `scriptable:///run?scriptName=MicroHabits&sync=${encoded}`;
}

function exportBackupJSON() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `microhabits-backup-${toDayKey(todayDate())}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importBackupJSON(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!parsed || !Array.isArray(parsed.habits)) throw new Error("Formato inválido");
      state = parsed;
      saveState();
      renderAll();
      showToast("Copia de seguridad restaurada");
    } catch (_) {
      showToast("El archivo JSON no es válido");
    }
  };
  reader.readAsText(file);
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// --- Event Listeners ---
document.getElementById("btnToggleDay").addEventListener("click", () => {
  showYesterday = !showYesterday;
  renderAll();
});

document.getElementById("btnAddHabit").addEventListener("click", () => openFormModal());
document.getElementById("btnCancelForm").addEventListener("click", () => {
  document.getElementById("formModal").classList.add("hidden");
});
document.getElementById("btnSaveForm").addEventListener("click", saveForm);
document.getElementById("habitForm").addEventListener("submit", (e) => {
  e.preventDefault();
  saveForm();
});
document.getElementById("selectGoal").addEventListener("change", updateGoalHint);

document.getElementById("iconPicker").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-pick-icon]");
  if (!btn) return;
  formSelectedIcon = btn.getAttribute("data-pick-icon");
  renderFormPickers();
});

document.getElementById("colorPicker").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-pick-color]");
  if (!btn) return;
  formSelectedColor = btn.getAttribute("data-pick-color");
  renderFormPickers();
});

document.getElementById("tabMediumWidget").addEventListener("click", () => {
  widgetMode = "medium";
  document.getElementById("tabMediumWidget").classList.add("active");
  document.getElementById("tabSmallWidget").classList.remove("active");
  renderAll();
});

document.getElementById("tabSmallWidget").addEventListener("click", () => {
  widgetMode = "small";
  document.getElementById("tabSmallWidget").classList.add("active");
  document.getElementById("tabMediumWidget").classList.remove("active");
  renderAll();
});

document.getElementById("widgetContainer").addEventListener("click", (e) => {
  const today = todayDate();
  const cycleBtn = e.target.closest("[data-widget-cycle]");
  if (cycleBtn) {
    const h = state.habits.find((x) => x.id === cycleBtn.getAttribute("data-widget-cycle"));
    if (h) {
      setStatus(h, today, nextInCycle(getStatus(h, today)));
      renderAll();
    }
    return;
  }
  const fullBtn = e.target.closest("[data-widget-full]");
  if (fullBtn) {
    const h = state.habits.find((x) => x.id === fullBtn.getAttribute("data-widget-full"));
    if (h) {
      const cur = getStatus(h, today);
      setStatus(h, today, cur === STATUS.FULL ? STATUS.NONE : STATUS.FULL);
      renderAll();
    }
    return;
  }
  const rescueBtn = e.target.closest("[data-widget-rescue]");
  if (rescueBtn) {
    const h = state.habits.find((x) => x.id === rescueBtn.getAttribute("data-widget-rescue"));
    if (h) {
      const cur = getStatus(h, today);
      setStatus(h, today, cur === STATUS.RESCUE ? STATUS.NONE : STATUS.RESCUE);
      renderAll();
    }
  }
});

document.getElementById("habitsList").addEventListener("click", (e) => {
  const selDate = selectedDate();
  const rescueBtn = e.target.closest("[data-toggle-rescue]");
  if (rescueBtn) {
    const h = state.habits.find((x) => x.id === rescueBtn.getAttribute("data-toggle-rescue"));
    if (h) {
      const cur = getStatus(h, selDate);
      setStatus(h, selDate, cur === STATUS.RESCUE ? STATUS.NONE : STATUS.RESCUE);
      renderAll();
    }
    return;
  }
  const fullBtn = e.target.closest("[data-toggle-full]");
  if (fullBtn) {
    const h = state.habits.find((x) => x.id === fullBtn.getAttribute("data-toggle-full"));
    if (h) {
      const cur = getStatus(h, selDate);
      setStatus(h, selDate, cur === STATUS.FULL ? STATUS.NONE : STATUS.FULL);
      renderAll();
    }
    return;
  }
  const detailTrigger = e.target.closest("[data-open-detail]");
  if (detailTrigger) {
    openDetailModal(detailTrigger.getAttribute("data-open-detail"));
  }
});

document.getElementById("btnToggleArchived").addEventListener("click", () => {
  showArchivedList = !showArchivedList;
  renderAll();
});

document.getElementById("archivedList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-restore]");
  if (!btn) return;
  const h = state.habits.find((x) => x.id === btn.getAttribute("data-restore"));
  if (h) {
    h.isArchived = false;
    saveState();
    renderAll();
  }
});

document.getElementById("btnCloseDetail").addEventListener("click", () => {
  document.getElementById("detailModal").classList.add("hidden");
});
document.getElementById("btnEditFromDetail").addEventListener("click", () => {
  const h = state.habits.find((x) => x.id === detailHabitId);
  if (h) openFormModal(h);
});

document.getElementById("btnWidgetGuide").addEventListener("click", () => {
  document.getElementById("widgetModal").classList.remove("hidden");
});
document.getElementById("btnCloseWidgetModal").addEventListener("click", () => {
  document.getElementById("widgetModal").classList.add("hidden");
});
document.getElementById("btnCopyScriptable").addEventListener("click", copyScriptableCode);
document.getElementById("btnSyncScriptable").addEventListener("click", syncToScriptable);
document.getElementById("btnExportJSON").addEventListener("click", exportBackupJSON);
document.getElementById("inputImportJSON").addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (file) importBackupJSON(file);
  e.target.value = "";
});

// Register offline Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

renderAll();

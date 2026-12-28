// Variables used by Scriptable.
// icon-color: deep-green; icon-glyph: check-circle;
//
// MicroHabits — Widget minimalista para iPhone (Scriptable)
// Soporta formatos Small (2x2) y Medium (4x2) + Modo Rescate (½) + Sincronización con la PWA.

const PWA_URL = "https://illeraslinanalejandro07.github.io/MicroHabits/";
const DATA_FILE = "microhabits-widget.json";

let fm;
try {
  fm = FileManager.iCloud();
  fm.documentsDirectory();
} catch (_) {
  fm = FileManager.local();
}
const dataPath = fm.joinPath(fm.documentsDirectory(), DATA_FILE);

function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function defaultData() {
  return {
    updatedAt: todayKey(),
    habits: [
      { id: "h1", title: "Leer", microTitle: "2 páginas", emoji: "📖", colorHex: "#4F8A6E", status: 2, streak: 5, last7: [2, 2, 1, 2, 2, 0, 2] },
      { id: "h2", title: "Agua", microTitle: "1 vaso", emoji: "💧", colorHex: "#4F63D2", status: 1, streak: 4, last7: [0, 2, 2, 2, 2, 2, 1] },
      { id: "h3", title: "Estirar", microTitle: "1 min", emoji: "🧘", colorHex: "#D96B43", status: 0, streak: 2, last7: [0, 0, 2, 2, 1, 2, 0] }
    ]
  };
}

async function loadData() {
  if (fm.fileExists(dataPath)) {
    if (fm.isFileStoredIniCloud && fm.isFileStoredIniCloud(dataPath)) {
      await fm.downloadFileFromiCloud(dataPath);
    }
    try {
      const parsed = JSON.parse(fm.readString(dataPath));
      if (parsed && Array.isArray(parsed.habits)) {
        // Reset daily status automatically on a new day
        const today = todayKey();
        if (parsed.updatedAt !== today) {
          parsed.habits.forEach((h) => {
            const arr = Array.isArray(h.last7) ? h.last7.slice(1) : [0, 0, 0, 0, 0, 0];
            arr.push(0);
            h.last7 = arr;
            h.status = 0;
          });
          parsed.updatedAt = today;
          saveData(parsed);
        }
        return parsed;
      }
    } catch (_) {}
  }
  const initial = defaultData();
  saveData(initial);
  return initial;
}

function saveData(data) {
  fm.writeString(dataPath, JSON.stringify(data, null, 2));
}

function cycleStatus(st) {
  if (st === 0) return 2; // Pendiente -> Completo
  if (st === 2) return 1; // Completo -> Rescate
  return 0;               // Rescate -> Pendiente
}

function toggleHabit(data, habitId) {
  const h = data.habits.find((x) => x.id === habitId);
  if (!h) return;
  const wasCompleted = h.status > 0;
  h.status = cycleStatus(h.status || 0);
  const nowCompleted = h.status > 0;
  if (!wasCompleted && nowCompleted) h.streak = (h.streak || 0) + 1;
  if (wasCompleted && !nowCompleted) h.streak = Math.max(0, (h.streak || 1) - 1);
  if (Array.isArray(h.last7) && h.last7.length > 0) {
    h.last7[h.last7.length - 1] = h.status;
  }
  data.updatedAt = todayKey();
  saveData(data);
}

// Dibuja los 3 estados: 0 = ○ Pendiente, 1 = ◐ Rescate, 2 = ● Completo
function drawGlyph(status, hex, px = 76) {
  const ctx = new DrawContext();
  ctx.size = new Size(px, px);
  ctx.opaque = false;
  ctx.respectScreenScale = true;

  const accent = new Color(hex || "#4F8A6E");
  const pad = px * 0.06;
  const d = px - pad * 2;

  if (status === 2) {
    ctx.setFillColor(accent);
    ctx.fillEllipse(new Rect(pad, pad, d, d));

    if (px >= 32) {
      const p = new Path();
      p.move(new Point(px * 0.30, px * 0.52));
      p.addLine(new Point(px * 0.45, px * 0.66));
      p.addLine(new Point(px * 0.71, px * 0.36));
      ctx.addPath(p);
      ctx.setStrokeColor(Color.white());
      ctx.setLineWidth(Math.max(2.5, px * 0.095));
      ctx.strokePath();
    }
  } else if (status === 1) {
    ctx.setStrokeColor(accent);
    ctx.setLineWidth(Math.max(2, px * 0.075));
    ctx.strokeEllipse(new Rect(pad, pad, d, d));

    // Semicírculo izquierdo relleno (Modo Rescate ◐)
    const cx = px / 2;
    const cy = px / 2;
    const r = d / 2 - px * 0.1;
    const half = new Path();
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const theta = Math.PI / 2 + (Math.PI * i) / steps;
      const pt = new Point(cx + r * Math.cos(theta), cy + r * Math.sin(theta));
      if (i === 0) half.move(pt);
      else half.addLine(pt);
    }
    half.closeSubpath();
    ctx.addPath(half);
    ctx.setFillColor(accent);
    ctx.fillPath();
  } else {
    ctx.setStrokeColor(new Color("#8E8E93", 0.42));
    ctx.setLineWidth(Math.max(2, px * 0.075));
    ctx.strokeEllipse(new Rect(pad, pad, d, d));
  }

  return ctx.getImage();
}

function buildWidget(data, family) {
  const w = new ListWidget();
  w.backgroundColor = Color.dynamic(new Color("#FFFFFF"), new Color("#18181B"));
  w.setPadding(14, 14, 14, 14);

  const textPrimary = Color.dynamic(new Color("#18181B"), new Color("#F4F4F5"));
  const textSecondary = Color.dynamic(new Color("#71717A"), new Color("#A1A1AA"));
  const tileBg = Color.dynamic(new Color("#F4F4F5"), new Color("#232328"));

  const habits = (data.habits || []).slice(0, 3);
  if (habits.length === 0) {
    const t = w.addText("Abre MicroHabits para sincronizar tus hábitos");
    t.font = Font.mediumRoundedSystemFont(12);
    t.textColor = textSecondary;
    w.url = PWA_URL;
    return w;
  }

  const scriptName = encodeURIComponent(Script.name());

  if (family === "small") {
    const h = habits[0];
    w.url = `scriptable:///run?scriptName=${scriptName}&toggle=${encodeURIComponent(h.id)}`;

    const top = w.addStack();
    top.layoutHorizontally();
    top.centerAlignContent();
    const titleTxt = top.addText(`${h.emoji || "✨"} ${h.title}`);
    titleTxt.font = Font.semiboldRoundedSystemFont(12);
    titleTxt.textColor = textPrimary;
    titleTxt.lineLimit = 1;
    top.addSpacer();
    const streakTxt = top.addText(`🔥${h.streak || 0}`);
    streakTxt.font = Font.mediumMonospacedSystemFont(11);
    streakTxt.textColor = textSecondary;

    w.addSpacer();

    const mid = w.addStack();
    mid.layoutHorizontally();
    mid.addSpacer();
    const img = mid.addImage(drawGlyph(h.status || 0, h.colorHex, 96));
    img.imageSize = new Size(50, 50);
    mid.addSpacer();

    w.addSpacer();

    const bot = w.addStack();
    bot.layoutHorizontally();
    bot.centerAlignContent();
    const seven = Array.isArray(h.last7) ? h.last7 : [0, 0, 0, 0, 0, 0, h.status || 0];
    seven.forEach((st, idx) => {
      const dot = bot.addImage(drawGlyph(st, h.colorHex, 24));
      dot.imageSize = new Size(10, 10);
      if (idx < seven.length - 1) bot.addSpacer(4);
    });
    bot.addSpacer();
    const statusLbl = bot.addText(h.status === 1 ? "½" : "");
    statusLbl.font = Font.boldRoundedSystemFont(11);
    statusLbl.textColor = new Color(h.colorHex || "#4F8A6E");

    return w;
  }

  // Medium (4x2) — 3 tarjetas interactivas independientes
  const doneCount = habits.filter((x) => (x.status || 0) > 0).length;
  const header = w.addStack();
  header.layoutHorizontally();
  const hLeft = header.addText(`HOY · ${doneCount}/${habits.length}`);
  hLeft.font = Font.boldMonospacedSystemFont(11);
  hLeft.textColor = textSecondary;
  header.addSpacer();
  const df = new DateFormatter();
  df.locale = "es_ES";
  df.dateFormat = "EEE d";
  const hRight = header.addText(df.string(new Date()).toUpperCase());
  hRight.font = Font.semiboldSystemFont(11);
  hRight.textColor = textSecondary;

  w.addSpacer(10);

  const row = w.addStack();
  row.layoutHorizontally();

  habits.forEach((h, idx) => {
    const card = row.addStack();
    card.layoutVertically();
    card.backgroundColor = tileBg;
    card.cornerRadius = 14;
    card.setPadding(9, 6, 9, 6);
    card.url = `scriptable:///run?scriptName=${scriptName}&toggle=${encodeURIComponent(h.id)}`;

    const topLine = card.addStack();
    topLine.layoutHorizontally();
    topLine.addSpacer();
    const badge = topLine.addText(`${h.emoji || "✨"} 🔥${h.streak || 0}`);
    badge.font = Font.mediumMonospacedSystemFont(10);
    badge.textColor = textSecondary;
    topLine.addSpacer();

    card.addSpacer(6);

    const glyphRow = card.addStack();
    glyphRow.layoutHorizontally();
    glyphRow.addSpacer();
    const gImg = glyphRow.addImage(drawGlyph(h.status || 0, h.colorHex, 80));
    gImg.imageSize = new Size(36, 36);
    glyphRow.addSpacer();

    card.addSpacer(6);

    const titleRow = card.addStack();
    titleRow.layoutHorizontally();
    titleRow.addSpacer();
    const t = titleRow.addText(h.title);
    t.font = Font.semiboldRoundedSystemFont(11);
    t.textColor = textPrimary;
    t.lineLimit = 1;
    titleRow.addSpacer();

    if (idx < habits.length - 1) row.addSpacer(8);
  });

  return w;
}

// --- Ejecución principal ---
let data = await loadData();
const params = args.queryParameters || {};

if (params.sync) {
  try {
    const incoming = JSON.parse(params.sync);
    if (incoming && Array.isArray(incoming.habits)) {
      data = incoming;
      saveData(data);
      const alert = new Alert();
      alert.title = "MicroHabits sincronizado";
      alert.message = "Tus hábitos y rachas ya están actualizados en el widget.";
      alert.addAction("Aceptar");
      await alert.present();
    }
  } catch (_) {}
} else if (params.toggle) {
  toggleHabit(data, params.toggle);
}

if (config.runsInWidget) {
  const family = config.widgetFamily === "small" ? "small" : "medium";
  Script.setWidget(buildWidget(data, family));
} else if (!params.sync && !params.toggle) {
  const menu = new Alert();
  menu.title = "MicroHabits Widget";
  menu.message = "Toca un hábito para cambiar su estado (Completo ● / Rescate ◐ / Pendiente ○) o previsualiza el widget:";
  (data.habits || []).forEach((h) => {
    const icon = h.status === 2 ? "●" : h.status === 1 ? "◐" : "○";
    menu.addAction(`${icon} ${h.emoji || ""} ${h.title} (🔥${h.streak || 0})`);
  });
  menu.addAction("Previsualizar Widget Medium");
  menu.addAction("Abrir Web App MicroHabits");
  menu.addCancelAction("Cerrar");

  const choice = await menu.presentSheet();
  const count = (data.habits || []).length;
  if (choice >= 0 && choice < count) {
    toggleHabit(data, data.habits[choice].id);
    await buildWidget(data, "medium").presentMedium();
  } else if (choice === count) {
    await buildWidget(data, "medium").presentMedium();
  } else if (choice === count + 1) {
    Safari.open(PWA_URL);
  }
}

Script.complete();

import { art } from "./art.js";
import {
  Accessibility,
  CalendarClock,
  Check,
  ChevronRight,
  UserRound,
  UserRoundMinus,
  ChevronDown,
  Settings2,
  Info,
  RotateCcw,
  Eye,
  Type,
  Move,
} from "lucide";
import {
  createElement,
  Inbox,
  CalendarDays,
  Settings,
  ChartNoAxesCombined,
  AlarmClock,
  Plus,
  Search,
  SlidersHorizontal,
  ArrowDownUp,
  ChevronLeft,
  Download,
  Mail,
  X,
  Layers,
} from "lucide";
import write from "write-excel-file/universal-single-thread";
const $ = (s) => document.querySelector(s),
  ic = (i, w = 18) =>
    createElement(i, {
      width: w,
      height: w,
      "stroke-width": 1.85,
      "aria-hidden": "true",
    }).outerHTML,
  esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
const day = (n = 0) =>
    new Date(Date.now() + 86400000 * n).toLocaleDateString("sv-SE", {
      timeZone: "Asia/Jerusalem",
    }),
  fmt = (d) => (d ? d.split("-").reverse().join(".") : "—");
const states = ["חדשה", "בטיפול", "ממתינה לדיווח", "הושלמה"],
  titles = ["חדשות", "בטיפול", "ממתינות לדיווח", "הושלמו"],
  paint = (i) => "stage s" + i,
  types = [
    "אבחון תפקודי",
    "שיקום כף יד",
    "התפתחות הילד",
    "ביקור בית",
    "התאמת אביזרי עזר",
    "שיקום נוירולוגי",
  ],
  staff = ["מיכל שחר", "דנה לוי", "יעל ברק", "אור כהן"];
const demo = () =>
  "נועה לוי,איתי כהן,רוני מזרחי,אורי ברק,מיכל פרץ,עידו כץ,תמר ישראלי,עומר הדר,נעמה שפירא,אייל גולן,ליה אלון,יונתן לב,אמה כהן,יובל נוי,עדי גבע,שי דיין,דניאל שגב,רון ארז,נוגה לין,ליאור בר,אורן לוי,שירה הדר,רות שלו,רועי כהן,דוד שביט,לינוי וייס,נמרוד טל,שחר רז,דנה גבע,טל שחר,אלה כץ,גיא לוי,אסף נוי,יעל גל,איתן אבן,רחל להב"
    .split(",")
    .map((name, i) => {
      let state = Number("010213102301321012133113232333331333"[i]),
        date = day(-Math.floor(i / 2));
      return {
        id: 2048 - i,
        name,
        state,
        date,
        type: types[i % 6],
        owner: state ? staff[(i * 3) % 4] : "",
        due: day([2, 0, 1, -1, 3, 1, 2, 4, 0, 2, 3, 5][i % 12]),
        done:
          state >= 2
            ? day(
                -Math.floor(i / 2) +
                  Math.min(i % 5, Math.floor(i / 2) - Math.floor(i / 3)),
              )
            : "",
        reported: state === 3 ? day(-Math.floor(i / 3)) : "",
        source: "Outlook (דוגמה)",
        log: [],
      };
    });
let live = false,
  token = "",
  rows = JSON.parse(localStorage.getItem("ot-demo") || "null") || demo(),
  page = 0,
  status = -1,
  f = {},
  order = 0,
  visible = [],
  timer;
const dialog = $("dialog"),
  search = $("input"),
  late = (r) => r.state !== 3 && r.due && r.due < day(),
  names = () => [
    ...new Set([
      ...staff.filter(() => !live),
      ...rows.map((r) => r.owner).filter(Boolean),
    ]),
  ];
function toast(t) {
  $("output").textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => ($("output").textContent = ""), 3400);
}
let quick = 0,
  offset = 0,
  focusId,
  focusOrigin,
  lastSync;
const limit = 12;
function reset() {
  offset = 0;
  quick = 0;
  f = {};
  status = -1;
  search.value = "";
  render();
}
function go(i) {
  page = i;
  order = i === 1 ? 1 : 0;
  reset();
  scrollTo(0, 0);
  $("h1").focus({ preventScroll: true });
}
function modal(title, html, save) {
  focusOrigin = document.activeElement;
  dialog.classList.toggle("sheet", html.includes('name="note"'));
  dialog.innerHTML =
    '<div class="flex dialogHead"><h2 id="dialogTitle">' +
    title +
    '</h2><button aria-label="סגירה">' +
    ic(X) +
    "</button></div>" +
    html;
  dialog.querySelector("button").onclick = () => dialog.close();
  if (save)
    dialog.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      let b = e.submitter || dialog.querySelector("form button.primary");
      b.disabled = true;
      try {
        if ((await save(Object.fromEntries(new FormData(e.target)))) !== false)
          dialog.close();
      } catch {
        alert("הפעולה נכשלה. יש לבדוק את החיבור וההרשאות ולנסות שוב.");
      } finally {
        b.disabled = false;
      }
    };
  dialog.showModal();
  dialog.scrollTop = 0;
}
const input = (label, k, v = "", type = "text", attrs = "") =>
  `<label>${label}<input name="${k}" type="${type}" value="${esc(v)}" ${attrs}></label>`;
const select = (label, k, v, arr) =>
  `<label>${label}<select name="${k}">${arr.map((x) => "<option " + (x === v ? "selected" : "") + ">" + esc(x) + "</option>").join("")}</select></label>`;
const saveBtn = (t) =>
  '<div class="actions wide save"><button type="button">ביטול</button><button class="primary">' +
  ic(Check) +
  t +
  "</button></div>";
function edit(r = { date: day(), due: day(2), state: 0, log: [] }) {
  focusId = r.id;
  modal(
    r.id ? "הפניה #" + r.id : "הפניה חדשה",
    `<form><small class="wide notice">${ic(Info)}${live ? esc(r.source || "קליטה ידנית") : "הדגמה בלבד · אין להזין פרטי מטופלים אמיתיים"}</small><h3 class="wide">פרטי ההפניה</h3>${input("שם המטופל", "name", r.name, "text", 'required maxlength="90"')}${input("סוג הפניה", "type", r.type, "text", 'required list="types"')}${input("אחראי/ת", "owner", r.owner, "text", 'list="staff"')}${select("סטטוס", "state", states[r.state], states)}<h3 class="wide">מעקב וביצוע</h3>${input("תאריך קבלה", "date", r.date, "date", 'required max="' + day() + '"')}${input("מועד מעקב", "due", r.due, "date")}${input("תאריך ביצוע", "done", r.done, "date", 'max="' + day() + '"')}${input("תאריך דיווח", "reported", r.reported, "date", 'max="' + day() + '"')}<label class="wide">הערות ודיווח<textarea rows="3" maxlength="3000" name="note">${esc(r.note)}</textarea></label>
<datalist id="staff">${names()
      .map((x) => "<option>" + esc(x) + "</option>")
      .join(
        "",
      )}</datalist><datalist id="types">${types.map((x) => "<option>" + x + "</option>").join("")}</datalist>
${r.id ? '<details class="wide"><summary>היסטוריית הפניה</summary>' + [...r.log, fmt(r.date) + " · קליטה דרך " + r.source].map((t) => "<p>" + esc(t) + "</p>").join("") + "</details>" : ""}${saveBtn("שמירה")}</form>`,
    async (d) => {
      d.owner = d.owner.trim();
      d.state = states.indexOf(d.state);
      d.name = d.name.trim();
      d.type = d.type.trim();
      const invalid = (field, message) => {
        const el = dialog.querySelector("form").elements[field];
        el.setCustomValidity(message);
        el.reportValidity();
        el.setCustomValidity("");
        return false;
      };
      if (!d.name) return invalid("name", "יש להזין שם");
      if (!d.type) return invalid("type", "יש להזין סוג הפניה");
      if (d.state < 3 && (!d.due || d.due < d.date))
        return invalid("due", "מועד המעקב צריך להיות בתאריך הקבלה או אחריו");
      if (d.state >= 2 && !d.done)
        return invalid("done", "יש לבחור תאריך ביצוע לפני הדיווח");
      if (d.done && d.done < d.date)
        return invalid("done", "תאריך הביצוע קודם לקבלת ההפניה");
      if ((d.state === 3 && !d.reported) || (d.reported && d.reported < d.done))
        return invalid("reported", "יש לבחור תאריך דיווח מיום הביצוע ואילך");
      let item = {
        ...r,
        ...d,
        source: r.source || "ידנית",
        log: [
          new Date().toLocaleString("he-IL") +
            " · " +
            states[d.state] +
            " · " +
            (d.owner || "טרם שויך"),
          ...r.log,
        ],
      };
      if (live) {
        await api("POST", item);
        await refresh();
      } else {
        item.id ??= Math.max(0, ...rows.map((x) => x.id)) + 1;
        const next = [item, ...rows.filter((x) => x.id !== item.id)];
        localStorage.setItem("ot-demo", JSON.stringify(next));
        rows = next;
      }
      if (!r.id) go(0);
      else render();
      toast("ההפניה נשמרה");
    },
  );
  let e = dialog.querySelector("form").elements;
  if (!r.id && !compact.matches) e.name.focus({ preventScroll: true });
  e.name.autocomplete = "off";
  e.due.required = r.state !== 3;
  e.state.onchange = () => {
    let s = e.state.selectedIndex;
    e.due.required = s !== 3;
    e.done.value = s >= 2 ? e.done.value || day() : "";
    e.reported.value = s === 3 ? e.reported.value || day() : "";
  };
  e.reported.onchange = e.done.onchange = () => {
    e.due.required = !e.reported.value;
    e.state.selectedIndex = e.reported.value ? 3 : e.done.value ? 2 : 1;
  };
}
const compact = matchMedia("(max-width: 760px)");
function resizeSearch() {
  search.placeholder = compact.matches
    ? "חיפוש הפניה"
    : "חיפוש לפי שם, מספר הפניה או טיפול";
}
compact.addEventListener("change", resizeSearch);
resizeSearch();
const labels = ["הפניות", "באיחור", "סטטיסטיקה", "הגדרות"];
const prefs = JSON.parse(localStorage.getItem("retzef-view") || "{}");
const prefList = [
  ["large", "טקסט מוגדל", Type],
  ["contrast", "ניגודיות גבוהה", Eye],
  ["still", "הפחתת תנועה", Move],
  ["roomy", "מרווח מוגדל בין שורות", Settings2],
];
function applyPrefs() {
  for (const [key] of prefList)
    document.documentElement.classList.toggle(key, !!prefs[key]);
  localStorage.setItem("retzef-view", JSON.stringify(prefs));
}
function accessibility() {
  modal(
    "נגישות ותצוגה",
    '<div class="preferences">' +
      prefList
        .map(
          ([k, t, i]) =>
            `<button role="switch" aria-checked="${!!prefs[k]}" data-pref="${k}">${ic(i, 21)}${t}<span></span></button>`,
        )
        .join("") +
      '<p>ההעדפות נשמרות במכשיר הזה. אפשר לעבור בין הפעולות עם Tab ולסגור חלונות עם Esc.</p><button id="standard">' +
      ic(RotateCcw) +
      "איפוס תצוגה</button></div>",
  );
  dialog.querySelectorAll("[data-pref]").forEach(
    (b) =>
      (b.onclick = () => {
        let k = b.dataset.pref;
        prefs[k] = !prefs[k];
        b.setAttribute("aria-checked", prefs[k]);
        applyPrefs();
      }),
  );
  $("#standard").onclick = () => {
    for (let [k] of prefList) prefs[k] = false;
    applyPrefs();
    dialog
      .querySelectorAll("[data-pref]")
      .forEach((b) => b.setAttribute("aria-checked", "false"));
  };
}
applyPrefs();
dialog.addEventListener("click", (e) => {
  if (e.target.closest(".save button[type=button]")) dialog.close();
});
dialog.onclose = () => {
  let target = focusId
    ? document.getElementById("ref-" + focusId)
    : focusOrigin;
  focusId = null;
  if (!target?.isConnected) target = $("button.row") || $("h1");
  target.focus({ preventScroll: true });
};
const dueToday = (r) => r.state !== 3 && r.due === day();
const unassigned = (r) => r.state !== 3 && !r.owner;
function countFor(predicate) {
  return rows.filter(predicate).length;
}
$(".ribbon").innerHTML =
  `<svg viewBox="0 0 220 180" fill="none" stroke="currentColor" stroke-width=".8">${Array.from({ length: 20 }, (_, i) => `<path d="M-15 ${53 + 4 * i} C 79 ${-25 + 5 * i},125 ${212 - 2 * i},235 ${65 - 3 * i}"/>`).join("")}</svg>`;
$("nav").innerHTML = labels
  .map(
    (s, i) =>
      `<button id="nav${i}">${ic([Layers, AlarmClock, ChartNoAxesCombined, Settings][i], 21)}${s}${i === 1 ? "<b></b>" : ""}</button>`,
  )
  .join("");
document
  .querySelectorAll("nav button")
  .forEach((b, i) => (b.onclick = () => go(i)));
$("#access").innerHTML = ic(Accessibility, 22);
$("#access").onclick = accessibility;
$("#date").innerHTML =
  ic(CalendarDays, 19) +
  new Date().toLocaleDateString("he-IL", {
    dateStyle: "full",
    timeZone: "Asia/Jerusalem",
  });
$("#add").innerHTML = ic(Plus, 20) + "הפניה חדשה";
$("#add").onclick = () => edit();
$("#sync").onclick = () => go(3);
$("#search").insertAdjacentHTML("afterbegin", ic(Search, 19));
search.oninput = () => {
  offset = 0;
  render();
};
document.addEventListener("keydown", (e) => {
  if (!dialog.open && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (page > 1) go(0);
    search.focus();
    search.select();
  }
});
const sortLabels = [
  "החדשות קודם",
  "מועד מעקב קרוב",
  "הוותיקות קודם",
  "לפי שם המטופל",
];
$("#sort").onclick = () => {
  modal(
    "מיון הפניות",
    '<div class="preferences">' +
      sortLabels
        .map(
          (s, i) =>
            `<button aria-pressed="${order === i}">${s}${order === i ? ic(Check) : ""}</button>`,
        )
        .join("") +
      "</div>",
  );
  dialog.querySelectorAll(".preferences button").forEach(
    (b, i) =>
      (b.onclick = () => {
        order = i;
        offset = 0;
        render();
        dialog.close();
      }),
  );
};
$("#filter").onclick = () => {
  modal(
    "סינון הפניות",
    "<form>" +
      select("אחראי/ת", "owner", f.owner || "כל הצוות", [
        "כל הצוות",
        ...names(),
      ]) +
      select("סטטוס", "status", states[status] || "כל השלבים", [
        "כל השלבים",
        ...states,
      ]) +
      input("קבלה מתאריך", "start", f.start, "date") +
      input("עד תאריך", "end", f.end, "date") +
      '<button type="button" id="reset">איפוס</button><button class="primary">הצגת תוצאות</button></form>',
    (d) => {
      if (d.start && d.end && d.start > d.end) {
        alert("טווח תאריכים שגוי");
        return false;
      }
      status = states.indexOf(d.status);
      delete d.status;
      if (d.owner === "כל הצוות") d.owner = "";
      f = d;
      offset = 0;
      render();
    },
  );
  $("#reset").onclick = () => {
    dialog.close();
    reset();
  };
};
function row(r) {
  const closed = r.state === 3,
    today = dueToday(r),
    over = late(r);
  let due = closed ? "—" : today ? "היום" : fmt(r.due);
  const initials = r.name
    .split(/\s+/)
    .map((x) => x[0])
    .join("")
    .slice(0, 2);
  return `<button id="ref-${r.id}" class="row" aria-haspopup="dialog">
<span class="who"><span aria-hidden="true" class="avatar ${paint([1, 0, 3, 2, 4][r.id % 5])}">${esc(initials)}</span><span>${esc(r.name)}<small dir="ltr">#${r.id}</small></span></span>
<span class="kind">${esc(r.type)}</span>
<span class="received"><span class="sr">תאריך קבלה </span>${esc(fmt(r.date))}</span>
<span class="owner ${r.owner ? "" : "muted"}"><span class="sr">אחריות </span>${r.owner ? esc(r.owner) : ic(UserRoundMinus, 16) + "טרם שויך"}</span>
<span class="status ${paint(r.state)}">${states[r.state]}</span>
<span class="due ${over ? "late" : today ? "today" : ""}"><span class="sr">מועד מעקב </span><span class="mobileDue" aria-hidden="true">מעקב</span>${closed ? "" : ic(over ? AlarmClock : CalendarDays, 16)}${esc(due)}${over ? "<small>באיחור</small>" : ""}</span>
${ic(ChevronLeft, 18)}</button>`;
}
function render() {
  let prev = document.activeElement?.id;
  $("nav b").textContent = countFor(late);
  document.querySelectorAll("nav button").forEach((b, i) => {
    if (page === i) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  $("h1").textContent = [
    "ניהול הפניות",
    "הפניות באיחור",
    "סטטיסטיקה",
    "הגדרות",
  ][page];
  $("#subtitle").innerHTML =
    page === 0
      ? `<button id="today">${ic(CalendarClock, 17)}${countFor(dueToday)} למעקב היום</button><span>·</span><button id="overdue" class="late">${countFor(late)} באיחור ${ic(ChevronLeft, 14)}</button>`
      : [
          "",
          "הפניות פתוחות שמועד המעקב שלהן עבר",
          "נתוני הצוות לכל התקופה",
          "תצוגה, גישה וחיבור לתיבת הדואר",
        ][page];
  if ($("#today")) {
    $("#today").onclick = () => {
      quick = 1;
      f = {};
      search.value = "";
      status = -1;
      offset = 0;
      render();
      $("#q1").focus();
    };
    $("#overdue").onclick = () => go(1);
  }
  $("article").hidden = page > 1;
  $("#metrics").hidden = page !== 0;
  $("#add").hidden = page !== 0;
  $("#excel").hidden = page === 3;
  $("footer").innerHTML =
    '<span class="profile">' +
    ic(UserRound, 21) +
    "</span><div>רכזת הפניות<small>" +
    (live ? "גישה ארגונית" : "סביבת הדגמה") +
    "</small></div>";
  $("#sync").innerHTML =
    ic(Mail, 18) +
    (live
      ? "עודכן ב־" + lastSync
      : "<span>Outlook לא מחובר</span><b>הדגמה</b>");
  if (page > 1) {
    $("#count").textContent = "";
    visible = rows;
    other();
    return;
  }
  $("#other").innerHTML = "";
  const base = rows.filter(
    (r) =>
      (page !== 1 || late(r)) &&
      (!f.owner || r.owner === f.owner) &&
      (!f.start || r.date >= f.start) &&
      (!f.end || r.date <= f.end) &&
      [r.name, "#" + r.id, r.type, r.owner]
        .join(" ")
        .toLowerCase()
        .includes(search.value.trim().toLowerCase()),
  );
  const checks = [() => true, dueToday, unassigned];
  const group = base.filter(checks[quick]);
  $("#metrics").innerHTML = titles
    .map(
      (t, i) =>
        `<button id="stage${i}" aria-pressed="${status === i}" class="card ${paint(i)}"><span>${t}</span><strong>${group.filter((r) => r.state === i).length}</strong>${art(i)}${status === i ? "<i>" + ic(Check, 15) + "</i>" : ""}</button>`,
    )
    .join("");
  document.querySelectorAll(".card").forEach(
    (b, i) =>
      (b.onclick = () => {
        status = status === i ? -1 : i;
        offset = 0;
        render();
      }),
  );
  const subset = base.filter((r) => status === -1 || status === r.state);
  $("#quick").innerHTML = ["כל ההפניות", "למעקב היום", "ללא שיוך"]
    .map(
      (x, i) =>
        `<button id="q${i}" aria-pressed="${quick === i}">${x}<b>${subset.filter(checks[i]).length}</b></button>`,
    )
    .join("");
  $("#quick").hidden = page === 1;
  document.querySelectorAll("#quick button").forEach(
    (b, i) =>
      (b.onclick = () => {
        quick = i;
        offset = 0;
        render();
      }),
  );
  const nearest = (r) => (r.state === 3 || !r.due ? "z" : r.due);
  visible = subset
    .filter(checks[quick])
    .sort((a, b) =>
      [
        () => b.date.localeCompare(a.date) || b.id - a.id,
        () => nearest(a).localeCompare(nearest(b)),
        () => a.date.localeCompare(b.date) || a.id - b.id,
        () => a.name.localeCompare(b.name, "he"),
      ][order](),
    );
  $("#count").textContent =
    visible.length === 1
      ? "הפניה אחת ברשימה"
      : visible.length + " הפניות ברשימה";
  $("#sort").innerHTML =
    ic(ArrowDownUp) +
    "<span>" +
    sortLabels[order] +
    "</span>" +
    ic(ChevronDown, 15);
  $("#sort").ariaLabel = "מיון הפניות, " + sortLabels[order];
  $("#filter").innerHTML = ic(SlidersHorizontal) + "סינון";
  let chips = [
    status >= 0 ? states[status] : "",
    f.owner,
    f.start ? "מ־" + fmt(f.start) : "",
    f.end ? "עד " + fmt(f.end) : "",
  ].filter(Boolean);
  $("#chips").innerHTML =
    chips.length || search.value || quick
      ? `<span>${visible.length === 1 ? "תוצאה אחת" : visible.length + " תוצאות"}</span>${chips.map((t) => "<b>" + esc(t) + "</b>").join("")}<button id="clear">ניקוי סינון ${ic(X, 15)}</button>`
      : "";
  if ($("#clear"))
    $("#clear").onclick = () => {
      reset();
      search.focus();
    };
  if (offset >= visible.length)
    offset = Math.max(0, Math.floor((visible.length - 1) / limit) * limit);
  let shown = visible.slice(offset, offset + limit);
  $("#list").innerHTML = shown.length
    ? '<div class="row head" aria-hidden="true"><span>מטופל/ת</span><span>סוג הפניה</span><span>תאריך קבלה</span><span>אחראי/ת</span><span>סטטוס</span><span>מועד מעקב</span></div>' +
      shown.map(row).join("")
    : '<div class="empty">' +
      ic(Inbox, 38) +
      "<h3>אין הפניות להצגה</h3>" +
      (page === 1 && !base.length && !search.value && !chips.length
        ? "אין כרגע הפניות באיחור"
        : "אפשר לשנות את החיפוש או לנקות את הסינון") +
      "</div>";
  document
    .querySelectorAll("button.row")
    .forEach((b, i) => (b.onclick = () => edit(shown[i])));
  $("#pager").innerHTML =
    visible.length > limit
      ? `<span>${offset + 1}–${offset + shown.length} מתוך ${visible.length} הפניות</span><button aria-label="עמוד קודם" ${offset ? "" : "disabled"}>${ic(ChevronRight)}</button><b>${offset / limit + 1}</b><button aria-label="עמוד הבא" ${offset + limit >= visible.length ? "disabled" : ""}>${ic(ChevronLeft)}</button>`
      : "";
  document.querySelectorAll("#pager button").forEach(
    (b, i) =>
      (b.onclick = () => {
        offset += i ? limit : -limit;
        render();
        $("article").scrollIntoView();
        $("button.row")?.focus({ preventScroll: true });
      }),
  );
  if (prev && document.activeElement === document.body)
    document.getElementById(prev)?.focus({ preventScroll: true });
}
function other() {
  const done = rows.filter((r) => r.done);
  const bars = (title, arr) =>
    '<div class="box"><h2>' +
    title +
    "</h2>" +
    arr
      .map(
        ([x, n], i) =>
          '<div class="flex"><span>' +
          esc(x) +
          "</span><b>" +
          n +
          '</b></div><div class="bar ' +
          paint(i % 4) +
          '"><div style="width:' +
          (100 * n) / Math.max(1, rows.length) +
          '%"></div></div>',
      )
      .join("") +
    "</div>";
  const nums = titles.map((t, i) => rows.filter((r) => r.state === i).length);
  const deg = (i) =>
    (nums.slice(0, i).reduce((n, v) => n + v, 0) * 360) /
      Math.max(rows.length, 1) +
    "deg";
  $("#other").innerHTML =
    page === 2
      ? `<div class="grid"><div class="box"><h2>חלוקה לפי שלב</h2><div class="breakdown"><div class="ring" style="background:conic-gradient(${nums.map((n, i) => ["#5794ee", "#9870db", "#e6a145", "#20ab90"][i] + " " + deg(i) + " " + deg(i + 1)).join(",")})"><span>${rows.length}<small>הפניות</small></span></div><div>${titles.map((t, i) => '<div class="flex"><span class="status ' + paint(i) + '">' + t + "</span><b>" + nums[i] + "</b></div>").join("")}</div></div></div>${bars(
          "ב־7 הימים האחרונים",
          ["התקבלו", "בוצעו", "דווחו"].map((x, i) => [
            x,
            countFor((r) => r[["date", "done", "reported"][i]] >= day(-6)),
          ]),
        )}${bars(
          "הפניות פתוחות לפי אחראי/ת",
          [...names(), ""].map((x) => [
            x || "טרם שויך",
            countFor((r) => r.owner === x && r.state !== 3),
          ]),
        )}${bars(
          "לפי סוג הפניה",
          [...new Set(rows.map((r) => r.type))].map((x) => [
            x,
            countFor((r) => r.type === x),
          ]),
        )}</div><p class="box">זמן ממוצע עד ביצוע · ${done.length ? (done.reduce((s, r) => s + (Date.parse(r.done) - Date.parse(r.date)) / 86400000, 0) / done.length).toFixed(1) + " ימים מתוך " + done.length + " הפניות שבוצעו" : "אין עדיין נתונים"}</p>`
      : `<div class="grid"><div class="box"><h2>חיבור ל־Outlook</h2><p>${live ? "הנתונים מתעדכנים כל 30 שניות. הקליטה תלויה בתהליך הפעיל ב־Power Automate." : "מצב הדגמה. השינויים נשמרים בדפדפן זה בלבד. אין להזין מידע אמיתי. לקליטת הפניות נדרש חיבור ארגוני לתיקייה ייעודית ב־Outlook."}</p><button id="login">${live ? "התנתקות" : "כניסת צוות"}</button></div><div class="box"><h2>נגישות ותצוגה</h2><p>אפשר להגדיל טקסט, להגביר ניגודיות, לצמצם תנועה ולהרחיב את המרווח בין השורות.</p><button id="options">${ic(Accessibility)}התאמה אישית</button></div></div>`;
  if ($("#login")) {
    $("#login").hidden = !location.hostname.endsWith(".vercel.app");
    $("#login").onclick = login;
    $("#options").onclick = accessibility;
  }
}
$("#excel").innerHTML = ic(Download) + "<span>ייצוא ל־Excel</span>";
$("#excel").ariaLabel = "ייצוא ל־Excel";
$("#excel").onclick = async () => {
  if (!visible.length) return toast("אין הפניות לייצוא");
  try {
    const data = [
      [
        "מספר",
        "מטופל",
        "סוג",
        "קבלה",
        "אחריות",
        "סטטוס",
        "מעקב",
        "ביצוע",
        "דיווח",
        "הערות",
        "מקור",
      ],
      ...visible.map((r) => [
        r.id,
        r.name,
        r.type,
        r.date,
        r.owner,
        states[r.state],
        r.state === 3 ? "" : r.due,
        r.done,
        r.reported,
        r.note,
        r.source,
      ]),
    ];
    let blob = await write(
      data.map((a, i) =>
        a.map((v) => ({
          value: String(v ?? ""),
          fontWeight: i ? "normal" : "bold",
        })),
      ),
      { columns: data[0].map(() => ({ width: 22 })), rightToLeft: true },
    ).toBlob();
    let a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "referrals-" + day() + ".xlsx";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    toast(
      data.length === 2
        ? "יוצאה הפניה אחת"
        : "יוצאו " + (data.length - 1) + " הפניות",
    );
  } catch {
    toast("הייצוא נכשל");
  }
};
async function api(method = "GET", data) {
  let r = await fetch("/api/referrals", {
    method,
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
    cache: "no-store",
  });
  if (!r.ok) throw Error();
  return r.json();
}
async function refresh() {
  const result = await api();
  lastSync = new Date().toLocaleTimeString("he-IL");
  rows = result;
  live = true;
  render();
}
function login() {
  if (live) return location.reload();
  modal(
    "כניסת צוות",
    "<form>" +
      input("דוא״ל ארגוני", "email", "", "email", "required") +
      input("סיסמה", "password", "", "password", "required") +
      saveBtn("כניסה") +
      "</form>",
    async (d) => {
      let res = await api("POST", { login: d });
      token = res.token;
      await refresh();
      go(0);
    },
  );
}
setInterval(() => {
  if (live && !dialog.open)
    refresh().catch(() => {
      token = "";
      location.reload();
    });
}, 30000);
render();

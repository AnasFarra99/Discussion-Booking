const get = (id) => document.getElementById(id);
const steps = [...document.querySelectorAll("nav button")];
const titles = [
  "اختر المساق",
  "اختر المحاضر",
  "اختر يوم المناقشة",
  "اختر موعد المناقشة",
];
const form = get("student");
const key = "aqsa.discussions.v1";
let step = 0,
  course,
  teacherId,
  day,
  selected = "";
let records = [],
  storageOK = true;

// تحويل الوقت إلى دقائق يجعل جمع الفترات وفحص التداخل أسهل.
function minutes(value) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}
function clock(n) {
  return (
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0")
  );
}
function generateSlots(config) {
  const start = minutes(config.start),
    end = minutes(config.end);
  const from = minutes(config.breakStart),
    to = minutes(config.breakEnd);
  const length = config.minutes;
  const result = [];
  if (
    !Number.isInteger(length) ||
    length < 1 ||
    !(start < end && start <= from && from <= to && to <= end)
  )
    return result;
  // لا نعرض فترة ناقصة عند حدود الاستراحة أو نهاية الدوام.
  for (const [a, b] of [
    [start, from],
    [to, end],
  ]) {
    for (let t = a; t + length <= b; t += length)
      result.push({ start: clock(t), end: clock(t + length) });
  }
  return result;
}
const periods = generateSlots(work);
const range = (slot) => slot.start + " – " + slot.end;
const weekday = (date) =>
  new Date(date + "T12:00:00").toLocaleDateString("ar-EG", { weekday: "long" });

// لا نستبدل سجلاً تالفاً أو نعلن النجاح عند منع المتصفح للتخزين.
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (
      !Array.isArray(data) ||
      data.some((r) => !r || !r.teacher || !r.date || !r.start || !r.end)
    )
      throw Error();
    records = data;
    storageOK = true;
  } catch {
    storageOK = false;
    get("alert").textContent =
      "تعذّرت قراءة الحجوزات. تحقق من التخزين المحلي ثم أعد تحميل الصفحة.";
  }
}
function busy(date, slot) {
  return records.some(
    (r) =>
      r.teacher === teacherId &&
      r.date === date &&
      r.start < slot.end &&
      r.end > slot.start,
  );
}
function card(tag, name, detail, action, choose) {
  const button = document.createElement("button");
  button.className = "choice";
  // جميع القيم هنا من بيانات التطبيق الثابتة.
  button.innerHTML = `<span>${tag}</span><strong>${name}</strong><em>${detail}</em><b class="primary">${action}</b>`;
  button.onclick = choose;
  get("choices").append(button);
}
function go(next) {
  step = next;
  selected = "";
  form.reset();
  clearErrors();
  get("alert").textContent = "";
  load();
  get("title").textContent = titles[step];
  get("context").textContent = [
    "المساقات المتاحة لمناقشة المشاريع النهائية",
    course?.name,
    teachers[teacherId]?.name,
    [course?.name, teachers[teacherId]?.name, day].join(" · "),
  ][step];
  steps.forEach((button, i) => {
    button.disabled = i >= step;
    if (i === step) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
  get("back").hidden = step === 0;
  get("back").textContent = [
    "",
    "→ العودة إلى المساقات",
    "→ العودة إلى المحاضرين",
    "→ العودة إلى الأيام",
  ][step];
  get("choices").replaceChildren();
  get("choices").hidden = step === 3;
  get("booking").hidden = step !== 3;
  get("success").hidden = true;
  get("hint").hidden = false;
  form.hidden = true;
  if (step === 0) {
    courses.forEach((c) =>
      card(
        c.code,
        c.name,
        c.teachers.map((id) => teachers[id].name).join("، "),
        "اختيار المساق",
        () => {
          course = c;
          go(1);
        },
      ),
    );
  } else if (step === 1) {
    course.teachers.forEach((id) =>
      card(
        "محاضر",
        teachers[id].name,
        "أيام المناقشة: " + teachers[id].days.length,
        "اختيار المحاضر",
        () => {
          teacherId = id;
          go(2);
        },
      ),
    );
  } else if (step === 2) {
    teachers[teacherId].days.forEach((date) => {
      const available = periods.filter((s) => !busy(date, s)).length;
      card(
        weekday(date),
        date,
        storageOK ? available + " فترة متاحة" : "تعذّر التحقق",
        "عرض المواعيد",
        () => {
          day = date;
          go(3);
        },
      );
    });
  } else drawSlots();
  get("title").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
steps.forEach((button, i) => (button.onclick = () => go(i)));
get("back").onclick = () => go(step - 1);
get("again").onclick = () => go(0);

function drawSlots() {
  const grid = get("slots");
  grid.replaceChildren();
  get("duration").textContent = work.minutes + " دقيقة لكل فترة";
  function pause() {
    const divider = document.createElement("div");
    divider.className = "pause";
    divider.innerHTML = `استراحة <bdi>${work.breakStart} – ${work.breakEnd}</bdi>`;
    grid.append(divider);
  }
  let showBreak = work.breakStart !== work.breakEnd;
  for (const slot of periods) {
    if (showBreak && slot.start >= work.breakEnd) {
      pause();
      showBreak = false;
    }
    const btn = document.createElement("button");
    const taken = busy(day, slot),
      active = selected === slot.start;
    btn.className = "slot";
    btn.disabled = taken || !storageOK;
    btn.setAttribute("aria-pressed", String(active));
    btn.innerHTML = `<bdi>${range(slot)}</bdi><span>${!storageOK ? "غير متاحة" : taken ? "محجوزة" : active ? "محددة" : "متاحة"}</span>`;
    btn.onclick = () => {
      selected = slot.start;
      get("alert").textContent = "";
      get("chosen").textContent = range(slot);
      get("success").hidden = get("hint").hidden = true;
      form.hidden = false;
      drawSlots();
      if (window.innerWidth <= 850) form.scrollIntoView({ block: "start" });
      get("fullName").focus({ preventScroll: true });
    };
    grid.append(btn);
  }
  if (showBreak) pause();
  if (!periods.length)
    get("alert").textContent = "لا توجد فترات كاملة. راجع إعدادات الدوام.";
  else if (storageOK && periods.every((s) => busy(day, s)))
    get("alert").textContent = "جميع الفترات محجوزة. اختر يوماً آخر.";
}
const fields = ["fullName", "number", "email", "project"];
function error(id, text) {
  get(id + "Error").textContent = text;
  get(id).setAttribute("aria-invalid", String(Boolean(text)));
}
function clearErrors() {
  fields.forEach((id) => error(id, ""));
}
fields.forEach((id) => (get(id).oninput = () => error(id, "")));
// التحقق في JavaScript إلى جانب خصائص الحقول في HTML.
function validate() {
  clearErrors();
  const name = get("fullName").value.trim().replace(/ +/g, " ");
  const number = get("number").value;
  const email = get("email").value.trim();
  const project = get("project").value.trim();
  get("fullName").value = name;
  get("project").value = project;
  if (
    name.length < 3 ||
    name.length > 100 ||
    !/^[ء-غف-يA-Za-z]+( [ء-غف-يA-Za-z]+)*$/.test(name)
  )
    error("fullName", "أدخل من 3 إلى 100 حرف عربي أو إنجليزي دون أرقام.");
  if (!/^[0-9]{10}$/.test(number))
    error("number", "أدخل 10 أرقام فقط دون مسافات.");
  if (
    email.length > 100 ||
    !get("email").validity.valid ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
    email.includes("..") ||
    email.startsWith(".") ||
    email.includes(".@")
  )
    error("email", "أدخل بريداً صحيحاً لا يتجاوز 100 حرف.");
  if (project.length < 5 || project.length > 100)
    error("project", "أدخل عنواناً من 5 إلى 100 حرف.");
  const invalid = form.querySelector('[aria-invalid="true"]');
  if (invalid) {
    invalid.focus();
    return null;
  }
  return { name, number, email, project };
}
function save() {
  // نقرأ السجل من جديد قبل الحفظ حتى لا نعتمد على حالة قديمة.
  load();
  if (!storageOK) return;
  const slot = periods.find((s) => s.start === selected);
  if (
    !slot ||
    !course.teachers.includes(teacherId) ||
    !teachers[teacherId].days.includes(day) ||
    busy(day, slot)
  ) {
    selected = "";
    form.hidden = true;
    get("hint").hidden = false;
    get("alert").textContent = "الفترة غير متاحة الآن. اختر فترة أخرى.";
    drawSlots();
    return;
  }
  const student = validate();
  if (!student) return;
  const booking = {
    course: course.code,
    teacher: teacherId,
    date: day,
    ...slot,
    ...student,
  };
  try {
    localStorage.setItem(key, JSON.stringify([...records, booking]));
  } catch {
    get("alert").textContent =
      "تعذّر حفظ الحجز. تحقق من مساحة التخزين وإعدادات المتصفح.";
    return;
  }
  records.push(booking);
  selected = "";
  form.reset();
  form.hidden = true;
  get("receipt").textContent = [
    course.name,
    teachers[teacherId].name,
    day,
    "\u200e" + range(slot),
  ].join("\n");
  get("success").hidden = false;
  get("alert").textContent = "";
  drawSlots();
  get("success").scrollIntoView({ block: "nearest" });
}
form.onsubmit = async (event) => {
  event.preventDefault();
  if (!validate()) return;
  // تسلسل عمليات الحفظ بين تبويبات المتصفح عند توفر واجهة الأقفال.
  if (navigator.locks) await navigator.locks.request(key, save);
  else save();
};
window.addEventListener("storage", (event) => {
  if (event.key !== key && event.key !== null) return;
  if (step === 2) go(2);
  if (step !== 3) return;
  load();
  if (
    selected &&
    busy(
      day,
      periods.find((s) => s.start === selected),
    )
  ) {
    selected = "";
    form.hidden = true;
    get("hint").hidden = false;
    get("alert").textContent = "حُجز الموعد في تبويب آخر. اختر فترة جديدة.";
  }
  drawSlots();
});
go(0);

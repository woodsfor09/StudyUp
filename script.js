let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let studySessions = JSON.parse(localStorage.getItem("sessions")) || [];

let selectedDate = new Date();
let currentMonth = new Date();

let timerInterval = null;
let startTime = 0;
let elapsed = 0;
let running = false;

/* ===================== */
/* DOM SAFE */
/* ===================== */
const $ = (id) => document.getElementById(id);

const timer = $("timer");
const sessionList = $("sessionList");
const taskList = $("taskList");
const calendarGrid = $("calendarGrid");
const monthTitle = $("monthTitle");
const dayTasks = $("dayTasks");
const selectedTitle = $("selectedTitle");

/* ===================== */
/* FECHA FIX */
/* ===================== */
function formatDateLocal(date) {
  return date.toISOString().split("T")[0]; // FIX REAL estable
}

/* ===================== */
/* DURACIÓN */
/* ===================== */
function formatDuration(ms) {
  let sec = Math.floor(ms / 1000) % 60;
  let min = Math.floor(ms / 60000) % 60;
  let h = Math.floor(ms / 3600000);
  return `${h}h ${min}min`;
}

/* ===================== */
/* CRONÓMETRO */
/* ===================== */
function updateTimer() {
  let s = Math.floor(elapsed / 1000) % 60;
  let m = Math.floor(elapsed / 60000) % 60;
  let h = Math.floor(elapsed / 3600000);

  timer.innerText =
    `${h.toString().padStart(2,"0")}:` +
    `${m.toString().padStart(2,"0")}:` +
    `${s.toString().padStart(2,"0")}`;
}

function startStudy() {
  if (running) return;
  running = true;
  startTime = Date.now();

  timerInterval = setInterval(() => {
    elapsed += Date.now() - startTime;
    startTime = Date.now();
    updateTimer();
  }, 1000);
}

function pauseStudy() {
  if (!running) return;
  running = false;
  clearInterval(timerInterval);
}

function stopStudy() {
  clearInterval(timerInterval);
  running = false;

  if (elapsed > 0) {

    // 🔥 BONUS por sesión larga
    const bonus = elapsed >= 3600000 ? 5 : 0;

    // 🔥 puntos base + bonus
    const pointsEarned = Math.floor(elapsed / 3600000 * 10) + bonus;

    profile.points += pointsEarned;

    studySessions.push({
      date: Date.now(),
      duration: elapsed
    });

    localStorage.setItem("sessions", JSON.stringify(studySessions));
    localStorage.setItem("profile", JSON.stringify(profile));
  }

  elapsed = 0;
  updateTimer();
  renderSessions();
  loadProfile();
}

/* ===================== */
/* SESIONES (FIX ORDEN REAL) */
/* ===================== */
function renderSessions() {
  updateHours();
  sessionList.innerHTML = "";

  const sorted = [...studySessions]
    .sort((a, b) => b.date - a.date) // 🔥 más reciente arriba
    .slice(0, 8); // 🔥 máximo 8

  if (sorted.length === 0) {
    sessionList.innerHTML = "<p>No hay sesiones aún</p>";
    return;
  }

  sorted.forEach(s => {
    const d = new Date(s.date);

    const sec = Math.floor(s.duration / 1000) % 60;
    const min = Math.floor(s.duration / 60000) % 60;
    const h = Math.floor(s.duration / 3600000);

    const p = document.createElement("p");
    p.textContent =
      `📅 ${d.toLocaleDateString("es-ES")} - ${h}h ${min}m ${sec}s`;

    sessionList.appendChild(p);
  });
}

/* ===================== */
/* TAREAS */
/* ===================== */
function addTask() {
  const name = $("taskInput").value;
  const date = $("taskDate").value;
  const time = $("taskTime").value;
  const duration = Number($("taskDuration").value) || 0;

  if (!name || !date) return;

  tasks.push({ name, date, time, duration });

  localStorage.setItem("tasks", JSON.stringify(tasks));

  renderTasks();
  renderCalendar();
}

function renderTasks() {
  taskList.innerHTML = "";

  tasks.forEach((t, i) => {
    let p = document.createElement("p");
    p.textContent = `${t.name} (${formatDuration(t.duration * 60000)})`;

    let btn = document.createElement("button");
    btn.textContent = "❌";
    btn.onclick = () => deleteTask(i);

    p.appendChild(btn);
    taskList.appendChild(p);
  });
}

function deleteTask(i) {
  tasks.splice(i, 1);
  localStorage.setItem("tasks", JSON.stringify(tasks));
  renderTasks();
  renderCalendar();
}

/* ===================== */
/* CALENDARIO */
/* ===================== */
function renderCalendar() {
  calendarGrid.innerHTML = "";

  let y = currentMonth.getFullYear();
  let m = currentMonth.getMonth();
  let today = new Date();

  monthTitle.textContent =
    currentMonth.toLocaleDateString("es-ES", {
      month: "long",
      year: "numeric"
    });

  let week = ["L","M","X","J","V","S","D"];
  week.forEach(d => {
    let div = document.createElement("div");
    div.textContent = d;
    div.style.fontWeight = "bold";
    calendarGrid.appendChild(div);
  });

  let firstDay = new Date(y,m,1).getDay();
  firstDay = firstDay === 0 ? 6 : firstDay - 1;

  let days = new Date(y,m+1,0).getDate();

  for (let i=0;i<firstDay;i++) {
    calendarGrid.appendChild(document.createElement("div"));
  }

  for (let d=1; d<=days; d++) {
    let date = new Date(y,m,d);
    let dateStr = formatDateLocal(date);

    let div = document.createElement("div");
    div.className = "day";
    div.textContent = d;

    if (formatDateLocal(today) === dateStr) div.classList.add("today");
    if (formatDateLocal(selectedDate) === dateStr) div.classList.add("selected");
    if (tasks.some(t => t.date === dateStr)) div.classList.add("has-task");

    div.onclick = () => {
      selectedDate = date;
      renderCalendar();
      showDayTasks();
    };

    calendarGrid.appendChild(div);
  }

  showDayTasks();
}

/* ===================== */
/* TAREAS DÍA */
/* ===================== */
function showDayTasks() {
  dayTasks.innerHTML = "";

  let dateStr = formatDateLocal(selectedDate);

  selectedTitle.textContent =
    selectedDate.toLocaleDateString("es-ES");

  tasks
    .filter(t => t.date === dateStr)
    .forEach(t => {
      let p = document.createElement("p");
      p.textContent = `📌 ${t.name} (${formatDuration(t.duration * 60000)})`;
      dayTasks.appendChild(p);
    });
}

/* ===================== */
/* MES */
/* ===================== */
function changeMonth(dir) {
  currentMonth.setMonth(currentMonth.getMonth() + dir);
  selectedDate = new Date(currentMonth);
  renderCalendar();
}

/* ===================== */
/* MENU */
/* ===================== */
function showTab(id) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  document.getElementById(id).classList.add("active");

  document.querySelectorAll("nav button").forEach(b => b.classList.remove("active"));
  event.target.classList.add("active");
}

/* ===================== */
/* INIT */
/* ===================== */
function startApp() {
  $("start").classList.remove("active");
  $("main").classList.remove("hidden");

  loadProfile(); // 🔥 OBLIGATORIO

  renderCalendar();
  renderTasks();
  renderSessions();
}
let profile = JSON.parse(localStorage.getItem("profile")) || {
  name: "Sin nombre",
  photo: "",
  points: 0 // 👈 NUEVO
};

const profileName = $("profileName");
const profilePic = $("profilePic");
const editSection = $("editSection");
const nameInput = $("nameInput");
const photoInput = $("photoInput");

function loadProfile() {
  profileName.textContent = profile.name;
  profilePic.src = profile.photo || "";
  $("points").textContent = profile.points || 0;

  $("level").textContent = getLevel(profile.points); // 👈 AQUÍ
}

function toggleEditProfile() {
  editSection.classList.toggle("hidden");
  nameInput.value = profile.name;
}

function saveProfile() {
  profile.name = nameInput.value.trim() || profile.name;

  const file = photoInput.files[0];

  if (file) {
    const reader = new FileReader();
    reader.onload = e => {
      profile.photo = e.target.result;
      finishProfile();
    };
    reader.readAsDataURL(file);
  } else {
    finishProfile();
  }
}

function finishProfile() {
  localStorage.setItem("profile", JSON.stringify(profile));
  loadProfile();
  editSection.classList.add("hidden");
  photoInput.value = "";
}
function updateHours() {
  const total = studySessions.reduce((acc, s) => acc + s.duration, 0);

  const h = Math.floor(total / 3600000);
  const m = Math.floor(total / 60000) % 60;

  $("hours").textContent = `${h}h ${m}min`;
}
function getLevel(points) {
  return Math.floor(points / 100);
}
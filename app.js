
// ==========================================
// ABDALLA IBRAHIM SCHOOL
// School Management System
// ==========================================

// SUPABASE CONNECTION
const SUPABASE_URL = "https://jmwsqsrmhjtxunyywrun.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_TBXHCRinBRWjAFHWtmqLyA_x1HMBB4p";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const $ = id => document.getElementById(id);

let sessionUser = null;
let profile = null;
let records = {
  students: [],
  teachers: [],
  classes: []
};

let editing = null;
let currentPage = "dashboard";

const SUBJECTS = [
  "Somali", "Islamic", "Arabic", "English",
  "Chemistry", "Physics", "Biology",
  "Mathematics", "Geography", "History", "ICT"
];

// ==========================================
// GENERAL FUNCTIONS
// ==========================================

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function initials(name = "") {
  return name.trim().split(/\s+/)
    .slice(0, 2)
    .map(x => x[0] || "")
    .join("")
    .toUpperCase() || "AI";
}

function dateLabel(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3000);
}

function showAuthMessage(message, isError = true) {
  $("authMessage").textContent = message;
  $("authMessage").style.color =
    isError ? "#b13b35" : "#247858";
}

// ==========================================
// ADMIN LOGIN
// ==========================================

async function loadProfile() {
  const { data, error } = await db
    .from("profiles")
    .select("*")
    .eq("id", sessionUser.id)
    .single();

  if (error) throw error;

  if (data.role !== "admin") {
    throw new Error("This account is not an administrator.");
  }

  profile = data;
}

async function authSubmit(event) {
  event.preventDefault();

  const email = $("email").value.trim();
  const password = $("password").value;

  if (!email || !password) {
    showAuthMessage("Enter your email and password.");
    return;
  }

  const button = $("authSubmit");
  button.disabled = true;
  button.textContent = "Signing in...";

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    sessionUser = data.user;

    await loadProfile();
    showApp();

  } catch (error) {
    showAuthMessage(error.message);
    if (sessionUser) {
      await db.auth.signOut();
      sessionUser = null;
      profile = null;
    }
  } finally {
    button.disabled = false;
    button.textContent = "Sign in →";
  }
}

// ==========================================
// SHOW AND HIDE SCREENS
// ==========================================

function showAuth() {
  $("appView").classList.add("hidden");
  $("authView").classList.remove("hidden");
}

function showApp() {
  $("authView").classList.add("hidden");
  $("appView").classList.remove("hidden");

  const name = profile?.full_name || sessionUser?.email || "Administrator";

  $("userName").textContent = name;
  $("welcomeName").textContent = name.split(" ")[0];
  $("userInitials").textContent = initials(name);
  $("userRole").textContent = "Administrator";
  $("todayDate").textContent = new Date().toDateString();
  $("year").textContent = new Date().getFullYear();

  go("dashboard");
  loadAll();
}

function go(page) {
  currentPage = page;

  document.querySelectorAll(".page").forEach(el => {
    el.classList.add("hidden");
  });

  const target = $(page + "Page");
  if (target) target.classList.remove("hidden");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  $("pageHeading").textContent = {
    dashboard: "Dashboard",
    students: "Students",
    teachers: "Teachers",
    classes: "Classes",
    attendance: "Attendance",
    marks: "Exams & Marks",
    reports: "Reports & Statistics"
  }[page] || "Dashboard";

  $("sidebar").classList.remove("open");
}

// ==========================================
// LOAD SCHOOL RECORDS
// ==========================================

async function loadAll() {
  try {
    const [s, t, c] = await Promise.all([
      db.from("students").select("*").order("created_at", { ascending: false }),
      db.from("teachers").select("*").order("created_at", { ascending: false }),
      db.from("classes").select("*").order("name")
    ]);

    if (s.error) throw s.error;
    if (t.error) throw t.error;
    if (c.error) throw c.error;

    records.students = s.data || [];
    records.teachers = t.data || [];
    records.classes = c.data || [];

    renderAll();

  } catch (error) {
    $("notice").textContent =
      "Could not load school records: " + error.message;
    $("notice").classList.remove("hidden");
  }
}

function renderAll() {
  $("statStudents").textContent = records.students.length;
  $("statTeachers").textContent = records.teachers.length;
  $("statClasses").textContent = records.classes.length;

  $("statRecords").textContent =
    records.students.length +
    records.teachers.length +
    records.classes.length;

  $("reportStudents").textContent = records.students.length;
  $("reportTeachers").textContent = records.teachers.length;
  $("reportClasses").textContent = records.classes.length;

  renderStudents();
  renderTeachers();
  renderClasses();
  renderRecent();
  renderReport();
  fillAcademicSelectors();
}

// ==========================================
// TABLE FUNCTIONS
// ==========================================

function tableMarkup(headers, rows) {
  return `<table class="data-table">
    <thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function emptyRow(columns, message) {
  return `<tr><td colspan="${columns}" class="empty-state">${message}</td></tr>`;
}

function actionButtons(type, id) {
  return `<div class="row-actions">
    <button class="icon-btn" data-edit="${type}" data-id="${id}">Edit</button>
    <button class="icon-btn delete" data-delete="${type}" data-id="${id}">Delete</button>
  </div>`;
}

// ==========================================
// STUDENTS
// ==========================================

function renderStudents() {
  const q = $("studentSearch").value.toLowerCase();

  const list = records.students.filter(s =>
    [s.full_name, s.student_code, s.class_name]
      .join(" ").toLowerCase().includes(q)
  );

  $("studentCount").textContent = `${list.length} students`;

  const rows = list.map(s => `
    <tr>
      <td>${safe(s.full_name)}</td>
      <td>${safe(s.student_code)}</td>
      <td>${safe(s.class_name)}</td>
      <td>${safe(s.gender)}</td>
      <td>${dateLabel(s.created_at)}</td>
      <td>${actionButtons("students", s.id)}</td>
    </tr>
  `).join("") || emptyRow(6, "No students found.");

  $("studentsTable").innerHTML = tableMarkup(
    ["Student", "Student ID", "Class", "Gender", "Registered", "Actions"],
    rows
  );
}

// ==========================================
// TEACHERS
// ==========================================

function renderTeachers() {
  const q = $("teacherSearch").value.toLowerCase();

  const list = records.teachers.filter(t =>
    [t.full_name, t.subject, t.email]
      .join(" ").toLowerCase().includes(q)
  );

  $("teacherCount").textContent = `${list.length} teachers`;

  const rows = list.map(t => `
    <tr>
      <td>${safe(t.full_name)}</td>
      <td>${safe(t.subject)}</td>
      <td>${safe(t.phone)}</td>
      <td>${safe(t.email)}</td>
      <td>${actionButtons("teachers", t.id)}</td>
    </tr>
  `).join("") || emptyRow(5, "No teachers found.");

  $("teachersTable").innerHTML = tableMarkup(
    ["Teacher", "Subject", "Phone", "Email", "Actions"],
    rows
  );
}

// ==========================================
// CLASSES
// ==========================================

function renderClasses() {
  const q = $("classSearch").value.toLowerCase();

  const list = records.classes.filter(c =>
    [c.name, c.grade, c.section, c.room]
      .join(" ").toLowerCase().includes(q)
  );

  $("classCount").textContent = `${list.length} classes`;

  const rows = list.map(c => `
    <tr>
      <td>${safe(c.name)}</td>
      <td>${safe(c.grade)}</td>
      <td>${safe(c.section)}</td>
      <td>${safe(c.room)}</td>
      <td>${actionButtons("classes", c.id)}</td>
    </tr>
  `).join("") || emptyRow(5, "No classes found.");

  $("classesTable").innerHTML = tableMarkup(
    ["Class name", "Grade", "Section", "Room", "Actions"],
    rows
  );
}

// ==========================================
// DASHBOARD AND REPORTS
// ==========================================

function renderRecent() {
  const list = records.students.slice(0, 5);

  const rows = list.map(s => `
    <tr>
      <td>${safe(s.full_name)}</td>
      <td>${safe(s.class_name)}</td>
      <td>${dateLabel(s.created_at)}</td>
    </tr>
  `).join("") || emptyRow(3, "No students registered yet.");

  $("recentStudents").innerHTML = tableMarkup(
    ["Student", "Class", "Added"],
    rows
  );
}

function renderReport() {
  const counts = records.classes.map(c => ({
    name: c.name,
    count: records.students.filter(s => s.class_name === c.name).length
  }));

  const max = Math.max(1, ...counts.map(x => x.count));

  $("classReport").innerHTML = counts.length
    ? counts.map(x => `
      <div class="bar-row">
        <span>${safe(x.name)}</span>
        <div class="bar-track">
          <div class="bar-fill" style="width:${x.count / max * 100}%"></div>
        </div>
        <strong>${x.count}</strong>
      </div>
    `).join("")
    : "<p>No classes available.</p>";
}

// ==========================================
// ADD AND EDIT RECORDS
// ==========================================

function field(label, key, placeholder = "", type = "text", options = null) {
  let input;

  if (options) {
    input = `<select name="${key}" class="form-control">
      <option value="">Select ${label}</option>
      ${options.map(o => `<option value="${safe(o)}">${safe(o)}</option>`).join("")}
    </select>`;
  } else {
    input = `<input name="${key}" type="${type}" class="form-control" placeholder="${safe(placeholder)}">`;
  }

  return `<div class="form-field">
    <label>${label}</label>${input}
  </div>`;
}

function openModal(type, record = null) {
  editing = record ? { type, id: record.id } : null;

  const titles = {
    students: "Student",
    teachers: "Teacher",
    classes: "Class"
  };

  $("modalTitle").textContent =
    (record ? "Edit " : "Add ") + titles[type];

  let html = "";

  if (type === "students") {
    html =
      field("Full name", "full_name", "Student full name") +
      field("Student ID", "student_code", "e.g. AIS-001") +
      field("Class", "class_name", "", "text", records.classes.map(c => c.name)) +
      field("Gender", "gender", "", "text", ["Male", "Female"]) +
      field("Date of birth", "date_of_birth", "", "date") +
      field("Guardian phone", "guardian_phone", "Phone number");
  }

  if (type === "teachers") {
    html =
      field("Full name", "full_name", "Teacher name") +
      field("Subject", "subject", "Subject") +
      field("Phone", "phone", "Phone number") +
      field("Email", "email", "Email address", "email");
  }

  if (type === "classes") {
    html =
      field("Class name", "name", "e.g. F1") +
      field("Grade", "grade", "Grade") +
      field("Section", "section", "Section") +
      field("Room", "room", "Room");
  }

  $("modalFields").innerHTML = html;

  const form = $("recordForm");
  form.dataset.type = type;

  if (record) {
    form.querySelectorAll("[name]").forEach(input => {
      if (record[input.name] != null) {
        input.value = record[input.name];
      }
    });
  }

  $("recordModal").classList.remove("hidden");
}

function closeModal() {
  $("recordModal").classList.add("hidden");
  $("recordForm").reset();
  editing = null;
}

async function saveRecord(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const type = form.dataset.type;
  const payload = Object.fromEntries(new FormData(form).entries());

  Object.keys(payload).forEach(key => {
    if (payload[key] === "") payload[key] = null;
  });

  try {
    let result;

    if (editing) {
      result = await db.from(type)
        .update(payload)
        .eq("id", editing.id);
    } else {
      result = await db.from(type).insert(payload);
    }

    if (result.error) throw result.error;

    closeModal();
    toast("Record saved successfully.");
    await loadAll();

  } catch (error) {
    toast("Could not save: " + error.message);
  }
}

async function deleteRecord(type, id) {
  if (!confirm("Delete this record permanently?")) return;

  const { error } = await db.from(type).delete().eq("id", id);

  if (error) {
    toast("Delete failed: " + error.message);
    return;
  }

  toast("Record deleted.");
  loadAll();
}

// ==========================================
// ATTENDANCE
// ==========================================

function fillAcademicSelectors() {
  const options = records.classes.map(c =>
    `<option value="${safe(c.name)}">${safe(c.name)}</option>`
  ).join("");

  $("attendanceClass").innerHTML =
    options || '<option value="">Add classes first</option>';

  $("marksClass").innerHTML =
    options || '<option value="">Add classes first</option>';

  $("marksSubject").innerHTML = SUBJECTS.map(s =>
    `<option value="${safe(s)}">${safe(s)}</option>`
  ).join("");

  if (!$("attendanceDate").value) {
    $("attendanceDate").value = new Date().toISOString().slice(0, 10);
  }

  renderAttendanceList();
  renderMarksList();
}

function renderAttendanceList() {
  const cls = $("attendanceClass").value;

  const list = records.students.filter(s => s.class_name === cls);

  const rows = list.map(s => `
    <tr>
      <td>${safe(s.full_name)}</td>
      <td>${safe(s.student_code)}</td>
      <td>
        <select class="form-control attendance-status" data-student="${s.id}">
          <option>Present</option>
          <option>Absent</option>
          <option>Late</option>
          <option>Excused</option>
        </select>
      </td>
    </tr>
  `).join("");

  $("attendanceList").innerHTML = list.length
    ? tableMarkup(["Student", "Student ID", "Status"], rows)
    : "<p>No students in this class.</p>";
}

async function saveAttendance() {
  const date = $("attendanceDate").value;

  if (!date) {
    toast("Choose an attendance date.");
    return;
  }

  const rows = [...document.querySelectorAll(".attendance-status")];

  if (!rows.length) {
    toast("There are no students to save.");
    return;
  }

  const payload = rows.map(el => ({
    student_id: el.dataset.student,
    attendance_date: date,
    status: el.value
  }));

  const { error } = await db
    .from("attendance_records")
    .upsert(payload, { onConflict: "student_id,attendance_date" });

  if (error) {
    toast("Attendance error: " + error.message);
    return;
  }

  toast("Attendance saved successfully.");
}

// ==========================================
// EXAMS AND MARKS
// ==========================================

function renderMarksList() {
  const cls = $("marksClass").value;
  const stage = $("marksStage").value;

  const max = ["first_monthly", "second_monthly"].includes(stage)
    ? 20 : 80;

  const list = records.students.filter(s => s.class_name === cls);

  const rows = list.map(s => `
    <tr>
      <td>${safe(s.full_name)}</td>
      <td>${safe(s.student_code)}</td>
      <td>
        <input class="form-control mark-input"
          data-student="${s.id}"
          type="number" min="0" max="${max}" step="0.5"
          placeholder="0-${max}">
      </td>
    </tr>
  `).join("");

  $("marksList").innerHTML = list.length
    ? tableMarkup(["Student", "Student ID", `Mark / ${max}`], rows)
    : "<p>No students in this class.</p>";
}

async function saveMarks() {
  const year = $("marksYear").value.trim();
  const stage = $("marksStage").value;
  const subject = $("marksSubject").value;

  if (!year) {
    toast("Enter the academic year.");
    return;
  }

  const max = ["first_monthly", "second_monthly"].includes(stage)
    ? 20 : 80;

  const inputs = [...document.querySelectorAll(".mark-input")];

  if (!inputs.length) {
    toast("There are no students to save.");
    return;
  }

  for (const el of inputs) {
    if (el.value === "") continue;

    const mark = Number(el.value);

    if (!Number.isFinite(mark) || mark < 0 || mark > max) {
      toast(`Marks must be between 0 and ${max}.`);
      return;
    }

    const studentId = el.dataset.student;

    const { data: old, error: findError } = await db
      .from("exam_marks")
      .select("*")
      .eq("student_id", studentId)
      .eq("subject", subject)
      .eq("academic_year", year)
      .maybeSingle();

    if (findError) {
      toast(findError.message);
      return;
    }

    const payload = {
      student_id: studentId,
      subject,
      academic_year: year,
      first_monthly: old?.first_monthly ?? null,
      midterm_exam: old?.midterm_exam ?? null,
      second_monthly: old?.second_monthly ?? null,
      final_exam: old?.final_exam ?? null
    };

    payload[stage] = mark;

    const result = old
      ? await db.from("exam_marks").update(payload).eq("id", old.id)
      : await db.from("exam_marks").insert(payload);

    if (result.error) {
      toast("Could not save marks: " + result.error.message);
      return;
    }
  }

  toast("Marks saved successfully.");
}

// ==========================================
// SIGN OUT
// ==========================================

async function signOut() {
  await db.auth.signOut();
  sessionUser = null;
  profile = null;
  showAuth();
  showAuthMessage("You have signed out.", false);
}

// ==========================================
// START THE WEBSITE
// ==========================================

function setupEvents() {
  $("authForm").addEventListener("submit", authSubmit);

  $("switchText").style.display = "none";

  $("signOut").onclick = signOut;

  $("addStudent").onclick = () => openModal("students");
  $("addTeacher").onclick = () => openModal("teachers");
  $("addClass").onclick = () => openModal("classes");

  $("closeModal").onclick = closeModal;
  $("cancelModal").onclick = closeModal;
  $("recordForm").addEventListener("submit", saveRecord);

  $("studentSearch").addEventListener("input", renderStudents);
  $("teacherSearch").addEventListener("input", renderTeachers);
  $("classSearch").addEventListener("input", renderClasses);

  $("attendanceClass").addEventListener("change", renderAttendanceList);
  $("attendanceDate").addEventListener("change", renderAttendanceList);
  $("saveAttendance").onclick = saveAttendance;

  ["marksClass", "marksStage", "marksSubject"].forEach(id => {
    $(id).addEventListener("change", renderMarksList);
  });

  $("saveMarks").onclick = saveMarks;
  $("printReport").onclick = () => window.print();
  $("menuToggle").onclick = () => $("sidebar").classList.toggle("open");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.onclick = () => go(button.dataset.page);
  });

  document.addEventListener("click", event => {
    const edit = event.target.closest("[data-edit]");
    if (edit) {
      const type = edit.dataset.edit;
      const record = records[type].find(x => x.id === edit.dataset.id);
      if (record) openModal(type, record);
    }

    const del = event.target.closest("[data-delete]");
    if (del) deleteRecord(del.dataset.delete, del.dataset.id);
  });
}

async function boot() {
  $("year").textContent = new Date().getFullYear();
  setupEvents();

  const { data, error } = await db.auth.getSession();

  if (error) {
    showAuth();
    showAuthMessage(error.message);
    return;
  }

  if (data.session) {
    sessionUser = data.session.user;

    try {
      await loadProfile();
      showApp();
    } catch (error) {
      await db.auth.signOut();
      sessionUser = null;
      profile = null;
      showAuth();
      showAuthMessage(error.message);
    }
  } else {
    showAuth();
  }
}

boot();

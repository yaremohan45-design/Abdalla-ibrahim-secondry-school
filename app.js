
// ABDALLA IBRAHIM SCHOOL
// Supabase connection
const SUPABASE_URL = "https://jmwsqsrmhjtxunyywrun.supabase.co";
const SUPABASE_KEY = "sb_publishable_TBXHCRinBRWjAFHWtmqLyA_x1HMBB4p";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = id => document.getElementById(id);

let currentUser = null;
let currentProfile = null;
let students = [];
let teachers = [];
let classes = [];
let editingRecord = null;
let editingTable = null;
let attendanceStudents = [];
let marksStudents = [];

const subjects = [
  "Somali", "Islamic", "Arabic", "English", "Chemistry",
  "Physics", "Biology", "Mathematics", "Geography", "History", "ICT"
];

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function showNotice(message, type = "success") {
  const notice = $("notice");
  notice.textContent = message;
  notice.className = "notice " + type;
  notice.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
  setTimeout(() => notice.classList.add("hidden"), 5000);
}

function setMessage(message) {
  $("authMessage").textContent = message;
}

function today() {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function showLogin() {
  $("authView").classList.remove("hidden");
  $("appView").classList.add("hidden");
}

function showApp() {
  $("authView").classList.add("hidden");
  $("appView").classList.remove("hidden");
}

async function login(event) {
  event.preventDefault();

  const button = $("authSubmit");
  button.disabled = true;
  button.textContent = "Signing in...";
  setMessage("");

  const email = $("email").value.trim();
  const password = $("password").value;

  const { data, error } = await db.auth.signInWithPassword({
    email,
    password
  });

  button.disabled = false;
  button.textContent = "Sign in";

  if (error) {
    setMessage(error.message);
    return;
  }

  currentUser = data.user;
  await loadProfile();
}

async function loadProfile() {
  const { data, error } = await db
    .from("profiles")
    .select("*")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (error) {
    showLogin();
    setMessage("Could not load your profile: " + error.message);
    await db.auth.signOut();
    return;
  }

  if (!data || data.role !== "admin") {
    showLogin();
    setMessage("This account does not have administrator access.");
    await db.auth.signOut();
    return;
  }

  currentProfile = data;
  const name = data.full_name || currentUser.email || "Administrator";

  $("userName").textContent = name;
  $("welcomeName").textContent = name.split(" ")[0];
  $("userRole").textContent = "Administrator";
  $("userInitials").textContent = name.charAt(0).toUpperCase();

  $("yearNow").textContent = new Date().getFullYear();
  $("attendanceDate").value = today();
  $("marksYear").value = String(new Date().getFullYear());

  showApp();
  await loadAll();
  go("dashboard");
}

async function logout() {
  await db.auth.signOut();
  currentUser = null;
  currentProfile = null;
  showLogin();
}

async function loadAll() {
  const results = await Promise.all([
    db.from("students").select("*").order("created_at", { ascending: false }),
    db.from("teachers").select("*").order("created_at", { ascending: false }),
    db.from("classes").select("*").order("name")
  ]);

  const [studentResult, teacherResult, classResult] = results;

  if (studentResult.error || teacherResult.error || classResult.error) {
    const error = studentResult.error || teacherResult.error || classResult.error;
    showNotice("Could not load school records: " + error.message, "error");
    return;
  }

  students = studentResult.data || [];
  teachers = teacherResult.data || [];
  classes = classResult.data || [];

  renderAll();
}

function renderAll() {
  $("totalStudents").textContent = students.length;
  $("totalTeachers").textContent = teachers.length;
  $("totalClasses").textContent = classes.length;

  $("reportStudents").textContent = students.length;
  $("reportTeachers").textContent = teachers.length;
  $("reportClasses").textContent = classes.length;

  renderStudents();
  renderTeachers();
  renderClasses();
  renderRecentStudents();
  renderClassSelectors();
  renderReport();
  loadPresentCount();
}

function renderStudents(search = "") {
  const term = search.toLowerCase();

  const filtered = students.filter(student =>
    [student.full_name, student.student_code, student.class_name]
      .some(value => String(value || "").toLowerCase().includes(term))
  );

  $("studentsTable").innerHTML = filtered.length
    ? filtered.map(student => `
      <tr>
        <td>${escapeHTML(student.student_code)}</td>
        <td>${escapeHTML(student.full_name)}</td>
        <td>${escapeHTML(student.class_name)}</td>
        <td>${escapeHTML(student.gender)}</td>
        <td>${escapeHTML(student.date_of_birth || "-")}</td>
        <td>${escapeHTML(student.guardian_phone || "-")}</td>
        <td>
          <button class="action-btn edit-btn" data-edit="students" data-id="${escapeHTML(student.id)}">Edit</button>
          <button class="action-btn delete-btn" data-delete="students" data-id="${escapeHTML(student.id)}">Delete</button>
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="7" class="empty-row">No students found. Press Add Student to register one.</td></tr>`;
}

function renderTeachers(search = "") {
  const term = search.toLowerCase();

  const filtered = teachers.filter(teacher =>
    [teacher.full_name, teacher.subject, teacher.email, teacher.phone]
      .some(value => String(value || "").toLowerCase().includes(term))
  );

  $("teachersTable").innerHTML = filtered.length
    ? filtered.map(teacher => `
      <tr>
        <td>${escapeHTML(teacher.full_name)}</td>
        <td>${escapeHTML(teacher.subject)}</td>
        <td>${escapeHTML(teacher.phone || "-")}</td>
        <td>${escapeHTML(teacher.email || "-")}</td>
        <td>
          <button class="action-btn edit-btn" data-edit="teachers" data-id="${escapeHTML(teacher.id)}">Edit</button>
          <button class="action-btn delete-btn" data-delete="teachers" data-id="${escapeHTML(teacher.id)}">Delete</button>
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" class="empty-row">No teachers found.</td></tr>`;
}

function renderClasses() {
  $("classesTable").innerHTML = classes.length
    ? classes.map(item => `
      <tr>
        <td>${escapeHTML(item.name)}</td>
        <td>${escapeHTML(item.grade || "-")}</td>
        <td>${escapeHTML(item.section || "-")}</td>
        <td>${escapeHTML(item.room || "-")}</td>
        <td>
          <button class="action-btn edit-btn" data-edit="classes" data-id="${escapeHTML(item.id)}">Edit</button>
          <button class="action-btn delete-btn" data-delete="classes" data-id="${escapeHTML(item.id)}">Delete</button>
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" class="empty-row">No classes found. Add a class first.</td></tr>`;
}

function renderRecentStudents() {
  const recent = students.slice(0, 5);

  $("recentStudents").innerHTML = recent.length
    ? recent.map(student => `
      <tr>
        <td>${escapeHTML(student.student_code)}</td>
        <td>${escapeHTML(student.full_name)}</td>
        <td>${escapeHTML(student.class_name)}</td>
        <td>${escapeHTML(student.gender)}</td>
      </tr>
    `).join("")
    : `<tr><td colspan="4" class="empty-row">No student registrations yet.</td></tr>`;
}

function renderClassSelectors() {
  const options = `<option value="">Select class</option>` +
    classes.map(item =>
      `<option value="${escapeHTML(item.name)}">${escapeHTML(item.name)}</option>`
    ).join("");

  $("attendanceClass").innerHTML = options;
  $("marksClass").innerHTML = options;
}

function renderReport() {
  const counts = {};

  students.forEach(student => {
    const name = student.class_name || "Unassigned";
    counts[name] = (counts[name] || 0) + 1;
  });

  const entries = Object.entries(counts);

  $("reportContent").innerHTML = entries.length
    ? entries.map(([name, count]) => `
      <div class="report-row">
        <strong>${escapeHTML(name)}</strong>
        <span>${count} students</span>
      </div>
    `).join("")
    : `<p>No student records available.</p>`;
}

async function loadPresentCount() {
  const { data, error } = await db
    .from("attendance_records")
    .select("id")
    .eq("attendance_date", today())
    .eq("status", "Present");

  if (!error) $("presentToday").textContent = (data || []).length;
}

function go(pageName) {
  document.querySelectorAll("#page > .page").forEach(element => {
    element.classList.add("hidden");
  });

  const target = $(pageName + "Page");
  if (target) target.classList.remove("hidden");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageName);
  });

  const titles = {
    dashboard: "Dashboard",
    students: "Students",
    teachers: "Teachers",
    classes: "Classes",
    attendance: "Attendance",
    marks: "Exam Marks",
    reports: "Reports"
  };

  $("pageHeading").textContent = titles[pageName] || "Dashboard";
  $("sidebar").classList.remove("open");
}

function field(label, name, type = "text", value = "", required = true, options = null, full = false) {
  const fieldClass = full ? "form-field full" : "form-field";
  let control = "";

  if (type === "select") {
    control = `<select name="${name}" ${required ? "required" : ""}>
      <option value="">Choose ${label}</option>
      ${options.map(option => `
        <option value="${escapeHTML(option)}" ${String(value) === String(option) ? "selected" : ""}>${escapeHTML(option)}</option>
      `).join("")}
    </select>`;
  } else {
    control = `<input name="${name}" type="${type}" value="${escapeHTML(value)}"
      ${required ? "required" : ""} ${type === "number" ? 'min="0"' : ""}>`;
  }

  return `<div class="${fieldClass}"><label>${label}${required ? " *" : ""}</label>${control}</div>`;
}

function openModal(table, record = null) {
  editingTable = table;
  editingRecord = record;

  const isEdit = Boolean(record);
  $("modalTitle").textContent = (isEdit ? "Edit " : "Add ") +
    (table === "students" ? "Student" : table === "teachers" ? "Teacher" : "Class");

  let html = "";

  if (table === "students") {
    const classNames = classes.map(item => item.name);

    html += field("Student ID", "student_code", "text", record?.student_code || "");
    html += field("Full Name", "full_name", "text", record?.full_name || "");
    html += field("Class", "class_name", "select", record?.class_name || "", true, classNames);
    html += field("Gender", "gender", "select", record?.gender || "", true, ["Male", "Female"]);
    html += field("Date of Birth", "date_of_birth", "date", record?.date_of_birth || "", false);
    html += field("Guardian Phone", "guardian_phone", "tel", record?.guardian_phone || "", false);
  }

  if (table === "teachers") {
    html += field("Full Name", "full_name", "text", record?.full_name || "");
    html += field("Subject", "subject", "select", record?.subject || "", true, subjects);
    html += field("Phone", "phone", "tel", record?.phone || "", false);
    html += field("Email", "email", "email", record?.email || "", false);
  }

  if (table === "classes") {
    html += field("Class Name", "name", "text", record?.name || "");
    html += field("Grade", "grade", "text", record?.grade || "");
    html += field("Section", "section", "text", record?.section || "", false);
    html += field("Room", "room", "text", record?.room || "", false);
  }

  if (table === "students" && !classes.length) {
    showNotice("Please add a class before registering a student.", "error");
    return;
  }

  $("modalFields").innerHTML = html;
  $("recordModal").classList.remove("hidden");
}

function closeModal() {
  $("recordModal").classList.add("hidden");
  $("recordForm").reset();
  editingRecord = null;
  editingTable = null;
}

async function saveRecord(event) {
  event.preventDefault();

  const button = $("saveRecordBtn");
  button.disabled = true;
  button.textContent = "Saving...";

  const formData = new FormData($("recordForm"));
  const payload = Object.fromEntries(formData.entries());

  Object.keys(payload).forEach(key => {
    if (payload[key] === "") payload[key] = null;
  });

  let result;

  if (editingRecord) {
    result = await db.from(editingTable)
      .update(payload)
      .eq("id", editingRecord.id);
  } else {
    result = await db.from(editingTable).insert(payload);
  }

  button.disabled = false;
  button.textContent = "Save Record";

  if (result.error) {
    showNotice("Could not save record: " + result.error.message, "error");
    return;
  }

  closeModal();
  await loadAll();
  showNotice(editingRecord ? "Record updated successfully." : "Record added successfully.");
}

async function deleteRecord(table, id) {
  if (!confirm("Are you sure you want to delete this record?")) return;

  const { error } = await db.from(table).delete().eq("id", id);

  if (error) {
    showNotice("Could not delete record: " + error.message, "error");
    return;
  }

  await loadAll();
  showNotice("Record deleted successfully.");
}

async function loadAttendance() {
  const className = $("attendanceClass").value;
  const date = $("attendanceDate").value;

  if (!className || !date) {
    showNotice("Please choose a class and date.", "error");
    return;
  }

  attendanceStudents = students.filter(student => student.class_name === className);

  if (!attendanceStudents.length) {
    $("attendanceList").innerHTML = "<p>No students in this class.</p>";
    $("saveAttendance").classList.add("hidden");
    return;
  }

  const ids = attendanceStudents.map(student => student.id);

  const { data, error } = await db.from("attendance_records")
    .select("*")
    .in("student_id", ids)
    .eq("attendance_date", date);

  if (error) {
    showNotice("Could not load attendance: " + error.message, "error");
    return;
  }

  const existing = {};
  (data || []).forEach(item => existing[item.student_id] = item.status);

  $("attendanceList").innerHTML = attendanceStudents.map(student => `
    <div class="attendance-row">
      <div><strong>${escapeHTML(student.full_name)}</strong><br><small>${escapeHTML(student.student_code)}</small></div>
      <select data-attendance-id="${escapeHTML(student.id)}">
        ${["Present", "Absent", "Late", "Excused"].map(status =>
          `<option ${((existing[student.id] || "Present") === status) ? "selected" : ""}>${status}</option>`
        ).join("")}
      </select>
    </div>
  `).join("");

  $("saveAttendance").classList.remove("hidden");
}

async function saveAttendance() {
  const date = $("attendanceDate").value;

  const records = [...document.querySelectorAll("[data-attendance-id]")].map(select => ({
    student_id: select.dataset.attendanceId,
    attendance_date: date,
    status: select.value
  }));

  if (!records.length) {
    showNotice("Load students before saving attendance.", "error");
    return;
  }

  const { error } = await db.from("attendance_records").upsert(records, {
    onConflict: "student_id,attendance_date"
  });

  if (error) {
    showNotice("Could not save attendance: " + error.message, "error");
    return;
  }

  await loadPresentCount();
  showNotice("Attendance saved successfully.");
}

async function loadMarks() {
  const className = $("marksClass").value;
  const subject = $("marksSubject").value;
  const year = $("marksYear").value.trim();

  if (!className || !subject || !year) {
    showNotice("Choose a class, subject and academic year.", "error");
    return;
  }

  marksStudents = students.filter(student => student.class_name === className);

  if (!marksStudents.length) {
    $("marksList").innerHTML = "<p>No students in this class.</p>";
    $("saveMarks").classList.add("hidden");
    return;
  }

  const ids = marksStudents.map(student => student.id);

  const { data, error } = await db.from("exam_marks")
    .select("*")
    .in("student_id", ids)
    .eq("subject", subject)
    .eq("academic_year", year);

  if (error) {
    showNotice("Could not load marks: " + error.message, "error");
    return;
  }

  const stage = $("marksStage").value;
  const existing = {};
  (data || []).forEach(item => existing[item.student_id] = item);

  const max = stage.includes("monthly") ? 20 : 80;

  $("marksList").innerHTML = marksStudents.map(student => {
    const mark = existing[student.id]?.[stage];
    return `
      <div class="marks-row">
        <div><strong>${escapeHTML(student.full_name)}</strong><br><small>${escapeHTML(student.student_code)}</small></div>
        <input type="number" min="0" max="${max}" step="0.5"
          placeholder="Out of ${max}" value="${mark ?? ""}"
          data-mark-id="${escapeHTML(student.id)}">
      </div>
    `;
  }).join("");

  $("saveMarks").classList.remove("hidden");
}

async function saveMarks() {
  const subject = $("marksSubject").value;
  const year = $("marksYear").value.trim();
  const stage = $("marksStage").value;
  const max = stage.includes("monthly") ? 20 : 80;

  const inputs = [...document.querySelectorAll("[data-mark-id]")];

  if (!inputs.length) {
    showNotice("Load students before saving marks.", "error");
    return;
  }

  const invalid = inputs.find(input =>
    input.value !== "" &&
    (!Number.isFinite(Number(input.value)) ||
      Number(input.value) < 0 ||
      Number(input.value) > max)
  );

  if (invalid) {
    showNotice("Marks must be between 0 and " + max + ".", "error");
    return;
  }

  for (const input of inputs) {
    if (input.value === "") continue;

    const studentId = input.dataset.markId;
    const value = Number(input.value);

    const { data: oldRecord, error: findError } = await db
      .from("exam_marks")
      .select("*")
      .eq("student_id", studentId)
      .eq("subject", subject)
      .eq("academic_year", year)
      .maybeSingle();

    if (findError) {
      showNotice("Could not check existing marks: " + findError.message, "error");
      return;
    }

    const payload = {
      student_id: studentId,
      subject,
      academic_year: year,
      [stage]: value
    };

    let result;

    if (oldRecord) {
      result = await db.from("exam_marks")
        .update(payload)
        .eq("id", oldRecord.id);
    } else {
      result = await db.from("exam_marks").insert(payload);
    }

    if (result.error) {
      showNotice("Could not save marks: " + result.error.message, "error");
      return;
    }
  }

  showNotice("Exam marks saved successfully.");
}

function setupEvents() {
  $("authForm").addEventListener("submit", login);
  $("logoutBtn").addEventListener("click", logout);
  $("recordForm").addEventListener("submit", saveRecord);

  $("addStudentBtn").addEventListener("click", () => openModal("students"));
  $("addTeacherBtn").addEventListener("click", () => openModal("teachers"));
  $("addClassBtn").addEventListener("click", () => openModal("classes"));

  $("closeModal").addEventListener("click", closeModal);
  $("cancelModal").addEventListener("click", closeModal);

  $("loadAttendance").addEventListener("click", loadAttendance);
  $("saveAttendance").addEventListener("click", saveAttendance);

  $("loadMarks").addEventListener("click", loadMarks);
  $("saveMarks").addEventListener("click", saveMarks);

  $("studentSearch").addEventListener("input", event => renderStudents(event.target.value));
  $("teacherSearch").addEventListener("input", event => renderTeachers(event.target.value));

  $("menuBtn").addEventListener("click", () => {
    $("sidebar").classList.toggle("open");
  });

  $("nav").addEventListener("click", event => {
    const button = event.target.closest("[data-page]");
    if (button) go(button.dataset.page);
  });

  document.addEventListener("click", event => {
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete]");
    const gotoButton = event.target.closest("[data-goto]");

    if (editButton) {
      const table = editButton.dataset.edit;
      const id = editButton.dataset.id;
      const list = table === "students" ? students :
        table === "teachers" ? teachers : classes;
      const record = list.find(item => String(item.id) === String(id));
      if (record) openModal(table, record);
    }

    if (deleteButton) {
      deleteRecord(deleteButton.dataset.delete, deleteButton.dataset.id);
    }

    if (gotoButton) go(gotoButton.dataset.goto);
  });

  $("recordModal").addEventListener("click", event => {
    if (event.target === $("recordModal")) closeModal();
  });
}

async function boot() {
  setupEvents();
  $("yearNow").textContent = new Date().getFullYear();

  const { data, error } = await db.auth.getSession();

  if (error || !data.session) {
    showLogin();
    return;
  }

  currentUser = data.session.user;
  await loadProfile();
}

boot();

/**
 * DOUBTDETECT AI — Main Application Controller
 * Subjects strictly limited to: Mathematics, C Programming, Computer Science.
 */

const ALLOWED_SUBJECTS = ["Mathematics", "C Programming", "Computer Science"];

const SUBJECT_META = {
  "Mathematics": {
    icon: "📐",
    cssClass: "math",
    tagline: "Calculus, Algebra, Matrices, Probability & Discrete Math"
  },
  "C Programming": {
    icon: "💻",
    cssClass: "cprog",
    tagline: "Pointers, Arrays, Functions, Structures, Memory & Control Flow"
  },
  "Computer Science": {
    icon: "🧠",
    cssClass: "cs",
    tagline: "Data Structures, Algorithms, OS, DBMS & Computer Networks"
  }
};

let activeContentSubject = "Mathematics";
let quizState = {
  active: false,
  subject: "Mathematics",
  questions: [],
  answers: {},
  currentIndex: 0,
  startTime: null,
  timerInterval: null
};

function getStudents() {
  return JSON.parse(localStorage.getItem("dd_students") || "[]");
}
function saveStudents(list) {
  localStorage.setItem("dd_students", JSON.stringify(list));
}
function getActiveStudentId() {
  return localStorage.getItem("dd_active_student") || "";
}
function setActiveStudentId(id) {
  localStorage.setItem("dd_active_student", id);
}
function getActiveStudent() {
  const id = getActiveStudentId();
  return getStudents().find(s => s.id === id) || null;
}

function getContents() {
  const raw = JSON.parse(localStorage.getItem("dd_contents") || "[]");
  return raw.filter(c => ALLOWED_SUBJECTS.includes(c.subject));
}
function saveContents(list) {
  const filtered = list.filter(c => ALLOWED_SUBJECTS.includes(c.subject));
  localStorage.setItem("dd_contents", JSON.stringify(filtered));
}

function getQuizHistory() {
  return JSON.parse(localStorage.getItem("dd_reports") || "[]");
}
function saveQuizHistory(list) {
  localStorage.setItem("dd_reports", JSON.stringify(list));
}

function navigateTo(viewName) {
  if (quizState.active && viewName !== "quiz") {
    alert("Quiz is in progress! Please submit or exit the quiz before switching pages.");
    return;
  }

  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });

  if (viewName === "dashboard") renderDashboard();
  if (viewName === "register") renderStudentsList();
  if (viewName === "subjects") renderSubjectContentManager();
  if (viewName === "quiz") refreshQuizSetupUI();
  if (viewName === "reports") renderReportsView();
}

function openSourceModal(e) {
  if (e) e.preventDefault();
  navigateTo("subjects");
}

function openAddContentForSubject(subject) {
  if (!ALLOWED_SUBJECTS.includes(subject)) return;
  activeContentSubject = subject;
  navigateTo("subjects");
}

function openAddContentForQuizSubject() {
  const sub = document.getElementById("quizSubject").value;
  openAddContentForSubject(sub);
}

function updateUserPill() {
  const student = getActiveStudent();
  const pill = document.getElementById("userStatusPill");
  const txt = document.getElementById("userStatusText");
  if (student) {
    pill.classList.add("registered");
    txt.textContent = `${student.name} (${student.roll})`;
  } else {
    pill.classList.remove("registered");
    txt.textContent = "Guest Student (Register)";
  }
}

function renderDashboard() {
  const contents = getContents();
  const students = getStudents();
  const reports = getQuizHistory();

  document.getElementById("statStudents").textContent = students.length;
  document.getElementById("statContents").textContent = contents.length;
  document.getElementById("statQuizzes").textContent = reports.length;
  const totalGaps = reports.reduce((acc, r) => acc + (r.wrongCount || 0), 0);
  document.getElementById("statGaps").textContent = totalGaps;

  const grid = document.getElementById("dashboardSubjectsGrid");
  grid.innerHTML = "";

  ALLOWED_SUBJECTS.forEach(sub => {
    const meta = SUBJECT_META[sub];
    const subContents = contents.filter(c => c.subject === sub);
    const card = document.createElement("div");
    card.className = `subject-card ${meta.cssClass}`;
    card.innerHTML = `
      <div>
        <div class="subject-icon">${meta.icon}</div>
        <h3 style="margin-top:8px;">${sub}</h3>
        <p class="subject-meta">${meta.tagline}</p>
        <div style="margin-top:12px;">
          <span class="badge">${subContents.length} Content Module(s)</span>
        </div>
      </div>
      <div class="btn-row">
        <button class="btn btn-primary btn-sm" onclick="openAddContentForSubject('${sub}')">+ Add the Content</button>
        <button class="btn btn-outline btn-sm" onclick="quickStartQuiz('${sub}')">Take Quiz</button>
      </div>
    `;
    grid.appendChild(card);
  });
}

function quickStartQuiz(subject) {
  navigateTo("quiz");
  document.getElementById("quizSubject").value = subject;
  refreshQuizSetupUI();
}

function initRegistrationForm() {
  const form = document.getElementById("studentRegForm");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const name = document.getElementById("regName").value.trim();
    const roll = document.getElementById("regRoll").value.trim();
    const semester = document.getElementById("regSemester").value;
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;

    const checkedSubjects = Array.from(
      document.querySelectorAll('input[name="regSubjects"]:checked')
    )
      .map(cb => cb.value)
      .filter(s => ALLOWED_SUBJECTS.includes(s));

    const feedback = document.getElementById("regFeedback");
    if (checkedSubjects.length === 0) {
      feedback.textContent = "Please select at least one subject from Mathematics, C Programming, or Computer Science.";
      feedback.className = "feedback-msg error";
      feedback.classList.remove("hidden");
      return;
    }

    const students = getStudents();
    const duplicate = students.find(s => s.roll.toLowerCase() === roll.toLowerCase() || s.email.toLowerCase() === email.toLowerCase());
    if (duplicate) {
      feedback.textContent = "A student with this Roll Number or Email is already registered. You can activate them from the directory.";
      feedback.className = "feedback-msg error";
      feedback.classList.remove("hidden");
      return;
    }

    const newStudent = {
      id: `stu-${Date.now()}`,
      name,
      roll,
      semester,
      email,
      passwordHash: btoa(password),
      subjects: checkedSubjects,
      createdAt: new Date().toISOString()
    };

    students.push(newStudent);
    saveStudents(students);
    setActiveStudentId(newStudent.id);
    updateUserPill();
    renderStudentsList();
    form.reset();

    document.querySelectorAll('input[name="regSubjects"]').forEach(cb => (cb.checked = true));

    feedback.textContent = `Student "${name}" (${roll}) registered and activated!`;
    feedback.className = "feedback-msg success";
    feedback.classList.remove("hidden");
  });
}

function renderStudentsList() {
  const students = getStudents();
  const activeId = getActiveStudentId();
  const container = document.getElementById("registeredStudentsList");
  document.getElementById("studentCountBadge").textContent = `${students.length} Registered`;

  if (students.length === 0) {
    container.innerHTML = `<div class="muted-text" style="padding:14px 0;">No students registered yet. Fill out the registration form to create your profile.</div>`;
    return;
  }

  container.innerHTML = "";
  students.forEach(stu => {
    const isActive = stu.id === activeId;
    const item = document.createElement("div");
    item.className = `list-item ${isActive ? "active-student" : ""}`;
    item.innerHTML = `
      <div>
        <strong>${escapeHtml(stu.name)}</strong> <span class="badge-muted">${escapeHtml(stu.roll)}</span>
        <div class="muted-text">${escapeHtml(stu.semester)} • ${escapeHtml(stu.email)}</div>
        <div style="margin-top:6px; display:flex; gap:4px; flex-wrap:wrap;">
          ${stu.subjects.map(s => `<span class="badge">${escapeHtml(s)}</span>`).join("")}
        </div>
      </div>
      <div class="btn-row">
        ${
          isActive
            ? `<span class="badge badge-success">Active</span>`
            : `<button class="btn btn-primary btn-sm" onclick="activateStudent('${stu.id}')">Activate</button>`
        }
        <button class="btn btn-danger-outline btn-sm" onclick="deleteStudent('${stu.id}')">Remove</button>
      </div>
    `;
    container.appendChild(item);
  });
}

function activateStudent(id) {
  setActiveStudentId(id);
  updateUserPill();
  renderStudentsList();
}

function deleteStudent(id) {
  const updated = getStudents().filter(s => s.id !== id);
  saveStudents(updated);
  if (getActiveStudentId() === id) {
    setActiveStudentId(updated[0] ? updated[0].id : "");
  }
  updateUserPill();
  renderStudentsList();
}

function initSubjectsAndContent() {
  document.querySelectorAll(".sub-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      activeContentSubject = tab.dataset.subject;
      renderSubjectContentManager();
    });
  });

  document.getElementById("contentSubjectSelect").addEventListener("change", e => {
    activeContentSubject = e.target.value;
    renderSubjectContentManager();
  });

  document.getElementById("contentFileInput").addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const bodyArea = document.getElementById("contentBody");
      bodyArea.value = (bodyArea.value ? bodyArea.value + "\n" : "") + ev.target.result;
      const topicInput = document.getElementById("contentTopic");
      if (!topicInput.value.trim()) {
        topicInput.value = file.name.replace(/\.[^.]+$/, "");
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("addContentForm").addEventListener("submit", e => {
    e.preventDefault();
    const subject = document.getElementById("contentSubjectSelect").value;
    const topic = document.getElementById("contentTopic").value.trim();
    const body = document.getElementById("contentBody").value.trim();
    const feedback = document.getElementById("contentFeedback");

    if (!ALLOWED_SUBJECTS.includes(subject)) {
      feedback.textContent = "Invalid subject. Only Mathematics, C Programming, and Computer Science are allowed.";
      feedback.className = "feedback-msg error";
      feedback.classList.remove("hidden");
      return;
    }

    const contents = getContents();
    contents.unshift({
      id: `cnt-${Date.now()}`,
      subject,
      topic,
      body,
      createdAt: new Date().toISOString()
    });
    saveContents(contents);

    document.getElementById("contentTopic").value = "";
    document.getElementById("contentBody").value = "";
    document.getElementById("contentFileInput").value = "";

    activeContentSubject = subject;
    renderSubjectContentManager();

    feedback.textContent = `Content "${topic}" added to ${subject}! You can now generate N quiz questions from it.`;
    feedback.className = "feedback-msg success";
    feedback.classList.remove("hidden");
  });
}

function renderSubjectContentManager() {
  document.querySelectorAll(".sub-tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.subject === activeContentSubject);
  });

  document.getElementById("contentSubjectSelect").value = activeContentSubject;
  document.getElementById("activeSubjectLabel").textContent = activeContentSubject;
  document.getElementById("listSubjectLabel").textContent = activeContentSubject;

  const list = getContents().filter(c => c.subject === activeContentSubject);
  document.getElementById("subjectContentCount").textContent = `${list.length} Topic(s)`;

  const container = document.getElementById("subjectContentList");
  if (list.length === 0) {
    container.innerHTML = `
      <div class="muted-text" style="padding:16px 0;">
        No content added for <strong>${escapeHtml(activeContentSubject)}</strong> yet.
        Use the "Add the Content" form to add notes, definitions, or rules so the quiz engine can generate N dynamic questions.
      </div>`;
    return;
  }

  container.innerHTML = "";
  list.forEach(item => {
    const div = document.createElement("div");
    div.className = "list-item";
    div.innerHTML = `
      <div style="flex:1;">
        <strong>${escapeHtml(item.topic)}</strong>
        <div class="content-preview">${escapeHtml(item.body)}</div>
      </div>
      <div class="btn-row" style="flex-shrink:0;">
        <button class="btn btn-outline btn-sm" onclick="editContentItem('${item.id}')">Edit</button>
        <button class="btn btn-danger-outline btn-sm" onclick="deleteContentItem('${item.id}')">Delete</button>
      </div>
    `;
    container.appendChild(div);
  });
}

function editContentItem(id) {
  const contents = getContents();
  const item = contents.find(c => c.id === id);
  if (!item) return;
  activeContentSubject = item.subject;
  document.getElementById("contentSubjectSelect").value = item.subject;
  document.getElementById("contentTopic").value = item.topic;
  document.getElementById("contentBody").value = item.body;
  saveContents(contents.filter(c => c.id !== id));
  renderSubjectContentManager();
}

function deleteContentItem(id) {
  saveContents(getContents().filter(c => c.id !== id));
  renderSubjectContentManager();
}

function initQuizControls() {
  document.getElementById("quizSubject").addEventListener("change", refreshQuizSetupUI);
  document.getElementById("quizTopicFilter").addEventListener("change", updateQuizSourceSummary);
}

function refreshQuizSetupUI() {
  const subject = document.getElementById("quizSubject").value;
  const subContents = getContents().filter(c => c.subject === subject);
  const topicSelect = document.getElementById("quizTopicFilter");

  topicSelect.innerHTML = `<option value="ALL">All Added Content in ${escapeHtml(subject)} (${subContents.length} modules)</option>`;
  subContents.forEach(c => {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = c.topic;
    topicSelect.appendChild(opt);
  });

  updateQuizSourceSummary();
}

function updateQuizSourceSummary() {
  const subject = document.getElementById("quizSubject").value;
  const filterVal = document.getElementById("quizTopicFilter").value;
  const subContents = getContents().filter(c => c.subject === subject);
  const selectedContents = filterVal === "ALL" ? subContents : subContents.filter(c => c.id === filterVal);

  const summary = document.getElementById("quizSourceSummary");
  if (selectedContents.length === 0) {
    summary.innerHTML = `⚠️ <strong>No content added yet for ${escapeHtml(subject)}.</strong> Click <em>"+ Add the Content to This Subject"</em> to add study material—no hardcoded questions are used.`;
  } else {
    const wordCount = selectedContents.reduce((acc, c) => acc + c.body.trim().split(/\s+/).length, 0);
    summary.innerHTML = `✅ Ready to generate <strong>N</strong> dynamic questions from <strong>${selectedContents.length}</strong> content module(s) (~${wordCount} words) in <strong>${escapeHtml(subject)}</strong>.`;
  }
}

function startDynamicQuiz(overrideSubject = null, overrideTopicNames = null, overrideCount = null) {
  const subject = overrideSubject || document.getElementById("quizSubject").value;
  const filterVal = document.getElementById("quizTopicFilter").value;
  const requestedN = overrideCount || parseInt(document.getElementById("quizQuestionCount").value, 10);
  const warn = document.getElementById("quizSetupWarning");
  warn.classList.add("hidden");

  if (!requestedN || requestedN < 1 || requestedN > 200) {
    warn.textContent = "Please enter a valid number of questions N (between 1 and 200).";
    warn.className = "feedback-msg error";
    warn.classList.remove("hidden");
    return;
  }

  let poolContents = getContents().filter(c => c.subject === subject);
  if (overrideTopicNames && overrideTopicNames.length > 0) {
    poolContents = poolContents.filter(c => overrideTopicNames.includes(c.topic));
  } else if (filterVal !== "ALL") {
    poolContents = poolContents.filter(c => c.id === filterVal);
  }

  const result = generateQuestionsFromContent(poolContents, requestedN, subject);
  if (result.error) {
    warn.textContent = `Cannot start quiz: No content found for "${subject}". Please add content first via "Subjects & Add Content".`;
    warn.className = "feedback-msg error";
    warn.classList.remove("hidden");
    return;
  }

  quizState = {
    active: true,
    subject,
    questions: result.questions,
    answers: {},
    currentIndex: 0,
    startTime: Date.now(),
    timerInterval: setInterval(updateQuizTimer, 1000)
  };

  setChatbotDisabled(true);
  setNavDisabledDuringQuiz(true);
  document.getElementById("quizLockBanner").classList.remove("hidden");
  document.getElementById("quizSetupPanel").classList.add("hidden");
  document.getElementById("quizActivePanel").classList.remove("hidden");
  document.getElementById("activeQuizSubjectBadge").textContent = subject;

  updateQuizTimer();
  renderCurrentQuestion();
}

function setNavDisabledDuringQuiz(disabled) {
  document.querySelectorAll(".nav-btn").forEach(btn => {
    if (btn.dataset.view !== "quiz") {
      btn.disabled = disabled;
    }
  });
}

function updateQuizTimer() {
  if (!quizState.active) return;
  const elapsed = Math.floor((Date.now() - quizState.startTime) / 1000);
  const mins = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const secs = String(elapsed % 60).padStart(2, "0");
  document.getElementById("quizTimerDisplay").textContent = `${mins}:${secs}`;
}

function renderCurrentQuestion() {
  const q = quizState.questions[quizState.currentIndex];
  const total = quizState.questions.length;
  const idx = quizState.currentIndex;

  document.getElementById("activeQuizProgressText").textContent = `Question ${idx + 1} of ${total}`;
  document.getElementById("quizProgressFill").style.width = `${Math.round(((idx + 1) / total) * 100)}%`;
  document.getElementById("questionMetaTag").textContent = `${q.topic} • ${q.type}`;
  document.getElementById("questionText").textContent = q.question;

  const optsContainer = document.getElementById("questionOptions");
  optsContainer.innerHTML = "";
  const letters = ["A", "B", "C", "D"];

  q.options.forEach((opt, optIdx) => {
    const btn = document.createElement("button");
    btn.className = `option-btn ${quizState.answers[idx] === optIdx ? "selected" : ""}`;
    btn.innerHTML = `<span class="option-letter">${letters[optIdx]}</span><span>${escapeHtml(opt)}</span>`;
    btn.onclick = () => {
      quizState.answers[idx] = optIdx;
      renderCurrentQuestion();
    };
    optsContainer.appendChild(btn);
  });

  const dots = document.getElementById("questionDots");
  dots.innerHTML = "";
  quizState.questions.forEach((_, dIdx) => {
    const dot = document.createElement("button");
    dot.className = "q-dot";
    if (quizState.answers[dIdx] !== undefined) dot.classList.add("answered");
    if (dIdx === idx) dot.classList.add("current");
    dot.textContent = dIdx + 1;
    dot.onclick = () => {
      quizState.currentIndex = dIdx;
      renderCurrentQuestion();
    };
    dots.appendChild(dot);
  });

  document.getElementById("prevQuestionBtn").disabled = idx === 0;
  const isLast = idx === total - 1;
  document.getElementById("nextQuestionBtn").classList.toggle("hidden", isLast);
  document.getElementById("submitQuizBtn").classList.toggle("hidden", !isLast);
}

function prevQuestion() {
  if (quizState.currentIndex > 0) {
    quizState.currentIndex--;
    renderCurrentQuestion();
  }
}

function nextQuestion() {
  if (quizState.currentIndex < quizState.questions.length - 1) {
    quizState.currentIndex++;
    renderCurrentQuestion();
  }
}

function endQuizLock() {
  clearInterval(quizState.timerInterval);
  quizState.active = false;
  setChatbotDisabled(false);
  setNavDisabledDuringQuiz(false);
  document.getElementById("quizLockBanner").classList.add("hidden");
  document.getElementById("quizActivePanel").classList.add("hidden");
  document.getElementById("quizSetupPanel").classList.remove("hidden");
}

function abortQuiz() {
  if (!confirm("Exit the quiz? Your current attempt will be discarded and the AI Chatbot will be re-enabled.")) {
    return;
  }
  endQuizLock();
}

function submitQuiz() {
  const timeTakenSec = Math.max(1, Math.floor((Date.now() - quizState.startTime) / 1000));
  const student = getActiveStudent();
  const report = analyzeQuizResponses(
    quizState.questions,
    quizState.answers,
    timeTakenSec,
    quizState.subject,
    student ? `${student.name} (${student.roll})` : "Guest Student"
  );

  const history = getQuizHistory();
  history.unshift(report);
  saveQuizHistory(history);

  endQuizLock();
  navigateTo("reports");
}

function renderReportsView() {
  const history = getQuizHistory();
  const container = document.getElementById("latestReportContainer");
  const historyTable = document.getElementById("quizHistoryTable");

  if (history.length === 0) {
    container.innerHTML = `
      <div class="card">
        <h3>No Quiz Reports Yet</h3>
        <p class="muted-text" style="margin:10px 0 16px;">
          Add content to Mathematics, C Programming, or Computer Science and complete a dynamic quiz to see your Response Analysis &amp; Learning-Gap Report.
        </p>
        <button class="btn btn-primary" onclick="navigateTo('quiz')">Go to Conduct Quiz</button>
      </div>
    `;
    historyTable.innerHTML = `<p class="muted-text">No attempts recorded.</p>`;
    return;
  }

  const latest = history[0];
  const weakTopicsJson = JSON.stringify(latest.recommendations.map(r => r.topic)).replace(/"/g, "&quot;");

  container.innerHTML = `
    <div class="grid-4" style="margin-bottom:20px;">
      <div class="stat-card">
        <div class="stat-label">Student &amp; Subject</div>
        <div style="font-weight:800; margin-top:4px;">${escapeHtml(latest.studentName)}</div>
        <div class="badge" style="margin-top:6px;">${escapeHtml(latest.subject)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Score &amp; Accuracy</div>
        <div class="stat-value">${latest.correctCount}/${latest.totalQuestions} (${latest.accuracy}%)</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Concept Gaps Found</div>
        <div class="stat-value" style="color:${latest.wrongCount > 0 ? "var(--danger)" : "var(--success)"}">${latest.wrongCount}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Time Taken</div>
        <div class="stat-value">${latest.timeTakenSec}s</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3>Topic Mastery Breakdown</h3>
        ${latest.topicBreakdown
          .map(tb => {
            const color = tb.accuracy >= 80 ? "var(--success)" : tb.accuracy >= 50 ? "var(--warning)" : "var(--danger)";
            const badgeCls = tb.accuracy >= 80 ? "badge-success" : tb.accuracy >= 50 ? "badge-warning" : "badge-danger";
            return `
              <div class="topic-bar-row">
                <div class="topic-bar-head">
                  <span>${escapeHtml(tb.topic)} (${tb.correct}/${tb.total})</span>
                  <span class="badge ${badgeCls}">${tb.accuracy}% • ${tb.status}</span>
                </div>
                <div class="topic-bar-track">
                  <div class="topic-bar-fill" style="width:${tb.accuracy}%; background:${color};"></div>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>

      <div class="card">
        <h3>Targeted Practice Recommendations</h3>
        ${
          latest.recommendations.length === 0
            ? `<p class="feedback-msg success">Excellent! No major concept gaps detected in this quiz. Try increasing N or adding deeper content modules.</p>`
            : `${latest.recommendations
                .map(
                  rec => `
                  <div class="list-item" style="flex-direction:column;">
                    <div><strong>${escapeHtml(rec.topic)}</strong> <span class="badge badge-danger">${rec.accuracy}% Accuracy</span></div>
                    <div class="muted-text">${escapeHtml(rec.advice)}</div>
                  </div>
                `
                )
                .join("")}
              <button class="btn btn-primary" style="margin-top:12px;" onclick="practiceWeakTopics('${escapeHtml(latest.subject)}', ${weakTopicsJson})">
                Generate Targeted Practice Quiz on Weak Topics
              </button>`
        }
      </div>
    </div>

    <div class="card" style="margin-top:20px;">
      <h3>Concept-Level Misunderstanding Analysis (${latest.gaps.length} Flagged)</h3>
      ${
        latest.gaps.length === 0
          ? `<p class="muted-text">Zero incorrect answers in this attempt!</p>`
          : latest.gaps
              .map(
                g => `
                <div class="gap-card">
                  <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                    <strong>Q${g.questionNumber} • ${escapeHtml(g.topic)} (Concept: ${escapeHtml(g.conceptTag)})</strong>
                    <span class="badge badge-danger">${escapeHtml(g.questionType)}</span>
                  </div>
                  <p style="font-weight:600; margin-bottom:8px;">${escapeHtml(g.questionText)}</p>
                  <div style="font-size:13.5px;">
                    <div>❌ <strong>Your Answer:</strong> ${escapeHtml(g.studentAnswer)}</div>
                    <div>✅ <strong>Expected Answer:</strong> ${escapeHtml(g.correctAnswer)}</div>
                    <div style="margin-top:6px;">💡 <strong>DoubtDetect Explanation:</strong> ${escapeHtml(g.explanation)}</div>
                  </div>
                </div>
              `
              )
              .join("")
      }
    </div>
  `;

  historyTable.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Student</th>
          <th>Subject</th>
          <th>Score</th>
          <th>Accuracy</th>
          <th>Gaps</th>
        </tr>
      </thead>
      <tbody>
        ${history
          .map(
            r => `
            <tr>
              <td>${new Date(r.timestamp).toLocaleString()}</td>
              <td>${escapeHtml(r.studentName)}</td>
              <td>${escapeHtml(r.subject)}</td>
              <td>${r.correctCount}/${r.totalQuestions}</td>
              <td><span class="badge ${r.accuracy >= 80 ? "badge-success" : "badge-warning"}">${r.accuracy}%</span></td>
              <td>${r.wrongCount}</td>
            </tr>
          `
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function practiceWeakTopics(subject, topics) {
  navigateTo("quiz");
  document.getElementById("quizSubject").value = subject;
  refreshQuizSetupUI();
  startDynamicQuiz(subject, topics, 5);
}

function clearQuizHistory() {
  if (!confirm("Clear all quiz history & learning-gap reports?")) return;
  saveQuizHistory([]);
  renderReportsView();
  renderDashboard();
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => navigateTo(btn.dataset.view));
  });

  initRegistrationForm();
  initSubjectsAndContent();
  initQuizControls();
  initChatbot();

  updateUserPill();
  renderDashboard();
  renderStudentsList();
  renderSubjectContentManager();
  refreshQuizSetupUI();
});
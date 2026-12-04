/**
 * DOUBTDETECT AI — Chatbot Tutor
 * Answers doubts across Mathematics, C Programming, and Computer Science using
 * the user's added content + built-in concept explanations.
 * STRICTLY DISABLED while a quiz is being attempted.
 */

let chatbotDisabled = false;

function setChatbotDisabled(disabled) {
  chatbotDisabled = Boolean(disabled);
  const fab = document.getElementById("chatbotToggleBtn");
  const fabIcon = document.getElementById("chatbotFabIcon");
  const fabLabel = document.getElementById("chatbotFabLabel");
  const panel = document.getElementById("chatbotPanel");
  const overlay = document.getElementById("chatbotLockedOverlay");
  const input = document.getElementById("chatbotInput");
  const sendBtn = document.getElementById("chatbotSendBtn");

  if (!fab) return;

  if (chatbotDisabled) {
    fab.classList.add("locked");
    fab.disabled = true;
    fab.title = "AI Chatbot is disabled while attempting a quiz";
    fabIcon.textContent = "🔒";
    fabLabel.textContent = "Chatbot Disabled (Quiz)";
    panel.classList.add("hidden");
    overlay.classList.remove("hidden");
    input.disabled = true;
    sendBtn.disabled = true;
  } else {
    fab.classList.remove("locked");
    fab.disabled = false;
    fab.title = "Ask DoubtDetect AI Tutor";
    fabIcon.textContent = "🤖";
    fabLabel.textContent = "DoubtDetect AI";
    overlay.classList.add("hidden");
    input.disabled = false;
    sendBtn.disabled = false;
  }
}

function toggleChatbot() {
  if (chatbotDisabled) return;
  const panel = document.getElementById("chatbotPanel");
  panel.classList.toggle("hidden");
  if (!panel.classList.contains("hidden")) {
    document.getElementById("chatbotInput").focus();
  }
}

function appendChatMessage(role, text) {
  const container = document.getElementById("chatbotMessages");
  const div = document.createElement("div");
  div.className = `chat-msg ${role}`;
  div.textContent = text;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function generateChatbotReply(query, allContents) {
  const qLower = query.toLowerCase();
  const qTokens = qLower.match(/[a-z0-9_+#]+/g) || [];
  const meaningfulTokens = qTokens.filter(t => t.length >= 2 && !["what", "is", "are", "how", "why", "the", "in", "for", "explain", "tell", "me", "about"].includes(t));

  let bestMatches = [];
  (allContents || []).forEach(item => {
    const haystack = `${item.subject} ${item.topic} ${item.body}`.toLowerCase();
    let score = 0;
    meaningfulTokens.forEach(tok => {
      if (haystack.includes(tok)) score += 2;
      if (item.topic.toLowerCase().includes(tok)) score += 3;
    });
    if (score > 0) {
      bestMatches.push({ item, score });
    }
  });

  bestMatches.sort((a, b) => b.score - a.score);

  if (bestMatches.length > 0) {
    const top = bestMatches[0].item;
    const sentences = top.body.split(/(?<=[.!?])\s+|\n+/).filter(Boolean);
    let bestSentence = sentences[0] || top.body;
    let bestSentScore = -1;

    sentences.forEach(s => {
      let sScore = 0;
      const sLower = s.toLowerCase();
      meaningfulTokens.forEach(tok => {
        if (sLower.includes(tok)) sScore++;
      });
      if (sScore > bestSentScore) {
        bestSentScore = sScore;
        bestSentence = s;
      }
    });

    return (
      `📘 Found in your added content [${top.subject} → ${top.topic}]:\n\n` +
      `"${bestSentence.trim()}"\n\n` +
      `💡 Tip: Focus on the key concept here and try generating a quiz on "${top.topic}" in the Conduct Quiz tab to verify your understanding!`
    );
  }

  if (qLower.includes("c ") || qLower.includes("pointer") || qLower.includes("malloc") || qLower.includes("printf") || qLower.includes("array") || qLower.includes("struct") || qLower.includes("loop")) {
    return (
      `💻 [C Programming Guidance]\n` +
      `I didn't find matching notes in your added content yet, so here is a quick concept check:\n` +
      `• In C Programming, pay close attention to memory addresses (&), dereferencing (*), array bounds, and loop termination conditions.\n` +
      `• Add your C Programming lecture notes under "Subjects & Add Content → C Programming" so I can answer directly from your syllabus and generate N custom quiz questions!`
    );
  }

  if (qLower.includes("math") || qLower.includes("derivative") || qLower.includes("integral") || qLower.includes("matrix") || qLower.includes("probability") || qLower.includes("equation") || qLower.includes("calculus")) {
    return (
      `📐 [Mathematics Guidance]\n` +
      `No matching added content found yet for that query.\n` +
      `• Break math doubts into: (1) Definition/Theorem, (2) Formula/Condition, (3) Step-by-step substitution.\n` +
      `• Paste your Mathematics formulas or theorems in "Subjects & Add Content → Mathematics" to unlock content-specific doubt solving and N quiz questions!`
    );
  }

  if (qLower.includes("algorithm") || qLower.includes("os") || qLower.includes("database") || qLower.includes("network") || qLower.includes("tree") || qLower.includes("stack") || qLower.includes("queue") || qLower.includes("computer")) {
    return (
      `🧠 [Computer Science Guidance]\n` +
      `No matching added content found yet for that topic.\n` +
      `• Remember to check time/space complexity, data structure invariants, or system layer responsibilities.\n` +
      `• Add your Computer Science notes in "Subjects & Add Content → Computer Science" to get exact answers from your study material!`
    );
  }

  return (
    `🤖 DoubtDetect AI Tutor covers strictly 3 subjects: Mathematics, C Programming, and Computer Science.\n\n` +
    `Currently ${(allContents || []).length} content module(s) are saved. Add notes under "Subjects & Add Content" for any of the 3 subjects, and ask me about any term, formula, or concept from them!`
  );
}

function initChatbot() {
  const form = document.getElementById("chatbotForm");
  if (!form) return;

  form.addEventListener("submit", e => {
    e.preventDefault();
    if (chatbotDisabled) return;

    const input = document.getElementById("chatbotInput");
    const text = input.value.trim();
    if (!text) return;

    appendChatMessage("user", text);
    input.value = "";

    const contents = JSON.parse(localStorage.getItem("dd_contents") || "[]");
    const reply = generateChatbotReply(text, contents);
    setTimeout(() => {
      if (!chatbotDisabled) {
        appendChatMessage("bot", reply);
      }
    }, 180);
  });
}
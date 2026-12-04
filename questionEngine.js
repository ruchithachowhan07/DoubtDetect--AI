/**
 * DOUBTDETECT AI — Dynamic N-Question Generator & Concept-Gap Analyzer
 * Strictly zero hardcoded questions: every question is synthesized dynamically
 * from the study content added by the user for Mathematics, C Programming, or Computer Science.
 */

const STOPWORDS = new Set([
  "the", "is", "are", "was", "were", "be", "been", "being", "a", "an", "and",
  "or", "but", "in", "on", "at", "to", "for", "of", "with", "by", "from", "as",
  "that", "this", "these", "those", "it", "its", "into", "about", "which", "who",
  "whom", "whose", "what", "when", "where", "why", "how", "can", "could", "will",
  "would", "shall", "should", "may", "might", "must", "has", "have", "had", "do",
  "does", "did", "not", "only", "also", "very", "such", "than", "then", "more",
  "most", "other", "some", "each", "every", "all", "any", "both", "between",
  "used", "using", "use", "called", "known", "refers", "means", "defined"
]);

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cleanText(text) {
  return (text || "").replace(/\s+/g, " ").trim();
}

function splitIntoUnits(contentItem) {
  const rawLines = (contentItem.body || "")
    .split(/\n+/)
    .map(l => l.trim())
    .filter(Boolean);

  const units = [];
  rawLines.forEach(line => {
    const sentences = line
      .split(/(?<=[.!?])\s+(?=[A-Z0-9`"'(\[])/)
      .map(s => cleanText(s))
      .filter(s => s.length >= 12);

    if (sentences.length === 0 && line.length >= 8) {
      units.push({ topic: contentItem.topic, text: cleanText(line) });
    } else {
      sentences.forEach(s => units.push({ topic: contentItem.topic, text: s }));
    }
  });

  if (units.length === 0 && cleanText(contentItem.body).length > 0) {
    units.push({ topic: contentItem.topic, text: cleanText(contentItem.body) });
  }
  return units;
}

function extractKeywords(text) {
  const tokens = [];
  const codeMatches = text.match(/`[^`]+`/g) || [];
  codeMatches.forEach(m => tokens.push(m.replace(/`/g, "").trim()));

  const wordMatches = text.match(/[A-Za-z_][A-Za-z0-9_+-]{2,}/g) || [];
  wordMatches.forEach(w => {
    const lower = w.toLowerCase();
    if (!STOPWORDS.has(lower) && w.length >= 3) {
      tokens.push(w);
    }
  });

  const seen = new Set();
  return tokens.filter(t => {
    const key = t.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function extractDefinitionPair(sentence) {
  const patterns = [
    /^(.{2,55}?)\s+(?:is defined as|is known as|refers to|means|represents|is)\s+(.{8,})$/i,
    /^(.{2,55}?)\s*[:\-–]\s+(.{8,})$/,
    /^(.{2,55}?)\s+are\s+(.{8,})$/i
  ];
  for (const regex of patterns) {
    const match = sentence.match(regex);
    if (match) {
      const term = cleanText(match[1]).replace(/^(a|an|the)\s+/i, "");
      const def = cleanText(match[2]).replace(/[.]+$/, "");
      if (term.split(" ").length <= 6 && def.length >= 8) {
        return { term, def };
      }
    }
  }
  return null;
}

function buildDistractors(correctTerm, allTerms, allSentences, mode = "term") {
  const correctLower = correctTerm.toLowerCase();
  let candidates = [];

  if (mode === "term") {
    candidates = allTerms.filter(t => t.toLowerCase() !== correctLower);
  } else {
    candidates = allSentences.filter(s => s.toLowerCase() !== correctLower);
  }

  const picked = [];
  const used = new Set([correctLower]);
  for (const item of shuffleArray(candidates)) {
    const k = item.toLowerCase();
    if (!used.has(k)) {
      used.add(k);
      picked.push(item);
    }
    if (picked.length === 3) break;
  }

  let fallbackIdx = 1;
  while (picked.length < 3) {
    if (mode === "term") {
      const variants = [
        `Non-${correctTerm}`,
        `Inverse of ${correctTerm}`,
        `Unbound ${correctTerm}`,
        `Static ${correctTerm} variant`,
        `Auxiliary concept #${fallbackIdx}`
      ];
      const v = variants[(fallbackIdx - 1) % variants.length];
      if (!used.has(v.toLowerCase())) {
        used.add(v.toLowerCase());
        picked.push(v);
      }
    } else {
      const alt = `Statement does not apply to ${correctTerm.slice(0, 28)}... (Variant ${fallbackIdx})`;
      if (!used.has(alt.toLowerCase())) {
        used.add(alt.toLowerCase());
        picked.push(alt);
      }
    }
    fallbackIdx++;
  }

  return picked;
}

function mutateSentenceFalse(sentence, allTerms) {
  const keywords = extractKeywords(sentence);
  if (keywords.length === 0) return null;
  const target = keywords[Math.floor(Math.random() * keywords.length)];
  const replacementPool = allTerms.filter(t => t.toLowerCase() !== target.toLowerCase());

  let mutated;
  if (replacementPool.length > 0) {
    const rep = replacementPool[Math.floor(Math.random() * replacementPool.length)];
    mutated = sentence.replace(new RegExp(`\\b${escapeRegExp(target)}\\b`), rep);
  }
  if (!mutated || mutated === sentence) {
    if (/\bis\b/i.test(sentence)) {
      mutated = sentence.replace(/\bis\b/i, "is never");
    } else if (/\bare\b/i.test(sentence)) {
      mutated = sentence.replace(/\bare\b/i, "are never");
    } else if (/\bcan\b/i.test(sentence)) {
      mutated = sentence.replace(/\bcan\b/i, "cannot");
    } else {
      mutated = `Incorrectly stated: ${sentence} (always undefined)`;
    }
  }
  return mutated;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function makeChoicePayload(correctAnswer, distractors) {
  const options = shuffleArray([correctAnswer, ...distractors.slice(0, 3)]);
  const correctIndex = options.indexOf(correctAnswer);
  return { options, correctIndex, correctAnswer };
}

function generateQuestionsFromContent(contentItems, requestedCount, subject) {
  if (!contentItems || contentItems.length === 0) {
    return { error: "NO_CONTENT", questions: [] };
  }

  const units = [];
  contentItems.forEach(item => {
    units.push(...splitIntoUnits(item));
  });

  if (units.length === 0) {
    return { error: "EMPTY_CONTENT", questions: [] };
  }

  const allTerms = [];
  const allDefs = [];
  const allSentences = units.map(u => u.text);

  units.forEach(u => {
    const defPair = extractDefinitionPair(u.text);
    if (defPair) {
      allTerms.push(defPair.term);
      allDefs.push(defPair.def);
    }
    extractKeywords(u.text).forEach(k => allTerms.push(k));
  });

  const uniqueTerms = Array.from(new Set(allTerms));
  const candidates = [];

  units.forEach((unit, idx) => {
    const defPair = extractDefinitionPair(unit.text);
    const kws = extractKeywords(unit.text);

    if (defPair) {
      const distractors = buildDistractors(defPair.term, uniqueTerms, allDefs, "term");
      const choice = makeChoicePayload(defPair.term, distractors);
      candidates.push({
        id: `q-def-${idx}`,
        subject,
        topic: unit.topic,
        type: "Concept Identification",
        question: `In "${unit.topic}", which concept is described as: "${defPair.def}"?`,
        ...choice,
        sourceSnippet: unit.text,
        conceptTag: defPair.term,
        explanation: `According to your added content under "${unit.topic}": "${unit.text}". Therefore, the concept is "${defPair.term}".`
      });

      const defDistractors = buildDistractors(defPair.def, uniqueTerms, allDefs, "def");
      const defChoice = makeChoicePayload(defPair.def, defDistractors);
      candidates.push({
        id: `q-exp-${idx}`,
        subject,
        topic: unit.topic,
        type: "Conceptual Meaning",
        question: `Based on your "${unit.topic}" notes, what accurately describes "${defPair.term}"?`,
        ...defChoice,
        sourceSnippet: unit.text,
        conceptTag: defPair.term,
        explanation: `Your content defines "${defPair.term}" directly as: "${defPair.def}".`
      });
    }

    const clozeKeywords = kws.slice(0, 3);
    clozeKeywords.forEach((kw, kIdx) => {
      const masked = unit.text.replace(new RegExp(`\\b${escapeRegExp(kw)}\\b`), "________");
      if (masked !== unit.text) {
        const distractors = buildDistractors(kw, uniqueTerms, allSentences, "term");
        const choice = makeChoicePayload(kw, distractors);
        candidates.push({
          id: `q-cloze-${idx}-${kIdx}`,
          subject,
          topic: unit.topic,
          type: "Content Fill-in-Concept",
          question: `Complete the statement from "${unit.topic}":\n"${masked}"`,
          ...choice,
          sourceSnippet: unit.text,
          conceptTag: kw,
          explanation: `The missing term in your "${unit.topic}" content is "${kw}". Full statement: "${unit.text}".`
        });
      }
    });

    const falseStatements = [];
    for (let f = 0; f < 4 && falseStatements.length < 3; f++) {
      const mutated = mutateSentenceFalse(unit.text, uniqueTerms);
      if (mutated && mutated !== unit.text && !falseStatements.includes(mutated)) {
        falseStatements.push(mutated);
      }
    }
    while (falseStatements.length < 3) {
      falseStatements.push(`"${unit.topic}" states the exact opposite of: ${unit.text.slice(0, 45)}... (${falseStatements.length + 1})`);
    }
    const trueChoice = makeChoicePayload(unit.text, falseStatements);
    candidates.push({
      id: `q-verify-${idx}`,
      subject,
      topic: unit.topic,
      type: "Statement Verification",
      question: `Which of the following statements is TRUE according to your added content on "${unit.topic}"?`,
      ...trueChoice,
      sourceSnippet: unit.text,
      conceptTag: kws[0] || unit.topic,
      explanation: `Only "${unit.text}" matches the exact content added for "${unit.topic}".`
    });
  });

  const finalQuestions = [];
  const shuffledPool = shuffleArray(candidates);

  for (let i = 0; i < requestedCount; i++) {
    if (i < shuffledPool.length) {
      finalQuestions.push({ ...shuffledPool[i], qNumber: i + 1 });
    } else {
      const unit = units[i % units.length];
      const kws = extractKeywords(unit.text);
      const kw = kws[(i + 1) % Math.max(1, kws.length)] || unit.topic;
      const falseStatement = mutateSentenceFalse(unit.text, uniqueTerms) || `Incorrect claim about ${kw}`;
      const trueDistractors = units
        .filter(u => u.text !== unit.text)
        .map(u => u.text)
        .slice(0, 3);
      while (trueDistractors.length < 3) {
        trueDistractors.push(`Valid principle from ${unit.topic}: "${unit.text.slice(0, 50)}..." (alt ${trueDistractors.length + 1})`);
      }

      const choice = makeChoicePayload(falseStatement, trueDistractors);
      finalQuestions.push({
        id: `q-ext-${i}`,
        qNumber: i + 1,
        subject,
        topic: unit.topic,
        type: "Misconception Detection",
        question: `Spot the INCORRECT / altered statement regarding "${unit.topic}" (Concept: ${kw}):`,
        ...choice,
        sourceSnippet: unit.text,
        conceptTag: kw,
        explanation: `The altered statement is "${falseStatement}". Your actual added content states: "${unit.text}".`
      });
    }
  }

  return { error: null, questions: finalQuestions };
}

function analyzeQuizResponses(questions, answersMap, timeTakenSec, subject, studentName) {
  let correctCount = 0;
  const topicStats = {};
  const gaps = [];

  questions.forEach((q, idx) => {
    const selectedIdx = answersMap[idx];
    const isCorrect = selectedIdx === q.correctIndex;
    if (isCorrect) correctCount++;

    if (!topicStats[q.topic]) {
      topicStats[q.topic] = { topic: q.topic, total: 0, correct: 0, wrongConcepts: [] };
    }
    topicStats[q.topic].total++;

    if (isCorrect) {
      topicStats[q.topic].correct++;
    } else {
      topicStats[q.topic].wrongConcepts.push(q.conceptTag);
      gaps.push({
        questionNumber: idx + 1,
        topic: q.topic,
        conceptTag: q.conceptTag,
        questionType: q.type,
        questionText: q.question,
        studentAnswer: selectedIdx !== undefined && selectedIdx !== null ? q.options[selectedIdx] : "Not Answered",
        correctAnswer: q.correctAnswer,
        sourceSnippet: q.sourceSnippet,
        explanation: q.explanation
      });
    }
  });

  const total = questions.length;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const topicBreakdown = Object.values(topicStats).map(t => {
    const pct = Math.round((t.correct / t.total) * 100);
    let status = "Mastered";
    if (pct < 50) status = "Needs Urgent Review";
    else if (pct < 80) status = "Partial Understanding";
    return {
      ...t,
      accuracy: pct,
      status,
      uniqueWrongConcepts: Array.from(new Set(t.wrongConcepts))
    };
  });

  const weakTopics = topicBreakdown.filter(t => t.accuracy < 80);

  return {
    id: `rep-${Date.now()}`,
    timestamp: new Date().toISOString(),
    studentName: studentName || "Guest Student",
    subject,
    totalQuestions: total,
    correctCount,
    wrongCount: total - correctCount,
    accuracy,
    timeTakenSec,
    topicBreakdown,
    gaps,
    recommendations: weakTopics.map(wt => ({
      topic: wt.topic,
      accuracy: wt.accuracy,
      conceptsToReview: wt.uniqueWrongConcepts,
      advice: `Revisit your added content in "${wt.topic}" focusing on: ${wt.uniqueWrongConcepts.join(", ") || wt.topic}. Attempt a targeted practice quiz on this topic.`
    }))
  };
}
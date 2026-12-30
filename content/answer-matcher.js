
/*
 * FormMate AI v0.6.0
 * Context-aware matching + local question learning
 */

(() => {
  "use strict";

  const PROFILE_KEY = "formMateStudentProfile";
  const LEARNED_KEY = "formMateLearnedAnswers";

  const normalize = value =>
    String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  function storageGet(keys) {
    return new Promise(resolve => {
      chrome.storage.local.get(keys, result => {
        resolve(result || {});
      });
    });
  }

  function storageSet(data) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.set(data, () => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
          return;
        }
        resolve();
      });
    });
  }

  async function getProfile() {
    const data = await storageGet([PROFILE_KEY]);
    return data[PROFILE_KEY] || {};
  }

  async function getLearnedAnswers() {
    const data = await storageGet([LEARNED_KEY]);
    return Array.isArray(data[LEARNED_KEY])
      ? data[LEARNED_KEY]
      : [];
  }

  function getContext(question) {
    const q = normalize(question);

    if (/\b(tpo|training placement officer|placement officer)\b/.test(q))
      return "tpo";

    if (/\b(parent|father|mother|guardian)\b/.test(q))
      return "parent";

    if (/\b(student|candidate|applicant|your)\b/.test(q))
      return "student";

    return "general";
  }

  function isDateQuestion(question) {
    return /\b(date of birth|birth date|birthdate|dob)\b/
      .test(normalize(question));
  }

  const FIXED_FIELDS = {
    fullName: [
      "student name", "student full name",
      "candidate name", "applicant name",
      "your full name", "full name", "your name"
    ],
    rollNumber: ["roll number", "roll no", "seat number"],
    prn: ["prn number", "prn", "registration number"],
    college: ["college name", "institute name", "institution name"],
    university: ["university name", "university"],
    department: ["department", "branch", "stream"],
    course: ["course name", "degree", "program"],
    year: ["academic year", "year of study", "current year"],
    semester: ["semester"],
    division: ["division"],
    admissionYear: ["admission year", "year of admission"],
    email: ["student email", "your email", "email address", "email id", "email"],
    phone: [
      "student mobile number", "student phone number",
      "your mobile number", "your contact number",
      "mobile number", "phone number", "contact number"
    ]
  };

  function getPrimary(records) {
    if (!Array.isArray(records)) return "";

    const primary = records.find(item =>
      typeof item === "object" && item?.isPrimary
    );

    return primary?.value ||
      records[0]?.value ||
      records[0] ||
      "";
  }

  function getOptions(records) {
    if (!Array.isArray(records)) return [];

    return records.map(item =>
      typeof item === "string" ? item : item?.value || ""
    ).filter(Boolean);
  }

  function findCustomField(question, profile) {
    const q = normalize(question);
    const context = getContext(question);
    const fields = Array.isArray(profile.customFields)
      ? profile.customFields : [];

    // Exact or contained field-name match
    for (const field of fields) {
      const name = normalize(field.name);
      if (name && (q === name || q.includes(name))) {
        return field;
      }
    }

    // Date aliases
    if (isDateQuestion(question)) {
      const dob = fields.find(field =>
        ["dob", "date of birth", "birth date", "birthdate"]
          .includes(normalize(field.name))
      );
      if (dob) return dob;
    }

    // Avoid using student fields for TPO or parent questions
    for (const field of fields) {
      const name = normalize(field.name);
      if (!name) continue;

      const words = name.split(" ");
      const matches = words.some(word =>
        word.length > 2 && q.includes(word)
      );

      if (!matches) continue;

      if (context === "tpo" &&
        !/\b(tpo|officer|placement)\b/.test(name)) continue;

      if (context === "parent" &&
        !/\b(parent|father|mother|guardian)\b/.test(name)) continue;

      return field;
    }

    return null;
  }

  function findFixedField(question) {
    const q = normalize(question);
    const context = getContext(question);

    if (context === "tpo" || context === "parent") return null;
    if (isDateQuestion(question)) return null;

    let best = null;
    let bestLength = 0;

    for (const [field, aliases] of Object.entries(FIXED_FIELDS)) {
      for (const alias of aliases) {
        const key = normalize(alias);

        if (q.includes(key) && key.length > bestLength) {
          best = field;
          bestLength = key.length;
        }
      }
    }

    return best;
  }

  // Similarity based on words shared by question and saved question
  function similarity(a, b) {
    const first = new Set(normalize(a).split(" ").filter(x => x.length > 2));
    const second = new Set(normalize(b).split(" ").filter(x => x.length > 2));

    if (!first.size || !second.size) return 0;

    const intersection = [...first].filter(word => second.has(word)).length;
    const union = new Set([...first, ...second]).size;

    return intersection / union;
  }

  async function findLearnedAnswer(question) {
    const learned = await getLearnedAnswers();

    let best = null;
    let bestScore = 0;

    for (const item of learned) {
      const score = similarity(question, item.question);

      if (score > bestScore) {
        best = item;
        bestScore = score;
      }
    }

    // Require a strong enough match to avoid unrelated answers
    if (best && bestScore >= 0.65) {
      return {
        ...best,
        confidence: bestScore
      };
    }

    return null;
  }

  // Save only after the user explicitly confirms
  async function saveLearnedAnswer(question, answer) {
    const cleanQuestion = String(question || "").trim();
    const cleanAnswer = String(answer || "").trim();

    if (!cleanQuestion || !cleanAnswer) {
      throw new Error("Question and answer are required.");
    }

    const learned = await getLearnedAnswers();
    const normalizedQuestion = normalize(cleanQuestion);

    const existingIndex = learned.findIndex(item =>
      normalize(item.question) === normalizedQuestion
    );

    const record = {
      id: "learned_" + Date.now(),
      question: cleanQuestion,
      answer: cleanAnswer,
      updatedAt: new Date().toISOString()
    };

    if (existingIndex >= 0) {
      learned[existingIndex] = record;
    } else {
      learned.push(record);
    }

    await storageSet({
      [LEARNED_KEY]: learned
    });

    return record;
  }

  async function getAnswer(question) {
    const text = typeof question === "string"
      ? question
      : question?.text || question?.question || "";

    const profile = await getProfile();

    // 1. Custom profile fields
    const custom = findCustomField(text, profile);

    if (custom) {
      const answer = Array.isArray(custom.values)
        ? custom.values[0] || ""
        : "";

      if (answer) {
        return {
          question: text,
          field: custom.name,
          fieldType: custom.type || "text",
          answer,
          options: custom.values || [],
          status: "matched",
          source: "profile"
        };
      }
    }

    // 2. Fixed profile fields
    const field = findFixedField(text);

    if (field) {
      let answer = "";
      let options = [];

      if (field === "email") {
        answer = getPrimary(profile.emails);
        options = getOptions(profile.emails);
      } else if (field === "phone") {
        answer = getPrimary(profile.phones);
        options = getOptions(profile.phones);
      } else {
        answer = profile[field] == null
          ? ""
          : String(profile[field]);
      }

      if (answer) {
        return {
          question: text,
          field,
          fieldType: "text",
          answer,
          options,
          status: "matched",
          source: "profile"
        };
      }
    }

    // 3. Previously learned answers
    const learned = await findLearnedAnswer(text);

    if (learned) {
      return {
        question: text,
        field: "learned",
        fieldType: "text",
        answer: learned.answer,
        options: [],
        status: "matched",
        source: "learned",
        confidence: learned.confidence
      };
    }

    // 4. No reliable answer
    return {
      question: text,
      field: null,
      fieldType: "text",
      answer: "",
      options: [],
      status: "unmatched",
      source: "manual"
    };
  }

  window.FormMateMatcher = {
    normalizeText: normalize,
    getSavedProfile: getProfile,
    getAnswer,
    saveLearnedAnswer,
    getLearnedAnswers,
    findLearnedAnswer
  };

  console.log("[FormMate AI] Intelligent Learning Loaded");

})();

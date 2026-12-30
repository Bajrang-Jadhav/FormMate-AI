
// ============================================================
// FormMate AI v0.6.0
// Review-first Google Forms Autofill + Intelligent Learning
// Never submits a form automatically.
// ============================================================

(() => {
  "use strict";

  if (document.getElementById("formmate-ai-host")) return;

  // ----------------------------------------------------------
  // 1. Create the FormMate AI Shadow DOM panel
  // ----------------------------------------------------------

  const host = document.createElement("div");
  host.id = "formmate-ai-host";

  const shadow = host.attachShadow({ mode: "open" });

  shadow.innerHTML = `
    <style>
      * {
        box-sizing: border-box;
        font-family: Arial, sans-serif;
      }

      .panel {
        position: fixed;
        right: 20px;
        bottom: 20px;
        width: 390px;
        max-height: 84vh;
        background: #ffffff;
        color: #17233d;
        border: 1px solid #e3e8f0;
        border-radius: 16px;
        box-shadow: 0 12px 40px rgba(20, 35, 65, 0.20);
        z-index: 999999;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      .header {
        background: linear-gradient(120deg, #244b91, #6047c7);
        color: white;
        padding: 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .brand {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .brand-icon {
        width: 36px;
        height: 36px;
        border-radius: 11px;
        background: rgba(255,255,255,0.18);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 21px;
        font-weight: bold;
      }

      .brand-name {
        font-size: 16px;
        font-weight: bold;
      }

      .brand-subtitle {
        font-size: 10px;
        opacity: 0.8;
        margin-top: 3px;
      }

      .close {
        background: transparent;
        border: 0;
        color: white;
        font-size: 25px;
        cursor: pointer;
      }

      .content {
        padding: 14px;
        overflow-y: auto;
      }

      .summary {
        font-size: 12px;
        color: #64748b;
        margin-bottom: 13px;
      }

      .question-card {
        border: 1px solid #e3e8f0;
        border-radius: 12px;
        padding: 13px;
        margin-bottom: 12px;
        background: #ffffff;
      }

      .question {
        font-size: 13px;
        font-weight: bold;
        line-height: 1.5;
        margin-bottom: 11px;
        color: #17233d;
      }

      .field-label {
        font-size: 11px;
        color: #64748b;
        display: block;
        margin: 8px 0 5px;
        font-weight: 600;
      }

      .answer {
        width: 100%;
        padding: 10px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 13px;
        background: #ffffff;
        color: #17233d;
        outline: none;
      }

      .answer:focus {
        border-color: #526bd3;
        box-shadow: 0 0 0 3px rgba(82,107,211,0.12);
      }

      .status {
        font-size: 11px;
        margin-top: 9px;
        line-height: 1.5;
      }

      .matched {
        color: #16834a;
      }

      .unmatched {
        color: #a66a00;
      }

      .empty {
        color: #bd3d32;
      }

      .learned {
        color: #6246c7;
      }

      .save-answer {
        width: 100%;
        padding: 9px;
        margin-top: 9px;
        border: 0;
        border-radius: 8px;
        background: #eeeaff;
        color: #5638b5;
        font-size: 12px;
        font-weight: bold;
        cursor: pointer;
      }

      .save-answer:hover {
        background: #e1d9ff;
      }

      .save-answer:disabled {
        opacity: 0.65;
        cursor: not-allowed;
      }

      .actions {
        display: flex;
        gap: 9px;
        margin-top: 14px;
      }

      .actions button {
        flex: 1;
        padding: 12px 8px;
        border: 0;
        border-radius: 9px;
        cursor: pointer;
        font-weight: bold;
        font-size: 12px;
      }

      .scan {
        background: #edf1f8;
        color: #244b91;
      }

      .fill {
        background: #244b91;
        color: white;
      }

      .actions button:hover {
        opacity: 0.88;
      }

      .notice {
        font-size: 10px;
        color: #64748b;
        margin-top: 13px;
        line-height: 1.6;
        padding: 10px;
        border-radius: 8px;
        background: #f5f7fb;
      }

      .message {
        font-size: 12px;
        margin-top: 11px;
        color: #244b91;
        line-height: 1.5;
      }

      .empty-list {
        font-size: 12px;
        color: #64748b;
        padding: 14px;
        text-align: center;
      }
    </style>

    <div class="panel">

      <div class="header">
        <div class="brand">
          <div class="brand-icon">F</div>
          <div>
            <div class="brand-name">FormMate AI</div>
            <div class="brand-subtitle">
              Smart Form Assistant
            </div>
          </div>
        </div>

        <button type="button" class="close" title="Close" aria-label="Close FormMate AI">×</button>
      </div>

      <div class="content">

        <div class="summary">
          Detecting questions and preparing answers...
        </div>

        <div class="question-list"></div>

        <div class="actions">
          <button class="scan">Start Scanning</button>
          <button class="fill">Fill Form</button>
        </div>

        <div class="message"></div>

        <div class="notice">
          Review every suggested answer before filling.
          FormMate AI never submits your form automatically.
          Radio, checkbox and dropdown questions are left
          for manual selection.
        </div>

      </div>
    </div>
  `;

  document.documentElement.appendChild(host);

  // ----------------------------------------------------------
  // 2. Panel elements and state
  // ----------------------------------------------------------

  const summary = shadow.querySelector(".summary");
  const questionList = shadow.querySelector(".question-list");
  const message = shadow.querySelector(".message");

  let answerItems = [];

  // shadow.querySelector(".close").addEventListener("click", () => {
  //   host.remove();
  // });

  // Close FormMate AI panel
  const closeButton = shadow.querySelector(".close");

  closeButton.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
  }, true);

  closeButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();

    console.log("[FormMate AI] Panel closed.");

    host.remove();
  }, true);

  shadow.querySelector(".scan").addEventListener(
    "click",
    scanAndMatch
  );

  shadow.querySelector(".fill").addEventListener(
    "click",
    fillForm
  );

  const getQuestionText = item =>
    item.text || item.question || "";

  // ----------------------------------------------------------
  // 3. Date formatting
  // ----------------------------------------------------------

  function normalizeDateForInput(value) {
    const text = String(value || "").trim();

    if (!text) return "";

    let year;
    let month;
    let day;

    let match = text.match(
      /^(\d{4})-(\d{1,2})-(\d{1,2})$/
    );

    if (match) {
      year = Number(match[1]);
      month = Number(match[2]);
      day = Number(match[3]);
    } else {
      match = text.match(
        /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/
      );

      if (!match) return "";

      day = Number(match[1]);
      month = Number(match[2]);
      year = Number(match[3]);
    }

    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return "";
    }

    return (
      String(year).padStart(4, "0") + "-" +
      String(month).padStart(2, "0") + "-" +
      String(day).padStart(2, "0")
    );
  }

  // ----------------------------------------------------------
  // 4. Save manually entered answers
  // ----------------------------------------------------------

  async function saveManualAnswer(question, answer, button, item, input, status) {
    const cleanAnswer = String(answer || "").trim();

    if (!cleanAnswer) {
      message.textContent = "Please enter an answer before saving.";
      return;
    }

    if (!window.FormMateMatcher?.saveLearnedAnswer) {
      message.textContent =
        "Learning feature unavailable. Check answer-matcher.js.";
      return;
    }

    button.disabled = true;
    button.textContent = "Saving...";

    try {
      await window.FormMateMatcher.saveLearnedAnswer(
        question,
        cleanAnswer
      );

      // Update current question
      item.answer = cleanAnswer;
      item.status = "matched";
      item.source = "learned";

      // Update status on screen
      status.className = "status learned";
      status.textContent = "Learned answer saved successfully.";

      // Change button state
      button.textContent = "Saved ✓";

      // Update current input value
      input.value = cleanAnswer;

      message.textContent =
        "Answer saved. FormMate AI can reuse it for similar questions.";

      console.log(
        "[FormMate AI] Learned answer saved:",
        question
      );

    } catch (error) {
      console.error(
        "[FormMate AI] Unable to save answer:",
        error
      );

      button.disabled = false;
      button.textContent = "Save & Use Answer";

      message.textContent =
        error.message || "Unable to save this answer.";
    }
  }

  // ----------------------------------------------------------
  // 5. Create answer card
  // ----------------------------------------------------------

  function createAnswerCard(item, index) {
    const card = document.createElement("div");
    card.className = "question-card";

    const question = document.createElement("div");
    question.className = "question";
    question.textContent =
      `${index + 1}. ${item.question}`;

    card.append(question);

    const label = document.createElement("label");
    label.className = "field-label";

    label.textContent = item.field
      ? `Suggested answer (${item.field})`
      : "Your answer";

    card.append(label);

    // Multiple saved options
    if (item.options?.length > 1) {
      const select = document.createElement("select");
      select.className = "answer";

      item.options.forEach(value => {
        const option = document.createElement("option");

        option.value = value;
        option.textContent = value;
        option.selected = value === item.answer;

        select.append(option);
      });

      select.addEventListener("change", () => {
        answerItems[index].answer = select.value;

        const input = card.querySelector(".manual-answer");

        if (input) {
          input.value = select.value;
        }
      });

      card.append(select);
    }

    // Answer input
    const input = document.createElement("input");

    input.className = "answer manual-answer";

    input.type =
      item.fieldType === "date" ? "date" :
        item.fieldType === "email" ? "email" :
          item.fieldType === "phone" ? "tel" :
            item.fieldType === "number" ? "number" :
              "text";

    input.value =
      item.fieldType === "date"
        ? normalizeDateForInput(item.answer)
        : (item.answer || "");

    input.placeholder = item.status === "unmatched"
      ? "Enter your answer manually"
      : "Edit suggested answer if required";

    input.addEventListener("input", () => {
      answerItems[index].answer = input.value;
    });

    card.append(input);

    // Status message
    const status = document.createElement("div");
    status.className = `status ${item.status}`;

    if (item.source === "learned") {
      status.className = "status learned";
      status.textContent = "Previously learned answer.";
    } else if (item.status === "matched") {
      status.textContent =
        `Matched profile field: ${item.field || "Saved answer"}`;
    } else if (item.status === "empty") {
      status.textContent =
        `Field found, but no saved value: ${item.field}`;
    } else {
      status.textContent =
        "No reliable profile match. Please enter the answer manually.";
    }

    card.append(status);

    // Save button for unmatched questions
    if (
      item.status === "unmatched" ||
      item.source === "learned"
    ) {
      const saveButton = document.createElement("button");

      saveButton.className = "save-answer";

      saveButton.textContent =
        item.source === "learned"
          ? "Update Learned Answer"
          : "Save & Use Answer";

      if (item.source === "learned") {
        saveButton.textContent = "Update Learned Answer";
      }

      saveButton.addEventListener("click", () => {
        saveManualAnswer(
          item.question,
          input.value,
          saveButton,
          item,
          input,
          status
        );
      });

      card.append(saveButton);
    }

    return card;
  }

  // ----------------------------------------------------------
  // 6. Scan and match questions
  // ----------------------------------------------------------

  async function scanAndMatch() {
    questionList.replaceChildren();
    message.textContent = "";

    summary.textContent = "Scanning Google Form...";

    if (!window.FormMateDetector?.detectQuestions) {
      summary.textContent =
        "Question detector is not available.";
      return;
    }

    if (!window.FormMateMatcher?.getAnswer) {
      summary.textContent =
        "Answer matcher is not available.";
      return;
    }

    try {
      const questions =
        window.FormMateDetector.detectQuestions();

      answerItems = [];

      for (const question of questions) {
        const text = getQuestionText(question);

        const result =
          await window.FormMateMatcher.getAnswer(text);

        answerItems.push({
          question: text,
          field: result.field,
          fieldType: result.fieldType || "text",
          answer: result.answer || "",
          options: result.options || [],
          status: result.status || "unmatched",
          source: result.source || "manual",
          element: question.element,
          controls: question.controls || [],
          container: question.container,
          type: question.type
        });
      }

      const matchedCount = answerItems.filter(
        item => item.status === "matched"
      ).length;

      const unmatchedCount =
        answerItems.length - matchedCount;

      summary.textContent =
        `${answerItems.length} questions detected · ` +
        `${matchedCount} matched · ${unmatchedCount} need review`;

      if (!answerItems.length) {
        questionList.innerHTML =
          '<div class="empty-list">No supported questions detected. Try Scan Again.</div>';
        return;
      }

      answerItems.forEach((item, index) => {
        questionList.append(
          createAnswerCard(item, index)
        );
      });

    } catch (error) {
      console.error(
        "[FormMate AI] Scan error:",
        error
      );

      summary.textContent =
        "Unable to prepare answers.";

      message.textContent =
        error.message || "Unexpected error.";
    }
  }

  // ----------------------------------------------------------
  // 7. Find target Google Forms field
  // ----------------------------------------------------------

  function getTargetElement(item) {
    const controls = item.controls || [];

    let target = controls.find(el =>
      el?.isConnected &&
      ["input", "textarea", "select"].includes(
        el.tagName?.toLowerCase()
      )
    );

    if (!target && item.container) {
      target = item.container.querySelector(
        "input:not([type='hidden']), textarea, select"
      );
    }

    return target || null;
  }

  // ----------------------------------------------------------
  // 8. Fill a field safely
  // ----------------------------------------------------------

  function setFieldValue(element, value) {
    const proto =
      element.tagName === "TEXTAREA"
        ? HTMLTextAreaElement.prototype
        : element.tagName === "SELECT"
          ? HTMLSelectElement.prototype
          : HTMLInputElement.prototype;

    const setter =
      Object.getOwnPropertyDescriptor(proto, "value")?.set;

    if (setter) {
      setter.call(element, value);
    } else {
      element.value = value;
    }

    element.dispatchEvent(
      new Event("input", { bubbles: true })
    );

    element.dispatchEvent(
      new Event("change", { bubbles: true })
    );
  }

  // ----------------------------------------------------------
  // 9. Fill Form
  // ----------------------------------------------------------

  function fillForm() {
    let filled = 0;
    let skipped = 0;

    answerItems.forEach(item => {
      let answer = String(item.answer || "").trim();

      if (!answer) {
        skipped++;
        return;
      }

      const target = getTargetElement(item);

      if (
        !target ||
        target.disabled ||
        target.readOnly
      ) {
        skipped++;
        return;
      }

      const type = String(
        target.type || ""
      ).toLowerCase();

      // Date fields need YYYY-MM-DD
      if (
        type === "date" ||
        item.fieldType === "date" ||
        item.type === "date"
      ) {
        answer = normalizeDateForInput(answer);

        if (!answer) {
          skipped++;

          console.warn(
            "[FormMate AI] Invalid date:",
            item.answer
          );

          return;
        }
      }

      // Never guess choice-based answers
      if (
        type === "radio" ||
        type === "checkbox" ||
        target.tagName === "SELECT" ||
        item.type === "multiple_choice" ||
        item.type === "checkboxes" ||
        item.type === "dropdown"
      ) {
        skipped++;
        return;
      }

      setFieldValue(target, answer);

      filled++;
    });

    message.textContent =
      `Filled ${filled} field(s). Skipped ${skipped} field(s). ` +
      "Review all answers and submit manually when ready.";

    console.log(
      "[FormMate AI] Autofill:",
      { filled, skipped }
    );
  }

  // ----------------------------------------------------------
  // 10. Button events
  // ----------------------------------------------------------

  shadow
    .querySelector(".scan")
    .addEventListener("click", scanAndMatch);

  shadow
    .querySelector(".fill")
    .addEventListener("click", fillForm);

  // // Initial scan
  // scanAndMatch();

})();

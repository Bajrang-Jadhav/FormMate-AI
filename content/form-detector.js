
(() => {
  "use strict";

  // FormMate AI Universal Form Detector
  // Google Forms + standard HTML + SAP UI5 forms.
  // Choice controls are detected but never automatically selected.

  const EXTENSION_HOST_ID = "formmate-ai-host";

  const NATIVE_SELECTOR = [
    "input:not([type='hidden']):not([type='submit']):not([type='button']):not([type='reset']):not([type='image']):not([type='file']):not([type='password'])",
    "textarea",
    "select"
  ].join(",");

  const clean = value =>
    String(value || "").replace(/\s+/g, " ").trim();

  function isInsideExtension(element) {
    return Boolean(element?.closest?.(`#${EXTENSION_HOST_ID}`));
  }

  function isVisible(element) {
    if (!element || !element.isConnected || isInsideExtension(element)) {
      return false;
    }

    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();

    return style.display !== "none" &&
      style.visibility !== "hidden" &&
      rect.width > 0 &&
      rect.height > 0;
  }

  function isUsableControl(element) {
    if (!isVisible(element)) return false;

    return !element.disabled &&
      !element.readOnly &&
      element.getAttribute("aria-hidden") !== "true";
  }

  // --------------------------------------------------
  // Label extraction
  // --------------------------------------------------

  function textFromLabelledBy(element) {
    const ids = clean(element.getAttribute("aria-labelledby"));
    if (!ids) return "";

    return ids.split(/\s+/)
      .map(id => document.getElementById(id))
      .filter(Boolean)
      .map(node => clean(node.innerText || node.textContent))
      .filter(Boolean)
      .join(" ");
  }

  function getAssociatedLabel(element) {
    if (element.labels?.length) {
      const text = Array.from(element.labels)
        .map(label => clean(label.innerText || label.textContent))
        .filter(Boolean)
        .join(" ");

      if (text) return text;
    }

    if (element.id) {
      const escapedId = CSS.escape(element.id);

      const label = document.querySelector(
        `label[for="${escapedId}"]`
      );

      if (label) {
        const text = clean(label.innerText || label.textContent);
        if (text) return text;
      }
    }

    return "";
  }

  function getSapLabel(element) {
    // SAP UI5 often associates labels using aria-labelledby.
    const direct = textFromLabelledBy(element);
    if (direct) return direct;

    // SAP select: the accessible combobox is inside .sapMSlt.
    const sapSelect = element.matches?.(".sapMSlt")
      ? element
      : element.closest?.(".sapMSlt");

    if (sapSelect) {
      const accessibleControl = sapSelect.querySelector(
        "[aria-labelledby]"
      );

      const selectLabel = accessibleControl
        ? textFromLabelledBy(accessibleControl)
        : "";

      if (selectLabel) return selectLabel;

      const hiddenInput = sapSelect.querySelector("input[id]");
      if (hiddenInput) {
        const associated = getAssociatedLabel(hiddenInput);
        if (associated) return associated;
      }
    }

    // Match SAP labels by their "for" attribute.
    const input = element.matches?.("input,textarea,select")
      ? element
      : element.querySelector?.("input,textarea,select");

    if (input?.id) {
      const label = document.querySelector(
        `label[for="${CSS.escape(input.id)}"]`
      );

      if (label) {
        const text = clean(label.innerText || label.textContent);
        if (text) return text;
      }
    }

    // Find a nearby SAP label without reading the entire form grid.
    let current = element;

    for (let depth = 0; current && depth < 5; depth++) {
      const previous = current.previousElementSibling;

      if (previous) {
        const label = previous.matches?.("label,.sapMLabel")
          ? previous
          : previous.querySelector?.("label,.sapMLabel");

        if (label) {
          const text = clean(label.innerText || label.textContent);
          if (text && text.length < 220) return text;
        }
      }

      current = current.parentElement;
    }

    return "";
  }

  function getFieldText(element) {
    const candidates = [
      getAssociatedLabel(element),
      textFromLabelledBy(element),
      clean(element.getAttribute("aria-label")),
      getSapLabel(element),
      clean(element.getAttribute("placeholder")),
      clean(element.getAttribute("title")),
      clean(element.name).replace(/[_-]+/g, " ")
    ];

    return candidates.find(Boolean) || "";
  }

  // --------------------------------------------------
  // Field container
  // --------------------------------------------------

  function findContainer(element) {
    const selectors = [
      // SAP UI5 field wrapper
      "[id*='Grid-wrapperfor-']",
      ".sapUiFormElement",
      ".sapMInputBase",
      ".sapMSlt",
      ".sapMComboBox",
      ".sapMDatePicker",

      // Other common form layouts
      ".Qr7Oae",
      "[role='listitem']",
      "fieldset"
    ];

    for (const selector of selectors) {
      const parent = element.closest(selector);

      if (parent && !isInsideExtension(parent)) {
        return parent;
      }
    }

    return element.parentElement || element;
  }

  // --------------------------------------------------
  // Field type
  // --------------------------------------------------

  function getFieldType(element, questionText = "") {
    const tag = element.tagName?.toLowerCase();
    const type = String(element.type || "").toLowerCase();
    const label = clean(questionText).toLowerCase();

    if (
      element.matches?.(".sapMSlt") ||
      element.closest?.(".sapMSlt") ||
      tag === "select" ||
      element.getAttribute("role") === "listbox" ||
      element.getAttribute("role") === "combobox"
    ) {
      return "dropdown";
    }

    if (tag === "textarea") return "paragraph";

    if (type === "radio" || element.getAttribute("role") === "radio") {
      return "multiple_choice";
    }

    if (
      type === "checkbox" ||
      element.getAttribute("role") === "checkbox"
    ) {
      return "checkboxes";
    }

    if (
      type === "date" ||
      /date of birth|birth date|\bdob\b/.test(label)
    ) {
      return "date";
    }

    if (type === "time") return "time";

    if (type === "email" || /e.?mail/.test(label)) {
      return "email";
    }

    if (
      type === "tel" ||
      /mobile|phone|telephone|contact number/.test(label)
    ) {
      return "phone";
    }

    if (
      type === "number" ||
      /postal|post code|zip code|\bnumber\b/.test(label)
    ) {
      return "number";
    }

    return "short_answer";
  }

  // --------------------------------------------------
  // Google Forms
  // --------------------------------------------------

  function detectGoogleForms() {
    const containers = Array.from(
      document.querySelectorAll("[role='listitem'],.Qr7Oae")
    ).filter(container => !isInsideExtension(container));

    const results = [];
    const seen = new Set();

    for (const container of containers) {
      const controls = Array.from(
        container.querySelectorAll(
          `${NATIVE_SELECTOR},[role='radio'],[role='checkbox'],[role='listbox']`
        )
      ).filter(isUsableControl);

      if (!controls.length) continue;

      const heading = container.querySelector(
        ".M7eMe,[role='heading'],.HoXoMd"
      );

      const questionText =
        clean(heading?.innerText || heading?.textContent) ||
        getFieldText(controls[0]) ||
        "Form question";

      const key = questionText.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      results.push({
        text: questionText,
        question: questionText,
        type: getFieldType(controls[0], questionText),
        controls,
        element: controls[0],
        container
      });
    }

    return results;
  }

  // --------------------------------------------------
  // Standard HTML and SAP UI5 native inputs
  // --------------------------------------------------

  function detectStandardForms(excluded) {
    const controls = Array.from(
      document.querySelectorAll(NATIVE_SELECTOR)
    ).filter(control =>
      isUsableControl(control) && !excluded.has(control)
    );

    const results = [];
    const handledGroups = new Set();

    for (const control of controls) {
      const type = String(control.type || "").toLowerCase();

      let group = [control];

      if (
        (type === "radio" || type === "checkbox") &&
        control.name
      ) {
        const groupKey = `${type}:${control.name}`;

        if (handledGroups.has(groupKey)) continue;
        handledGroups.add(groupKey);

        group = controls.filter(other =>
          String(other.type).toLowerCase() === type &&
          other.name === control.name
        );
      }

      const questionText =
        getFieldText(control) || "Form field";

      results.push({
        text: questionText,
        question: questionText,
        type: getFieldType(control, questionText),
        controls: group,
        element: control,
        container: findContainer(control)
      });
    }

    return results;
  }

  // --------------------------------------------------
  // SAP UI5 custom dropdowns
  // --------------------------------------------------

  function detectSapDropdowns(excluded) {
    const wrappers = Array.from(
      document.querySelectorAll(".sapMSlt")
    ).filter(wrapper =>
      isVisible(wrapper) &&
      !isInsideExtension(wrapper) &&
      !excluded.has(wrapper)
    );

    return wrappers.map(wrapper => {
      const questionText =
        getFieldText(wrapper) ||
        getSapLabel(wrapper) ||
        "Dropdown question";

      return {
        text: questionText,
        question: questionText,
        type: "dropdown",

        // Keep the wrapper as the detected control.
        // The fill handler deliberately skips dropdowns.
        controls: [wrapper],
        element: wrapper,
        container: wrapper
      };
    });
  }

  // --------------------------------------------------
  // Main detection
  // --------------------------------------------------

  function detectQuestions() {
    const googleQuestions = detectGoogleForms();

    const excluded = new Set(
      googleQuestions.flatMap(item => item.controls || [])
    );

    const standardQuestions = detectStandardForms(excluded);

    const sapDropdowns = detectSapDropdowns(excluded);

    const allQuestions = [
      ...googleQuestions,
      ...standardQuestions,
      ...sapDropdowns
    ];

    // Prevent duplicate detection of the same element.
    const seenElements = new Set();

    return allQuestions.filter(item => {
      if (!item.element || seenElements.has(item.element)) {
        return false;
      }

      seenElements.add(item.element);
      return true;
    });
  }

  window.FormMateDetector = {
    detectQuestions
  };

  console.log("[FormMate AI] Universal + SAP UI5 Detector Loaded");

})();

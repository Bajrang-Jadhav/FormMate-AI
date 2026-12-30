// FormMate AI - Profile Manager
// Backward-compatible profile storage with typed custom fields.

const STORAGE_KEY = "formMateStudentProfile";
// --------------------------------------------------
// Manual FormMate AI Activation
// --------------------------------------------------

const activateButton = document.getElementById("activate-formmate");
const activationStatus = document.getElementById("activation-status");

activateButton.addEventListener("click", async () => {
  activateButton.disabled = true;
  activateButton.textContent = "Activating...";

  activationStatus.textContent = "Starting FormMate AI...";

  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });

    if (!tab?.id || !/^https?:\/\//i.test(tab.url || "")) {
      throw new Error(
        "Open a normal website containing a form, then activate FormMate AI."
      );
    }

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: [
        "content/form-detector.js",
        "content/answer-matcher.js",
        "content/content.js"
      ]
    });

    activateButton.textContent = "FormMate AI Activated ✓";
    activationStatus.textContent =
      "AI activated. Check the FormMate AI panel on your webpage.";

    activationStatus.classList.add("activation-success");

  } catch (error) {
    console.error("[FormMate AI] Activation failed:", error);

    activateButton.disabled = false;
    activateButton.textContent = "⚡ Activate FormMate AI";

    activationStatus.textContent =
      error.message || "Unable to activate FormMate AI.";
  }
});
const SINGLE_FIELDS = [
  "fullName", "dob", "rollNumber", "prn", "college", "university",
  "department", "course", "year", "semester", "division", "admissionYear"
];

const form = document.getElementById("profile-form");
const statusMessage = document.getElementById("status");
const saveButton = document.getElementById("save-button");
let emails = [];
let phones = [];
let customFields = [];

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createEntry(value = "", isPrimary = false) {
  return { id: createId(), value, isPrimary };
}

function normalizeEntries(entries, fallback = "") {
  const list = Array.isArray(entries) ? entries.map(entry => ({
    id: entry?.id || createId(),
    value: String(typeof entry === "string" ? entry : (entry?.value || "")),
    isPrimary: Boolean(entry?.isPrimary)
  })) : [];
  if (!list.length && fallback) list.push(createEntry(fallback, true));
  if (!list.length) list.push(createEntry("", true));
  if (!list.some(item => item.isPrimary)) list[0].isPrimary = true;
  return list;
}

function normalizeCustomFields(fields) {
  if (!Array.isArray(fields)) return [];
  return fields.map(field => ({
    id: field?.id || createId(),
    name: String(field?.name || ""),
    type: ["text", "date", "phone", "email", "number"].includes(field?.type) ? field.type : "text",
    values: Array.isArray(field?.values) ? field.values.map(v => String(v ?? "")) : [String(field?.value || "")]
  }));
}

async function loadProfile() {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const saved = result[STORAGE_KEY] || {};
    SINGLE_FIELDS.forEach(key => {
      const el = document.getElementById(key);
      if (el) el.value = saved[key] || "";
    });
    emails = normalizeEntries(saved.emails, saved.email || "");
    phones = normalizeEntries(saved.phones, saved.mobile || "");
    customFields = normalizeCustomFields(saved.customFields);
    renderAll();
    saveButton.textContent = saved.fullName ? "Update Profile" : "Save Profile";
    setStatus(saved.fullName ? "Saved profile loaded successfully." : "Enter your details and save your profile.");
  } catch (error) {
    console.error("[FormMate AI] Profile load failed:", error);
    setStatus("Unable to load profile.", true);
  }
}

document.addEventListener("DOMContentLoaded", loadProfile);

function renderAll() {
  renderContacts("emails-list", emails, "email");
  renderContacts("phones-list", phones, "phone");
  renderCustomFields();
  renderInformationPreview();
}

function renderContacts(containerId, entries, type) {
  const container = document.getElementById(containerId);
  container.replaceChildren();
  entries.forEach(entry => {
    const row = document.createElement("div");
    row.className = "repeat-row";
    const input = document.createElement("input");
    input.type = type === "email" ? "email" : "tel";
    input.placeholder = type === "email" ? "Enter email address" : "Enter phone number";
    input.value = entry.value;
    input.addEventListener("input", () => { entry.value = input.value; });

    const primaryLabel = document.createElement("label");
    primaryLabel.className = "primary-choice";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = `${type}-primary`;
    radio.checked = entry.isPrimary;
    radio.addEventListener("change", () => {
      entries.forEach(item => { item.isPrimary = item.id === entry.id; });
      renderContacts(containerId, entries, type);
    });
    primaryLabel.append(radio, "Primary");

    const remove = createRemoveButton(() => {
      removeEntry(entries, entry);
      renderContacts(containerId, entries, type);
    });
    row.append(input, primaryLabel, remove);
    container.append(row);
  });
}

function removeEntry(entries, entry) {
  if (entries.length === 1) {
    entry.value = "";
    entry.isPrimary = true;
    return;
  }
  const wasPrimary = entry.isPrimary;
  entries.splice(entries.indexOf(entry), 1);
  if (wasPrimary) entries[0].isPrimary = true;
}

function createRemoveButton(callback) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "remove-button";
  button.textContent = "×";
  button.title = "Remove";
  button.addEventListener("click", callback);
  return button;
}

document.getElementById("add-email").addEventListener("click", () => {
  emails.push(createEntry());
  renderContacts("emails-list", emails, "email");
});

document.getElementById("add-phone").addEventListener("click", () => {
  phones.push(createEntry());
  renderContacts("phones-list", phones, "phone");
});

document.getElementById("add-custom-field").addEventListener("click", () => {
  customFields.push({ id: createId(), name: "", type: "text", values: [""] });
  renderCustomFields();
  renderInformationPreview();
});

function renderCustomFields() {
  const container = document.getElementById("custom-fields-list");
  container.replaceChildren();
  customFields.forEach(field => {
    if (!field.id) field.id = createId();
    if (!field.type) field.type = "text";
    if (!Array.isArray(field.values) || !field.values.length) field.values = [""];

    const card = document.createElement("div");
    card.className = "custom-card";
    const heading = document.createElement("div");
    heading.className = "custom-heading";
    const nameInput = document.createElement("input");
    nameInput.placeholder = "Field name (e.g. Date of Birth, TPO Name)";
    nameInput.value = field.name || "";
    nameInput.addEventListener("input", () => {
      field.name = nameInput.value;
      renderInformationPreview();
    });
    const deleteField = createRemoveButton(() => {
      customFields = customFields.filter(item => item.id !== field.id);
      renderCustomFields();
      renderInformationPreview();
    });
    heading.append(nameInput, deleteField);

    const typeRow = document.createElement("div");
    typeRow.className = "custom-type-row";
    const typeLabel = document.createElement("label");
    typeLabel.textContent = "Information type";
    const typeSelect = document.createElement("select");
    typeSelect.className = "custom-type";
    [["text", "Text"], ["date", "Date"], ["phone", "Phone"], ["email", "Email"], ["number", "Number"]].forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      option.selected = field.type === value;
      typeSelect.append(option);
    });
    typeSelect.addEventListener("change", () => {
      field.type = typeSelect.value;
      renderCustomFields();
    });
    typeRow.append(typeLabel, typeSelect);

    const values = document.createElement("div");
    values.className = "custom-values";
    field.values.forEach((value, index) => {
      const row = document.createElement("div");
      row.className = "repeat-row";
      const input = document.createElement("input");
      input.type = field.type === "date" ? "date" : field.type === "email" ? "email" : field.type === "phone" ? "tel" : field.type === "number" ? "number" : "text";
      input.placeholder = field.type === "date" ? "Choose date" : "Enter value";
      input.value = value || "";
      input.addEventListener("input", () => {
        field.values[index] = input.value;
        renderInformationPreview();
      });
      const removeValue = createRemoveButton(() => {
        if (field.values.length === 1) field.values[0] = "";
        else field.values.splice(index, 1);
        renderCustomFields();
        renderInformationPreview();
      });
      row.append(input, removeValue);
      values.append(row);
    });
    const addValue = document.createElement("button");
    addValue.type = "button";
    addValue.className = "custom-add-value";
    addValue.textContent = "+ Add another value";
    addValue.addEventListener("click", () => {
      field.values.push("");
      renderCustomFields();
    });
    card.append(heading, typeRow, values, addValue);
    container.append(card);
  });
}

function renderInformationPreview() {
  const preview = document.getElementById("custom-information-preview");
  if (!preview) return;
  preview.replaceChildren();
  const filled = customFields.filter(f => f.name?.trim() && (f.values || []).some(v => String(v).trim()));
  if (!filled.length) {
    preview.textContent = "No custom information saved yet.";
    return;
  }
  filled.forEach(field => {
    const item = document.createElement("div");
    item.className = "information-item";
    const name = document.createElement("strong");
    name.textContent = field.name;
    const value = document.createElement("span");
    value.textContent = (field.values || []).filter(Boolean).join(", ");
    item.append(name, value);
    preview.append(item);
  });
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const profile = {};
  SINGLE_FIELDS.forEach(key => {
    const el = document.getElementById(key);
    profile[key] = el ? el.value.trim() : "";
  });
  if (!profile.fullName) {
    setStatus("Please enter your full name.", true);
    document.getElementById("fullName").focus();
    return;
  }
  profile.emails = emails.map(e => ({ value: e.value.trim(), isPrimary: e.isPrimary })).filter(e => e.value);
  profile.phones = phones.map(e => ({ value: e.value.trim(), isPrimary: e.isPrimary })).filter(e => e.value);
  profile.customFields = customFields.map(field => ({
    id: field.id || createId(),
    name: String(field.name || "").trim(),
    type: field.type || "text",
    values: (field.values || []).map(v => String(v ?? "").trim()).filter(Boolean)
  })).filter(field => field.name && field.values.length);

  try {
    await chrome.storage.local.set({ [STORAGE_KEY]: profile });
    customFields = normalizeCustomFields(profile.customFields);
    renderCustomFields();
    renderInformationPreview();
    saveButton.textContent = "Update Profile";
    setStatus("Profile saved successfully.");
  } catch (error) {
    console.error("[FormMate AI] Profile save failed:", error);
    setStatus("Unable to save profile.", true);
  }
});

document.getElementById("clear-button").addEventListener("click", async () => {
  if (!confirm("Clear all saved FormMate AI profile information?")) return;
  try {
    await chrome.storage.local.remove(STORAGE_KEY);
    form.reset();
    emails = [createEntry("", true)];
    phones = [createEntry("", true)];
    customFields = [];
    renderAll();
    saveButton.textContent = "Save Profile";
    setStatus("Profile cleared.");
  } catch (error) {
    console.error(error);
    setStatus("Unable to clear profile.", true);
  }
});

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", isError);
}

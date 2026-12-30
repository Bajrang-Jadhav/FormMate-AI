<div align="center">

<img src="assets/formmate-logo.svg" alt="FormMate AI logo" width="180">

# FormMate AI

### Context-aware, review-first form autofill assistant

Save your details once, reuse them across supported web forms, review every suggested answer, and stay in control of what gets filled.

![Version](https://img.shields.io/badge/version-0.5.0-3157A5)
![Platform](https://img.shields.io/badge/platform-Chrome%20%7C%20Edge-4285F4)
![Manifest](https://img.shields.io/badge/Manifest-V3-16A34A)
![Language](https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E)

</div>

---

## Overview

**FormMate AI** is a browser extension designed to reduce repetitive typing in online forms. It stores commonly used personal and academic information in a browser-local profile, detects supported form questions, suggests matching answers, and lets the user review or edit those answers before filling the form.

It is especially useful for students who repeatedly enter details such as their name, roll number, PRN, college, course, semester, email address, and phone number in college forms.

The extension is built with JavaScript and Chrome Extension Manifest V3. Its matching logic uses saved profile fields, custom field names, and previously learned question-answer pairs. It does not require a remote AI API.

> **Important:** FormMate AI is a review-first assistant. It does not submit forms. Users remain responsible for checking the information and submitting the form themselves.

## Preview

The repository includes the FormMate AI brand logo:

![FormMate AI logo](assets/formmate-logo.svg)

<!--
Add your own screenshots to a repository folder named screenshots/.
Suggested screenshots:
- screenshots/profile-popup.png — profile manager popup
- screenshots/assistant-panel.png — detected questions and suggested answers
- screenshots/manual-review.png — unmatched question with Save & Use Answer
Then uncomment and update the image links below.

![Profile manager](screenshots/profile-popup.png)
![Assistant panel](screenshots/assistant-panel.png)
![Manual review](screenshots/manual-review.png)
-->

### How it works

```mermaid
flowchart TD
    A[Open a supported form] --> B[Open FormMate AI]
    B --> C[Detect form questions]
    C --> D[Match questions with saved profile]
    D --> E{Reliable match?}
    E -->|Yes| F[Show suggested answer]
    E -->|No| G[User enters answer]
    G --> H[Save & Use Answer]
    F --> I[Review or edit answers]
    H --> I
    I --> J[User chooses Fill Form]
    J --> K[Review the completed webpage]
    K --> L[User submits manually]
```

## Features

- **Student profile manager:** Save personal and academic details in the extension popup.
- **Multiple contact details:** Store multiple email addresses and phone numbers and mark a primary entry.
- **Custom profile fields:** Add your own named fields and values for information not included in the default profile.
- **Question detection:** Detect supported Google Forms and standard HTML form controls. The detector also includes handling for many SAP UI5-style form layouts; support depends on the website's implementation.
- **Context-aware matching:** Match detected questions with fixed profile fields and custom field names.
- **Learned answers:** Save a manually entered answer against its question and reuse it when a sufficiently similar question appears again.
- **Review before filling:** Suggested answers are editable in the assistant panel.
- **Choice-question safety:** Radio buttons, checkboxes, and dropdowns are not automatically selected.
- **No automatic submission:** FormMate AI does not click a form's Submit button.
- **Local browser storage:** Profile data and learned answers are stored using `chrome.storage.local`.

## Project structure

```text
FormMate-AI/
└── extension/
    ├── manifest.json
    ├── popup.html
    ├── popup.css
    ├── popup.js
    ├── assets/
    │   ├── formmate-logo.svg
    │   ├── icon-16.png
    │   ├── icon-32.png
    │   ├── icon-48.png
    │   └── icon-128.png
    └── content/
        ├── form-detector.js
        ├── answer-matcher.js
        └── content.js
```

## Technology stack

| Technology | Purpose |
|---|---|
| JavaScript (ES6+) | Extension logic, detection, matching, and autofill |
| HTML5 | Popup and assistant panel structure |
| CSS3 | Popup and panel styling |
| Chrome Extension Manifest V3 | Browser extension configuration |
| Chrome Storage API | Local profile and learned-answer storage |
| DOM APIs | Detecting form fields and updating supported inputs |

No package installation or build step is required for the unpacked extension version.

## Installation

### Requirements

- Google Chrome or Microsoft Edge (Chromium-based).
- The FormMate AI repository downloaded to your computer.
- Permission to load an unpacked extension in the browser.

### 1. Download the repository

**Option A — Clone using Git**

```bash
git clone https://github.com/YOUR-USERNAME/FormMate-AI.git
cd FormMate-AI
```

Replace `YOUR-USERNAME` with your GitHub username and adjust the repository name if you use a different one.

**Option B — Download ZIP**

1. Open this repository on GitHub.
2. Click **Code → Download ZIP**.
3. Extract the ZIP file.
4. Locate the `extension` folder.

### 2. Load the extension in Chrome

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select the repository's **`extension` folder** — the folder that directly contains `manifest.json`.
5. Confirm that FormMate AI appears in the extensions list.
6. Optionally pin FormMate AI using the puzzle-piece Extensions menu.

### 3. Load the extension in Microsoft Edge

1. Open `edge://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select the repository's **`extension` folder**.
5. Confirm that FormMate AI appears in the extensions list.
6. Optionally pin it to the toolbar.

> Select the `extension` directory, not the outer repository directory. The selected folder must contain `manifest.json` directly.

## Setup your profile

1. Click the FormMate AI icon in the browser toolbar.
2. Enter your full name and any relevant personal or academic information.
3. Add email addresses and phone numbers. Mark the preferred entry as **Primary**.
4. Add custom fields for details you may need on other forms.
5. Click **Save Profile**.
6. Reopen the popup whenever you need to update your saved information.

The profile manager supports these standard fields:

- Full name and date of birth
- Roll number and PRN / registration ID
- College and university
- Department and course
- Academic year, semester, division, and admission year
- Multiple email addresses and phone numbers
- User-defined custom fields

Only enter information you are comfortable storing in your browser profile.

## How to use FormMate AI

1. Open a supported online form.
2. Open FormMate AI from the browser toolbar.
3. Start the assistant's scan using the scan control available in the panel.
4. Review the detected questions and suggested answers.
5. Edit any answer that is missing or incorrect.
6. For an unmatched question, enter the answer manually. Use **Save & Use Answer** if you want FormMate AI to remember it for similar questions in the future.
7. Choose **Fill Form** when you are ready.
8. Check every field on the webpage.
9. Submit the form yourself, if everything is correct.

### Manual activation

If you use the manual-activation version of the extension, open the toolbar popup and click **Activate FormMate AI** before scanning. Activation injects the assistant into the current tab. If you navigate to another page, activate it again on that page.

**Version note:** The source ZIP used to prepare this README contains automatic content-script injection in `manifest.json`. If you want the manual-activation workflow described above, make sure you have applied and tested the manual-injection changes before publishing this repository. Do not describe the extension as manual-activation-only until the manifest no longer injects the content scripts automatically and the popup activation flow works.

## How answer matching works

The answer matcher checks information in this order:

1. **Custom profile fields** — checks saved custom field names against the question.
2. **Standard profile fields** — checks known aliases for details such as name, roll number, college, email, and phone.
3. **Learned answers** — compares the new question with previously saved questions and reuses an answer when the similarity score meets the configured threshold.
4. **Manual entry** — if no reliable match is found, the user is asked to provide the answer.

Learned answers are saved only after the user explicitly clicks the save-answer control. The current matching logic is heuristic and should be reviewed by the user; it is not a guarantee that every question will be matched correctly.

## Privacy and permissions

FormMate AI stores profile information and learned answers in the browser's extension storage using `chrome.storage.local`.

The current extension manifest requests:

- `storage` — save and retrieve profile information and learned answers.
- Broad HTTP/HTTPS host access — allow content scripts to run on supported websites.

The current source does not require an external AI service or send profile details to a FormMate AI backend. Browser extensions and the websites they interact with still have their own security and privacy considerations. Avoid using the extension on untrusted pages, and do not save sensitive information unless necessary.

If you publish a manual-activation build, review its permissions and implementation so that its README accurately describes when scripts are injected and what pages they can access.

## Limitations

- Not every website uses standard HTML form controls. Custom widgets, complex single-page applications, Shadow DOM, and embedded or cross-origin iframes may require site-specific support.
- SAP UI5 and other enterprise form layouts can differ between websites and even between pages on the same website.
- Dropdowns, radio buttons, and checkboxes are intentionally left for manual selection.
- A detected field may not have a reliable saved answer. Users must enter or correct it.
- Similarity-based learned-answer matching can produce an incorrect match; always review suggestions.
- FormMate AI does not submit forms.

## Troubleshooting

**The extension does not appear after loading**

- Confirm that you selected the `extension` folder containing `manifest.json`.
- Check `edge://extensions` or `chrome://extensions` for an error message.
- Reload the extension after changing its files.

**The assistant panel does not appear**

- Refresh the webpage after reloading the extension.
- Confirm that the page is a normal `http` or `https` page.
- Open the browser developer console and check for FormMate AI errors.
- Some browser-internal pages and restricted pages do not allow extension injection.

**No questions are detected**

- Check whether the page uses custom controls, iframes, or dynamically rendered fields.
- Try scanning again after the form has finished loading.
- Share the page structure or a sanitized console diagnostic when reporting an issue. Do not share personal information from the form.

**Answers are incorrect or missing**

- Check the saved profile and primary email/phone selections.
- Add a custom field with a clear name and value.
- Correct the answer manually and save it as a learned answer when appropriate.
- Review every suggestion before filling.

**Profile information is missing**

- Make sure the extension is enabled and has not been removed and reinstalled.
- Check that you are using the same browser profile and extension installation.
- Open the popup and save the profile again if necessary.

## Development

The extension is plain HTML, CSS, and JavaScript. To work on it:

1. Clone or download the repository.
2. Edit the files inside `extension/`.
3. Open the browser's extensions page.
4. Click **Reload** on FormMate AI after code changes.
5. Refresh the target webpage to load the updated content scripts.

There is no build command or dependency installation in the current project structure.

## Contributing

Suggestions, bug reports, and improvements are welcome.

When reporting a detection issue, include:

- Browser and browser version.
- The type of form or website (avoid sharing private form data).
- What FormMate AI detected.
- What you expected it to detect.
- Relevant sanitized console errors.

## Roadmap

Potential future improvements:

- Better support for complex enterprise form controls.
- Improved label extraction for custom form layouts.
- More robust handling of dynamically rendered forms.
- Clearer confidence indicators for suggested answers.
- Additional accessibility and keyboard-navigation improvements.
- Automated tests for detection and matching logic.

## License

No license has been specified yet. Add a `LICENSE` file before describing the project as open source or granting reuse permissions.

---

<div align="center">

**Created & Developed by Bajrang Jadhav**

[LinkedIn](https://www.linkedin.com/in/bajrang-jadhav-34b41a225/)

*FormMate AI — Save once. Review carefully. Fill faster.*

</div>

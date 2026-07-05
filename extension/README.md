# Resume Builder Browser Extension

Chrome side panel extension for job application copilot.

## Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** → select the `extension/` folder
4. Click the extension icon to open the side panel

## Features

- **Home**: job title, company name, job description (modal) + Create
- **Status**: apply progress (`pending`, `complete`, `ask`, `failed`)
- Login via profile chip (email/password)

## Create flow

1. Enter **job title**, **company name**, and **job description** on Home
2. Click **Create**
3. Checks prior applications by **company name** (within 10 days) → **ask** with amber panel + Continue
4. Checks same **job title** at company → **ask** + delete prior bid to continue
5. Creates bid → **complete** and opens bid page for resume/cover letter review

## Log in

1. Click the profile chip
2. Enter your Resume Builder email and password

## Structure

```
extension/
├── manifest.json
├── background.js
├── lib/
│   ├── api.js
│   ├── job-flow.js
│   └── storage.js
└── sidepanel/
    ├── index.html
    ├── styles.css
    └── app.js
```

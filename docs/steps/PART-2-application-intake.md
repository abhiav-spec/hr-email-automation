# Part 2 – Application intake

**Date:** 2026-12-18
**Account:** developer's personal Gmail (test account)
**Goal:** a Google Form for applications; each submission becomes a new row in the Candidates tab with the next candidate ID and status "Applied".
**Status:** set up and running; final test application pending.

---

## Step 1 – Write the code (5 files)

- **What:** First Apps Script code, split by responsibility.

  | File | What it does |
  |---|---|
  | `src/Config.gs` | All settings in one place: tab names, ID prefix `ATV-`, time zone, form questions |
  | `src/Sheet.gs` | Finds tabs and columns by name, appends rows, generates the next candidate ID |
  | `src/Intake.gs` | `onFormSubmitInstalled`: copies a form answer into Candidates |
  | `src/Setup.gs` | `setup()`: creates the form, links it to the sheet, installs the trigger |
  | `src/Menu.gs` | "HR Automation" menu in the sheet (works when the script is bound to the sheet) |

- **Why split files:** each part can be read, tested and changed on its own, as planned in the TRD.
- **Checked:** all files passed a JavaScript syntax check (`node --check`) before installing.

### Key choices inside the code

- **Columns by header name** (`getHeaderMap_`): moving or adding columns does not break anything.
- **Candidate ID = highest existing number + 1:** an ID that is still in the sheet is never reused.
- **Script lock** around intake: two candidates applying at the same second cannot get the same ID.
- **Duplicate check:** same email + same role already in the sheet → row is added but marked **Flagged**, and `send_email` is left unticked, so no second email is sent.
- **"Application received" needs no HR action:** new rows get `send_email` ticked and state **Pending**, ready for the email engine in Part 3.
- **`setup()` is safe to run again:** it reuses the saved form (form ID stored in Script Properties) and never adds a second trigger.

## Step 2 – Choose the form questions

- **What:** Full name, Email address, Phone number, Role applied for (dropdown), Link to your CV, Consent checkbox.
- **Why a CV link instead of a file upload:**
  1. Google Forms file-upload questions force the candidate to sign in to a Google account. Many candidates do not have one or will not sign in.
  2. Apps Script cannot create file-upload questions in code.
- **Why a consent checkbox:** India's DPDP Act expects clear consent before storing personal data.
- **Validation in the form:** email format, phone 10–15 digits, CV link must be a URL.
- **Why exact question titles matter:** `Intake.gs` reads answers by question title. If a title is edited in the form, the matching title in `Config.gs` must be changed too.

## Step 3 – Push the code to GitHub before installing

- **What:** Committed and pushed `src/` before installing.
- **Why:** The code was loaded into the Apps Script editor straight from the GitHub commit, so what runs in Google is exactly what is in the repository.

## Step 4 – Open the Apps Script editor

- **What:** Created the Apps Script project.
- **How:** In the built-in browser, the sheet's *Extensions → Apps Script* menu tried to open a new tab, which the browser blocked. Opened `script.google.com/home/projects/create?parentId=<TEST_SHEET_ID>` directly instead.
- **Problem found later:** that address created a **standalone** project, not one bound to the sheet (see Step 9).

## Step 5 – Paste the code

- **What:** Put all five files into the default `Code.gs`, one after another, with a `// ===== FileName.gs =====` marker before each.
- **How:** Loaded the files from the GitHub commit and set them into the editor; saved with Ctrl+S.
- **Why one file in the editor:** creating each file through the editor UI is slow and error-prone. Apps Script treats all files as one program anyway, so behaviour is identical. The repository keeps the separate files.

## Step 6 – Manifest (`appsscript.json`)

- **What:** Tried to show `appsscript.json` in the editor (Project Settings → "Show appsscript.json"), but the setting did not stay on.
- **Decision:** Left the manifest at its default for the test account. Apps Script then works out the permissions from the code.
- **Effect:** Google asked for full Google Sheets access instead of "this sheet only". Acceptable for a personal test account. For the company account, the manifest in `src/appsscript.json` should be applied so only the needed permissions are requested.

## Step 7 – Rename the project

- **What:** Renamed "Untitled project" to **HR Email Automation**.
- **Why:** So it is easy to find later in Google's Apps Script dashboard.

## Step 8 – Run setup and grant permission

- **What:** Selected `setup` and clicked **Run**. Google showed "Authorization required".
- **Who did what:** the developer clicked *Review permissions → Allow* personally. Claude does not approve permission screens.
- **Permissions granted:** Google Sheets, Google Forms, run when not present (needed for the trigger).
- **Note:** the "app isn't verified" warning is normal for your own script.

## Step 9 – Fix: the script was not attached to the sheet

- **Problem:** First run failed with `TypeError: Cannot read properties of null (reading 'setSpreadsheetTimeZone')`.
- **Cause:** the project from Step 4 was standalone, so `SpreadsheetApp.getActiveSpreadsheet()` returned nothing.
- **Fix:**
  1. Added `getSpreadsheet_()` in `Sheet.gs`. It uses the active sheet when the script is bound, otherwise opens the sheet by ID from a Script Property.
  2. Added Script Property `SPREADSHEET_ID = <TEST_SHEET_ID>` (Project Settings → Script Properties).
  3. Changed the manifest scope to full `spreadsheets`, because opening a sheet by ID needs it.
  4. Pushed the fix to GitHub and reloaded the editor from that commit.
- **Why this fix and not re-creating a bound script:** it works in both cases. In the company account the script can be bound properly (created from the sheet's own Extensions menu by the HR mailbox owner), and the same code still works.
- **Limitation:** the "HR Automation" menu only appears when the script is bound to the sheet. In this test setup, run functions from the editor instead.

## Step 10 – Run setup again

- **Result:** "Setup complete". The script:
  - created the form **Atavishalla – Job Application** with all 6 questions
  - linked it to the sheet; Google added a **Form responses 1** tab
  - installed the **on form submit** trigger for `onFormSubmitInstalled`
  - saved the form ID in Script Properties
- **Why keep "Form responses 1":** Google writes raw answers there automatically. It is a backup copy; HR works only in Candidates.

## Step 11 – Test application (pending)

- **Plan:** submit one fake application (`<your-gmail>+cand3@gmail.com`) and check that row **ATV-003** appears in Candidates with status **Applied**, state **Pending** and `send_email` ticked.
- **Then:** submit the same email and role again and check that the row is marked **Flagged**.

---

## How to repeat this part in the company account

1. Open the live sheet signed in as the HR mailbox.
2. Use the sheet's own **Extensions → Apps Script** (this creates a *bound* script, so the menu works and no `SPREADSHEET_ID` is needed).
3. Add the files from `src/`, including `appsscript.json` (Project Settings → show manifest).
4. Run `setup`, review the permissions, click Allow.
5. Share the form link from the setup message on the careers page.

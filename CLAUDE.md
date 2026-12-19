# Medical tracker for my child

Mobile-first Hebrew (RTL) PWA that tracks a child's medical tests and follow-ups.
Start with one child; the data model must support two (twins) from day one via `childId`.

## Stack and constraints

- Vite + React + TypeScript. No backend.
- All data stays on the device: IndexedDB for records, uploaded files stored as blobs.
- Installable PWA, simple UI, large tap targets, full RTL.
- Anthropic API key entered in Settings and stored locally. Used only for document extraction.
- Settings also has export/import of all data (including files) as a backup.
- Later, maybe: optional cloud sync and a second user (partner). Do not build now, but keep storage behind a small data layer so it can be swapped.

## Data model

Test / follow-up (only `name` is required):
- name, reason
- referredBy (doctor or institution)
- referralDate, validUntil
- targetDateText (raw, e.g. "within 3 months") and targetDate (computed from the document date when possible)
- details (free text, e.g. the components of a blood test)
- status: to schedule / scheduled / done
- source: "document" or "manual"; sourceFileId; sourceQuote (the text snippet it came from)
- needsDetails (true when important fields are missing)

Appointment (optional, one per test): date and time, place and address.

Uploaded file: referral or discharge letter, kept as the original on the device.

## Features

1. Upload a referral or discharge letter (photo or PDF). Send it to the Claude API, extract the items, and save them immediately. Everything stays editable afterwards. No review step before saving.
2. Add or edit a test manually, not from a document.
3. Add or edit appointment details on any test.
4. Main screen is a timeline: appointments grouped by month, plus a highlighted section "עדיין ללא תור" for tests without an appointment, ordered by target date.

## Extraction rules

- Documents are often incomplete. Never invent values. Leave missing fields empty and set `needsDetails`. Show a small "missing details" marker on those items.
- Discharge letters scatter items through free text: recommendations, follow-up sections, the summary. Read the whole document and collect every action item, such as a test, a follow-up visit, or a referral to a specialist.
- A recommendation like "blood test including CBC, ..." becomes one test, with the listed components in `details`.
- Store the original wording in `sourceQuote` so the item can be checked against the document.
- Merge duplicates within the same document. Do not auto-merge across documents; if an item looks like a duplicate of an existing one, flag it.
- Keep relative dates as text ("within 3 months") and also compute a date from the document date when it exists.
- The extraction prompt should know the document type (referral vs discharge letter). Let the user pick it at upload, with auto-detect as the default.
- Return structured JSON and validate it before saving.

## Working agreement

- Start with a short plan, then build step by step.
- Ask before choosing anything not covered here.
- This is sensitive medical data: no analytics, no third-party scripts, no network calls except to the Anthropic API for extraction.

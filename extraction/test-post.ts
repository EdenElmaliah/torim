import { ExtractionSchema, postProcess } from "./extract";
// Mock model output for a FICTIONAL discharge letter, fictional child born 2026-01-01 at 30+0
const mock = {
  documentType: "discharge", documentDate: "2026-01-31", issuer: "מחלקת ילודים, בית חולים לדוגמה", patientName: "תינוק א׳",
  items: [
    { kind: "test", name: "בדיקת דם", reason: "מעקב צהבת", referredBy: null, referralDate: null, validUntil: null, validForText: null, validForOffset: null,
      targetDateText: "בעוד חודש", targetDateExplicit: null, targetOffset: { amount: 1, unit: "months" }, targetAge: null,
      details: "ספירת דם, בילירובין, TSH", appointment: null,
      sourceQuote: "בדיקת דם בקופה בעוד חודש: ספירת דם, בילירובין, TSH … לחזור על בדיקת בילירובין", unclear: [] },
    { kind: "test", name: "אולטרסאונד כליות", reason: null, referredBy: null, referralDate: null, validUntil: null, validForText: null, validForOffset: null,
      targetDateText: "בגיל 6 שבועות", targetDateExplicit: null, targetOffset: null, targetAge: { amount: 6, unit: "weeks", basis: "unspecified" }, details: null, appointment: null,
      sourceQuote: "US כליות בגיל 6 שבועות", unclear: [] },
    { kind: "specialist_referral", name: "מעקב במרפאה קרדיולוגית", reason: "אוושה", referredBy: null, referralDate: null, validUntil: null, validForText: null, validForOffset: null,
      targetDateText: null, targetDateExplicit: null, targetOffset: null, targetAge: null, details: null,
      appointment: { date: "2026-02-20", time: "09:30", place: "מרפאה קרדיולוגית", address: null },
      sourceQuote: "נקבע תור למרפאה קרדיולוגית ב-20/02/2026 בשעה 09:30", unclear: [] },
    { kind: "followup_visit", name: "ביקור אצל רופא ילדים", reason: null, referredBy: null, referralDate: null, validUntil: null, validForText: null, validForOffset: null,
      targetDateText: null, targetDateExplicit: null, targetOffset: null, targetAge: null, details: null, appointment: null,
      sourceQuote: "המשך מעקב אצל רופא ילדים", unclear: [] },
    { kind: "test", name: "בדיקת עיניים", reason: null, referredBy: null, referralDate: null, validUntil: null, validForText: null, validForOffset: null,
      targetDateText: "בגיל 6 חודשים מתוקן", targetDateExplicit: null, targetOffset: null, targetAge: { amount: 6, unit: "months", basis: "corrected" },
      details: null, appointment: null, sourceQuote: "בדיקת עיניים בגיל 6 חודשים מתוקן", unclear: [] },
  ],
  warnings: [],
};
const ex = ExtractionSchema.parse(mock);
const out = postProcess(ex, { childId: "a", child: { birthDate: "2026-01-01", gestationalWeeks: 30, gestationalDays: 0 }, sourceFileId: "f1", existing: [{ id: "t9", childId: "a", name: "בדיקת דם", status: "to_schedule" }, { id: "t8", childId: "b", name: "אולטרסאונד כליות", status: "to_schedule" }] });
for (const r of out) console.log(r.name, "|", r.status, "|", r.targetDate, "|", r.needsDetails, r.missingNotes.join(","), "| dup:", r.possibleDuplicateOf, "| ref:", r.referralDate);
// bad date must fail validation
try { ExtractionSchema.parse({ ...mock, documentDate: "31/01/2026" }); console.log("FAIL: bad date accepted"); } catch { console.log("bad date rejected OK"); }

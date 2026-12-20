# תורים

אפליקציית PWA בעברית למעקב אחרי בדיקות ותורים רפואיים של ילדים (בנויה לתאומים).
כל המידע נשמר רק במכשיר (IndexedDB). אין שרת ואין מידע רפואי במאגר הזה.

- `app/`: האפליקציה (Vite + React + TypeScript). החילוץ ממכתבים נמצא ב-`app/src/extraction/`.
- `CLAUDE.md`: הדרישות של הפרויקט.

## פרסום
כל דחיפה ל-`main` בונה את `app/` ומפרסמת ל-GitHub Pages (`.github/workflows/deploy.yml`).

## פיתוח מקומי
```
cd app
npm ci
npm run dev
```

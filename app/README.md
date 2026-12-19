# תורים

PWA בעברית למעקב אחרי בדיקות ותורים רפואיים של הילדים. כל המידע נשמר רק במכשיר (IndexedDB).

```bash
npm install
npm run dev      # פיתוח
npm run build    # בנייה ל-dist/
npm run preview  # הרצת הבנייה מקומית
```

- `src/data/` שכבת הנתונים. כל הגישה לאחסון עוברת דרך `DataStore` (`store.ts`), כדי שאפשר יהיה להחליף את המימוש (`idbStore.ts`) בעתיד.
- `src/components/` המסכים: ציר זמן, טופס בדיקה, הגדרות.

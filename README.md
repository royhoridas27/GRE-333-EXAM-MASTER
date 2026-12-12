# Vocabulary Master

A local-first React vocabulary studio. Import `.xlsx`, `.xls`, or `.csv` files, map your spreadsheet columns, create multiple-choice practice, review flashcards, bookmark words, track quiz accuracy, and export your data. The app has no accounts or cloud database.

## Architecture

- `src/App.jsx` routes between views inside the responsive app shell.
- `src/context/VocabContext.jsx` coordinates app data and actions.
- `src/services/db.js` provides IndexedDB persistence for vocabulary, word progress, quiz history, mistakes, bookmarks, and source configuration.
- `src/services/excelLoader.js` parses the first worksheet using SheetJS; `excelValidator.js` suggests column mappings and reports source row numbers; `quizGenerator.js` builds multiple-choice questions.
- `src/components/` keeps import, quiz, flashcards, library, tracking, settings, and layout features in focused files.
- `src/styles/global.css` contains the responsive visual system and light/dark theme.

## Spreadsheet and path behavior

The app accepts Excel and CSV files through the file picker, drag-and-drop, or a browser directory picker (where supported; it imports the first spreadsheet found in the selected folder). It previews the first worksheet, suggests mappings for `word`, `mnemonic`, `meaning`, `synonym`, and `antonym`, identifies rows with blank required words and optional fields, and displays a preview before importing. Synonym/antonym cell strings are retained as entered; quiz choices split them on commas, semicolons, and newlines.

The path loader fetches a **same-origin URL served by the app**, such as `/vocab-data/sample-vocabulary.csv`. Put a file inside `public/vocab-data/` and use `/vocab-data/your-file.xlsx`. A browser page cannot silently read an OS path such as `C:\Users\...\words.xlsx` or `/home/.../words.xlsx`; the app reports this and directs you to select the file or expose it through a local server. The configured path is stored locally and the Reload button fetches it again. This is a static Vite app and intentionally does not install a privileged local filesystem bridge.

## Setup

1. Install Node.js 18 or newer.
2. From this project directory, install dependencies and start Vite:
   ```bash
   npm install
   npm run dev
   ```
3. Open the local URL printed by Vite. In an online workspace preview, the server is already configured to bind to `0.0.0.0`.
4. On the first launch with an empty library, the app automatically loads the included `/vocab-data/sample-vocabulary.csv` (or a configured served path). Saving/reloading a served path enables automatic reload and merge on later launches. To import a one-time local file, select **Import Excel** and choose your `.xlsx`, `.xls`, or `.csv`; browser-selected files cannot be silently reopened later.
5. Review the column mapping and warnings, then **Merge / append**. Use **Replace dataset** only when you intend to clear the current vocabulary and word progress.
6. Practice through **Create Quiz**, **Practice by Category**, or **Flashcards**. Quiz results and mistakes are persisted in this browser.

## Testing checklist

- Try the included CSV and verify all five fields appear in the preview.
- Try an OS path in the path field and confirm the actionable browser security explanation appears.
- Try a file with unconventional column names and change the Column Mapper.
- Leave a word cell blank and verify the original spreadsheet row number is reported. Optional blanks are warnings, not silently dropped valid entries.
- Import twice to see merge behavior; test replace only after confirming.
- Complete a quiz, reload the page, and verify quiz history, mistakes, and progress remain.
- Test the light/dark setting and JSON / Excel exports.

## Notes

- Everything is stored in the current browser profile. Browser data clearing can erase it; use **Settings → JSON backup** or export Excel periodically.
- Quiz practice uses only `word`, `synonym`, and `antonym` values (never meanings). The correct option is taken from the same source row as the prompt; distractors come from the matching field in other database rows. Reverse prompts with a shared synonym/antonym are skipped as ambiguous. Bengali-script words and choices are filtered out. The complete quiz is shown as a single scrollable page. Select answers for all questions, then submit once to see the total score, the correct answer for each item, and an explanation button on every question. Quiz setup includes optional 5, 10, 15, or 20 minute timers that auto-submit when time expires. Noto Sans Bengali is bundled locally so Bengali text renders without relying on an external font service. A repair pass also fixes common UTF-8-as-Latin mojibake in spreadsheet fields, including older vocabulary records already saved in IndexedDB.
- The demo uses the first worksheet of a workbook. There is no server-side processing.

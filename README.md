# StudyMaster
Mobile-friendly static study game, no dependencies.

## Publish
Repository Settings → Pages → Deploy from a branch → main → / (root) → Save. Expected URL: https://bradfordlamb.github.io/studymaster/ (verify deployment).

## Study
102 science and 48 Texas history questions based on photographed reviews, with corrected answers and supplemental context. Learn prioritizes missed and unmastered questions. Three consecutive correct graded responses master a question; flashcards do not award correct mastery attempts. Exam samples up to 30 questions with immediate feedback. Progress and edits are local to each browser.

## Manage
Create, edit, archive, restore, delete, export and import banks. Export full backup to transfer devices. JSON bank format: {title, questions:[{topic,source,q,a,choices:[a,nearMiss,silly,plausibleWrong],explanation:optional}]}. Edit banks.js to change defaults; existing browsers retain local copies. Never commit personal student data or photos to this public repository.

## Speechify handoff
Export licensed MP3 clips into audio/ and set event arrays in voices.js to relative URLs, e.g. correct: ["audio/nailed-it.mp3"]. The app falls back to browser speech. Events: start, correct, wrong, streak, trophy. Perfect and master keys reserved for further triggers. No secrets in client-side code.

## Limitations
Four individually authored choices per built-in question, shuffled at runtime; older imported custom banks may have fewer until edited. exact normalized write answers; match uses a shared answer pool; no cloud sync or parent authentication. Two graph visuals and text arrows, not a complete map or illustration library. Verify teacher-specific habitable-zone, ionic classification, fossil ordering and historical ALL-list answers. No end-to-end browser testing yet.

## Timed games
Study Blitz and Speed Run use the same question banks. Each built-in multiple-choice item has one correct answer, one near miss, one humorous distractor and one plausible but incorrect choice. Scores are local to the device.

## Math semester review
- Fifty numbered worksheet-based review questions plus fifteen new skill drills. Diagrams and graphs are rendered as self-contained prompts or approximate trend-line guide points. No original worksheet images, handwritten answers, names, scores, or personal miss list in the current public bank.
- Full math review follows source numbering; Math answer key opens worked explanations; Targeted skill drills practice the same concepts with different problems. Math works with the existing games.
- Prior targeted-bank data is retained under Manage as an archive, and existing Science/History mastery stays on-device. Review seed links, if shared privately, are consumed in the browser and stripped from the URL. They do not send scores or question numbers to the server. Two consecutive correct answers clear a review item.

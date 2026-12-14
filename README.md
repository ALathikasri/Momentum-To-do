# MOMENTUM — Productivity App

**Tagline:** Make progress. Build consistency.  
**Brand direction:** Colourful + gamified, with a soft rose-pink, blush and berry palette with lilac and peach accents.

## Run the project
1. Extract the ZIP file.
2. Open the `MOMENTUM_Productivity_App` folder in VS Code.
3. Right-click `index.html` and choose **Open with Live Server** (or open `index.html` in a browser).
4. No installation, build step, database or API key is required.

## Theme
- Rose & Blush pink theme with a matching dark mode.

## Features
- Add tasks and reject empty or duplicate active tasks.
- Mark tasks complete and delete them.
- All / Active / Done filters, remaining-task count and Clear completed.
- Tasks persist using LocalStorage, including after refresh.
- Choose High, Medium or Low priority directly beside the task field before adding each task.
- Priority levels: High, Medium and Low.
- Categories: Study, Personal, Work and Other.
- Optional due dates with overdue indicators.
- 25-minute focus timer with start, pause, resume and reset.
- Productivity points, daily completion rate and a local completion streak.
- Weekly completion activity view.
- Monthly calendar with previous/next navigation, due-date markers, selected-day task details and completed-task indicators.
- Daily affirmations that stay consistent for the day, with a button to choose a fresh reminder.
- Full JSON backup and restore for tasks, sticky notes, completion history and theme settings.
- CSV export for task lists; restore is local and replaces current task/note/history data after confirmation.
- Achievement milestones for completing tasks and maintaining a streak.
- Sticky notes corner below the task manager: add quick notes, view them as colourful note cards, delete them, and keep them saved after refresh.
- Light/dark theme toggle saved locally.
- Responsive layout for desktop, tablet and mobile.
- Safe task rendering with `textContent`, event delegation and guarded LocalStorage reads/writes.
- Existing DAYMARK v1 task data is migrated when the new app is first opened in the same browser.

## Local data
MOMENTUM stores tasks, settings and completion history in this browser's LocalStorage. Data is local to the browser and is not synced to other devices. Clearing browser site data will remove it. The streak and points are lightweight app-defined motivation metrics, not an official productivity measurement.

## Suggested testing checklist
- Add a task with a title, priority, category and due date.
- Try submitting a blank task and a duplicate active task.
- Mark a task complete, refresh, and confirm it remains complete.
- Switch between All, Active and Done.
- Delete a task and use Clear completed.
- Add a past due date and confirm the overdue label appears on an incomplete task.
- Start, pause, resume and reset the focus timer.
- Complete tasks and check the points, daily rate, weekly chart and achievements.
- Add a sticky note, refresh, and confirm it remains; delete a note and confirm it disappears.
- Navigate calendar months, select dates with tasks due and verify completion indicators.
- Confirm the daily affirmation stays the same after refresh; use New affirmation to change it.
- Download a JSON backup and CSV export; restore the JSON backup in a test session and confirm tasks and notes return.
- Switch to dark mode, refresh, and confirm the theme remains selected.
- Resize the browser to mobile width and verify the layout.

## Project files
- `index.html` — semantic page structure.
- `style.css` — responsive styling, colour system and dark theme.
- `app.js` — task logic, LocalStorage, filters, calendar, affirmations, import/export, timer, streaks and achievements.

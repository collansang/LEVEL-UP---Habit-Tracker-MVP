You are a senior frontend developer and UI/UX designer.

Build a modern, responsive habit tracker web application called LEVEL UP.

Target audience: University students, postgraduate students and young professionals.
Brand tagline: Small habits. Better days. Stronger futures.

DESIGN:
- Minimal, premium and youthful aesthetic.
- Forest green sidebar (#102B24).
- Lime green accents (#B9E769).
- Off-white background (#F5F5EF).
- White dashboard cards.
- Clean typography using Inter.
- Rounded cards, subtle shadows and generous spacing.

DASHBOARD:
1. Sidebar navigation: Dashboard, My Habits, Progress, Challenges and Profile.
2. Welcome greeting and current date.
3. Daily completion progress card.
4. Habit checklist with completion controls.
5. Weekly progress visualization.
6. Motivational message.
7. Responsive mobile layout.

TECHNICAL REQUIREMENTS:
- Use HTML, CSS and vanilla JavaScript.
- Separate code into index.html, style.css and app.js.
- Write clean, readable and maintainable code.
- Use semantic HTML.
- Do not introduce unnecessary frameworks.
- Use realistic sample habit data.
- Ensure the design works on desktop and mobile.

For this first stage, focus on the visual interface and layout. Do not implement authentication or backend functionality yet.

You are a senior frontend developer working on my existing LEVEL UP habit tracker application.

TASK: Implement complete habit management functionality.

IMPORTANT: First inspect the existing project files (index.html, style.css and app.js). Understand the existing code before making changes. Preserve the current design, colours, layout, typography and branding. Do not rebuild the application or introduce unnecessary frameworks.

FEATURES TO IMPLEMENT:

1. ADD HABIT
- Keep the existing Add Habit button.
- Allow users to enter a habit name, category, description and frequency.
- Validate required fields.
- Add the habit immediately to the dashboard.

2. EDIT HABIT
- Add a three-dot management menu to each habit.
- Include an Edit option.
- Allow users to update habit details.

3. PAUSE HABIT
- Allow users to temporarily pause a habit.
- Paused habits should not count towards today's scheduled habits.
- Allow users to reactivate paused habits.

4. ARCHIVE HABIT
- Allow users to archive habits they no longer actively track.
- Archived habits should disappear from the active dashboard.
- Preserve historical completion data where possible.
- Allow users to view archived habits and restore them.

5. DELETE HABIT
- Include a Delete option in the management menu.
- Ask for confirmation before deletion.
- Clearly explain that deletion is permanent in this prototype.

6. DYNAMIC DASHBOARD
- Recalculate completed habits, total scheduled habits and completion percentages whenever habits change.
- Update progress indicators immediately.
- Ensure paused and archived habits are excluded from active tracking.

7. DATA PERSISTENCE
- Use localStorage to save habits and completion records.
- Data must remain available after refreshing or reopening the browser.
- Handle missing or invalid stored data safely.

DESIGN:
- Use the existing forest green, lime green and off-white colour palette.
- Keep the dashboard clean and uncluttered.
- Use a three-dot menu for individual habit management.
- Make confirmation dialogs and forms visually consistent with the existing application.
- Ensure mobile responsiveness.

TECHNICAL REQUIREMENTS:
- Use vanilla JavaScript, HTML and CSS.
- Avoid unnecessary dependencies.
- Keep the code organised and reusable.
- Do not introduce duplicate event listeners.
- Do not break existing navigation or dashboard features.

TESTING:
Test adding, editing, pausing, reactivating, archiving, restoring and deleting habits. Test refreshing the page to verify persistence. Check that dashboard statistics remain accurate after every operation.

Before finishing, explain which files you changed, what functionality you implemented and any remaining limitations.

Work carefully and modify only what is necessary.
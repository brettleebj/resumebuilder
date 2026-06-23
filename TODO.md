# TODO - Digital Heroes Resume Builder

- [ ] Big feature upgrade (professional builder parity)

## BuilderFull.jsx
- [ ] (In progress) Contact icons in header (emoji + truncated)
- [ ] (In progress) Center “ABOUT ME” heading + body
- [x] Tabs: Personal, Summary, Education, Experience, Projects, Skills, Certifications, Achievements, Awards, References (optional), Templates (UI reorganized)
- [x] Template selector with thumbnail cards (Classic ATS / Modern ATS / Executive / Minimal / Dark Portfolio / UI/UX Designer / Software Engineer) (primary 3 migrated to cards)
- [x] Fake data validation:
  - [x] LinkedIn contains `linkedin.com`
  - [x] GitHub contains `github.com`
  - [x] Portfolio: accept any non-empty URL-ish text
- [x] Replace placeholder divider lines (`--------------------------------------------------`) with professional dividers (real CSS border-bottom)
- [ ] Education builder: + Add Education + multiple entries (Degree, University, Start Year, End Year, CGPA, Location)
- [ ] Experience builder: + Add Experience + multiple entries (Company, Role, Start Date, End Date, Description)
- [ ] Projects builder: + Add Projects + multiple entries (Project Name, Description, Live Link, GitHub Link, Technologies Used)
- [ ] Drag & drop section reorder (Projects/Experience/Skills/Certifications; plus others if time)
- [ ] Canva Lite for Resumes (Phase 1):
  - [ ] Form / Design mode toggle
  - [ ] Theme selector (premium-lite mapped presets)
  - [ ] Density selector (compact/balanced/spacious)
  - [ ] Column width slider (Education column left pct)
  - [ ] Hide/Show sections (Awards hidden by default)
  - [ ] Drag-to-reorder known sections (safe reorder in section list)
- [x] Live page count: show `Page 1 of 1` at bottom
- [ ] Zoom controls: Fit Width + Fit Page
- [ ] Theme selector: Black & White ATS, Blue Professional, Purple Modern, Green Executive
- [ ] Better ATS score feedback:
  - [x] `ATS Score: X%`
  - [x] ✓/⚠ checklist + explanations
- [ ] Resume preview width: exact A4 wrapper (`width:794px; min-height:1123px;`) and ensure preview matches PDF
- [ ] Premium touch buttons (local heuristics):
  - [x] ✨ Improve Summary
  - [x] ✨ Rewrite Experience
  - [x] ✨ Generate Skills
  - [x] ✨ Generate Project Description
- [ ] PDF export matches preview (deterministic capture element; remove jitter)

## Landing.jsx / landing.css
- [ ] Landing header + bullets:
  - [ ] Build ATS-Friendly Resumes in Minutes
  - [ ] ✓ Multiple Templates
  - [ ] ✓ ATS Score Checker
  - [ ] ✓ AI Improvements
  - [ ] ✓ PDF Export
- [ ] Ensure landing CTA matches Digital Heroes wording expectations

## QA / Smoke Test
- [ ] Local restore message (if already present or add toast)
- [x] Fix React Router-style Vercel SPA routing for `/builder` (vercel.json rewrite)
- [ ] PDF download works
- [ ] ATS score checker + validation works
- [ ] Template selection updates preview
- [ ] Drag reorder updates preview order
- [ ] Smoke test import/export JSON (if added later)

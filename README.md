# NK Academy — Full Web Management System & YouTube LMS

A clean, modern, mobile-friendly **web-based tuition management system & Learning Management System (LMS)** built specifically for **NK Academy**.

- **Phones / WhatsApp:** `071 2537212` / `071 2537210`
- **Email:** `mailtonke@gmail.com`
- **Tech Stack (Zero Build / Easy to Use & Maintain):**
  - **Backend:** Python 3 built-in HTTP server + SQLite database (`server.py`, `db.py`) — *no `pip install` or `npm install` needed!*
  - **Frontend:** Clean HTML5, CSS3, and simple ES6 JavaScript (`static/`) with bilingual **English / සිංහල** toggle.

---

## Quick Start

```bash
cd /home/nuwan/nuwan
chmod +x start.sh
./start.sh
```
Or simply:
```bash
python3 server.py
```
Then open **http://localhost:8080** in your browser.

---

## Demo Login Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Teacher (Admin)** | `mailtonke@gmail.com` | `nkadmin123` |
| **Student Demo** | `kavindu@student.nk` | `student123` |

*(You can add real students from the Teacher Panel → Students, or let students self-register from the website.)*

---

## Key Features Included

### 1. Public Website (Audience-Catching UI/UX)
- Built around the exact **NK Academy** logo color (`#1B1464` Royal Indigo-Navy), elevated with **Electric Cyan (`#0EA5E9`)**, **Achievement Gold (`#F59E0B`)**, and **WhatsApp Green (`#25D366`)**.
- **Bilingual Toggle (`EN | සිං`)** in the top navigation bar.
- Courses showcase covering:
  - Grade 1–5 ICT Kids Explorer
  - Grade 6–9 Junior ICT
  - Grade 10–11 O/L ICT Mastery
  - Robotics & Electronics
  - MS Office Mastery
  - Internet & Email Essentials
  - Google Workspace Pro (Drive, Docs, Sheets, Slides, Forms)
- Interactive **Weekly Class Timetable** (filter by **Physical** or **Online**).
- **Special Announcements** banner & notice board.
- **Public Certificate Verification** lookup (try sample ID: `NKA-2026-0002`).
- **Enrollment Inquiry Form** + floating **WhatsApp Quick Chat** button.

### 2. Student LMS Portal
- **YouTube Video Lessons:** Embedded YouTube player, lesson notes download link, and "Mark as Completed" tracking.
- **Auto-Graded Quizzes:** Multiple-choice quizzes with instant score, explanations, and pass status.
- **Practical Assignments:** Submit answer notes or Google Drive/Forms/Sheets links, and view teacher marks & feedback.
- **Achievement Badges:** Automatically unlocked as students finish lessons, pass quizzes, get assignments graded, and receive approved certificates.
- **Certificates:** Request approval once course requirements are complete, and **Print / Save as PDF (A4 Landscape)** once approved by the teacher.

### 3. Teacher Admin Dashboard
- **Students CRUD:** Add/edit/delete students, parent WhatsApp numbers, grades, modes, and course enrollments.
- **Courses & YouTube LMS:** Add/edit courses and paste any YouTube URL (`watch?v=...`, `youtu.be/...`, `shorts/...`, or `embed/...`) — video IDs are detected automatically.
- **Quizzes & Assignments Builder + Grading:** Create new MCQ quizzes & assignments, grade student submissions (automatically unlocks the *Assignment Star* badge).
- **Class Timetable Manager:** Full CRUD for Physical & Online schedules.
- **Special Announcements & WhatsApp Sender:**
  - Publish pinned website announcements (English & optional Sinhala).
  - Pre-built WhatsApp message templates (Class Reminder, Special Notice, New Video Lesson, Certificate Ready).
  - Select individual students/parents to generate one-click `wa.me/94...` send links (Sri Lankan numbers like `071 2537212` auto-convert to `94712537212`).
  - One-click **Copy for WhatsApp Group** button + broadcast log history.
- **Badges & Certificate Approval Queue:**
  - Approve or reject student certificate requests with custom Distinction/Merit/Credit grade & teacher note.
  - Direct certificate issuance.
  - One-click **A4 Landscape Print / Save PDF** preview featuring the NK Academy logo, gold borders, seal, teacher signature, and unique verification ID.
  - Manual badge awarding.
- **Inquiries Manager:** Track new student inquiries with one-click WhatsApp reply.
- **Settings:** Edit phone numbers, email, teacher name/title printed on certificates, and taglines.

---

## Project Structure
```
/home/nuwan/nuwan/
├── server.py               # Python 3 REST API & static file server
├── db.py                   # SQLite schema & seed data
├── nk_academy.db           # Auto-created SQLite database
├── start.sh                # Startup script
└── static/
    ├── index.html
    ├── assets/
    │   ├── nk-logo.png
    │   ├── nk-logo-circle.png
    │   └── favicon.png
    ├── css/
    │   ├── styles.css
    │   └── print.css       # A4 Landscape Certificate print layout
    └── js/
        ├── i18n.js         # English / සිංහල translations
        ├── api.js          # API helper, icons, YouTube/WhatsApp utils, certificate template
        ├── public.js       # Public landing page, timetable, notices, verify cert
        ├── student.js      # Student LMS portal
        ├── admin.js        # Teacher admin dashboard
        └── app.js          # Router, navbar & auth modal
```

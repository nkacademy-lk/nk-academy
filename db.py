"""
NK Academy — Database schema, password hashing, and seed data.
Zero external dependencies: uses Python's built-in sqlite3 and hashlib.
"""

import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
from datetime import datetime, timedelta

DB_PATH = os.environ.get(
    "NK_DB_PATH",
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "nk_academy.db"),
)


def get_conn():
    db_dir = os.path.dirname(os.path.abspath(DB_PATH))
    if db_dir:
        os.makedirs(db_dir, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"pbkdf2${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    if not stored_hash or not stored_hash.startswith("pbkdf2$"):
        return False
    parts = stored_hash.split("$")
    if len(parts) != 3:
        return False
    _, salt, expected = parts
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return hmac.compare_digest(dk.hex(), expected)


def extract_youtube_id(url: str) -> str:
    if not url:
        return ""
    url = url.strip()
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", url):
        return url
    patterns = [
        r"(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/|youtube\.com/shorts/)([A-Za-z0-9_-]{11})",
        r"[?&]v=([A-Za-z0-9_-]{11})",
    ]
    for pat in patterns:
        m = re.search(pat, url)
        if m:
            return m.group(1)
    return ""


def normalize_sl_phone(phone: str) -> str:
    """Convert Sri Lankan numbers like '071 2537212' to '94712537212' for wa.me links."""
    digits = re.sub(r"\D", "", phone or "")
    if digits.startswith("94") and len(digits) == 11:
        return digits
    if digits.startswith("0") and len(digits) == 10:
        return "94" + digits[1:]
    if len(digits) == 9 and digits.startswith("7"):
        return "94" + digits
    return digits


def now_iso() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def today_iso() -> str:
    return datetime.now().strftime("%Y-%m-%d")


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_code TEXT UNIQUE,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'student')),
    phone TEXT DEFAULT '',
    parent_name TEXT DEFAULT '',
    grade TEXT DEFAULT '',
    mode TEXT DEFAULT 'Both' CHECK (mode IN ('Physical', 'Online', 'Both')),
    avatar_color TEXT DEFAULT '#1B1464',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    title_si TEXT DEFAULT '',
    category TEXT NOT NULL,
    grade_range TEXT DEFAULT 'All Grades',
    mode TEXT DEFAULT 'Physical & Online',
    duration_weeks INTEGER DEFAULT 12,
    fee_lkr INTEGER DEFAULT 2500,
    description TEXT DEFAULT '',
    description_si TEXT DEFAULT '',
    highlights_json TEXT DEFAULT '[]',
    badge_id INTEGER,
    accent_color TEXT DEFAULT '#0EA5E9',
    icon TEXT DEFAULT 'laptop',
    is_featured INTEGER DEFAULT 1,
    sort_order INTEGER DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS enrollments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    enrolled_at TEXT NOT NULL,
    UNIQUE(user_id, course_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lessons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL,
    module_name TEXT DEFAULT 'Module 1',
    title TEXT NOT NULL,
    title_si TEXT DEFAULT '',
    youtube_url TEXT DEFAULT '',
    youtube_id TEXT DEFAULT '',
    duration_mins INTEGER DEFAULT 20,
    summary TEXT DEFAULT '',
    notes_url TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0,
    is_free_preview INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lesson_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    lesson_id INTEGER NOT NULL,
    completed INTEGER DEFAULT 1,
    completed_at TEXT NOT NULL,
    UNIQUE(user_id, lesson_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quizzes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL,
    lesson_id INTEGER,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    pass_score INTEGER DEFAULT 60,
    time_limit_mins INTEGER DEFAULT 15,
    created_at TEXT NOT NULL,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS quiz_questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_id INTEGER NOT NULL,
    question TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_option TEXT NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
    explanation TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0,
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    score_pct INTEGER NOT NULL,
    correct_count INTEGER NOT NULL,
    total_count INTEGER NOT NULL,
    passed INTEGER NOT NULL,
    answers_json TEXT DEFAULT '{}',
    attempted_at TEXT NOT NULL,
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL,
    lesson_id INTEGER,
    title TEXT NOT NULL,
    instructions TEXT DEFAULT '',
    due_date TEXT DEFAULT '',
    max_marks INTEGER DEFAULT 100,
    created_at TEXT NOT NULL,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assignment_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    submission_text TEXT DEFAULT '',
    submission_url TEXT DEFAULT '',
    status TEXT DEFAULT 'submitted' CHECK (status IN ('submitted', 'graded', 'revision')),
    marks INTEGER,
    feedback TEXT DEFAULT '',
    submitted_at TEXT NOT NULL,
    graded_at TEXT,
    UNIQUE(assignment_id, user_id),
    FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS timetable (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER,
    title TEXT NOT NULL,
    grade_label TEXT DEFAULT '',
    day_of_week TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('Physical', 'Online')),
    location_or_link TEXT DEFAULT '',
    teacher_note TEXT DEFAULT '',
    is_active INTEGER DEFAULT 1,
    created_at TEXT NOT NULL,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    title_si TEXT DEFAULT '',
    body TEXT NOT NULL,
    body_si TEXT DEFAULT '',
    priority TEXT DEFAULT 'normal' CHECK (priority IN ('normal', 'important', 'urgent')),
    target_course_id INTEGER,
    target_mode TEXT DEFAULT 'All' CHECK (target_mode IN ('All', 'Physical', 'Online')),
    is_pinned INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (target_course_id) REFERENCES courses(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS whatsapp_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    recipient_count INTEGER DEFAULT 0,
    recipients_json TEXT DEFAULT '[]',
    channel TEXT DEFAULT 'Individual wa.me',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS badges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    name_si TEXT DEFAULT '',
    description TEXT DEFAULT '',
    icon TEXT DEFAULT 'award',
    color TEXT DEFAULT '#F59E0B',
    criteria_type TEXT DEFAULT 'manual',
    criteria_value INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS student_badges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    badge_id INTEGER NOT NULL,
    course_id INTEGER,
    note TEXT DEFAULT '',
    awarded_at TEXT NOT NULL,
    UNIQUE(user_id, badge_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cert_code TEXT UNIQUE NOT NULL,
    user_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    grade_label TEXT DEFAULT 'Merit',
    score_avg INTEGER DEFAULT 0,
    teacher_note TEXT DEFAULT '',
    approved_by TEXT DEFAULT '',
    issued_date TEXT DEFAULT '',
    requested_at TEXT NOT NULL,
    approved_at TEXT,
    UNIQUE(user_id, course_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_name TEXT NOT NULL,
    parent_name TEXT DEFAULT '',
    phone TEXT NOT NULL,
    email TEXT DEFAULT '',
    grade TEXT DEFAULT '',
    course_interest TEXT DEFAULT '',
    mode TEXT DEFAULT 'Online',
    message TEXT DEFAULT '',
    status TEXT DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'enrolled')),
    created_at TEXT NOT NULL
);
"""


def init_db():
    conn = get_conn()
    conn.executescript(SCHEMA_SQL)
    conn.commit()
    # Seed only if users table is empty
    count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    if count == 0:
        seed_db(conn)
    conn.close()


def seed_db(conn):
    ts = now_iso()
    today = today_iso()

    # Settings
    default_settings = {
        "academy_name": "NK Academy",
        "tagline": "Building Tomorrow's Tech Leaders Today",
        "tagline_si": "හෙට දවසේ තාක්ෂණ නායකයින් අද නිර්මාණය කරමු",
        "phone_1": "071 2537212",
        "phone_2": "071 2537210",
        "email": "mailtonke@gmail.com",
        "address": "Physical Lab & Live Online Classes — Sri Lanka",
        "teacher_name": "Nuwan Kumara",
        "teacher_title": "Founder & Senior ICT / Robotics Instructor",
        "signature_label": "Authorized Signature",
        "whatsapp_footer": "— NK Academy | 071 2537212 / 071 2537210",
    }
    conn.executemany(
        "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
        list(default_settings.items()),
    )

    # Admin (Teacher) — override password with NK_ADMIN_PASSWORD env var in production!
    admin_password = os.environ.get("NK_ADMIN_PASSWORD", "nkadmin123")
    conn.execute(
        """INSERT INTO users (student_code, name, email, password_hash, role, phone, parent_name, grade, mode, avatar_color, created_at)
           VALUES (?, ?, ?, ?, 'admin', ?, '', 'Instructor', 'Both', '#1B1464', ?)""",
        ("NKA-ADMIN", "NK Academy Teacher", "mailtonke@gmail.com", hash_password(admin_password), "071 2537212", ts),
    )

    # Sample students
    demo_pw = hash_password("student123")
    sample_students = [
        ("NKA-S001", "Kavindu Perera", "kavindu@student.nk", demo_pw, "071 4521001", "Nimal Perera", "Grade 10", "Both", "#0EA5E9"),
        ("NKA-S002", "Tharushi Silva", "tharushi@student.nk", demo_pw, "071 4521002", "Kamani Silva", "Grade 8", "Online", "#8B5CF6"),
        ("NKA-S003", "Dineth Jayawardena", "dineth@student.nk", demo_pw, "071 4521003", "Roshan Jayawardena", "Grade 6", "Physical", "#10B981"),
        ("NKA-S004", "Nethmi Fernando", "nethmi@student.nk", demo_pw, "071 4521004", "Malini Fernando", "Grade 11", "Both", "#F59E0B"),
        ("NKA-S005", "Sahan Bandara", "sahan@student.nk", demo_pw, "071 4521005", "Upul Bandara", "Grade 4", "Physical", "#EC4899"),
    ]
    for sc, name, email, pw, phone, pname, grade, mode, color in sample_students:
        conn.execute(
            """INSERT INTO users (student_code, name, email, password_hash, role, phone, parent_name, grade, mode, avatar_color, created_at)
               VALUES (?, ?, ?, ?, 'student', ?, ?, ?, ?, ?, ?)""",
            (sc, name, email, pw, phone, pname, grade, mode, color, ts),
        )

    # Badges
    badges_data = [
        ("first-lesson", "First Step Explorer", "පළමු පියවර", "Watched and completed your very first video lesson.", "play", "#0EA5E9", "lessons", 1),
        ("quiz-whiz", "Quiz Whiz", "ප්‍රශ්නාවලි දක්ෂයා", "Scored 60% or higher on a course quiz.", "zap", "#8B5CF6", "quiz_pass", 1),
        ("assignment-star", "Assignment Star", "පැවරුම් තරුව", "Submitted and earned marks on a practical assignment.", "star", "#F59E0B", "assignment_graded", 1),
        ("ict-champion", "ICT Champion", "ICT ශූරයා", "Completed an ICT course with teacher approval.", "cpu", "#1B1464", "course_cert", 1),
        ("robotics-builder", "Robotics Builder", "රොබෝටික්ස් නිර්මාපක", "Built skills in circuits, sensors, and coding robots.", "bot", "#06B6D4", "course_cert", 1),
        ("office-master", "MS Office Master", "MS Office ප්‍රවීණයා", "Mastered Word, Excel, and PowerPoint essentials.", "file", "#2563EB", "course_cert", 1),
        ("google-pro", "Google Workspace Pro", "Google Workspace ප්‍රවීණයා", "Mastered Drive, Docs, Sheets, Slides & Forms.", "cloud", "#10B981", "course_cert", 1),
        ("internet-ninja", "Safe Internet Navigator", "ආරක්ෂිත අන්තර්ජාල ගවේෂක", "Learned smart browsing, email etiquette & cyber safety.", "shield", "#EC4899", "course_cert", 1),
        ("dedicated-learner", "5-Lesson Streak", "පාඩම් 5ක දක්ෂයා", "Completed 5 or more video lessons on NK Academy LMS.", "flame", "#F97316", "lessons", 5),
    ]
    badge_ids = {}
    for slug, name, name_si, desc, icon, color, ctype, cval in badges_data:
        cur = conn.execute(
            """INSERT INTO badges (slug, name, name_si, description, icon, color, criteria_type, criteria_value)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (slug, name, name_si, desc, icon, color, ctype, cval),
        )
        badge_ids[slug] = cur.lastrowid

    # Courses
    courses_data = [
        (
            "ict-kids-1-5",
            "ICT Kids Explorer (Grade 1 – 5)",
            "ළමා ICT ගවේෂක (1 – 5 ශ්‍රේණි)",
            "ICT",
            "Grade 1 – 5",
            "Physical & Online",
            12,
            2000,
            "Fun, visual, activity-based computer skills designed for primary students. Build confidence with typing, drawing, mouse control, and safe digital habits.",
            "ප්‍රාථමික සිසුන් සඳහා ක්‍රියාකාරකම් මගින් පරිගණක දැනුම, යතුරුලියනය සහ ආරක්ෂිත ඩිජිටල් පුරුදු.",
            ["Mouse & keyboard mastery", "Paint & creative digital art", "Fun logic & ScratchJr games", "Digital safety basics"],
            badge_ids["ict-champion"],
            "#0EA5E9",
            "sparkles",
            1,
            1,
        ),
        (
            "ict-junior-6-9",
            "Junior ICT (Grade 6 – 9)",
            "කනිෂ්ඨ ICT (6 – 9 ශ්‍රේණි)",
            "ICT",
            "Grade 6 – 9",
            "Physical & Online",
            16,
            2500,
            "Complete school syllabus ICT with hands-on practicals covering computer architecture, Scratch coding, spreadsheets, web basics, and term test preparation.",
            "පාසල් විෂය නිර්දේශයට අනුකූල ප්‍රායෝගික පුහුණුව, Scratch වැඩසටහන්කරණය සහ වාර විභාග සූදානම.",
            ["School syllabus + past papers", "Scratch visual programming", "Number systems & logic basics", "Live practical demos"],
            badge_ids["ict-champion"],
            "#6366F1",
            "monitor",
            1,
            2,
        ),
        (
            "ict-ol-10-11",
            "O/L ICT Mastery (Grade 10 – 11)",
            "සා/පෙළ ICT විශිෂ්ටත්වය (10 – 11 ශ්‍රේණි)",
            "ICT",
            "Grade 10 – 11",
            "Physical & Online",
            24,
            3000,
            "Exam-focused Ordinary Level ICT program covering Python/Pascal logic, SQL databases, HTML web design, networking, and structured past-paper discussions.",
            "විභාග ඉලක්ක කරගත් සා/පෙළ ICT — දත්ත සමුදාය, HTML, ජාලකරණය, ක්‍රමලේඛනය සහ ප්‍රශ්න පත්‍ර සාකච්ඡාව.",
            ["Full syllabus + model papers", "SQL, HTML & flowchart coding", "Weekly quizzes & feedback", "A-pass exam strategy"],
            badge_ids["ict-champion"],
            "#1B1464",
            "graduation",
            1,
            3,
        ),
        (
            "robotics-lab",
            "Robotics & Electronics",
            "රොබෝටික්ස් සහ ඉලෙක්ට්‍රොනික විද්‍යාව",
            "Robotics",
            "Grade 3 – 11",
            "Physical & Online",
            12,
            3500,
            "Learn how real robots think and move! Explore sensors, LEDs, Arduino circuits, motor control, and beginner coding with real project challenges.",
            "සංවේදක, Arduino පරිපථ, මෝටර් පාලනය සහ කේතීකරණය මගින් සැබෑ රොබෝ ව්‍යාපෘති නිර්මාණය කරන්න.",
            ["Hands-on Arduino & sensors", "Line-follower & obstacle bot", "Circuit simulation for online learners", "Project showcase & badge"],
            badge_ids["robotics-builder"],
            "#06B6D4",
            "bot",
            1,
            4,
        ),
        (
            "ms-office-pro",
            "MS Office Mastery",
            "MS Office සම්පූර්ණ පාඨමාලාව",
            "Productivity",
            "Grade 4 – Adults",
            "Physical & Online",
            8,
            3000,
            "Practical mastery of Microsoft Word, Excel formulas & charts, PowerPoint presentations, and smart formatting for school projects and office work.",
            "පාසල් ව්‍යාපෘති සහ කාර්යාල වැඩ සඳහා Word, Excel, PowerPoint ප්‍රායෝගික පුහුණුව.",
            ["Word letters, reports & tables", "Excel formulas, charts & budgets", "PowerPoint slide design", "Certificate with distinction"],
            badge_ids["office-master"],
            "#2563EB",
            "file-text",
            1,
            5,
        ),
        (
            "internet-email",
            "Internet & Email Essentials",
            "අන්තර්ජාලය සහ විද්‍යුත් තැපෑල",
            "Digital Skills",
            "All Grades",
            "Physical & Online",
            6,
            2000,
            "Navigate the web smartly and safely. Learn effective searching, professional email writing, attachments, cloud backups, and avoiding online scams.",
            "ආරක්ෂිතව අන්තර්ජාලය භාවිතය, වෘත්තීය email ලිවීම සහ online ආරක්ෂාව.",
            ["Smart Google search tips", "Gmail etiquette & attachments", "Password & cyber safety", "Online learning tools"],
            badge_ids["internet-ninja"],
            "#EC4899",
            "globe",
            1,
            6,
        ),
        (
            "google-workspace",
            "Google Workspace Pro",
            "Google Workspace (Drive, Docs, Sheets, Slides, Forms)",
            "Google Workspace",
            "Grade 5 – Adults",
            "Physical & Online",
            10,
            2800,
            "Master all 5 essential Google Workspace apps — Drive, Docs, Sheets, Slides, and Forms — with real collaborative team workflows and quiz creation.",
            "Drive, Docs, Sheets, Slides සහ Forms යන Google Workspace මෙවලම් 5ම ප්‍රායෝගිකව ඉගෙන ගන්න.",
            ["Google Drive cloud organization", "Docs & Slides collaboration", "Sheets formulas & dashboards", "Forms surveys & auto-quizzes"],
            badge_ids["google-pro"],
            "#10B981",
            "layers",
            1,
            7,
        ),
    ]
    course_ids = {}
    for slug, title, title_si, cat, gr, mode, dur, fee, desc, desc_si, hl, bid, acc, icon, feat, sort_o in courses_data:
        cur = conn.execute(
            """INSERT INTO courses (slug, title, title_si, category, grade_range, mode, duration_weeks, fee_lkr, description, description_si, highlights_json, badge_id, accent_color, icon, is_featured, sort_order, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (slug, title, title_si, cat, gr, mode, dur, fee, desc, desc_si, json.dumps(hl), bid, acc, icon, feat, sort_o, ts),
        )
        course_ids[slug] = cur.lastrowid

    # Enroll demo students
    enroll_pairs = [
        (2, "ict-ol-10-11"), (2, "robotics-lab"), (2, "google-workspace"),
        (3, "ict-junior-6-9"), (3, "google-workspace"), (3, "internet-email"),
        (4, "ict-junior-6-9"), (4, "robotics-lab"),
        (5, "ict-ol-10-11"), (5, "ms-office-pro"),
        (6, "ict-kids-1-5"),
    ]
    for uid, slug in enroll_pairs:
        conn.execute(
            "INSERT OR IGNORE INTO enrollments (user_id, course_id, enrolled_at) VALUES (?, ?, ?)",
            (uid, course_ids[slug], ts),
        )

    # Sample YouTube LMS Lessons (teacher can edit links to their own uploaded YouTube videos)
    lessons_data = [
        # Google Workspace Pro
        ("google-workspace", "Module 1: Cloud Basics", "1. Google Drive Organization & Sharing", "Google Drive ගොනු සංවිධානය සහ බෙදාගැනීම", "https://www.youtube.com/watch?v=xO44o1G4T50", 18, "Learn how to create folders, upload assignments, set viewer/editor permissions, and keep files organized.", 1, 1),
        ("google-workspace", "Module 2: Documents & Slides", "2. Google Docs Formatting for School Reports", "Google Docs මගින් වාර්තා සැකසීම", "https://www.youtube.com/watch?v=z9bZufPHFLU", 22, "Master headings, tables, images, comments, and exporting clean PDFs directly from Google Docs.", 2, 0),
        ("google-workspace", "Module 3: Sheets & Forms", "3. Google Sheets Formulas & Google Forms Quizzes", "Google Sheets සූත්‍ර සහ Forms ප්‍රශ්නාවලි", "https://www.youtube.com/watch?v=N2aX2E8j5fM", 25, "Use SUM, AVERAGE, charts in Sheets and build auto-grading quizzes with Google Forms.", 3, 0),
        # O/L ICT
        ("ict-ol-10-11", "Module 1: Number Systems", "1. Binary, Octal & Hexadecimal Conversions", "ද්විමය, අෂ්ටමය හා ෂඩ් දශමය පරිවර්තන", "https://www.youtube.com/watch?v=LpuPe81bc2w", 28, "Step-by-step shortcuts for O/L exam number system conversions with worked examples.", 1, 1),
        ("ict-ol-10-11", "Module 2: Web Design", "2. HTML Forms, Tables & Styling Basics", "HTML වගු, පෝරම සහ මූලික හැඩගැන්වීම", "https://www.youtube.com/watch?v=UB1O30fR-EE", 30, "Build your first structured HTML webpage from scratch for Grade 10/11 practicals.", 2, 0),
        ("ict-ol-10-11", "Module 3: Databases", "3. Database Design & SQL Queries", "දත්ත සමුදාය සහ SQL විමසුම්", "https://www.youtube.com/watch?v=HXV3zeQKqGY", 32, "Understand Primary Keys, Foreign Keys, and writing SELECT / INSERT queries confidently.", 3, 0),
        # Robotics
        ("robotics-lab", "Module 1: Foundations", "1. Intro to Arduino, Breadboards & LEDs", "Arduino, Breadboard සහ LED හැඳින්වීම", "https://www.youtube.com/watch?v=fJWR7dBuc18", 24, "Wire your very first blinking LED circuit and understand resistors and digital pins.", 1, 1),
        ("robotics-lab", "Module 2: Sensors", "2. Ultrasonic Distance Sensor & Buzzer Bot", "Ultrasonic සංවේදකය භාවිතය", "https://www.youtube.com/watch?v=nL34zDTPkcs", 26, "Measure distance in centimeters using HC-SR04 and trigger alerts like an obstacle-avoiding robot.", 2, 0),
        # MS Office
        ("ms-office-pro", "Module 1: Microsoft Word", "1. Professional Letters & Page Layout", "වෘත්තීය ලිපි සහ පිටු සැකසීම", "https://www.youtube.com/watch?v=S-nHYzK-BVg", 20, "Headers, footers, styles, tables, and print-ready formatting in Microsoft Word.", 1, 1),
        ("ms-office-pro", "Module 2: Microsoft Excel", "2. Excel Formulas, IF Function & Charts", "Excel සූත්‍ර සහ ප්‍රස්ථාර", "https://www.youtube.com/watch?v=Vl0H-qTclOg", 27, "Create student mark sheets using SUM, AVERAGE, MAX, MIN, IF, and visual bar charts.", 2, 0),
        # Internet & Email
        ("internet-email", "Module 1: Smart Web", "1. Safe Browsing & Professional Gmail", "ආරක්ෂිත අන්තර්ජාලය සහ Gmail", "https://www.youtube.com/watch?v=aR5N2Jl8k14", 16, "Write polite emails with subjects, CC/BCC, attachments, and spot phishing messages easily.", 1, 1),
        # Junior ICT
        ("ict-junior-6-9", "Module 1: Scratch Coding", "1. Make Your First Animation in Scratch", "Scratch මගින් පළමු සජීවීකරණය", "https://www.youtube.com/watch?v=jXUZaf5D12A", 20, "Learn loops, events, and motion blocks by animating your own interactive story.", 1, 1),
        # Kids ICT
        ("ict-kids-1-5", "Module 1: Computer Friends", "1. Parts of a Computer & Fun Typing", "පරිගණකයේ කොටස් සහ යතුරුලියනය", "https://www.youtube.com/watch?v=Cu3R5it4cQs", 14, "Colorful introduction to monitor, keyboard, mouse, CPU, and how to sit safely at the computer.", 1, 1),
    ]
    lesson_ids = []
    for slug, mod, title, title_si, yurl, dur, summary, order, free in lessons_data:
        cur = conn.execute(
            """INSERT INTO lessons (course_id, module_name, title, title_si, youtube_url, youtube_id, duration_mins, summary, notes_url, sort_order, is_free_preview, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?)""",
            (course_ids[slug], mod, title, title_si, yurl, extract_youtube_id(yurl), dur, summary, order, free, ts),
        )
        lesson_ids.append((slug, cur.lastrowid))

    # Demo completed lessons for Kavindu (id=2) on Google Workspace (all 3 completed!) and O/L ICT (2 completed)
    gw_lessons = [lid for slug, lid in lesson_ids if slug == "google-workspace"]
    ol_lessons = [lid for slug, lid in lesson_ids if slug == "ict-ol-10-11"]
    for lid in gw_lessons:
        conn.execute(
            "INSERT OR IGNORE INTO lesson_progress (user_id, lesson_id, completed, completed_at) VALUES (2, ?, 1, ?)",
            (lid, ts),
        )
    for lid in ol_lessons[:2]:
        conn.execute(
            "INSERT OR IGNORE INTO lesson_progress (user_id, lesson_id, completed, completed_at) VALUES (2, ?, 1, ?)",
            (lid, ts),
        )
    # Tharushi (id=3) completed 1 Google Workspace lesson
    conn.execute(
        "INSERT OR IGNORE INTO lesson_progress (user_id, lesson_id, completed, completed_at) VALUES (3, ?, 1, ?)",
        (gw_lessons[0], ts),
    )

    # Quizzes
    q1 = conn.execute(
        """INSERT INTO quizzes (course_id, lesson_id, title, description, pass_score, time_limit_mins, created_at)
           VALUES (?, ?, ?, ?, 60, 10, ?)""",
        (course_ids["google-workspace"], gw_lessons[0], "Google Workspace Mastery Check", "Quick 4-question check covering Drive, Docs, Sheets & Forms.", ts),
    ).lastrowid
    conn.executemany(
        """INSERT INTO quiz_questions (quiz_id, question, option_a, option_b, option_c, option_d, correct_option, explanation, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        [
            (q1, "Which Google Workspace app is best for creating auto-graded quizzes?", "Google Drive", "Google Docs", "Google Forms", "Google Slides", "C", "Google Forms has a built-in Quiz mode with automatic scoring.", 1),
            (q1, "What permission lets a friend read your Google Drive file without changing it?", "Editor", "Viewer", "Owner", "Admin", "B", "Viewer allows read-only access without editing rights.", 2),
            (q1, "Which symbol starts every formula in Google Sheets?", "#", "$", "=", "@", "C", "Every formula in Google Sheets and Excel starts with an equals sign (=).", 3),
            (q1, "Where are your Google Docs, Sheets, and Slides files stored safely?", "Only on your mouse", "Google Drive cloud", "Desktop recycle bin", "USB only", "B", "All Workspace files are automatically saved to Google Drive in the cloud.", 4),
        ],
    )

    q2 = conn.execute(
        """INSERT INTO quizzes (course_id, lesson_id, title, description, pass_score, time_limit_mins, created_at)
           VALUES (?, ?, ?, ?, 60, 10, ?)""",
        (course_ids["ict-ol-10-11"], ol_lessons[0], "O/L ICT Number Systems Quiz", "Test your speed on binary and hexadecimal conversions.", ts),
    ).lastrowid
    conn.executemany(
        """INSERT INTO quiz_questions (quiz_id, question, option_a, option_b, option_c, option_d, correct_option, explanation, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        [
            (q2, "What is the decimal value of binary 1010?", "8", "9", "10", "12", "C", "1×8 + 0×4 + 1×2 + 0×1 = 10.", 1),
            (q2, "Which base is the Hexadecimal number system?", "Base 2", "Base 8", "Base 10", "Base 16", "D", "Hexadecimal uses 16 symbols: 0–9 and A–F.", 2),
            (q2, "In SQL, which command reads records from a table?", "SELECT", "DELETE", "DROP", "UPDATE", "A", "SELECT retrieves data from a database table.", 3),
        ],
    )

    q3 = conn.execute(
        """INSERT INTO quizzes (course_id, lesson_id, title, description, pass_score, time_limit_mins, created_at)
           VALUES (?, ?, ?, ?, 60, 10, ?)""",
        (course_ids["robotics-lab"], None, "Robotics Sensors & Circuits Quiz", "Check your understanding of Arduino pins and ultrasonic sensors.", ts),
    ).lastrowid
    conn.executemany(
        """INSERT INTO quiz_questions (quiz_id, question, option_a, option_b, option_c, option_d, correct_option, explanation, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        [
            (q3, "What component protects an LED from burning out due to excess current?", "Battery", "Resistor", "Buzzer", "Switch", "B", "A resistor limits electric current to protect the LED.", 1),
            (q3, "Which sensor measures distance using sound waves?", "LDR", "HC-SR04 Ultrasonic", "LED", "Servo Motor", "B", "Ultrasonic sensors bounce sound waves to measure distance.", 2),
            (q3, "In Arduino, which function runs continuously in a cycle?", "setup()", "loop()", "start()", "repeat()", "B", "setup() runs once at power-on; loop() runs repeatedly.", 3),
        ],
    )

    # Seed Kavindu's passed quiz attempt on Google Workspace
    conn.execute(
        """INSERT INTO quiz_attempts (quiz_id, user_id, score_pct, correct_count, total_count, passed, answers_json, attempted_at)
           VALUES (?, 2, 100, 4, 4, 1, '{"1":"C","2":"B","3":"C","4":"B"}', ?)""",
        (q1, ts),
    )

    # Assignments
    a1 = conn.execute(
        """INSERT INTO assignments (course_id, lesson_id, title, instructions, due_date, max_marks, created_at)
           VALUES (?, ?, ?, ?, ?, 100, ?)""",
        (course_ids["google-workspace"], gw_lessons[2], "Create a Mini School Survey (Google Forms + Sheets)",
         "Create a 5-question survey in Google Forms, link responses to a Google Sheet, and paste your shareable link below.", "2026-12-30", ts),
    ).lastrowid
    a2 = conn.execute(
        """INSERT INTO assignments (course_id, lesson_id, title, instructions, due_date, max_marks, created_at)
           VALUES (?, ?, ?, ?, ?, 100, ?)""",
        (course_ids["ict-ol-10-11"], ol_lessons[1], "Build a Personal Profile Webpage (HTML)",
         "Create an HTML page containing your name, a table of subjects, and an inquiry form. Share the code or Drive link.", "2027-01-05", ts),
    ).lastrowid
    conn.execute(
        """INSERT INTO assignments (course_id, lesson_id, title, instructions, due_date, max_marks, created_at)
           VALUES (?, ?, ?, ?, ?, 100, ?)""",
        (course_ids["ms-office-pro"], None, "Student Term Marks Sheet in Excel",
         "Design a clean marks sheet for 5 students using SUM, AVERAGE, IF (Pass/Fail), and a bar chart.", "2027-01-10", ts),
    )

    # Kavindu submitted & graded assignment for Google Workspace
    conn.execute(
        """INSERT INTO assignment_submissions (assignment_id, user_id, submission_text, submission_url, status, marks, feedback, submitted_at, graded_at)
           VALUES (?, 2, 'Created a 6-question ICT feedback form and linked live chart sheet.', 'https://docs.google.com/forms/example', 'graded', 94, 'Excellent layout and clean formulas! Ready for certificate.', ?, ?)""",
        (a1, ts, ts),
    )
    # Nethmi submitted HTML assignment waiting for teacher grading
    conn.execute(
        """INSERT INTO assignment_submissions (assignment_id, user_id, submission_text, submission_url, status, marks, feedback, submitted_at)
           VALUES (?, 5, 'Completed my HTML page with subjects table and styled form.', 'https://drive.google.com/file/example-html', 'submitted', NULL, '', ?)""",
        (a2, ts),
    )

    # Timetable (weekly schedule — Physical & Online)
    tt_rows = [
        (course_ids["ict-kids-1-5"], "Grade 1 – 5 ICT Kids", "Grade 1 – 5", "Saturday", "08:30", "10:00", "Physical", "NK Academy Main Lab", "Bring drawing book & pencil"),
        (course_ids["ict-junior-6-9"], "Grade 6 – 9 Junior ICT", "Grade 6 – 9", "Saturday", "10:30", "12:30", "Physical", "NK Academy Main Lab", "Practical session: Scratch"),
        (course_ids["ict-ol-10-11"], "Grade 10 – 11 O/L ICT", "Grade 10 – 11", "Saturday", "14:00", "16:30", "Physical", "NK Academy Hall A", "Past paper discussion 2024"),
        (course_ids["robotics-lab"], "Robotics & Electronics Club", "Grade 3 – 11", "Sunday", "09:00", "11:00", "Physical", "NK Robotics Bench", "Arduino kits provided in class"),
        (course_ids["google-workspace"], "Google Workspace Live Batch", "All Grades", "Tuesday", "18:30", "20:00", "Online", "https://meet.google.com/nka-live", "Keep Gmail logged in"),
        (course_ids["ms-office-pro"], "MS Office Mastery", "Grade 4 – Adults", "Wednesday", "18:30", "20:00", "Online", "https://meet.google.com/nka-office", "Excel practice file in LMS"),
        (course_ids["ict-ol-10-11"], "O/L ICT Revision (Online)", "Grade 10 – 11", "Thursday", "19:00", "20:30", "Online", "https://meet.google.com/nka-ol", "SQL & HTML live coding"),
        (course_ids["internet-email"], "Internet & Email Workshop", "All Grades", "Friday", "17:30", "18:45", "Online", "https://meet.google.com/nka-web", "Live demo + safety quiz"),
    ]
    conn.executemany(
        """INSERT INTO timetable (course_id, title, grade_label, day_of_week, start_time, end_time, mode, location_or_link, teacher_note, is_active, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)""",
        [(*row, ts) for row in tt_rows],
    )

    # Announcements
    ann_rows = [
        (
            "New Batch Open: Robotics & Google Workspace 2027",
            "නව කණ්ඩායම් ආරම්භය: රොබෝටික්ස් සහ Google Workspace",
            "Registrations are now open for both Physical Lab and Live Online batches! Limited seats for hands-on Robotics kits. Call or WhatsApp 071 2537212 to reserve your spot.",
            "භෞතික සහ Online යන දෙයාකාරයෙන්ම නව පන්ති සඳහා ලියාපදිංචි විය හැක. වැඩි විස්තර සඳහා 071 2537212 අමතන්න.",
            "important", None, "All", 1, ts,
        ),
        (
            "O/L ICT Special Paper Class — This Saturday",
            "සා/පෙළ ICT විශේෂ ප්‍රශ්න පත්‍ර පන්තිය — මේ සෙනසුරාදා",
            "Grade 10 & 11 students should bring the printed SQL & HTML worksheet. Online recording will be uploaded to the LMS after class.",
            "10 සහ 11 ශ්‍රේණි සිසුන් SQL & HTML අභ්‍යාස පත්‍රිකාව රැගෙන එන්න. පන්තියෙන් පසු වීඩියෝව LMS වෙත එක් කෙරේ.",
            "urgent", course_ids["ict-ol-10-11"], "All", 1, ts,
        ),
        (
            "New YouTube Video Lessons Uploaded",
            "නව YouTube වීඩියෝ පාඩම් LMS වෙත එක් කරන ලදී",
            "Check your LMS portal! New video lessons, practice quizzes, and assignments are ready. Complete them to unlock your badge and request your teacher-approved certificate.",
            "ඔබගේ LMS ගිණුම පරීක්ෂා කරන්න. පාඩම්, ප්‍රශ්නාවලි සහ පැවරුම් සම්පූර්ණ කර ඔබගේ ලාංඡන සහ සහතිකපත් ලබා ගන්න.",
            "normal", None, "All", 0, ts,
        ),
    ]
    conn.executemany(
        """INSERT INTO announcements (title, title_si, body, body_si, priority, target_course_id, target_mode, is_pinned, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        ann_rows,
    )

    # Seed badges earned by Kavindu & Tharushi
    conn.execute("INSERT OR IGNORE INTO student_badges (user_id, badge_id, course_id, note, awarded_at) VALUES (2, ?, ?, 'First lesson completed!', ?)", (badge_ids["first-lesson"], course_ids["google-workspace"], ts))
    conn.execute("INSERT OR IGNORE INTO student_badges (user_id, badge_id, course_id, note, awarded_at) VALUES (2, ?, ?, 'Scored 100% in Google Workspace Quiz!', ?)", (badge_ids["quiz-whiz"], course_ids["google-workspace"], ts))
    conn.execute("INSERT OR IGNORE INTO student_badges (user_id, badge_id, course_id, note, awarded_at) VALUES (2, ?, ?, 'Scored 94/100 on Survey Assignment!', ?)", (badge_ids["assignment-star"], course_ids["google-workspace"], ts))
    conn.execute("INSERT OR IGNORE INTO student_badges (user_id, badge_id, course_id, note, awarded_at) VALUES (2, ?, ?, 'Completed 5 video lessons!', ?)", (badge_ids["dedicated-learner"], course_ids["google-workspace"], ts))
    conn.execute("INSERT OR IGNORE INTO student_badges (user_id, badge_id, course_id, note, awarded_at) VALUES (3, ?, ?, 'Started Google Workspace journey!', ?)", (badge_ids["first-lesson"], course_ids["google-workspace"], ts))

    # Certificates: 1 pending approval (Kavindu - Google Workspace) + 1 already approved demo (Nethmi - MS Office) so user sees BOTH states immediately!
    conn.execute(
        """INSERT INTO certificates (cert_code, user_id, course_id, status, grade_label, score_avg, teacher_note, approved_by, issued_date, requested_at)
           VALUES ('NKA-2026-0001', 2, ?, 'pending', 'Distinction', 97, 'Completed all lessons, scored 100% on quiz & 94/100 on assignment.', '', '', ?)""",
        (course_ids["google-workspace"], ts),
    )
    conn.execute(
        """INSERT INTO certificates (cert_code, user_id, course_id, status, grade_label, score_avg, teacher_note, approved_by, issued_date, requested_at, approved_at)
           VALUES ('NKA-2026-0002', 5, ?, 'approved', 'Distinction', 92, 'Outstanding MS Word, Excel & PowerPoint practical skills.', 'Nuwan Kumara', ?, ?, ?)""",
        (course_ids["ms-office-pro"], today, ts, ts),
    )
    conn.execute(
        "INSERT OR IGNORE INTO student_badges (user_id, badge_id, course_id, note, awarded_at) VALUES (5, ?, ?, 'Approved MS Office Master!', ?)",
        (badge_ids["office-master"], course_ids["ms-office-pro"], ts),
    )

    # Sample WhatsApp log
    conn.execute(
        """INSERT INTO whatsapp_logs (title, message, recipient_count, recipients_json, channel, created_at)
           VALUES (?, ?, 2, ?, 'Group Copy', ?)""",
        (
            "Saturday Class Reminder",
            "Hello Parents & Students! Reminder: Saturday ICT classes run on normal schedule at NK Academy. Please bring your notebooks. — NK Academy | 071 2537212",
            json.dumps(["Kavindu Perera", "Dineth Jayawardena"]),
            ts,
        ),
    )

    # Sample Inquiry
    conn.execute(
        """INSERT INTO inquiries (student_name, parent_name, phone, email, grade, course_interest, mode, message, status, created_at)
           VALUES ('Oshada Wickramasinghe', 'Chaminda Wickramasinghe', '071 8899123', 'chaminda@example.com', 'Grade 7', 'Robotics & Electronics', 'Physical', 'Would like to join the Sunday morning robotics batch.', 'new', ?)""",
        (ts,),
    )

    conn.commit()

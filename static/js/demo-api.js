/* NK Academy — Browser-local Demo API (activates automatically on GitHub Pages)
   When running via `python3 server.py`, the real Python + SQLite backend is used. */

(function () {
  const STORE_KEY = "nk_academy_demo_v1";
  const DAYS_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const nowStr = () => new Date().toISOString().slice(0, 19).replace("T", " ");
  const todayStr = () => new Date().toISOString().slice(0, 10);

  function extractYtId(url) {
    if (!url) return "";
    const s = String(url).trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    const m = s.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/) || s.match(/[?&]v=([A-Za-z0-9_-]{11})/);
    return m ? m[1] : "";
  }

  function normPhone(phone) {
    const d = String(phone || "").replace(/\D/g, "");
    if (d.startsWith("94") && d.length === 11) return d;
    if (d.startsWith("0") && d.length === 10) return "94" + d.slice(1);
    if (d.length === 9 && d.startsWith("7")) return "94" + d;
    return d;
  }

  function seedState() {
    const ts = nowStr();
    const today = todayStr();
    return {
      settings: {
        academy_name: "NK Academy",
        tagline: "Building Tomorrow's Tech Leaders Today",
        tagline_si: "හෙට දවසේ තාක්ෂණ නායකයින් අද නිර්මාණය කරමු",
        phone_1: "071 2537212",
        phone_2: "071 2537210",
        email: "mailtonke@gmail.com",
        address: "Physical Lab & Live Online Classes — Sri Lanka",
        teacher_name: "Nuwan Kumara",
        teacher_title: "Founder & Senior ICT / Robotics Instructor",
        whatsapp_footer: "— NK Academy | 071 2537212 / 071 2537210",
      },
      users: [
        { id: 1, student_code: "NKA-ADMIN", name: "NK Academy Teacher", email: "mailtonke@gmail.com", password: "nkadmin123", role: "admin", phone: "071 2537212", parent_name: "", grade: "Instructor", mode: "Both", avatar_color: "#1B1464", created_at: ts },
        { id: 2, student_code: "NKA-S001", name: "Kavindu Perera", email: "kavindu@student.nk", password: "student123", role: "student", phone: "071 4521001", parent_name: "Nimal Perera", grade: "Grade 10", mode: "Both", avatar_color: "#0EA5E9", created_at: ts },
        { id: 3, student_code: "NKA-S002", name: "Tharushi Silva", email: "tharushi@student.nk", password: "student123", role: "student", phone: "071 4521002", parent_name: "Kamani Silva", grade: "Grade 8", mode: "Online", avatar_color: "#8B5CF6", created_at: ts },
        { id: 4, student_code: "NKA-S003", name: "Dineth Jayawardena", email: "dineth@student.nk", password: "student123", role: "student", phone: "071 4521003", parent_name: "Roshan Jayawardena", grade: "Grade 6", mode: "Physical", avatar_color: "#10B981", created_at: ts },
        { id: 5, student_code: "NKA-S004", name: "Nethmi Fernando", email: "nethmi@student.nk", password: "student123", role: "student", phone: "071 4521004", parent_name: "Malini Fernando", grade: "Grade 11", mode: "Both", avatar_color: "#F59E0B", created_at: ts },
        { id: 6, student_code: "NKA-S005", name: "Sahan Bandara", email: "sahan@student.nk", password: "student123", role: "student", phone: "071 4521005", parent_name: "Upul Bandara", grade: "Grade 4", mode: "Physical", avatar_color: "#EC4899", created_at: ts },
      ],
      sessions: {},
      badges: [
        { id: 1, slug: "first-lesson", name: "First Step Explorer", name_si: "පළමු පියවර", description: "Watched and completed your very first video lesson.", icon: "play", color: "#0EA5E9" },
        { id: 2, slug: "quiz-whiz", name: "Quiz Whiz", name_si: "ප්‍රශ්නාවලි දක්ෂයා", description: "Scored 60% or higher on a course quiz.", icon: "zap", color: "#8B5CF6" },
        { id: 3, slug: "assignment-star", name: "Assignment Star", name_si: "පැවරුම් තරුව", description: "Submitted and earned marks on a practical assignment.", icon: "star", color: "#F59E0B" },
        { id: 4, slug: "ict-champion", name: "ICT Champion", name_si: "ICT ශූරයා", description: "Completed an ICT course with teacher approval.", icon: "cpu", color: "#1B1464" },
        { id: 5, slug: "robotics-builder", name: "Robotics Builder", name_si: "රොබෝටික්ස් නිර්මාපක", description: "Built skills in circuits, sensors, and coding robots.", icon: "bot", color: "#06B6D4" },
        { id: 6, slug: "office-master", name: "MS Office Master", name_si: "MS Office ප්‍රවීණයා", description: "Mastered Word, Excel, and PowerPoint essentials.", icon: "file", color: "#2563EB" },
        { id: 7, slug: "google-pro", name: "Google Workspace Pro", name_si: "Google Workspace ප්‍රවීණයා", description: "Mastered Drive, Docs, Sheets, Slides & Forms.", icon: "cloud", color: "#10B981" },
        { id: 8, slug: "internet-ninja", name: "Safe Internet Navigator", name_si: "ආරක්ෂිත අන්තර්ජාල ගවේෂක", description: "Learned smart browsing, email etiquette & cyber safety.", icon: "shield", color: "#EC4899" },
        { id: 9, slug: "dedicated-learner", name: "5-Lesson Streak", name_si: "පාඩම් 5ක දක්ෂයා", description: "Completed 5 or more video lessons on NK Academy LMS.", icon: "flame", color: "#F97316" },
      ],
      courses: [
        { id: 1, slug: "ict-kids-1-5", title: "ICT Kids Explorer (Grade 1 – 5)", title_si: "ළමා ICT ගවේෂක (1 – 5 ශ්‍රේණි)", category: "ICT", grade_range: "Grade 1 – 5", mode: "Physical & Online", duration_weeks: 12, fee_lkr: 2000, description: "Fun, visual, activity-based computer skills designed for primary students. Build confidence with typing, drawing, mouse control, and safe digital habits.", description_si: "ප්‍රාථමික සිසුන් සඳහා ක්‍රියාකාරකම් මගින් පරිගණක දැනුම, යතුරුලියනය සහ ආරක්ෂිත ඩිජිටල් පුරුදු.", highlights: ["Mouse & keyboard mastery", "Paint & creative digital art", "Fun logic & ScratchJr games", "Digital safety basics"], badge_id: 4, accent_color: "#0EA5E9", sort_order: 1 },
        { id: 2, slug: "ict-junior-6-9", title: "Junior ICT (Grade 6 – 9)", title_si: "කනිෂ්ඨ ICT (6 – 9 ශ්‍රේණි)", category: "ICT", grade_range: "Grade 6 – 9", mode: "Physical & Online", duration_weeks: 16, fee_lkr: 2500, description: "Complete school syllabus ICT with hands-on practicals covering computer architecture, Scratch coding, spreadsheets, web basics, and term test preparation.", description_si: "පාසල් විෂය නිර්දේශයට අනුකූල ප්‍රායෝගික පුහුණුව, Scratch වැඩසටහන්කරණය සහ වාර විභාග සූදානම.", highlights: ["School syllabus + past papers", "Scratch visual programming", "Number systems & logic basics", "Live practical demos"], badge_id: 4, accent_color: "#6366F1", sort_order: 2 },
        { id: 3, slug: "ict-ol-10-11", title: "O/L ICT Mastery (Grade 10 – 11)", title_si: "සා/පෙළ ICT විශිෂ්ටත්වය (10 – 11 ශ්‍රේණි)", category: "ICT", grade_range: "Grade 10 – 11", mode: "Physical & Online", duration_weeks: 24, fee_lkr: 3000, description: "Exam-focused Ordinary Level ICT program covering Python/Pascal logic, SQL databases, HTML web design, networking, and structured past-paper discussions.", description_si: "විභාග ඉලක්ක කරගත් සා/පෙළ ICT — දත්ත සමුදාය, HTML, ජාලකරණය, ක්‍රමලේඛනය සහ ප්‍රශ්න පත්‍ර සාකච්ඡාව.", highlights: ["Full syllabus + model papers", "SQL, HTML & flowchart coding", "Weekly quizzes & feedback", "A-pass exam strategy"], badge_id: 4, accent_color: "#1B1464", sort_order: 3 },
        { id: 4, slug: "robotics-lab", title: "Robotics & Electronics", title_si: "රොබෝටික්ස් සහ ඉලෙක්ට්‍රොනික විද්‍යාව", category: "Robotics", grade_range: "Grade 3 – 11", mode: "Physical & Online", duration_weeks: 12, fee_lkr: 3500, description: "Learn how real robots think and move! Explore sensors, LEDs, Arduino circuits, motor control, and beginner coding with real project challenges.", description_si: "සංවේදක, Arduino පරිපථ, මෝටර් පාලනය සහ කේතීකරණය මගින් සැබෑ රොබෝ ව්‍යාපෘති නිර්මාණය කරන්න.", highlights: ["Hands-on Arduino & sensors", "Line-follower & obstacle bot", "Circuit simulation for online learners", "Project showcase & badge"], badge_id: 5, accent_color: "#06B6D4", sort_order: 4 },
        { id: 5, slug: "ms-office-pro", title: "MS Office Mastery", title_si: "MS Office සම්පූර්ණ පාඨමාලාව", category: "Productivity", grade_range: "Grade 4 – Adults", mode: "Physical & Online", duration_weeks: 8, fee_lkr: 3000, description: "Practical mastery of Microsoft Word, Excel formulas & charts, PowerPoint presentations, and smart formatting for school projects and office work.", description_si: "පාසල් ව්‍යාපෘති සහ කාර්යාල වැඩ සඳහා Word, Excel, PowerPoint ප්‍රායෝගික පුහුණුව.", highlights: ["Word letters, reports & tables", "Excel formulas, charts & budgets", "PowerPoint slide design", "Certificate with distinction"], badge_id: 6, accent_color: "#2563EB", sort_order: 5 },
        { id: 6, slug: "internet-email", title: "Internet & Email Essentials", title_si: "අන්තර්ජාලය සහ විද්‍යුත් තැපෑල", category: "Digital Skills", grade_range: "All Grades", mode: "Physical & Online", duration_weeks: 6, fee_lkr: 2000, description: "Navigate the web smartly and safely. Learn effective searching, professional email writing, attachments, cloud backups, and avoiding online scams.", description_si: "ආරක්ෂිතව අන්තර්ජාලය භාවිතය, වෘත්තීය email ලිවීම සහ online ආරක්ෂාව.", highlights: ["Smart Google search tips", "Gmail etiquette & attachments", "Password & cyber safety", "Online learning tools"], badge_id: 8, accent_color: "#EC4899", sort_order: 6 },
        { id: 7, slug: "google-workspace", title: "Google Workspace Pro", title_si: "Google Workspace (Drive, Docs, Sheets, Slides, Forms)", category: "Google Workspace", grade_range: "Grade 5 – Adults", mode: "Physical & Online", duration_weeks: 10, fee_lkr: 2800, description: "Master all 5 essential Google Workspace apps — Drive, Docs, Sheets, Slides, and Forms — with real collaborative team workflows and quiz creation.", description_si: "Drive, Docs, Sheets, Slides සහ Forms යන Google Workspace මෙවලම් 5ම ප්‍රායෝගිකව ඉගෙන ගන්න.", highlights: ["Google Drive cloud organization", "Docs & Slides collaboration", "Sheets formulas & dashboards", "Forms surveys & auto-quizzes"], badge_id: 7, accent_color: "#10B981", sort_order: 7 },
      ],
      enrollments: [
        { user_id: 2, course_id: 3 }, { user_id: 2, course_id: 4 }, { user_id: 2, course_id: 7 },
        { user_id: 3, course_id: 2 }, { user_id: 3, course_id: 7 }, { user_id: 3, course_id: 6 },
        { user_id: 4, course_id: 2 }, { user_id: 4, course_id: 4 },
        { user_id: 5, course_id: 3 }, { user_id: 5, course_id: 5 },
        { user_id: 6, course_id: 1 },
      ],
      lessons: [
        { id: 1, course_id: 7, module_name: "Module 1: Cloud Basics", title: "1. Google Drive Organization & Sharing", title_si: "Google Drive ගොනු සංවිධානය සහ බෙදාගැනීම", youtube_url: "https://www.youtube.com/watch?v=xO44o1G4T50", youtube_id: "xO44o1G4T50", duration_mins: 18, summary: "Learn how to create folders, upload assignments, set viewer/editor permissions, and keep files organized.", notes_url: "", sort_order: 1 },
        { id: 2, course_id: 7, module_name: "Module 2: Documents & Slides", title: "2. Google Docs Formatting for School Reports", title_si: "Google Docs මගින් වාර්තා සැකසීම", youtube_url: "https://www.youtube.com/watch?v=z9bZufPHFLU", youtube_id: "z9bZufPHFLU", duration_mins: 22, summary: "Master headings, tables, images, comments, and exporting clean PDFs directly from Google Docs.", notes_url: "", sort_order: 2 },
        { id: 3, course_id: 7, module_name: "Module 3: Sheets & Forms", title: "3. Google Sheets Formulas & Google Forms Quizzes", title_si: "Google Sheets සූත්‍ර සහ Forms ප්‍රශ්නාවලි", youtube_url: "https://www.youtube.com/watch?v=N2aX2E8j5fM", youtube_id: "N2aX2E8j5fM", duration_mins: 25, summary: "Use SUM, AVERAGE, charts in Sheets and build auto-grading quizzes with Google Forms.", notes_url: "", sort_order: 3 },
        { id: 4, course_id: 3, module_name: "Module 1: Number Systems", title: "1. Binary, Octal & Hexadecimal Conversions", title_si: "ද්විමය, අෂ්ටමය හා ෂඩ් දශමය පරිවර්තන", youtube_url: "https://www.youtube.com/watch?v=LpuPe81bc2w", youtube_id: "LpuPe81bc2w", duration_mins: 28, summary: "Step-by-step shortcuts for O/L exam number system conversions with worked examples.", notes_url: "", sort_order: 1 },
        { id: 5, course_id: 3, module_name: "Module 2: Web Design", title: "2. HTML Forms, Tables & Styling Basics", title_si: "HTML වගු, පෝරම සහ මූලික හැඩගැන්වීම", youtube_url: "https://www.youtube.com/watch?v=UB1O30fR-EE", youtube_id: "UB1O30fR-EE", duration_mins: 30, summary: "Build your first structured HTML webpage from scratch for Grade 10/11 practicals.", notes_url: "", sort_order: 2 },
        { id: 6, course_id: 3, module_name: "Module 3: Databases", title: "3. Database Design & SQL Queries", title_si: "දත්ත සමුදාය සහ SQL විමසුම්", youtube_url: "https://www.youtube.com/watch?v=HXV3zeQKqGY", youtube_id: "HXV3zeQKqGY", duration_mins: 32, summary: "Understand Primary Keys, Foreign Keys, and writing SELECT / INSERT queries confidently.", notes_url: "", sort_order: 3 },
        { id: 7, course_id: 4, module_name: "Module 1: Foundations", title: "1. Intro to Arduino, Breadboards & LEDs", title_si: "Arduino, Breadboard සහ LED හැඳින්වීම", youtube_url: "https://www.youtube.com/watch?v=fJWR7dBuc18", youtube_id: "fJWR7dBuc18", duration_mins: 24, summary: "Wire your very first blinking LED circuit and understand resistors and digital pins.", notes_url: "", sort_order: 1 },
        { id: 8, course_id: 4, module_name: "Module 2: Sensors", title: "2. Ultrasonic Distance Sensor & Buzzer Bot", title_si: "Ultrasonic සංවේදකය භාවිතය", youtube_url: "https://www.youtube.com/watch?v=nL34zDTPkcs", youtube_id: "nL34zDTPkcs", duration_mins: 26, summary: "Measure distance in centimeters using HC-SR04 and trigger alerts.", notes_url: "", sort_order: 2 },
        { id: 9, course_id: 5, module_name: "Module 1: Microsoft Word", title: "1. Professional Letters & Page Layout", title_si: "වෘත්තීය ලිපි සහ පිටු සැකසීම", youtube_url: "https://www.youtube.com/watch?v=S-nHYzK-BVg", youtube_id: "S-nHYzK-BVg", duration_mins: 20, summary: "Headers, footers, styles, tables, and print-ready formatting in Microsoft Word.", notes_url: "", sort_order: 1 },
        { id: 10, course_id: 5, module_name: "Module 2: Microsoft Excel", title: "2. Excel Formulas, IF Function & Charts", title_si: "Excel සූත්‍ර සහ ප්‍රස්ථාර", youtube_url: "https://www.youtube.com/watch?v=Vl0H-qTclOg", youtube_id: "Vl0H-qTclOg", duration_mins: 27, summary: "Create student mark sheets using SUM, AVERAGE, MAX, MIN, IF, and visual charts.", notes_url: "", sort_order: 2 },
        { id: 11, course_id: 6, module_name: "Module 1: Smart Web", title: "1. Safe Browsing & Professional Gmail", title_si: "ආරක්ෂිත අන්තර්ජාලය සහ Gmail", youtube_url: "https://www.youtube.com/watch?v=aR5N2Jl8k14", youtube_id: "aR5N2Jl8k14", duration_mins: 16, summary: "Write polite emails with subjects, CC/BCC, attachments, and spot phishing messages.", notes_url: "", sort_order: 1 },
        { id: 12, course_id: 2, module_name: "Module 1: Scratch Coding", title: "1. Make Your First Animation in Scratch", title_si: "Scratch මගින් පළමු සජීවීකරණය", youtube_url: "https://www.youtube.com/watch?v=jXUZaf5D12A", youtube_id: "jXUZaf5D12A", duration_mins: 20, summary: "Learn loops, events, and motion blocks by animating your own interactive story.", notes_url: "", sort_order: 1 },
        { id: 13, course_id: 1, module_name: "Module 1: Computer Friends", title: "1. Parts of a Computer & Fun Typing", title_si: "පරිගණකයේ කොටස් සහ යතුරුලියනය", youtube_url: "https://www.youtube.com/watch?v=Cu3R5it4cQs", youtube_id: "Cu3R5it4cQs", duration_mins: 14, summary: "Colorful introduction to monitor, keyboard, mouse, CPU, and safe computer habits.", notes_url: "", sort_order: 1 },
      ],
      lesson_progress: [
        { user_id: 2, lesson_id: 1, completed: 1, completed_at: ts },
        { user_id: 2, lesson_id: 2, completed: 1, completed_at: ts },
        { user_id: 2, lesson_id: 3, completed: 1, completed_at: ts },
        { user_id: 2, lesson_id: 4, completed: 1, completed_at: ts },
        { user_id: 2, lesson_id: 5, completed: 1, completed_at: ts },
        { user_id: 3, lesson_id: 1, completed: 1, completed_at: ts },
      ],
      quizzes: [
        {
          id: 1, course_id: 7, title: "Google Workspace Mastery Check", description: "Quick 4-question check covering Drive, Docs, Sheets & Forms.", pass_score: 60, time_limit_mins: 10,
          questions: [
            { id: 1, quiz_id: 1, question: "Which Google Workspace app is best for creating auto-graded quizzes?", option_a: "Google Drive", option_b: "Google Docs", option_c: "Google Forms", option_d: "Google Slides", correct_option: "C", explanation: "Google Forms has a built-in Quiz mode with automatic scoring." },
            { id: 2, quiz_id: 1, question: "What permission lets a friend read your Google Drive file without changing it?", option_a: "Editor", option_b: "Viewer", option_c: "Owner", option_d: "Admin", correct_option: "B", explanation: "Viewer allows read-only access without editing rights." },
            { id: 3, quiz_id: 1, question: "Which symbol starts every formula in Google Sheets?", option_a: "#", option_b: "$", option_c: "=", option_d: "@", correct_option: "C", explanation: "Every formula in Google Sheets and Excel starts with an equals sign (=)." },
            { id: 4, quiz_id: 1, question: "Where are your Google Docs, Sheets, and Slides files stored safely?", option_a: "Only on your mouse", option_b: "Google Drive cloud", option_c: "Desktop recycle bin", option_d: "USB only", correct_option: "B", explanation: "All Workspace files are saved to Google Drive in the cloud." },
          ],
        },
        {
          id: 2, course_id: 3, title: "O/L ICT Number Systems Quiz", description: "Test your speed on binary and hexadecimal conversions.", pass_score: 60, time_limit_mins: 10,
          questions: [
            { id: 5, quiz_id: 2, question: "What is the decimal value of binary 1010?", option_a: "8", option_b: "9", option_c: "10", option_d: "12", correct_option: "C", explanation: "1×8 + 0×4 + 1×2 + 0×1 = 10." },
            { id: 6, quiz_id: 2, question: "Which base is the Hexadecimal number system?", option_a: "Base 2", option_b: "Base 8", option_c: "Base 10", option_d: "Base 16", correct_option: "D", explanation: "Hexadecimal uses 16 symbols: 0–9 and A–F." },
            { id: 7, quiz_id: 2, question: "In SQL, which command reads records from a table?", option_a: "SELECT", option_b: "DELETE", option_c: "DROP", option_d: "UPDATE", correct_option: "A", explanation: "SELECT retrieves data from a database table." },
          ],
        },
        {
          id: 3, course_id: 4, title: "Robotics Sensors & Circuits Quiz", description: "Check your understanding of Arduino pins and ultrasonic sensors.", pass_score: 60, time_limit_mins: 10,
          questions: [
            { id: 8, quiz_id: 3, question: "What component protects an LED from excess current?", option_a: "Battery", option_b: "Resistor", option_c: "Buzzer", option_d: "Switch", correct_option: "B", explanation: "A resistor limits electric current to protect the LED." },
            { id: 9, quiz_id: 3, question: "Which sensor measures distance using sound waves?", option_a: "LDR", option_b: "HC-SR04 Ultrasonic", option_c: "LED", option_d: "Servo Motor", correct_option: "B", explanation: "Ultrasonic sensors bounce sound waves to measure distance." },
            { id: 10, quiz_id: 3, question: "In Arduino, which function runs continuously in a cycle?", option_a: "setup()", option_b: "loop()", option_c: "start()", option_d: "repeat()", correct_option: "B", explanation: "setup() runs once; loop() runs repeatedly." },
          ],
        },
      ],
      quiz_attempts: [
        { id: 1, quiz_id: 1, user_id: 2, score_pct: 100, correct_count: 4, total_count: 4, passed: 1, attempted_at: ts },
      ],
      assignments: [
        { id: 1, course_id: 7, title: "Create a Mini School Survey (Google Forms + Sheets)", instructions: "Create a 5-question survey in Google Forms, link responses to a Google Sheet, and paste your shareable link below.", due_date: "2026-12-30", max_marks: 100 },
        { id: 2, course_id: 3, title: "Build a Personal Profile Webpage (HTML)", instructions: "Create an HTML page containing your name, a table of subjects, and an inquiry form.", due_date: "2027-01-05", max_marks: 100 },
        { id: 3, course_id: 5, title: "Student Term Marks Sheet in Excel", instructions: "Design a clean marks sheet for 5 students using SUM, AVERAGE, IF (Pass/Fail), and a bar chart.", due_date: "2027-01-10", max_marks: 100 },
      ],
      assignment_submissions: [
        { id: 1, assignment_id: 1, user_id: 2, submission_text: "Created a 6-question ICT feedback form and linked live chart sheet.", submission_url: "https://docs.google.com/forms/example", status: "graded", marks: 94, feedback: "Excellent layout and clean formulas! Ready for certificate.", submitted_at: ts, graded_at: ts },
        { id: 2, assignment_id: 2, user_id: 5, submission_text: "Completed my HTML page with subjects table and styled form.", submission_url: "https://drive.google.com/file/example-html", status: "submitted", marks: null, feedback: "", submitted_at: ts },
      ],
      timetable: [
        { id: 1, course_id: 1, title: "Grade 1 – 5 ICT Kids", grade_label: "Grade 1 – 5", day_of_week: "Saturday", start_time: "08:30", end_time: "10:00", mode: "Physical", location_or_link: "NK Academy Main Lab", teacher_note: "Bring drawing book & pencil" },
        { id: 2, course_id: 2, title: "Grade 6 – 9 Junior ICT", grade_label: "Grade 6 – 9", day_of_week: "Saturday", start_time: "10:30", end_time: "12:30", mode: "Physical", location_or_link: "NK Academy Main Lab", teacher_note: "Practical session: Scratch" },
        { id: 3, course_id: 3, title: "Grade 10 – 11 O/L ICT", grade_label: "Grade 10 – 11", day_of_week: "Saturday", start_time: "14:00", end_time: "16:30", mode: "Physical", location_or_link: "NK Academy Hall A", teacher_note: "Past paper discussion 2024" },
        { id: 4, course_id: 4, title: "Robotics & Electronics Club", grade_label: "Grade 3 – 11", day_of_week: "Sunday", start_time: "09:00", end_time: "11:00", mode: "Physical", location_or_link: "NK Robotics Bench", teacher_note: "Arduino kits provided in class" },
        { id: 5, course_id: 7, title: "Google Workspace Live Batch", grade_label: "All Grades", day_of_week: "Tuesday", start_time: "18:30", end_time: "20:00", mode: "Online", location_or_link: "https://meet.google.com/nka-live", teacher_note: "Keep Gmail logged in" },
        { id: 6, course_id: 5, title: "MS Office Mastery", grade_label: "Grade 4 – Adults", day_of_week: "Wednesday", start_time: "18:30", end_time: "20:00", mode: "Online", location_or_link: "https://meet.google.com/nka-office", teacher_note: "Excel practice file in LMS" },
        { id: 7, course_id: 3, title: "O/L ICT Revision (Online)", grade_label: "Grade 10 – 11", day_of_week: "Thursday", start_time: "19:00", end_time: "20:30", mode: "Online", location_or_link: "https://meet.google.com/nka-ol", teacher_note: "SQL & HTML live coding" },
        { id: 8, course_id: 6, title: "Internet & Email Workshop", grade_label: "All Grades", day_of_week: "Friday", start_time: "17:30", end_time: "18:45", mode: "Online", location_or_link: "https://meet.google.com/nka-web", teacher_note: "Live demo + safety quiz" },
      ],
      announcements: [
        { id: 1, title: "New Batch Open: Robotics & Google Workspace 2027", title_si: "නව කණ්ඩායම් ආරම්භය: රොබෝටික්ස් සහ Google Workspace", body: "Registrations are now open for both Physical Lab and Live Online batches! Limited seats for hands-on Robotics kits. Call or WhatsApp 071 2537212 to reserve your spot.", body_si: "භෞතික සහ Online යන දෙයාකාරයෙන්ම නව පන්ති සඳහා ලියාපදිංචි විය හැක. වැඩි විස්තර සඳහා 071 2537212 අමතන්න.", priority: "important", target_course_id: null, target_mode: "All", is_pinned: 1, created_at: ts },
        { id: 2, title: "O/L ICT Special Paper Class — This Saturday", title_si: "සා/පෙළ ICT විශේෂ ප්‍රශ්න පත්‍ර පන්තිය — මේ සෙනසුරාදා", body: "Grade 10 & 11 students should bring the printed SQL & HTML worksheet. Online recording will be uploaded to the LMS after class.", body_si: "10 සහ 11 ශ්‍රේණි සිසුන් SQL & HTML අභ්‍යාස පත්‍රිකාව රැගෙන එන්න. පන්තියෙන් පසු වීඩියෝව LMS වෙත එක් කෙරේ.", priority: "urgent", target_course_id: 3, target_mode: "All", is_pinned: 1, created_at: ts },
        { id: 3, title: "New YouTube Video Lessons Uploaded", title_si: "නව YouTube වීඩියෝ පාඩම් LMS වෙත එක් කරන ලදී", body: "Check your LMS portal! New video lessons, practice quizzes, and assignments are ready. Complete them to unlock your badge and request your teacher-approved certificate.", body_si: "ඔබගේ LMS ගිණුම පරීක්ෂා කරන්න. පාඩම්, ප්‍රශ්නාවලි සහ පැවරුම් සම්පූර්ණ කර ඔබගේ ලාංඡන සහ සහතිකපත් ලබා ගන්න.", priority: "normal", target_course_id: null, target_mode: "All", is_pinned: 0, created_at: ts },
      ],
      student_badges: [
        { id: 1, user_id: 2, badge_id: 1, course_id: 7, note: "First lesson completed!", awarded_at: ts },
        { id: 2, user_id: 2, badge_id: 2, course_id: 7, note: "Scored 100% in Google Workspace Quiz!", awarded_at: ts },
        { id: 3, user_id: 2, badge_id: 3, course_id: 7, note: "Scored 94/100 on Survey Assignment!", awarded_at: ts },
        { id: 4, user_id: 2, badge_id: 9, course_id: 7, note: "Completed 5 video lessons!", awarded_at: ts },
        { id: 5, user_id: 3, badge_id: 1, course_id: 7, note: "Started Google Workspace journey!", awarded_at: ts },
        { id: 6, user_id: 5, badge_id: 6, course_id: 5, note: "Approved MS Office Master!", awarded_at: ts },
      ],
      certificates: [
        { id: 1, cert_code: "NKA-2026-0001", user_id: 2, course_id: 7, status: "pending", grade_label: "Distinction", score_avg: 97, teacher_note: "Completed all lessons, scored 100% on quiz & 94/100 on assignment.", approved_by: "", issued_date: "", requested_at: ts },
        { id: 2, cert_code: "NKA-2026-0002", user_id: 5, course_id: 5, status: "approved", grade_label: "Distinction", score_avg: 92, teacher_note: "Outstanding MS Word, Excel & PowerPoint practical skills.", approved_by: "Nuwan Kumara", issued_date: today, requested_at: ts, approved_at: ts },
      ],
      whatsapp_logs: [
        { id: 1, title: "Saturday Class Reminder", message: "Hello Parents & Students! Reminder: Saturday ICT classes run on normal schedule at NK Academy. — NK Academy | 071 2537212", recipient_count: 2, recipients: ["Kavindu Perera", "Dineth Jayawardena"], channel: "Group Copy", created_at: ts },
      ],
      inquiries: [
        { id: 1, student_name: "Oshada Wickramasinghe", parent_name: "Chaminda Wickramasinghe", phone: "071 8899123", grade: "Grade 7", course_interest: "Robotics & Electronics", mode: "Physical", message: "Would like to join the Sunday morning robotics batch.", status: "new", created_at: ts },
      ],
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    const db = seedState();
    saveDB(db);
    return db;
  }
  function saveDB(db) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch (_) {}
  }
  const nextId = (arr) => arr.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1;
  const cleanUser = (u) => { if (!u) return null; const c = { ...u }; delete c.password; return c; };

  function currentUser(db) {
    const tok = localStorage.getItem("nk_token");
    if (!tok || !db.sessions[tok]) return null;
    return cleanUser(db.users.find((u) => u.id === db.sessions[tok]));
  }

  function courseProgress(db, uid, cid) {
    const cLessons = db.lessons.filter((l) => l.course_id === cid);
    const doneL = cLessons.filter((l) => db.lesson_progress.some((p) => p.user_id === uid && p.lesson_id === l.id && p.completed)).length;
    const cQuizzes = db.quizzes.filter((q) => q.course_id === cid);
    const passedQ = cQuizzes.filter((q) => db.quiz_attempts.some((a) => a.user_id === uid && a.quiz_id === q.id && a.passed)).length;
    const cAssigns = db.assignments.filter((a) => a.course_id === cid);
    const subA = cAssigns.filter((a) => db.assignment_submissions.some((s) => s.user_id === uid && s.assignment_id === a.id)).length;
    const total = cLessons.length + cQuizzes.length + cAssigns.length;
    const done = doneL + passedQ + subA;
    const scores = [];
    cQuizzes.forEach((q) => {
      const atts = db.quiz_attempts.filter((a) => a.user_id === uid && a.quiz_id === q.id);
      if (atts.length) scores.push(Math.max(...atts.map((a) => a.score_pct)));
    });
    cAssigns.forEach((a) => {
      const s = db.assignment_submissions.find((x) => x.user_id === uid && x.assignment_id === a.id && x.marks != null);
      if (s && a.max_marks) scores.push(Math.round((s.marks * 100) / a.max_marks));
    });
    const scoreAvg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : (total && done === total ? 100 : 0);
    return {
      total_lessons: cLessons.length, done_lessons: doneL,
      total_quizzes: cQuizzes.length, passed_quizzes: passedQ,
      total_assignments: cAssigns.length, submitted_assignments: subA,
      progress_pct: total ? Math.round((done * 100) / total) : 0,
      score_avg: scoreAvg,
      eligible_for_certificate: total > 0 && doneL >= cLessons.length && passedQ >= cQuizzes.length && subA >= cAssigns.length,
    };
  }

  function awardBadgeSlug(db, uid, slug, cid, note) {
    const b = db.badges.find((x) => x.slug === slug);
    if (!b || db.student_badges.some((sb) => sb.user_id === uid && sb.badge_id === b.id)) return null;
    db.student_badges.push({ id: nextId(db.student_badges), user_id: uid, badge_id: b.id, course_id: cid, note, awarded_at: nowStr() });
    return b.name;
  }

  function sortTT(list) {
    return [...list].sort((a, b) => (DAYS_ORDER.indexOf(a.day_of_week) - DAYS_ORDER.indexOf(b.day_of_week)) || a.start_time.localeCompare(b.start_time));
  }

  function enrichCourse(db, c) {
    const b = db.badges.find((x) => x.id === c.badge_id);
    return {
      ...c,
      badge_name: b?.name || "", badge_icon: b?.icon || "award", badge_color: b?.color || "#F59E0B",
      lesson_count: db.lessons.filter((l) => l.course_id === c.id).length,
      quiz_count: db.quizzes.filter((q) => q.course_id === c.id).length,
      assignment_count: db.assignments.filter((a) => a.course_id === c.id).length,
      student_count: db.enrollments.filter((e) => e.course_id === c.id).length,
    };
  }

  window.demoApi = async function (url, options = {}) {
    const db = loadDB();
    const method = (options.method || "GET").toUpperCase();
    const body = options.body ? (typeof options.body === "string" ? JSON.parse(options.body) : options.body) : {};
    const path = url.split("?")[0];
    let m;

    // Auth
    if (path === "/api/auth/me") return { user: currentUser(db), settings: db.settings };
    if (path === "/api/auth/login" && method === "POST") {
      const email = (body.email || "").trim().toLowerCase();
      const u = db.users.find((x) => x.email.toLowerCase() === email && x.password === body.password);
      if (!u) throw new Error("Invalid email or password.");
      const tok = "demo_" + Math.random().toString(36).slice(2) + Date.now();
      db.sessions[tok] = u.id;
      saveDB(db);
      return { user: cleanUser(u), token: tok };
    }
    if (path === "/api/auth/register" && method === "POST") {
      const email = (body.email || "").trim().toLowerCase();
      if (!body.name || !email || (body.password || "").length < 5) throw new Error("Please enter name, valid email, and password (min 5 chars).");
      if (db.users.some((x) => x.email.toLowerCase() === email)) throw new Error("An account with this email already exists.");
      const id = nextId(db.users);
      const u = { id, student_code: `NKA-S${String(id).padStart(3, "0")}`, name: body.name.trim(), email, password: body.password, role: "student", phone: body.phone || "", parent_name: body.parent_name || "", grade: body.grade || "Grade 6", mode: body.mode || "Online", avatar_color: "#0EA5E9", created_at: nowStr() };
      db.users.push(u);
      if (body.course_id) db.enrollments.push({ user_id: id, course_id: Number(body.course_id) });
      const tok = "demo_" + Math.random().toString(36).slice(2);
      db.sessions[tok] = id;
      saveDB(db);
      return { user: cleanUser(u), token: tok };
    }
    if (path === "/api/auth/logout") {
      const tok = localStorage.getItem("nk_token");
      if (tok) delete db.sessions[tok];
      saveDB(db);
      return { ok: true };
    }

    // Public
    if (path === "/api/public/overview") {
      const courses = db.courses.map((c) => enrichCourse(db, c));
      const timetable = sortTT(db.timetable).map((t) => ({ ...t, course_title: db.courses.find((c) => c.id === t.course_id)?.title || "" }));
      const announcements = [...db.announcements].sort((a, b) => (b.is_pinned || 0) - (a.is_pinned || 0) || b.id - a.id).map((a) => ({ ...a, course_title: db.courses.find((c) => c.id === a.target_course_id)?.title || "" }));
      return {
        settings: db.settings, courses, timetable, announcements, badges: db.badges,
        stats: {
          courses: db.courses.length, lessons: db.lessons.length,
          students: db.users.filter((u) => u.role === "student").length,
          certificates_issued: db.certificates.filter((c) => c.status === "approved").length,
          badges: db.badges.length,
        },
      };
    }
    if (path === "/api/timetable") return { timetable: sortTT(db.timetable) };
    if (path === "/api/announcements") return { announcements: [...db.announcements].reverse() };
    if (path === "/api/inquiries" && method === "POST") {
      db.inquiries.unshift({ id: nextId(db.inquiries), ...body, status: "new", created_at: nowStr() });
      saveDB(db);
      return { ok: true, message: "Thank you! NK Academy will contact you on WhatsApp soon. (Saved in demo mode)" };
    }

    // Verify cert
    if ((m = path.match(/^\/api\/certificates\/verify\/([A-Za-z0-9-]+)$/))) {
      const code = m[1].toUpperCase();
      const cert = db.certificates.find((c) => c.cert_code.toUpperCase() === code);
      if (!cert) throw new Error("No certificate found with that ID.");
      if (cert.status !== "approved") return { valid: false, status: cert.status, cert_code: cert.cert_code, message: "This certificate is awaiting teacher approval." };
      const u = db.users.find((x) => x.id === cert.user_id) || {};
      const co = db.courses.find((x) => x.id === cert.course_id) || {};
      return { valid: true, settings: db.settings, certificate: { ...cert, student_name: u.name, student_code: u.student_code, grade: u.grade, course_title: co.title } };
    }
    if ((m = path.match(/^\/api\/certificates\/(\d+)$/))) {
      const cert = db.certificates.find((c) => c.id === Number(m[1]));
      if (!cert) throw new Error("Certificate not found.");
      const u = db.users.find((x) => x.id === cert.user_id) || {};
      const co = db.courses.find((x) => x.id === cert.course_id) || {};
      return { settings: db.settings, certificate: { ...cert, student_name: u.name, student_code: u.student_code, grade: u.grade, course_title: co.title } };
    }

    // Student routes
    const user = currentUser(db);
    if (path === "/api/student/dashboard") {
      if (!user) throw new Error("Please sign in.");
      const enrIds = db.enrollments.filter((e) => e.user_id === user.id).map((e) => e.course_id);
      const enrolled_courses = db.courses.filter((c) => enrIds.includes(c.id)).map((c) => ({
        ...enrichCourse(db, c), progress: courseProgress(db, user.id, c.id),
        certificate: db.certificates.find((x) => x.user_id === user.id && x.course_id === c.id) || null,
      }));
      const available_courses = db.courses.filter((c) => !enrIds.includes(c.id)).map((c) => enrichCourse(db, c));
      const earned_badges = db.student_badges.filter((sb) => sb.user_id === user.id).map((sb) => {
        const b = db.badges.find((x) => x.id === sb.badge_id) || {};
        return { ...sb, name: b.name, name_si: b.name_si, description: b.description, icon: b.icon, color: b.color };
      });
      const certificates = db.certificates.filter((c) => c.user_id === user.id).map((c) => ({ ...c, course_title: db.courses.find((x) => x.id === c.course_id)?.title || "" }));
      return { user, enrolled_courses, available_courses, earned_badges, all_badges: db.badges, certificates, announcements: db.announcements, timetable: sortTT(db.timetable) };
    }
    if (path === "/api/student/enroll" && method === "POST") {
      if (!db.enrollments.some((e) => e.user_id === user.id && e.course_id === Number(body.course_id))) {
        db.enrollments.push({ user_id: user.id, course_id: Number(body.course_id) });
        saveDB(db);
      }
      return { ok: true };
    }
    if ((m = path.match(/^\/api\/courses\/(\d+)\/lms$/))) {
      const cid = Number(m[1]);
      const course = enrichCourse(db, db.courses.find((c) => c.id === cid));
      const lessons = db.lessons.filter((l) => l.course_id === cid).sort((a, b) => a.sort_order - b.sort_order).map((l) => ({ ...l, completed: db.lesson_progress.some((p) => p.user_id === user.id && p.lesson_id === l.id && p.completed) ? 1 : 0 }));
      const quizzes = db.quizzes.filter((q) => q.course_id === cid).map((q) => {
        const atts = db.quiz_attempts.filter((a) => a.user_id === user.id && a.quiz_id === q.id).sort((a, b) => b.score_pct - a.score_pct);
        return { ...q, best_attempt: atts[0] || null, attempt_count: atts.length };
      });
      const assignments = db.assignments.filter((a) => a.course_id === cid).map((a) => ({ ...a, submission: db.assignment_submissions.find((s) => s.assignment_id === a.id && s.user_id === user.id) || null }));
      return { course, is_enrolled: true, lessons, quizzes, assignments, progress: courseProgress(db, user.id, cid), certificate: db.certificates.find((x) => x.user_id === user.id && x.course_id === cid) || null };
    }
    if ((m = path.match(/^\/api\/lessons\/(\d+)\/toggle-complete$/)) && method === "POST") {
      const lid = Number(m[1]);
      const l = db.lessons.find((x) => x.id === lid);
      let lp = db.lesson_progress.find((p) => p.user_id === user.id && p.lesson_id === lid);
      if (lp) lp.completed = lp.completed ? 0 : 1;
      else { lp = { user_id: user.id, lesson_id: lid, completed: 1, completed_at: nowStr() }; db.lesson_progress.push(lp); }
      const new_badges = [];
      if (lp.completed) {
        const doneCount = db.lesson_progress.filter((p) => p.user_id === user.id && p.completed).length;
        if (doneCount >= 1) { const b = awardBadgeSlug(db, user.id, "first-lesson", l.course_id, "First lesson completed!"); if (b) new_badges.push(b); }
        if (doneCount >= 5) { const b = awardBadgeSlug(db, user.id, "dedicated-learner", l.course_id, "5 lessons completed!"); if (b) new_badges.push(b); }
      }
      saveDB(db);
      return { completed: !!lp.completed, progress: courseProgress(db, user.id, l.course_id), new_badges };
    }
    if ((m = path.match(/^\/api\/quizzes\/(\d+)\/submit$/)) && method === "POST") {
      const q = db.quizzes.find((x) => x.id === Number(m[1]));
      const answers = body.answers || {};
      let correct = 0;
      const details = q.questions.map((qq) => {
        const chosen = (answers[qq.id] || answers[String(qq.id)] || "").toUpperCase();
        const ok = chosen === qq.correct_option;
        if (ok) correct++;
        return { question_id: qq.id, chosen, correct_option: qq.correct_option, is_correct: ok, explanation: qq.explanation };
      });
      const score_pct = Math.round((correct * 100) / q.questions.length);
      const passed = score_pct >= q.pass_score;
      db.quiz_attempts.push({ id: nextId(db.quiz_attempts), quiz_id: q.id, user_id: user.id, score_pct, correct_count: correct, total_count: q.questions.length, passed: passed ? 1 : 0, attempted_at: nowStr() });
      const new_badges = [];
      if (passed) { const b = awardBadgeSlug(db, user.id, "quiz-whiz", q.course_id, `Scored ${score_pct}%!`); if (b) new_badges.push(b); }
      saveDB(db);
      return { score_pct, correct_count: correct, total_count: q.questions.length, passed, pass_score: q.pass_score, details, new_badges, progress: courseProgress(db, user.id, q.course_id) };
    }
    if ((m = path.match(/^\/api\/assignments\/(\d+)\/submit$/)) && method === "POST") {
      const aid = Number(m[1]);
      const a = db.assignments.find((x) => x.id === aid);
      let s = db.assignment_submissions.find((x) => x.assignment_id === aid && x.user_id === user.id);
      if (s) Object.assign(s, { submission_text: body.submission_text, submission_url: body.submission_url, status: "submitted", submitted_at: nowStr() });
      else db.assignment_submissions.push({ id: nextId(db.assignment_submissions), assignment_id: aid, user_id: user.id, submission_text: body.submission_text, submission_url: body.submission_url, status: "submitted", marks: null, feedback: "", submitted_at: nowStr() });
      saveDB(db);
      return { ok: true, progress: courseProgress(db, user.id, a.course_id) };
    }
    if (path === "/api/certificates/request" && method === "POST") {
      const cid = Number(body.course_id);
      const ex = db.certificates.find((c) => c.user_id === user.id && c.course_id === cid);
      if (ex) { ex.status = "pending"; saveDB(db); return { ok: true, status: "pending", cert_code: ex.cert_code }; }
      const prog = courseProgress(db, user.id, cid);
      const id = nextId(db.certificates);
      const code = `NKA-${new Date().getFullYear()}-${String(id).padStart(4, "0")}`;
      const grade_label = prog.score_avg >= 85 ? "Distinction" : prog.score_avg >= 70 ? "Merit" : "Credit";
      db.certificates.push({ id, cert_code: code, user_id: user.id, course_id: cid, status: "pending", grade_label, score_avg: prog.score_avg, teacher_note: "", approved_by: "", issued_date: "", requested_at: nowStr() });
      saveDB(db);
      return { ok: true, status: "pending", cert_code: code, grade_label };
    }

    // Admin routes
    if (path === "/api/admin/overview") {
      return {
        stats: {
          students: db.users.filter((u) => u.role === "student").length,
          courses: db.courses.length, lessons: db.lessons.length,
          pending_certs: db.certificates.filter((c) => c.status === "pending").length,
          approved_certs: db.certificates.filter((c) => c.status === "approved").length,
          pending_grading: db.assignment_submissions.filter((s) => s.status === "submitted").length,
          new_inquiries: db.inquiries.filter((i) => i.status === "new").length,
          announcements: db.announcements.length, timetable_slots: db.timetable.length, badges_awarded: db.student_badges.length,
        },
        pending_certs: db.certificates.filter((c) => c.status === "pending").map((c) => ({ ...c, student_name: db.users.find((u) => u.id === c.user_id)?.name || "", course_title: db.courses.find((x) => x.id === c.course_id)?.title || "" })),
        pending_submissions: db.assignment_submissions.filter((s) => s.status === "submitted").map((s) => {
          const a = db.assignments.find((x) => x.id === s.assignment_id) || {};
          return { ...s, assignment_title: a.title, max_marks: a.max_marks, student_name: db.users.find((u) => u.id === s.user_id)?.name || "", course_title: db.courses.find((x) => x.id === a.course_id)?.title || "" };
        }),
        recent_inquiries: db.inquiries.slice(0, 6),
        recent_wa_logs: db.whatsapp_logs.slice(0, 5),
      };
    }
    if (path === "/api/admin/students" && method === "GET") {
      const students = db.users.filter((u) => u.role === "student").map((s) => {
        const cids = db.enrollments.filter((e) => e.user_id === s.id).map((e) => e.course_id);
        return { ...cleanUser(s), course_ids: cids, courses: db.courses.filter((c) => cids.includes(c.id)).map((c) => ({ id: c.id, title: c.title })), badge_count: db.student_badges.filter((b) => b.user_id === s.id).length, cert_count: db.certificates.filter((c) => c.user_id === s.id && c.status === "approved").length, lessons_done: db.lesson_progress.filter((p) => p.user_id === s.id && p.completed).length };
      });
      return { students };
    }
    if (path === "/api/admin/students" && method === "POST") {
      const id = nextId(db.users);
      db.users.push({ id, student_code: `NKA-S${String(id).padStart(3, "0")}`, name: body.name, email: body.email, password: body.password || "student123", role: "student", phone: body.phone || "", parent_name: body.parent_name || "", grade: body.grade || "Grade 6", mode: body.mode || "Both", avatar_color: "#0EA5E9", created_at: nowStr() });
      (body.course_ids || []).forEach((cid) => db.enrollments.push({ user_id: id, course_id: Number(cid) }));
      saveDB(db);
      return { ok: true, id };
    }
    if ((m = path.match(/^\/api\/admin\/students\/(\d+)$/))) {
      const sid = Number(m[1]);
      if (method === "PUT") {
        const u = db.users.find((x) => x.id === sid);
        if (u) Object.assign(u, { name: body.name, phone: body.phone, parent_name: body.parent_name, grade: body.grade, mode: body.mode });
        if (body.course_ids) { db.enrollments = db.enrollments.filter((e) => e.user_id !== sid); body.course_ids.forEach((cid) => db.enrollments.push({ user_id: sid, course_id: Number(cid) })); }
        saveDB(db); return { ok: true };
      }
      if (method === "DELETE") { db.users = db.users.filter((x) => x.id !== sid); saveDB(db); return { ok: true }; }
    }
    if (path === "/api/admin/courses" && method === "GET") {
      return { courses: db.courses.map((c) => ({ ...enrichCourse(db, c), lessons: db.lessons.filter((l) => l.course_id === c.id).sort((a, b) => a.sort_order - b.sort_order) })) };
    }
    if (path === "/api/admin/courses" && method === "POST") {
      const id = nextId(db.courses);
      const hl = Array.isArray(body.highlights) ? body.highlights : String(body.highlights || "").split("\n").filter(Boolean);
      db.courses.push({ id, slug: `course-${id}`, ...body, duration_weeks: Number(body.duration_weeks || 8), fee_lkr: Number(body.fee_lkr || 2500), highlights: hl, sort_order: id });
      saveDB(db); return { ok: true, id };
    }
    if ((m = path.match(/^\/api\/admin\/courses\/(\d+)$/)) && method === "PUT") {
      const c = db.courses.find((x) => x.id === Number(m[1]));
      if (c) Object.assign(c, { ...body, fee_lkr: Number(body.fee_lkr || c.fee_lkr), highlights: Array.isArray(body.highlights) ? body.highlights : String(body.highlights || "").split("\n").filter(Boolean) });
      saveDB(db); return { ok: true };
    }
    if (path === "/api/admin/lessons" && method === "POST") {
      const id = nextId(db.lessons);
      db.lessons.push({ id, course_id: Number(body.course_id), module_name: body.module_name || "Module 1", title: body.title, title_si: body.title_si || "", youtube_url: body.youtube_url, youtube_id: extractYtId(body.youtube_url), duration_mins: Number(body.duration_mins || 20), summary: body.summary || "", notes_url: body.notes_url || "", sort_order: Number(body.sort_order || id) });
      saveDB(db); return { ok: true, id };
    }
    if ((m = path.match(/^\/api\/admin\/lessons\/(\d+)$/))) {
      const lid = Number(m[1]);
      if (method === "PUT") { const l = db.lessons.find((x) => x.id === lid); if (l) Object.assign(l, { ...body, youtube_id: extractYtId(body.youtube_url), duration_mins: Number(body.duration_mins || 20), sort_order: Number(body.sort_order || 1) }); saveDB(db); return { ok: true }; }
      if (method === "DELETE") { db.lessons = db.lessons.filter((x) => x.id !== lid); saveDB(db); return { ok: true }; }
    }
    if (path === "/api/admin/quizzes" && method === "GET") {
      return { quizzes: db.quizzes.map((q) => ({ ...q, course_title: db.courses.find((c) => c.id === q.course_id)?.title || "", question_count: q.questions.length, attempt_count: db.quiz_attempts.filter((a) => a.quiz_id === q.id).length })) };
    }
    if (path === "/api/admin/quizzes" && method === "POST") {
      const id = nextId(db.quizzes);
      db.quizzes.push({ id, course_id: Number(body.course_id), title: body.title, description: body.description || "", pass_score: Number(body.pass_score || 60), questions: (body.questions || []).map((qq, i) => ({ id: Date.now() + i, quiz_id: id, ...qq })) });
      saveDB(db); return { ok: true, id };
    }
    if ((m = path.match(/^\/api\/admin\/quizzes\/(\d+)$/)) && method === "DELETE") { db.quizzes = db.quizzes.filter((q) => q.id !== Number(m[1])); saveDB(db); return { ok: true }; }
    if (path === "/api/admin/assignments" && method === "GET") {
      return {
        assignments: db.assignments.map((a) => ({ ...a, course_title: db.courses.find((c) => c.id === a.course_id)?.title || "", submission_count: db.assignment_submissions.filter((s) => s.assignment_id === a.id).length })),
        submissions: db.assignment_submissions.map((s) => { const a = db.assignments.find((x) => x.id === s.assignment_id) || {}; return { ...s, assignment_title: a.title, max_marks: a.max_marks, course_title: db.courses.find((c) => c.id === a.course_id)?.title || "", student_name: db.users.find((u) => u.id === s.user_id)?.name || "" }; }),
      };
    }
    if (path === "/api/admin/assignments" && method === "POST") { db.assignments.push({ id: nextId(db.assignments), course_id: Number(body.course_id), title: body.title, instructions: body.instructions, due_date: body.due_date || "", max_marks: Number(body.max_marks || 100) }); saveDB(db); return { ok: true }; }
    if ((m = path.match(/^\/api\/admin\/assignments\/(\d+)$/)) && method === "DELETE") { db.assignments = db.assignments.filter((a) => a.id !== Number(m[1])); saveDB(db); return { ok: true }; }
    if ((m = path.match(/^\/api\/admin\/submissions\/(\d+)\/grade$/)) && method === "PUT") {
      const s = db.assignment_submissions.find((x) => x.id === Number(m[1]));
      if (s) { s.marks = Number(body.marks); s.feedback = body.feedback || ""; s.status = "graded"; s.graded_at = nowStr(); awardBadgeSlug(db, s.user_id, "assignment-star", null, `Graded ${s.marks}!`); }
      saveDB(db); return { ok: true };
    }
    if (path === "/api/admin/timetable" && method === "POST") { db.timetable.push({ id: nextId(db.timetable), ...body, course_id: body.course_id ? Number(body.course_id) : null }); saveDB(db); return { ok: true }; }
    if ((m = path.match(/^\/api\/admin\/timetable\/(\d+)$/))) {
      const id = Number(m[1]);
      if (method === "PUT") { const t = db.timetable.find((x) => x.id === id); if (t) Object.assign(t, { ...body, course_id: body.course_id ? Number(body.course_id) : null }); saveDB(db); return { ok: true }; }
      if (method === "DELETE") { db.timetable = db.timetable.filter((x) => x.id !== id); saveDB(db); return { ok: true }; }
    }
    if (path === "/api/admin/announcements" && method === "POST") { db.announcements.unshift({ id: nextId(db.announcements), ...body, is_pinned: body.is_pinned ? 1 : 0, created_at: nowStr() }); saveDB(db); return { ok: true }; }
    if ((m = path.match(/^\/api\/admin\/announcements\/(\d+)$/)) && method === "DELETE") { db.announcements = db.announcements.filter((a) => a.id !== Number(m[1])); saveDB(db); return { ok: true }; }
    if (path === "/api/admin/whatsapp/logs") return { logs: db.whatsapp_logs };
    if (path === "/api/admin/whatsapp/send" && method === "POST") {
      const links = (body.recipients || []).map((r) => ({ name: r.name, phone: r.phone, wa_number: normPhone(r.phone), url: `https://wa.me/${normPhone(r.phone)}?text=${encodeURIComponent(body.message || "")}` })).filter((x) => x.wa_number);
      db.whatsapp_logs.unshift({ id: nextId(db.whatsapp_logs), title: body.title || "WhatsApp Notice", message: body.message || "", recipient_count: links.length || body.group_count || 0, recipients: links.map((l) => l.name), channel: body.channel || "Individual wa.me", created_at: nowStr() });
      saveDB(db); return { ok: true, links };
    }
    if (path === "/api/admin/badges") {
      return { badges: db.badges, awarded: db.student_badges.map((sb) => ({ ...sb, badge_name: db.badges.find((b) => b.id === sb.badge_id)?.name || "", color: db.badges.find((b) => b.id === sb.badge_id)?.color || "#f59e0b", icon: db.badges.find((b) => b.id === sb.badge_id)?.icon || "star", student_name: db.users.find((u) => u.id === sb.user_id)?.name || "" })) };
    }
    if (path === "/api/admin/badges/award" && method === "POST") {
      db.student_badges.unshift({ id: nextId(db.student_badges), user_id: Number(body.user_id), badge_id: Number(body.badge_id), note: body.note || "", awarded_at: nowStr() });
      saveDB(db); return { ok: true };
    }
    if (path === "/api/admin/certificates") {
      return { certificates: db.certificates.map((c) => { const u = db.users.find((x) => x.id === c.user_id) || {}; return { ...c, student_name: u.name, student_code: u.student_code, phone: u.phone, grade: u.grade, course_title: db.courses.find((x) => x.id === c.course_id)?.title || "" }; }) };
    }
    if (path === "/api/admin/certificates/issue" && method === "POST") {
      const id = nextId(db.certificates);
      const code = `NKA-${new Date().getFullYear()}-${String(id).padStart(4, "0")}`;
      db.certificates.unshift({ id, cert_code: code, user_id: Number(body.user_id), course_id: Number(body.course_id), status: "approved", grade_label: body.grade_label || "Distinction", score_avg: Number(body.score_avg || 92), teacher_note: body.teacher_note || "", approved_by: db.settings.teacher_name, issued_date: todayStr(), requested_at: nowStr() });
      saveDB(db); return { ok: true, id, cert_code: code };
    }
    if ((m = path.match(/^\/api\/admin\/certificates\/(\d+)\/review$/)) && method === "PUT") {
      const c = db.certificates.find((x) => x.id === Number(m[1]));
      if (c) { c.status = body.status; c.grade_label = body.grade_label || c.grade_label; c.teacher_note = body.teacher_note || c.teacher_note; if (body.status === "approved") { c.approved_by = db.settings.teacher_name; c.issued_date = todayStr(); const co = db.courses.find((x) => x.id === c.course_id); if (co && co.badge_id && !db.student_badges.some((sb) => sb.user_id === c.user_id && sb.badge_id === co.badge_id)) db.student_badges.push({ id: nextId(db.student_badges), user_id: c.user_id, badge_id: co.badge_id, course_id: c.course_id, note: `Earned with ${c.cert_code}`, awarded_at: nowStr() }); } }
      saveDB(db); return { ok: true };
    }
    if (path === "/api/admin/inquiries") return { inquiries: db.inquiries };
    if ((m = path.match(/^\/api\/admin\/inquiries\/(\d+)$/)) && method === "PUT") {
      const inq = db.inquiries.find((x) => x.id === Number(m[1]));
      if (inq) inq.status = body.status;
      saveDB(db); return { ok: true };
    }
    if (path === "/api/admin/settings") {
      if (method === "PUT") { Object.assign(db.settings, body); saveDB(db); }
      return { ok: true, settings: db.settings };
    }
    throw new Error(`Demo endpoint not found: ${method} ${path}`);
  };
})();

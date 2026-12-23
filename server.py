#!/usr/bin/env python3
"""
NK Academy — Web Management System & YouTube LMS Server
Zero external dependencies: runs directly with `python3 server.py`.
"""

import json
import mimetypes
import os
import re
import secrets
import sys
import traceback
from datetime import datetime, timedelta
from http import cookies
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, quote, urlparse

from db import (
    extract_youtube_id,
    get_conn,
    hash_password,
    init_db,
    normalize_sl_phone,
    now_iso,
    today_iso,
    verify_password,
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
HOST = os.environ.get("NK_HOST", "0.0.0.0")
PORT = int(os.environ.get("PORT", os.environ.get("NK_PORT", "8080")))

DAYS_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


def rows_to_dicts(rows):
    return [dict(r) for r in rows]


def get_settings(conn):
    rows = conn.execute("SELECT key, value FROM settings").fetchall()
    return {r["key"]: r["value"] for r in rows}


def sanitize_user(row):
    if not row:
        return None
    d = dict(row)
    d.pop("password_hash", None)
    return d


def generate_cert_code(conn):
    year = datetime.now().strftime("%Y")
    rows = conn.execute(
        "SELECT cert_code FROM certificates WHERE cert_code LIKE ? ORDER BY id DESC",
        (f"NKA-{year}-%",),
    ).fetchall()
    max_num = 0
    for r in rows:
        m = re.search(r"(\d+)$", r["cert_code"])
        if m:
            max_num = max(max_num, int(m.group(1)))
    return f"NKA-{year}-{max_num + 1:04d}"


def generate_student_code(conn):
    rows = conn.execute("SELECT student_code FROM users WHERE role='student'").fetchall()
    max_num = 0
    for r in rows:
        if r["student_code"]:
            m = re.search(r"(\d+)$", r["student_code"])
            if m:
                max_num = max(max_num, int(m.group(1)))
    return f"NKA-S{max_num + 1:03d}"


def award_badge_by_slug(conn, user_id, slug, course_id=None, note=""):
    badge = conn.execute("SELECT id, name FROM badges WHERE slug=?", (slug,)).fetchone()
    if not badge:
        return None
    exists = conn.execute(
        "SELECT id FROM student_badges WHERE user_id=? AND badge_id=?", (user_id, badge["id"])
    ).fetchone()
    if exists:
        return None
    conn.execute(
        """INSERT INTO student_badges (user_id, badge_id, course_id, note, awarded_at)
           VALUES (?, ?, ?, ?, ?)""",
        (user_id, badge["id"], course_id, note, now_iso()),
    )
    return badge["name"]


def compute_course_progress(conn, user_id, course_id):
    total_lessons = conn.execute("SELECT COUNT(*) FROM lessons WHERE course_id=?", (course_id,)).fetchone()[0]
    done_lessons = conn.execute(
        """SELECT COUNT(*) FROM lesson_progress lp
           JOIN lessons l ON l.id = lp.lesson_id
           WHERE lp.user_id=? AND l.course_id=? AND lp.completed=1""",
        (user_id, course_id),
    ).fetchone()[0]

    total_quizzes = conn.execute("SELECT COUNT(*) FROM quizzes WHERE course_id=?", (course_id,)).fetchone()[0]
    passed_quizzes = conn.execute(
        """SELECT COUNT(DISTINCT qa.quiz_id) FROM quiz_attempts qa
           JOIN quizzes q ON q.id = qa.quiz_id
           WHERE qa.user_id=? AND q.course_id=? AND qa.passed=1""",
        (user_id, course_id),
    ).fetchone()[0]

    best_quiz_avg_row = conn.execute(
        """SELECT AVG(best_score) FROM (
               SELECT MAX(qa.score_pct) AS best_score
               FROM quiz_attempts qa
               JOIN quizzes q ON q.id = qa.quiz_id
               WHERE qa.user_id=? AND q.course_id=?
               GROUP BY qa.quiz_id
           )""",
        (user_id, course_id),
    ).fetchone()
    quiz_avg = round(best_quiz_avg_row[0]) if best_quiz_avg_row and best_quiz_avg_row[0] is not None else None

    total_assignments = conn.execute("SELECT COUNT(*) FROM assignments WHERE course_id=?", (course_id,)).fetchone()[0]
    submitted_assignments = conn.execute(
        """SELECT COUNT(*) FROM assignment_submissions s
           JOIN assignments a ON a.id = s.assignment_id
           WHERE s.user_id=? AND a.course_id=?""",
        (user_id, course_id),
    ).fetchone()[0]
    avg_marks_row = conn.execute(
        """SELECT AVG(s.marks * 100.0 / a.max_marks) FROM assignment_submissions s
           JOIN assignments a ON a.id = s.assignment_id
           WHERE s.user_id=? AND a.course_id=? AND s.marks IS NOT NULL AND a.max_marks > 0""",
        (user_id, course_id),
    ).fetchone()
    assignment_avg = round(avg_marks_row[0]) if avg_marks_row and avg_marks_row[0] is not None else None

    total_items = total_lessons + total_quizzes + total_assignments
    done_items = done_lessons + passed_quizzes + submitted_assignments
    pct = round((done_items / total_items) * 100) if total_items > 0 else 0

    scores = [s for s in [quiz_avg, assignment_avg] if s is not None]
    score_avg = round(sum(scores) / len(scores)) if scores else (100 if pct == 100 else 0)

    eligible = (
        (total_lessons == 0 or done_lessons >= total_lessons)
        and (total_quizzes == 0 or passed_quizzes >= total_quizzes)
        and (total_assignments == 0 or submitted_assignments >= total_assignments)
        and total_items > 0
    )

    return {
        "total_lessons": total_lessons,
        "done_lessons": done_lessons,
        "total_quizzes": total_quizzes,
        "passed_quizzes": passed_quizzes,
        "total_assignments": total_assignments,
        "submitted_assignments": submitted_assignments,
        "progress_pct": pct,
        "score_avg": score_avg,
        "eligible_for_certificate": eligible,
    }


def suggest_grade_label(score_avg):
    if score_avg >= 85:
        return "Distinction"
    if score_avg >= 70:
        return "Merit"
    if score_avg >= 55:
        return "Credit"
    return "Completed"


class NKHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        sys.stdout.write(f"[{datetime.now().strftime('%H:%M:%S')}] {fmt % args}\n")

    def send_json(self, data, status=200, extra_headers=None):
        payload = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(payload)

    def send_error_json(self, message, status=400):
        self.send_json({"error": message}, status=status)

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length == 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def get_session_token(self):
        auth = self.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            return auth[7:].strip()
        cookie_hdr = self.headers.get("Cookie", "")
        if cookie_hdr:
            c = cookies.SimpleCookie()
            try:
                c.load(cookie_hdr)
                if "nk_session" in c:
                    return c["nk_session"].value
            except Exception:
                pass
        return None

    def get_current_user(self, conn):
        token = self.get_session_token()
        if not token:
            return None
        row = conn.execute(
            """SELECT u.* FROM sessions s
               JOIN users u ON u.id = s.user_id
               WHERE s.token=? AND s.expires_at > ?""",
            (token, now_iso()),
        ).fetchone()
        return sanitize_user(row)

    def require_auth(self, conn, role=None):
        user = self.get_current_user(conn)
        if not user:
            self.send_error_json("Please sign in to continue.", 401)
            return None
        if role and user["role"] != role:
            self.send_error_json("Access denied.", 403)
            return None
        return user

    def serve_static(self, path):
        if path in ("/", ""):
            rel = "index.html"
        else:
            rel = path.lstrip("/")
        full = os.path.normpath(os.path.join(STATIC_DIR, rel))
        if not full.startswith(STATIC_DIR):
            self.send_error(403)
            return
        if not os.path.isfile(full):
            # SPA fallback
            full = os.path.join(STATIC_DIR, "index.html")
        mime, _ = mimetypes.guess_type(full)
        if not mime:
            mime = "application/octet-stream"
        if mime.startswith("text/") or mime in ("application/javascript", "application/json"):
            mime += "; charset=utf-8"
        with open(full, "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache" if full.endswith((".html", ".js", ".css")) else "public, max-age=86400")
        self.end_headers()
        self.wfile.write(data)

    def is_https(self):
        return (
            self.headers.get("X-Forwarded-Proto", "").lower() == "https"
            or os.environ.get("NK_SECURE_COOKIES", "").lower() in ("1", "true", "yes")
        )

    def build_session_cookie(self, token, max_age=1209600):
        parts = [f"nk_session={token}", "Path=/", "HttpOnly", "SameSite=Lax", f"Max-Age={max_age}"]
        if self.is_https():
            parts.append("Secure")
        return "; ".join(parts)

    def do_HEAD(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)
        if not path.startswith("/api/"):
            return self.serve_static(path)
        conn = get_conn()
        try:
            self.route_get(conn, path, qs)
        except Exception as e:
            traceback.print_exc()
            self.send_error_json(str(e), 500)
        finally:
            conn.close()

    def do_POST(self):
        parsed = urlparse(self.path)
        conn = get_conn()
        try:
            body = self.read_json()
            self.route_post(conn, parsed.path, body)
        except json.JSONDecodeError:
            self.send_error_json("Invalid JSON body.", 400)
        except Exception as e:
            traceback.print_exc()
            self.send_error_json(str(e), 500)
        finally:
            conn.close()

    def do_PUT(self):
        parsed = urlparse(self.path)
        conn = get_conn()
        try:
            body = self.read_json()
            self.route_put(conn, parsed.path, body)
        except json.JSONDecodeError:
            self.send_error_json("Invalid JSON body.", 400)
        except Exception as e:
            traceback.print_exc()
            self.send_error_json(str(e), 500)
        finally:
            conn.close()

    def do_DELETE(self):
        parsed = urlparse(self.path)
        conn = get_conn()
        try:
            self.route_delete(conn, parsed.path)
        except Exception as e:
            traceback.print_exc()
            self.send_error_json(str(e), 500)
        finally:
            conn.close()

    # ---------------- GET ROUTES ----------------
    def route_get(self, conn, path, qs):
        if path == "/api/health":
            return self.send_json({"status": "ok", "service": "nk-academy", "time": now_iso()})

        if path == "/api/auth/me":
            user = self.get_current_user(conn)
            return self.send_json({"user": user, "settings": get_settings(conn)})

        if path == "/api/public/overview":
            settings = get_settings(conn)
            courses = rows_to_dicts(
                conn.execute(
                    """SELECT c.*, b.name AS badge_name, b.icon AS badge_icon, b.color AS badge_color,
                              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
                              (SELECT COUNT(*) FROM quizzes q WHERE q.course_id = c.id) AS quiz_count,
                              (SELECT COUNT(*) FROM assignments a WHERE a.course_id = c.id) AS assignment_count,
                              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS student_count
                       FROM courses c
                       LEFT JOIN badges b ON b.id = c.badge_id
                       ORDER BY c.sort_order ASC, c.id ASC"""
                ).fetchall()
            )
            for c in courses:
                try:
                    c["highlights"] = json.loads(c.get("highlights_json") or "[]")
                except Exception:
                    c["highlights"] = []

            timetable = rows_to_dicts(
                conn.execute(
                    """SELECT t.*, c.title AS course_title, c.accent_color
                       FROM timetable t
                       LEFT JOIN courses c ON c.id = t.course_id
                       WHERE t.is_active=1"""
                ).fetchall()
            )
            timetable.sort(key=lambda r: (DAYS_ORDER.index(r["day_of_week"]) if r["day_of_week"] in DAYS_ORDER else 99, r["start_time"]))

            announcements = rows_to_dicts(
                conn.execute(
                    """SELECT a.*, c.title AS course_title
                       FROM announcements a
                       LEFT JOIN courses c ON c.id = a.target_course_id
                       ORDER BY a.is_pinned DESC, a.created_at DESC LIMIT 8"""
                ).fetchall()
            )
            badges = rows_to_dicts(conn.execute("SELECT * FROM badges ORDER BY id ASC").fetchall())
            stats = {
                "courses": len(courses),
                "lessons": conn.execute("SELECT COUNT(*) FROM lessons").fetchone()[0],
                "students": conn.execute("SELECT COUNT(*) FROM users WHERE role='student'").fetchone()[0],
                "certificates_issued": conn.execute("SELECT COUNT(*) FROM certificates WHERE status='approved'").fetchone()[0],
                "badges": len(badges),
            }
            return self.send_json({
                "settings": settings,
                "courses": courses,
                "timetable": timetable,
                "announcements": announcements,
                "badges": badges,
                "stats": stats,
            })

        if path == "/api/courses":
            courses = rows_to_dicts(
                conn.execute(
                    """SELECT c.*, b.name AS badge_name, b.color AS badge_color,
                              (SELECT COUNT(*) FROM lessons l WHERE l.course_id=c.id) AS lesson_count,
                              (SELECT COUNT(*) FROM quizzes q WHERE q.course_id=c.id) AS quiz_count,
                              (SELECT COUNT(*) FROM assignments a WHERE a.course_id=c.id) AS assignment_count
                       FROM courses c LEFT JOIN badges b ON b.id=c.badge_id
                       ORDER BY c.sort_order ASC, c.id ASC"""
                ).fetchall()
            )
            for c in courses:
                c["highlights"] = json.loads(c.get("highlights_json") or "[]")
            return self.send_json({"courses": courses})

        if path == "/api/timetable":
            mode = (qs.get("mode", [""])[0] or "").strip()
            course_id = (qs.get("course_id", [""])[0] or "").strip()
            sql = """SELECT t.*, c.title AS course_title, c.accent_color
                     FROM timetable t LEFT JOIN courses c ON c.id=t.course_id
                     WHERE t.is_active=1"""
            params = []
            if mode in ("Physical", "Online"):
                sql += " AND t.mode=?"
                params.append(mode)
            if course_id.isdigit():
                sql += " AND t.course_id=?"
                params.append(int(course_id))
            rows = rows_to_dicts(conn.execute(sql, params).fetchall())
            rows.sort(key=lambda r: (DAYS_ORDER.index(r["day_of_week"]) if r["day_of_week"] in DAYS_ORDER else 99, r["start_time"]))
            return self.send_json({"timetable": rows})

        if path == "/api/announcements":
            rows = rows_to_dicts(
                conn.execute(
                    """SELECT a.*, c.title AS course_title
                       FROM announcements a LEFT JOIN courses c ON c.id=a.target_course_id
                       ORDER BY a.is_pinned DESC, a.created_at DESC"""
                ).fetchall()
            )
            return self.send_json({"announcements": rows})

        m = re.fullmatch(r"/api/certificates/verify/([A-Za-z0-9-]+)", path)
        if m:
            code = m.group(1).strip().upper()
            row = conn.execute(
                """SELECT cert.*, u.name AS student_name, u.student_code, u.grade,
                          c.title AS course_title, c.category, c.grade_range, c.duration_weeks,
                          b.name AS badge_name, b.icon AS badge_icon, b.color AS badge_color
                   FROM certificates cert
                   JOIN users u ON u.id = cert.user_id
                   JOIN courses c ON c.id = cert.course_id
                   LEFT JOIN badges b ON b.id = c.badge_id
                   WHERE UPPER(cert.cert_code)=?""",
                (code,),
            ).fetchone()
            if not row:
                return self.send_error_json("No certificate found with that ID.", 404)
            cert = dict(row)
            if cert["status"] != "approved":
                return self.send_json({"valid": False, "status": cert["status"], "cert_code": cert["cert_code"], "message": "This certificate is awaiting teacher approval."})
            return self.send_json({"valid": True, "certificate": cert, "settings": get_settings(conn)})

        m = re.fullmatch(r"/api/certificates/(\d+)", path)
        if m:
            user = self.require_auth(conn)
            if not user:
                return
            cid = int(m.group(1))
            row = conn.execute(
                """SELECT cert.*, u.name AS student_name, u.student_code, u.grade,
                          c.title AS course_title, c.category, c.grade_range, c.duration_weeks, c.accent_color,
                          b.name AS badge_name, b.icon AS badge_icon, b.color AS badge_color
                   FROM certificates cert
                   JOIN users u ON u.id = cert.user_id
                   JOIN courses c ON c.id = cert.course_id
                   LEFT JOIN badges b ON b.id = c.badge_id
                   WHERE cert.id=?""",
                (cid,),
            ).fetchone()
            if not row:
                return self.send_error_json("Certificate not found.", 404)
            if user["role"] != "admin" and row["user_id"] != user["id"]:
                return self.send_error_json("Access denied.", 403)
            return self.send_json({"certificate": dict(row), "settings": get_settings(conn)})

        if path == "/api/student/dashboard":
            user = self.require_auth(conn)
            if not user:
                return
            enrolled = rows_to_dicts(
                conn.execute(
                    """SELECT c.*, e.enrolled_at, b.name AS badge_name, b.icon AS badge_icon, b.color AS badge_color
                       FROM enrollments e
                       JOIN courses c ON c.id = e.course_id
                       LEFT JOIN badges b ON b.id = c.badge_id
                       WHERE e.user_id=?
                       ORDER BY c.sort_order ASC""",
                    (user["id"],),
                ).fetchall()
            )
            for c in enrolled:
                c["progress"] = compute_course_progress(conn, user["id"], c["id"])
                cert = conn.execute(
                    "SELECT id, cert_code, status, grade_label, issued_date FROM certificates WHERE user_id=? AND course_id=?",
                    (user["id"], c["id"]),
                ).fetchone()
                c["certificate"] = dict(cert) if cert else None

            all_courses = rows_to_dicts(
                conn.execute(
                    """SELECT c.id, c.title, c.title_si, c.category, c.grade_range, c.mode, c.accent_color, c.duration_weeks, c.fee_lkr,
                              (SELECT COUNT(*) FROM lessons l WHERE l.course_id=c.id) AS lesson_count
                       FROM courses c ORDER BY c.sort_order ASC"""
                ).fetchall()
            )
            enrolled_ids = {c["id"] for c in enrolled}
            available_courses = [c for c in all_courses if c["id"] not in enrolled_ids]

            badges = rows_to_dicts(
                conn.execute(
                    """SELECT sb.*, b.name, b.name_si, b.description, b.icon, b.color, c.title AS course_title
                       FROM student_badges sb
                       JOIN badges b ON b.id = sb.badge_id
                       LEFT JOIN courses c ON c.id = sb.course_id
                       WHERE sb.user_id=?
                       ORDER BY sb.awarded_at DESC""",
                    (user["id"],),
                ).fetchall()
            )
            all_badges = rows_to_dicts(conn.execute("SELECT * FROM badges ORDER BY id ASC").fetchall())
            certificates = rows_to_dicts(
                conn.execute(
                    """SELECT cert.*, c.title AS course_title, c.category, c.accent_color
                       FROM certificates cert
                       JOIN courses c ON c.id = cert.course_id
                       WHERE cert.user_id=?
                       ORDER BY cert.requested_at DESC""",
                    (user["id"],),
                ).fetchall()
            )
            announcements = rows_to_dicts(
                conn.execute(
                    """SELECT a.*, c.title AS course_title
                       FROM announcements a LEFT JOIN courses c ON c.id=a.target_course_id
                       ORDER BY a.is_pinned DESC, a.created_at DESC LIMIT 10"""
                ).fetchall()
            )
            timetable = rows_to_dicts(
                conn.execute(
                    """SELECT t.*, c.title AS course_title, c.accent_color
                       FROM timetable t LEFT JOIN courses c ON c.id=t.course_id
                       WHERE t.is_active=1"""
                ).fetchall()
            )
            timetable.sort(key=lambda r: (DAYS_ORDER.index(r["day_of_week"]) if r["day_of_week"] in DAYS_ORDER else 99, r["start_time"]))

            return self.send_json({
                "user": user,
                "enrolled_courses": enrolled,
                "available_courses": available_courses,
                "earned_badges": badges,
                "all_badges": all_badges,
                "certificates": certificates,
                "announcements": announcements,
                "timetable": timetable,
            })

        m = re.fullmatch(r"/api/courses/(\d+)/lms", path)
        if m:
            user = self.require_auth(conn)
            if not user:
                return
            cid = int(m.group(1))
            course = conn.execute(
                """SELECT c.*, b.name AS badge_name, b.icon AS badge_icon, b.color AS badge_color
                   FROM courses c LEFT JOIN badges b ON b.id=c.badge_id WHERE c.id=?""",
                (cid,),
            ).fetchone()
            if not course:
                return self.send_error_json("Course not found.", 404)
            course_d = dict(course)
            course_d["highlights"] = json.loads(course_d.get("highlights_json") or "[]")

            is_enrolled = conn.execute(
                "SELECT 1 FROM enrollments WHERE user_id=? AND course_id=?", (user["id"], cid)
            ).fetchone() is not None

            lessons = rows_to_dicts(
                conn.execute(
                    """SELECT l.*, COALESCE(lp.completed, 0) AS completed, lp.completed_at
                       FROM lessons l
                       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = ?
                       WHERE l.course_id=?
                       ORDER BY l.sort_order ASC, l.id ASC""",
                    (user["id"], cid),
                ).fetchall()
            )

            quizzes = rows_to_dicts(
                conn.execute("SELECT * FROM quizzes WHERE course_id=? ORDER BY id ASC", (cid,)).fetchall()
            )
            for q in quizzes:
                qs_rows = rows_to_dicts(
                    conn.execute(
                        """SELECT id, quiz_id, question, option_a, option_b, option_c, option_d, sort_order
                           FROM quiz_questions WHERE quiz_id=? ORDER BY sort_order ASC, id ASC""",
                        (q["id"],),
                    ).fetchall()
                )
                q["questions"] = qs_rows
                best = conn.execute(
                    """SELECT score_pct, correct_count, total_count, passed, attempted_at
                       FROM quiz_attempts WHERE quiz_id=? AND user_id=?
                       ORDER BY score_pct DESC, attempted_at DESC LIMIT 1""",
                    (q["id"], user["id"]),
                ).fetchone()
                q["best_attempt"] = dict(best) if best else None
                q["attempt_count"] = conn.execute(
                    "SELECT COUNT(*) FROM quiz_attempts WHERE quiz_id=? AND user_id=?",
                    (q["id"], user["id"]),
                ).fetchone()[0]

            assignments = rows_to_dicts(
                conn.execute("SELECT * FROM assignments WHERE course_id=? ORDER BY id ASC", (cid,)).fetchall()
            )
            for a in assignments:
                sub = conn.execute(
                    "SELECT * FROM assignment_submissions WHERE assignment_id=? AND user_id=?",
                    (a["id"], user["id"]),
                ).fetchone()
                a["submission"] = dict(sub) if sub else None

            progress = compute_course_progress(conn, user["id"], cid)
            cert = conn.execute(
                "SELECT * FROM certificates WHERE user_id=? AND course_id=?", (user["id"], cid)
            ).fetchone()

            return self.send_json({
                "course": course_d,
                "is_enrolled": is_enrolled or user["role"] == "admin",
                "lessons": lessons,
                "quizzes": quizzes,
                "assignments": assignments,
                "progress": progress,
                "certificate": dict(cert) if cert else None,
            })

        # ---------- ADMIN GET ROUTES ----------
        if path == "/api/admin/overview":
            if not self.require_auth(conn, "admin"):
                return
            stats = {
                "students": conn.execute("SELECT COUNT(*) FROM users WHERE role='student'").fetchone()[0],
                "courses": conn.execute("SELECT COUNT(*) FROM courses").fetchone()[0],
                "lessons": conn.execute("SELECT COUNT(*) FROM lessons").fetchone()[0],
                "pending_certs": conn.execute("SELECT COUNT(*) FROM certificates WHERE status='pending'").fetchone()[0],
                "approved_certs": conn.execute("SELECT COUNT(*) FROM certificates WHERE status='approved'").fetchone()[0],
                "pending_grading": conn.execute("SELECT COUNT(*) FROM assignment_submissions WHERE status='submitted'").fetchone()[0],
                "new_inquiries": conn.execute("SELECT COUNT(*) FROM inquiries WHERE status='new'").fetchone()[0],
                "announcements": conn.execute("SELECT COUNT(*) FROM announcements").fetchone()[0],
                "timetable_slots": conn.execute("SELECT COUNT(*) FROM timetable WHERE is_active=1").fetchone()[0],
                "badges_awarded": conn.execute("SELECT COUNT(*) FROM student_badges").fetchone()[0],
            }
            pending_certs = rows_to_dicts(
                conn.execute(
                    """SELECT cert.*, u.name AS student_name, u.phone, u.grade, c.title AS course_title
                       FROM certificates cert
                       JOIN users u ON u.id=cert.user_id
                       JOIN courses c ON c.id=cert.course_id
                       WHERE cert.status='pending'
                       ORDER BY cert.requested_at DESC"""
                ).fetchall()
            )
            pending_submissions = rows_to_dicts(
                conn.execute(
                    """SELECT s.*, a.title AS assignment_title, a.max_marks, u.name AS student_name, c.title AS course_title
                       FROM assignment_submissions s
                       JOIN assignments a ON a.id=s.assignment_id
                       JOIN users u ON u.id=s.user_id
                       JOIN courses c ON c.id=a.course_id
                       WHERE s.status='submitted'
                       ORDER BY s.submitted_at DESC"""
                ).fetchall()
            )
            inquiries = rows_to_dicts(
                conn.execute("SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 6").fetchall()
            )
            wa_logs = rows_to_dicts(
                conn.execute("SELECT * FROM whatsapp_logs ORDER BY created_at DESC LIMIT 5").fetchall()
            )
            return self.send_json({
                "stats": stats,
                "pending_certs": pending_certs,
                "pending_submissions": pending_submissions,
                "recent_inquiries": inquiries,
                "recent_wa_logs": wa_logs,
            })

        if path == "/api/admin/students":
            if not self.require_auth(conn, "admin"):
                return
            students = rows_to_dicts(
                conn.execute(
                    """SELECT id, student_code, name, email, phone, parent_name, grade, mode, avatar_color, created_at
                       FROM users WHERE role='student' ORDER BY id DESC"""
                ).fetchall()
            )
            for s in students:
                enr = conn.execute(
                    """SELECT c.id, c.title FROM enrollments e JOIN courses c ON c.id=e.course_id WHERE e.user_id=?""",
                    (s["id"],),
                ).fetchall()
                s["courses"] = rows_to_dicts(enr)
                s["course_ids"] = [c["id"] for c in s["courses"]]
                s["badge_count"] = conn.execute("SELECT COUNT(*) FROM student_badges WHERE user_id=?", (s["id"],)).fetchone()[0]
                s["cert_count"] = conn.execute("SELECT COUNT(*) FROM certificates WHERE user_id=? AND status='approved'", (s["id"],)).fetchone()[0]
                s["lessons_done"] = conn.execute("SELECT COUNT(*) FROM lesson_progress WHERE user_id=? AND completed=1", (s["id"],)).fetchone()[0]
            return self.send_json({"students": students})

        if path == "/api/admin/courses":
            if not self.require_auth(conn, "admin"):
                return
            courses = rows_to_dicts(
                conn.execute(
                    """SELECT c.*, b.name AS badge_name,
                              (SELECT COUNT(*) FROM lessons l WHERE l.course_id=c.id) AS lesson_count,
                              (SELECT COUNT(*) FROM quizzes q WHERE q.course_id=c.id) AS quiz_count,
                              (SELECT COUNT(*) FROM assignments a WHERE a.course_id=c.id) AS assignment_count,
                              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id=c.id) AS student_count
                       FROM courses c LEFT JOIN badges b ON b.id=c.badge_id
                       ORDER BY c.sort_order ASC, c.id ASC"""
                ).fetchall()
            )
            for c in courses:
                c["highlights"] = json.loads(c.get("highlights_json") or "[]")
                c["lessons"] = rows_to_dicts(
                    conn.execute("SELECT * FROM lessons WHERE course_id=? ORDER BY sort_order ASC, id ASC", (c["id"],)).fetchall()
                )
            return self.send_json({"courses": courses})

        if path == "/api/admin/quizzes":
            if not self.require_auth(conn, "admin"):
                return
            quizzes = rows_to_dicts(
                conn.execute(
                    """SELECT q.*, c.title AS course_title,
                              (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id=q.id) AS question_count,
                              (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id=q.id) AS attempt_count
                       FROM quizzes q JOIN courses c ON c.id=q.course_id
                       ORDER BY q.id DESC"""
                ).fetchall()
            )
            for q in quizzes:
                q["questions"] = rows_to_dicts(
                    conn.execute("SELECT * FROM quiz_questions WHERE quiz_id=? ORDER BY sort_order ASC, id ASC", (q["id"],)).fetchall()
                )
            return self.send_json({"quizzes": quizzes})

        if path == "/api/admin/assignments":
            if not self.require_auth(conn, "admin"):
                return
            assignments = rows_to_dicts(
                conn.execute(
                    """SELECT a.*, c.title AS course_title,
                              (SELECT COUNT(*) FROM assignment_submissions s WHERE s.assignment_id=a.id) AS submission_count,
                              (SELECT COUNT(*) FROM assignment_submissions s WHERE s.assignment_id=a.id AND s.status='submitted') AS ungraded_count
                       FROM assignments a JOIN courses c ON c.id=a.course_id
                       ORDER BY a.id DESC"""
                ).fetchall()
            )
            submissions = rows_to_dicts(
                conn.execute(
                    """SELECT s.*, a.title AS assignment_title, a.max_marks, c.title AS course_title, u.name AS student_name, u.phone
                       FROM assignment_submissions s
                       JOIN assignments a ON a.id=s.assignment_id
                       JOIN courses c ON c.id=a.course_id
                       JOIN users u ON u.id=s.user_id
                       ORDER BY (s.status='submitted') DESC, s.submitted_at DESC"""
                ).fetchall()
            )
            return self.send_json({"assignments": assignments, "submissions": submissions})

        if path == "/api/admin/whatsapp/logs":
            if not self.require_auth(conn, "admin"):
                return
            logs = rows_to_dicts(conn.execute("SELECT * FROM whatsapp_logs ORDER BY created_at DESC LIMIT 50").fetchall())
            for lg in logs:
                try:
                    lg["recipients"] = json.loads(lg.get("recipients_json") or "[]")
                except Exception:
                    lg["recipients"] = []
            return self.send_json({"logs": logs})

        if path == "/api/admin/badges":
            if not self.require_auth(conn, "admin"):
                return
            badges = rows_to_dicts(conn.execute("SELECT * FROM badges ORDER BY id ASC").fetchall())
            awarded = rows_to_dicts(
                conn.execute(
                    """SELECT sb.*, b.name AS badge_name, b.color, b.icon, u.name AS student_name, c.title AS course_title
                       FROM student_badges sb
                       JOIN badges b ON b.id=sb.badge_id
                       JOIN users u ON u.id=sb.user_id
                       LEFT JOIN courses c ON c.id=sb.course_id
                       ORDER BY sb.awarded_at DESC LIMIT 50"""
                ).fetchall()
            )
            return self.send_json({"badges": badges, "awarded": awarded})

        if path == "/api/admin/certificates":
            if not self.require_auth(conn, "admin"):
                return
            certs = rows_to_dicts(
                conn.execute(
                    """SELECT cert.*, u.name AS student_name, u.student_code, u.phone, u.grade,
                              c.title AS course_title, c.category, c.accent_color
                       FROM certificates cert
                       JOIN users u ON u.id=cert.user_id
                       JOIN courses c ON c.id=cert.course_id
                       ORDER BY (cert.status='pending') DESC, cert.requested_at DESC"""
                ).fetchall()
            )
            return self.send_json({"certificates": certs})

        if path == "/api/admin/inquiries":
            if not self.require_auth(conn, "admin"):
                return
            rows = rows_to_dicts(conn.execute("SELECT * FROM inquiries ORDER BY (status='new') DESC, created_at DESC").fetchall())
            return self.send_json({"inquiries": rows})

        if path == "/api/admin/settings":
            if not self.require_auth(conn, "admin"):
                return
            return self.send_json({"settings": get_settings(conn)})

        self.send_error_json("Endpoint not found.", 404)

    # ---------------- POST ROUTES ----------------
    def route_post(self, conn, path, body):
        if path == "/api/auth/login":
            email = (body.get("email") or "").strip().lower()
            password = body.get("password") or ""
            row = conn.execute("SELECT * FROM users WHERE LOWER(email)=?", (email,)).fetchone()
            if not row or not verify_password(password, row["password_hash"]):
                return self.send_error_json("Invalid email or password.", 401)
            token = secrets.token_urlsafe(32)
            expires = (datetime.now() + timedelta(days=14)).strftime("%Y-%m-%d %H:%M:%S")
            conn.execute("INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)", (token, row["id"], now_iso(), expires))
            conn.commit()
            cookie_val = self.build_session_cookie(token)
            return self.send_json(
                {"user": sanitize_user(row), "token": token},
                extra_headers={"Set-Cookie": cookie_val},
            )

        if path == "/api/auth/register":
            name = (body.get("name") or "").strip()
            email = (body.get("email") or "").strip().lower()
            password = body.get("password") or ""
            phone = (body.get("phone") or "").strip()
            parent_name = (body.get("parent_name") or "").strip()
            grade = (body.get("grade") or "Grade 6").strip()
            mode = body.get("mode") if body.get("mode") in ("Physical", "Online", "Both") else "Online"
            if not name or not email or len(password) < 5:
                return self.send_error_json("Please enter name, valid email, and password (min 5 chars).")
            if conn.execute("SELECT 1 FROM users WHERE LOWER(email)=?", (email,)).fetchone():
                return self.send_error_json("An account with this email already exists.", 409)
            code = generate_student_code(conn)
            colors = ["#0EA5E9", "#8B5CF6", "#10B981", "#F59E0B", "#EC4899", "#1B1464"]
            color = colors[len(name) % len(colors)]
            cur = conn.execute(
                """INSERT INTO users (student_code, name, email, password_hash, role, phone, parent_name, grade, mode, avatar_color, created_at)
                   VALUES (?, ?, ?, ?, 'student', ?, ?, ?, ?, ?, ?)""",
                (code, name, email, hash_password(password), phone, parent_name, grade, mode, color, now_iso()),
            )
            uid = cur.lastrowid
            # Optionally auto-enroll selected course
            cid = body.get("course_id")
            if cid and str(cid).isdigit():
                conn.execute("INSERT OR IGNORE INTO enrollments (user_id, course_id, enrolled_at) VALUES (?, ?, ?)", (uid, int(cid), now_iso()))
            token = secrets.token_urlsafe(32)
            expires = (datetime.now() + timedelta(days=14)).strftime("%Y-%m-%d %H:%M:%S")
            conn.execute("INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)", (token, uid, now_iso(), expires))
            conn.commit()
            row = conn.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
            cookie_val = self.build_session_cookie(token)
            return self.send_json({"user": sanitize_user(row), "token": token}, 201, {"Set-Cookie": cookie_val})

        if path == "/api/auth/logout":
            token = self.get_session_token()
            if token:
                conn.execute("DELETE FROM sessions WHERE token=?", (token,))
                conn.commit()
            return self.send_json({"ok": True}, extra_headers={"Set-Cookie": "nk_session=; Path=/; Max-Age=0"})

        if path == "/api/inquiries":
            student_name = (body.get("student_name") or "").strip()
            phone = (body.get("phone") or "").strip()
            if not student_name or not phone:
                return self.send_error_json("Please enter student name and WhatsApp / phone number.")
            conn.execute(
                """INSERT INTO inquiries (student_name, parent_name, phone, email, grade, course_interest, mode, message, status, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)""",
                (
                    student_name,
                    (body.get("parent_name") or "").strip(),
                    phone,
                    (body.get("email") or "").strip(),
                    (body.get("grade") or "").strip(),
                    (body.get("course_interest") or "").strip(),
                    (body.get("mode") or "Online").strip(),
                    (body.get("message") or "").strip(),
                    now_iso(),
                ),
            )
            conn.commit()
            return self.send_json({"ok": True, "message": "Thank you! NK Academy will contact you on WhatsApp soon."}, 201)

        if path == "/api/student/enroll":
            user = self.require_auth(conn)
            if not user:
                return
            cid = int(body.get("course_id") or 0)
            if not conn.execute("SELECT 1 FROM courses WHERE id=?", (cid,)).fetchone():
                return self.send_error_json("Course not found.", 404)
            conn.execute("INSERT OR IGNORE INTO enrollments (user_id, course_id, enrolled_at) VALUES (?, ?, ?)", (user["id"], cid, now_iso()))
            conn.commit()
            return self.send_json({"ok": True})

        m = re.fullmatch(r"/api/lessons/(\d+)/toggle-complete", path)
        if m:
            user = self.require_auth(conn)
            if not user:
                return
            lid = int(m.group(1))
            lesson = conn.execute("SELECT id, course_id FROM lessons WHERE id=?", (lid,)).fetchone()
            if not lesson:
                return self.send_error_json("Lesson not found.", 404)
            conn.execute("INSERT OR IGNORE INTO enrollments (user_id, course_id, enrolled_at) VALUES (?, ?, ?)", (user["id"], lesson["course_id"], now_iso()))
            cur_row = conn.execute("SELECT completed FROM lesson_progress WHERE user_id=? AND lesson_id=?", (user["id"], lid)).fetchone()
            new_state = 0 if (cur_row and cur_row["completed"]) else 1
            if "completed" in body:
                new_state = 1 if body["completed"] else 0
            conn.execute(
                """INSERT INTO lesson_progress (user_id, lesson_id, completed, completed_at)
                   VALUES (?, ?, ?, ?)
                   ON CONFLICT(user_id, lesson_id) DO UPDATE SET completed=excluded.completed, completed_at=excluded.completed_at""",
                (user["id"], lid, new_state, now_iso()),
            )
            new_badges = []
            if new_state == 1:
                total_done = conn.execute("SELECT COUNT(*) FROM lesson_progress WHERE user_id=? AND completed=1", (user["id"],)).fetchone()[0]
                if total_done >= 1:
                    b = award_badge_by_slug(conn, user["id"], "first-lesson", lesson["course_id"], "Completed your first video lesson!")
                    if b:
                        new_badges.append(b)
                if total_done >= 5:
                    b = award_badge_by_slug(conn, user["id"], "dedicated-learner", lesson["course_id"], "Completed 5 video lessons!")
                    if b:
                        new_badges.append(b)
            conn.commit()
            progress = compute_course_progress(conn, user["id"], lesson["course_id"])
            return self.send_json({"completed": bool(new_state), "progress": progress, "new_badges": new_badges})

        m = re.fullmatch(r"/api/quizzes/(\d+)/submit", path)
        if m:
            user = self.require_auth(conn)
            if not user:
                return
            qid = int(m.group(1))
            quiz = conn.execute("SELECT * FROM quizzes WHERE id=?", (qid,)).fetchone()
            if not quiz:
                return self.send_error_json("Quiz not found.", 404)
            questions = conn.execute("SELECT * FROM quiz_questions WHERE quiz_id=? ORDER BY sort_order ASC, id ASC", (qid,)).fetchall()
            if not questions:
                return self.send_error_json("This quiz has no questions yet.", 400)
            answers = body.get("answers") or {}
            correct = 0
            details = []
            for q in questions:
                chosen = (answers.get(str(q["id"])) or answers.get(q["id"]) or "").upper()
                is_ok = chosen == q["correct_option"].upper()
                if is_ok:
                    correct += 1
                details.append({
                    "question_id": q["id"],
                    "chosen": chosen,
                    "correct_option": q["correct_option"],
                    "is_correct": is_ok,
                    "explanation": q["explanation"],
                })
            total = len(questions)
            score_pct = round((correct / total) * 100) if total else 0
            passed = 1 if score_pct >= quiz["pass_score"] else 0
            conn.execute(
                """INSERT INTO quiz_attempts (quiz_id, user_id, score_pct, correct_count, total_count, passed, answers_json, attempted_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (qid, user["id"], score_pct, correct, total, passed, json.dumps(answers), now_iso()),
            )
            new_badges = []
            if passed:
                b = award_badge_by_slug(conn, user["id"], "quiz-whiz", quiz["course_id"], f"Scored {score_pct}% on {quiz['title']}!")
                if b:
                    new_badges.append(b)
            conn.commit()
            progress = compute_course_progress(conn, user["id"], quiz["course_id"])
            return self.send_json({
                "score_pct": score_pct,
                "correct_count": correct,
                "total_count": total,
                "passed": bool(passed),
                "pass_score": quiz["pass_score"],
                "details": details,
                "new_badges": new_badges,
                "progress": progress,
            })

        m = re.fullmatch(r"/api/assignments/(\d+)/submit", path)
        if m:
            user = self.require_auth(conn)
            if not user:
                return
            aid = int(m.group(1))
            assignment = conn.execute("SELECT * FROM assignments WHERE id=?", (aid,)).fetchone()
            if not assignment:
                return self.send_error_json("Assignment not found.", 404)
            text = (body.get("submission_text") or "").strip()
            url = (body.get("submission_url") or "").strip()
            if not text and not url:
                return self.send_error_json("Please add your answer notes or a Drive/project link.")
            conn.execute(
                """INSERT INTO assignment_submissions (assignment_id, user_id, submission_text, submission_url, status, submitted_at)
                   VALUES (?, ?, ?, ?, 'submitted', ?)
                   ON CONFLICT(assignment_id, user_id) DO UPDATE SET
                   submission_text=excluded.submission_text,
                   submission_url=excluded.submission_url,
                   status='submitted',
                   submitted_at=excluded.submitted_at""",
                (aid, user["id"], text, url, now_iso()),
            )
            conn.commit()
            progress = compute_course_progress(conn, user["id"], assignment["course_id"])
            return self.send_json({"ok": True, "progress": progress})

        if path == "/api/certificates/request":
            user = self.require_auth(conn)
            if not user:
                return
            cid = int(body.get("course_id") or 0)
            existing = conn.execute("SELECT * FROM certificates WHERE user_id=? AND course_id=?", (user["id"], cid)).fetchone()
            if existing:
                if existing["status"] == "rejected":
                    conn.execute("UPDATE certificates SET status='pending', requested_at=?, teacher_note='' WHERE id=?", (now_iso(), existing["id"]))
                    conn.commit()
                    return self.send_json({"ok": True, "status": "pending", "cert_code": existing["cert_code"]})
                return self.send_json({"ok": True, "status": existing["status"], "cert_code": existing["cert_code"], "message": "Certificate already requested or issued."})
            prog = compute_course_progress(conn, user["id"], cid)
            if not prog["eligible_for_certificate"]:
                return self.send_error_json("Please complete all video lessons, quizzes, and assignments first.", 400)
            code = generate_cert_code(conn)
            grade_label = suggest_grade_label(prog["score_avg"])
            conn.execute(
                """INSERT INTO certificates (cert_code, user_id, course_id, status, grade_label, score_avg, requested_at)
                   VALUES (?, ?, ?, 'pending', ?, ?, ?)""",
                (code, user["id"], cid, grade_label, prog["score_avg"], now_iso()),
            )
            conn.commit()
            return self.send_json({"ok": True, "status": "pending", "cert_code": code, "grade_label": grade_label}, 201)

        # ---------- ADMIN POST ROUTES ----------
        if path == "/api/admin/students":
            if not self.require_auth(conn, "admin"):
                return
            name = (body.get("name") or "").strip()
            email = (body.get("email") or "").strip().lower()
            phone = (body.get("phone") or "").strip()
            if not name or not email:
                return self.send_error_json("Name and email are required.")
            if conn.execute("SELECT 1 FROM users WHERE LOWER(email)=?", (email,)).fetchone():
                return self.send_error_json("Email already registered.", 409)
            pw = (body.get("password") or "student123").strip()
            code = generate_student_code(conn)
            colors = ["#0EA5E9", "#8B5CF6", "#10B981", "#F59E0B", "#EC4899", "#1B1464"]
            cur = conn.execute(
                """INSERT INTO users (student_code, name, email, password_hash, role, phone, parent_name, grade, mode, avatar_color, created_at)
                   VALUES (?, ?, ?, ?, 'student', ?, ?, ?, ?, ?, ?)""",
                (code, name, email, hash_password(pw), phone, (body.get("parent_name") or "").strip(), (body.get("grade") or "Grade 6").strip(), body.get("mode") or "Both", colors[len(name) % len(colors)], now_iso()),
            )
            uid = cur.lastrowid
            for cid in (body.get("course_ids") or []):
                if str(cid).isdigit():
                    conn.execute("INSERT OR IGNORE INTO enrollments (user_id, course_id, enrolled_at) VALUES (?, ?, ?)", (uid, int(cid), now_iso()))
            conn.commit()
            return self.send_json({"ok": True, "id": uid, "student_code": code}, 201)

        if path == "/api/admin/courses":
            if not self.require_auth(conn, "admin"):
                return
            title = (body.get("title") or "").strip()
            if not title:
                return self.send_error_json("Course title is required.")
            slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-") + f"-{secrets.token_hex(2)}"
            highlights = body.get("highlights") or []
            if isinstance(highlights, str):
                highlights = [h.strip() for h in highlights.split("\n") if h.strip()]
            cur = conn.execute(
                """INSERT INTO courses (slug, title, title_si, category, grade_range, mode, duration_weeks, fee_lkr, description, description_si, highlights_json, badge_id, accent_color, icon, is_featured, sort_order, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 99, ?)""",
                (
                    slug, title, (body.get("title_si") or "").strip(), (body.get("category") or "ICT").strip(),
                    (body.get("grade_range") or "All Grades").strip(), (body.get("mode") or "Physical & Online").strip(),
                    int(body.get("duration_weeks") or 8), int(body.get("fee_lkr") or 2500),
                    (body.get("description") or "").strip(), (body.get("description_si") or "").strip(),
                    json.dumps(highlights), int(body["badge_id"]) if body.get("badge_id") else None,
                    (body.get("accent_color") or "#0EA5E9").strip(), (body.get("icon") or "monitor").strip(), now_iso(),
                ),
            )
            conn.commit()
            return self.send_json({"ok": True, "id": cur.lastrowid}, 201)

        if path == "/api/admin/lessons":
            if not self.require_auth(conn, "admin"):
                return
            cid = int(body.get("course_id") or 0)
            title = (body.get("title") or "").strip()
            yurl = (body.get("youtube_url") or "").strip()
            if not cid or not title:
                return self.send_error_json("Course and lesson title are required.")
            yid = extract_youtube_id(yurl)
            cur = conn.execute(
                """INSERT INTO lessons (course_id, module_name, title, title_si, youtube_url, youtube_id, duration_mins, summary, notes_url, sort_order, is_free_preview, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    cid, (body.get("module_name") or "Module 1").strip(), title, (body.get("title_si") or "").strip(),
                    yurl, yid, int(body.get("duration_mins") or 20), (body.get("summary") or "").strip(),
                    (body.get("notes_url") or "").strip(), int(body.get("sort_order") or 1),
                    1 if body.get("is_free_preview") else 0, now_iso(),
                ),
            )
            conn.commit()
            return self.send_json({"ok": True, "id": cur.lastrowid, "youtube_id": yid}, 201)

        if path == "/api/admin/quizzes":
            if not self.require_auth(conn, "admin"):
                return
            cid = int(body.get("course_id") or 0)
            title = (body.get("title") or "").strip()
            questions = body.get("questions") or []
            if not cid or not title or not questions:
                return self.send_error_json("Course, title, and at least 1 question are required.")
            qid = conn.execute(
                """INSERT INTO quizzes (course_id, title, description, pass_score, time_limit_mins, created_at)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (cid, title, (body.get("description") or "").strip(), int(body.get("pass_score") or 60), int(body.get("time_limit_mins") or 10), now_iso()),
            ).lastrowid
            for i, q in enumerate(questions, start=1):
                conn.execute(
                    """INSERT INTO quiz_questions (quiz_id, question, option_a, option_b, option_c, option_d, correct_option, explanation, sort_order)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                    (
                        qid, q.get("question", ""), q.get("option_a", ""), q.get("option_b", ""),
                        q.get("option_c", ""), q.get("option_d", ""),
                        (q.get("correct_option") or "A").upper(), q.get("explanation", ""), i,
                    ),
                )
            conn.commit()
            return self.send_json({"ok": True, "id": qid}, 201)

        if path == "/api/admin/assignments":
            if not self.require_auth(conn, "admin"):
                return
            cid = int(body.get("course_id") or 0)
            title = (body.get("title") or "").strip()
            if not cid or not title:
                return self.send_error_json("Course and assignment title are required.")
            aid = conn.execute(
                """INSERT INTO assignments (course_id, title, instructions, due_date, max_marks, created_at)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (cid, title, (body.get("instructions") or "").strip(), (body.get("due_date") or "").strip(), int(body.get("max_marks") or 100), now_iso()),
            ).lastrowid
            conn.commit()
            return self.send_json({"ok": True, "id": aid}, 201)

        if path == "/api/admin/timetable":
            if not self.require_auth(conn, "admin"):
                return
            title = (body.get("title") or "").strip()
            day = (body.get("day_of_week") or "Saturday").strip()
            st = (body.get("start_time") or "").strip()
            et = (body.get("end_time") or "").strip()
            mode = body.get("mode") if body.get("mode") in ("Physical", "Online") else "Physical"
            if not title or not st or not et:
                return self.send_error_json("Class title, start time, and end time are required.")
            cid = int(body["course_id"]) if str(body.get("course_id") or "").isdigit() else None
            tid = conn.execute(
                """INSERT INTO timetable (course_id, title, grade_label, day_of_week, start_time, end_time, mode, location_or_link, teacher_note, is_active, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)""",
                (cid, title, (body.get("grade_label") or "").strip(), day, st, et, mode, (body.get("location_or_link") or "").strip(), (body.get("teacher_note") or "").strip(), now_iso()),
            ).lastrowid
            conn.commit()
            return self.send_json({"ok": True, "id": tid}, 201)

        if path == "/api/admin/announcements":
            if not self.require_auth(conn, "admin"):
                return
            title = (body.get("title") or "").strip()
            text = (body.get("body") or "").strip()
            if not title or not text:
                return self.send_error_json("Announcement title and message are required.")
            cid = int(body["target_course_id"]) if str(body.get("target_course_id") or "").isdigit() else None
            prio = body.get("priority") if body.get("priority") in ("normal", "important", "urgent") else "normal"
            tmode = body.get("target_mode") if body.get("target_mode") in ("All", "Physical", "Online") else "All"
            aid = conn.execute(
                """INSERT INTO announcements (title, title_si, body, body_si, priority, target_course_id, target_mode, is_pinned, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (title, (body.get("title_si") or "").strip(), text, (body.get("body_si") or "").strip(), prio, cid, tmode, 1 if body.get("is_pinned") else 0, now_iso()),
            ).lastrowid
            conn.commit()
            return self.send_json({"ok": True, "id": aid}, 201)

        if path == "/api/admin/whatsapp/send":
            if not self.require_auth(conn, "admin"):
                return
            title = (body.get("title") or "WhatsApp Message").strip()
            message = (body.get("message") or "").strip()
            channel = (body.get("channel") or "Individual wa.me").strip()
            recipients = body.get("recipients") or []  # list of {name, phone}
            if not message:
                return self.send_error_json("Message text is required.")
            links = []
            names = []
            encoded = quote(message)
            for r in recipients:
                phone_norm = normalize_sl_phone(r.get("phone", ""))
                if phone_norm:
                    links.append({
                        "name": r.get("name", "Student"),
                        "phone": r.get("phone", ""),
                        "wa_number": phone_norm,
                        "url": f"https://wa.me/{phone_norm}?text={encoded}",
                    })
                    names.append(r.get("name", phone_norm))
            conn.execute(
                """INSERT INTO whatsapp_logs (title, message, recipient_count, recipients_json, channel, created_at)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (title, message, len(names) if names else int(body.get("group_count") or 0), json.dumps(names), channel, now_iso()),
            )
            conn.commit()
            return self.send_json({"ok": True, "links": links, "message": message})

        if path == "/api/admin/badges/award":
            if not self.require_auth(conn, "admin"):
                return
            uid = int(body.get("user_id") or 0)
            bid = int(body.get("badge_id") or 0)
            cid = int(body["course_id"]) if str(body.get("course_id") or "").isdigit() else None
            note = (body.get("note") or "Awarded by NK Academy Teacher").strip()
            if not uid or not bid:
                return self.send_error_json("Please select both student and badge.")
            conn.execute(
                """INSERT OR REPLACE INTO student_badges (user_id, badge_id, course_id, note, awarded_at)
                   VALUES (?, ?, ?, ?, ?)""",
                (uid, bid, cid, note, now_iso()),
            )
            conn.commit()
            return self.send_json({"ok": True})

        if path == "/api/admin/certificates/issue":
            admin = self.require_auth(conn, "admin")
            if not admin:
                return
            uid = int(body.get("user_id") or 0)
            cid = int(body.get("course_id") or 0)
            if not uid or not cid:
                return self.send_error_json("Please select both student and course.")
            grade_label = (body.get("grade_label") or "Distinction").strip()
            note = (body.get("teacher_note") or "Successfully completed the course requirements.").strip()
            score_avg = int(body.get("score_avg") or 90)
            settings = get_settings(conn)
            approver = settings.get("teacher_name") or admin["name"]
            existing = conn.execute("SELECT id, cert_code FROM certificates WHERE user_id=? AND course_id=?", (uid, cid)).fetchone()
            if existing:
                conn.execute(
                    """UPDATE certificates SET status='approved', grade_label=?, score_avg=?, teacher_note=?,
                       approved_by=?, issued_date=?, approved_at=? WHERE id=?""",
                    (grade_label, score_avg, note, approver, body.get("issued_date") or today_iso(), now_iso(), existing["id"]),
                )
                cert_id = existing["id"]
                cert_code = existing["cert_code"]
            else:
                cert_code = generate_cert_code(conn)
                cert_id = conn.execute(
                    """INSERT INTO certificates (cert_code, user_id, course_id, status, grade_label, score_avg, teacher_note, approved_by, issued_date, requested_at, approved_at)
                       VALUES (?, ?, ?, 'approved', ?, ?, ?, ?, ?, ?, ?)""",
                    (cert_code, uid, cid, grade_label, score_avg, note, approver, body.get("issued_date") or today_iso(), now_iso(), now_iso()),
                ).lastrowid
            # Automatically award course badge
            course = conn.execute("SELECT badge_id, title FROM courses WHERE id=?", (cid,)).fetchone()
            if course and course["badge_id"]:
                conn.execute(
                    """INSERT OR IGNORE INTO student_badges (user_id, badge_id, course_id, note, awarded_at)
                       VALUES (?, ?, ?, ?, ?)""",
                    (uid, course["badge_id"], cid, f"Earned with certificate {cert_code}", now_iso()),
                )
            conn.commit()
            return self.send_json({"ok": True, "id": cert_id, "cert_code": cert_code}, 201)

        self.send_error_json("Endpoint not found.", 404)

    # ---------------- PUT ROUTES ----------------
    def route_put(self, conn, path, body):
        m = re.fullmatch(r"/api/admin/students/(\d+)", path)
        if m:
            if not self.require_auth(conn, "admin"):
                return
            sid = int(m.group(1))
            conn.execute(
                """UPDATE users SET name=?, phone=?, parent_name=?, grade=?, mode=? WHERE id=? AND role='student'""",
                ((body.get("name") or "").strip(), (body.get("phone") or "").strip(), (body.get("parent_name") or "").strip(), (body.get("grade") or "").strip(), body.get("mode") or "Both", sid),
            )
            if "course_ids" in body:
                conn.execute("DELETE FROM enrollments WHERE user_id=?", (sid,))
                for cid in body["course_ids"]:
                    if str(cid).isdigit():
                        conn.execute("INSERT OR IGNORE INTO enrollments (user_id, course_id, enrolled_at) VALUES (?, ?, ?)", (sid, int(cid), now_iso()))
            conn.commit()
            return self.send_json({"ok": True})

        m = re.fullmatch(r"/api/admin/courses/(\d+)", path)
        if m:
            if not self.require_auth(conn, "admin"):
                return
            cid = int(m.group(1))
            highlights = body.get("highlights")
            hl_json = json.dumps(highlights if isinstance(highlights, list) else [h.strip() for h in (highlights or "").split("\n") if h.strip()]) if highlights is not None else None
            if hl_json is not None:
                conn.execute(
                    """UPDATE courses SET title=?, title_si=?, category=?, grade_range=?, mode=?, duration_weeks=?, fee_lkr=?, description=?, description_si=?, highlights_json=?, accent_color=? WHERE id=?""",
                    (
                        (body.get("title") or "").strip(), (body.get("title_si") or "").strip(), (body.get("category") or "ICT").strip(),
                        (body.get("grade_range") or "").strip(), (body.get("mode") or "Physical & Online").strip(),
                        int(body.get("duration_weeks") or 8), int(body.get("fee_lkr") or 2500),
                        (body.get("description") or "").strip(), (body.get("description_si") or "").strip(),
                        hl_json, (body.get("accent_color") or "#0EA5E9").strip(), cid,
                    ),
                )
            else:
                conn.execute(
                    """UPDATE courses SET title=?, category=?, grade_range=?, mode=?, fee_lkr=?, description=? WHERE id=?""",
                    ((body.get("title") or "").strip(), (body.get("category") or "ICT").strip(), (body.get("grade_range") or "").strip(), (body.get("mode") or "Physical & Online").strip(), int(body.get("fee_lkr") or 2500), (body.get("description") or "").strip(), cid),
                )
            conn.commit()
            return self.send_json({"ok": True})

        m = re.fullmatch(r"/api/admin/lessons/(\d+)", path)
        if m:
            if not self.require_auth(conn, "admin"):
                return
            lid = int(m.group(1))
            yurl = (body.get("youtube_url") or "").strip()
            yid = extract_youtube_id(yurl)
            conn.execute(
                """UPDATE lessons SET module_name=?, title=?, title_si=?, youtube_url=?, youtube_id=?, duration_mins=?, summary=?, notes_url=?, sort_order=? WHERE id=?""",
                (
                    (body.get("module_name") or "Module 1").strip(), (body.get("title") or "").strip(),
                    (body.get("title_si") or "").strip(), yurl, yid, int(body.get("duration_mins") or 20),
                    (body.get("summary") or "").strip(), (body.get("notes_url") or "").strip(),
                    int(body.get("sort_order") or 1), lid,
                ),
            )
            conn.commit()
            return self.send_json({"ok": True, "youtube_id": yid})

        m = re.fullmatch(r"/api/admin/submissions/(\d+)/grade", path)
        if m:
            if not self.require_auth(conn, "admin"):
                return
            sub_id = int(m.group(1))
            sub = conn.execute(
                """SELECT s.*, a.course_id FROM assignment_submissions s JOIN assignments a ON a.id=s.assignment_id WHERE s.id=?""",
                (sub_id,),
            ).fetchone()
            if not sub:
                return self.send_error_json("Submission not found.", 404)
            marks = int(body["marks"]) if body.get("marks") not in (None, "") else None
            status = body.get("status") if body.get("status") in ("graded", "revision") else "graded"
            feedback = (body.get("feedback") or "").strip()
            conn.execute(
                "UPDATE assignment_submissions SET marks=?, status=?, feedback=?, graded_at=? WHERE id=?",
                (marks, status, feedback, now_iso(), sub_id),
            )
            if status == "graded":
                award_badge_by_slug(conn, sub["user_id"], "assignment-star", sub["course_id"], f"Graded {marks} marks on assignment!")
            conn.commit()
            return self.send_json({"ok": True})

        m = re.fullmatch(r"/api/admin/timetable/(\d+)", path)
        if m:
            if not self.require_auth(conn, "admin"):
                return
            tid = int(m.group(1))
            cid = int(body["course_id"]) if str(body.get("course_id") or "").isdigit() else None
            conn.execute(
                """UPDATE timetable SET course_id=?, title=?, grade_label=?, day_of_week=?, start_time=?, end_time=?, mode=?, location_or_link=?, teacher_note=? WHERE id=?""",
                (cid, (body.get("title") or "").strip(), (body.get("grade_label") or "").strip(), body.get("day_of_week"), body.get("start_time"), body.get("end_time"), body.get("mode"), (body.get("location_or_link") or "").strip(), (body.get("teacher_note") or "").strip(), tid),
            )
            conn.commit()
            return self.send_json({"ok": True})

        m = re.fullmatch(r"/api/admin/announcements/(\d+)", path)
        if m:
            if not self.require_auth(conn, "admin"):
                return
            aid = int(m.group(1))
            conn.execute(
                """UPDATE announcements SET title=?, title_si=?, body=?, body_si=?, priority=?, target_mode=?, is_pinned=? WHERE id=?""",
                ((body.get("title") or "").strip(), (body.get("title_si") or "").strip(), (body.get("body") or "").strip(), (body.get("body_si") or "").strip(), body.get("priority") or "normal", body.get("target_mode") or "All", 1 if body.get("is_pinned") else 0, aid),
            )
            conn.commit()
            return self.send_json({"ok": True})

        m = re.fullmatch(r"/api/admin/certificates/(\d+)/review", path)
        if m:
            admin = self.require_auth(conn, "admin")
            if not admin:
                return
            cert_id = int(m.group(1))
            cert = conn.execute("SELECT * FROM certificates WHERE id=?", (cert_id,)).fetchone()
            if not cert:
                return self.send_error_json("Certificate not found.", 404)
            action = body.get("status")
            if action not in ("approved", "rejected"):
                return self.send_error_json("Status must be approved or rejected.")
            settings = get_settings(conn)
            approver = settings.get("teacher_name") or admin["name"]
            grade_label = (body.get("grade_label") or cert["grade_label"] or "Merit").strip()
            note = (body.get("teacher_note") or cert["teacher_note"] or "").strip()
            issued_date = body.get("issued_date") or today_iso()
            conn.execute(
                """UPDATE certificates SET status=?, grade_label=?, teacher_note=?, approved_by=?, issued_date=?, approved_at=? WHERE id=?""",
                (action, grade_label, note, approver if action == "approved" else "", issued_date if action == "approved" else "", now_iso(), cert_id),
            )
            if action == "approved":
                course = conn.execute("SELECT badge_id FROM courses WHERE id=?", (cert["course_id"],)).fetchone()
                if course and course["badge_id"]:
                    conn.execute(
                        """INSERT OR IGNORE INTO student_badges (user_id, badge_id, course_id, note, awarded_at)
                           VALUES (?, ?, ?, ?, ?)""",
                        (cert["user_id"], course["badge_id"], cert["course_id"], f"Approved certificate {cert['cert_code']}", now_iso()),
                    )
            conn.commit()
            return self.send_json({"ok": True, "status": action})

        m = re.fullmatch(r"/api/admin/inquiries/(\d+)", path)
        if m:
            if not self.require_auth(conn, "admin"):
                return
            iid = int(m.group(1))
            status = body.get("status") if body.get("status") in ("new", "contacted", "enrolled") else "contacted"
            conn.execute("UPDATE inquiries SET status=? WHERE id=?", (status, iid))
            conn.commit()
            return self.send_json({"ok": True})

        if path == "/api/admin/settings":
            if not self.require_auth(conn, "admin"):
                return
            for k, v in body.items():
                if isinstance(v, str):
                    conn.execute("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", (k, v.strip()))
            conn.commit()
            return self.send_json({"ok": True, "settings": get_settings(conn)})

        self.send_error_json("Endpoint not found.", 404)

    # ---------------- DELETE ROUTES ----------------
    def route_delete(self, conn, path):
        if not self.require_auth(conn, "admin"):
            return
        patterns = [
            (r"/api/admin/students/(\d+)", "DELETE FROM users WHERE id=? AND role='student'"),
            (r"/api/admin/courses/(\d+)", "DELETE FROM courses WHERE id=?"),
            (r"/api/admin/lessons/(\d+)", "DELETE FROM lessons WHERE id=?"),
            (r"/api/admin/quizzes/(\d+)", "DELETE FROM quizzes WHERE id=?"),
            (r"/api/admin/assignments/(\d+)", "DELETE FROM assignments WHERE id=?"),
            (r"/api/admin/timetable/(\d+)", "DELETE FROM timetable WHERE id=?"),
            (r"/api/admin/announcements/(\d+)", "DELETE FROM announcements WHERE id=?"),
            (r"/api/admin/certificates/(\d+)", "DELETE FROM certificates WHERE id=?"),
            (r"/api/admin/inquiries/(\d+)", "DELETE FROM inquiries WHERE id=?"),
        ]
        for pat, sql in patterns:
            m = re.fullmatch(pat, path)
            if m:
                conn.execute(sql, (int(m.group(1)),))
                conn.commit()
                return self.send_json({"ok": True})
        self.send_error_json("Endpoint not found.", 404)


def main():
    init_db()
    server = ThreadingHTTPServer((HOST, PORT), NKHandler)
    print(f"===============================================")
    print(f"  NK Academy Web System & LMS is running!")
    print(f"  Open: http://localhost:{PORT}")
    print(f"  Teacher Login: mailtonke@gmail.com / nkadmin123")
    print(f"  Student Demo : kavindu@student.nk / student123")
    print(f"===============================================")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down NK Academy server...")
        server.server_close()


if __name__ == "__main__":
    main()

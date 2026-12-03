#!/usr/bin/env python3
"""
Satya Setu — Management CLI (manage.py)
Provides standard management commands:
  python manage.py runserver [port]   - Starts local PostgreSQL (port 5433) and Python backend API server (port 8000)
  python manage.py status             - Checks database cluster status, connection, and table row counts
  python manage.py migrate            - Verifies and applies database schema and constraints
  python manage.py seed               - Seeds default staff accounts, sample attendance, and daily planners
  python manage.py shell              - Interactive Python shell with PostgresManager preloaded
"""

import os
import sys
import subprocess
import time
import signal

# ─── 0. Version & Virtual Environment Compatibility Guard ───────
# The project's precompiled native C extensions (psycopg2, numpy, cryptography)
# in backend/libs are built for Python 3.14. If the active environment (e.g. conda, virtualenv)
# is running a different Python version (such as Python 3.12 or 3.10), auto-switch to
# the system's Python 3.14 interpreter so all binary C modules load without error.
if sys.version_info[:2] != (3, 14):
    for candidate in ["/usr/bin/python3.14", "/usr/bin/python3", "python3.14", "python3"]:
        try:
            chk = subprocess.run(
                [candidate, "-c", "import sys; sys.exit(0 if sys.version_info[:2] == (3, 14) else 1)"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            if chk.returncode == 0:
                # Re-exec under Python 3.14
                print(f"[*] Detected Python {sys.version.split()[0]}. Auto-switching to Python 3.14 ({candidate}) for compiled backend modules...")
                os.execv(candidate, [candidate, os.path.abspath(__file__)] + sys.argv[1:])
        except Exception:
            continue

# ─── Resolve Paths ─────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Find project root (contains postgres_data)
if os.path.isdir(os.path.join(BASE_DIR, "postgres_data")):
    PROJECT_ROOT = BASE_DIR
elif os.path.isdir(os.path.join(BASE_DIR, "..", "postgres_data")):
    PROJECT_ROOT = os.path.abspath(os.path.join(BASE_DIR, ".."))
else:
    PROJECT_ROOT = "/home/jenil/SatyaPrakash/Satya-Setu"

PG_DATA = os.path.join(PROJECT_ROOT, "postgres_data")

# Find backend dir
if os.path.isdir(os.path.join(BASE_DIR, "satya-setu", "backend")):
    BACKEND_DIR = os.path.join(BASE_DIR, "satya-setu", "backend")
elif os.path.isdir(os.path.join(BASE_DIR, "backend")):
    BACKEND_DIR = os.path.join(BASE_DIR, "backend")
elif os.path.isdir(os.path.join(PROJECT_ROOT, "satya-setu", "backend")):
    BACKEND_DIR = os.path.join(PROJECT_ROOT, "satya-setu", "backend")
else:
    BACKEND_DIR = BASE_DIR

# Add backend and backend/libs to sys.path
sys.path.insert(0, BACKEND_DIR)
libs_path = os.path.join(BACKEND_DIR, "libs")
if os.path.isdir(libs_path):
    sys.path.insert(0, libs_path)


# ─── PostgreSQL Helpers ────────────────────────────────────────

def find_pg_bin(binary_name):
    for v in ["16", "15", "18"]:
        candidate = f"/usr/lib/postgresql/{v}/bin/{binary_name}"
        if os.path.isfile(candidate) and os.access(candidate, os.X_OK):
            return candidate
    return binary_name


def is_pg_ready(port=5433):
    pg_isready = find_pg_bin("pg_isready")
    ret = subprocess.run([pg_isready, "-h", "/tmp", "-p", str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if ret.returncode == 0:
        return True
    ret = subprocess.run([pg_isready, "-h", "127.0.0.1", "-p", str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return ret.returncode == 0


def ensure_postgres_running(port=5433):
    if is_pg_ready(port):
        print(f"[✓] PostgreSQL cluster active on port {port}.")
        return True

    print(f"[*] Starting local PostgreSQL 16 cluster on port {port}...")

    # Clean stale PID file if present and process not alive
    pid_file = os.path.join(PG_DATA, "postmaster.pid")
    if os.path.isfile(pid_file):
        try:
            with open(pid_file, "r") as f:
                first_line = f.readline().strip()
                pid = int(first_line) if first_line.isdigit() else None
            if pid:
                try:
                    os.kill(pid, 0)
                except OSError:
                    print(f"[*] Removing stale postmaster.pid (PID {pid} not running)...")
                    os.remove(pid_file)
        except Exception:
            pass

    pg_ctl = find_pg_bin("pg_ctl")
    log_file = os.path.join(PG_DATA, "server.log")
    cmd = [pg_ctl, "-D", PG_DATA, "-l", log_file, "start"]
    ret = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)

    # Wait up to 5 seconds for PostgreSQL to become ready
    for _ in range(10):
        time.sleep(0.5)
        if is_pg_ready(port):
            print(f"[✓] PostgreSQL started successfully on port {port}.")
            return True

    print(f"[!] PostgreSQL could not start. Please check logs at {log_file}")
    if ret.stderr:
        print(ret.stderr)
    return False


# ─── Commands ──────────────────────────────────────────────────

def cmd_runserver(args):
    port = 8000
    if len(args) > 0 and args[0].isdigit():
        port = int(args[0])

    print("=" * 62)
    print("  SATYA SETU — Institutional Management & AI Biometric Stack")
    print("=" * 62)

    # 1. Start PostgreSQL if not already running
    if not ensure_postgres_running(5433):
        sys.exit(1)

    # 2. Free port 8000 if occupied
    try:
        fuser_ret = subprocess.run(["fuser", f"{port}/tcp"], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
        if fuser_ret.stdout.strip():
            print(f"[*] Port {port} occupied, terminating previous server process...")
            subprocess.run(["fuser", "-k", f"{port}/tcp"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            time.sleep(1)
    except Exception:
        pass

    # 3. Start Python API & Biometric Server
    os.environ["PGHOST"] = "/tmp"
    os.environ["PGPORT"] = "5433"
    os.environ["PGUSER"] = "postgres"
    os.environ["PGDATABASE"] = "satya_setu"
    os.environ["BIOMETRIC_PORT"] = str(port)

    import biometric_server
    from aiohttp import web

    app = biometric_server.create_app()
    print(f"[✓] Satya Setu backend API server starting on http://127.0.0.1:{port}")
    print(f"[✓] Supabase Auth, PostgREST & AI Biometrics active")
    print(f"    Press CONTROL-C to quit.")
    print("-" * 62)

    web.run_app(app, host="0.0.0.0", port=port)


def cmd_status(args):
    print("=" * 62)
    print("  Satya Setu System Status")
    print("=" * 62)
    pg_active = is_pg_ready(5433)
    print(f"• PostgreSQL Port 5433: {'ONLINE [✓]' if pg_active else 'OFFLINE [✗]'}")

    if pg_active:
        from postgres_manager import PostgresManager
        pg = PostgresManager()
        stats = pg.get_dashboard_stats()
        print(f"• Total Staff Cadre:    {stats['total_staff']}")
        print(f"• Present Today:        {stats['present_today']}")
        print(f"• Late Arrivals Today:  {stats['late_today']}")
        print(f"• On Approved Leave:    {stats['on_leave']}")
        print(f"• Attendance Rate:      {stats['attendance_rate']}%")

        statuses = pg.get_staff_biometric_statuses()
        registered = sum(1 for s in statuses if s.get("registration_status") == "registered")
        print(f"• Biometric Enrolled:   {registered} / {len(statuses)} staff")

    try:
        import urllib.request
        with urllib.request.urlopen("http://127.0.0.1:8000/api/v1/health", timeout=2) as r:
            if r.status == 200:
                print("• Backend API Server:   ONLINE [✓] (http://127.0.0.1:8000)")
    except Exception:
        print("• Backend API Server:   STOPPED (run: python manage.py runserver)")
    print("=" * 62)


def cmd_migrate(args):
    print("[*] Verifying PostgreSQL schema and constraints...")
    ensure_postgres_running(5433)
    from postgres_manager import PostgresManager
    pg = PostgresManager()

    sql_file = os.path.join(BACKEND_DIR, "init_postgres_schema.sql")
    if os.path.isfile(sql_file):
        with open(sql_file, "r") as f:
            sql = f.read()

        with pg.get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(sql)
                # Fix audit log constraint if needed
                cur.execute("""
                ALTER TABLE public.biometric_audit_logs DROP CONSTRAINT IF EXISTS biometric_audit_logs_action_check;
                ALTER TABLE public.biometric_audit_logs ADD CONSTRAINT biometric_audit_logs_action_check
                  CHECK (action IN ('enrollment', 're_enrollment', 'verification', 'verification_success', 'verification_failure', 'revocation', 'failed_attempt'));
                """)
                conn.commit()
        print("[✓] Schema and constraints verified successfully.")
    else:
        print(f"[!] Schema file not found at {sql_file}")


def cmd_seed(args):
    print("[*] Seeding faculty directory and initial data...")
    ensure_postgres_running(5433)
    import_script = os.path.join(BACKEND_DIR, "import_supabase_data.py")
    if os.path.isfile(import_script):
        subprocess.run([sys.executable, import_script])
    print("[✓] Seeding completed.")


def cmd_shell(args):
    ensure_postgres_running(5433)
    from postgres_manager import PostgresManager
    pg = PostgresManager()
    print("[*] Satya Setu interactive Python shell. 'pg' PostgresManager is preloaded.")
    import code
    code.interact(local={"pg": pg})


def print_help():
    print("""
Satya Setu Management Commands:
  python manage.py runserver [port]   Start PostgreSQL & local backend API server (default port 8000)
  python manage.py status             Check PostgreSQL connection, tables, and server health
  python manage.py migrate            Apply schema migrations and constraints
  python manage.py seed               Seed faculty directory and sample attendance
  python manage.py shell              Open Python interactive shell with PostgresManager

Frontend Command:
  npm run web                         Start Expo React Native Web frontend (inside satya-setu/)
""")


# ─── Main Dispatcher ───────────────────────────────────────────

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print_help()
        sys.exit(0)

    subcommand = sys.argv[1].lower()
    extra_args = sys.argv[2:]

    if subcommand == "runserver":
        cmd_runserver(extra_args)
    elif subcommand == "status":
        cmd_status(extra_args)
    elif subcommand in ("migrate", "makemigrations"):
        cmd_migrate(extra_args)
    elif subcommand == "seed":
        cmd_seed(extra_args)
    elif subcommand == "shell":
        cmd_shell(extra_args)
    elif subcommand in ("help", "--help", "-h"):
        print_help()
    else:
        print(f"Unknown command: '{subcommand}'")
        print_help()
        sys.exit(1)

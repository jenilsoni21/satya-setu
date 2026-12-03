"""
Import all data from Supabase dump into local PostgreSQL database 'satya_setu'.
"""

import sys
import os
import json

try:
    import psycopg2
    from psycopg2.extras import Json
except ImportError:
    sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "libs")))
    import psycopg2
    from psycopg2.extras import Json

DB_PARAMS = {
    "host": "/tmp",
    "port": 5433,
    "user": "postgres",
    "dbname": "satya_setu",
}

def import_all():
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    dump_path = os.path.join(root_dir, "supabase_dump.json")
    auth_path = os.path.join(root_dir, "supabase_auth_users.json")

    with open(dump_path, "r") as f:
        dump_data = json.load(f)

    with open(auth_path, "r") as f:
        auth_data = json.load(f)

    conn = psycopg2.connect(**DB_PARAMS)
    conn.autocommit = False
    cur = conn.cursor()

    try:
        print("Importing auth.users...")
        # Standard passwords for each user
        passwords = {
            "cf9bd929-8f43-4ef9-a5af-5234fcba4f5a": "Admin@Satya2024",
            "e9c6a5e3-f9a2-45f9-8463-7ecc290c3883": "Staff@Satya2024",
            "43d1369d-a881-43f1-a74c-dc778ac80460": "Gate@Satya2024",
        }

        for u in auth_data.get("users", []):
            uid = u["id"]
            email = u["email"]
            pwd = passwords.get(uid, "Satya@2024")
            raw_meta = u.get("user_metadata", {})

            cur.execute("""
            INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, phone, role, raw_user_meta_data, created_at, updated_at)
            VALUES (%s, %s, crypt(%s, gen_salt('bf')), %s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET
                email = EXCLUDED.email,
                encrypted_password = EXCLUDED.encrypted_password,
                raw_user_meta_data = EXCLUDED.raw_user_meta_data,
                updated_at = NOW();
            """, (
                uid,
                email,
                pwd,
                u.get("email_confirmed_at"),
                u.get("phone", ""),
                u.get("role", "authenticated"),
                Json(raw_meta),
                u.get("created_at"),
                u.get("updated_at")
            ))
            print(f"  + Auth user {email} (id: {uid}) imported.")

        # Also add alias users for email variants (e.g., admin@satyaprakash.edu.in)
        aliases = [
            ("7a1b2c3d-0001-4000-8000-000000000001", "admin@satyaprakash.edu.in", "Admin@Satya2024", "Divyansh Kugasiya", "admin", "SSP-2010-001", "Administration", "Principal", "9876500001"),
            ("7a1b2c3d-0002-4000-8000-000000000002", "gate01@satyaprakash.edu.in", "Gate@Satya2024", "Mr. Anand Joshi", "registrar", "SSP-2015-010", "Campus Operations", "Gate Registrar", "9876500010"),
            ("7a1b2c3d-0003-4000-8000-000000000003", "sunita.s@satyaprakash.edu.in", "Staff@Satya2024", "Rajvi Zinzuvadiya", "staff", "SSP-2018-042", "Senior Secondary Science", "PGT Physics", "9876500042"),
        ]
        for aid, aemail, apwd, aname, arole, acode, adept, adesig, aphone in aliases:
            cur.execute("""
            INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, role, raw_user_meta_data)
            VALUES (%s, %s, crypt(%s, gen_salt('bf')), NOW(), %s, %s)
            ON CONFLICT (id) DO NOTHING;
            """, (aid, aemail, apwd, "authenticated", Json({"full_name": aname, "role": arole})))

            cur.execute("""
            INSERT INTO public.profiles (id, full_name, email, role, employee_code, department, designation, phone, is_active)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, TRUE)
            ON CONFLICT (id) DO NOTHING;
            """, (aid, aname, aemail, arole, acode, adept, adesig, aphone))
            print(f"  + Alias profile {aemail} ({acode}) imported.")

        print("Importing public.profiles from Supabase...")
        for p in dump_data.get("profiles", []):
            cur.execute("""
            INSERT INTO public.profiles (id, full_name, email, role, employee_code, department, designation, phone, avatar_url, is_active, created_at, updated_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET
                full_name = EXCLUDED.full_name,
                email = EXCLUDED.email,
                role = EXCLUDED.role,
                employee_code = EXCLUDED.employee_code,
                department = EXCLUDED.department,
                designation = EXCLUDED.designation,
                phone = EXCLUDED.phone,
                is_active = EXCLUDED.is_active,
                updated_at = NOW();
            """, (
                p["id"],
                p["full_name"],
                p["email"],
                p["role"],
                p["employee_code"],
                p.get("department"),
                p.get("designation"),
                p.get("phone"),
                p.get("avatar_url"),
                p.get("is_active", True),
                p.get("created_at"),
                p.get("updated_at")
            ))
            print(f"  + Profile {p['full_name']} ({p['email']}) imported.")

        print("Importing public.attendance...")
        for a in dump_data.get("attendance", []):
            cur.execute("""
            INSERT INTO public.attendance (id, staff_id, date, check_in_time, check_out_time, status, terminal_id, verification, confidence, notes, created_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO NOTHING;
            """, (
                a["id"],
                a["staff_id"],
                a["date"],
                a.get("check_in_time"),
                a.get("check_out_time"),
                a.get("status", "present"),
                a.get("terminal_id"),
                a.get("verification", "biometric"),
                a.get("confidence"),
                a.get("notes"),
                a.get("created_at")
            ))
            print(f"  + Attendance record {a['id']} for staff {a['staff_id']} imported.")

        print("Importing public.daily_planners...")
        for dp in dump_data.get("daily_planners", []):
            cur.execute("""
            INSERT INTO public.daily_planners (id, staff_id, date, content, checklist, submitted_at, created_at, updated_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO NOTHING;
            """, (
                dp["id"],
                dp["staff_id"],
                dp["date"],
                Json(dp.get("content", [])),
                Json(dp.get("checklist", [])),
                dp.get("submitted_at"),
                dp.get("created_at"),
                dp.get("updated_at")
            ))
            print(f"  + Daily planner {dp['id']} for staff {dp['staff_id']} imported.")

        conn.commit()
        print("Supabase data import successfully completed!")
    except Exception as e:
        conn.rollback()
        print(f"Error during import: {e}")
        raise e
    finally:
        cur.close()
        conn.close()

if __name__ == "__main__":
    import_all()


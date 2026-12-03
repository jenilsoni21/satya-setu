"""
PostgreSQL REST & Auth API Routes for Satya Setu.
Provides drop-in compatibility with @supabase/supabase-js client using local PostgreSQL.
Supports authentication, profiles, attendance, daily planners, performance reports,
leave requests, and real-time dashboard analytics.
"""

import os
import json
import time
import base64
import hmac
import hashlib
import datetime
from typing import Dict, List, Any, Optional
from aiohttp import web
from psycopg2.extras import Json
from postgres_manager import PostgresManager, serialize_row, serialize_val

pg = PostgresManager()
JWT_SECRET = b"satya-setu-secure-local-jwt-secret-2024"

ALLOWED_TABLES = {
    "profiles",
    "attendance",
    "daily_planners",
    "performance_reports",
    "leave_requests",
    "staff_biometric_credentials",
    "biometric_audit_logs",
}


def generate_jwt(user_id: str, email: str, role: str) -> str:
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": str(user_id),
        "email": email,
        "role": role,
        "aud": "authenticated",
        "iat": now,
        "exp": now + 86400 * 30,  # 30 days valid
    }
    h_b64 = base64.urlsafe_b64encode(json.dumps(header).encode()).decode().rstrip("=")
    p_b64 = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
    sig = base64.urlsafe_b64encode(
        hmac.new(JWT_SECRET, f"{h_b64}.{p_b64}".encode(), hashlib.sha256).digest()
    ).decode().rstrip("=")
    return f"{h_b64}.{p_b64}.{sig}"


def decode_jwt(token: str) -> dict:
    try:
        parts = token.replace("Bearer ", "").strip().split(".")
        if len(parts) >= 2:
            p = parts[1]
            p += "=" * ((4 - len(p) % 4) % 4)
            return json.loads(base64.urlsafe_b64decode(p).decode())
    except Exception:
        pass
    return {}


def format_user_object(user: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": str(user["id"]),
        "aud": "authenticated",
        "role": "authenticated",
        "email": user["email"],
        "email_confirmed_at": serialize_val(user.get("email_confirmed_at") or datetime.datetime.now(datetime.timezone.utc)),
        "phone": user.get("phone", ""),
        "user_metadata": {
            "full_name": user.get("full_name", ""),
            "role": user.get("profile_role") or user.get("role", "staff"),
            "employee_code": user.get("employee_code", ""),
            "department": user.get("department", ""),
            "designation": user.get("designation", ""),
        },
        "app_metadata": {"provider": "email", "providers": ["email"]},
        "created_at": serialize_val(user.get("created_at") or datetime.datetime.now(datetime.timezone.utc)),
    }


# ─── Auth Handlers ────────────────────────────────────────────

async def handle_auth_token(request: web.Request) -> web.Response:
    """
    POST /auth/v1/token?grant_type=password or grant_type=refresh_token
    Authenticates email / employee code against local PostgreSQL.
    """
    grant_type = request.query.get("grant_type", "password")
    try:
        data = await request.json()
    except Exception:
        return web.json_response({"error": "invalid_request", "error_description": "Invalid JSON"}, status=400)

    # 1. Handle Refresh Token Grant
    if grant_type == "refresh_token":
        ref_token = data.get("refresh_token") or ""
        token_data = decode_jwt(ref_token)
        user_id = token_data.get("sub")
        if not user_id:
            return web.json_response({
                "error": "invalid_grant",
                "error_description": "Invalid refresh token."
            }, status=400)

        user = pg.get_user_by_id(user_id)
        if not user:
            return web.json_response({
                "error": "invalid_grant",
                "error_description": "User not found."
            }, status=400)

        now = int(time.time())
        token = generate_jwt(user["id"], user["email"], user.get("profile_role") or user.get("role", "staff"))
        user_obj = format_user_object(user)
        return web.json_response({
            "access_token": token,
            "token_type": "bearer",
            "expires_in": 86400 * 30,
            "expires_at": now + 86400 * 30,
            "refresh_token": token,
            "user": user_obj,
        })

    # 2. Handle Password Grant
    email_or_code = data.get("email") or data.get("username") or ""
    password = data.get("password") or ""

    if not email_or_code or not password:
        return web.json_response({
            "error": "invalid_grant",
            "error_description": "Email/Staff ID and password are required."
        }, status=400)

    try:
        user = pg.authenticate_user(email_or_code, password)
    except Exception as e:
        import traceback
        traceback.print_exc()
        return web.json_response({
            "error": "server_error",
            "error_description": f"Database authentication error: {str(e)}"
        }, status=500)

    if not user:
        return web.json_response({
            "error": "invalid_grant",
            "error_description": "Invalid login credentials. Please check your Staff ID/Email and password."
        }, status=400)

    now = int(time.time())
    token = generate_jwt(user["id"], user["email"], user.get("profile_role") or user.get("role", "staff"))
    user_obj = format_user_object(user)

    return web.json_response({
        "access_token": token,
        "token_type": "bearer",
        "expires_in": 86400 * 30,
        "expires_at": now + 86400 * 30,
        "refresh_token": token,
        "user": user_obj,
    })


async def handle_auth_user(request: web.Request) -> web.Response:
    """
    GET /auth/v1/user
    Returns current authenticated user from local PostgreSQL in Supabase format.
    """
    auth_header = request.headers.get("Authorization", "")
    token_data = decode_jwt(auth_header)
    user_id = token_data.get("sub")

    if not user_id:
        return web.json_response({"error": "unauthorized", "message": "Not authenticated"}, status=401)

    user = pg.get_user_by_id(user_id)
    if not user:
        return web.json_response({"error": "not_found", "message": "User not found"}, status=404)

    return web.json_response(format_user_object(user))


async def handle_auth_logout(request: web.Request) -> web.Response:
    """POST /auth/v1/logout"""
    return web.json_response({}, status=200)


# ─── REST RPC Handlers ────────────────────────────────────────

async def handle_rpc(request: web.Request) -> web.Response:
    """
    POST /rest/v1/rpc/{func_name}
    Resolves RPC functions against PostgreSQL functions.
    """
    func_name = request.match_info.get("func_name", "")
    try:
        data = await request.json()
    except Exception:
        data = {}

    if func_name == "get_email_by_employee_code":
        code = data.get("p_code", "")
        email = pg.resolve_email_by_code(code)
        return web.json_response(email)

    # Generic RPC fallback
    try:
        with pg.get_connection() as conn:
            with conn.cursor() as cur:
                args = list(data.values())
                placeholders = ", ".join(["%s"] * len(args))
                cur.execute(f"SELECT public.{func_name}({placeholders});", tuple(args))
                row = cur.fetchone()
                val = list(row.values())[0] if row else None
                return web.json_response(serialize_val(val))
    except Exception as e:
        return web.json_response({"error": str(e)}, status=400)


# ─── Generic PostgREST Query Parser ───────────────────────────

def parse_postgrest_filters(query_params) -> Tuple[List[str], List[Any]]:
    clauses = []
    params = []
    ignored = {"select", "order", "limit", "offset", "single"}

    for key, val in query_params.items():
        if key in ignored:
            continue

        col_name = key
        # PostgREST operators: eq., neq., gt., gte., lt., lte., like., ilike., in.
        if val.startswith("eq."):
            raw_val = val[3:]
            clauses.append(f"{col_name} = %s")
            params.append(raw_val)
        elif val.startswith("neq."):
            raw_val = val[4:]
            clauses.append(f"{col_name} != %s")
            params.append(raw_val)
        elif val.startswith("gte."):
            raw_val = val[4:]
            clauses.append(f"{col_name} >= %s")
            params.append(raw_val)
        elif val.startswith("lte."):
            raw_val = val[4:]
            clauses.append(f"{col_name} <= %s")
            params.append(raw_val)
        elif val.startswith("gt."):
            raw_val = val[3:]
            clauses.append(f"{col_name} > %s")
            params.append(raw_val)
        elif val.startswith("lt."):
            raw_val = val[3:]
            clauses.append(f"{col_name} < %s")
            params.append(raw_val)
        elif val.startswith("like."):
            raw_val = val[5:]
            clauses.append(f"{col_name} LIKE %s")
            params.append(raw_val)
        elif val.startswith("ilike."):
            raw_val = val[6:]
            clauses.append(f"{col_name} ILIKE %s")
            params.append(raw_val)
        elif val.startswith("in.(") and val.endswith(")"):
            raw_items = [item.strip() for item in val[4:-1].split(",")]
            clauses.append(f"{col_name} = ANY(%s)")
            params.append(raw_items)
        else:
            clauses.append(f"{col_name} = %s")
            params.append(val)

    return clauses, params


# ─── Unified Table Handlers ───────────────────────────────────

async def handle_table_get(request: web.Request) -> web.Response:
    """Handles GET /rest/v1/{table} with filtering, sorting, pagination, and joins."""
    table = request.match_info.get("table", "")
    if table not in ALLOWED_TABLES:
        return web.json_response({"error": f"Table '{table}' not supported"}, status=404)

    accept_header = request.headers.get("Accept", "")
    is_single = "application/vnd.pgrst.object+json" in accept_header or request.query.get("single") == "true"

    # Profile fast paths
    if table == "profiles":
        id_filter = request.query.get("id")
        if id_filter and id_filter.startswith("eq."):
            pid = id_filter.replace("eq.", "")
            p = pg.get_profile(pid)
            if not p:
                if is_single:
                    return web.json_response({
                        "code": "PGRST116",
                        "details": "The result contains 0 rows",
                        "hint": None,
                        "message": "JSON object requested, multiple (or no) rows returned"
                    }, status=406)
                return web.json_response([], status=200)
            return web.json_response(p if is_single else [p], status=200)

    # Attendance with join fast path
    if table == "attendance":
        staff_id = request.query.get("staff_id", "").replace("eq.", "") or None
        date_str = request.query.get("date", "").replace("eq.", "") or None
        records = pg.get_attendance(staff_id=staff_id, date_str=date_str)
        if is_single:
            if not records:
                return web.json_response({"code": "PGRST116", "message": "0 rows returned"}, status=406)
            return web.json_response(records[0])
        return web.json_response(records)

    # Generic SQL query builder
    clauses, params = parse_postgrest_filters(request.query)
    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    order_param = request.query.get("order")
    order_sql = ""
    if order_param:
        parts = order_param.split(".")
        col = parts[0]
        direction = "DESC" if len(parts) > 1 and parts[1].lower() == "desc" else "ASC"
        order_sql = f"ORDER BY {col} {direction}"
    elif table == "attendance" or table == "biometric_audit_logs":
        order_sql = "ORDER BY created_at DESC"
    elif table == "profiles":
        order_sql = "ORDER BY full_name ASC"

    limit_param = request.query.get("limit")
    limit_sql = f"LIMIT {int(limit_param)}" if limit_param and limit_param.isdigit() else ""

    query = f"SELECT * FROM public.{table} {where_sql} {order_sql} {limit_sql};"

    with pg.get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, tuple(params))
            rows = cur.fetchall()
            results = [serialize_row(dict(r)) for r in rows]

            if is_single:
                if not results:
                    return web.json_response({
                        "code": "PGRST116",
                        "details": "The result contains 0 rows",
                        "hint": None,
                        "message": "JSON object requested, multiple (or no) rows returned"
                    }, status=406)
                return web.json_response(results[0])

            return web.json_response(results)


async def handle_table_post(request: web.Request) -> web.Response:
    """Handles POST /rest/v1/{table} (insert / upsert)."""
    table = request.match_info.get("table", "")
    if table not in ALLOWED_TABLES:
        return web.json_response({"error": f"Table '{table}' not supported"}, status=404)

    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "Invalid JSON body"}, status=400)

    records = body if isinstance(body, list) else [body]
    if not records:
        return web.json_response([], status=201)

    # 1. Daily Planners Upsert
    if table == "daily_planners":
        results = []
        for rec in records:
            staff_id = rec.get("staff_id")
            date_str = rec.get("date") or datetime.date.today().isoformat()
            content = rec.get("content", [])
            checklist = rec.get("checklist", [])
            row = pg.upsert_daily_planner(staff_id, date_str, content, checklist)
            results.append(row)
        return web.json_response(results if isinstance(body, list) else results[0], status=201)

    # 2. Leave Requests
    if table == "leave_requests":
        results = []
        for rec in records:
            staff_id = rec.get("staff_id")
            l_type = rec.get("leave_type", "casual")
            s_date = rec.get("start_date") or datetime.date.today().isoformat()
            e_date = rec.get("end_date") or s_date
            reason = rec.get("reason", "")
            row = pg.create_leave_request(staff_id, l_type, s_date, e_date, reason)
            results.append(row)
        return web.json_response(results if isinstance(body, list) else results[0], status=201)

    # 3. Attendance Punch
    if table == "attendance":
        results = []
        for rec in records:
            staff_id = rec.get("staff_id")
            terminal_id = rec.get("terminal_id", "Gate 01")
            confidence = float(rec.get("confidence", 98.5))
            verification = rec.get("verification", "biometric")
            notes = rec.get("notes", "Attendance logged")
            row = pg.record_attendance(staff_id, terminal_id, confidence, verification, notes)
            results.append(row)
        return web.json_response(results if isinstance(body, list) else results[0], status=201)

    # 4. Generic Insert
    results = []
    with pg.get_connection() as conn:
        with conn.cursor() as cur:
            for rec in records:
                cols = list(rec.keys())
                vals = []
                for k in cols:
                    v = rec[k]
                    if isinstance(v, (dict, list)):
                        vals.append(Json(v))
                    else:
                        vals.append(v)

                col_names = ", ".join(cols)
                placeholders = ", ".join(["%s"] * len(cols))
                query = f"INSERT INTO public.{table} ({col_names}) VALUES ({placeholders}) RETURNING *;"
                cur.execute(query, tuple(vals))
                conn.commit()
                row = cur.fetchone()
                if row:
                    results.append(serialize_row(dict(row)))

    return web.json_response(results if isinstance(body, list) else (results[0] if results else {}), status=201)


async def handle_table_patch(request: web.Request) -> web.Response:
    """Handles PATCH /rest/v1/{table} (update matching rows)."""
    table = request.match_info.get("table", "")
    if table not in ALLOWED_TABLES:
        return web.json_response({"error": f"Table '{table}' not supported"}, status=404)

    try:
        updates = await request.json()
    except Exception:
        return web.json_response({"error": "Invalid JSON body"}, status=400)

    clauses, params = parse_postgrest_filters(request.query)
    if not clauses:
        return web.json_response({"error": "Filter condition required for PATCH"}, status=400)

    set_clauses = []
    set_params = []
    for k, v in updates.items():
        set_clauses.append(f"{k} = %s")
        if isinstance(v, (dict, list)):
            set_params.append(Json(v))
        else:
            set_params.append(v)

    if not set_clauses:
        return web.json_response({}, status=200)

    set_sql = ", ".join(set_clauses)
    where_sql = f"WHERE {' AND '.join(clauses)}"
    all_params = set_params + params

    query = f"UPDATE public.{table} SET {set_sql} {where_sql} RETURNING *;"
    with pg.get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, tuple(all_params))
            conn.commit()
            rows = cur.fetchall()
            results = [serialize_row(dict(r)) for r in rows]
            return web.json_response(results)


async def handle_table_delete(request: web.Request) -> web.Response:
    """Handles DELETE /rest/v1/{table}."""
    table = request.match_info.get("table", "")
    if table not in ALLOWED_TABLES:
        return web.json_response({"error": f"Table '{table}' not supported"}, status=404)

    clauses, params = parse_postgrest_filters(request.query)
    if not clauses:
        return web.json_response({"error": "Filter condition required for DELETE"}, status=400)

    where_sql = f"WHERE {' AND '.join(clauses)}"
    query = f"DELETE FROM public.{table} {where_sql} RETURNING id;"
    with pg.get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(query, tuple(params))
            conn.commit()
            rows = cur.fetchall()
            return web.json_response([serialize_row(dict(r)) for r in rows])


# ─── Dashboard Analytics Handlers ─────────────────────────────

async def handle_dashboard_stats(request: web.Request) -> web.Response:
    """GET /rest/v1/dashboard/stats — returns dynamic executive KPI metrics."""
    stats = pg.get_dashboard_stats()
    return web.json_response(stats)


async def handle_staff_summary(request: web.Request) -> web.Response:
    """GET /rest/v1/staff/summary?staff_id={uuid} — returns personal attendance summary."""
    staff_id = request.query.get("staff_id", "")
    if not staff_id:
        auth_header = request.headers.get("Authorization", "")
        token_data = decode_jwt(auth_header)
        staff_id = token_data.get("sub", "")

    summary = pg.get_staff_monthly_summary(staff_id)
    return web.json_response(summary)


# ─── Route Registration ───────────────────────────────────────

def register_postgres_routes(app: web.Application):
    """Registers all Supabase-compatible PostgreSQL REST, Auth, and RPC routes."""
    # Auth endpoints
    app.router.add_post("/auth/v1/token", handle_auth_token)
    app.router.add_get("/auth/v1/user", handle_auth_user)
    app.router.add_post("/auth/v1/logout", handle_auth_logout)

    # RPC endpoints
    app.router.add_post("/rest/v1/rpc/{func_name}", handle_rpc)

    # Live Dashboard & Summary Endpoints
    app.router.add_get("/rest/v1/dashboard/stats", handle_dashboard_stats)
    app.router.add_get("/rest/v1/staff/summary", handle_staff_summary)

    # Dynamic PostgREST Table Endpoints
    app.router.add_get("/rest/v1/{table}", handle_table_get)
    app.router.add_post("/rest/v1/{table}", handle_table_post)
    app.router.add_patch("/rest/v1/{table}", handle_table_patch)
    app.router.add_delete("/rest/v1/{table}", handle_table_delete)

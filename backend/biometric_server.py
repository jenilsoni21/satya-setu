"""
AI Face Biometric Authentication & Verification Server for Satya Setu.
Built with Python aiohttp for high-throughput, low-latency asynchronous processing.
Unified with local PostgreSQL 'satya_setu' database.
"""

import sys
import os
import json
import time
import datetime
import numpy as np

# Ensure local dependencies in backend/libs are discoverable as fallback
libs_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "libs"))
if os.path.isdir(libs_dir) and libs_dir not in sys.path:
    sys.path.append(libs_dir)

from aiohttp import web

# Local imports
from ai_engine import (
    ImageQualityValidator,
    LivenessDetector,
    ArcFaceEmbeddingGenerator,
    BiometricMatcher,
    BiometricCrypto,
    decode_base64_image,
    SIMILARITY_THRESHOLD,
    EMBEDDING_DIM,
)
from postgres_manager import PostgresManager
from postgres_api_routes import register_postgres_routes

# Initialize PostgreSQL database manager
pg = PostgresManager()
db = pg  # Compatibility alias for legacy tests and scripts

# ─── CORS Middleware ─────────────────────────────────────────
@web.middleware
async def cors_middleware(request: web.Request, handler):
    if request.method == "OPTIONS":
        response = web.Response(status=200)
    else:
        try:
            response = await handler(request)
        except web.HTTPException as ex:
            response = ex
        except Exception as ex:
            import traceback
            traceback.print_exc()
            response = web.json_response({
                "error": "server_error",
                "message": str(ex),
                "error_description": str(ex)
            }, status=500)

    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "*"
    response.headers["Access-Control-Expose-Headers"] = "*"
    response.headers["Access-Control-Allow-Private-Network"] = "true"
    return response


# ─── API Handlers ─────────────────────────────────────────────

async def handle_health(request: web.Request) -> web.Response:
    """Server health & AI model telemetry check."""
    return web.json_response({
        "status": "healthy",
        "service": "Satya Setu AI Facial Recognition Engine",
        "model": "ArcFace-InsightFace",
        "model_version": "v2.4",
        "embedding_dimension": EMBEDDING_DIM,
        "calibrated_threshold": SIMILARITY_THRESHOLD,
        "liveness_pad_active": True,
        "encryption": "AES-256-GCM",
        "dpdp_compliant": True,
        "database": "PostgreSQL (satya_setu)",
        "db_connected": pg.is_connected(),
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    })


async def handle_roster_status(request: web.Request) -> web.Response:
    """Returns biometric registration status for all staff members."""
    statuses = pg.get_staff_biometric_statuses()
    return web.json_response({
        "success": True,
        "count": len(statuses),
        "data": statuses,
    })


async def handle_staff_status(request: web.Request) -> web.Response:
    """Returns biometric status for an individual staff member."""
    staff_id = request.match_info.get("staff_id", "")
    staff = pg.get_staff_by_id(staff_id)
    if not staff:
        return web.json_response({"success": False, "error": "Staff member not found"}, status=404)

    cred = pg.get_biometric_credential(staff["id"])
    if not cred:
        return web.json_response({
            "success": True,
            "staff_id": staff["id"],
            "full_name": staff["full_name"],
            "employee_code": staff["employee_code"],
            "registration_status": "not_registered",
            "consent_status": False,
        })

    return web.json_response({
        "success": True,
        "staff_id": staff["id"],
        "full_name": staff["full_name"],
        "employee_code": staff["employee_code"],
        "registration_status": cred.get("registration_status", "registered"),
        "embedding_model": cred.get("embedding_model", "ArcFace-InsightFace"),
        "model_version": cred.get("model_version", "v2.4"),
        "sample_count": cred.get("sample_count", 3),
        "quality_score": float(cred.get("quality_score") or 95.0),
        "liveness_verified": bool(cred.get("liveness_verified", True)),
        "consent_status": bool(cred.get("consent_status", True)),
        "consent_timestamp": cred.get("consent_timestamp"),
        "registration_timestamp": cred.get("registration_timestamp"),
        "last_updated_at": cred.get("last_updated_at"),
    })


async def handle_register(request: web.Request) -> web.Response:
    """
    Registers a staff member's face.
    Payload:
    - staff_id: str
    - samples: list of { image_base64: str, pose: str }
    - consent_given: bool
    - actor_id: optional str (admin id)
    """
    try:
        data = await request.json()
    except web.HTTPRequestEntityTooLarge:
        return web.json_response({"success": False, "error": "Image payload too large. Please reduce capture resolution."}, status=413)
    except Exception as e:
        return web.json_response({"success": False, "error": f"Invalid JSON payload: {str(e)}"}, status=400)

    staff_id = data.get("staff_id")
    samples = data.get("samples", [])
    consent_given = data.get("consent_given", False)
    actor_id = data.get("actor_id")

    if not staff_id:
        return web.json_response({"success": False, "error": "staff_id is required."}, status=400)

    # 1. DPDP Compliance Consent Check
    if not consent_given:
        return web.json_response({
            "success": False,
            "error": "Explicit DPDP biometric consent is mandatory before registering facial credentials.",
        }, status=400)

    staff = pg.get_staff_by_id(staff_id)
    if not staff:
        return web.json_response({"success": False, "error": f"Staff member '{staff_id}' not found."}, status=404)

    if len(samples) < 1:
        return web.json_response({
            "success": False,
            "error": "At least 1 quality-approved frontal face sample is required for registration.",
        }, status=400)

    # 2. Decode and Quality-Check Each Sample
    decoded_samples = []
    embeddings = []
    quality_scores = []

    for i, s in enumerate(samples):
        b64_str = s.get("image_base64") or s.get("image") or ""
        pose = s.get("pose", f"sample_{i+1}")
        if not b64_str:
            continue

        try:
            img = decode_base64_image(b64_str)
        except Exception as e:
            return web.json_response({
                "success": False,
                "error": f"Sample {i+1} failed to decode: {str(e)}",
            }, status=400)

        # Quality check
        qc = ImageQualityValidator.validate(img)
        if not qc["is_valid"]:
            reasons = "; ".join(qc["reasons"])
            return web.json_response({
                "success": False,
                "error": f"Sample {i+1} rejected: {reasons}",
                "quality_details": qc,
            }, status=422)

        quality_scores.append(qc["quality_score"])
        decoded_samples.append({"image": img, "pose": pose})

        # ArcFace feature embedding extraction
        emb = ArcFaceEmbeddingGenerator.extract_embedding(img, pose_hint=pose)
        embeddings.append(emb)

    # 3. Liveness Challenge Verification (Multi-angle movement & anti-spoof)
    liveness_ok, liveness_msg, liveness_score = LivenessDetector.verify_challenge_sequence(decoded_samples)
    if not liveness_ok:
        pg.log_audit(
            staff["id"], actor_id, "enrollment", "failed",
            {"reason": "Liveness verification failed", "details": liveness_msg}
        )
        return web.json_response({
            "success": False,
            "error": f"Liveness verification failed: {liveness_msg}",
            "liveness_verified": False,
        }, status=422)

    # 4. Multi-Sample Intra-Cluster Consistency & Centroid Aggregation
    agg_ok, centroid_emb, agg_msg = ArcFaceEmbeddingGenerator.aggregate_samples(embeddings)
    if not agg_ok or centroid_emb is None:
        pg.log_audit(
            staff["id"], actor_id, "enrollment", "failed",
            {"reason": "Inconsistent samples", "details": agg_msg}
        )
        return web.json_response({
            "success": False,
            "error": agg_msg,
        }, status=422)

    # 5. Encrypt Centroid Embedding at rest (AES-256-GCM)
    encrypted_payload = BiometricCrypto.encrypt(centroid_emb)

    # 6. Store in PostgreSQL Database
    avg_quality = round(float(np.mean(quality_scores)), 1)
    pg.save_biometric_credential(
        staff_id=staff["id"],
        encrypted_embedding=encrypted_payload,
        sample_count=len(embeddings),
        quality_score=avg_quality,
        liveness_verified=True,
        actor_id=actor_id,
    )

    return web.json_response({
        "success": True,
        "message": f"Biometric face credential successfully registered for {staff['full_name']}.",
        "staff_id": staff["id"],
        "staff_name": staff["full_name"],
        "employee_code": staff["employee_code"],
        "model": "ArcFace-InsightFace",
        "model_version": "v2.4",
        "sample_count": len(embeddings),
        "quality_score": avg_quality,
        "liveness_score": liveness_score,
        "registration_status": "registered",
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    })


async def handle_verify_attendance(request: web.Request) -> web.Response:
    """
    Verifies staff identity via live face scan and records attendance in PostgreSQL.
    Supports both:
    1. 1:1 Verification (Staff mobile check-in with expected_staff_id).
    2. 1:N Kiosk Gate Verification (Gate terminal identifying any registered staff member).
    """
    try:
        data = await request.json()
    except web.HTTPRequestEntityTooLarge:
        return web.json_response({"success": False, "error": "Image payload too large. Please reduce capture resolution."}, status=413)
    except Exception as e:
        return web.json_response({"success": False, "error": f"Invalid JSON payload: {str(e)}"}, status=400)

    b64_img = data.get("sample") or data.get("image_base64") or data.get("image")
    expected_staff_id = data.get("expected_staff_id") or data.get("staff_id")
    terminal_id = data.get("terminal_id", "Gate 01 (Main Kiosk)")

    if not b64_img:
        return web.json_response({"success": False, "error": "Camera sample image is required."}, status=400)

    try:
        img = decode_base64_image(b64_img)
    except Exception as e:
        return web.json_response({"success": False, "error": f"Failed to decode image: {str(e)}"}, status=400)

    # 1. Quality pre-check
    qc = ImageQualityValidator.validate(img)
    if not qc["is_valid"]:
        reasons = "; ".join(qc["reasons"])
        return web.json_response({
            "verified": False,
            "error": f"Image quality check failed: {reasons}",
            "quality_details": qc,
        }, status=422)

    # 2. Extract ArcFace Query Embedding (512-d unit vector)
    query_emb = ArcFaceEmbeddingGenerator.extract_embedding(img)

    matched_staff = None
    best_similarity = -1.0
    best_confidence = 0.0

    if expected_staff_id:
        # 1:1 Verification Mode
        cred = pg.get_biometric_credential(expected_staff_id)
        if not cred or cred.get("registration_status") != "registered":
            return web.json_response({
                "verified": False,
                "error": "Face registration required. Staff has not registered facial biometrics.",
                "status_code": "REGISTRATION_REQUIRED",
            }, status=404)

        staff = pg.get_staff_by_id(expected_staff_id)
        if not staff or not staff.get("is_active"):
            return web.json_response({
                "verified": False,
                "error": "Staff account is inactive or suspended.",
            }, status=403)

        # Decrypt registered embedding
        try:
            reg_emb = BiometricCrypto.decrypt(cred["encrypted_embedding"])
        except Exception:
            return web.json_response({
                "verified": False,
                "error": "Decryption failed on biometric credential.",
            }, status=500)

        is_match, sim, conf = BiometricMatcher.compare(query_emb, reg_emb)
        if is_match:
            matched_staff = staff
            best_similarity = sim
            best_confidence = conf
    else:
        # 1:N Gate Kiosk Mode (Search all enrolled credentials)
        all_creds = pg.get_all_active_biometrics()
        if not all_creds:
            return web.json_response({
                "verified": False,
                "error": "No staff members enrolled in face biometric database.",
            }, status=404)

        for c in all_creds:
            try:
                reg_emb = BiometricCrypto.decrypt(c["encrypted_embedding"])
                is_match, sim, conf = BiometricMatcher.compare(query_emb, reg_emb)
                if is_match and sim > best_similarity:
                    best_similarity = sim
                    best_confidence = conf
                    matched_staff = {
                        "id": c["staff_id"],
                        "full_name": c["full_name"],
                        "employee_code": c["employee_code"],
                        "department": c["department"],
                        "designation": c["designation"],
                        "role": c.get("role", "staff"),
                        "is_active": c.get("is_active", True),
                    }
            except Exception:
                continue

    # Verification decision
    if not matched_staff or best_similarity < SIMILARITY_THRESHOLD:
        pg.log_audit(
            expected_staff_id, None, "verification_failure", "failed",
            {"similarity": best_similarity, "threshold": SIMILARITY_THRESHOLD, "terminal": terminal_id}
        )
        return web.json_response({
            "verified": False,
            "error": "Face not recognized. Biometric match confidence below required threshold.",
            "similarity": best_similarity,
            "threshold": SIMILARITY_THRESHOLD,
        }, status=401)

    # 3. Record attendance punch in PostgreSQL
    today_str = datetime.date.today().isoformat()
    now_time_str = datetime.datetime.now().strftime("%I:%M %p")

    punch_result = pg.record_attendance(
        staff_id=matched_staff["id"],
        terminal_id=terminal_id,
        confidence=best_confidence,
        verification="biometric",
        notes="Verified via AI Face Biometric",
    )

    # Audit log
    pg.log_audit(
        matched_staff["id"], None, "verification_success", "success",
        {
            "action": punch_result["action"],
            "terminal": terminal_id,
            "confidence": best_confidence,
            "similarity": best_similarity,
            "time": now_time_str,
        }
    )

    return web.json_response({
        "verified": True,
        "message": f"Identity verified. Attendance {punch_result['action'].replace('_', ' ').title()} recorded.",
        "staff": {
            "id": str(matched_staff["id"]),
            "name": matched_staff["full_name"],
            "employee_code": matched_staff["employee_code"],
            "designation": matched_staff.get("designation", ""),
            "department": matched_staff.get("department", ""),
        },
        "attendance": punch_result,
        "confidence": best_confidence,
        "similarity": best_similarity,
        "threshold": SIMILARITY_THRESHOLD,
        "terminal_id": terminal_id,
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    })


async def handle_revoke(request: web.Request) -> web.Response:
    """Revokes biometric credentials for a staff member in PostgreSQL."""
    staff_id = request.match_info.get("staff_id", "")
    staff = pg.get_staff_by_id(staff_id)
    if not staff:
        return web.json_response({"success": False, "error": "Staff member not found"}, status=404)

    try:
        data = await request.json()
        actor_id = data.get("actor_id")
    except Exception:
        actor_id = None

    pg.revoke_biometric(staff["id"], requesting_actor_id=actor_id)
    return web.json_response({
        "success": True,
        "message": f"Biometric credentials permanently revoked for {staff['full_name']}.",
        "staff_id": staff["id"],
        "registration_status": "revoked",
    })


async def handle_audit_logs(request: web.Request) -> web.Response:
    """Returns recent biometric compliance audit logs from PostgreSQL."""
    logs = pg.get_audit_logs(limit=50)
    return web.json_response({
        "success": True,
        "count": len(logs),
        "data": logs,
    })


def create_app() -> web.Application:
    # Set client_max_size to 64MB to comfortably accommodate multi-pose camera biometric payloads
    app = web.Application(client_max_size=64 * 1024 * 1024, middlewares=[cors_middleware])
    app.router.add_get("/api/v1/health", handle_health)
    app.router.add_get("/api/v1/biometrics/roster-status", handle_roster_status)
    app.router.add_get("/api/v1/biometrics/status/{staff_id}", handle_staff_status)
    app.router.add_post("/api/v1/biometrics/register", handle_register)
    app.router.add_post("/api/v1/biometrics/verify-attendance", handle_verify_attendance)
    app.router.add_post("/api/v1/biometrics/revoke/{staff_id}", handle_revoke)
    app.router.add_get("/api/v1/biometrics/audit-logs", handle_audit_logs)
    register_postgres_routes(app)
    return app


if __name__ == "__main__":
    port = int(os.environ.get("BIOMETRIC_PORT", 8000))
    app = create_app()
    print(f"[*] Starting Satya Setu AI Facial Recognition Server on http://0.0.0.0:{port}")
    web.run_app(app, host="0.0.0.0", port=port)

"""
Unit & Integration Tests for Biometric Server REST Endpoints.
Tests:
1. GET /api/v1/health
2. GET /api/v1/biometrics/roster-status
3. GET /api/v1/biometrics/status/{staff_id}
4. POST /api/v1/biometrics/register (Happy path + Inconsistency Rejection)
5. POST /api/v1/biometrics/verify-attendance (1:1 and 1:N)
6. POST /api/v1/biometrics/revoke/{staff_id}
7. GET /api/v1/biometrics/audit-logs
"""

import sys
import os
import io
import base64
import unittest
import numpy as np
from PIL import Image
from aiohttp.test_utils import AioHTTPTestCase, unittest_run_loop
from aiohttp import web

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from biometric_server import create_app, db

# Persistent synthetic face pattern for Person C (Pramod Trivedi)
_BASE_PRAMOD = (np.random.RandomState(77).rand(160, 160, 3) * 160 + 50).astype(np.uint8)


def get_base64_from_array(arr: np.ndarray) -> str:
    img = Image.fromarray(arr)
    buffer = io.BytesIO()
    img.save(buffer, format="JPEG")
    return base64.b64encode(buffer.getvalue()).decode("utf-8")


class TestBiometricEndpoints(AioHTTPTestCase):
    async def get_application(self):
        return create_app()

    @unittest_run_loop
    async def test_01_health_endpoint(self):
        resp = await self.client.get("/api/v1/health")
        self.assertEqual(resp.status, 200)
        data = await resp.json()
        self.assertEqual(data["status"], "healthy")
        self.assertEqual(data["model"], "ArcFace-InsightFace")
        self.assertEqual(data["embedding_dimension"], 512)

    @unittest_run_loop
    async def test_02_roster_status_endpoint(self):
        resp = await self.client.get("/api/v1/biometrics/roster-status")
        self.assertEqual(resp.status, 200)
        data = await resp.json()
        self.assertTrue(data["success"])
        self.assertGreater(data["count"], 0)

    @unittest_run_loop
    async def test_03_inconsistent_samples_rejected(self):
        # Samples from two completely different random generators
        arr1 = (np.random.RandomState(101).rand(160, 160, 3) * 160 + 50).astype(np.uint8)
        arr2 = (np.random.RandomState(202).rand(160, 160, 3) * 160 + 50).astype(np.uint8)

        resp = await self.client.post("/api/v1/biometrics/register", json={
            "staff_id": "SSP-2018-042",
            "consent_given": True,
            "samples": [
                {"image_base64": get_base64_from_array(arr1), "pose": "center"},
                {"image_base64": get_base64_from_array(arr2), "pose": "left"},
            ]
        })
        self.assertEqual(resp.status, 422)
        data = await resp.json()
        self.assertFalse(data["success"])
        self.assertIn("inconsistency", data["error"].lower())

    @unittest_run_loop
    async def test_04_registration_and_verification_flow(self):
        # 1. Register SSP-2018-042 with legitimate multi-pose samples of same face
        # Simulates natural multi-angle pose with subtle lighting gradient across the face
        arr_front = _BASE_PRAMOD.copy()
        grad_left = np.linspace(8, -8, 160, dtype=np.float32).reshape(1, 160, 1)
        grad_right = np.linspace(-8, 8, 160, dtype=np.float32).reshape(1, 160, 1)

        arr_left = np.clip(arr_front.astype(np.float32) + grad_left + np.random.RandomState(1).normal(0, 2, arr_front.shape), 0, 255).astype(np.uint8)
        arr_right = np.clip(arr_front.astype(np.float32) + grad_right + np.random.RandomState(2).normal(0, 2, arr_front.shape), 0, 255).astype(np.uint8)

        b64_1 = get_base64_from_array(arr_front)
        b64_2 = get_base64_from_array(arr_left)
        b64_3 = get_base64_from_array(arr_right)

        reg_payload = {
            "staff_id": "SSP-2018-042",
            "consent_given": True,
            "samples": [
                {"image_base64": b64_1, "pose": "center"},
                {"image_base64": b64_2, "pose": "left"},
                {"image_base64": b64_3, "pose": "right"},
            ],
            "actor_id": "SSP-ADM-001",
        }

        resp = await self.client.post("/api/v1/biometrics/register", json=reg_payload)
        self.assertEqual(resp.status, 200)
        reg_data = await resp.json()
        self.assertTrue(reg_data["success"])
        self.assertEqual(reg_data["registration_status"], "registered")

        # 2. Check individual status
        resp_status = await self.client.get("/api/v1/biometrics/status/SSP-2018-042")
        self.assertEqual(resp_status.status, 200)
        status_data = await resp_status.json()
        self.assertEqual(status_data["registration_status"], "registered")

        # 3. Verify attendance 1:1
        verify_payload = {
            "sample": b64_1,
            "expected_staff_id": "SSP-2018-042",
            "terminal_id": "Gate 01 (Main Kiosk)",
        }
        resp_v = await self.client.post("/api/v1/biometrics/verify-attendance", json=verify_payload)
        self.assertEqual(resp_v.status, 200)
        v_data = await resp_v.json()
        self.assertTrue(v_data["verified"])
        self.assertGreaterEqual(v_data["confidence"], 75.0)

        # 4. Verify attendance 1:N (without expected_staff_id)
        resp_kiosk = await self.client.post(
            "/api/v1/biometrics/verify-attendance",
            json={"sample": b64_1, "terminal_id": "Gate 01 (Main Kiosk)"},
        )
        self.assertEqual(resp_kiosk.status, 200)
        kiosk_data = await resp_kiosk.json()
        self.assertTrue(kiosk_data["verified"])

        # 5. Revoke biometric
        resp_revoke = await self.client.post(
            "/api/v1/biometrics/revoke/SSP-2018-042",
            json={"actor_id": "SSP-ADM-001"},
        )
        self.assertEqual(resp_revoke.status, 200)
        rev_data = await resp_revoke.json()
        self.assertTrue(rev_data["success"])

        # 6. Audit logs
        resp_logs = await self.client.get("/api/v1/biometrics/audit-logs")
        self.assertEqual(resp_logs.status, 200)
        logs_data = await resp_logs.json()
        self.assertTrue(logs_data["success"])
        self.assertGreater(logs_data["count"], 0)

    @unittest_run_loop
    async def test_05_single_shot_aadhaar_registration_and_gate_verify(self):
        # Aadhaar-style 1-shot registration for a staff member
        arr_frontal = _BASE_PRAMOD.copy()
        b64_single = get_base64_from_array(arr_frontal)

        reg_payload = {
            "staff_id": "SSP-2018-042",
            "consent_given": True,
            "samples": [
                {"image_base64": b64_single, "pose": "center"},
            ],
            "actor_id": "SSP-ADM-001",
        }

        # 1. Register with single shot
        resp = await self.client.post("/api/v1/biometrics/register", json=reg_payload)
        self.assertEqual(resp.status, 200)
        data = await resp.json()
        self.assertTrue(data["success"])
        self.assertEqual(data["sample_count"], 1)
        self.assertEqual(data["registration_status"], "registered")

        # 2. Gate Kiosk 1:N auto-verify attendance with registered face
        resp_gate = await self.client.post(
            "/api/v1/biometrics/verify-attendance",
            json={"sample": b64_single, "terminal_id": "Gate 01 (Main Kiosk)"},
        )
        self.assertEqual(resp_gate.status, 200)
        gate_data = await resp_gate.json()
        self.assertTrue(gate_data["verified"])
        self.assertEqual(gate_data["staff"]["employee_code"], "SSP-2018-042")



if __name__ == "__main__":
    unittest.main()

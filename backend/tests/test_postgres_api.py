"""
Unit & Integration Tests for PostgreSQL REST & Auth Endpoints.
Verifies drop-in Supabase client compatibility against local PostgreSQL.
"""

import sys
import os
import unittest
from aiohttp.test_utils import AioHTTPTestCase, unittest_run_loop

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from biometric_server import create_app


class TestPostgresEndpoints(AioHTTPTestCase):
    async def get_application(self):
        return create_app()

    @unittest_run_loop
    async def test_01_admin_login(self):
        resp = await self.client.post("/auth/v1/token?grant_type=password", json={
            "email": "admin@satyasetu.edu",
            "password": "Admin@Satya2024"
        })
        self.assertEqual(resp.status, 200)
        data = await resp.json()
        self.assertIn("access_token", data)
        self.assertEqual(data["user"]["user_metadata"]["role"], "admin")
        self.assertEqual(data["user"]["user_metadata"]["full_name"], "Divyansh Kugasiya")

    @unittest_run_loop
    async def test_02_staff_login_by_employee_code(self):
        resp = await self.client.post("/auth/v1/token?grant_type=password", json={
            "email": "SSPS-4089",
            "password": "Staff@Satya2024"
        })
        self.assertEqual(resp.status, 200)
        data = await resp.json()
        self.assertIn("access_token", data)
        self.assertEqual(data["user"]["user_metadata"]["role"], "staff")

    @unittest_run_loop
    async def test_03_registrar_login(self):
        resp = await self.client.post("/auth/v1/token?grant_type=password", json={
            "email": "registrar@satyasetu.edu",
            "password": "Gate@Satya2024"
        })
        self.assertEqual(resp.status, 200)
        data = await resp.json()
        self.assertIn("access_token", data)
        self.assertEqual(data["user"]["user_metadata"]["role"], "registrar")

    @unittest_run_loop
    async def test_04_invalid_credentials_rejected(self):
        resp = await self.client.post("/auth/v1/token?grant_type=password", json={
            "email": "admin@satyasetu.edu",
            "password": "WrongPassword123"
        })
        self.assertEqual(resp.status, 400)
        data = await resp.json()
        self.assertEqual(data["error"], "invalid_grant")

    @unittest_run_loop
    async def test_05_resolve_employee_code_rpc(self):
        resp = await self.client.post("/rest/v1/rpc/get_email_by_employee_code", json={
            "p_code": "SSP-ADM-001"
        })
        self.assertEqual(resp.status, 200)
        data = await resp.json()
        self.assertEqual(data, "admin@satyasetu.edu")

    @unittest_run_loop
    async def test_06_get_profiles_rest(self):
        resp = await self.client.get("/rest/v1/profiles?id=eq.cf9bd929-8f43-4ef9-a5af-5234fcba4f5a")
        self.assertEqual(resp.status, 200)
        data = await resp.json()
        self.assertIsInstance(data, list)
        self.assertGreater(len(data), 0)
        self.assertEqual(data[0]["full_name"], "Divyansh Kugasiya")

    @unittest_run_loop
    async def test_07_get_attendance_and_planners(self):
        resp_att = await self.client.get("/rest/v1/attendance")
        self.assertEqual(resp_att.status, 200)
        att_data = await resp_att.json()
        self.assertIsInstance(att_data, list)

        resp_plan = await self.client.get("/rest/v1/daily_planners")
        self.assertEqual(resp_plan.status, 200)
        plan_data = await resp_plan.json()
        self.assertIsInstance(plan_data, list)


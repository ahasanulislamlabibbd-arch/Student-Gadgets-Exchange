"""Automated tests for CampusVault API, HTTP handler, and SQLite persistence."""

from __future__ import annotations

import io
import json
import os
import tempfile
import unittest
from typing import Any

from db import init_db
from server import CampusVaultHandler


class _FakeSocket:
    """In-memory socket replacement for exercising BaseHTTPRequestHandler without TCP ports."""

    def __init__(self, raw_request: bytes) -> None:
        self._rfile = io.BytesIO(raw_request)
        self._wfile = io.BytesIO()

    def makefile(self, mode: str, *args: Any, **kwargs: Any) -> io.BytesIO:
        if "r" in mode:
            return self._rfile
        return self._wfile

    def sendall(self, data: bytes) -> None:
        self._wfile.write(data)

    def close(self) -> None:
        pass


class CampusVaultApiTests(unittest.TestCase):
    """End-to-end tests against a temporary SQLite database and CampusVaultHandler."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.tmp_dir = tempfile.TemporaryDirectory()
        cls.db_path = os.path.join(cls.tmp_dir.name, "test_campusvault.db")
        init_db(cls.db_path)
        CampusVaultHandler.db_path = cls.db_path

    @classmethod
    def tearDownClass(cls) -> None:
        cls.tmp_dir.cleanup()

    def dispatch(self, method: str, path: str, body: dict | None = None) -> tuple[int, dict[str, str], bytes]:
        payload = json.dumps(body).encode("utf-8") if body is not None else b""
        headers = [f"{method} {path} HTTP/1.1", "Host: localhost"]
        if body is not None:
            headers.append("Content-Type: application/json")
            headers.append(f"Content-Length: {len(payload)}")
        raw_req = ("\r\n".join(headers) + "\r\n\r\n").encode("utf-8") + payload
        sock = _FakeSocket(raw_req)
        CampusVaultHandler(sock, ("127.0.0.1", 0), None)
        raw_resp = sock._wfile.getvalue()
        head, _, resp_body = raw_resp.partition(b"\r\n\r\n")
        lines = head.decode("utf-8").split("\r\n")
        status_code = int(lines[0].split(" ")[1])
        resp_headers = {}
        for line in lines[1:]:
            if ":" in line:
                k, v = line.split(":", 1)
                resp_headers[k.strip().lower()] = v.strip()
        return status_code, resp_headers, resp_body

    def request_json(self, method: str, path: str, body: dict | None = None) -> tuple[int, Any]:
        status, _, raw_body = self.dispatch(method, path, body)
        return status, json.loads(raw_body.decode("utf-8"))

    def test_01_static_assets_and_dashboard(self) -> None:
        for path, snippet in [
            ("/", "CampusVault"),
            ("/styles.css", ".app-shell"),
            ("/app.js", "loadDashboard"),
        ]:
            status, _, body = self.dispatch("GET", path)
            self.assertEqual(status, 200)
            self.assertIn(snippet, body.decode("utf-8"))

        status, dash = self.request_json("GET", "/api/dashboard")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(dash["kpis"]["total_gadgets"], 10)
        self.assertGreaterEqual(dash["kpis"]["overdue_loans"], 1)

    def test_02_gadget_crud_and_checkout_return_flow(self) -> None:
        # Create gadget
        status, gadget = self.request_json(
            "POST",
            "/api/gadgets",
            {
                "asset_tag": "GAD-9001",
                "name": "Logic Analyzer Pro",
                "category": "Networking",
                "brand": "Saleae",
                "model": "Logic Pro 16",
                "serial_number": "SN-SAL-9001",
                "condition": "Excellent",
                "status": "Available",
                "location": "EE Lab Bench 2",
            },
        )
        self.assertEqual(status, 201)
        gid = gadget["id"]

        # Create active student
        status, student = self.request_json(
            "POST",
            "/api/students",
            {
                "student_code": "STU-TEST-99",
                "full_name": "Tariq Hasan",
                "email": "tariq@campus.edu",
                "department": "Electrical Eng",
                "year_level": "Senior",
            },
        )
        self.assertEqual(status, 201)
        sid = student["id"]

        # Checkout gadget
        status, loan = self.request_json(
            "POST",
            "/api/loans",
            {
                "gadget_id": gid,
                "student_id": sid,
                "due_date": "2099-01-15",
                "purpose": "SPI Bus Debug",
            },
        )
        self.assertEqual(status, 201)
        lid = loan["id"]

        # Double checkout must fail
        status, err = self.request_json(
            "POST",
            "/api/loans",
            {"gadget_id": gid, "student_id": sid, "due_date": "2099-01-15"},
        )
        self.assertEqual(status, 400)
        self.assertIn("Checked Out", err["error"])

        # Return gadget with maintenance flag
        status, ret = self.request_json(
            "POST",
            f"/api/loans/{lid}/return",
            {
                "return_condition": "Fair",
                "send_to_maintenance": True,
                "issue_title": "Loose USB-C port",
                "notes": "Port wiggles slightly",
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(ret["loan_state"], "Returned")

        # Verify maintenance ticket created & resolve it
        status, tickets = self.request_json("GET", "/api/maintenance?status=Open")
        self.assertEqual(status, 200)
        matching = [t for t in tickets if t["gadget_id"] == gid]
        self.assertEqual(len(matching), 1)
        tid = matching[0]["id"]

        status, resolved = self.request_json(
            "PATCH",
            f"/api/maintenance/{tid}",
            {"status": "Resolved", "restored_condition": "Good"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(resolved["status"], "Resolved")
        self.assertEqual(resolved["gadget_status"], "Available")

        # Delete gadget and student cleanly
        status, _ = self.request_json("DELETE", f"/api/gadgets/{gid}")
        self.assertEqual(status, 200)
        status, _ = self.request_json("DELETE", f"/api/students/{sid}")
        self.assertEqual(status, 200)

    def test_03_csv_exports(self) -> None:
        for path, header in [
            ("/api/export/gadgets.csv", "Asset Tag,Name,Category"),
            ("/api/export/loans.csv", "Loan ID,Asset Tag,Gadget"),
        ]:
            status, headers, body = self.dispatch("GET", path)
            self.assertEqual(status, 200)
            self.assertIn("text/csv", headers.get("content-type", ""))
            self.assertIn(header, body.decode("utf-8"))


if __name__ == "__main__":
    unittest.main(verbosity=2)

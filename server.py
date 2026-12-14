"""HTTP API and static web server for CampusVault Student Gadget Management System."""

from __future__ import annotations

import csv
import io
import json
import mimetypes
import os
import sqlite3
from datetime import date, datetime
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import parse_qs, urlparse

from db import DB_PATH, get_connection, init_db, row_to_dict, rows_to_dicts

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")

VALID_CONDITIONS = {"Excellent", "Good", "Fair", "Needs Repair"}
VALID_GADGET_STATUSES = {"Available", "Checked Out", "Maintenance", "Retired"}
VALID_STUDENT_STATUSES = {"active", "suspended"}
VALID_SEVERITIES = {"Low", "Medium", "High"}
VALID_MAINT_STATUSES = {"Open", "In Progress", "Resolved"}


class ApiError(Exception):
    """Domain/validation error mapped to an HTTP status code."""

    def __init__(self, message: str, status: int = HTTPStatus.BAD_REQUEST) -> None:
        super().__init__(message)
        self.message = message
        self.status = status


def _require_str(data: dict[str, Any], key: str, label: str | None = None) -> str:
    val = str(data.get(key, "")).strip()
    if not val:
        raise ApiError(f"{label or key} is required.")
    return val


def _today_str() -> str:
    return date.today().isoformat()


def _now_str() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M")


def _decorate_loan(loan: dict[str, Any]) -> dict[str, Any]:
    """Add computed overdue status and days delta to a loan dictionary."""
    today = _today_str()
    returned_at = loan.get("returned_at")
    due_date = loan.get("due_date", "")
    is_overdue = returned_at is None and bool(due_date) and due_date < today
    loan["is_overdue"] = is_overdue
    loan["loan_state"] = "Returned" if returned_at else ("Overdue" if is_overdue else "Active")
    if returned_at is None and due_date:
        delta = (date.fromisoformat(due_date) - date.today()).days
        loan["days_remaining"] = delta
    else:
        loan["days_remaining"] = None
    return loan


def get_dashboard(conn: sqlite3.Connection) -> dict[str, Any]:
    """Compute summary KPIs, category distribution, overdue loans, and recent activity."""
    today = _today_str()
    total_gadgets = conn.execute("SELECT COUNT(*) FROM gadgets").fetchone()[0]
    available_gadgets = conn.execute("SELECT COUNT(*) FROM gadgets WHERE status = 'Available'").fetchone()[0]
    checked_out = conn.execute("SELECT COUNT(*) FROM gadgets WHERE status = 'Checked Out'").fetchone()[0]
    maintenance_count = conn.execute("SELECT COUNT(*) FROM gadgets WHERE status = 'Maintenance'").fetchone()[0]
    total_students = conn.execute("SELECT COUNT(*) FROM students").fetchone()[0]
    active_students = conn.execute("SELECT COUNT(*) FROM students WHERE status = 'active'").fetchone()[0]
    active_loans = conn.execute("SELECT COUNT(*) FROM loans WHERE returned_at IS NULL").fetchone()[0]
    overdue_loans_count = conn.execute(
        "SELECT COUNT(*) FROM loans WHERE returned_at IS NULL AND due_date < ?", (today,)
    ).fetchone()[0]
    open_tickets = conn.execute("SELECT COUNT(*) FROM maintenance_logs WHERE status != 'Resolved'").fetchone()[0]

    by_category = rows_to_dicts(
        conn.execute(
            """
            SELECT category,
                   COUNT(*) AS total,
                   SUM(CASE WHEN status = 'Available' THEN 1 ELSE 0 END) AS available,
                   SUM(CASE WHEN status = 'Checked Out' THEN 1 ELSE 0 END) AS checked_out,
                   SUM(CASE WHEN status = 'Maintenance' THEN 1 ELSE 0 END) AS maintenance
            FROM gadgets
            GROUP BY category
            ORDER BY total DESC, category ASC
            """
        ).fetchall()
    )

    recent_loans = [
        _decorate_loan(row)
        for row in rows_to_dicts(
            conn.execute(
                """
                SELECT l.*, g.asset_tag, g.name AS gadget_name, g.category,
                       s.student_code, s.full_name AS student_name, s.department
                FROM loans l
                JOIN gadgets g ON g.id = l.gadget_id
                JOIN students s ON s.id = l.student_id
                ORDER BY l.id DESC
                LIMIT 8
                """
            ).fetchall()
        )
    ]

    overdue_items = [
        _decorate_loan(row)
        for row in rows_to_dicts(
            conn.execute(
                """
                SELECT l.*, g.asset_tag, g.name AS gadget_name, g.category,
                       s.student_code, s.full_name AS student_name, s.email AS student_email
                FROM loans l
                JOIN gadgets g ON g.id = l.gadget_id
                JOIN students s ON s.id = l.student_id
                WHERE l.returned_at IS NULL AND l.due_date < ?
                ORDER BY l.due_date ASC
                """,
                (today,),
            ).fetchall()
        )
    ]

    return {
        "kpis": {
            "total_gadgets": total_gadgets,
            "available_gadgets": available_gadgets,
            "checked_out": checked_out,
            "maintenance_count": maintenance_count,
            "total_students": total_students,
            "active_students": active_students,
            "active_loans": active_loans,
            "overdue_loans": overdue_loans_count,
            "open_tickets": open_tickets,
        },
        "by_category": by_category,
        "recent_loans": recent_loans,
        "overdue_items": overdue_items,
    }


def list_gadgets(conn: sqlite3.Connection, params: dict[str, list[str]]) -> list[dict[str, Any]]:
    """List gadgets with optional search, category, and status filters, including current borrower."""
    query = """
        SELECT g.*,
               l.id AS active_loan_id,
               l.due_date AS active_due_date,
               s.full_name AS borrower_name,
               s.student_code AS borrower_code
        FROM gadgets g
        LEFT JOIN loans l ON l.gadget_id = g.id AND l.returned_at IS NULL
        LEFT JOIN students s ON s.id = l.student_id
        WHERE 1=1
    """
    args: list[Any] = []
    search = params.get("q", [""])[0].strip().lower()
    if search:
        like = f"%{search}%"
        query += " AND (LOWER(g.asset_tag) LIKE ? OR LOWER(g.name) LIKE ? OR LOWER(g.brand) LIKE ? OR LOWER(g.model) LIKE ? OR LOWER(g.serial_number) LIKE ? OR LOWER(g.location) LIKE ?)"
        args.extend([like] * 6)
    category = params.get("category", [""])[0].strip()
    if category and category != "All":
        query += " AND g.category = ?"
        args.append(category)
    status = params.get("status", [""])[0].strip()
    if status and status != "All":
        query += " AND g.status = ?"
        args.append(status)

    query += " ORDER BY g.id DESC"
    rows = rows_to_dicts(conn.execute(query, args).fetchall())
    today = _today_str()
    for r in rows:
        r["is_overdue"] = bool(r["active_loan_id"] and r["active_due_date"] and r["active_due_date"] < today)
    return rows


def create_gadget(conn: sqlite3.Connection, data: dict[str, Any]) -> dict[str, Any]:
    """Insert a new gadget record."""
    asset_tag = _require_str(data, "asset_tag", "Asset Tag").upper()
    name = _require_str(data, "name", "Gadget Name")
    category = _require_str(data, "category", "Category")
    brand = _require_str(data, "brand", "Brand")
    model = _require_str(data, "model", "Model")
    serial_number = _require_str(data, "serial_number", "Serial Number")
    location = _require_str(data, "location", "Storage Location")
    condition = str(data.get("condition", "Excellent")).strip()
    status = str(data.get("status", "Available")).strip()
    if condition not in VALID_CONDITIONS:
        raise ApiError("Invalid condition value.")
    if status not in VALID_GADGET_STATUSES:
        raise ApiError("Invalid status value.")
    purchase_date = str(data.get("purchase_date", "")).strip()
    notes = str(data.get("notes", "")).strip()

    try:
        cur = conn.execute(
            """
            INSERT INTO gadgets (asset_tag, name, category, brand, model, serial_number, condition, status, location, purchase_date, notes, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (asset_tag, name, category, brand, model, serial_number, condition, status, location, purchase_date, notes, _now_str()),
        )
        conn.commit()
    except sqlite3.IntegrityError as exc:
        raise ApiError(f"Asset tag or serial number already exists ({exc}).", HTTPStatus.CONFLICT) from exc

    return row_to_dict(conn.execute("SELECT * FROM gadgets WHERE id = ?", (cur.lastrowid,)).fetchone()) or {}


def update_gadget(conn: sqlite3.Connection, gadget_id: int, data: dict[str, Any]) -> dict[str, Any]:
    """Update an existing gadget's details."""
    existing = row_to_dict(conn.execute("SELECT * FROM gadgets WHERE id = ?", (gadget_id,)).fetchone())
    if not existing:
        raise ApiError("Gadget not found.", HTTPStatus.NOT_FOUND)

    asset_tag = _require_str(data, "asset_tag", "Asset Tag").upper() if "asset_tag" in data else existing["asset_tag"]
    name = _require_str(data, "name", "Gadget Name") if "name" in data else existing["name"]
    category = _require_str(data, "category", "Category") if "category" in data else existing["category"]
    brand = _require_str(data, "brand", "Brand") if "brand" in data else existing["brand"]
    model = _require_str(data, "model", "Model") if "model" in data else existing["model"]
    serial_number = _require_str(data, "serial_number", "Serial Number") if "serial_number" in data else existing["serial_number"]
    location = _require_str(data, "location", "Storage Location") if "location" in data else existing["location"]
    condition = str(data.get("condition", existing["condition"])).strip()
    status = str(data.get("status", existing["status"])).strip()
    purchase_date = str(data.get("purchase_date", existing["purchase_date"])).strip()
    notes = str(data.get("notes", existing["notes"])).strip()

    if condition not in VALID_CONDITIONS:
        raise ApiError("Invalid condition value.")
    if status not in VALID_GADGET_STATUSES:
        raise ApiError("Invalid status value.")

    if existing["status"] == "Checked Out" and status != "Checked Out":
        active = conn.execute("SELECT id FROM loans WHERE gadget_id = ? AND returned_at IS NULL", (gadget_id,)).fetchone()
        if active:
            raise ApiError("Cannot change status while gadget has an active checkout. Return it first.")

    try:
        conn.execute(
            """
            UPDATE gadgets
            SET asset_tag = ?, name = ?, category = ?, brand = ?, model = ?, serial_number = ?,
                condition = ?, status = ?, location = ?, purchase_date = ?, notes = ?
            WHERE id = ?
            """,
            (asset_tag, name, category, brand, model, serial_number, condition, status, location, purchase_date, notes, gadget_id),
        )
        conn.commit()
    except sqlite3.IntegrityError as exc:
        raise ApiError(f"Duplicate asset tag or serial number ({exc}).", HTTPStatus.CONFLICT) from exc

    return row_to_dict(conn.execute("SELECT * FROM gadgets WHERE id = ?", (gadget_id,)).fetchone()) or {}


def delete_gadget(conn: sqlite3.Connection, gadget_id: int) -> None:
    """Delete a gadget if it is not currently checked out."""
    existing = row_to_dict(conn.execute("SELECT * FROM gadgets WHERE id = ?", (gadget_id,)).fetchone())
    if not existing:
        raise ApiError("Gadget not found.", HTTPStatus.NOT_FOUND)
    active = conn.execute("SELECT id FROM loans WHERE gadget_id = ? AND returned_at IS NULL", (gadget_id,)).fetchone()
    if active:
        raise ApiError("Cannot delete a gadget that is currently checked out.")
    conn.execute("DELETE FROM gadgets WHERE id = ?", (gadget_id,))
    conn.commit()


def list_students(conn: sqlite3.Connection, params: dict[str, list[str]]) -> list[dict[str, Any]]:
    """List students along with active loan and overdue counts."""
    query = """
        SELECT s.*,
               COUNT(CASE WHEN l.returned_at IS NULL THEN 1 END) AS active_loans_count,
               COUNT(CASE WHEN l.returned_at IS NULL AND l.due_date < ? THEN 1 END) AS overdue_count,
               COUNT(l.id) AS total_loans_count
        FROM students s
        LEFT JOIN loans l ON l.student_id = s.id
        WHERE 1=1
    """
    args: list[Any] = [_today_str()]
    search = params.get("q", [""])[0].strip().lower()
    if search:
        like = f"%{search}%"
        query += " AND (LOWER(s.student_code) LIKE ? OR LOWER(s.full_name) LIKE ? OR LOWER(s.email) LIKE ? OR LOWER(s.department) LIKE ?)"
        args.extend([like] * 4)
    status = params.get("status", [""])[0].strip()
    if status and status != "All":
        query += " AND s.status = ?"
        args.append(status)
    query += " GROUP BY s.id ORDER BY s.id DESC"
    return rows_to_dicts(conn.execute(query, args).fetchall())


def create_student(conn: sqlite3.Connection, data: dict[str, Any]) -> dict[str, Any]:
    """Create a student profile."""
    student_code = _require_str(data, "student_code", "Student ID").upper()
    full_name = _require_str(data, "full_name", "Full Name")
    email = _require_str(data, "email", "Email")
    department = _require_str(data, "department", "Department")
    year_level = _require_str(data, "year_level", "Year Level")
    phone = str(data.get("phone", "")).strip()
    status = str(data.get("status", "active")).strip().lower()
    if status not in VALID_STUDENT_STATUSES:
        raise ApiError("Invalid student status.")

    try:
        cur = conn.execute(
            """
            INSERT INTO students (student_code, full_name, email, department, year_level, phone, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (student_code, full_name, email, department, year_level, phone, status, _now_str()),
        )
        conn.commit()
    except sqlite3.IntegrityError as exc:
        raise ApiError(f"Student ID already exists ({exc}).", HTTPStatus.CONFLICT) from exc

    return row_to_dict(conn.execute("SELECT * FROM students WHERE id = ?", (cur.lastrowid,)).fetchone()) or {}


def update_student(conn: sqlite3.Connection, student_id: int, data: dict[str, Any]) -> dict[str, Any]:
    """Update a student profile."""
    existing = row_to_dict(conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone())
    if not existing:
        raise ApiError("Student not found.", HTTPStatus.NOT_FOUND)

    student_code = _require_str(data, "student_code", "Student ID").upper() if "student_code" in data else existing["student_code"]
    full_name = _require_str(data, "full_name", "Full Name") if "full_name" in data else existing["full_name"]
    email = _require_str(data, "email", "Email") if "email" in data else existing["email"]
    department = _require_str(data, "department", "Department") if "department" in data else existing["department"]
    year_level = _require_str(data, "year_level", "Year Level") if "year_level" in data else existing["year_level"]
    phone = str(data.get("phone", existing["phone"])).strip()
    status = str(data.get("status", existing["status"])).strip().lower()
    if status not in VALID_STUDENT_STATUSES:
        raise ApiError("Invalid student status.")

    try:
        conn.execute(
            """
            UPDATE students
            SET student_code = ?, full_name = ?, email = ?, department = ?, year_level = ?, phone = ?, status = ?
            WHERE id = ?
            """,
            (student_code, full_name, email, department, year_level, phone, status, student_id),
        )
        conn.commit()
    except sqlite3.IntegrityError as exc:
        raise ApiError(f"Student ID already exists ({exc}).", HTTPStatus.CONFLICT) from exc

    return row_to_dict(conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()) or {}


def delete_student(conn: sqlite3.Connection, student_id: int) -> None:
    """Delete a student if they have no active loans."""
    existing = row_to_dict(conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone())
    if not existing:
        raise ApiError("Student not found.", HTTPStatus.NOT_FOUND)
    active = conn.execute("SELECT id FROM loans WHERE student_id = ? AND returned_at IS NULL", (student_id,)).fetchone()
    if active:
        raise ApiError("Cannot delete a student with active gadget loans.")
    conn.execute("DELETE FROM students WHERE id = ?", (student_id,))
    conn.commit()


def list_loans(conn: sqlite3.Connection, params: dict[str, list[str]]) -> list[dict[str, Any]]:
    """List loans with optional state filter (All, Active, Overdue, Returned) and search query."""
    query = """
        SELECT l.*,
               g.asset_tag, g.name AS gadget_name, g.category, g.location,
               s.student_code, s.full_name AS student_name, s.department, s.email AS student_email
        FROM loans l
        JOIN gadgets g ON g.id = l.gadget_id
        JOIN students s ON s.id = l.student_id
        WHERE 1=1
    """
    args: list[Any] = []
    today = _today_str()
    state = params.get("state", [""])[0].strip()
    if state == "Active":
        query += " AND l.returned_at IS NULL"
    elif state == "Overdue":
        query += " AND l.returned_at IS NULL AND l.due_date < ?"
        args.append(today)
    elif state == "Returned":
        query += " AND l.returned_at IS NOT NULL"

    search = params.get("q", [""])[0].strip().lower()
    if search:
        like = f"%{search}%"
        query += " AND (LOWER(g.asset_tag) LIKE ? OR LOWER(g.name) LIKE ? OR LOWER(s.student_code) LIKE ? OR LOWER(s.full_name) LIKE ? OR LOWER(l.purpose) LIKE ?)"
        args.extend([like] * 5)

    query += " ORDER BY CASE WHEN l.returned_at IS NULL THEN 0 ELSE 1 END, l.due_date ASC, l.id DESC"
    return [_decorate_loan(r) for r in rows_to_dicts(conn.execute(query, args).fetchall())]


def create_loan(conn: sqlite3.Connection, data: dict[str, Any]) -> dict[str, Any]:
    """Check out an available gadget to an active student."""
    try:
        gadget_id = int(data.get("gadget_id", 0))
        student_id = int(data.get("student_id", 0))
    except (TypeError, ValueError) as exc:
        raise ApiError("Valid gadget_id and student_id are required.") from exc

    due_date = _require_str(data, "due_date", "Due Date")
    try:
        date.fromisoformat(due_date)
    except ValueError as exc:
        raise ApiError("Due Date must be YYYY-MM-DD.") from exc

    gadget = row_to_dict(conn.execute("SELECT * FROM gadgets WHERE id = ?", (gadget_id,)).fetchone())
    if not gadget:
        raise ApiError("Gadget not found.", HTTPStatus.NOT_FOUND)
    if gadget["status"] != "Available":
        raise ApiError(f"Gadget '{gadget['name']}' is currently {gadget['status']} and cannot be checked out.")

    student = row_to_dict(conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone())
    if not student:
        raise ApiError("Student not found.", HTTPStatus.NOT_FOUND)
    if student["status"] != "active":
        raise ApiError(f"Student '{student['full_name']}' is suspended and cannot borrow gadgets.")

    purpose = str(data.get("purpose", "")).strip()
    notes = str(data.get("notes", "")).strip()
    checked_out_at = str(data.get("checked_out_at", _today_str())).strip() or _today_str()

    cur = conn.execute(
        """
        INSERT INTO loans (gadget_id, student_id, checked_out_at, due_date, returned_at, checkout_condition, purpose, notes)
        VALUES (?, ?, ?, ?, NULL, ?, ?, ?)
        """,
        (gadget_id, student_id, checked_out_at, due_date, gadget["condition"], purpose, notes),
    )
    conn.execute("UPDATE gadgets SET status = 'Checked Out' WHERE id = ?", (gadget_id,))
    conn.commit()

    loan = row_to_dict(
        conn.execute(
            """
            SELECT l.*, g.asset_tag, g.name AS gadget_name, g.category,
                   s.student_code, s.full_name AS student_name, s.department
            FROM loans l
            JOIN gadgets g ON g.id = l.gadget_id
            JOIN students s ON s.id = l.student_id
            WHERE l.id = ?
            """,
            (cur.lastrowid,),
        ).fetchone()
    )
    return _decorate_loan(loan or {})


def return_loan(conn: sqlite3.Connection, loan_id: int, data: dict[str, Any]) -> dict[str, Any]:
    """Return a checked-out gadget, updating loan record and gadget status/condition."""
    loan = row_to_dict(conn.execute("SELECT * FROM loans WHERE id = ?", (loan_id,)).fetchone())
    if not loan:
        raise ApiError("Loan record not found.", HTTPStatus.NOT_FOUND)
    if loan["returned_at"] is not None:
        raise ApiError("This gadget has already been returned.")

    return_condition = str(data.get("return_condition", "Good")).strip()
    if return_condition not in VALID_CONDITIONS:
        raise ApiError("Invalid return condition.")

    notes = str(data.get("notes", loan.get("notes", ""))).strip()
    send_to_maintenance = bool(data.get("send_to_maintenance", False)) or return_condition == "Needs Repair"
    returned_at = _today_str()
    new_status = "Maintenance" if send_to_maintenance else "Available"

    conn.execute(
        """
        UPDATE loans
        SET returned_at = ?, return_condition = ?, notes = ?
        WHERE id = ?
        """,
        (returned_at, return_condition, notes, loan_id),
    )
    conn.execute(
        "UPDATE gadgets SET status = ?, condition = ? WHERE id = ?",
        (new_status, return_condition, loan["gadget_id"]),
    )

    if send_to_maintenance:
        issue_title = str(data.get("issue_title", "")).strip() or f"Returned in '{return_condition}' condition"
        conn.execute(
            """
            INSERT INTO maintenance_logs (gadget_id, issue_title, description, severity, status, reported_at)
            VALUES (?, ?, ?, ?, 'Open', ?)
            """,
            (loan["gadget_id"], issue_title, notes or "Flagged during gadget return.", "Medium", returned_at),
        )

    conn.commit()
    updated = row_to_dict(
        conn.execute(
            """
            SELECT l.*, g.asset_tag, g.name AS gadget_name, g.category,
                   s.student_code, s.full_name AS student_name, s.department
            FROM loans l
            JOIN gadgets g ON g.id = l.gadget_id
            JOIN students s ON s.id = l.student_id
            WHERE l.id = ?
            """,
            (loan_id,),
        ).fetchone()
    )
    return _decorate_loan(updated or {})


def list_maintenance(conn: sqlite3.Connection, params: dict[str, list[str]]) -> list[dict[str, Any]]:
    """List maintenance tickets with optional status filter."""
    query = """
        SELECT m.*, g.asset_tag, g.name AS gadget_name, g.category, g.status AS gadget_status
        FROM maintenance_logs m
        JOIN gadgets g ON g.id = m.gadget_id
        WHERE 1=1
    """
    args: list[Any] = []
    status = params.get("status", [""])[0].strip()
    if status and status != "All":
        query += " AND m.status = ?"
        args.append(status)
    query += " ORDER BY CASE WHEN m.status != 'Resolved' THEN 0 ELSE 1 END, m.id DESC"
    return rows_to_dicts(conn.execute(query, args).fetchall())


def create_maintenance(conn: sqlite3.Connection, data: dict[str, Any]) -> dict[str, Any]:
    """Create a maintenance/repair ticket for a gadget."""
    try:
        gadget_id = int(data.get("gadget_id", 0))
    except (TypeError, ValueError) as exc:
        raise ApiError("Valid gadget_id is required.") from exc

    gadget = row_to_dict(conn.execute("SELECT * FROM gadgets WHERE id = ?", (gadget_id,)).fetchone())
    if not gadget:
        raise ApiError("Gadget not found.", HTTPStatus.NOT_FOUND)

    issue_title = _require_str(data, "issue_title", "Issue Title")
    description = str(data.get("description", "")).strip()
    severity = str(data.get("severity", "Medium")).strip()
    if severity not in VALID_SEVERITIES:
        raise ApiError("Invalid severity.")

    cur = conn.execute(
        """
        INSERT INTO maintenance_logs (gadget_id, issue_title, description, severity, status, reported_at)
        VALUES (?, ?, ?, ?, 'Open', ?)
        """,
        (gadget_id, issue_title, description, severity, _today_str()),
    )
    if gadget["status"] == "Available":
        conn.execute("UPDATE gadgets SET status = 'Maintenance' WHERE id = ?", (gadget_id,))
    conn.commit()

    return row_to_dict(
        conn.execute(
            """
            SELECT m.*, g.asset_tag, g.name AS gadget_name, g.category, g.status AS gadget_status
            FROM maintenance_logs m
            JOIN gadgets g ON g.id = m.gadget_id
            WHERE m.id = ?
            """,
            (cur.lastrowid,),
        ).fetchone()
    ) or {}


def update_maintenance(conn: sqlite3.Connection, ticket_id: int, data: dict[str, Any]) -> dict[str, Any]:
    """Update ticket status (e.g. Open -> In Progress -> Resolved) and restore gadget if resolved."""
    ticket = row_to_dict(conn.execute("SELECT * FROM maintenance_logs WHERE id = ?", (ticket_id,)).fetchone())
    if not ticket:
        raise ApiError("Maintenance ticket not found.", HTTPStatus.NOT_FOUND)

    new_status = str(data.get("status", ticket["status"])).strip()
    if new_status not in VALID_MAINT_STATUSES:
        raise ApiError("Invalid maintenance status.")

    resolved_at = _today_str() if new_status == "Resolved" else None
    conn.execute(
        "UPDATE maintenance_logs SET status = ?, resolved_at = ? WHERE id = ?",
        (new_status, resolved_at, ticket_id),
    )

    if new_status == "Resolved":
        other_open = conn.execute(
            "SELECT id FROM maintenance_logs WHERE gadget_id = ? AND status != 'Resolved' AND id != ?",
            (ticket["gadget_id"], ticket_id),
        ).fetchone()
        gadget = row_to_dict(conn.execute("SELECT * FROM gadgets WHERE id = ?", (ticket["gadget_id"],)).fetchone())
        if gadget and gadget["status"] == "Maintenance" and not other_open:
            restored_condition = str(data.get("restored_condition", "Good")).strip()
            if restored_condition not in VALID_CONDITIONS:
                restored_condition = "Good"
            conn.execute(
                "UPDATE gadgets SET status = 'Available', condition = ? WHERE id = ?",
                (restored_condition, ticket["gadget_id"]),
            )
    conn.commit()

    return row_to_dict(
        conn.execute(
            """
            SELECT m.*, g.asset_tag, g.name AS gadget_name, g.category, g.status AS gadget_status
            FROM maintenance_logs m
            JOIN gadgets g ON g.id = m.gadget_id
            WHERE m.id = ?
            """,
            (ticket_id,),
        ).fetchone()
    ) or {}


def export_csv(conn: sqlite3.Connection, kind: str) -> tuple[str, str]:
    """Generate CSV content and filename for gadgets or loans."""
    buf = io.StringIO()
    writer = csv.writer(buf)
    if kind == "gadgets":
        writer.writerow(["Asset Tag", "Name", "Category", "Brand", "Model", "Serial Number", "Condition", "Status", "Location", "Purchase Date", "Notes"])
        for row in conn.execute("SELECT asset_tag, name, category, brand, model, serial_number, condition, status, location, purchase_date, notes FROM gadgets ORDER BY id ASC"):
            writer.writerow(list(row))
        return "campusvault_gadgets.csv", buf.getvalue()
    if kind == "loans":
        writer.writerow(["Loan ID", "Asset Tag", "Gadget", "Student ID", "Student Name", "Department", "Checked Out", "Due Date", "Returned At", "Checkout Condition", "Return Condition", "Purpose"])
        for row in conn.execute(
            """
            SELECT l.id, g.asset_tag, g.name, s.student_code, s.full_name, s.department,
                   l.checked_out_at, l.due_date, COALESCE(l.returned_at, ''), l.checkout_condition,
                   COALESCE(l.return_condition, ''), l.purpose
            FROM loans l
            JOIN gadgets g ON g.id = l.gadget_id
            JOIN students s ON s.id = l.student_id
            ORDER BY l.id DESC
            """
        ):
            writer.writerow(list(row))
        return "campusvault_loans.csv", buf.getvalue()
    raise ApiError("Unknown export type.", HTTPStatus.NOT_FOUND)


class CampusVaultHandler(BaseHTTPRequestHandler):
    """Request handler serving the REST API and static frontend assets."""

    db_path: str = DB_PATH

    def log_message(self, format: str, *args: Any) -> None:
        # Concise request logging
        print(f"[CampusVault] {self.address_string()} - {format % args}")

    def _send_json(self, payload: Any, status: int = HTTPStatus.OK) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _send_csv(self, filename: str, content: str) -> None:
        body = content.encode("utf-8")
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "text/csv; charset=utf-8")
        self.send_header("Content-Disposition", f'attachment; filename="{filename}"')
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0"))
        if length == 0:
            return {}
        raw = self.rfile.read(length)
        try:
            parsed = json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError as exc:
            raise ApiError("Invalid JSON request body.") from exc
        if not isinstance(parsed, dict):
            raise ApiError("JSON body must be an object.")
        return parsed

    def _serve_static(self, rel_path: str) -> None:
        clean = rel_path.lstrip("/") or "index.html"
        target = os.path.normpath(os.path.join(STATIC_DIR, clean))
        if not target.startswith(os.path.normpath(STATIC_DIR)) or not os.path.isfile(target):
            target = os.path.join(STATIC_DIR, "index.html")
        mime, _ = mimetypes.guess_type(target)
        with open(target, "rb") as fh:
            data = fh.read()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", f"{mime or 'application/octet-stream'}; charset=utf-8" if (mime or "").startswith("text/") or mime == "application/javascript" else (mime or "application/octet-stream"))
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _handle_api(self, method: str) -> None:
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/")
        params = parse_qs(parsed.query)
        parts = [p for p in path.split("/") if p]

        conn = get_connection(self.db_path)
        try:
            if parts == ["api", "health"] and method == "GET":
                self._send_json({"status": "ok", "today": _today_str()})
                return

            if parts == ["api", "dashboard"] and method == "GET":
                self._send_json(get_dashboard(conn))
                return

            if len(parts) == 3 and parts[:2] == ["api", "export"] and method == "GET":
                kind = parts[2].replace(".csv", "")
                filename, content = export_csv(conn, kind)
                self._send_csv(filename, content)
                return

            # Gadgets
            if parts == ["api", "gadgets"]:
                if method == "GET":
                    self._send_json(list_gadgets(conn, params))
                    return
                if method == "POST":
                    created = create_gadget(conn, self._read_json_body())
                    self._send_json(created, HTTPStatus.CREATED)
                    return

            if len(parts) == 3 and parts[:2] == ["api", "gadgets"]:
                gid = int(parts[2])
                if method == "PUT":
                    self._send_json(update_gadget(conn, gid, self._read_json_body()))
                    return
                if method == "DELETE":
                    delete_gadget(conn, gid)
                    self._send_json({"deleted": True})
                    return

            # Students
            if parts == ["api", "students"]:
                if method == "GET":
                    self._send_json(list_students(conn, params))
                    return
                if method == "POST":
                    created = create_student(conn, self._read_json_body())
                    self._send_json(created, HTTPStatus.CREATED)
                    return

            if len(parts) == 3 and parts[:2] == ["api", "students"]:
                sid = int(parts[2])
                if method == "PUT":
                    self._send_json(update_student(conn, sid, self._read_json_body()))
                    return
                if method == "DELETE":
                    delete_student(conn, sid)
                    self._send_json({"deleted": True})
                    return

            # Loans
            if parts == ["api", "loans"]:
                if method == "GET":
                    self._send_json(list_loans(conn, params))
                    return
                if method == "POST":
                    created = create_loan(conn, self._read_json_body())
                    self._send_json(created, HTTPStatus.CREATED)
                    return

            if len(parts) == 4 and parts[:2] == ["api", "loans"] and parts[3] == "return" and method == "POST":
                lid = int(parts[2])
                self._send_json(return_loan(conn, lid, self._read_json_body()))
                return

            # Maintenance
            if parts == ["api", "maintenance"]:
                if method == "GET":
                    self._send_json(list_maintenance(conn, params))
                    return
                if method == "POST":
                    created = create_maintenance(conn, self._read_json_body())
                    self._send_json(created, HTTPStatus.CREATED)
                    return

            if len(parts) == 3 and parts[:2] == ["api", "maintenance"] and method == "PATCH":
                tid = int(parts[2])
                self._send_json(update_maintenance(conn, tid, self._read_json_body()))
                return

            self._send_json({"error": "Endpoint not found."}, HTTPStatus.NOT_FOUND)
        except ValueError:
            self._send_json({"error": "Invalid numeric ID in URL."}, HTTPStatus.BAD_REQUEST)
        except ApiError as exc:
            self._send_json({"error": exc.message}, exc.status)
        except Exception as exc:  # noqa: BLE001
            self._send_json({"error": f"Server error: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)
        finally:
            conn.close()

    def do_GET(self) -> None:
        if self.path.startswith("/api/"):
            self._handle_api("GET")
        else:
            self._serve_static(urlparse(self.path).path)

    def do_POST(self) -> None:
        if self.path.startswith("/api/"):
            self._handle_api("POST")
        else:
            self._send_json({"error": "Method not allowed."}, HTTPStatus.METHOD_NOT_ALLOWED)

    def do_PUT(self) -> None:
        if self.path.startswith("/api/"):
            self._handle_api("PUT")
        else:
            self._send_json({"error": "Method not allowed."}, HTTPStatus.METHOD_NOT_ALLOWED)

    def do_PATCH(self) -> None:
        if self.path.startswith("/api/"):
            self._handle_api("PATCH")
        else:
            self._send_json({"error": "Method not allowed."}, HTTPStatus.METHOD_NOT_ALLOWED)

    def do_DELETE(self) -> None:
        if self.path.startswith("/api/"):
            self._handle_api("DELETE")
        else:
            self._send_json({"error": "Method not allowed."}, HTTPStatus.METHOD_NOT_ALLOWED)


def run_server(host: str = "127.0.0.1", port: int = 8000, db_path: str = DB_PATH) -> None:
    """Initialize SQLite DB and start the threaded HTTP server."""
    init_db(db_path)
    CampusVaultHandler.db_path = db_path
    server = ThreadingHTTPServer((host, port), CampusVaultHandler)
    print(f"CampusVault running at http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down CampusVault...")
    finally:
        server.server_close()


if __name__ == "__main__":
    port_env = int(os.environ.get("PORT", "8000"))
    run_server(port=port_env)

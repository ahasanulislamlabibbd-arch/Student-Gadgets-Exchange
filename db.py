"""SQLite database initialization, seeding, and data-access helpers for CampusVault."""

from __future__ import annotations

import os
import sqlite3
from datetime import date, datetime, timedelta
from typing import Any

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "campusvault.db")


def get_connection(db_path: str = DB_PATH) -> sqlite3.Connection:
    """Return a SQLite connection configured with Row factory and foreign keys."""
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db(db_path: str = DB_PATH) -> None:
    """Create database tables if they do not exist and seed initial demo data when empty."""
    conn = get_connection(db_path)
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS students (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_code TEXT UNIQUE NOT NULL,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL,
                department TEXT NOT NULL,
                year_level TEXT NOT NULL,
                phone TEXT DEFAULT '',
                status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS gadgets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                asset_tag TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                brand TEXT NOT NULL,
                model TEXT NOT NULL,
                serial_number TEXT UNIQUE NOT NULL,
                condition TEXT NOT NULL DEFAULT 'Excellent'
                    CHECK (condition IN ('Excellent', 'Good', 'Fair', 'Needs Repair')),
                status TEXT NOT NULL DEFAULT 'Available'
                    CHECK (status IN ('Available', 'Checked Out', 'Maintenance', 'Retired')),
                location TEXT NOT NULL,
                purchase_date TEXT DEFAULT '',
                notes TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS loans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                gadget_id INTEGER NOT NULL REFERENCES gadgets(id) ON DELETE CASCADE,
                student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
                checked_out_at TEXT NOT NULL,
                due_date TEXT NOT NULL,
                returned_at TEXT,
                checkout_condition TEXT NOT NULL,
                return_condition TEXT,
                purpose TEXT DEFAULT '',
                notes TEXT DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS maintenance_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                gadget_id INTEGER NOT NULL REFERENCES gadgets(id) ON DELETE CASCADE,
                issue_title TEXT NOT NULL,
                description TEXT DEFAULT '',
                severity TEXT NOT NULL DEFAULT 'Medium' CHECK (severity IN ('Low', 'Medium', 'High')),
                status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved')),
                reported_at TEXT NOT NULL,
                resolved_at TEXT
            );
            """
        )
        count = conn.execute("SELECT COUNT(*) FROM gadgets").fetchone()[0]
        if count == 0:
            _seed_data(conn)
        conn.commit()
    finally:
        conn.close()


def _seed_data(conn: sqlite3.Connection) -> None:
    """Populate realistic sample students, gadgets, loans, and maintenance logs."""
    today = date.today()
    now_iso = datetime.now().strftime("%Y-%m-%d %H:%M")

    students = [
        ("STU-2026-001", "Amina Rahman", "amina.rahman@campus.edu", "Computer Science", "Junior", "555-0101", "active", now_iso),
        ("STU-2026-002", "Liam Patel", "liam.patel@campus.edu", "Media & Design", "Senior", "555-0102", "active", now_iso),
        ("STU-2026-003", "Sofia Chen", "sofia.chen@campus.edu", "Robotics & AI", "Graduate", "555-0103", "active", now_iso),
        ("STU-2026-004", "Marcus Vance", "marcus.vance@campus.edu", "Electrical Eng", "Sophomore", "555-0104", "active", now_iso),
        ("STU-2026-005", "Nadia Kowalski", "nadia.k@campus.edu", "Physics", "Freshman", "555-0105", "active", now_iso),
        ("STU-2026-006", "Ethan Brooks", "ethan.brooks@campus.edu", "Film & Audio", "Senior", "555-0106", "suspended", now_iso),
    ]
    conn.executemany(
        """
        INSERT INTO students (student_code, full_name, email, department, year_level, phone, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        students,
    )

    gadgets = [
        ("GAD-1001", "MacBook Pro 14\" M3", "Laptop", "Apple", "MacBook Pro 14", "SN-APL-88412", "Excellent", "Checked Out", "Tech Lab A - Bay 1", "2025-09-10", "Includes 96W USB-C charger & sleeve", now_iso),
        ("GAD-1002", "iPad Air 5th Gen + Pencil", "Tablet", "Apple", "iPad Air M1", "SN-APL-39201", "Excellent", "Available", "Design Studio Cabinet 2", "2025-08-22", "Apple Pencil 2 paired inside case", now_iso),
        ("GAD-1003", "Sony Alpha a7 IV Kit", "Camera", "Sony", "ILCE-7M4", "SN-SNY-51044", "Good", "Checked Out", "Media Desk - Locker 4", "2025-05-14", "28-70mm lens, 2 batteries, 128GB SD", now_iso),
        ("GAD-1004", "Raspberry Pi 5 AI Kit", "Microcontroller", "Raspberry Pi", "Pi 5 8GB", "SN-RPI-77219", "Excellent", "Available", "Robotics Bin R-03", "2026-01-12", "Includes active cooler & Hailo HAT", now_iso),
        ("GAD-1005", "Meta Quest 3 Headset", "VR/AR", "Meta", "Quest 3 128GB", "SN-MTA-60318", "Good", "Checked Out", "XR Lab - Rack B", "2025-11-03", "Sanitize facial interface on return", now_iso),
        ("GAD-1006", "Zoom H6 Handy Recorder", "Audio", "Zoom", "H6 Black", "SN-ZOM-19402", "Fair", "Maintenance", "Audio Booth Shelf 1", "2024-10-19", "XLR input #2 intermittent static", now_iso),
        ("GAD-1007", "ThinkPad X1 Carbon Gen 12", "Laptop", "Lenovo", "X1 Carbon G12", "SN-LNV-44091", "Excellent", "Available", "Tech Lab A - Bay 4", "2026-02-01", "Ubuntu 24.04 dual boot image", now_iso),
        ("GAD-1008", "Arduino Mega Sensor Bundle", "Microcontroller", "Arduino", "Mega 2560 Rev3", "SN-ARD-22910", "Good", "Available", "Robotics Bin R-07", "2025-03-18", "37-sensor kit verified complete", now_iso),
        ("GAD-1009", "Rode Wireless PRO Mic Set", "Audio", "Rode", "Wireless PRO", "SN-RDE-90155", "Excellent", "Available", "Media Desk - Drawer 2", "2026-01-25", "Dual TX + RX charging case", now_iso),
        ("GAD-1010", "GL.iNet Travel Router", "Networking", "GL.iNet", "Beryl AX", "SN-GLN-30871", "Good", "Available", "Network Lab Crate 1", "2025-07-09", "Preconfigured for hackathon Wi-Fi", now_iso),
    ]
    conn.executemany(
        """
        INSERT INTO gadgets (asset_tag, name, category, brand, model, serial_number, condition, status, location, purchase_date, notes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        gadgets,
    )

    loans = [
        # Active on-time loan (MacBook Pro -> Amina)
        (1, 1, (today - timedelta(days=2)).isoformat(), (today + timedelta(days=5)).isoformat(), None, "Excellent", None, "Senior Capstone Prototyping", "Charger verified"),
        # Active OVERDUE loan (Sony Alpha -> Liam)
        (3, 2, (today - timedelta(days=10)).isoformat(), (today - timedelta(days=3)).isoformat(), None, "Good", None, "Campus Documentary Shoot", "Reminder emailed"),
        # Active on-time loan (Quest 3 -> Sofia)
        (5, 3, (today - timedelta(days=1)).isoformat(), (today + timedelta(days=6)).isoformat(), None, "Good", None, "Spatial Computing Lab", "Controller straps included"),
        # Returned historical loan
        (2, 4, (today - timedelta(days=14)).isoformat(), (today - timedelta(days=7)).isoformat(), (today - timedelta(days=8)).isoformat(), "Excellent", "Excellent", "Circuit Sketching", "Returned early in great shape"),
        (7, 5, (today - timedelta(days=20)).isoformat(), (today - timedelta(days=13)).isoformat(), (today - timedelta(days=13)).isoformat(), "Excellent", "Excellent", "Data Analysis Workshop", ""),
    ]
    conn.executemany(
        """
        INSERT INTO loans (gadget_id, student_id, checked_out_at, due_date, returned_at, checkout_condition, return_condition, purpose, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        loans,
    )

    maintenance = [
        (6, "XLR Channel 2 Static Noise", "Student reported crackling audio on input 2 during field interview.", "Medium", "In Progress", (today - timedelta(days=4)).isoformat(), None),
        (3, "Sensor Cleaning & Firmware Update", "Routine dust cleanup and firmware v3.01 update completed.", "Low", "Resolved", (today - timedelta(days=25)).isoformat(), (today - timedelta(days=22)).isoformat()),
    ]
    conn.executemany(
        """
        INSERT INTO maintenance_logs (gadget_id, issue_title, description, severity, status, reported_at, resolved_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        maintenance,
    )


def rows_to_dicts(rows: list[sqlite3.Row]) -> list[dict[str, Any]]:
    """Convert sqlite3.Row instances into plain dictionaries."""
    return [dict(r) for r in rows]


def row_to_dict(row: sqlite3.Row | None) -> dict[str, Any] | None:
    """Convert a single sqlite3.Row into a dict or None."""
    return dict(row) if row is not None else None

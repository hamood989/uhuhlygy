"""
Backend tests for Iteration 3 - Environment Data Management System
Focus: move_employee preservation of current_work, Excel backup format,
       JSON backup/restore, stats, CRUD, role-based access control.
"""
import os
import io
import json
import pytest
import requests
import zipfile

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")
# Fallback to frontend/.env if not set in process env
if not BASE_URL:
    env_path = "/app/frontend/.env"
    if os.path.exists(env_path):
        with open(env_path) as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL="):
                    BASE_URL = line.split("=", 1)[1].strip()
                    break
BASE_URL = (BASE_URL or "").rstrip("/")
assert BASE_URL, "REACT_APP_BACKEND_URL must be set"

API = f"{BASE_URL}/api"


# ---------- Fixtures ----------
@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"username": "admin", "password": "123"}, timeout=30)
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    data = r.json()
    assert data.get("role") == "admin"
    assert "access_token" in s.cookies
    return s


@pytest.fixture(scope="module")
def user_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"username": "moh", "password": "1436"}, timeout=30)
    assert r.status_code == 200, f"User login failed: {r.status_code} {r.text}"
    assert r.json().get("role") == "user"
    return s


# ---------- Auth ----------
class TestAuth:
    def test_admin_login_returns_jwt_cookie(self, admin_session):
        token = admin_session.cookies.get("access_token")
        assert token, "access_token cookie should be set"
        # JWT has 3 dot-separated parts
        assert token.count(".") == 2

    def test_auth_me_admin(self, admin_session):
        r = admin_session.get(f"{API}/auth/me", timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert body["username"] == "admin"
        assert body["role"] == "admin"

    def test_invalid_login(self):
        r = requests.post(f"{API}/auth/login", json={"username": "admin", "password": "wrong"}, timeout=15)
        assert r.status_code == 401


# ---------- Stats ----------
class TestStats:
    def test_stats_structure(self, admin_session):
        r = admin_session.get(f"{API}/stats", timeout=15)
        assert r.status_code == 200
        data = r.json()
        for key in ("total_employees", "departments", "landfill", "division", "transfers", "assignments"):
            assert key in data, f"missing key {key}"
        assert isinstance(data["departments"], dict)
        assert isinstance(data["total_employees"], int)


# ---------- Move Employee Preserves current_work (MAIN FIX) ----------
class TestMoveEmployeePreservesCurrentWork:
    def test_move_preserves_current_work(self, admin_session):
        # Create employee with specific current_work
        payload = {
            "name": "TEST_MOVE_EMP",
            "job_title": "موظف اختبار",
            "current_work": "عامل نظافة",
            "department": "القسم 1",
            "category": "department",
            "notes": "test"
        }
        r = admin_session.post(f"{API}/employees", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        emp_id = r.json()["id"]

        try:
            # Verify created with correct current_work
            r2 = admin_session.get(f"{API}/employees/{emp_id}", timeout=15)
            assert r2.status_code == 200
            assert r2.json()["current_work"] == "عامل نظافة"
            assert r2.json()["department"] == "القسم 1"

            # Move to a different department
            move_payload = {
                "employee_id": emp_id,
                "new_department": "القسم 5",
                "new_category": "department"
            }
            r3 = admin_session.post(f"{API}/employees/move", json=move_payload, timeout=15)
            assert r3.status_code == 200, r3.text

            # Re-fetch and verify current_work is unchanged
            r4 = admin_session.get(f"{API}/employees/{emp_id}", timeout=15)
            assert r4.status_code == 200
            moved = r4.json()
            assert moved["department"] == "القسم 5", f"Department not updated: {moved}"
            assert moved["category"] == "department"
            # KEY ASSERTION: current_work preserved
            assert moved["current_work"] == "عامل نظافة", (
                f"current_work was modified! Expected 'عامل نظافة', got '{moved.get('current_work')}'"
            )
        finally:
            admin_session.delete(f"{API}/employees/{emp_id}", timeout=15)


# ---------- Backup Export ----------
class TestBackupExport:
    def test_export_backup_json_default(self, admin_session):
        r = admin_session.get(f"{API}/export/backup", timeout=30)
        assert r.status_code == 200
        data = r.json()
        for k in ("employees", "transfers", "assignments", "guards", "backup_date"):
            assert k in data, f"missing key {k}"
        assert isinstance(data["employees"], list)
        assert isinstance(data["transfers"], list)
        assert isinstance(data["assignments"], list)
        assert isinstance(data["guards"], list)

    def test_export_backup_excel_format(self, admin_session):
        r = admin_session.get(f"{API}/export/backup", params={"format": "excel"}, timeout=60)
        assert r.status_code == 200
        # Check Content-Type
        ct = r.headers.get("content-type", "")
        assert "spreadsheetml.sheet" in ct or "xlsx" in ct.lower(), f"unexpected content-type: {ct}"
        content = r.content
        # XLSX is a zip file -> PK magic bytes
        assert content[:2] == b"PK", f"Not a valid xlsx (no PK magic): {content[:10]}"
        # Open the xlsx and verify expected sheets
        zf = zipfile.ZipFile(io.BytesIO(content))
        names = zf.namelist()
        # workbook.xml should reference sheet names; check via openpyxl for reliability
        import openpyxl
        wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True)
        sheet_names = wb.sheetnames
        for required in ("الموظفين", "المنقولين", "المنسبين"):
            assert required in sheet_names, f"missing sheet {required}; got {sheet_names}"


# ---------- Restore Backup ----------
class TestRestoreBackup:
    def test_restore_from_json(self, admin_session):
        # First grab existing backup
        r = admin_session.get(f"{API}/export/backup", timeout=60)
        assert r.status_code == 200
        original = r.json()

        # Build a minimal valid restore payload (preserve all data + add nothing)
        payload = {
            "employees": original.get("employees", []),
            "transfers": original.get("transfers", []),
            "assignments": original.get("assignments", []),
            "guards": original.get("guards", []),
        }
        content = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        files = {"file": ("backup.json", content, "application/json")}
        r2 = admin_session.post(f"{API}/import/restore", files=files, timeout=60)
        assert r2.status_code == 200, r2.text
        body = r2.json()
        assert "message" in body
        # Should mention تم استعادة (restored)
        assert "استعادة" in body["message"] or "تم" in body["message"]


# ---------- CRUD ----------
class TestEmployeeCRUD:
    def test_employee_crud(self, admin_session):
        payload = {
            "name": "TEST_CRUD_EMP",
            "job_title": "عامل",
            "current_work": "تنظيف",
            "department": "القسم 2",
            "category": "department",
            "notes": ""
        }
        r = admin_session.post(f"{API}/employees", json=payload, timeout=15)
        assert r.status_code == 200
        emp_id = r.json()["id"]

        # Update
        r2 = admin_session.put(f"{API}/employees/{emp_id}", json={"notes": "updated"}, timeout=15)
        assert r2.status_code == 200
        r3 = admin_session.get(f"{API}/employees/{emp_id}", timeout=15)
        assert r3.json()["notes"] == "updated"

        # Delete
        r4 = admin_session.delete(f"{API}/employees/{emp_id}", timeout=15)
        assert r4.status_code == 200
        r5 = admin_session.get(f"{API}/employees/{emp_id}", timeout=15)
        assert r5.status_code == 404


class TestTransferCRUD:
    def test_transfer_crud(self, admin_session):
        payload = {
            "name": "TEST_TR",
            "job_title": "وظيفة",
            "current_work": "عمل",
            "department": "القسم 1",
            "transferred_to": "جهة خارجية",
            "administrative_order": "ORD-1",
            "transfer_date": "2026-01-01",
            "notes": "",
            "year": 2026
        }
        r = admin_session.post(f"{API}/transfers", json=payload, timeout=15)
        assert r.status_code == 200
        tid = r.json()["id"]

        # Update (TransferBase - no year)
        upd = {k: v for k, v in payload.items() if k != "year"}
        upd["notes"] = "edited"
        r2 = admin_session.put(f"{API}/transfers/{tid}", json=upd, timeout=15)
        assert r2.status_code == 200

        # Verify via GET list
        r3 = admin_session.get(f"{API}/transfers", params={"year": 2026}, timeout=15)
        assert r3.status_code == 200
        found = [t for t in r3.json() if t.get("id") == tid]
        assert found and found[0]["notes"] == "edited"

        r4 = admin_session.delete(f"{API}/transfers/{tid}", timeout=15)
        assert r4.status_code == 200


class TestAssignmentCRUD:
    def test_assignment_crud(self, admin_session):
        payload = {
            "name": "TEST_AS",
            "job_title": "وظيفة",
            "department": "القسم 1",
            "assigned_to": "جهة",
            "administrative_order": "ORD-2",
            "assignment_date": "2026-01-01",
            "notes": "",
            "year": 2026
        }
        r = admin_session.post(f"{API}/assignments", json=payload, timeout=15)
        assert r.status_code == 200
        aid = r.json()["id"]

        upd = {k: v for k, v in payload.items() if k != "year"}
        upd["notes"] = "edited"
        r2 = admin_session.put(f"{API}/assignments/{aid}", json=upd, timeout=15)
        assert r2.status_code == 200

        r3 = admin_session.delete(f"{API}/assignments/{aid}", timeout=15)
        assert r3.status_code == 200


class TestGuardCRUD:
    def test_guard_crud(self, admin_session):
        payload = {
            "name": "TEST_GUARD",
            "department": "القسم 1",
            "schedule": {
                "saturday": "صباحي", "sunday": "", "monday": "", "tuesday": "",
                "wednesday": "", "thursday": "", "friday": ""
            }
        }
        r = admin_session.post(f"{API}/guards", json=payload, timeout=15)
        assert r.status_code == 200
        gid = r.json()["id"]

        r2 = admin_session.put(f"{API}/guards/{gid}", json={"name": "TEST_GUARD_UPD"}, timeout=15)
        assert r2.status_code == 200

        # List should contain it
        r3 = admin_session.get(f"{API}/guards", timeout=15)
        assert r3.status_code == 200
        assert any(g["id"] == gid for g in r3.json())

        r4 = admin_session.delete(f"{API}/guards/{gid}", timeout=15)
        assert r4.status_code == 200


# ---------- RBAC ----------
class TestUserRoleForbidden:
    def test_user_cannot_create_employee(self, user_session):
        r = user_session.post(f"{API}/employees", json={
            "name": "X", "job_title": "X", "current_work": "X",
            "department": "القسم 1", "category": "department"
        }, timeout=15)
        assert r.status_code == 403

    def test_user_cannot_update_employee(self, user_session, admin_session):
        # Get any existing employee id
        r = admin_session.get(f"{API}/employees", timeout=15)
        assert r.status_code == 200
        emps = r.json()
        if not emps:
            pytest.skip("no employees to test")
        emp_id = emps[0]["id"]
        r2 = user_session.put(f"{API}/employees/{emp_id}", json={"notes": "x"}, timeout=15)
        assert r2.status_code == 403

    def test_user_cannot_delete_employee(self, user_session):
        r = user_session.delete(f"{API}/employees/fake-id", timeout=15)
        assert r.status_code == 403

    def test_user_cannot_export_backup(self, user_session):
        r = user_session.get(f"{API}/export/backup", timeout=15)
        assert r.status_code == 403

    def test_user_cannot_move_employee(self, user_session):
        r = user_session.post(f"{API}/employees/move", json={
            "employee_id": "x", "new_department": "y", "new_category": "department"
        }, timeout=15)
        assert r.status_code == 403

    def test_user_can_read_employees(self, user_session):
        r = user_session.get(f"{API}/employees", timeout=15)
        assert r.status_code == 200

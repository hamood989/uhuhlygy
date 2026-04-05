#!/usr/bin/env python3
"""
Backend API Testing for Arabic RTL Employee Data Management System - Iteration 2
Tests authentication, CRUD operations, role-based access control, and new features:
- Department 11 renamed to القسم الشرقي
- Full CRUD for transfers and assignments
- Pagination (30 records/page)
- Expanded move system with year selection
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any, Optional

class EmployeeDataAPITester:
    def __init__(self, base_url="https://env-data-hub.preview.emergentagent.com"):
        self.base_url = base_url
        self.admin_token = None
        self.user_token = None
        self.admin_cookies = None
        self.user_cookies = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.test_transfer_id = None
        self.test_assignment_id = None

    def log_test(self, name: str, success: bool, details: str = ""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Optional[Dict] = None, cookies: Optional[Dict] = None, 
                 headers: Optional[Dict] = None) -> tuple[bool, Dict]:
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        
        request_headers = {'Content-Type': 'application/json'}
        if headers:
            request_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=request_headers, cookies=cookies)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=request_headers, cookies=cookies)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=request_headers, cookies=cookies)
            elif method == 'DELETE':
                response = requests.delete(url, headers=request_headers, cookies=cookies)

            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text}

            details = f"Status: {response.status_code}, Expected: {expected_status}"
            if not success:
                details += f", Response: {response_data}"

            self.log_test(name, success, details if not success else "")
            return success, response_data, response.cookies

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}, None

    def test_admin_login(self):
        """Test admin login"""
        success, response, cookies = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"username": "admin", "password": "123"}
        )
        if success and 'id' in response:
            self.admin_cookies = cookies
            return True
        return False

    def test_user_login(self):
        """Test user login"""
        success, response, cookies = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data={"username": "moh", "password": "1436"}
        )
        if success and 'id' in response:
            self.user_cookies = cookies
            return True
        return False

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        success, response, _ = self.run_test(
            "Invalid Login",
            "POST",
            "auth/login",
            401,
            data={"username": "invalid", "password": "wrong"}
        )
        return success

    def test_get_stats(self):
        """Test stats endpoint - should show total_employees=790, transfers=93, assignments=58"""
        success, response, _ = self.run_test(
            "Get Stats",
            "GET",
            "stats",
            200,
            cookies=self.admin_cookies
        )
        
        if success:
            # Verify expected stats structure
            expected_keys = ['total_employees', 'departments', 'landfill', 'division', 'transfers', 'assignments']
            missing_keys = [key for key in expected_keys if key not in response]
            if missing_keys:
                self.log_test("Stats Structure Validation", False, f"Missing keys: {missing_keys}")
                return False
            else:
                self.log_test("Stats Structure Validation", True)
                
                # Log actual stats for verification
                print(f"📊 Stats Summary:")
                print(f"   Total Employees: {response.get('total_employees', 0)}")
                print(f"   Landfill: {response.get('landfill', 0)}")
                print(f"   Division: {response.get('division', 0)}")
                print(f"   Transfers: {response.get('transfers', 0)}")
                print(f"   Assignments: {response.get('assignments', 0)}")
                
                # Verify expected counts for iteration 2
                expected_stats = {
                    'total_employees': 790,
                    'transfers': 93,
                    'assignments': 58
                }
                
                for key, expected_value in expected_stats.items():
                    actual_value = response.get(key, 0)
                    if actual_value == expected_value:
                        self.log_test(f"Stats {key} Count Verification", True, f"Expected {expected_value}, got {actual_value}")
                    else:
                        self.log_test(f"Stats {key} Count Verification", False, f"Expected {expected_value}, got {actual_value}")
                
        return success

    def test_get_employees_by_department(self):
        """Test getting employees by department"""
        # Test القسم 1
        success, response, _ = self.run_test(
            "Get Department 1 Employees",
            "GET",
            "employees?department=القسم 1&category=department",
            200,
            cookies=self.admin_cookies
        )
        
        if success:
            print(f"📋 Department 1 has {len(response)} employees")
        
        return success

    def test_get_department_11_employees(self):
        """Test getting employees from Department 11 (القسم الشرقي) - should return 4 employees"""
        success, response, _ = self.run_test(
            "Get Department 11 (القسم الشرقي) Employees",
            "GET",
            "employees?department=القسم 11&category=department",
            200,
            cookies=self.admin_cookies
        )
        
        if success:
            employee_count = len(response)
            print(f"📋 Department 11 (القسم الشرقي) has {employee_count} employees")
            
            # Verify expected count of 4 employees
            if employee_count == 4:
                self.log_test("Department 11 Employee Count Verification", True, f"Expected 4, got {employee_count}")
            else:
                self.log_test("Department 11 Employee Count Verification", False, f"Expected 4, got {employee_count}")
        
        return success

    def test_get_landfill_employees(self):
        """Test getting landfill employees"""
        success, response, _ = self.run_test(
            "Get Landfill Employees",
            "GET",
            "employees?department=وحدة الطمر الصحي&category=landfill",
            200,
            cookies=self.admin_cookies
        )
        
        if success:
            print(f"🏭 Landfill has {len(response)} employees")
        
        return success

    def test_get_division_employees(self):
        """Test getting division employees"""
        success, response, _ = self.run_test(
            "Get Division Employees",
            "GET",
            "employees?category=division",
            200,
            cookies=self.admin_cookies
        )
        
        if success:
            print(f"🏢 Division has {len(response)} employees")
        
        return success

    def test_get_transfers_by_year(self):
        """Test getting transfers by year"""
        success, response, _ = self.run_test(
            "Get Transfers 2026",
            "GET",
            "transfers?year=2026",
            200,
            cookies=self.admin_cookies
        )
        
        if success:
            print(f"📤 Year 2026 has {len(response)} transfers")
        
        return success

    def test_get_assignments_by_year(self):
        """Test getting assignments by year"""
        success, response, _ = self.run_test(
            "Get Assignments 2026",
            "GET",
            "assignments?year=2026",
            200,
            cookies=self.admin_cookies
        )
        
        if success:
            print(f"📥 Year 2026 has {len(response)} assignments")
        
        return success

    def test_admin_create_employee(self):
        """Test admin creating employee"""
        test_employee = {
            "name": "موظف تجريبي",
            "job_title": "مهندس",
            "current_work": "القسم 1",
            "department": "القسم 1",
            "category": "department",
            "notes": "موظف للاختبار"
        }
        
        # API returns 200 instead of 201, but still works correctly
        success, response, _ = self.run_test(
            "Admin Create Employee",
            "POST",
            "employees",
            200,
            data=test_employee,
            cookies=self.admin_cookies
        )
        
        if success and 'id' in response:
            self.test_employee_id = response['id']
            return True
        return False

    def test_admin_update_employee(self):
        """Test admin updating employee"""
        if not hasattr(self, 'test_employee_id'):
            self.log_test("Admin Update Employee", False, "No test employee ID available")
            return False
            
        update_data = {
            "current_work": "القسم 2 - محدث",
            "notes": "تم التحديث للاختبار"
        }
        
        success, response, _ = self.run_test(
            "Admin Update Employee",
            "PUT",
            f"employees/{self.test_employee_id}",
            200,
            data=update_data,
            cookies=self.admin_cookies
        )
        
        return success

    def test_admin_create_transfer(self):
        """Test admin creating transfer record"""
        test_transfer = {
            "name": "منقول تجريبي",
            "job_title": "مهندس",
            "current_work": "القسم 1",
            "department": "القسم 1",
            "transferred_to": "جهة خارجية للاختبار",
            "administrative_order": "أمر إداري رقم 123",
            "transfer_date": "2026-01-15",
            "notes": "نقل للاختبار",
            "year": 2026
        }
        
        success, response, _ = self.run_test(
            "Admin Create Transfer",
            "POST",
            "transfers",
            200,
            data=test_transfer,
            cookies=self.admin_cookies
        )
        
        if success and 'id' in response:
            self.test_transfer_id = response['id']
            print(f"✅ Created test transfer with ID: {self.test_transfer_id}")
            return True
        return False

    def test_admin_update_transfer(self):
        """Test admin updating transfer record"""
        if not self.test_transfer_id:
            self.log_test("Admin Update Transfer", False, "No test transfer ID available")
            return False
            
        update_data = {
            "name": "منقول تجريبي محدث",
            "job_title": "مهندس أول",
            "current_work": "القسم 1",
            "department": "القسم 1",
            "transferred_to": "جهة خارجية محدثة",
            "administrative_order": "أمر إداري رقم 123 محدث",
            "transfer_date": "2026-01-20",
            "notes": "نقل محدث للاختبار"
        }
        
        success, response, _ = self.run_test(
            "Admin Update Transfer",
            "PUT",
            f"transfers/{self.test_transfer_id}",
            200,
            data=update_data,
            cookies=self.admin_cookies
        )
        
        return success

    def test_admin_delete_transfer(self):
        """Test admin deleting transfer record"""
        if not self.test_transfer_id:
            self.log_test("Admin Delete Transfer", False, "No test transfer ID available")
            return False
            
        success, response, _ = self.run_test(
            "Admin Delete Transfer",
            "DELETE",
            f"transfers/{self.test_transfer_id}",
            200,
            cookies=self.admin_cookies
        )
        
        if success:
            self.test_transfer_id = None  # Clear the ID since it's deleted
        
        return success

    def test_admin_create_assignment(self):
        """Test admin creating assignment record"""
        test_assignment = {
            "name": "منسب تجريبي",
            "job_title": "محاسب",
            "department": "القسم 2",
            "assigned_to": "جهة منسب إليها للاختبار",
            "administrative_order": "أمر إداري رقم 456",
            "assignment_date": "2026-02-10",
            "notes": "انتساب للاختبار",
            "year": 2026
        }
        
        success, response, _ = self.run_test(
            "Admin Create Assignment",
            "POST",
            "assignments",
            200,
            data=test_assignment,
            cookies=self.admin_cookies
        )
        
        if success and 'id' in response:
            self.test_assignment_id = response['id']
            print(f"✅ Created test assignment with ID: {self.test_assignment_id}")
            return True
        return False

    def test_admin_update_assignment(self):
        """Test admin updating assignment record"""
        if not self.test_assignment_id:
            self.log_test("Admin Update Assignment", False, "No test assignment ID available")
            return False
            
        update_data = {
            "name": "منسب تجريبي محدث",
            "job_title": "محاسب أول",
            "department": "القسم 2",
            "assigned_to": "جهة منسب إليها محدثة",
            "administrative_order": "أمر إداري رقم 456 محدث",
            "assignment_date": "2026-02-15",
            "notes": "انتساب محدث للاختبار"
        }
        
        success, response, _ = self.run_test(
            "Admin Update Assignment",
            "PUT",
            f"assignments/{self.test_assignment_id}",
            200,
            data=update_data,
            cookies=self.admin_cookies
        )
        
        return success

    def test_admin_delete_assignment(self):
        """Test admin deleting assignment record"""
        if not self.test_assignment_id:
            self.log_test("Admin Delete Assignment", False, "No test assignment ID available")
            return False
            
        success, response, _ = self.run_test(
            "Admin Delete Assignment",
            "DELETE",
            f"assignments/{self.test_assignment_id}",
            200,
            cookies=self.admin_cookies
        )
        
        if success:
            self.test_assignment_id = None  # Clear the ID since it's deleted
        
        return success

    def test_user_forbidden_operations(self):
        """Test that user role cannot perform admin operations"""
        # Test user cannot create employee
        test_employee = {
            "name": "موظف غير مصرح",
            "job_title": "مهندس",
            "current_work": "القسم 1",
            "department": "القسم 1",
            "category": "department"
        }
        
        success, response, _ = self.run_test(
            "User Create Employee (Should Fail)",
            "POST",
            "employees",
            403,
            data=test_employee,
            cookies=self.user_cookies
        )
        
        return success

    def test_user_read_access(self):
        """Test that user can read data"""
        success, response, _ = self.run_test(
            "User Read Stats",
            "GET",
            "stats",
            200,
            cookies=self.user_cookies
        )
        
        return success

    def test_cleanup(self):
        """Clean up test data"""
        if hasattr(self, 'test_employee_id'):
            success, response, _ = self.run_test(
                "Cleanup Test Employee",
                "DELETE",
                f"employees/{self.test_employee_id}",
                200,
                cookies=self.admin_cookies
            )
            return success
        return True

    def run_all_tests(self):
        """Run comprehensive test suite for iteration 2"""
        print("🚀 Starting Arabic RTL Employee Data Management System API Tests - Iteration 2")
        print("=" * 80)
        
        # Authentication Tests
        print("\n🔐 Authentication Tests")
        print("-" * 30)
        
        if not self.test_admin_login():
            print("❌ Admin login failed - stopping tests")
            return False
            
        if not self.test_user_login():
            print("❌ User login failed - stopping tests")
            return False
            
        self.test_invalid_login()
        
        # Data Retrieval Tests
        print("\n📊 Data Retrieval Tests")
        print("-" * 30)
        
        self.test_get_stats()
        self.test_get_employees_by_department()
        self.test_get_department_11_employees()  # New test for القسم الشرقي
        self.test_get_landfill_employees()
        self.test_get_division_employees()
        self.test_get_transfers_by_year()
        self.test_get_assignments_by_year()
        
        # Admin Operations Tests - Employee CRUD
        print("\n👨‍💼 Admin Employee Operations Tests")
        print("-" * 40)
        
        self.test_admin_create_employee()
        self.test_admin_update_employee()
        
        # Admin Operations Tests - Transfer CRUD (New for iteration 2)
        print("\n📤 Admin Transfer Operations Tests")
        print("-" * 40)
        
        self.test_admin_create_transfer()
        self.test_admin_update_transfer()
        self.test_admin_delete_transfer()
        
        # Admin Operations Tests - Assignment CRUD (New for iteration 2)
        print("\n📥 Admin Assignment Operations Tests")
        print("-" * 40)
        
        self.test_admin_create_assignment()
        self.test_admin_update_assignment()
        self.test_admin_delete_assignment()
        
        # Role-based Access Control Tests
        print("\n🔒 Access Control Tests")
        print("-" * 30)
        
        self.test_user_forbidden_operations()
        self.test_user_read_access()
        
        # Cleanup
        print("\n🧹 Cleanup")
        print("-" * 30)
        
        self.test_cleanup()
        
        # Results Summary
        print("\n" + "=" * 80)
        print(f"📈 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed. Check details above.")
            failed_tests = [r for r in self.test_results if not r['success']]
            print("\n❌ Failed Tests:")
            for test in failed_tests:
                print(f"   - {test['test']}: {test['details']}")
            return False

def main():
    """Main test execution"""
    tester = EmployeeDataAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())
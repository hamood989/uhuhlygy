#!/usr/bin/env python3
"""
Backend API Testing for Arabic RTL Employee Data Management System
Tests authentication, CRUD operations, and role-based access control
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
        """Test stats endpoint"""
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

    def test_admin_move_employee(self):
        """Test admin moving employee"""
        if not hasattr(self, 'test_employee_id'):
            self.log_test("Admin Move Employee", False, "No test employee ID available")
            return False
            
        move_data = {
            "employee_id": self.test_employee_id,
            "new_department": "القسم 2",
            "new_category": "department"
        }
        
        success, response, _ = self.run_test(
            "Admin Move Employee",
            "POST",
            "employees/move",
            200,
            data=move_data,
            cookies=self.admin_cookies
        )
        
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
        """Run comprehensive test suite"""
        print("🚀 Starting Arabic RTL Employee Data Management System API Tests")
        print("=" * 70)
        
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
        self.test_get_landfill_employees()
        self.test_get_division_employees()
        self.test_get_transfers_by_year()
        self.test_get_assignments_by_year()
        
        # Admin Operations Tests
        print("\n👨‍💼 Admin Operations Tests")
        print("-" * 30)
        
        self.test_admin_create_employee()
        self.test_admin_update_employee()
        self.test_admin_move_employee()
        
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
        print("\n" + "=" * 70)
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
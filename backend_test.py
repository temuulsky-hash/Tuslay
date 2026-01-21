#!/usr/bin/env python3
"""
Tuslay Backend API Testing Suite
Tests all backend functionality for the Mongolian service marketplace app
"""

import requests
import sys
import json
from datetime import datetime

class TuslayAPITester:
    def __init__(self, base_url="https://tuslay-hub.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True, f"Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json().get('detail', '')
                    if error_detail:
                        error_msg += f" - {error_detail}"
                except:
                    pass
                self.log_test(name, False, error_msg)
                return False, {}

        except requests.exceptions.Timeout:
            self.log_test(name, False, "Request timeout")
            return False, {}
        except requests.exceptions.ConnectionError:
            self.log_test(name, False, "Connection error")
            return False, {}
        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test basic health endpoint"""
        return self.run_test("Health Check", "GET", "health", 200)

    def test_categories_endpoint(self):
        """Test categories endpoint - should return 5 categories"""
        success, response = self.run_test("Get Categories", "GET", "categories", 200)
        
        if success:
            categories = response
            category_count = len(categories)
            expected_categories = ['home_repair', 'delivery', 'cleaning', 'auto_help', 'store_pickup']
            
            if category_count == 5:
                self.log_test("Categories Count (5)", True, f"Found {category_count} categories")
            else:
                self.log_test("Categories Count (5)", False, f"Expected 5, got {category_count}")
            
            # Check if all expected categories exist
            missing_categories = []
            for cat in expected_categories:
                if cat not in categories:
                    missing_categories.append(cat)
            
            if not missing_categories:
                self.log_test("Categories Structure", True, "All expected categories present")
            else:
                self.log_test("Categories Structure", False, f"Missing: {missing_categories}")
            
            # Check category structure
            for cat_key, cat_data in categories.items():
                required_fields = ['name', 'icon', 'color', 'image', 'subcategories']
                missing_fields = [field for field in required_fields if field not in cat_data]
                
                if not missing_fields:
                    self.log_test(f"Category {cat_key} Structure", True, "All required fields present")
                else:
                    self.log_test(f"Category {cat_key} Structure", False, f"Missing fields: {missing_fields}")
        
        return success, response

    def test_auth_flow(self):
        """Test complete authentication flow with mock OTP"""
        phone = "99001122"
        
        # Step 1: Request OTP
        success, response = self.run_test(
            "Request OTP", 
            "POST", 
            "auth/request-otp", 
            200,
            {"phone": phone}
        )
        
        if not success:
            return False
        
        # Step 2: Verify OTP with mock code 123456
        success, response = self.run_test(
            "Verify OTP (Mock 123456)", 
            "POST", 
            "auth/verify-otp", 
            200,
            {"phone": phone, "otp": "123456"}
        )
        
        if success and response.get('is_new_user'):
            # Step 3: Register new user
            success, response = self.run_test(
                "Register New User", 
                "POST", 
                "auth/register", 
                200,
                {"phone": phone, "name": "Test User", "role": "both"}
            )
            
            if success and 'token' in response:
                self.token = response['token']
                self.user_id = response['user']['id']
                self.log_test("Auth Token Received", True, "Token stored for subsequent requests")
            else:
                self.log_test("Auth Token Received", False, "No token in register response")
                return False
        elif success and 'token' in response:
            # Existing user login
            self.token = response['token']
            self.user_id = response['user']['id']
            self.log_test("Auth Token Received", True, "Token stored for subsequent requests")
        else:
            self.log_test("Auth Token Received", False, "No token in verify response")
            return False
        
        # Step 4: Test /auth/me endpoint
        success, response = self.run_test("Get Current User", "GET", "auth/me", 200)
        
        return success

    def test_task_crud_operations(self):
        """Test task creation, listing, and management"""
        if not self.token:
            self.log_test("Task CRUD", False, "No auth token available")
            return False
        
        # Test task creation
        task_data = {
            "title": "Test Task - Хүргэлт хэрэгтэй",
            "description": "Test delivery task for API testing",
            "category": "delivery",
            "subcategory": "light_cargo",
            "is_paid": True,
            "price": 50000,
            "location": {
                "lat": 47.9184,
                "lng": 106.9177,
                "address": "Улаанбаатар",
                "from_address": "СБД",
                "to_address": "Баянзүрх дүүрэг"
            }
        }
        
        success, response = self.run_test(
            "Create Task", 
            "POST", 
            "tasks", 
            201,
            task_data
        )
        
        if not success:
            return False
        
        task_id = response.get('id')
        if not task_id:
            self.log_test("Task ID Retrieved", False, "No task ID in response")
            return False
        
        self.log_test("Task ID Retrieved", True, f"Task ID: {task_id}")
        
        # Test get specific task
        success, response = self.run_test(
            "Get Task by ID", 
            "GET", 
            f"tasks/{task_id}", 
            200
        )
        
        if success:
            # Verify task data
            if response.get('title') == task_data['title']:
                self.log_test("Task Data Integrity", True, "Task data matches")
            else:
                self.log_test("Task Data Integrity", False, "Task data mismatch")
        
        # Test task listing
        success, response = self.run_test("List All Tasks", "GET", "tasks", 200)
        
        if success:
            tasks = response
            if isinstance(tasks, list) and len(tasks) > 0:
                self.log_test("Task List Non-Empty", True, f"Found {len(tasks)} tasks")
            else:
                self.log_test("Task List Non-Empty", False, "No tasks returned")
        
        # Test task filtering by status
        success, response = self.run_test(
            "Filter Tasks by Status", 
            "GET", 
            "tasks?status=open", 
            200
        )
        
        # Test task filtering by category
        success, response = self.run_test(
            "Filter Tasks by Category", 
            "GET", 
            "tasks?category=delivery", 
            200
        )
        
        # Test task filtering by payment type
        success, response = self.run_test(
            "Filter Tasks by Payment", 
            "GET", 
            "tasks?is_paid=true", 
            200
        )
        
        return True

    def test_invalid_otp(self):
        """Test invalid OTP handling"""
        success, response = self.run_test(
            "Invalid OTP Test", 
            "POST", 
            "auth/verify-otp", 
            400,
            {"phone": "99001122", "otp": "000000"}
        )
        return success

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting Tuslay Backend API Tests")
        print("=" * 50)
        
        # Basic connectivity
        self.test_health_check()
        
        # Categories endpoint (key requirement)
        self.test_categories_endpoint()
        
        # Authentication flow
        self.test_auth_flow()
        
        # Invalid OTP test
        self.test_invalid_otp()
        
        # Task CRUD operations
        if self.token:
            self.test_task_crud_operations()
        
        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("⚠️  Some tests failed")
            return 1

def main():
    tester = TuslayAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())
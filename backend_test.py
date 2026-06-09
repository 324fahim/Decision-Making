import requests
import sys
import json
from datetime import datetime

class ClarityEngineAPITester:
    def __init__(self, base_url="https://mindful-choice-4.preview.emergentagent.com"):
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
        
        result = {
            "test": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {name}")
        if details and not success:
            print(f"   Details: {details}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}, Expected: {expected_status}"
            
            if not success:
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:200]}"
            
            self.log_test(name, success, details if not success else "")
            
            return success, response.json() if success and response.content else {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test API health check"""
        success, response = self.run_test(
            "Health Check",
            "GET",
            "",
            200
        )
        return success

    def test_register(self, name, email, password):
        """Test user registration"""
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data={"name": name, "email": email, "password": password}
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response.get('user', {}).get('user_id')
            return True
        return False

    def test_login(self, email, password):
        """Test user login"""
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data={"email": email, "password": password}
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response.get('user', {}).get('user_id')
            return True
        return False

    def test_get_me(self):
        """Test get current user"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_update_values(self):
        """Test updating user values"""
        values = {
            "Freedom": 8,
            "Stability": 6,
            "Growth": 9,
            "Family": 7,
            "Money": 5,
            "Peace": 8
        }
        
        success, response = self.run_test(
            "Update User Values",
            "PUT",
            "users/values",
            200,
            data={"values": values}
        )
        return success

    def test_get_values(self):
        """Test getting user values"""
        success, response = self.run_test(
            "Get User Values",
            "GET",
            "users/values",
            200
        )
        return success

    def test_create_decision(self):
        """Test creating a decision"""
        decision_data = {
            "title": "Should I take the new job offer?",
            "decision_type": "Career",
            "context": "I have a current job but got a better offer",
            "options": [
                {
                    "name": "Take the new job",
                    "pros": ["Higher salary", "Better benefits", "Growth opportunity"],
                    "cons": ["Unknown company culture", "Longer commute"]
                },
                {
                    "name": "Stay at current job",
                    "pros": ["Familiar environment", "Good relationships", "Short commute"],
                    "cons": ["Lower salary", "Limited growth"]
                }
            ],
            "fears": ["What if the new job doesn't work out?", "What if I regret leaving?"],
            "non_negotiables": ["Work-life balance", "Respectful management"]
        }
        
        success, response = self.run_test(
            "Create Decision",
            "POST",
            "decisions",
            200,
            data=decision_data
        )
        
        if success and 'decision_id' in response:
            self.decision_id = response['decision_id']
            return True
        return False

    def test_get_decisions(self):
        """Test getting user decisions"""
        success, response = self.run_test(
            "Get User Decisions",
            "GET",
            "decisions",
            200
        )
        return success

    def test_get_decision(self):
        """Test getting a specific decision"""
        if not hasattr(self, 'decision_id'):
            self.log_test("Get Specific Decision", False, "No decision_id available")
            return False
            
        success, response = self.run_test(
            "Get Specific Decision",
            "GET",
            f"decisions/{self.decision_id}",
            200
        )
        return success

    def test_analyze_decision(self):
        """Test AI analysis of decision"""
        if not hasattr(self, 'decision_id'):
            self.log_test("Analyze Decision", False, "No decision_id available")
            return False
            
        success, response = self.run_test(
            "Analyze Decision",
            "POST",
            f"decisions/{self.decision_id}/analyze",
            200
        )
        return success

    def test_get_stats(self):
        """Test getting user stats"""
        success, response = self.run_test(
            "Get User Stats",
            "GET",
            "stats",
            200
        )
        return success

    def test_logout(self):
        """Test user logout"""
        success, response = self.run_test(
            "User Logout",
            "POST",
            "auth/logout",
            200
        )
        return success

    def test_delete_decision(self):
        """Test deleting a decision"""
        if not hasattr(self, 'decision_id'):
            self.log_test("Delete Decision", False, "No decision_id available")
            return False
            
        success, response = self.run_test(
            "Delete Decision",
            "DELETE",
            f"decisions/{self.decision_id}",
            200
        )
        return success

def main():
    print("🧠 Starting Clarity Engine API Tests")
    print("=" * 50)
    
    tester = ClarityEngineAPITester()
    
    # Generate unique test user
    timestamp = datetime.now().strftime('%H%M%S')
    test_email = f"test_user_{timestamp}@example.com"
    test_password = "TestPass123!"
    test_name = f"Test User {timestamp}"
    
    # Test sequence
    print("\n📡 Testing API Health...")
    tester.test_health_check()
    
    print("\n🔐 Testing Authentication...")
    if tester.test_register(test_name, test_email, test_password):
        tester.test_get_me()
    else:
        print("❌ Registration failed, stopping tests")
        return 1
    
    print("\n⚙️ Testing User Values...")
    tester.test_update_values()
    tester.test_get_values()
    
    print("\n🎯 Testing Decision Management...")
    if tester.test_create_decision():
        tester.test_get_decisions()
        tester.test_get_decision()
        
        print("\n🤖 Testing AI Analysis...")
        tester.test_analyze_decision()
        
        print("\n📊 Testing Stats...")
        tester.test_get_stats()
        
        print("\n🗑️ Testing Decision Deletion...")
        tester.test_delete_decision()
    
    print("\n🚪 Testing Logout...")
    tester.test_logout()
    
    # Test login with existing user
    print("\n🔑 Testing Login with Existing User...")
    tester.test_login(test_email, test_password)
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed < tester.tests_run:
        print("\n❌ Failed Tests:")
        for result in tester.test_results:
            if not result['success']:
                print(f"  - {result['test']}: {result['details']}")
    
    # Save detailed results
    with open('/app/test_reports/backend_test_results.json', 'w') as f:
        json.dump({
            'summary': {
                'total_tests': tester.tests_run,
                'passed_tests': tester.tests_passed,
                'success_rate': (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
            },
            'results': tester.test_results,
            'timestamp': datetime.now().isoformat()
        }, f, indent=2)
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())
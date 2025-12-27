#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

BASE_URL="http://localhost:5000/api"
FRONTEND_URL="http://localhost:5173"

# Test counter
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# Function to print section headers
print_header() {
    echo -e "\n${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}\n"
}

# Function to print test result
test_result() {
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✓ PASS:${NC} $2"
        PASSED_TESTS=$((PASSED_TESTS + 1))
    else
        echo -e "${RED}✗ FAIL:${NC} $2"
        FAILED_TESTS=$((FAILED_TESTS + 1))
    fi
}

# Function to check if API is running
check_api() {
    echo -e "${YELLOW}Checking if API is running...${NC}"
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" $BASE_URL/../health)
    if [ "$HTTP_CODE" = "200" ]; then
        echo -e "${GREEN}✓ API is running${NC}\n"
        return 0
    else
        echo -e "${RED}✗ API is not running. Please start the backend server.${NC}\n"
        exit 1
    fi
}

# Function to extract JSON field
get_json_field() {
    echo "$1" | grep -o "\"$2\":\"[^\"]*\"" | cut -d'"' -f4
}

# Start tests
clear
print_header "VISITOR MANAGEMENT SYSTEM - COMPLETE TEST SUITE"
echo -e "Testing Backend API: ${YELLOW}$BASE_URL${NC}"
echo -e "Frontend URL: ${YELLOW}$FRONTEND_URL${NC}\n"

# Check API
check_api

# =============================================================================
# PHASE 0: HEALTH & SETUP
# =============================================================================
print_header "PHASE 0: Health Check & Database Setup"

# Test 0.1: Health endpoint
echo "Test 0.1: Health endpoint"
HEALTH_RESP=$(curl -s $BASE_URL/../health)
if [[ $HEALTH_RESP == *"OK"* ]]; then
    test_result 0 "Health endpoint returns OK"
else
    test_result 1 "Health endpoint failed"
fi

# Test 0.2: API root endpoint
echo "Test 0.2: API root endpoint"
ROOT_RESP=$(curl -s $BASE_URL/..)
if [[ $ROOT_RESP == *"Visitor Management System API"* ]]; then
    test_result 0 "API root returns correct response"
else
    test_result 1 "API root failed"
fi

# =============================================================================
# PHASE 1: SUPER ADMIN AUTHENTICATION
# =============================================================================
print_header "PHASE 1: Super Admin Authentication"

# Test 1.1: Super Admin Login - Valid credentials
echo "Test 1.1: Super Admin login with valid credentials"
SA_LOGIN_RESP=$(curl -s -X POST $BASE_URL/superadmin/login \
    -H "Content-Type: application/json" \
    -d '{"email":"superadmin@example.com","password":"SuperAdmin@123"}')

SA_TOKEN=$(echo $SA_LOGIN_RESP | jq -r '.token' 2>/dev/null)
if [ "$SA_TOKEN" != "null" ] && [ -n "$SA_TOKEN" ]; then
    test_result 0 "Super Admin login successful"
    echo "   Token: ${SA_TOKEN:0:20}..."
else
    test_result 1 "Super Admin login failed"
    echo "   Response: $SA_LOGIN_RESP"
    exit 1
fi

# Test 1.2: Super Admin Login - Invalid credentials
echo "Test 1.2: Super Admin login with invalid credentials"
SA_INVALID=$(curl -s -X POST $BASE_URL/superadmin/login \
    -H "Content-Type: application/json" \
    -d '{"email":"superadmin@example.com","password":"wrongpassword"}')
if [[ $SA_INVALID == *"error"* ]]; then
    test_result 0 "Invalid credentials properly rejected"
else
    test_result 1 "Invalid credentials not rejected"
fi

# Test 1.3: Access protected route without token
echo "Test 1.3: Access protected route without auth token"
NO_AUTH=$(curl -s -w "\n%{http_code}" -X GET $BASE_URL/superadmin/hosts)
HTTP_CODE=$(echo "$NO_AUTH" | tail -n1)
if [ "$HTTP_CODE" = "401" ]; then
    test_result 0 "Unauthorized access properly rejected"
else
    test_result 1 "Unauthorized access not rejected (HTTP $HTTP_CODE)"
fi

# =============================================================================
# PHASE 2: HOST MANAGEMENT (CRUD)
# =============================================================================
print_header "PHASE 2: Host Management (Create, Read, Update, Delete)"

# Test 2.1: Create Host A
echo "Test 2.1: Create Host A"
HOST_A_RESP=$(curl -s -X POST $BASE_URL/superadmin/hosts \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $SA_TOKEN" \
    -d '{
        "name": "Host A",
        "email": "hosta@test.com",
        "phone": "1111111111",
        "department": "Engineering",
        "password": "password123"
    }')

HOST_A_ID=$(echo $HOST_A_RESP | jq -r '.host.id' 2>/dev/null)
if [ "$HOST_A_ID" != "null" ] && [ -n "$HOST_A_ID" ]; then
    test_result 0 "Host A created successfully"
    echo "   Host A ID: $HOST_A_ID"
else
    test_result 1 "Host A creation failed"
    echo "   Response: $HOST_A_RESP"
fi

# Test 2.2: Create Host B
echo "Test 2.2: Create Host B"
HOST_B_RESP=$(curl -s -X POST $BASE_URL/superadmin/hosts \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $SA_TOKEN" \
    -d '{
        "name": "Host B",
        "email": "hostb@test.com",
        "phone": "2222222222",
        "department": "Marketing",
        "password": "password123"
    }')

HOST_B_ID=$(echo $HOST_B_RESP | jq -r '.host.id' 2>/dev/null)
if [ "$HOST_B_ID" != "null" ] && [ -n "$HOST_B_ID" ]; then
    test_result 0 "Host B created successfully"
    echo "   Host B ID: $HOST_B_ID"
else
    test_result 1 "Host B creation failed"
fi

# Test 2.3: Create Host C
echo "Test 2.3: Create Host C"
HOST_C_RESP=$(curl -s -X POST $BASE_URL/superadmin/hosts \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $SA_TOKEN" \
    -d '{
        "name": "Host C",
        "email": "hostc@test.com",
        "phone": "3333333333",
        "department": "Sales",
        "password": "password123"
    }')

HOST_C_ID=$(echo $HOST_C_RESP | jq -r '.host.id' 2>/dev/null)
if [ "$HOST_C_ID" != "null" ] && [ -n "$HOST_C_ID" ]; then
    test_result 0 "Host C created successfully"
    echo "   Host C ID: $HOST_C_ID"
else
    test_result 1 "Host C creation failed"
fi

# Test 2.4: Create duplicate host (should fail)
echo "Test 2.4: Create duplicate host (same email)"
DUPLICATE_RESP=$(curl -s -X POST $BASE_URL/superadmin/hosts \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $SA_TOKEN" \
    -d '{
        "name": "Duplicate Host",
        "email": "hosta@test.com",
        "phone": "9999999999",
        "department": "IT",
        "password": "password123"
    }')
if [[ $DUPLICATE_RESP == *"already registered"* ]] || [[ $DUPLICATE_RESP == *"error"* ]]; then
    test_result 0 "Duplicate email properly rejected"
else
    test_result 1 "Duplicate email not rejected"
fi

# Test 2.5: Get all hosts
echo "Test 2.5: Get all hosts"
ALL_HOSTS=$(curl -s -X GET $BASE_URL/superadmin/hosts \
    -H "Authorization: Bearer $SA_TOKEN")
HOST_COUNT=$(echo $ALL_HOSTS | jq '.hosts | length' 2>/dev/null)
if [ "$HOST_COUNT" -ge 3 ]; then
    test_result 0 "Retrieved all hosts (count: $HOST_COUNT)"
else
    test_result 1 "Failed to retrieve hosts"
fi

# Test 2.6: Update Host B
echo "Test 2.6: Update Host B department"
UPDATE_RESP=$(curl -s -X PATCH $BASE_URL/superadmin/hosts/$HOST_B_ID \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $SA_TOKEN" \
    -d '{
        "department": "Marketing & PR",
        "phone": "2222222299"
    }')
if [[ $UPDATE_RESP == *"Marketing & PR"* ]]; then
    test_result 0 "Host B updated successfully"
else
    test_result 1 "Host B update failed"
fi

# Test 2.7: Deactivate Host C
echo "Test 2.7: Deactivate Host C"
DEACTIVATE_RESP=$(curl -s -X PATCH $BASE_URL/superadmin/hosts/$HOST_C_ID \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $SA_TOKEN" \
    -d '{"isActive": false}')
if [[ $DEACTIVATE_RESP == *"false"* ]] || [[ $DEACTIVATE_RESP == *"updated"* ]]; then
    test_result 0 "Host C deactivated successfully"
else
    test_result 1 "Host C deactivation failed"
fi

# =============================================================================
# PHASE 3: HOST PERMISSIONS
# =============================================================================
print_header "PHASE 3: Host Permission Management"

# Test 3.1: Give Host A permission to manage Host B and Host C
echo "Test 3.1: Set Host A permissions (can manage B & C)"
PERM_RESP=$(curl -s -X PUT $BASE_URL/superadmin/hosts/$HOST_A_ID/permissions \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $SA_TOKEN" \
    -d "{\"canManageHostIds\":[\"$HOST_B_ID\",\"$HOST_C_ID\"]}")
if [[ $PERM_RESP == *"updated"* ]] || [[ $PERM_RESP == *"success"* ]]; then
    test_result 0 "Host A permissions set successfully"
else
    test_result 1 "Host A permissions failed"
fi

# Test 3.2: Get Host A permissions
echo "Test 3.2: Get Host A permissions"
GET_PERM=$(curl -s -X GET $BASE_URL/superadmin/hosts/$HOST_A_ID/permissions \
    -H "Authorization: Bearer $SA_TOKEN")
if [[ $GET_PERM == *"$HOST_B_ID"* ]] && [[ $GET_PERM == *"$HOST_C_ID"* ]]; then
    test_result 0 "Host A permissions retrieved correctly"
else
    test_result 1 "Host A permissions retrieval failed"
fi

# Test 3.3: Give Host B permission to manage Host C only
echo "Test 3.3: Set Host B permissions (can manage C only)"
PERM_B=$(curl -s -X PUT $BASE_URL/superadmin/hosts/$HOST_B_ID/permissions \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $SA_TOKEN" \
    -d "{\"canManageHostIds\":[\"$HOST_C_ID\"]}")
if [[ $PERM_B == *"updated"* ]] || [[ $PERM_B == *"success"* ]]; then
    test_result 0 "Host B permissions set successfully"
else
    test_result 1 "Host B permissions failed"
fi

# =============================================================================
# PHASE 4: HOST AUTHENTICATION
# =============================================================================
print_header "PHASE 4: Host Authentication"

# Test 4.1: Host A Login
echo "Test 4.1: Host A login"
HOST_A_LOGIN=$(curl -s -X POST $BASE_URL/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"hosta@test.com","password":"password123"}')
HOST_A_TOKEN=$(echo $HOST_A_LOGIN | jq -r '.token' 2>/dev/null)
if [ "$HOST_A_TOKEN" != "null" ] && [ -n "$HOST_A_TOKEN" ]; then
    test_result 0 "Host A login successful"
    echo "   Token: ${HOST_A_TOKEN:0:20}..."
else
    test_result 1 "Host A login failed"
fi

# Test 4.2: Host B Login
echo "Test 4.2: Host B login"
HOST_B_LOGIN=$(curl -s -X POST $BASE_URL/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"hostb@test.com","password":"password123"}')
HOST_B_TOKEN=$(echo $HOST_B_LOGIN | jq -r '.token' 2>/dev/null)
if [ "$HOST_B_TOKEN" != "null" ] && [ -n "$HOST_B_TOKEN" ]; then
    test_result 0 "Host B login successful"
    echo "   Token: ${HOST_B_TOKEN:0:20}..."
else
    test_result 1 "Host B login failed"
fi

# Test 4.3: Host C Login (deactivated - should fail)
echo "Test 4.3: Host C login (deactivated account)"
HOST_C_LOGIN=$(curl -s -X POST $BASE_URL/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"hostc@test.com","password":"password123"}')
if [[ $HOST_C_LOGIN == *"inactive"* ]] || [[ $HOST_C_LOGIN == *"error"* ]]; then
    test_result 0 "Deactivated host login properly rejected"
else
    test_result 1 "Deactivated host login not rejected"
fi

# Test 4.4: Host invalid credentials
echo "Test 4.4: Host login with wrong password"
INVALID_HOST=$(curl -s -X POST $BASE_URL/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"hosta@test.com","password":"wrongpassword"}')
if [[ $INVALID_HOST == *"error"* ]] || [[ $INVALID_HOST == *"Invalid"* ]]; then
    test_result 0 "Invalid host credentials rejected"
else
    test_result 1 "Invalid host credentials not rejected"
fi

# =============================================================================
# PHASE 5: FORM LINK GENERATION
# =============================================================================
print_header "PHASE 5: Form Link Generation & Management"

# Test 5.1: Host A creates form link (default - only creator)
echo "Test 5.1: Host A creates basic form link"
FORM_1=$(curl -s -X POST $BASE_URL/form-links/generate \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $HOST_A_TOKEN" \
    -d '{"expiresInHours": 24}')
FORM_TOKEN_1=$(echo $FORM_1 | jq -r '.formLink.token' 2>/dev/null)
if [ "$FORM_TOKEN_1" != "null" ] && [ -n "$FORM_TOKEN_1" ]; then
    test_result 0 "Basic form link created"
    echo "   Token: $FORM_TOKEN_1"
else
    test_result 1 "Basic form link creation failed"
fi

# Test 5.2: Host A creates form link with multi-host selection
echo "Test 5.2: Host A creates form link with multi-host selection"
FORM_2=$(curl -s -X POST $BASE_URL/form-links/generate \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $HOST_A_TOKEN" \
    -d "{\"expiresInHours\": 48, \"selectableHostIds\": [\"$HOST_A_ID\", \"$HOST_B_ID\", \"$HOST_C_ID\"]}")
FORM_TOKEN_2=$(echo $FORM_2 | jq -r '.formLink.token' 2>/dev/null)
if [ "$FORM_TOKEN_2" != "null" ] && [ -n "$FORM_TOKEN_2" ]; then
    test_result 0 "Multi-host form link created"
    echo "   Token: $FORM_TOKEN_2"
else
    test_result 1 "Multi-host form link creation failed"
fi

# Test 5.3: Host B creates form link with email
echo "Test 5.3: Host B creates form link with visitor email"
FORM_3=$(curl -s -X POST $BASE_URL/form-links/generate \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $HOST_B_TOKEN" \
    -d '{"visitorEmail": "visitor@test.com", "expiresInHours": 24}')
FORM_TOKEN_3=$(echo $FORM_3 | jq -r '.formLink.token' 2>/dev/null)
if [ "$FORM_TOKEN_3" != "null" ] && [ -n "$FORM_TOKEN_3" ]; then
    test_result 0 "Form link with email created"
    echo "   Token: $FORM_TOKEN_3"
else
    test_result 1 "Form link with email creation failed"
fi

# Test 5.4: Get Host A's form links
echo "Test 5.4: Get Host A's form links"
HOST_A_LINKS=$(curl -s -X GET "$BASE_URL/form-links/my-links?status=active" \
    -H "Authorization: Bearer $HOST_A_TOKEN")
LINK_COUNT=$(echo $HOST_A_LINKS | jq '.formLinks | length' 2>/dev/null)
if [ "$LINK_COUNT" -ge 1 ]; then
    test_result 0 "Retrieved Host A's form links (count: $LINK_COUNT)"
else
    test_result 1 "Failed to retrieve form links"
fi

# Test 5.5: Get expired form links
echo "Test 5.5: Get expired form links"
EXPIRED_LINKS=$(curl -s -X GET "$BASE_URL/form-links/my-links?status=expired" \
    -H "Authorization: Bearer $HOST_A_TOKEN")
if [[ $EXPIRED_LINKS == *"formLinks"* ]]; then
    test_result 0 "Retrieved expired form links"
else
    test_result 1 "Failed to retrieve expired links"
fi

# =============================================================================
# PHASE 6: PUBLIC VISITOR FORM SUBMISSION
# =============================================================================
print_header "PHASE 6: Public Visitor Form Submission"

# Test 6.1: Get public form (basic)
echo "Test 6.1: Get public form details (basic form)"
PUBLIC_FORM_1=$(curl -s -X GET $BASE_URL/form-links/public/$FORM_TOKEN_1)
if [[ $PUBLIC_FORM_1 == *"formLink"* ]] && [[ $PUBLIC_FORM_1 == *"host"* ]]; then
    test_result 0 "Public form retrieved successfully"
else
    test_result 1 "Public form retrieval failed"
fi

# Test 6.2: Get public form (multi-host)
echo "Test 6.2: Get public form with multi-host selection"
PUBLIC_FORM_2=$(curl -s -X GET $BASE_URL/form-links/public/$FORM_TOKEN_2)
if [[ $PUBLIC_FORM_2 == *"selectableHosts"* ]]; then
    test_result 0 "Multi-host form retrieved with selectable hosts"
else
    test_result 1 "Multi-host form retrieval failed"
fi

# Test 6.3: Submit visitor form (default host)
echo "Test 6.3: Visitor submits form to default host (Host A)"
SUBMIT_1=$(curl -s -X POST $BASE_URL/form-links/public/$FORM_TOKEN_1/submit \
    -H "Content-Type: application/json" \
    -d '{
        "visitorName": "Alice Visitor",
        "visitorEmail": "alice@test.com",
        "visitorPhone": "9999999991",
        "visitorCompany": "TechCorp",
        "purposeOfVisit": "Product demo",
        "requestedTime": "2025-12-28T14:00:00.000Z"
    }')
APPT_1_ID=$(echo $SUBMIT_1 | jq -r '.appointment.id' 2>/dev/null)
if [ "$APPT_1_ID" != "null" ] && [ -n "$APPT_1_ID" ]; then
    test_result 0 "Visitor form submitted (default host)"
    echo "   Appointment 1 ID: $APPT_1_ID"
else
    test_result 1 "Visitor form submission failed"
    echo "   Response: $SUBMIT_1"
fi

# Test 6.4: Submit visitor form (select Host B)
echo "Test 6.4: Visitor submits form, selects Host B"
SUBMIT_2=$(curl -s -X POST $BASE_URL/form-links/public/$FORM_TOKEN_2/submit \
    -H "Content-Type: application/json" \
    -d "{
        \"visitorName\": \"Bob Visitor\",
        \"visitorEmail\": \"bob@test.com\",
        \"visitorPhone\": \"9999999992\",
        \"purposeOfVisit\": \"Consultation\",
        \"selectedHostId\": \"$HOST_B_ID\",
        \"requestedTime\": \"2025-12-29T10:00:00.000Z\"
    }")
APPT_2_ID=$(echo $SUBMIT_2 | jq -r '.appointment.id' 2>/dev/null)
if [ "$APPT_2_ID" != "null" ] && [ -n "$APPT_2_ID" ]; then
    test_result 0 "Visitor form submitted (selected Host B)"
    echo "   Appointment 2 ID: $APPT_2_ID"
else
    test_result 1 "Visitor form submission with host selection failed"
fi

# Test 6.5: Try to submit same form again (should fail)
echo "Test 6.5: Try to submit already-used form link"
DUPLICATE_SUBMIT=$(curl -s -X POST $BASE_URL/form-links/public/$FORM_TOKEN_1/submit \
    -H "Content-Type: application/json" \
    -d '{
        "visitorName": "Charlie Visitor",
        "visitorEmail": "charlie@test.com",
        "visitorPhone": "9999999993",
        "purposeOfVisit": "Testing"
    }')
if [[ $DUPLICATE_SUBMIT == *"already submitted"* ]] || [[ $DUPLICATE_SUBMIT == *"error"* ]]; then
    test_result 0 "Duplicate form submission properly rejected"
else
    test_result 1 "Duplicate form submission not rejected"
fi

# Test 6.6: Try to access invalid form token
echo "Test 6.6: Access invalid form token"
INVALID_TOKEN=$(curl -s -w "\n%{http_code}" -X GET $BASE_URL/form-links/public/invalid-token-12345)
HTTP_CODE=$(echo "$INVALID_TOKEN" | tail -n1)
if [ "$HTTP_CODE" = "404" ]; then
    test_result 0 "Invalid token properly rejected"
else
    test_result 1 "Invalid token not rejected (HTTP $HTTP_CODE)"
fi

# =============================================================================
# PHASE 7: APPOINTMENT MANAGEMENT
# =============================================================================
print_header "PHASE 7: Appointment Management & Viewing"

# Test 7.1: Host A views all appointments (should include own + Host B's)
echo "Test 7.1: Host A views all appointments (own + managed hosts)"
HOST_A_APPTS=$(curl -s -X GET $BASE_URL/appointments \
    -H "Authorization: Bearer $HOST_A_TOKEN")
APPT_COUNT_A=$(echo $HOST_A_APPTS | jq '.appointments | length' 2>/dev/null)
if [ "$APPT_COUNT_A" -ge 2 ]; then
    test_result 0 "Host A can view appointments (count: $APPT_COUNT_A)"
else
    test_result 1 "Host A appointment viewing failed (count: $APPT_COUNT_A)"
fi

# Test 7.2: Host B views appointments (should see own only)
echo "Test 7.2: Host B views appointments (own only)"
HOST_B_APPTS=$(curl -s -X GET $BASE_URL/appointments \
    -H "Authorization: Bearer $HOST_B_TOKEN")
APPT_COUNT_B=$(echo $HOST_B_APPTS | jq '.appointments | length' 2>/dev/null)
if [ "$APPT_COUNT_B" -ge 1 ]; then
    test_result 0 "Host B can view own appointments (count: $APPT_COUNT_B)"
else
    test_result 1 "Host B appointment viewing failed"
fi

# Test 7.3: Filter appointments by status (PENDING)
echo "Test 7.3: Filter appointments by status (PENDING)"
PENDING_APPTS=$(curl -s -X GET "$BASE_URL/appointments?status=PENDING" \
    -H "Authorization: Bearer $HOST_A_TOKEN")
PENDING_COUNT=$(echo $PENDING_APPTS | jq '.appointments | length' 2>/dev/null)
if [ "$PENDING_COUNT" -ge 1 ]; then
    test_result 0 "Filtered PENDING appointments (count: $PENDING_COUNT)"
else
    test_result 1 "Failed to filter PENDING appointments"
fi

# Test 7.4: Get appointment statistics
echo "Test 7.4: Get Host A's appointment statistics"
STATS=$(curl -s -X GET $BASE_URL/appointments/statistics \
    -H "Authorization: Bearer $HOST_A_TOKEN")
TOTAL_STAT=$(echo $STATS | jq '.statistics.total' 2>/dev/null)
if [ "$TOTAL_STAT" -ge 1 ]; then
    test_result 0 "Statistics retrieved (total: $TOTAL_STAT)"
else
    test_result 1 "Statistics retrieval failed"
fi

# =============================================================================
# PHASE 8: CROSS-HOST PERMISSION TESTING
# =============================================================================
print_header "PHASE 8: Cross-Host Permission Testing"

# Test 8.1: Host A views Host B's appointment (should succeed)
echo "Test 8.1: Host A views Host B's appointment (has permission)"
VIEW_APPT=$(curl -s -w "\n%{http_code}" -X GET $BASE_URL/appointments/$APPT_2_ID \
    -H "Authorization: Bearer $HOST_A_TOKEN")
HTTP_CODE=$(echo "$VIEW_APPT" | tail -n1)
if [ "$HTTP_CODE" = "200" ]; then
    test_result 0 "Host A can view Host B's appointment"
else
    test_result 1 "Host A cannot view Host B's appointment (HTTP $HTTP_CODE)"
fi

# Test 8.2: Host B tries to view Host A's appointment (should fail)
echo "Test 8.2: Host B tries to view Host A's appointment (no permission)"
VIEW_FAIL=$(curl -s -w "\n%{http_code}" -X GET $BASE_URL/appointments/$APPT_1_ID \
    -H "Authorization: Bearer $HOST_B_TOKEN")
HTTP_CODE=$(echo "$VIEW_FAIL" | tail -n1)
if [ "$HTTP_CODE" = "404" ]; then
    test_result 0 "Host B properly denied access to Host A's appointment"
else
    test_result 1 "Host B access not properly denied (HTTP $HTTP_CODE)"
fi

# =============================================================================
# PHASE 9: APPOINTMENT APPROVAL/REJECTION
# =============================================================================
print_header "PHASE 9: Appointment Approval & Rejection"

# Test 9.1: Host A approves Host B's appointment
echo "Test 9.1: Host A approves Host B's appointment"
APPROVE=$(curl -s -X PATCH $BASE_URL/appointments/$APPT_2_ID/approve \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $HOST_A_TOKEN" \
    -d '{"appointmentTime": "2025-12-29T15:00:00.000Z"}')
if [[ $APPROVE == *"APPROVED"* ]] || [[ $APPROVE == *"approved"* ]]; then
    test_result 0 "Host A successfully approved Host B's appointment"
else
    test_result 1 "Appointment approval failed"
fi

# Test 9.2: Host A rejects own appointment
echo "Test 9.2: Host A rejects own appointment"
REJECT=$(curl -s -X PATCH $BASE_URL/appointments/$APPT_1_ID/reject \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $HOST_A_TOKEN" \
    -d '{"reason": "Schedule conflict - testing rejection"}')
if [[ $REJECT == *"REJECTED"* ]] || [[ $REJECT == *"rejected"* ]]; then
    test_result 0 "Host A successfully rejected appointment"
else
    test_result 1 "Appointment rejection failed"
fi

# Test 9.3: Try to approve already-processed appointment (should fail)
echo "Test 9.3: Try to approve already-approved appointment"
REAPPROVE=$(curl -s -X PATCH $BASE_URL/appointments/$APPT_2_ID/approve \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $HOST_A_TOKEN" \
    -d '{"appointmentTime": "2025-12-30T10:00:00.000Z"}')
if [[ $REAPPROVE == *"error"* ]] || [[ $REAPPROVE == *"already"* ]]; then
    test_result 0 "Re-approval properly rejected"
else
    test_result 1 "Re-approval not rejected"
fi

# Test 9.4: Reject without reason (should fail)
echo "Test 9.4: Try to reject without providing reason"
NO_REASON=$(curl -s -X PATCH $BASE_URL/appointments/$APPT_1_ID/reject \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $HOST_A_TOKEN" \
    -d '{"reason": ""}')
if [[ $NO_REASON == *"required"* ]] || [[ $NO_REASON == *"error"* ]]; then
    test_result 0 "Rejection without reason properly rejected"
else
    test_result 1 "Rejection without reason not rejected"
fi

# =============================================================================
# PHASE 10: WALK-IN APPOINTMENTS
# =============================================================================
print_header "PHASE 10: Walk-in Appointment Management"

# Test 10.1: Host B creates walk-in appointment
echo "Test 10.1: Host B creates walk-in appointment"
WALKIN=$(curl -s -X POST $BASE_URL/appointments/walk-in \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $HOST_B_TOKEN" \
    -d '{
        "visitorName": "David Walkin",
        "visitorEmail": "david@test.com",
        "visitorPhone": "9999999994",
        "visitorCompany": "StartupXYZ",
        "purposeOfVisit": "Unannounced visit"
    }')
WALKIN_ID=$(echo $WALKIN | jq -r '.appointment.id' 2>/dev/null)
if [ "$WALKIN_ID" != "null" ] && [ -n "$WALKIN_ID" ]; then
    test_result 0 "Walk-in appointment created"
    echo "   Walk-in ID: $WALKIN_ID"
else
    test_result 1 "Walk-in appointment creation failed"
fi

# Test 10.2: Verify walk-in is auto-approved
echo "Test 10.2: Verify walk-in appointment is auto-approved"
WALKIN_DETAIL=$(curl -s -X GET $BASE_URL/appointments/$WALKIN_ID \
    -H "Authorization: Bearer $HOST_B_TOKEN")
if [[ $WALKIN_DETAIL == *"APPROVED"* ]]; then
    test_result 0 "Walk-in appointment auto-approved"
else
    test_result 1 "Walk-in appointment not auto-approved"
fi

# =============================================================================
# PHASE 11: FORM LINK MANAGEMENT
# =============================================================================
print_header "PHASE 11: Form Link Management & Deactivation"

# Test 11.1: Get specific form link by ID
echo "Test 11.1: Get form link by ID"
FORM_LINK_ID=$(echo $FORM_3 | jq -r '.formLink.id' 2>/dev/null)
LINK_DETAIL=$(curl -s -X GET $BASE_URL/form-links/$FORM_LINK_ID \
    -H "Authorization: Bearer $HOST_B_TOKEN")
if [[ $LINK_DETAIL == *"formLink"* ]]; then
    test_result 0 "Form link detail retrieved"
else
    test_result 1 "Form link detail retrieval failed"
fi

# Test 11.2: Deactivate form link
echo "Test 11.2: Deactivate form link"
DEACTIVATE=$(curl -s -X DELETE $BASE_URL/form-links/$FORM_LINK_ID \
    -H "Authorization: Bearer $HOST_B_TOKEN")
if [[ $DEACTIVATE == *"deactivated"* ]] || [[ $DEACTIVATE == *"success"* ]]; then
    test_result 0 "Form link deactivated successfully"
else
    test_result 1 "Form link deactivation failed"
fi

# Test 11.3: Try to access deactivated form link
echo "Test 11.3: Try to access deactivated form link"
INACTIVE_FORM=$(curl -s -w "\n%{http_code}" -X GET $BASE_URL/form-links/public/$FORM_TOKEN_3)
HTTP_CODE=$(echo "$INACTIVE_FORM" | tail -n1)
if [ "$HTTP_CODE" = "410" ] || [ "$HTTP_CODE" = "400" ]; then
    test_result 0 "Deactivated form link properly rejected"
else
    test_result 1 "Deactivated form link not rejected (HTTP $HTTP_CODE)"
fi

# =============================================================================
# PHASE 12: VALIDATION & ERROR HANDLING
# =============================================================================
print_header "PHASE 12: Validation & Error Handling"

# Test 12.1: Create host with invalid email
echo "Test 12.1: Create host with invalid email"
INVALID_EMAIL=$(curl -s -X POST $BASE_URL/superadmin/hosts \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $SA_TOKEN" \
    -d '{
        "name": "Invalid Host",
        "email": "not-an-email",
        "phone": "5555555555",
        "department": "Test",
        "password": "password123"
    }')
if [[ $INVALID_EMAIL == *"error"* ]] || [[ $INVALID_EMAIL == *"Valid"* ]]; then
    test_result 0 "Invalid email properly rejected"
else
    test_result 1 "Invalid email not rejected"
fi

# Test 12.2: Create host with short password
echo "Test 12.2: Create host with short password"
SHORT_PASS=$(curl -s -X POST $BASE_URL/superadmin/hosts \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $SA_TOKEN" \
    -d '{
        "name": "Test Host",
        "email": "test@example.com",
        "phone": "5555555555",
        "department": "Test",
        "password": "123"
    }')
if [[ $SHORT_PASS == *"error"* ]] || [[ $SHORT_PASS == *"characters"* ]]; then
    test_result 0 "Short password properly rejected"
else
    test_result 1 "Short password not rejected"
fi

# Test 12.3: Submit visitor form with missing required fields
echo "Test 12.3: Submit visitor form with missing fields"
HOST_A_NEW_FORM=$(curl -s -X POST $BASE_URL/form-links/generate \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $HOST_A_TOKEN" \
    -d '{"expiresInHours": 24}')
NEW_TOKEN=$(echo $HOST_A_NEW_FORM | jq -r '.formLink.token' 2>/dev/null)

INCOMPLETE_SUBMIT=$(curl -s -X POST $BASE_URL/form-links/public/$NEW_TOKEN/submit \
    -H "Content-Type: application/json" \
    -d '{
        "visitorName": "Incomplete Visitor"
    }')
if [[ $INCOMPLETE_SUBMIT == *"error"* ]] || [[ $INCOMPLETE_SUBMIT == *"required"* ]]; then
    test_result 0 "Incomplete form properly rejected"
else
    test_result 1 "Incomplete form not rejected"
fi

# Test 12.4: Access appointment detail with invalid ID
echo "Test 12.4: Access appointment with invalid ID"
INVALID_APPT=$(curl -s -w "\n%{http_code}" -X GET $BASE_URL/appointments/invalid-uuid-123 \
    -H "Authorization: Bearer $HOST_A_TOKEN")
HTTP_CODE=$(echo "$INVALID_APPT" | tail -n1)
if [ "$HTTP_CODE" = "404" ] || [ "$HTTP_CODE" = "400" ]; then
    test_result 0 "Invalid appointment ID properly rejected"
else
    test_result 1 "Invalid appointment ID not rejected (HTTP $HTTP_CODE)"
fi

# =============================================================================
# PHASE 13: CLEANUP (Optional)
# =============================================================================
print_header "PHASE 13: Cleanup Operations"

# Test 13.1: Delete Host C
echo "Test 13.1: Delete Host C"
DELETE_C=$(curl -s -X DELETE $BASE_URL/superadmin/hosts/$HOST_C_ID \
    -H "Authorization: Bearer $SA_TOKEN")
if [[ $DELETE_C == *"deleted"* ]] || [[ $DELETE_C == *"success"* ]]; then
    test_result 0 "Host C deleted successfully"
else
    test_result 1 "Host C deletion failed"
fi

# Test 13.2: Verify deleted host cannot login
echo "Test 13.2: Verify deleted host cannot login"
DELETED_LOGIN=$(curl -s -X POST $BASE_URL/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"hostc@test.com","password":"password123"}')
if [[ $DELETED_LOGIN == *"error"* ]] || [[ $DELETED_LOGIN == *"Invalid"* ]]; then
    test_result 0 "Deleted host login properly rejected"
else
    test_result 1 "Deleted host can still login"
fi

# =============================================================================
# FINAL REPORT
# =============================================================================
print_header "TEST SUMMARY"

echo -e "${GREEN}✓ Tests Passed: $PASSED_TESTS${NC}"
echo -e "${RED}✗ Tests Failed: $FAILED_TESTS${NC}"
echo -e "${BLUE}Total Tests: $TOTAL_TESTS${NC}"

PASS_RATE=$(awk "BEGIN {printf \"%.1f\", ($PASSED_TESTS/$TOTAL_TESTS)*100}")
echo -e "\n${YELLOW}Pass Rate: $PASS_RATE%${NC}"

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "\n${GREEN}════════════════════════════════════════${NC}"
    echo -e "${GREEN}   🎉 ALL TESTS PASSED! 🎉${NC}"
    echo -e "${GREEN}════════════════════════════════════════${NC}\n"
    exit 0
else
    echo -e "\n${RED}════════════════════════════════════════${NC}"
    echo -e "${RED}   ⚠️  SOME TESTS FAILED  ⚠️${NC}"
    echo -e "${RED}════════════════════════════════════════${NC}\n"
    exit 1
fi

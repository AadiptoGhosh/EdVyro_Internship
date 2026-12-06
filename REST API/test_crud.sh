#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000/api/internships}"
TEST_ID="INT-TEST-999"

echo "1) CREATE (expect 201)"
CREATE_CODE=$(curl -s -o /tmp/api_create.json -w "%{http_code}" -X POST "$BASE_URL" \
  -H "Content-Type: application/json" \
  -d "{
    \"id\": \"$TEST_ID\",
    \"title\": \"Backend API Intern\",
    \"domain\": \"Backend Development\",
    \"mode\": \"Remote\",
    \"location\": \"Pune, India\",
    \"skills\": [\"Node.js\", \"Express\", \"SQLite\"],
    \"openings\": 2,
    \"duration_weeks\": 12,
    \"applications_open\": true
  }")
echo "Status: $CREATE_CODE"
cat /tmp/api_create.json; echo ""
test "$CREATE_CODE" -eq 201

echo "2) UPDATE (expect 200)"
UPDATE_CODE=$(curl -s -o /tmp/api_update.json -w "%{http_code}" -X PUT "$BASE_URL/$TEST_ID" \
  -H "Content-Type: application/json" \
  -d '{"openings": 4, "mode": "Hybrid"}')
echo "Status: $UPDATE_CODE"
cat /tmp/api_update.json; echo ""
test "$UPDATE_CODE" -eq 200

echo "3) DELETE (expect 200)"
DELETE_CODE=$(curl -s -o /tmp/api_delete.json -w "%{http_code}" -X DELETE "$BASE_URL/$TEST_ID")
echo "Status: $DELETE_CODE"
cat /tmp/api_delete.json; echo ""
test "$DELETE_CODE" -eq 200

echo "4) VERIFY DELETED (expect 404)"
GET_CODE=$(curl -s -o /tmp/api_get.json -w "%{http_code}" "$BASE_URL/$TEST_ID")
echo "Status: $GET_CODE"
cat /tmp/api_get.json; echo ""
test "$GET_CODE" -eq 404

echo "All CRUD status code checks passed!"

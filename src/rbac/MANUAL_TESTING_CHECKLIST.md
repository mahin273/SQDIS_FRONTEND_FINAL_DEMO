# RBAC Manual Testing Checklist

This document provides a comprehensive manual testing checklist for the Role-Based Access Control (RBAC) system. Test each scenario for all applicable roles to ensure the system works correctly.

## Test Environment Setup

Before starting manual testing:

1. Ensure you have test users with each role:
   - OWNER
   - ADMIN
   - TEAM_LEAD
   - DEVELOPER
   - VIEWER

2. Have a test organization with:
   - Multiple teams
   - Multiple projects
   - Multiple sprints
   - Multiple members with different roles

3. Clear browser cache and local storage before each role test to ensure clean state

## Testing Instructions

For each test case:
- ✅ Mark as PASS if behavior matches expected result
- ❌ Mark as FAIL if behavior differs from expected result
- ⚠️ Mark as PARTIAL if some aspects work but others don't
- Document any issues or unexpected behavior

---

## 1. Navigation Items Visibility

Test that navigation items appear correctly for each role.

### Test Case 1.1: OWNER Navigation

**Role:** OWNER

**Steps:**
1. Log in as OWNER
2. Check sidebar navigation items

**Expected Results:**
- ✅ Dashboard (visible)
- ✅ Teams (visible)
- ✅ Projects (visible)
- ✅ Leaderboard (visible)
- ✅ Reviews (visible)
- ✅ Sprints (visible)
- ✅ Goals (visible)
- ✅ Alerts (visible)
- ✅ Tech Debt (visible)
- ✅ Onboarding (visible)
- ✅ Reports (visible)

**Result:** [ ]

---

### Test Case 1.2: ADMIN Navigation

**Role:** ADMIN

**Steps:**
1. Log in as ADMIN
2. Check sidebar navigation items

**Expected Results:**
- ✅ Dashboard (visible)
- ✅ Teams (visible)
- ✅ Projects (visible)
- ✅ Leaderboard (visible)
- ✅ Reviews (visible)
- ✅ Sprints (visible)
- ✅ Goals (visible)
- ✅ Alerts (visible)
- ✅ Tech Debt (visible)
- ✅ Onboarding (visible)
- ✅ Reports (visible)

**Result:** [ ]

---

### Test Case 1.3: TEAM_LEAD Navigation

**Role:** TEAM_LEAD

**Steps:**
1. Log in as TEAM_LEAD
2. Check sidebar navigation items

**Expected Results:**
- ✅ Dashboard (visible)
- ✅ Teams (visible)
- ✅ Projects (visible)
- ✅ Leaderboard (visible)
- ✅ Reviews (visible)
- ✅ Sprints (visible)
- ✅ Goals (visible)
- ✅ Alerts (visible)
- ✅ Tech Debt (visible)
- ❌ Onboarding (NOT visible)
- ✅ Reports (visible)

**Result:** [ ]

---

### Test Case 1.4: DEVELOPER Navigation

**Role:** DEVELOPER

**Steps:**
1. Log in as DEVELOPER
2. Check sidebar navigation items

**Expected Results:**
- ✅ Dashboard (visible)
- ✅ Teams (visible)
- ✅ Projects (visible)
- ✅ Leaderboard (visible)
- ✅ Reviews (visible)
- ✅ Sprints (visible)
- ✅ Goals (visible)
- ❌ Alerts (NOT visible)
- ❌ Tech Debt (NOT visible)
- ❌ Onboarding (NOT visible)
- ✅ Reports (visible)

**Result:** [ ]

---

### Test Case 1.5: VIEWER Navigation

**Role:** VIEWER

**Steps:**
1. Log in as VIEWER
2. Check sidebar navigation items

**Expected Results:**
- ✅ Dashboard (visible)
- ✅ Teams (visible)
- ✅ Projects (visible)
- ✅ Leaderboard (visible)
- ✅ Reviews (visible)
- ✅ Sprints (visible)
- ✅ Goals (visible)
- ❌ Alerts (NOT visible)
- ❌ Tech Debt (NOT visible)
- ❌ Onboarding (NOT visible)
- ✅ Reports (visible)

**Result:** [ ]

---

## 2. Route Access Control

Test that routes are properly protected based on role requirements.

### Test Case 2.1: Organization Settings Access

**Test for each role:**

| Role | Expected Result |
|------|----------------|
| OWNER | ✅ Can access /settings/organization |
| ADMIN | ✅ Can access /settings/organization |
| TEAM_LEAD | ❌ Redirected to /forbidden |
| DEVELOPER | ❌ Redirected to /forbidden |
| VIEWER | ❌ Redirected to /forbidden |

**Steps:**
1. Log in as each role
2. Navigate to `/settings/organization`
3. Verify access or redirect

**Results:**
- OWNER: [ ]
- ADMIN: [ ]
- TEAM_LEAD: [ ]
- DEVELOPER: [ ]
- VIEWER: [ ]

---

### Test Case 2.2: Member Management Access

**Test for each role:**

| Role | Expected Result |
|------|----------------|
| OWNER | ✅ Can access /members |
| ADMIN | ✅ Can access /members |
| TEAM_LEAD | ❌ Redirected to /forbidden |
| DEVELOPER | ❌ Redirected to /forbidden |
| VIEWER | ❌ Redirected to /forbidden |

**Steps:**
1. Log in as each role
2. Navigate to `/members`
3. Verify access or redirect

**Results:**
- OWNER: [ ]
- ADMIN: [ ]
- TEAM_LEAD: [ ]
- DEVELOPER: [ ]
- VIEWER: [ ]

---

### Test Case 2.3: Onboarding Access

**Test for each role:**

| Role | Expected Result |
|------|----------------|
| OWNER | ✅ Can access /onboarding |
| ADMIN | ✅ Can access /onboarding |
| TEAM_LEAD | ❌ Redirected to /forbidden |
| DEVELOPER | ❌ Redirected to /forbidden |
| VIEWER | ❌ Redirected to /forbidden |

**Steps:**
1. Log in as each role
2. Navigate to `/onboarding`
3. Verify access or redirect

**Results:**
- OWNER: [ ]
- ADMIN: [ ]
- TEAM_LEAD: [ ]
- DEVELOPER: [ ]
- VIEWER: [ ]

---

### Test Case 2.4: Forbidden Page Display

**Test for all roles:**

**Steps:**
1. Log in as DEVELOPER
2. Try to access `/settings/organization`
3. Verify forbidden page displays

**Expected Results:**
- ✅ Shows "403" heading
- ✅ Shows "Access Denied" message
- ✅ Shows user's current role badge (DEVELOPER)
- ✅ Shows "Go to Dashboard" button
- ✅ Button navigates to /dashboard when clicked

**Result:** [ ]

---

## 3. Action Buttons Visibility and State

Test that action buttons show/hide/disable correctly based on permissions.

### Test Case 3.1: Team Creation Button

**Test for each role:**

| Role | Expected Result |
|------|----------------|
| OWNER | ✅ Button visible and enabled |
| ADMIN | ✅ Button visible and enabled |
| TEAM_LEAD | ✅ Button visible and enabled |
| DEVELOPER | ❌ Button hidden or disabled |
| VIEWER | ❌ Button hidden or disabled |

**Steps:**
1. Log in as each role
2. Navigate to `/teams`
3. Check "Create Team" button state

**Results:**
- OWNER: [ ]
- ADMIN: [ ]
- TEAM_LEAD: [ ]
- DEVELOPER: [ ]
- VIEWER: [ ]

---

### Test Case 3.2: Sprint Creation Button

**Test for each role:**

| Role | Expected Result |
|------|----------------|
| OWNER | ✅ Button visible and enabled |
| ADMIN | ✅ Button visible and enabled |
| TEAM_LEAD | ✅ Button visible and enabled |
| DEVELOPER | ❌ Button hidden or disabled |
| VIEWER | ❌ Button hidden or disabled |

**Steps:**
1. Log in as each role
2. Navigate to `/sprints`
3. Check "Create Sprint" button state

**Results:**
- OWNER: [ ]
- ADMIN: [ ]
- TEAM_LEAD: [ ]
- DEVELOPER: [ ]
- VIEWER: [ ]

---

### Test Case 3.3: Release Management Button

**Test for each role:**

| Role | Expected Result |
|------|----------------|
| OWNER | ✅ Button visible and enabled |
| ADMIN | ✅ Button visible and enabled |
| TEAM_LEAD | ❌ Button hidden or disabled |
| DEVELOPER | ❌ Button hidden or disabled |
| VIEWER | ❌ Button hidden or disabled |

**Steps:**
1. Log in as each role
2. Navigate to `/releases`
3. Check "Create Release" button state

**Results:**
- OWNER: [ ]
- ADMIN: [ ]
- TEAM_LEAD: [ ]
- DEVELOPER: [ ]
- VIEWER: [ ]

---

### Test Case 3.4: Invite Member Button

**Test for each role:**

| Role | Expected Result |
|------|----------------|
| OWNER | ✅ Button visible and enabled |
| ADMIN | ✅ Button visible and enabled |
| TEAM_LEAD | ❌ Button hidden or disabled |
| DEVELOPER | ❌ Button hidden or disabled |
| VIEWER | ❌ Button hidden or disabled |

**Steps:**
1. Log in as each role
2. Navigate to `/members`
3. Check "Invite Member" button state

**Results:**
- OWNER: [ ]
- ADMIN: [ ]
- TEAM_LEAD: [ ]
- DEVELOPER: [ ]
- VIEWER: [ ]

---

### Test Case 3.5: Edit Organization Settings Button

**Test for each role:**

| Role | Expected Result |
|------|----------------|
| OWNER | ✅ Button visible and enabled |
| ADMIN | ✅ Button visible and enabled |
| TEAM_LEAD | ❌ Button hidden or disabled |
| DEVELOPER | ❌ Button hidden or disabled |
| VIEWER | ❌ Button hidden or disabled |

**Steps:**
1. Log in as each role
2. Navigate to `/settings/organization`
3. Check edit/save buttons state

**Results:**
- OWNER: [ ]
- ADMIN: [ ]
- TEAM_LEAD: [ ]
- DEVELOPER: [ ]
- VIEWER: [ ]

---

## 4. Contextual Permissions

Test that contextual permissions work correctly (e.g., team leads can only manage their own teams).

### Test Case 4.1: Team Lead Managing Own Team

**Role:** TEAM_LEAD

**Steps:**
1. Log in as TEAM_LEAD
2. Navigate to a team they lead
3. Check edit/delete buttons

**Expected Results:**
- ✅ Edit button visible and enabled
- ✅ Delete button visible and enabled
- ✅ Manage members button visible and enabled

**Result:** [ ]

---

### Test Case 4.2: Team Lead Managing Other Team

**Role:** TEAM_LEAD

**Steps:**
1. Log in as TEAM_LEAD
2. Navigate to a team they DON'T lead
3. Check edit/delete buttons

**Expected Results:**
- ❌ Edit button hidden or disabled
- ❌ Delete button hidden or disabled
- ❌ Manage members button hidden or disabled

**Result:** [ ]

---

### Test Case 4.3: Admin Managing Any Team

**Role:** ADMIN

**Steps:**
1. Log in as ADMIN
2. Navigate to any team (including teams they don't lead)
3. Check edit/delete buttons

**Expected Results:**
- ✅ Edit button visible and enabled
- ✅ Delete button visible and enabled
- ✅ Manage members button visible and enabled

**Result:** [ ]

---

### Test Case 4.4: Team Lead Managing Own Sprint

**Role:** TEAM_LEAD

**Steps:**
1. Log in as TEAM_LEAD
2. Navigate to a sprint for a team they lead
3. Check edit/delete buttons

**Expected Results:**
- ✅ Edit button visible and enabled
- ✅ Delete button visible and enabled

**Result:** [ ]

---

### Test Case 4.5: Team Lead Managing Other Sprint

**Role:** TEAM_LEAD

**Steps:**
1. Log in as TEAM_LEAD
2. Navigate to a sprint for a team they DON'T lead
3. Check edit/delete buttons

**Expected Results:**
- ❌ Edit button hidden or disabled
- ❌ Delete button hidden or disabled

**Result:** [ ]

---

## 5. Role Assignment Restrictions

Test that role assignment follows the correct rules.

### Test Case 5.1: Admin Inviting Member with OWNER Role

**Role:** ADMIN

**Steps:**
1. Log in as ADMIN
2. Navigate to `/members`
3. Click "Invite Member"
4. Try to select OWNER role

**Expected Results:**
- ❌ OWNER role not available in dropdown
- ✅ Can select ADMIN, TEAM_LEAD, DEVELOPER, VIEWER

**Result:** [ ]

---

### Test Case 5.2: Owner Inviting Member with OWNER Role

**Role:** OWNER

**Steps:**
1. Log in as OWNER
2. Navigate to `/members`
3. Click "Invite Member"
4. Try to select OWNER role

**Expected Results:**
- ✅ OWNER role available in dropdown
- ✅ Can select any role

**Result:** [ ]

---

### Test Case 5.3: Admin Changing Member Role to OWNER

**Role:** ADMIN

**Steps:**
1. Log in as ADMIN
2. Navigate to `/members`
3. Try to change a member's role to OWNER

**Expected Results:**
- ❌ OWNER role not available in dropdown
- ❌ Cannot change any member to OWNER role

**Result:** [ ]

---

### Test Case 5.4: Owner Changing Member Role to OWNER

**Role:** OWNER

**Steps:**
1. Log in as OWNER
2. Navigate to `/members`
3. Try to change a member's role to OWNER

**Expected Results:**
- ✅ OWNER role available in dropdown
- ✅ Can change member to OWNER role

**Result:** [ ]

---

## 6. Data Visibility Filtering

Test that data is filtered correctly based on role.

### Test Case 6.1: Developer Leaderboard View

**Role:** DEVELOPER

**Steps:**
1. Log in as DEVELOPER
2. Navigate to `/leaderboard`
3. Check visible data

**Expected Results:**
- ✅ Can see own metrics
- ✅ Can see team metrics (for teams they belong to)
- ❌ Cannot see other teams' metrics
- ❌ Cannot see organization-wide metrics

**Result:** [ ]

---

### Test Case 6.2: Team Lead Leaderboard View

**Role:** TEAM_LEAD

**Steps:**
1. Log in as TEAM_LEAD
2. Navigate to `/leaderboard`
3. Check visible data

**Expected Results:**
- ✅ Can see own metrics
- ✅ Can see all teams' metrics (for teams they lead)
- ❌ Cannot see other teams' metrics (teams they don't lead)
- ❌ Cannot see full organization-wide metrics

**Result:** [ ]

---

### Test Case 6.3: Admin Leaderboard View

**Role:** ADMIN

**Steps:**
1. Log in as ADMIN
2. Navigate to `/leaderboard`
3. Check visible data

**Expected Results:**
- ✅ Can see all organization metrics
- ✅ Can see all teams' metrics
- ✅ Can see all members' metrics

**Result:** [ ]

---

### Test Case 6.4: Viewer Dashboard View

**Role:** VIEWER

**Steps:**
1. Log in as VIEWER
2. Navigate to `/dashboard`
3. Check visible data

**Expected Results:**
- ✅ Can see basic metrics
- ❌ Cannot see sensitive metrics
- ❌ Cannot see detailed analytics

**Result:** [ ]

---

## 7. Error Messages

Test that error messages display appropriately.

### Test Case 7.1: Unauthorized Action Error

**Role:** DEVELOPER

**Steps:**
1. Log in as DEVELOPER
2. Try to perform an unauthorized action (e.g., create team via API)
3. Check error message

**Expected Results:**
- ✅ Error message displays
- ✅ Message is user-friendly
- ✅ Message doesn't expose sensitive system details
- ✅ Message indicates lack of permission

**Result:** [ ]

---

### Test Case 7.2: Forbidden Page Error

**Role:** TEAM_LEAD

**Steps:**
1. Log in as TEAM_LEAD
2. Navigate to `/settings/organization`
3. Check forbidden page

**Expected Results:**
- ✅ Shows 403 error
- ✅ Shows "Access Denied" message
- ✅ Shows current role
- ✅ Provides navigation back to dashboard

**Result:** [ ]

---

### Test Case 7.3: Authentication vs Authorization Error

**Steps:**
1. Log out
2. Try to access `/dashboard` (authentication error)
3. Log in as DEVELOPER
4. Try to access `/settings/organization` (authorization error)

**Expected Results:**
- ✅ Unauthenticated: Redirects to /login
- ✅ Unauthorized: Redirects to /forbidden
- ✅ Different error messages for each case

**Result:** [ ]

---

## 8. Role Changes Take Effect Immediately

Test that permission changes propagate immediately when role changes.

### Test Case 8.1: Role Upgrade Immediate Effect

**Steps:**
1. Log in as DEVELOPER
2. Note which navigation items are visible
3. Have an OWNER upgrade your role to ADMIN
4. Refresh the page or wait for real-time update

**Expected Results:**
- ✅ Navigation items update immediately
- ✅ New permissions take effect without logout
- ✅ Previously forbidden routes become accessible

**Result:** [ ]

---

### Test Case 8.2: Role Downgrade Immediate Effect

**Steps:**
1. Log in as ADMIN
2. Note which navigation items are visible
3. Have an OWNER downgrade your role to DEVELOPER
4. Refresh the page or wait for real-time update

**Expected Results:**
- ✅ Navigation items update immediately
- ✅ Permissions are revoked without logout
- ✅ Previously accessible routes become forbidden

**Result:** [ ]

---

### Test Case 8.3: Permission Changes in UI Components

**Steps:**
1. Log in as DEVELOPER
2. Navigate to `/teams`
3. Note that "Create Team" button is disabled/hidden
4. Have an OWNER upgrade your role to TEAM_LEAD
5. Stay on the same page

**Expected Results:**
- ✅ "Create Team" button becomes enabled/visible
- ✅ No page refresh required
- ✅ Other permission-based UI elements update

**Result:** [ ]

---

## 9. Backward Compatibility

Test that existing functionality still works.

### Test Case 9.1: Direct Role Checks

**Steps:**
1. Check pages that use direct `user.role` checks
2. Verify they still work correctly

**Expected Results:**
- ✅ Pages using `user.role` directly still function
- ✅ No breaking changes to existing code

**Result:** [ ]

---

### Test Case 9.2: Existing Authenticated Routes

**Steps:**
1. Test all existing routes that were previously protected
2. Verify they still work with RBAC system

**Expected Results:**
- ✅ All existing routes remain accessible to authorized users
- ✅ No routes broken by RBAC implementation

**Result:** [ ]

---

## 10. Edge Cases

Test edge cases and error conditions.

### Test Case 10.1: Missing User

**Steps:**
1. Clear auth store (simulate missing user)
2. Try to access protected routes

**Expected Results:**
- ✅ Redirects to login
- ✅ No crashes or errors
- ✅ Graceful handling

**Result:** [ ]

---

### Test Case 10.2: Missing Organization

**Steps:**
1. Log in but have no organization
2. Try to access protected routes

**Expected Results:**
- ✅ Redirects to organization setup
- ✅ No crashes or errors
- ✅ Graceful handling

**Result:** [ ]

---

### Test Case 10.3: Invalid Permission String

**Steps:**
1. Check console for any errors related to invalid permissions
2. Verify system handles gracefully

**Expected Results:**
- ✅ No crashes
- ✅ Defaults to denying access
- ✅ Logs error for debugging

**Result:** [ ]

---

## Summary

After completing all test cases, summarize the results:

**Total Test Cases:** 50+

**Passed:** [ ]

**Failed:** [ ]

**Partial:** [ ]

**Issues Found:**
1. 
2. 
3. 

**Notes:**


**Tester Name:** _______________

**Date:** _______________

**Environment:** _______________

**Browser:** _______________

---

## Recommendations

Based on testing results, document any recommendations for:
- Bug fixes
- UX improvements
- Additional features
- Documentation updates

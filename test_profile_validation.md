# Profile Validation Test Plan

## Overview
This document outlines how to test the authentication flow to ensure users with valid Supabase Auth credentials but missing profile entries are properly rejected.

## Changes Made

### 1. Auth Screen (`app/auth.tsx`)
- Added profile verification after successful sign-in
- If no profile exists, the user is immediately signed out
- Error message: "Account not properly configured. Please contact an administrator."

### 2. User Context (`contexts/UserContext.tsx`)
- Enhanced `getProfile()` function to sign out users if profile is not found
- Handles edge cases where profile might be deleted after login
- Signs out on any error fetching profile for security

## Test Scenarios

### Scenario 1: Normal Login (Should Succeed)
1. Use credentials for a user that has both auth and profile entries
2. Expected: User logs in successfully and sees the app

### Scenario 2: Login with Missing Profile (Should Fail)
1. Create a test user in Supabase Auth (via Supabase dashboard)
2. Do NOT create a corresponding profile entry
3. Try to log in with these credentials
4. Expected: 
   - Login attempt appears to succeed initially
   - Profile check fails
   - User is immediately signed out
   - Error message displayed: "Account not properly configured. Please contact an administrator."

### Scenario 3: Profile Deleted After Login (Should Sign Out)
1. Log in with valid credentials
2. While logged in, manually delete the profile from Supabase
3. Refresh the app or trigger a profile refresh
4. Expected:
   - User is automatically signed out
   - Returns to login screen

## How to Test

### Manual Testing via Supabase Dashboard

1. **Create orphaned auth user:**
   ```sql
   -- In Supabase SQL Editor, create a test auth user without profile
   -- Note: You'll need to use the Auth Admin API or dashboard
   ```

2. **Via Dashboard:**
   - Go to Authentication > Users
   - Click "Add User"
   - Create user with email: `test-no-profile@example.com`
   - Set password: `testpassword123`
   - Do NOT create a profile entry

3. **Test Login:**
   - Open the app
   - Switch to "Admin Login" mode
   - Enter: `test-no-profile@example.com` / `testpassword123`
   - Verify error message appears

### Automated Testing (Future)

Consider adding integration tests that:
- Mock Supabase responses
- Test profile validation logic
- Verify sign-out behavior

## Security Benefits

1. **Prevents orphaned sessions**: Users can't access the app with just auth credentials
2. **Data integrity**: Ensures all authenticated users have complete profile data
3. **Graceful degradation**: Handles edge cases where profiles are deleted
4. **Clear error messages**: Users know to contact admin rather than being stuck

## Notes

- The profile check happens on every sign-in
- The UserContext also validates on session restoration
- This prevents users from bypassing the check by staying logged in

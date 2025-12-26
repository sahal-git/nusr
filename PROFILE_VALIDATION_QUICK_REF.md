# Quick Reference: Profile Validation Changes

## What Was Changed?

### ✅ Auth Screen (app/auth.tsx)
**Added:** Profile check after login
**Line:** 85-98
**Impact:** Users without profiles can't log in

### ✅ User Context (contexts/UserContext.tsx)  
**Added:** Auto sign-out if profile missing
**Line:** 63-75
**Impact:** Protects against deleted profiles

## Error Message

Users without profiles will see:
```
"Account not properly configured. Please contact an administrator."
```

## How It Works

```
User Login Attempt
       ↓
Supabase Auth ✓
       ↓
Profile Check → Found? → Allow Access ✓
       ↓
    Not Found
       ↓
Sign Out + Error Message ❌
```

## Quick Test

### Create Test User Without Profile:
1. Go to Supabase Dashboard → Authentication → Users
2. Click "Add User"
3. Email: `test-orphan@example.com`
4. Password: `test123456`
5. **Don't create profile**
6. Try logging in → Should fail ✓

### Expected Behavior:
- ❌ Login rejected
- ❌ Error message shown
- ✓ User stays on login screen

## Files Modified

1. `app/auth.tsx` - Login validation
2. `contexts/UserContext.tsx` - Session validation

## Rollback (If Needed)

If you need to revert:

### Auth Screen:
Remove lines 85-98 (the profile verification block)

### User Context:
Remove lines 63-75 (the else block and catch modifications)

## Common Questions

**Q: Will this affect existing users?**
A: No, only users without profiles are affected.

**Q: What if the database is down?**
A: User is signed out for security (fail-safe).

**Q: Can users create profiles themselves?**
A: No, profiles are created during sign-up or by admins.

**Q: What about resident login?**
A: Same validation applies to both admin and resident logins.

## Related Documentation

- Full details: `docs/auth_profile_validation.md`
- Test plan: `test_profile_validation.md`

# Security Specification — Spiritual Companion

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every user document (`users/{userId}`) and all nested subcollections (`memoryItems`, `conversations`, `messages`, `tarotReadings`, `dreamEntries`, `journalEntries`, `ritualLogs`) are strictly owned by `userId`. No user can read, list, create, update, or delete another user's records.
2. **Master Gate**: Every subcollection operation requires the parent `users/{userId}` document to exist and belong to `request.auth.uid`. For `messages`, the parent `conversations/{conversationId}` must also exist.
3. **Immutable Ownership & Timestamps**: `uid` / `userId` and `createdAt` can never change after creation. `createdAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on update.
4. **Privilege & Plan Integrity**: During registration (`create` on `/users/{userId}`), `plan` must equal `'free'`, and `plan` cannot be self-escalated by client writes (`update` action allowlist excludes `plan`).
5. **Bounded Payloads**: All strings have explicit `.size()` bounds; all arrays (`interests`, `preferredTopics`, `cardSummary`, `symbols`, `tags`) are strictly bounded (`<= 12` items) with element type verification; all document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars).
6. **Verified Identity**: All authenticated reads and writes require `request.auth != null && request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Payloads (Adversarial Checks)
1. **Cross-Tenant Read**: User B attempts `get(/users/userA/journalEntries/entry1)` -> `PERMISSION_DENIED`.
2. **User Directory Enumeration**: Authenticated user attempts `list(/users)` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Profile**: User A creates `/users/userA` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
4. **Self-Assigned Premium Plan**: User A creates `/users/userA` with `plan: "premium_plus"` -> `PERMISSION_DENIED`.
5. **Plan Escalation via Update**: User A updates `/users/userA` attempting to change `plan` to `"premium"` -> `PERMISSION_DENIED`.
6. **Unverified Email Spoofing**: User with `email_verified: false` attempts to write `/users/userA` -> `PERMISSION_DENIED`.
7. **Owner ID Spoofing in Subcollection**: User A creates `/users/userA/tarotReadings/r1` with `userId: "userB"` -> `PERMISSION_DENIED`.
8. **Orphaned Subcollection Write**: User A creates `/users/userA/conversations/c1/messages/m1` when `c1` does not exist -> `PERMISSION_DENIED`.
9. **ID Poisoning**: User A writes `/users/userA/journalEntries/` with a 300-character invalid document ID -> `PERMISSION_DENIED`.
10. **Array Overflow Attack**: User A writes `tags` array with 25 elements into `/users/userA/journalEntries/e1` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: User A creates `/users/userA/dreamEntries/d1` with a backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
12. **Immutable Field Tampering**: User A updates `/users/userA/journalEntries/e1` and modifies `createdAt` or `userId` -> `PERMISSION_DENIED`.

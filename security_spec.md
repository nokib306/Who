# Firestore Security Rules Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` belongs strictly to the authenticated user whose `request.auth.uid == userId`, and `request.auth.token.email_verified == true`.
2. Users cannot self-assign admin privileges (`/admins/{userId}` is never client-writable) and cannot mutate protected `registrationStatus` or `accountStatus` fields once created except via an administrator.
3. Unauthenticated reads/writes and blanket collection `list` queries are denied globally.

## 2. Adversarial Payloads Covered
1. Unauthenticated `get` / `create` on `/users/uid1` -> DENIED.
2. Unverified email token (`email_verified: false`) -> DENIED.
3. Cross-user read `/users/uid2` while signed in as `uid1` -> DENIED.
4. Blanket list query on `/users` -> DENIED for non-admins.
5. Shadow field injection (`isAdmin: true`, `role: "admin"`) on create -> DENIED by `hasOnly(...)`.
6. Owner UID spoofing (`uid: "other_uid"`) -> DENIED by `data.uid == request.auth.uid`.
7. Oversized `displayName` (>160 chars) or invalid `userCode` regex -> DENIED.
8. Invalid `registrationStatus` enum -> DENIED.
9. Client write to `/admins/{uid}` -> DENIED (`allow write: if false`).
10. Client `update` changing `uid` or `registrationStatus` -> DENIED by `affectedKeys().hasOnly(...)` + immutability check.
11. Client-forged timestamp (`updatedAt != request.time`) -> DENIED.
12. Path ID poisoning (`/users/..invalid..`) -> DENIED by `isValidId(userId)`.

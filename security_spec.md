# Krishi Mitra — Security Specification & Threat Model (Phase 0)

## Data Invariants
1. **Owner-Only PII Isolation (`/users/{userId}`)**: A farmer profile document contains PII (`email`, `phone`, `villageOrUnion`) and may only be read, created, updated, or deleted by `request.auth.uid == userId` with a verified Google email (`email_verified == true`). Listing `/users` is globally denied (`allow list: if false`).
2. **Master Gate Relational Integrity (`/users/{userId}/diagnoses/*` & `/users/{userId}/yieldPredictions/*`)**: Child scan and yield prediction documents require an existing parent `/users/{userId}` document (`exists(...)`), must enforce `userId == request.auth.uid`, and reject cross-user reads or writes.
3. **Immutable Ownership & Temporal Integrity**: `uid`, `userId`, `reporterId`, `id`, and `createdAt` must be immutable on updates, and `createdAt`/`updatedAt` timestamps must match `request.time`.
4. **No Heavy Binary Blobs in Firestore**: Base64 images stay in local IndexedDB; synced Firestore fields enforce strict length caps (`<= 1200` chars) and bounded arrays (`<= 8` to `<= 120` items).
5. **Non-PII Community Pest Radar (`/pestSightings/{sightingId}`)**: Regional pest sightings are restricted to signed-in users (`visibility == 'regional'`), require verified author ownership (`reporterId == request.auth.uid`), and forbid updates (`allow update: if false`).

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Cross-Tenant Profile Read**: Authenticated user `uid-B` attempts `get(/users/uid-A)`.
2. **User Directory Enumeration**: Authenticated user attempts `list(/users)`.
3. **Ghost / Shadow Field Injection**: Authenticated user `uid-A` attempts to create `/users/uid-A` with extra field `isAdmin: true`.
4. **Unverified Email Spoofing**: Authenticated user with `email_verified: false` attempts to write `/users/uid-A`.
5. **UID Hijack on Subcollection Create**: User `uid-B` attempts to write `/users/uid-A/diagnoses/diag_1` with `userId: 'uid-A'`.
6. **Malicious Oversized Document ID (ID Poisoning)**: User writes `/users/uid-A/diagnoses/${'x'.repeat(200)}`.
7. **Unbounded Array / DoW Payload**: User creates `/users/uid-A` with `bookmarkedTipIds` containing 45 entries (exceeds `<= 40`).
8. **Invalid Enum Injection**: User writes `farmUnit: 'square_km'` or `severity: 'apocalypse'`.
9. **Client Timestamp Tampering**: User submits `createdAt: new Date('2020-01-01')` instead of `request.time`.
10. **Immutable `uid` / `createdAt` Mutated on Update**: User attempts `update(/users/uid-A)` altering `createdAt` or `uid`.
11. **Oversized Base64 Payload in `rootCause`**: User writes 50KB base64 blob into `/users/uid-A/diagnoses/d1.rootCause` (exceeds `<= 1000`).
12. **PII / Identity Spoof in Community Pest Radar**: User `uid-B` creates `/pestSightings/p1` claiming `reporterId: 'uid-A'` or updates someone else's sighting.

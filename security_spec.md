# Security Specification — AeroPulse Firestore Rules

## Data Invariants

1. **Owner Isolation**: Every document under `/users/{userId}` and its subcollections (`events`, `savedSpots`, `notes`) requires `request.auth.uid == userId` and `data.ownerId == request.auth.uid`.
2. **Verified Identity on Writes**: All `create` and `update` operations require `request.auth.token.email_verified == true`.
3. **Strict Keys & No Shadow Fields**: Every write validates `hasAll` and `hasOnly` on `request.resource.data` and `affectedKeys().hasOnly(...)` on every `update`.
4. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` can never be changed on `update`; server timestamps must equal `request.time`.
5. **Bounded Strings & Safe IDs**: Document IDs must match `^[a-zA-Z0-9_\-]+$` (1–128 chars). Every string enforces explicit `.size()` bounds.

## Dirty Dozen Adversarial Payloads

1. Unauthenticated read of `/users/alice/events/evt-1` → DENIED (`isOwner` fails).
2. Cross-user read of `/users/alice/notes/n-1` by `bob` → DENIED (`isOwner` fails).
3. Unverified user (`email_verified: false`) creating `/users/alice/events/evt-1` → DENIED (`isVerified` fails).
4. Identity spoofing: `bob` writing `ownerId: "alice"` under `/users/bob/notes/n-1` → DENIED (`data.ownerId == request.auth.uid` fails).
5. Shadow field injection: `alice` creating `/users/alice` with extra `isAdmin: true` → DENIED (`hasOnly` fails).
6. Timestamp tampering: `alice` creating `/users/alice/notes/n-1` with client-provided `createdAt` != `request.time` → DENIED.
7. Immutable field mutation: `alice` updating `createdAt` or `ownerId` on `/users/alice/events/evt-1` → DENIED.
8. Oversized ID poisoning: writing `/users/alice/notes/<130-char-id>` → DENIED (`isValidId` fails).
9. Oversized payload poisoning: writing `title` of 500 characters or `body` of 5000 characters on a note → DENIED.
10. Invalid enum value: writing `cityId: "unknown"` or `tempUnit: "K"` → DENIED.
11. Unbounded list query without `ownerId` scope → DENIED (`allow list` requires `resource.data.ownerId == request.auth.uid`).
12. Unauthorized update to `savedSpots` bookmark document → DENIED (`allow update: if false`).

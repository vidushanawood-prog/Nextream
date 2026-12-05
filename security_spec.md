# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants

1. **Default-Deny Global Posture**: All paths not explicitly matched under `/users/{userId}/watchlist/{itemId}` are denied.
2. **Strict Ownership Isolation**: A user can only read (`get`, `list`), create, update, or delete watchlist items under their own `/users/{userId}/watchlist/{itemId}` path where `request.auth.uid == userId` and `resource.data.userId == request.auth.uid`.
3. **Strict Key & Schema Enforcement**: `WatchlistItem` documents must contain exact required keys (`userId`, `mediaId`, `title`, `mediaType`, `imdbId`, `tmdbId`, `addedAt`) with bounded string lengths, regex validation on IDs, and server timestamp validation (`addedAt == request.time`).
4. **Immutable Ownership & Timestamps**: On update, `userId`, `mediaId`, and `addedAt` cannot be mutated.

## 2. The "Dirty Dozen" Payloads

1. **Unauthenticated Write**: `auth = null`, creating `/users/user_1/watchlist/item_1`. Expected: `PERMISSION_DENIED`.
2. **Cross-User Spoofed Path Create**: `auth.uid = "attacker"`, creating `/users/victim/watchlist/item_1` with `userId: "victim"`. Expected: `PERMISSION_DENIED`.
3. **Payload UID Mismatch**: `auth.uid = "attacker"`, creating `/users/attacker/watchlist/item_1` with `userId: "victim"`. Expected: `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Including `"isAdmin": true` in a `WatchlistItem` create payload. Expected: `PERMISSION_DENIED`.
5. **Title Resource Exhaustion (1MB String)**: Setting `title` to a 300-character string (> `maxLength: 200`). Expected: `PERMISSION_DENIED`.
6. **Invalid MediaType Enum**: Setting `mediaType: "podcast"` instead of `"movie"` or `"series"`. Expected: `PERMISSION_DENIED`.
7. **Forged Client Timestamp**: Setting `addedAt` to a past timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
8. **Poisoned Document ID**: Creating `/users/user_1/watchlist/bad$id!with*spaces`. Expected: `PERMISSION_DENIED`.
9. **Unverified Email Write**: Attempting to create a watchlist item when `request.auth.token.email_verified == false`. Expected: `PERMISSION_DENIED`.
10. **Cross-User List Scraping**: `auth.uid = "attacker"` running a `list` query on `/users/victim/watchlist`. Expected: `PERMISSION_DENIED`.
11. **Mutating Immutable `addedAt` on Update**: Updating `title` while also changing `addedAt`. Expected: `PERMISSION_DENIED`.
12. **Value Poisoning on Update**: Updating `title` to an integer `12345` instead of a bounded string. Expected: `PERMISSION_DENIED`.

# SecretMediaSchool Security Specification (Phase 0)

## 1. Data Invariants
1. **Default Deny**: Any path not explicitly matched is denied for both read and write.
2. **RBAC Source of Truth**: Roles (`direktor`, `oqituvchi`) live strictly in `/users/{uid}` and are queried via `get()`/`exists()` inside rules. Client claims or UI state are never trusted.
3. **PII Isolation**: `/users/{uid}` contains `login` and `email` and is readable only by the owning staff member (`uid == request.auth.uid`) or a verified `direktor`. Public views use denormalized `authorName` / `teacherName` stored in public collections.
4. **Role Escalation Guard**: No user can modify their own `role`. Only `direktor` can create/update/delete teacher accounts. The initial director bootstrap requires `request.auth.token.email == 'direktor_login@secretmediaschool.local'` and absence of an existing profile document.
5. **Independent Class Scoping**: Teachers with `assignedClassId` can modify `students`, `attendance`, and `scheduleSlots` only for their own `assignedClassId`. Only `direktor` can modify across all classes, manage `/classes`, `/subjects`, and `/settings`.
6. **Announcement Ownership**: Only `direktor` and `oqituvchi` can create announcements with `authorId == request.auth.uid`. An `oqituvchi` can update/delete only their own announcements; `direktor` can update/delete all.
7. **Referential Integrity & Strict Timestamps**: Grades, comments, homework, attendance, and scheduleSlots verify referenced `classId` (and `studentId`/`subjectId` where applicable) exist on creation. `createdAt` equals `request.time` on create and stays immutable on update; `updatedAt` equals `request.time`.
8. **Payload & ID Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` and length `<= 128`. Every string field enforces strict `.size()` bounds and arrays enforce bounded `.size()` checks.

## 2. The "Dirty Dozen" Malicious Payloads
1. **Self-Promotion**: Teacher updates `/users/{teacherUid}` with `{ "role": "direktor" }` -> DENIED.
2. **Shadow Field Injection**: Create announcement with extra `{ "isPinned": true, "verified": true }` -> DENIED (`hasOnly`).
3. **Cross-Class Schedule Tampering**: Teacher assigned to `4-A` writes `/scheduleSlots/4-d_dushanba_1` with `{ "classId": "4-d", ... }` -> DENIED.
4. **Other Teacher Announcement Deletion**: Teacher A deletes Teacher B's announcement -> DENIED.
5. **Public User Scraping**: Unauthenticated client lists `/users` -> DENIED.
6. **Spoofed Author UID**: Teacher creates grade with `authorId: "other-teacher-uid"` -> DENIED.
7. **Invalid Grade Range**: Create grade with `value: 99` or `value: "5"` -> DENIED.
8. **Client-Forged Timestamp**: Create announcement with `createdAt: "2020-01-01T00:00:00Z"` -> DENIED (`!= request.time`).
9. **Oversized ID Poisoning**: Create student with document ID length 1,500 chars -> DENIED (`isValidId`).
10. **Orphaned Student Record**: Create student referencing non-existent `classId: "ghost-class"` -> DENIED (`exists`).
11. **Unauthenticated Write**: Anonymous visitor writes `/grades/fake1` -> DENIED.
12. **Teacher Editing Global Menu**: Teacher updates `/settings/menu` -> DENIED (Director only).

## 3. Verification Note
The project uses client-side Firebase rules linted via `@firebase/eslint-plugin-security-rules`. Rules should be deployed and reviewed via `firestore.rules` and `storage.rules` before broad public launch.

# Kredo Security Specification (Phase 0 — Payload-First TDD)

## 1. Data Invariants
1. **Creator Ownership**: A `/kits/{kitId}` document can only be created when `kitId == request.auth.uid`, `ownerUid == request.auth.uid`, and `request.auth.token.email_verified == true`.
2. **Public Visibility Gate**: Non-owners can only `get` or `list` `/kits/{kitId}` documents where `resource.data.publishPublicKit == true`. Unpublished kits are strictly private to `ownerUid`.
3. **PII Isolation on Inquiries**: `/kits/{kitId}/inquiries/{inquiryId}` contains brand `contactEmail`. Only the parent kit owner (`get(/databases/$(database)/documents/kits/$(kitId)).data.ownerUid == request.auth.uid`) may `get`, `list`, `update`, or `delete` inquiries.
4. **Parent Existence & Published Check**: Brand inquiries can only be created under an existing, published `/kits/{kitId}` document, with `status == 'new'`, `senderUid == request.auth.uid`, and `kitId == kitId`.
5. **Immutable Audit Fields & Server Timestamps**: `ownerUid`, `senderUid`, `kitId`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
6. **Terminal State Locking**: Once an inquiry reaches `status == 'declined'`, no further updates are permitted.
7. **Volumetric & Key Guarding**: All strings have explicit `.size()` bounds, all arrays have bounded sizes, and every create/update enforces strict key allowlists (`hasOnly` / `affectedKeys().hasOnly`).

## 2. The Dirty Dozen Malicious Payloads (All Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Kit Create**: Authenticated user `uid_attacker` attempts to create `/kits/uid_victim` with `ownerUid: "uid_victim"`.
2. **Shadow Field Injection on Kit Create**: Creator adds ghost field `isAdmin: true` or `verifiedTier: "gold"` to `/kits/{uid}`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create or update `/kits/{uid}`.
4. **Private Kit Scraping**: Unauthenticated user or non-owner runs `get` or `list` targeting a kit with `publishPublicKit: false`.
5. **Immutable Field Tampering**: Kit owner tries to change `ownerUid` or `createdAt` on update.
6. **Client Timestamp Forgery**: Creator submits `updatedAt` set to a past client timestamp instead of `request.time`.
7. **ID Poisoning**: Attacker writes to `/kits/../../../evil$id` or a 200-character document ID.
8. **Array Resource Exhaustion**: Creator submits 50 niches or 25 packages exceeding bounded array limits (`niches.size() <= 6`, `packages.size() <= 10`).
9. **Inquiry PII Read Leak**: Signed-in non-owner (or sender) attempts to `get` or `list` `/kits/{kitId}/inquiries`.
10. **Orphaned / Unpublished Inquiry**: Brand submits an inquiry to a non-existent or unpublished `kitId`.
11. **Inquiry State Shortcutting on Create**: Brand submits a new inquiry with `status: "accepted"` instead of `"new"`.
12. **Terminal State Bypass on Inquiry Update**: Owner attempts to mutate a `declined` inquiry or alter `budgetInr` / `brandName` during status update.

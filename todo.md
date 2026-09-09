# TODO

1. XSS on the photoURL in access_requests documents, actor can create documents with public firebase key to make authed admin render malicious svg payloads that execute code on render. possible privilege escalation.

2. user-error prone privilege escalation attack on access_request by crafting request with email belonging to the target user. faulty admin can mistakingly alter a user's depertment. low severity (admin and team leader are considered trusted and not huge problem of changing department) 

3. privilege escalation in users collection write rule. any software or team leader can alter colleague's status without any approval trail.

4. access_request document ID collision using predicted Date.now(). attacker can predict submission time of a request and combine with vulnerability 1. to achieve admin access through RCE

5. GanttEvent.color has many issues. event.color is written verbatim, exposed to CSS based ip tracking and data exfiltration. high severity due to multi-tenant nature of the app. on the flip-side, visual-glitching caused by later uses of this field can signal other users to notify admin of misuse.

6. high severity privilege escalation. any approved user can take advantage of an in-browser unsecure `canAccess` check to approve any access_request through `approveAccessRequest()` with an arbitrary department. this is a critical issue that can be exploited by any user to gain admin access.

7. `gantt-recurrence.tsx` line 227: `parseInt` on the caller-controlled `INTERVAL` field in a raw RRULE string has no upper-bound check. A value like `INTERVAL=999999999` makes `addDays(cursor, 999999999)` return an Invalid Date (`NaN`). All subsequent loop-exit comparisons involving NaN silently evaluate to `false`, so the expansion loop runs 1000 times (MAX_OCCURRENCES) producing zero occurrences. The event silently vanishes. CWE-190 (Integer Overflow / Wraparound).

8. `gantt-recurrence.tsx` line 265: if `event.end < event.start`, fast-forward skip computation causes the cursor to jump to invisible range. event silently produces no occurrences.

9. `telemetryUrl` does not sanitize user input. if `javascript:` it can lead to XSS vulnerability. **it is rendered in the UI** also review firestore rules to ensure that only team can write.

10. `repo.url` does not sanitize user input. if `javascript:` it can lead to XSS vulnerability. also review firestore rules to ensure that only team can write. only clicking the link executes a payload, but it is still a vulnerability.

11. any user can call `addTask` / `deleteTask` / `setTaskCompleted` on any task for any department from the console.

12. attribute spoofing in sponsor notes. `addSponsorNote()` writes a client-controlled `by` field to the sponsor's notes array. 

13. attribute spoofing in tasks. `addTask()` writes a client-controlled `createdBy` field to the tasks array. 

14. unguarded inputs on form inputs can produce `Infinite` values in the database. `cost_eur_total: Infinity`

15. three links with possible XSS: 
    - `asset.url` (asset details)
    - `repo.url` (repo details)
    - `r.link`

# Ask Leaders

1. Can any team member view details about the sponsors:
   - money
   - contributions
   - pending / outreach candidates
   - only team leader or certain roles? for every of above
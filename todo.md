# TODO

3. privilege escalation in users collection write rule. any software or team leader can alter colleague's status without any approval trail. (implement hierarchy and action logs) — left open, revisit later.

~~5. GanttEvent.color CSS injection~~ — FIXED. Added `sanitizeGanttColor()` (gantt-types.tsx), an allow-list for `var()`/hex/rgb()/hsl() forms, applied at every `--gantt-event-color` / inline-style injection site in gantt-bar.tsx, gantt-dnd.tsx, gantt-view.tsx.

~~6. access_request approval privilege escalation via unsecure `canAccess`~~ — already mitigated: `users` create/update and `access_requests` read/update/delete already require `hasAllAccess(userDepartment())` in firestore.rules, so a non-admin's `approveAccessRequest()` call is rejected server-side regardless of the client-side check. See the wiki's Security-Reviews page (CWE-639 entry) for the fuller reasoning; `canAccess` remains a UI convenience only, not a security boundary.

~~7. gantt-recurrence.tsx INTERVAL/COUNT overflow~~ — FIXED. `INTERVAL`/`COUNT` are now capped (MAX_RECURRENCE_INTERVAL / MAX_RECURRENCE_COUNT), throwing `GanttRecurrenceError` past the cap, plus defensive `NaN` cursor checks in both the fast-forward and main expansion loops so an out-of-range date stops expansion instead of silently looping to zero occurrences.

~~8. gantt-recurrence.tsx event.end < event.start~~ — FIXED. `expandRecurrence` now throws `GanttRecurrenceError` up front when `event.end <= event.start`, before the fast-forward math can misfire.

~~9. telemetryUrl XSS~~ — FIXED. New `safeHref()` (src/lib/url.ts) blocks non-http(s) schemes (normalizing tab/newline/control-char obfuscation first) while still allowing relative paths; applied at every telemetryUrl render site. Firestore rules already require `isTeamMember()` to write test_runs — no rules change needed.

~~10. repo.url XSS~~ — FIXED. Same `safeHref()` applied in SoftwarePage.tsx. `repos` writes already required `deptWritesSoftware()` — no rules change needed.

11. any user can call `addTask` / `deleteTask` / `setTaskCompleted` on any task for any department from the console. — accepted risk, see the wiki's Security-Reviews page (CWE-862 entry); intentionally not scoping task writes by department. Not fixing.

~~12. attribute spoofing in sponsor notes~~ — FIXED. firestore.rules now requires a new note's `by` to equal the caller's own `users/{email}.username` (via a new `callerUsername()` / `notesAuthoredByCaller()` rule helper) on both sponsor creation and note append; plain field edits and note deletes are unaffected.

~~13. attribute spoofing in tasks~~ — FIXED. firestore.rules now requires `createdBy == callerUsername()` on task create, and forbids changing `createdBy` on update.

~~14. Infinity in numeric fields~~ — FIXED. `parts.ts` and `events.ts` now use a `Number.isFinite` guard (matching the pattern already correct in sponsors.ts/testRuns.ts) instead of `Number(x) || 0`, which let `Infinity` through unguarded.

~~15. asset.url / repo.url / r.link XSS~~ — FIXED. Same `safeHref()` applied in MediaPage.tsx and ContentPage.tsx.

# Ask Leaders

1. Can any team member view details about the sponsors:
   - money
   - contributions
   - pending / outreach candidates
   - only team leader or certain roles? for every of above

# future plans

manufacturing plan
agenda publica para todos os membros e outra para privado
criar evento: publico, privado, per department
pagina para membros - "roles tipo discord"
received no roster de sponsors nao preciso
+ responsavel que comunica
+ uiltimo post insta por empresa
+ mesmo para linkedin
verificar notes
sorting options para o sponsor roster. todos as columns
+ date of contact para outreach
ver exemplo 2nda tabela do sponsors list excel
contactos das empresas 
+ regiao/
+ categorias/
opcional
taxa de sucesso. sent, quantos back, quantos ignored.
github status tiles para emails tb
pag para notas de qualquer tipo
pagina para ver tarefas todas
selecionar membros nas tarefas
teamleader poder editar tabela de membros
descricao de cada pagina debaixo do titulo
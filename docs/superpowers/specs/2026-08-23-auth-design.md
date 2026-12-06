# Google Authentication — Design Spec

Date: 2026-08-23

## Goal

Add Google OAuth sign-in to the Meganinho dashboard so the app is fully gated behind authentication, with department-scoped write permissions and a self-service path for rejected accounts to request access.

## Auth scope

- **Whole app is gated.** No dashboard content renders until a user is signed in and authorized.
- Reads require any signed-in, authorized user.
- Writes are department-scoped (see Permission model).
- Every authorized user has a `username` and `department` stored in Firestore, used as the reporter identity in reporting widgets (no manual name entry).

## Data model

### `users` collection (Firestore, console-managed)

One doc per member, keyed by `uid` (or email):

```
users/{id}        // doc id is free-form; lookup is by the `email` field
  email: string   // must match the Google account email exactly (lowercase)
  username: string
  department: 'dynamics' | 'cha6aero' | 'powtelec' | 'software' | 'marketing' | 'management'
```

The app looks a user up by querying `where('email', '==', <signed-in email>)`, not by doc id — so admins can key docs by whatever they like and match on the email from the access request.

### `access_requests` collection (Firestore, auto-created)

Written when a signed-in Google account has no `users` doc:

```
access_requests/{autoId}
  code: string       // random 6-digit
  email: string
  uid: string        // Firebase auth uid, captured for reference
  createdAt: Timestamp
```

### Existing collections

`system_status`, `software_status`, `scratchpads`, `parts` — unchanged in shape.

## Permission model

| department | can write systems |
| ---------- | ----------------- |
| dynamics   | SU, ST, BR, WT    |
| cha6aero   | FR, MS            |
| powtelec   | ET, LV, DT        |
| software   | **all** (global)  |
| marketing  | — (read-only)     |
| management | — (read-only)     |

- **System reports** (`system_status`): Software writes all; others write only their owned codes.
- **Software reports** (`software_status`): Software accounts only.
- **Scratchpad** (`scratchpads`): writable by any authorized user on any page.
- **Reads**: any authorized user reads everything.
- **Marketing / Management**: read-only for system reporting; get read-only department pages with an editable scratchpad.

## Auth flow

1. App loads → `onAuthStateChanged` → `loading` (spinner).
2. **Signed out** → login screen with "Continue with Google" (`signInWithPopup`).
3. **Signed in** → read `users/{uid}`:
   - Found → load `username` + `department`, render dashboard.
   - Not found → **rejected flow**:
     - Generate a random 6-digit code.
     - Write `access_requests` `{ code, email, createdAt }`.
     - Show: "Your account isn't authorized. Contact an admin and give them this code: **123456**".
     - Admin finds the code in the `access_requests` collection, sees the email, adds them to `users`.

## UI

- **AuthGate** component wraps the app: loading / login / not-authorized / children.
- **Login screen**: centered panel, "Continue with Google" button.
- **Sidebar footer**: user chip — avatar, `username`, department badge, sign-out button.
- **Reporting widgets** (`SystemCompletionCard`, `SoftwareReportsCard`): remove manual reporter field; set `reportedBy` from the signed-in `username`.
- **Read-only department pages** for Marketing and Management: header, overview, editable scratchpad, no system reporting.

## Firestore security rules

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() { return request.auth != null; }
    function dept() { return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.department; }
    function softwareWritesSystem(code) {
      return dept() == 'software';
    }
    function deptWritesSystem(code) {
      return dept() == 'software'
        || (dept() == 'dynamics' && code in ['SU','ST','BR','WT'])
        || (dept() == 'cha6aero' && code in ['FR','MS'])
        || (dept() == 'powtelec' && code in ['ET','LV','DT']);
    }

    match /parts/{id}          { allow read: if isSignedIn(); }
    match /system_status/{code} { allow read: if isSignedIn(); allow write: if isSignedIn() && deptWritesSystem(code); }
    match /software_status/{code} { allow read: if isSignedIn(); allow write: if isSignedIn() && softwareWritesSystem(code); }
    match /scratchpads/{page}  { allow read: if isSignedIn(); allow write: if isSignedIn(); }
    match /users/{id}          { allow read: if isSignedIn(); allow write: if false; }
    match /access_requests/{id} { allow read: if isSignedIn(); allow create: if isSignedIn(); }
  }
}
```

Note: rules are applied in the Firebase console by the user. The app code enforces the same permissions for good UX; rules are the source of truth.

## Firestore console setup (user does once)

- Enable Google sign-in in Authentication → Sign-in method.
- Add authorized domains (`localhost`, Vercel domain).
- Seed the first Software admin into `users` (to bootstrap).
- Apply the security rules above.

## Out of scope (noted for later)

- In-app admin UI to approve `access_requests` (admins use the Firestore console).
- Vercel log forwarding for rejections (would need a serverless function).

## Verification

- Build + lint clean.
- Manual: signed out → login wall → Google sign-in → dashboard → sign out.
- Rejected flow with a throwaway account → 6-digit code shown, `access_requests` doc created.
- Dynamics account cannot edit PowT systems; Software can edit everything; Marketing views but cannot edit.

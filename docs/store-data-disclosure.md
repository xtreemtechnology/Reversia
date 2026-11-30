# Reversia — Store Data Disclosure

For the owner to review before the store listings are filled in (fix
brief 0.4.5). Everything below was verified against the code on
2026-11-30 (branch `feature/brief-0-4-privacy`). Keep the App Store
privacy labels and the Play Data safety answers in sync with this file
— if the app starts collecting something new, update this file first.

## Summary

- The app collects health data the user types or logs, account details,
  meal photos, and voice recordings — all linked to the user's account,
  used only for the app's own features, and **not** used for tracking
  or advertising. There is no ads SDK and no advertising identifier.
- AI features (voice transcription, meal-photo analysis, insights, Guide
  chat) send data to Google (Gemini) or OpenAI **only after the user
  agrees** in the app (see `src/utils/aiConsent.js`). Without consent the
  app uses manual/local-only paths and never calls the backend.
- All server data lives in Firebase project `reversia-v1` (Firestore,
  Storage, Auth; Cloud Functions in `us-central1` when deployed).

## Data collected, where it lives, and why

| Data | Where | Purpose |
| --- | --- | --- |
| Name, email, phone, date of birth, location (typed text, not GPS), gender, age, weight, height, target weight | `users/{uid}` in Firestore | Account + profile, app functionality |
| Diabetes type, HbA1c, fasting blood sugar, target glucose, medication status, activity level, sleep hours/quality, dietary restrictions, typical staples, sweet-drink frequency, goals, journey, health fears | `users/{uid}` in Firestore | Health features, app functionality |
| Emergency contact name + phone | `users/{uid}` in Firestore | One-tap call on a dangerously low reading |
| AI consent (`aiConsentAt`, `aiConsentVersion`) | `users/{uid}` in Firestore | Proof of consent, app functionality |
| Glucose readings (value, unit, context), meals, water/hydration, sleep, body check-ins (mood, symptoms, energy), movement, medication taken | `users/{uid}/logs` in Firestore | Health tracking, app functionality |
| Meal photos, profile avatar | Storage `users/{uid}/meal-photos/`, `users/{uid}/avatars/` | Meal analysis + avatar, app functionality |
| Voice recordings | Sent to the transcription function; **not** stored in Firebase (the recording file lives in the phone's temporary storage until the OS clears it) | Transcription, app functionality |
| Analytics events (e.g. screen use, `ai_guide_asked`) | `users/{uid}/events` in Firestore | Product analytics. **Note:** `ai_guide_asked` currently stores the user's full question text — free-text health content in analytics is a known gap (brief Phase 2, item 2) |
| Reminder records | `users/{uid}/notifications` in Firestore | Reminders, app functionality |
| Per-function daily AI usage counts | `aiUsage/{uid}` in Firestore | Rate limiting, app functionality |
| Theme, onboarding state, offline log queue, notification prefs, experiment progress/discoveries, shopping/meal/water IDs, goals | AsyncStorage / SecureStore **on the device only** | App functionality; never sent anywhere |

## Data sent to third parties (AI)

Only with the user's explicit consent, and only the piece that feature
needs:

| Feature | Sent to | What is sent |
| --- | --- | --- |
| Voice transcription | Google Gemini (`gemini-4-hydrogen`) | The voice recording |
| Meal-photo analysis | Google Gemini (`gemini-4-hydrogen`) | The meal photo |
| Health insights | Google Gemini (`gemini-4-hydrogen`) | A 30-day summary: meal counts/names, glucose averages, mood/symptom counts, hydration days, sleep averages |
| Guide chat | OpenAI (`gpt-4o-mini`) | The user's question |

Provider keys live in Secret Manager on the server, never in the app.
**Owner review point:** the Gemini API free tier's terms allow Google
to use prompts to improve its products. If that is not acceptable,
move the Gemini calls to a paid tier or remove the free-tier use before
launch.

## Data NOT collected

- Precise location (no GPS; the profile "location" is text the user
  types). No `expo-location` in the app.
- Contacts, call history, SMS, or files outside the app.
- Advertising ID / IDFA. No ads SDK.
- Push tokens. Notifications are scheduled locally on the device;
  there is no push-token registration in the code.
- No tracking across other apps or websites (`NSPrivacyTracking` is
  `false`; no tracking domains).

## Device permissions (asked only when the feature is used)

- Camera — snap meal photos. Microphone — record voice logs. Photo
  library — choose meal photos. Notifications — reminders.
- These are permission prompts, not data collection: declining keeps
  the rest of the app working.

## iOS privacy manifest

`app.json` → `expo.ios.privacyManifests` generates
`PrivacyInfo.xcprivacy` at prebuild. It declares:

- `NSPrivacyTracking: false`, no tracking domains.
- Collected data types: Health, Name, Email Address, Phone Number,
  Photos or Videos, Audio Data, User ID (all linked, app functionality,
  not tracking); Usage Data (linked, analytics).
- Required-reason APIs, copied from the manifests shipped by the
  dependencies (`node_modules/*/ios/PrivacyInfo.xcprivacy`):
  - UserDefaults — `CA92.1`
  - File timestamp — `C617.1`, `0A2A.1`, `3B52.1`
  - Disk space — `E174.1`, `85F4.1`
  - System boot time — `35F9.1`

Apple emails the owner within minutes of a TestFlight/App Store
submission if any required reason is missing — treat that email as the
final check, not this file.

## Retention and deletion

- Data is kept until the user deletes their account. Profile →
  "Delete Account" re-authenticates, then a Cloud Function deletes
  `users/{uid}` and all subcollections, the `aiUsage` counters, and
  every Storage file under `users/{uid}/`; the client then deletes the
  Auth user and wipes AsyncStorage + SecureStore on the device.
- There is no automatic expiry (TTL) on logs or events yet — that is
  brief Phase 2, item 2.
- Deleting the app from the phone does **not** delete the server data;
  only Delete Account does.

## User controls in the app

- Export Health Report (Profile → Export Health Report): glucose,
  meals, hydration, sleep, body check-ins, movement, medication, and
  profile. **Not** in the report: analytics events, reminder records,
  AI usage counters, meal photos, and local-only experiment data.
- Delete Account (Profile, below Sign Out).
- AI consent: asked before the first AI use; "Not now" keeps the
  manual/local path. There is no in-app switch to withdraw consent
  afterwards yet — the user can ask again by using an AI feature (the
  prompt reappears on the next launch) or delete their account.
- Privacy Policy / Terms of Use links (Profile, sign-up screen) open
  the owner-published documents. **Owner decision, still open:** the
  policy/terms text and URLs are not written yet — the links show
  "coming soon" until `src/config/legal.js` is filled in.

## Play Data safety / App Store label checklist for the owner

- Health data: collected, linked to the user, required for the app to
  work, not shared with third parties except the AI processors above
  (with consent) and Firebase (hosting).
- Photos, audio, contact info, user ID, usage data: as in the table
  above.
- Data is encrypted in transit (HTTPS / Firebase SDKs) and at rest
  (Firebase defaults). Data is not sold. Users can request deletion
  in-app (Delete Account).

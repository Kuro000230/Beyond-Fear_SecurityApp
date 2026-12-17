# Beyond Fear: implementation plan

- **Status:** approved on 17 December 2026. Steps 1 to 8 are built, tried on real phones after
  step 7, and Neon is connected.
- **Hackathon:** Innovative Digital Solutions to Empower Women
- **Deadline:** 18 December 2026, 10:00 AM. **Our target: submit by 9:30 AM.**
- **Written:** 17 December 2026, 6:45 PM (about 15 hours left)

## 1. Objective

Build a working phone app that helps women get help quickly, share a journey with
people they trust, warn each other about unsafe places, and leave an uncomfortable
situation with a fake call.

**The demo must show:** sign up, add a trusted contact, send an SOS that appears on the
contact's phone, share a live journey, report an unsafe place, and take a fake call.

## 2. What I found in the project

| Item | State |
|---|---|
| App | Empty Expo 58 starter in `beyond-fear-app/`. It builds for Android |
| Server and database | None yet |
| Design | Received and approved on 17 December at 8:20 PM. See section 9 |
| Project rules | `AGENTS.md` says to use Expo Router, with screens in `src/app/` |

## 3. Where the brief needs a decision

Some items can't work as written in the time available. I recommend the third column.

| Brief | Problem | Recommendation |
|---|---|---|
| Location every 30 seconds | Expo Go can't track in the background | Share while the app is open, and say so in the app. The screen stays on during a journey |
| Expo TaskManager | Not available in Expo Go on Android | Leave it out until after the hackathon |
| Notify trusted contacts | Push notifications don't work in Expo Go on Android | (1) An alert inside the contact's app, checked every 5 seconds. (2) A ready-written SMS with a map link, which the user sends herself |
| Alert status | Android never reports whether an SMS was sent | Show "SMS opened", never "SMS sent". Show "Seen" when a contact opens the alert in the app |
| Fake call | Can't appear over a locked phone like a real call | Full-screen call while the app is open. If she leaves the app, a normal notification from "Mom" opens it |
| Custom ringtone | Choosing your own file takes extra time | One built-in ringtone, made by us, so there are no copyright problems |
| Moderation | A full admin screen takes too long | Users can flag a report. It is hidden automatically after 3 different users flag it |
| Fake call is priority 7 | It is quick, and needs no server or internet | Build it right after SOS, so the demo always has it |

## 4. Technical approach

```
 Phone (Expo Go)                PC (demo)              Cloud
 ---------------                ---------              -----
 React Native app  -- REST -->  Express + Prisma  -->  Neon PostgreSQL
 Zustand: screen state          checks every request
 TanStack Query: server data
 Secure Store: sign-in key
```

**Options compared**

| Decision | Chosen | Other option | Why |
|---|---|---|---|
| Where the server runs | Your PC, on the same Wi-Fi | Online hosting | Fastest and free. Can move online later without changing the code |
| Sign-in | Random key, stored scrambled in the database | JWT | Logging out really works, and there is no extra package or secret |
| Live updates | Ask the server every 5 to 10 seconds | WebSockets | Much simpler, and fast enough for a demo |
| Linking a contact's account | One-time invite code | Matching phone numbers | **Safety:** phone numbers aren't verified, so anyone could sign up with her mother's number and receive her location |
| Map | `react-native-maps` | Web map | Works in Expo Go with no setup |

## 5. Folders

```
Beyond-Fear_SecurityApp/
  beyond-fear-app/            (existing)
    src/app/                  screens and navigation
    src/components/           shared buttons, inputs, cards, map
    src/features/             auth, contacts, sos, journey, reports, fake-call
    src/lib/                  API client, storage, location
    src/theme.ts              colours, fonts and spacing from the design
    assets/ringtone.wav
  server/                     (new)
    prisma/schema.prisma
    src/routes/               one file per feature
    src/middleware/           sign-in check, input check, errors
    test/
  docs/plan.md                (this file)
```

The starter `App.tsx` and `index.ts` are replaced by Expo Router.

## 6. Packages

**App** (installed with `npx expo install`, which picks versions that fit Expo 58):
`expo-router`, `react-native-safe-area-context`, `react-native-screens`,
`expo-linking`, `expo-constants`, `react-dom`, `expo-location`, `expo-notifications`
(local only), `expo-secure-store`, `expo-sms`, `expo-audio`, `expo-haptics`,
`expo-keep-awake`, `react-native-maps`, `zustand`, `@tanstack/react-query`, `zod`

**Server:** `express` 5, `@prisma/client@7`, `@prisma/adapter-pg@7`, `zod`,
`express-rate-limit`, `dotenv`. For development: `prisma@7`, `tsx`, `typescript`,
`supertest`, and type packages.

- **Prisma stays on version 7.** Its default download is an unfinished version 8.
- **Not in your brief, but needed:** `expo-sms` (emergency text), `expo-audio`
  (ringtone), `expo-haptics` (vibration), `expo-keep-awake` (screen stays on),
  `express-rate-limit` (blocks password guessing).
- Passwords use Node's built-in `scrypt`, so no extra package is needed.
- **Added in step 1:** `@expo/vector-icons` and `expo-font` (tab icons, no longer
  included with Expo), `eslint` (code checks), and `@electric-sql/pglite` with its
  socket package (a practice database for tests, and for use until Neon is connected).
- **Added with the design:** `react-native-svg` (logo and pictures) and the DM Sans and
  Manrope fonts from `@expo-google-fonts`.

## 7. Database

| Table | Main fields | Notes |
|---|---|---|
| `User` | name, email (unique), phone, passwordHash | |
| `Session` | userId, tokenHash, expiresAt | Deleted on logout |
| `TrustedContact` | ownerId, name, phone, linkedUserId, inviteCodeHash, inviteExpiresAt | Linked only after the contact enters the code |
| `Journey` | userId, destination, startedAt, endedAt | One open journey per user |
| `JourneyContact` | journeyId, contactId | Who may see this journey |
| `LocationPoint` | journeyId, lat, lng, accuracy, recordedAt | Deleted 24 hours after the journey ends |
| `SosAlert` | userId, lat, lng, locationAt, status, createdAt, resolvedAt | `ACTIVE` or `RESOLVED` |
| `SosRecipient` | sosId, contactId, alertedUserId, name, phone, smsOpenedAt, seenAt | Name and phone are copied, so history survives if a contact is deleted |
| `SafetyReport` | authorId, category, note, lat, lng, createdAt, hiddenAt | Author is never shown to others |
| `ReportFlag` | reportId, userId | One flag per user per report |

## 8. REST API

Every route except register, login and health needs a signed-in user.

| Area | Routes |
|---|---|
| Health | `GET /health` |
| Account | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /me`, `PATCH /me` |
| Contacts | `GET /contacts`, `POST /contacts`, `PATCH /contacts/:id`, `DELETE /contacts/:id`, `POST /contacts/:id/invite`, `POST /invites/accept` |
| Journeys | `POST /journeys` (the phone makes the id), `GET /journeys/current`, `POST /journeys/:id/locations`, `POST /journeys/:id/stop` |
| Shared with me | `GET /shared/journeys`, `GET /shared/journeys/:id`, `GET /shared/sos` |
| SOS | `POST /sos`, `GET /sos`, `POST /sos/:id/location`, `POST /sos/:id/resolve`, `POST /sos/:id/sms-opened`, `POST /sos/:id/seen` |
| Reports | `GET /reports?lat=&lng=` (about 5 km around), `POST /reports` (the phone makes the id), `DELETE /reports/:id` (own only), `POST /reports/:id/flag` |

**Security rules**

- Every query checks who owns the data. Someone else's item answers "not found".
- A contact sees a journey only while it is open and she chose them for it.
- Only the phone that started a journey sends its location. Stopping works without internet: the
  phone stops sending at once, and tells the server as soon as it can.
- A journey someone forgot to stop ends after about 24 hours.
- Looking at the safety map sends only a rough place, to about 1 km. One person can add or
  flag at most 20 times an hour.
- "Journey ended" never says that she arrived safely, because the app doesn't know.
- Deleting a contact cuts off their access immediately.
- Contacts without the app can only get the SMS and phone call. They can't see live
  journeys or in-app alerts, and the app says so next to their name.
- If the phone retries an SOS after losing signal, the server keeps it as one alert.
- The app says "Seen" only after the contact taps "I've seen this", calls, or opens the map.
- When an SOS ends, contacts see that she says she is safe, but no longer see the location.
- Her contacts are also kept on the phone, so the SOS SMS and calls work without internet.
- Login gives the same error for a wrong email and a wrong password, and limits tries.
- All input is checked with Zod. Secrets stay in the server's `.env`, never in the app.

## 9. Screens and navigation

The team's 16 design screenshots decide the look: colours, fonts, buttons, cards and the
four tabs. Parts of them were only a demo, so these changes were agreed:

- No "DEMO" labels. SOS really alerts contacts, and shows who has seen the alert.
- The fake call looks like a real call, from "Mom", after 30 seconds. The caller name can be
  changed, but the photo in the design is left out. "In 30 s" on Home starts it with one tap.
  It stops by itself after 40 seconds. Opening SOS cancels it, and an SOS alert from someone
  else waits until the call ends.
- Sign-up keeps the phone number.
- Live Location shares a journey. Community shows safety reports with a map.
- Emergency Call has Myanmar's real numbers: police 199, ambulance 192, fire 191, and the
  24-hour women's helpline 1566. It says that they may not work outside the big cities.
- Left out: friends, likes, comments, dark mode, and saved Home and School places.

```
Not signed in:  Sign in <-> Create account

Signed in (tabs):
  Home       SOS button, quick actions, alerts from others
  Circle     My contacts (add, edit, invite code) | People I help (enter a code)
  Community  safety reports, map, "Report a problem"
  Profile    details, SOS history, sign out

Full screen:
  SOS active            status per contact, call, send SMS, "I'm safe"
  Incoming fake call -> Active fake call
  Live Location         choose contacts -> live journey -> stop
  Emergency Call        real numbers to tap and call
  Contact's view        someone else's SOS or live journey
```

Every screen that loads data also gets loading, empty, error and offline states.

**Wording rules**

- SOS says "Your trusted contacts were alerted in the app" only after the server
  confirms it, and always adds "Emergency services have not been contacted".
- An area with no reports says "No reports here yet. This does not mean the area is
  safe."

## 10. Build order and times

I build; you test on your phone and decide. My times are based on this afternoon, when
a smaller version of this app took me about an hour. This one is roughly three times
the size.

| When | Step | Needs | Me | You |
|---|---|---|---|---|
| 6:45 to 7:30 PM | 0. Approve plan, send Figma, create Neon account | - | Ready | 45 min |
| 7:30 to 8:15 PM | 1. Server, database, theme, navigation, shared components | 0 | 35 min | Check it opens on your phone |
| 8:15 to 9:00 PM | 2. Register, login, profile, contacts, invite codes | 1 | 35 min | Try it |
| 9:00 to 9:45 PM | 3. SOS, history, SMS, call, contact's alert | 2 | 30 min | Try with 2 phones |
| 9:45 to 10:10 PM | 4. Fake call | 1 | 15 min | Try it |
| 10:10 to 10:50 PM | 5. Journey and location sharing | 2 | 30 min | Walk outside |
| 10:50 to 11:30 PM | 6. Safety map, reports, flags | 1 | 25 min | Try it |
| 11:30 PM to 12:15 AM | 7. Full test and fixes | All | 30 min | Full run on your phone |
| 12:15 to 7:00 AM | **Sleep** | | | |
| 7:00 to 8:15 AM | 8. Last design details, fixes, demo data | 7 | 45 min | Review |
| **8:15 AM** | **No new features after this** | | | |
| 8:15 to 9:30 AM | 9. Rehearse, record backup video, submit | 8 | Help | Yes |
| 9:30 to 10:00 AM | Spare time | | | |

After each step I report what works, what doesn't and what's next, then wait for you,
as your brief asks. **Quick replies matter:** waiting is the biggest risk to this
timeline.

## 11. Testing

| What | How |
|---|---|
| Server rules | Automated tests for sign-in, contacts, SOS, journeys and reports |
| Privacy | Automated tests that another user can't read or change your data |
| Code | TypeScript checks for the app and server after every step |
| Screens | Tested by me in a browser copy, then by you on a real phone |
| Offline | Airplane mode during SOS, journey and login |
| Full demo | The whole demo on two phones, at least twice |

I can't test GPS, SMS, calls, vibration or the ringtone properly without your phone,
so those checks need you.

## 12. Risks

| Risk | Likely? | Plan |
|---|---|---|
| Too many features | High | Fallback plan below, with fixed decision times |
| Phone can't reach the PC | High | Test in step 1. Turn off the VPN on this PC and allow Node through the firewall. Use a phone hotspot if the venue Wi-Fi blocks devices |
| Figma arrives late | Medium | Start with the server, which doesn't need it |
| GPS is weak indoors | Medium | Show the last known location and its time |
| Neon is slow through a VPN | High | The server keeps its connections open. If the VPN must stay on, choose its Singapore location; through the United States an SOS takes about 4 seconds |
| Neon is slow after a break | Medium | It sleeps when unused, so open the app 1 minute before the demo |
| No second phone | Medium | Use an Android emulator or a teammate's phone |
| Internet fails at the venue | Low | Show the backup video |

## 13. Fallback plan

| If by... | this isn't working... | then |
|---|---|---|
| 8:15 PM | Server and phone connection | Fix only this. Nothing else works without it |
| 9:45 PM | SOS | Skip journeys, finish SOS and fake call |
| 10:50 PM | Journeys | Show the last location only, with no live updates |
| 11:30 PM | Safety map | Show and add reports, without flags |

**Smallest version worth showing:** login, contacts, SOS with the contact's alert, and
fake call. Anything unfinished is hidden or labelled "Coming soon", never faked.

## 14. Demo story (3 minutes)

1. Amina feels uncomfortable in a taxi and starts a **fake call**. "Mom" rings.
2. She starts a **journey**. Her sister's phone shows her moving on the map.
3. She holds **SOS**. Her sister's phone shows the alert and location.
4. She taps "I'm safe", then **reports** the badly lit street for other women.

**Prepare before the demo**

1. Make two accounts on the phones: Amina, and her sister. Connect them with a code.
2. Allow location on both phones, and notifications on Amina's.
3. Add the sample reports by hand, near the place of the demo, and tell the judges they are
   samples:
   - Poor lighting: "Two street lights are out on this corner."
   - Unsafe street: "No pavement here, and cars drive fast at night."
   - Harassment: "A group shouts at women near the bus stop in the evening."
   - Suspicious activity: "Someone followed people from the station exit."
4. Never call 199, 192, 191 or 1566 in the demo. Show the page only.

## 15. After the hackathon

Background tracking, push notifications, automatic SMS, phone number checks, a
moderation screen, and online hosting.

## 16. What I need from you

1. **Approval** of this plan, including the recommendations in section 3.
2. **Figma screenshots** of every screen you have.
3. **Phones:** Android or iPhone? Is there a second one?
4. **Team:** is anyone else writing code?
5. **Neon:** a free account at neon.com. I'll guide you through connecting it. Keep
   the database password out of this chat.

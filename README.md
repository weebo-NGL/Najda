# Najda

Emergency medical profile and response simulation for CSE251 at Alamein International University. Use fictional information only. No calls, clinical decisions, emails or SMS leave the demo.

[Website](https://najda-care-cse251.comfyberyl2.chatgpt.site/) · [Clickable prototype](https://najda-care-cse251.comfyberyl2.chatgpt.site/prototype) · [Narrated demo](https://najda-care-cse251.comfyberyl2.chatgpt.site/demo) · [Repository](https://github.com/weebo-NGL/Najda)

## Team

| Branch | Team member | Work area from the milestone reports |
| --- | --- | --- |
| member-a-mohamed | Mohamed Medhat Ragab | Accounts, profiles and emergency events |
| member-b-yousef | Yousef Mohamed Badry | Visibility, codes, rules and audit records |
| member-c-abdulwahab | Abdulwahab Fahmy Ahmed | Notification chain, escalation and abuse monitoring |
| member-d-youssef | Youssef Yaser Gharib | Emergency views, verification and hospital handoff |

The branch names identify work areas. The implementation commits were prepared using Codex under the repository owner's account. They do not certify individual authorship.

## Run locally

1. Install Node.js 24 or newer. The application uses its built-in SQLite driver and Web Crypto. No package installation or API key is needed.
2. Clone the repository or extract the source ZIP. In that folder run `node local.mjs`. On Windows you can also open `Start Najda.cmd`.
3. Open [the local website](http://127.0.0.1:4317). Use a current browser. Keep the terminal open. Press Ctrl+C to stop.
4. With the server running, execute `node test.mjs` in another terminal to run the API checks in a fresh demonstration room. Use a separate local database for repeated lockout tests. Invalid-code limits apply across rooms on the same IP.

Local data and a generated encryption key live in `.local/`. Both must stay private. The first startup applies the SQL schema in `drizzle/`. The public deployment uses the same JavaScript core and D1 tables via a Cloudflare Worker. The local server implements the same query and transaction interface. The walkthrough is available through the link above and the ZIP includes a local copy.

## Try the complete response flow

A fresh browser opens Lina's demo. The **Demo roles** menu signs into a selected sample account. The room stays the same when switching roles. For a manual sign-in, sign out and use any address below with the shared sample password `NajdaDemo!`. New registrations and reset links work in the browser room where they were created. Use invented names, IDs, phone numbers, email addresses and passwords.

| Actor | Sample sign-in | What to try |
| --- | --- | --- |
| Profile owner | owner@najda.test | Click SOS, then Send alert. Try +1, +5 or +10 minutes on the event. |
| Emergency contact | contact@najda.test | Confirm the alert, then close it. The second and third addresses are second@najda.test and third@najda.test. |
| Family manager | family@najda.test | Open Yara, confirm a review or add a relative with consent. |
| Bystander | No login | Use the owner's card from this room. Enter the code or open the QR link. Try Arabic. |
| Verified responder | responder@najda.test | Search Lina Hassan or DEMO-2841, open the result, rank Cardiology hospitals and send to North Coast General. |
| Hospital staff | staff@najda.test | View Arrivals and change the available beds at North Coast General. |
| Administrator | admin@najda.test | Approve applicant@najda.test, view abuse alerts or suspend the responder. |

The prototype at `/prototype` uses the same working pages in a separate room. Restart clears this browser's prototype reference and begins a fresh scenario. A QR scan routes to the original profile and always checks current permissions. A local loopback QR works on the same machine. Use the hosted site to scan with a separate phone.

## Code guide

- `core/api.mjs` validates requests, checks sessions and role permissions, filters responses and coordinates use cases.
- `core/events.mjs` implements field filtering, example warnings, audit events, check-ins, emergency snapshots, timers and hospital ranking.
- `core/storage.mjs` maps encrypted records to SQL tables. Batches use a revision guard so a simultaneous response cannot silently overwrite the first response.
- `core/seed.mjs` creates fictional fixtures. The UI is in `core/page.html` and `public/`.
- `local.mjs` serves the UI and connects the API to SQLite. The hosted entry point is `worker/index.ts`.
- [Requirements, test plan and limitations](IMPLEMENTATION.md) maps the 54 cases to these modules.

## Scope

This educational sandbox does not provide emergency or medical services. The named conflict pairs and sample doses are demonstrations only. Notifications, calls, locations, capacity and travel times are simulated. Deadlines are checked on requests and by polling while the app is open. The next request catches up after inactivity. No background service contacts anyone. Each room keeps the most recent 100 entries per history. Use this project only with fictional data.

The client uses [Lucide](https://lucide.dev) icons under the included license and Kazuhiko Arase's [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) under the MIT license. No third-party asset requests are needed to load the dashboard.

# Najda implementation plan and gap review

## Starting point and decisions

The supplied material contains a proposal, milestone reports and course references. It provides the design and requirements. It did not contain an executable project, a deployment or a repository. The starting checklist therefore had all seven bonus categories open.

Use PM1 pages 5–8 and 23–24 for the functional requirements and use-case IDs. Apply the revised PM2 access, event, escalation and emergency-view contracts. The reports mention feedback inconsistently. No separate marked-up feedback file accompanied this set, so only documented revisions are included. PM2's ten-minute rule on page 45 resolves the earlier timing ambiguity.

## Build order and acceptance checks

| Stage | Scope and milestone mapping | How to verify |
| --- | --- | --- |
| 1. Accounts | S1, S2, UC01–06. Create, sign in and out, reset, consent and deletion. | Use a new sample address. After five bad logins verify the 15-minute lock. A simulated reset link expires after 30 minutes. Delete a managed profile and check the inbox receipt. |
| 2. Health records | S2, S4, UC07–13. Profile, conflict rules, three contacts, family and review reminders. | Try Demo-A and Demo-B together. Cancel, then confirm. Change priority. Open Yara's overdue record and confirm no changes. |
| 3. Access | S3, S5, UC14–19. Field visibility, random codes, revocation and logs. | Hide conditions. Replace a card. Check that neither previous code opens the record. Filter the audit log by date or channel. |
| 4. Emergency view | S8, UC20–25. Field-filtered views, ordered warnings, call simulation and Arabic. | Compare public and verified views of the same profile. Medication and notes can never be made public. |
| 5. Events | S6, UC26–38. SOS, code, contact request, fall, missed check-in and responder search. | Each trigger writes one event with time, profile and optional location. Verify history, closure and the sixty-minute check-in grace period. |
| 6. Notifications | S7, UC39–44. Snapshot, dispatch, delivery state, deadlines, response and ambulance prompt. | At 60 seconds one simulated SMS costs 1 EGP. At 5 minutes alert contact two. At 10 minutes alert contact three and offer the manual prompt. Accept the first valid response only. |
| 7. Administration | S9, S10, UC45–50. Application, review, suspension, abuse and aggregate statistics. | More than five emergency views within ten minutes flag unusual access. Ten invalid codes in one minute block the IP for fifteen minutes. Admin statistics exclude medical content. |
| 8. Hospital | S11, UC51–54. Rank hospitals, explain scores, hand off a summary and update beds. | Compare specialties and travel times. Set capacity to zero and rerank. North Coast staff should see only summaries addressed to their hospital. |

## Bonus checklist

| Rubric | Marks | Evidence |
| --- | ---: | --- |
| Frontend | 10 | Seven actor journeys, responsive navigation and bilingual emergency page |
| Backend | 10 | Shared JavaScript services, server-side access checks and state transitions |
| Database | 10 | Twelve SQL tables. The walkthrough compares live SQLite queries before and after SOS. |
| GitHub | 20 | Public project with README, setup instructions and four named branches. Review the authorship note in the README. |
| Deployment | 20 | Hosted website backed by D1 |
| Video | 20 | Narrated walkthrough with role changes, feature demonstrations, SQLite results and code excerpts |
| Prototype | 10 | Separate resettable scenario using every app screen at /prototype |

The allocation is the instructor's rubric. A grade has not been assessed.

## What to verify before submission

- Use the same browser to switch actors in one scenario. Isolation keeps other visitors' tests separate. New accounts and hospital messages are room-specific. Hospital staff represent the seeded North Coast General facility.
- The clock is advanced by real elapsed time or the event controls. Deadlines are evaluated on requests and visible-session polls. If nobody is online, a later request catches up. An unattended scheduler and external providers are outside the running demo.
- Card scans on another device disclose only the allowed fields. Password recovery shows a simulated mailbox in the same sandbox. There is no external identity verification or real delivery.
- The application uses a single deployable backend with logical service boundaries. The eleven subsystems are grouped by responsibility in the modules listed in the README.
- Real population targets, network percentiles, monthly availability, clinical accuracy and regulatory compliance have not been measured. Only use fictional records.
- PM1 and PM2 spell some team names differently. The README uses the PM2 cover spellings and omits student IDs. Team members should review their branch and make their own contributions if individual attribution is assessed.

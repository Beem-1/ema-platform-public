# EMA Survey Studio security overview

Technical and organisational measures of EMA Survey Studio, for data protection
officers and ethics committees. It describes the software; the hosted service
adds the operational measures at the end.

## Data minimisation

- **No identifying details:** participants join anonymously with a study code and receive a random participant code. The app never asks for a name, email address or phone number.
- **Participants' sign-in:** an anonymous account bound to the device. A participant code moves them to a new device.
- **Researchers' sign-in:** email and password. A new account sees nothing until a study's owner adds it to the study's team.

## Access control

- **Enforced in the database:** row level security on every table, not in the apps.
  - A researcher reads and changes only studies whose team they belong to (owner or collaborator).
  - A participant reads only their own rows and their own study's questionnaires.
- **Owners only:** only a study's owners manage its team, close it or erase a participant's data, and a study always keeps at least one owner.
- **Tested:** the rules are tested automatically on every change (`supabase/tests/smoke.sql`): strangers, participants, other research groups, collaborators and owners.
- **Keys:** the apps hold only a public key. Secret keys exist only in the server-side notification function.

## Integrity and deletion

- **Answers are hard to delete:** the database refuses to delete a questionnaire or question that has answers, a participant with answers (unless marked as a test participant), and studies. Answers cannot be deleted through the API at all, except by the erasure below.
- **Erasure on request:** an owner erases one participant's data, confirmed by typing the participant code. The erasure is logged without identifying the participant.
- **Closing a study:** stops new participants, answers and reminders, and deletes all participant data on a date the owner chooses, by a daily scheduled job.

## Transmission and storage

- **In transit:** all traffic is encrypted (HTTPS/TLS).
- **At rest:** the database is encrypted at rest by the hosting provider.
- **Reminders:** reminder notifications contain only the questionnaire's title, never answers.

## Software

- **Open source:** the code is public (AGPL-3.0), so it can be reviewed by anyone.
- **Automatic checks on every change:** type checks, builds, the access-control tests and a scan for committed keys.
- **Reporting vulnerabilities:** privately, as described in [SECURITY.md](../../SECURITY.md).

## Hosted service (operational measures)

- **Location:** data in an EU region; [backups: daily, kept N days].
- **Administrator access:** limited to the provider's named administrators, with two-factor authentication on the hosting accounts.
- **Updates:** applied after the automatic checks pass. Changes to access control are tested against the existing data in a transaction that is rolled back before being applied.
- **Breaches:** the Controller is told within 48 hours (data processing agreement, section 8).

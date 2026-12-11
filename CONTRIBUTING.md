# Contributing

Thank you for helping. Issues and pull requests are welcome.

## Before you open a pull request

- Keep changes focused: one fix or feature per pull request.
- Run the checks: `npx tsc --noEmit` in `mobile-app/` and `web-dashboard/`,
  both builds, and `scripts/test-db.sh` against an empty Postgres database.
- Database changes go in a new file in `supabase/migrations/`, with a test in
  `supabase/tests/smoke.sql`. Row level security is the security boundary:
  test that one study's researchers, and one participant, cannot read or
  change another's rows.
- Never commit keys, real participant data, or the wording of licensed
  questionnaires.

## Contributor licence agreement

Before your first pull request can be merged, we ask you to agree to the
[Contributor Licence Agreement](CLA.md) by adding this line to the pull
request's description:

> I have read the EMA Survey Studio Contributor Licence Agreement (CLA.md) and agree to its terms for this and my future contributions.

The agreement lets the project keep offering EMA Survey Studio under the AGPL and
under commercial licences. You keep the copyright of your contribution.

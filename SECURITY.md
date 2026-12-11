# Security

EMA Survey Studio stores research data about people, often health data. Please report
security issues privately, not in a public issue.

- Use GitHub's **Report a vulnerability** button on this repository
  (Security → Advisories).
- Describe the issue and how to reproduce it. We aim to reply within a week.

In scope: anything that lets someone read or change data they should not
(another study's data, another participant's answers, researcher accounts),
leaked keys, and ways around the database's row level security.

When you run your own installation, you are its data controller or
processor: keep your Supabase keys secret, restrict who is on the
`researchers` list, and keep the installation up to date.

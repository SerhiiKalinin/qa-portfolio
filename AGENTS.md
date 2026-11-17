# Project workflow

- When starting work for a new Jira ticket, create and switch to a dedicated Git branch before editing project files. Keep follow-up requests for the same ticket on the existing branch; do not create a new branch for every follow-up. Do not make task changes directly on `main`.
- For Jira-linked work, name the branch `feature/<issue-key>-<short-slug>` or `bugfix/<issue-key>-<short-slug>`. For unrelated non-Jira work, use `task/<short-slug>`.
- Before creating a branch, inspect the working tree and preserve any existing user changes.

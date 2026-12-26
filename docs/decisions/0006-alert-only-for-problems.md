# 6. Alert only for problems

## Context

Notifications that say "everything is fine" teach me to ignore notifications. Silence has the opposite problem: it can also mean that the check itself is broken.

## Decision

- New serious problems arrive at once, each of them one time.
- Everything else goes in one weekly summary.
- The log in Notion opens and closes its own rows. I do not have to update it.
- Each check must prove that it ran. If the proof is missing, a different tool warns me.
- Before I added the check for general errors, I ran it on ten days of old logs. It found the problem I had missed, with one false alarm.

## Consequences

- When the phone rings, I look at it.
- A less serious problem can wait for some days.
- The limits need changes from time to time, as the services change.

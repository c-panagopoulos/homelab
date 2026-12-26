# 5. Every automatic upgrade must be reversible

## Context

An upgrade can start normally and still be broken. Going back to the old version is often not enough, because the new one may have changed the database.

## Decision

An approved upgrade follows the same steps every time:

1. Check that nothing changed since I approved it, and that the service works now.
2. Scan the new image. If its findings are worse, stop.
3. Stop the service, and back up its data.
4. Start the new version, and wait until it answers without restarting.
5. If it does not, restore the old image **and** the old data.

The old state is saved before the first change. If the power goes out in the middle, the next run sees it and goes back.

An approval is valid once, for a limited time and for one exact version.

## Consequences

- I can approve an upgrade while I am away from home.
- The service is offline for a few minutes during the backup.
- Only services with simple data are on the list. Databases and passwords are not.
- "It answers" does not prove that every feature works.

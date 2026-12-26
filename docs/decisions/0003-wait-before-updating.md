# 3. Wait before updating

## Context

Two risks pull in opposite directions. An old version can have a known vulnerability. A new version can be malicious: attackers have published infected versions of popular packages, and these are often found and removed within days.

I met the second risk myself. While I was fixing vulnerabilities, I installed packages that were only hours old. Nothing bad happened, but only because I was lucky.

## Decision

- New npm packages and container images wait for a week.
- If an update closes a vulnerability that attackers already use, the wait is shorter.
- npm applies the rule itself, with `min-release-age`, so I cannot forget it.
- Automatic upgrades use the exact digest of an image, not a tag that can change.

## Consequences

- Other people find most of the bad releases before they reach me.
- Ordinary fixes arrive some days later.
- The age of a release is not proof that it is safe, so new images are also scanned.

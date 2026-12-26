# 4. The server pulls, GitHub does not push

## Context

I wanted each push to `main` to publish the site. The common way is a GitHub Action that connects to the server. That needs a key to my home, stored in GitHub.

## Decision

The server asks GitHub for the latest commit every two minutes. If it is new, the server builds it, publishes it and opens the public address to check it. If the page or its files do not load, the previous version comes back.

## Consequences

- No key to my server exists outside it, and no port is open for deployment.
- If GitHub is offline, the site keeps running.
- A new version needs up to two minutes to start.
- There is no green check mark in GitHub. The result comes to my phone.

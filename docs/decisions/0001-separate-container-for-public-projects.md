# 1. A separate container for public projects

## Context

My public projects and my personal files are on the same server. A public project is the most likely part to be attacked, and Docker alone was not enough for me: a user who can control Docker has full power over the server.

## Decision

Public projects run in their own unprivileged Incus container, with their own network and tunnel. Firewall rules on the server let that network reach only the internet services it needs. My GitHub login and my source code are in a different container.

I also considered:

- **A virtual machine.** Stronger separation, but it keeps more memory for itself, and the server has 16 GB.
- **Proxmox.** A good fit, but it meant installing the whole server again.
- **Cloud hosting.** Easier. I wanted to learn the operations side.

## Consequences

- An attacker who controls a public project is still inside an empty room.
- The rules are on the server, so the container cannot change them.
- It shares the kernel with the server, so kernel updates matter.
- Files must be copied into the container on purpose, which makes deployment a little longer.

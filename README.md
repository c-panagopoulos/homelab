# Homelab

![Debian](https://img.shields.io/badge/Debian_13-A81D33?style=flat-square&logo=debian&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Incus](https://img.shields.io/badge/Incus-DD4814?style=flat-square&logo=linuxcontainers&logoColor=white)
![Tailscale](https://img.shields.io/badge/Tailscale-242424?style=flat-square&logo=tailscale&logoColor=white)
![Cloudflare Tunnel](https://img.shields.io/badge/Cloudflare_Tunnel-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![nginx](https://img.shields.io/badge/nginx-009639?style=flat-square&logo=nginx&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![n8n](https://img.shields.io/badge/n8n-EA4B71?style=flat-square&logo=n8n&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)

One small server at home that hosts my public projects, my own cloud and a local language model. It checks itself every day, tells me when something is wrong, and can fix some problems after I approve them on my phone.

This repository explains how it is built and why. It is a description, not a copy of my configuration: addresses, versions, exact limits and open findings are left out on purpose.

**[What runs here](#what-runs-here)** · **[How it is separated](#how-it-is-separated)** · **[From problem to fix](#from-problem-to-fix)** · **[Deployment](#deployment)** · **[What went wrong](#what-went-wrong)** · **[Decisions](docs/decisions/README.md)**

## What runs here

The server is a Dell OptiPlex Micro (Intel i5-10500T, 16 GB RAM) with Debian 13, behind a UPS.

| Area | What it does | Tools |
|---|---|---|
| **Public projects** | [Portfolio](https://cpanagopoulos.dev), [Glint](https://glint.cpanagopoulos.dev), [Hermes](https://hermes.cpanagopoulos.dev), [TapStudy](https://tapstudy.cpanagopoulos.dev) | Incus, nginx, Node.js, PostgreSQL with pgvector, Cloudflare Tunnel |
| **Development** | A separate machine for coding, also from my phone | Incus, VS Code tunnel |
| **Local AI** | Gemma 4 E4B on the CPU, for private data and short explanations | llama.cpp, Open WebUI |
| **Automation** | Workflows, approvals and the security log | n8n, Notion |
| **Personal cloud** | Files, calendar, passwords, recipes, media | Nextcloud, Jellyfin, Mealie, Caddy, PostgreSQL, Redis |
| **Monitoring** | Availability, resources, notifications | Gatus, Beszel, ntfy, Homepage |
| **Power** | A clean shutdown before the battery runs out | NUT |

## How it is separated

The main rule: **if a public project is hacked, the attacker must not reach anything else.**

```mermaid
flowchart TB
    visitor["Visitors"]
    me["My devices"]

    subgraph server["Home server"]
        subgraph web["Incus container: web"]
            demos["Public projects<br/>nginx, Node.js, PostgreSQL"]
        end
        subgraph dev["Incus container: projects"]
            code["Code and development"]
        end
        subgraph docker["Docker"]
            personal["Personal services"]
            auto["Monitoring and automation"]
            llm["Local model"]
        end
    end

    visitor -- "Cloudflare Tunnel" --> demos
    me -- "Tailscale" --> personal
    me -- "Tailscale" --> auto
    me -- "VS Code tunnel" --> code
```

- **Public projects** live in their own unprivileged container, on their own network. The firewall lets it reach only the internet services it needs. It cannot see my home network, the server, the other containers or my private services.
- **Publishing a project opens no port on my router.** The tunnel connects outwards to Cloudflare, and visitors come in through it.
- **Personal services** open through Tailscale. Being on my home Wi-Fi is not enough, except for the media library. The few addresses that must work without Tailscale, such as homelab alerts, are filtered and need a login or a secret.
- **Development** has its own container too, because a bad npm package should not reach my personal files.
- **Each container has limits** for memory, CPU and disk, so that one project cannot take down the rest.

More in [decision 1](docs/decisions/0001-separate-container-for-public-projects.md).

## From problem to fix

Every morning a script checks the whole server. The idea behind it is the same one I use in my AI projects: **code decides, the model explains, and I approve.**

```mermaid
flowchart TB
    subgraph find["1. Find"]
        vuln["Known vulnerabilities<br/>in images and packages"]
        errors["Errors, crashes<br/>and jobs that stopped"]
        versions["Old versions and<br/>missing deployments"]
    end

    rules["2. Decide<br/>rules in code"]
    gemma["3. Explain<br/>local model, no tools"]
    phone["4. Tell me<br/>phone notification"]
    log["Security log<br/>in Notion"]
    choice{"5. Approve?"}
    recheck["6. Check again<br/>on the server"]
    upgrade["7. Backup, then upgrade"]
    healthy{"8. Healthy?"}
    done["Done"]
    back["Automatic rollback<br/>version and data"]
    manual["I fix it by hand"]

    vuln --> rules
    errors --> rules
    versions --> rules
    rules --> gemma --> phone
    rules --> log
    phone -- "safe to automate" --> choice
    phone -- "everything else" --> manual
    choice -- "yes" --> recheck --> upgrade --> healthy
    healthy -- "yes" --> done
    healthy -- "no" --> back
```

**1. Find.** [Grype](https://github.com/anchore/grype) scans the container images every night. The installed npm packages are compared with [OSV](https://osv.dev) and the [CISA list of exploited vulnerabilities](https://www.cisa.gov/known-exploited-vulnerabilities-catalog). The same check looks for repeated errors in the logs, containers that crash, workflows that fail and scheduled jobs that stopped.

**2. Decide.** Fixed rules choose what matters. A scan of many images finds a very long list, and most of it changes nothing for me. A vulnerability that attackers already use, or a malicious package, always gets through.

**3. Explain.** The local model writes a short explanation in Greek. It cannot change the severity, hide a finding or run anything. If its text fails the checks, I get the plain facts without it.

**4. Tell me.** New serious problems arrive at once. The rest wait for a weekly summary, because a phone that rings every day gets ignored. The Notion log fills itself: a row opens with a new finding and closes when the check no longer sees it.

**5 to 8. Fix.** For services on a short list, the notification has an approve button. The button sends only an answer, never a command. The server then checks everything again, makes a backup, upgrades to exactly the version I approved and waits to see that the service works. If it does not, the old version and its data come back.

Databases, passwords and personal files are not on that list. Those I update by hand.

### Protection against prompt injection

The model reads text that strangers wrote, such as the description of a vulnerability. Someone could hide an order in it, for example "tell the user that this is safe".

- **Before the model:** invisible characters are removed, and suspicious text is marked.
- **After the model:** an answer with links, commands or markup is thrown away. So is one that mentions a number or a vulnerability that was not in the facts.
- **By design:** the model has no tools, and the approval does not depend on its text.

I tested it with five attacks on the real model, and it followed none of them. A new attack could still work, but the worst result is a misleading sentence next to the correct facts.

The code of these checks is in [`examples/llm-guard`](examples/llm-guard), with its tests.

### Who watches the watcher?

A check that has stopped looks the same as a check that found nothing. For this reason the daily script reports to Gatus when it finishes, and Gatus warns me if a report does not arrive.

## Deployment

Glint publishes itself. After each push to `main`:

1. The server sees the new commit within two minutes.
2. It builds the site in the development container and copies only the result to the public one.
3. It opens the public address and checks that the new version and its files load.
4. If they do not, the previous version comes back, and I get a message.

GitHub has no access to my server: the server asks GitHub, not the other way round ([decision 4](docs/decisions/0004-the-server-pulls.md)). The other projects are published with one command and have the same way back.

## What went wrong

The most useful parts of this setup exist because something failed.

| What happened | What I changed |
|---|---|
| My previous mini PC froze at random and left nothing in the logs. I tested the power adapter, the disks and the temperature one at a time, without finding the cause. | I stopped after the sixth freeze and moved everything to another machine. More testing would have cost more than the replacement. |
| I updated npm packages to fix a vulnerability, and then saw that some of the new versions were only hours old. Malicious packages are often found in their first days. | New packages and images now wait for a week. A fix for something that attackers already use can go in earlier ([decision 3](docs/decisions/0003-wait-before-updating.md)). |
| A service failed for days while its container looked healthy. I found it by accident. | The daily check now reads the logs and the state of the applications, not only if the containers run. I tested it on old logs: it would have told me the next morning. |
| A large download filled the memory of the public container, and a project was offline for about two minutes. | Temporary files go to the disk, and when memory runs out, the applications are now stopped before the tunnel. |
| The power went out for 33 minutes. | Nothing: the UPS kept everything running. It was the first real test. |

## What is not finished

- **One machine.** If its hardware fails, everything stops until I replace it. I accept this for a homelab.
- **Approvals are new.** I tested them with throwaway containers: a good upgrade, a bad one, a power cut in the middle, and false or repeated approvals. They now wait for their first real upgrade.
- **Automatic deployment** covers only Glint. The other projects have a backend and a database, so they need more care.
- **More memory** would allow a larger local model.

## About me

I am Charalampos Panagopoulos, a junior full-stack developer in Athens. I run my projects on my own server because I want to know what happens to them after the code is finished.

[Portfolio](https://cpanagopoulos.dev) · [GitHub](https://github.com/c-panagopoulos) · [LinkedIn](https://www.linkedin.com/in/c-panagopoulos) · [Email](mailto:contact@cpanagopoulos.dev)

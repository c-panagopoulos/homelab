# 2. Code decides, the model explains

## Context

I wanted a language model to help with the daily check. A small local model is good at explaining a finding in simple words. It is not reliable enough to decide if the finding is serious, and it reads text that strangers wrote.

## Decision

- Rules in code choose the findings and their severity.
- The model gets the result and writes a short explanation. It has no tools.
- Code checks the explanation before I see it. If it fails, I get the facts without it.
- A person approves every change that starts from a finding.

The same principle is in my [Campaign Budget Agent](https://github.com/c-panagopoulos/campaign-budget-agent), and the checks come from there.

## Consequences

- If the model is wrong, slow or offline, the alerts still arrive and are still correct.
- Nothing leaves the house to be explained.
- The rules need care: they do not notice what I did not think of.
- Some good explanations are thrown away, because the checks prefer to be strict.

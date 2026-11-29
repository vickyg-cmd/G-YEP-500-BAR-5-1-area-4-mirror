# Research 06: which passwords the server accepts

Issue #60 (local authentication). Date: 27/11/2026. Owner: FranciscooGarciaa. Status: **decided**. Research 01 decided how a password is stored; this one decides which passwords are accepted at registration.

## Question

Issue #60 asks for "clear `400` errors (… weak or missing fields)". What is a weak password, for us?

It matters because a stolen password hash protects nothing if the password is `12345678`: an attacker tries the most common passwords first, and argon2id (research 01) only slows each guess down.

## Options

| Option | Rule | Source |
|---|---|---|
| A. 8 characters | at least 8 characters, no other rule | OWASP ASVS 5.0, 6.2.1: the minimum, "although a minimum of 15 characters is strongly recommended". ASVS then also asks to refuse common passwords (6.2.4) |
| B. 8 characters and a composition rule | at least 8, with a letter and a digit | the classic rule, which NIST SP 800-63B-4 now forbids ("SHALL NOT impose other composition rules") |
| **C. 15 characters** | at least 15 characters, no other rule | NIST SP 800-63B-4, 3.1.1.2: the minimum when the password is the only factor, as in our MVP. 8 is only allowed as part of multi-factor authentication |

Every option keeps a maximum of 128 characters. It is far above the 64 that NIST asks to allow, and stops someone from sending megabytes for argon2id to hash.

## Experiment

```sh
cd docs/research/06-password-rules
node experiment.mjs
```

[`experiment.mjs`](06-password-rules/experiment.mjs) downloads SecLists' list of the 10 000 most common passwords, which attackers try first, and counts how many each rule accepts. It has no dependency.

## Result

Apple M3 Pro, Node 26.13.1, 27/11/2026. Full output in [`result.txt`](06-password-rules/result.txt).

| Rule | Common passwords accepted, of 10 000 | Of the top 100 | Examples accepted |
|---|---|---|---|
| A. at least 8 | **2087 (20.9 %)** | 14 | `password`, `12345678`, `baseball`, `football` |
| B. at least 8, a letter and a digit | 340 | — | `trustno1`, `passw0rd`, `1q2w3e4r` |
| at least 10 | 51 (0.5 %) | 0 | |
| at least 12 | 10 (0.1 %) | 0 | |
| **C. at least 15** | **1 (0.01 %)** | 0 | |

The longest password of the list has 18 characters.

## Decision

**C. At least 15 characters, at most 128, and no composition rule.** `RegisterBody` refuses a shorter password with a `400` that names the `password` field.

1. **It keeps out 2086 of the 2087 common passwords that 8 characters lets through**, `password` and `12345678` included. A test registers `12345678` and expects a `400`.
2. **It needs no list of forbidden passwords.** With 8 characters, ASVS asks us to check each password against a list. With 15, only 1 password of the 10 000 passes, so the list would add a file to maintain for almost nothing.
3. **It is easy for a person.** A passphrase such as `correct horse battery staple` (28 characters) is longer and easier to remember than `Tr0ub4dor&3`. The register page (#72) will say so next to the field.
4. **Composition rules are refused** (option B). They still accept `passw0rd`, and they push people towards predictable patterns: a capital at the start, a digit at the end.

Before this experiment, the server accepted 8 characters, the ASVS minimum. The evidence changed the rule.

## Limits

- The list is the 10 000 most common passwords from public leaks. A targeted attacker uses more: the user's name, birthday, or a leaked password of the same person. Comparing with a large leak database (Have I Been Pwned's range API) is the next step, and needs a call to an external service at registration.
- A length rule says nothing about a 15-character password reused on another site. That is the reason for multi-factor authentication, which is not in the MVP.
- If a second factor is added later, NIST allows 8 characters again for those users. We keep 15.
- Rate limiting of login attempts (SEC-AUTH) was not selected. It would be the other half of the protection against guessing.

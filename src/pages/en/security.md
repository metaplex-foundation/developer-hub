---
title: Security
metaTitle: Security | Developer Hub
description: How to report a vulnerability in Metaplex programs, the Metaplex Bug Bounty Program scope, severity levels and reward ranges, and security audits.
keywords:
  - security
  - vulnerability disclosure
  - bug bounty
  - Metaplex Bug Bounty Program
  - security audits
  - program security tiering
about:
  - Security
  - Smart Contracts
  - Solana
  - Metaplex
proficiencyLevel: Beginner
created: '12-11-2025'
updated: '12-09-2026'
---

## Summary

Report vulnerabilities in Metaplex programs privately to security@metaplex.foundation, never in a public GitHub Issue. In-scope findings may also qualify for a reward under the Metaplex Bug Bounty Program.

- Email reports receive a response within 24-48 hours.
- The Bug Bounty Program covers the latest mainnet versions of [Core](/smart-contracts/core), [Token Auth Rules](/smart-contracts/token-auth-rules), [Bubblegum](/smart-contracts/bubblegum), [Core Candy Machine](/smart-contracts/core-candy-machine) and [Bubblegum v2](/smart-contracts/bubblegum-v2).
- Rewards range from $40 to $20,000+ depending on severity and program tier.
- Metaplex programs are audited continuously by Sec3, Accretion and OtterSec.

Maintained by Metaplex Foundation. Last verified: 2026-12-09.

## Quick Reference

| Item | Value |
| ---- | ----- |
| Private reporting email | security@metaplex.foundation |
| Response time | 24-48 hours |
| Bug bounty submission portal | [mip.metaplex.foundation/bug-bounty](https://mip.metaplex.foundation/bug-bounty) |
| Bug bounty guidelines | [metaplex.foundation/bounty-program](https://www.metaplex.foundation/bounty-program) |
| Bug bounty terms and conditions | [Metaplex Bug Bounty Program Terms and Conditions](https://www.metaplex.foundation/metaplex-bug-bounty-program-terms-and-conditions) |
| Maximum reward | $20,000+ (Tier 1, Critical, soft cap) |

## Reporting a Vulnerability

Email security@metaplex.foundation to report a vulnerability privately.

{% callout type="warning" title="Do Not Report Vulnerabilities Publicly" %}
Do not open a public GitHub Issue for a vulnerability, and do not disclose it publicly until a fix is available.
{% /callout %}

You should receive a response within 24-48 hours. If you do not, follow up by email to make sure your original message arrived.

Include as much of the following information as you can, so the team can triage your report quickly:

- Type of issue (e.g. buffer overflow, missing ownership check, cross-site scripting, etc.)
- Full paths of source file(s) related to the manifestation of the issue
- The location of the affected source code (tag/branch/commit or direct URL)
- Any special configuration required to reproduce the issue
- Step-by-step instructions to reproduce the issue
- Proof-of-concept or exploit code (if possible)
- Impact of the issue, including how an attacker might exploit the issue

## Metaplex Bug Bounty Program

The Metaplex Bug Bounty Program rewards researchers who report in-scope vulnerabilities, with amounts set by severity and program tier. The full guidelines are on the [Metaplex Bug Bounty Program page](https://www.metaplex.foundation/bounty-program), and submitting a report means you accept the [program terms and conditions](https://www.metaplex.foundation/metaplex-bug-bounty-program-terms-and-conditions).

### Submitting a Bug Bounty Report

Bug bounty reports are submitted through the [bug bounty portal](https://mip.metaplex.foundation/bug-bounty) and must include exploit code and reproduction steps.

1. Check that the program is listed in the [program security tiering](#program-security-tiering-for-the-bug-bounty-program). Programs and features not listed there are out of scope.
2. Test without affecting other users.
3. Submit your report with exploit code and clear reproduction steps. Reports without clear reproduction steps may be ineligible for a reward.
4. Do not disclose the issue publicly until a fix is publicly available.

### Bug Bounty Eligibility Rules

A report becomes eligible for a reward in most cases once Metaplex reproduces the vulnerability.

- Reward amounts are set by the [severity level](#severity-levels-for-the-bug-bounty-program) and the program's tier.
- For duplicate reports, the first report received is awarded if it can be fully reproduced.
- Write-ups may be published only after the Metaplex team confirms a fix. Publishing earlier makes the report ineligible for a reward.

### Program Security Tiering for the Bug Bounty Program

Five Metaplex programs are in scope for the Bug Bounty Program, grouped into three tiers (tiering dated 2026-10-29).

| Tier | Programs |
| ---- | -------- |
| Tier 1 | [Core](/smart-contracts/core) |
| Tier 2 | [Token Auth Rules](/smart-contracts/token-auth-rules), [Bubblegum](/smart-contracts/bubblegum) |
| Tier 3 | [Core Candy Machine](/smart-contracts/core-candy-machine), [Bubblegum v2](/smart-contracts/bubblegum-v2) |

{% callout type="note" title="Bug Bounty Scope Limits" %}
Only the latest versions of these programs deployed to mainnet are in scope. Programs and features not listed in the tiering table are out of scope, including issues related to websites or domains.
{% /callout %}

Programs are assigned to tiers based on:

- How widely the program is depended on and used in the ecosystem
- The program's stability
- The program's audit and review history, such as third-party audits or Metaplex DAO governance votes

### Severity Levels for the Bug Bounty Program

Severity reflects how much data or behaviour an attacker can reach and how many users are put at risk.

| Severity | Definition | Examples |
| -------- | ---------- | -------- |
| Critical | Direct and immediate risk to a broad array of users, usually in foundational components or infrastructure | Loss of funds, arbitrary code execution |
| High | Allows an attacker to read or modify highly sensitive data or behaviour | Modifying Token Metadata or Auction configuration, changing ownership or permissions of sensitive data |
| Medium | Allows an attacker to read or modify limited data or behaviour they should not have access to | Bypassing the Candy Machine captcha |
| Low | Gives access to extremely limited data or behaviour; may violate expected behaviour but allows almost no privilege escalation | — |

### Bug Bounty Reward Ranges

Rewards are paid in USD-equivalent amounts according to severity and program tier.

| Severity | Tier 1 | Tier 2 | Tier 3 |
| -------- | ------ | ------ | ------ |
| Critical | $10k - $20k+ | $4k - $10k+ | $800 - $2k |
| High | $3k - $10k | $2k - $4k | $400 - $800 |
| Medium | $400 - $3k | $400 - $2k | $200 - $400 |
| Low | $40 - $400 | $40 - $400 | $40 - $200 |

Critical rewards have a soft cap and are reviewed case by case.

## Security Audits of Metaplex Programs

Metaplex programs are audited continuously, both automatically and manually, by the audit partners [Sec3](https://www.sec3.dev/), [Accretion](https://www.accretion.fi/), and [OtterSec](https://osec.io).

Automated audits are performed for every PR and security issues must be resolved before merging into the main branch. Manual ongoing audits are initiated for changes above a specific threshold and security issues must be resolved before merging into the main branch.

[OShield](https://www.oshield.xyz) (formerly MadShield) is responsible for many of our historical audits.

Large one-off audits are also performed when there are large changes to the code or functionality as detailed below.

| Protocol              | Last major one-off audit date |
| --------------------- | ----------------------------- |
| Core                  | 2024-05-06                    |
| Token Metadata        | 2025-11-08                    |
| Inscriptions          | 2024-01-16                    |
| Bubblegum/Compression | 2025-05-12                    |
| Trifle/Fusion         | 2023-04-13                    |
| Candy Machine V3      | 2022-11-01                    |
| Candy Machine V2      | 2022-11-01                    |
| Auction House         | 2022-10-24                    |
| Gumdrop               | 2022-05-16                    |

## Security Audits of Metaplex Developer Tools

Metaplex developer tools are not covered by routine automated or manual audits. Audits may be ordered, facilitated, and paid for by third-party Solana ecosystem developers or entities of their own accord.

| Developer Tools | Last audit date |
| --------------- | --------------- |
| Sugar CLI\*     | 2022-08-26      |

(\*) Audited by [OtterSec](https://osec.io)

## Notes

- Email to security@metaplex.foundation is a private reporting channel for any vulnerability, whether or not it falls within the Bug Bounty Program scope.
- Bug bounty scope covers only the latest mainnet versions of the programs in the tiering table; developer tools, websites and domains are out of scope.
- The [program terms and conditions](https://www.metaplex.foundation/metaplex-bug-bounty-program-terms-and-conditions) govern eligibility and payment, and take precedence over this summary.

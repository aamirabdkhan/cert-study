---
status: draft
topic: ethical-hacking
tags: [kill-chain, recon]
humanized: true
created: 2026-09-14
---

# CEH v13 — Miss-Log

One row per standalone fact. Trap: `inverted-order` | `swap` | `scope` | `blank` | `careless`. Status: `active` → `retired` after two clean review passes.

## Tally
- Active: 26 · Retired: 0 · Most common this week: `blank` (new terms, Day 1)

## Day 1 — Module 01 gaps (2026-09-14)

| Date | Fact | Module | Trap | Status |
|---|---|---|---|---|
| 2026-09-14 | MAC address spoofing is classified as an **authentication** attack, not a confidentiality attack | [[Module 01 - Introduction to Ethical Hacking]] | swap | active |
| 2026-09-14 | Bit-flipping is an **integrity** attack: flip ciphertext bits for a predictable plaintext change, no decryption needed | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | DDoS = distributed DoS (many compromised sources/botnet flood one target) vs DoS (single source) | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | Smurf attack = ICMP echo to a broadcast address with the victim's spoofed source → amplification DoS | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | Fraggle attack = Smurf but with UDP echo (port 7) to broadcast instead of ICMP | [[Module 01 - Introduction to Ethical Hacking]] | swap | active |
| 2026-09-14 | SYN flood = send many TCP SYNs, never complete the handshake → exhaust the connection table | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | Teardrop = overlapping/malformed IP fragments that crash reassembly | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | Buffer overflow = write past a buffer's bounds to overwrite adjacent memory and hijack execution | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | Rootkit = malware that hides itself and gives persistent privileged (kernel) access | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | Clearing tracks = final hacking phase: delete/alter logs and artifacts to avoid detection | [[Module 01 - Introduction to Ethical Hacking]] | inverted-order | active |
| 2026-09-14 | Alternate Data Streams (ADS) = NTFS feature to hide data behind a file's secondary stream (malware hiding) | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | Banner grabbing = read a service's version banner from an open port to fingerprint OS/service | [[Module 01 - Introduction to Ethical Hacking]] | scope | active |
| 2026-09-14 | Ping sweep = ICMP echo across an IP range to find live hosts | [[Module 01 - Introduction to Ethical Hacking]] | scope | active |
| 2026-09-14 | Session splicing = IDS evasion: split the payload across many tiny packets so signatures don't match | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | IDS evasion techniques = splicing, fragmentation, obfuscation/encoding, encryption, flooding | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | Non-electronic (non-technical) attacks = shoulder surfing, dumpster diving, social engineering | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | Pseudonymous footprinting = gathering info while hiding behind a fake identity/anonymizer | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | Crossover Error Rate (CER) = biometric point where FAR = FRR; **lower CER = more accurate** | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | Insider attack types = sabotage, IP/data theft, fraud, espionage; disgruntled insider = biggest threat | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | Pentest phases = pre-attack (recon/planning) → attack (scan, gain, escalate, maintain) → post-attack (clear, report) | [[Module 01 - Introduction to Ethical Hacking]] | inverted-order | active |
| 2026-09-14 | MITRE ATT&CK = matrix of adversary **tactics** (the why/goal) and **techniques** (the how); post-compromise behavior | [[Module 01 - Introduction to Ethical Hacking]] | swap | active |
| 2026-09-14 | COBIT = ISACA's IT **governance/management** framework (not a technical control) | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | 18 U.S.C. § 1029 = fraud with **access devices** (cards, passwords, codes) | [[Module 01 - Introduction to Ethical Hacking]] | swap | active |
| 2026-09-14 | 18 U.S.C. § 1030 = **Computer Fraud and Abuse Act (CFAA)** — unauthorized computer access | [[Module 01 - Introduction to Ethical Hacking]] | swap | active |
| 2026-09-14 | SLE = AV × EF · ALE = SLE × ARO (memorise both; ALE is annual) | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | XOR (⊕) outputs 1 only when inputs differ; basis of stream ciphers, OTP, and bit-flipping | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |

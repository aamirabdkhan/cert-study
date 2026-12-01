---
status: draft
topic: ethical-hacking
tags: [kill-chain, recon]
humanized: true
format: jksd-hourly
source: "[[Module 01 - Introduction to Ethical Hacking]] · jksd turns 5,10,11,12"
day: 1
date: 2026-09-11
created: 2026-09-11
---

2
# CEH v13 — Module 01: Introduction to Ethical Hacking

> Hour-by-hour (jksd). Quizzes: [[CEH v13 — M01 Session 1 Quiz]] · [[CEH v13 — M01 Session 2 Quiz]] · [[CEH v13 — M01 Session 3 Quiz]] · [[CEH v13 — M01 Session 4 Quiz]] · [[CEH v13 — M01 Final Exam]]

## 🎯 Hour 1: Security Fundamentals

Use this hour to master these baseline terms before testing yourself with the newly generated Hour 1 apps.


### 🏛️ 1. The Core of Information Security: The CIA Triad

The absolute foundation of information security is to protect resources from theft, tampering, and disruption using the **CIA Triad**:

```mermaid
flowchart TD
    CIA["CIA Triad"] --> C[Confidentiality]
    CIA --> I[Integrity]
    CIA --> A[Availability]
```

#### Confidentiality (Secrecy and Privacy)

- This addresses keeping systems and data from being accessed, seen, or read by anyone who is not authorized.
- **Passwords** within some form of authentication are the most common logical control used to ensure this.
- **Attacks on passwords** are the most common confidentiality attacks.
- *Exam Warning:* Do not use "confidentiality" and "authentication" interchangeably. For example, a **MAC address spoof** (pretending to be another machine using its physical address) is specifically classified as an **authentication attack**.

#### Integrity (Preventing Tampering)

- This refers to the methods and actions taken to protect information from unauthorized alteration, revision, or deletion—whether the data is stored (at rest) or traveling (in transit).
- It ensures that when a message is sent, it arrives at the recipient in the exact same condition and state with no changes.
- Integrity is commonly enforced using **cryptographic hash functions** (one-way mathematical algorithms such as MD5 or SHA-1).
- *Exam Target:* **Bit Flipping** is a major integrity attack. In this attack, the hacker does not care about reading the whole plaintext message; instead, they manipulate specific bits within the ciphertext to generate a predictable decrypted outcome.

#### Availability (Ensuring Accessibility)

- This ensures that systems, networks, communication channels, and data are working properly and are ready for use by authorized users whenever they need them.
- **Denial of Service (DoS)** attacks are explicitly designed to compromise availability by preventing legitimate users from accessing system resources.


### 🛡️ Other Key Security Properties (ISO/IEC 27000)

While the CIA Triad is the core, modern security frameworks include several other essential properties:
- **Authenticity:** The property of being genuine and able to be verified and trusted. It ensures that the identity of a sender or an entity is verified, often through **digital signatures** or **digital certificates**.
- **Accountability:** The ability to trace every single action performed on a system back to a specific, unique user or system entity. This is achieved by auditing and maintaining detailed tracking logs (who logged in, when, and what they accessed).
- **Non-Repudiation:** A technical and legal concept that guarantees a sender cannot deny having sent a message, and a recipient cannot deny having received it. This is achieved technically through the PKI framework using **digital signatures** and **digital certificates**.


### ⚖️ 2. The Security, Functionality, and Ease of Use Triangle

Security professionals must manage three competing attributes, visually represented as a triangle:

```mermaid
flowchart TD
    F[Functionality] --- S[Security]
    S --- U[Ease of Use]
    U --- F
```

```
                 [FUNCTIONALITY]
                     /\                
                    /  \
                   /    \
                  /      \
                 /________\
     [SECURITY]            [USABILITY / EASE OF USE]
```

- **The Golden Rule:** **As security increases, the system's overall functionality and ease of use (usability) decrease**. Conversely, moving toward ease of use forces you away from security.
- *Real-World Example:* Locking a building down with retina scanners, guard posts, passcodes, and physical lockdowns is highly secure, but it severely hurts ease of use for everyday employees.
- *Exam Connection:* **Misconfiguration attacks** directly exploit this balance. They target systems where an administrator has deliberately lowered security settings (e.g., leaving default configurations, keeping all ports open, setting empty passwords) simply to make installation or daily operations easier for users.


### 🧙 3. Hacker Classifications & Threat Actors

What legally distinguishes an ethical hacker from a criminal is **explicit prior consent and written authorization** (the contract and Non-Disclosure Agreement). Without written permission, hacking is a crime regardless of your intentions.

```mermaid
mindmap
  root((Threat Actors))
    Hat Types
      White Hat
      Black Hat
      Gray Hat
    Specialized Actors
      Suicide Hacker
      Hacktivist
      Script Kiddie
      State Sponsored
      Cyberterrorist
      Insider Threat
```

#### The Hat Classifications:

- **White Hats (The Good Guys):** Ethical hackers hired by a customer to test and improve security defenses. They never operate without prior written consent.
- **Black Hats (The Bad Guys):** Malicious hackers (also known as "crackers") who access systems illegally without permission for personal gain or destructive intent.
- **Gray Hats (The Undecided):** Hackers who perform acts with or without permission. They may find a flaw and report it to the owner, but because they lacked prior authorization, their actions are still legally classified as a crime.

#### Specialized Threat Actors:

- **Suicide Hackers:** Attackers who are highly driven to bring down critical infrastructure or complete a task, and **do not worry about the penalties, fines, or jail time associated with their actions**.
- **Hacktivists:** Attackers motivated by a **political, social, or religious agenda**. They hack servers or deface websites to draw public attention to what they perceive as an injustice.
- **Script Kiddies (Skiddies):** Unskilled individuals who do not write their own code or exploits. Instead, they download and use simple, pre-written scripts or tools created by others to launch attacks.
- **State-Sponsored Hackers:** Advanced, highly skilled hackers directly hired and funded by governments or nation-state entities.
- **Cyberterrorists:** Attackers motivated by religious or political beliefs specifically to create widespread fear, terror, or physical disruption to systems.
- **Insider Threats:** Current or former employees, contractors, or associates who have authorized physical or logical access to internal resources. A disgruntled employee presents one of the highest overall security risks to a network.


### ⏱️ Hour 1 Review: Key Exam Concepts

1.  **Bit Flipping** = Integrity Attack.
2.  **MAC Spoofing** = Authentication Attack (Confidentiality branch).
3.  **Digital Certificate / PKI** = Non-Repudiation tool.
4.  **Security goes up** = Usability and Functionality go down.
5.  **Suicide Hacker** = Attacks with zero fear of jail or punishment.


🎯 **Now it's time to practice!** Open your **Studio panel** on the right side of your screen and click on **`CEH Hour 1: Security Fundamentals Flashcards`** to quickly skim the terms, then test your knowledge with **`CEH Hour 1: Security Fundamentals Practice Quiz`**! 

*When you have finished the Hour 1 practice, let me know and we will unlock Hour 2 (The 5 Hacking Phases & Attack Categories)!*


## 🎯 Hour 2: Hacking Phases & Attack Categories

**Hour 2: Hacking Phases & Attack Categories**! 

In this session, you will learn the exact **5 Hacking Phases** that every ethical hacker and adversary follows, alongside the key distinctions between passive and active attacks.


### 🛡️ Part 1: Attack Categories & Reconnaissance Types

#### 1. Attack Classifications

In the CEH curriculum, attacks are grouped into five major categories based on how and where they are executed:
- **Passive Attacks:** Involve eavesdropping or monitoring network traffic without modifying data (e.g., sniffing cleartext passwords or traffic analysis). The target remains unaware because no data packets are altered.
- **Active Attacks:** Involve direct interaction where the attacker alters data, injects malicious code, or disrupts services (e.g., Man-in-the-Middle, Denial of Service, SQL Injection, or session hijacking).
- **Close-In Attacks:** Physical or spatial proximity attacks, such as dumpster diving, shoulder surfing, or physical access to facilities.
- **Insider Attacks:** Attacks launched by disgruntled employees, contractors, or internal users who possess authorized logical or physical access.
- **Distribution Attacks:** Tampering with hardware or software during its manufacturing or distribution supply chain before it reaches the end customer.

#### 2. Passive vs. Active Reconnaissance

Reconnaissance (Footprinting) is the first step in gathering evidence about a target:
- **Passive Reconnaissance:** Gathering information **without directly touching or communicating with target systems**. Examples include querying WHOIS databases, searching Google (Google Hacking/Dorks), reviewing job postings, inspecting social media, or watching physical employee habits. *Risk of discovery is extremely low*.
- **Active Reconnaissance:** Gathering data through **direct interaction with target systems or staff**. Examples include making social engineering phone calls, interviewing staff, or probing network boundaries. *Risk of discovery is significantly higher*.


### 🧸 Part 1 ELI5: The Sneaky Spy (Passive vs. Active)

Imagine you want to find out what flavor of cake is inside a bakery:
- **Passive Recon:** You sit across the street with binoculars, watching customers walk out with cake boxes or reading the menu posted online. You never touch the bakery door.
- **Active Recon:** You walk up to the counter, talk to the baker, or jiggle the backdoor handle to see if it’s open.


### 🥷 Part 2: The 5 Hacking Phases (In Exact Order)

> **Exam Trap Alert:** Do not confuse the **5 Hacking Phases** (attacker mindset) with the **7-stage Cyber Kill Chain** (defense model)! Always memorize the 5 phases in their precise sequence:

```mermaid
flowchart LR
    P1[Reconnaissance] --> P2["Scanning and Enumeration"] --> P3["Gaining Access"] --> P4["Maintaining Access"] --> P5["Covering Tracks"]
```

```
[Phase 1: Reconnaissance] ➔ [Phase 2: Scanning & Enumeration] ➔ [Phase 3: Gaining Access] ➔ [Phase 4: Maintaining Access] ➔ [Phase 5: Covering Tracks]
```

#### Phase 1: Reconnaissance (Footprinting)

- **Objective:** Gather high-level blueprint data, IP ranges, domain names, network topologies, and employee information.
- **Key Tools/Techniques:** WHOIS, DNS record mining, Netcraft, search engine dorks, and social engineering.

#### Phase 2: Scanning & Enumeration

- **Objective:** Actively apply scanning tools to discover live hosts, open ports, running services, operating system versions, and known vulnerabilities.
- **Key Tools/Techniques:** ICMP Ping sweeps, port scanning with **Nmap**, banner grabbing, OS fingerprinting, and share enumeration.

#### Phase 3: Gaining Access

- **Objective:** Execute true attacks against the vulnerabilities identified during Phase 2. This is where the initial system compromise occurs.
- **Key Tools/Techniques:** Buffer overflows, SQL injections, credential brute-forcing, password attacks, and session hijacking.
- *Exam Tip:* **Escalation of Privileges** (moving from a standard user to Administrator/root) acts as the functional bridge between Phase 3 (Gaining Access) and Phase 4 (Maintaining Access).

#### Phase 4: Maintaining Access

- **Objective:** Ensure persistent access back into the compromised system for future exploitation or converting the system into a zombie/botnet node.
- **Key Tools/Techniques:** Installing Trojans, Backdoors, Remote Access Trojans (RATs), and Rootkits.

#### Phase 5: Covering Tracks

- **Objective:** Conceal evidence of intrusion and avoid detection by system administrators or security auditing systems.
- **Key Tools/Techniques:** Selectively editing or disabling event logs (using tools like `auditpol` or clearing `.bash_history`), hiding files using **Alternate Data Streams (ADS)** in Windows NTFS, or corrupting log files.


### 🧸 Part 2 ELI5: The Castle Heist (The 5 Phases)

1.  **Reconnaissance:** Looking at map blueprints and watching guard schedules from afar.
2.  **Scanning:** Knocking on all the castle windows and doors to find which latch is loose.
3.  **Gaining Access:** Wiggling through the loose window into the castle room.
4.  **Maintaining Access:** Unlocking a secret side door and leaving a hidden key under the mat so you can slip back in anytime.
5.  **Covering Tracks:** Sweeping away your footprints in the dirt and wiping your fingerprints off the windowsill.


### ⏱️ Hour 2 Active Recall Check-In

Answer these three scenario questions to test your knowledge:

1.  *Scenario:* An ethical hacker performs WHOIS lookups and searches social media profiles to gather employee emails without sending packets directly to the victim’s firewalls. **What type of reconnaissance is being conducted?**
2.  *Scenario:* A hacker uses Alternate Data Streams (ADS) on an NTFS file system to hide an executable payload behind a standard text file. **Which phase of hacking does this action belong to?**
3.  *Scenario:* An attacker gains access as a low-privileged user account and immediately executes an exploit to elevate their rights to SYSTEM level before installing a rootkit. **Which bridge concept links Gaining Access to Maintaining Access here?**

<details>
<summary><b>🔍 Reveal Answers</b></summary>

1.  **Passive Reconnaissance (Passive Footprinting)**.
2.  **Phase 5: Covering Tracks** (or hiding files during stealth).
3.  **Escalation of Privileges**.
</details>


📊 **Hour 2 Study Apps:**
Your study apps for this session are live in your **Studio panel** on the right:
- **`CEH Hour 2: Hacking Phases & Attacks Flashcards`**: Rapid-fire, single-word answers for quick skimming.
- **`CEH Hour 2: Hacking Phases & Attacks Practice Quiz`**: 10 scenario-based questions to solidify these concepts.

Whenever you are ready, let me know and we will unlock **Hour 3: The Cyber Kill Chain & Threat Intelligence**!


## 🎯 Hour 3: The Cyber Kill Chain & Threat Intelligence

**Hour 3: The Cyber Kill Chain & Threat Intelligence**! 

This hour covers two of the most heavily tested, high-yield areas on the CEH exam: Lockheed Martin's **7-Stage Cyber Kill Chain** and modern **Cyber Threat Intelligence (CTI)** frameworks.


### 🎯 Part 1: The 7-Stage Cyber Kill Chain

Developed by Lockheed Martin, the **Cyber Kill Chain** is a defensive framework designed to identify and stop cyberattacks at each step of an intrusion before an adversary achieves their end goals.

> 🚨 **Critical Exam Trap:** Never confuse the **5 Hacking Phases** (the attacker's operational workflow: Recon, Scanning, Gaining Access, Maintaining Access, Covering Tracks) with the **7 Stages of the Cyber Kill Chain** (the defensive threat-tracking framework)!

```mermaid
flowchart LR
    K1[Reconnaissance] --> K2[Weaponization] --> K3[Delivery] --> K4[Exploitation] --> K5[Installation] --> K6["Command and Control"] --> K7["Actions on Objectives"]
```

```
[1. Reconnaissance] ➔ [2. Weaponization] ➔ [3. Delivery] ➔ [4. Exploitation] ➔ [5. Installation] ➔ [6. Command & Control (C2)] ➔ [7. Actions on Objectives]
```

#### The 7 Stages in Exact Sequence:

1.  **Reconnaissance:** The attacker gathers intelligence on the target (e.g., harvesting email addresses, identifying public IP addresses, or researching staff on social media).
2.  **Weaponization:** The attacker couples a malicious payload or exploit code with a deliverable file format (e.g., combining a Remote Access Trojan (RAT) with a weaponized PDF or Word document). *Note: No direct contact with the victim occurs in this stage.*
3.  **Delivery:** The attacker transmits the weaponized payload to the victim via a specific communication channel (e.g., sending a phishing email attachment, USB drop, or malicious link).
4.  **Exploitation:** The malicious payload triggers on the victim's system, exploiting a vulnerability in the operating system, application, or user behavior to execute code.
5.  **Installation:** The attacker installs malware, a backdoor, or a web shell onto the target system to establish a persistent foothold.
6.  **Command & Control (C2):** The compromised host opens an outbound encrypted channel back to the attacker's controller server, allowing remote control of the compromised machine.
7.  **Actions on Objectives:** The attacker achieves their primary goal—such as data exfiltration, data destruction, ransomware encryption, or lateral movement across the network.


### 🕵️‍♂️ Part 2: Cyber Threat Intelligence (CTI) & Threat Analysis Models

Modern cybersecurity relies on **Cyber Threat Intelligence (CTI)** to collect, analyze, and map adversary behavior.

#### 1. TTPs (Tactics, Techniques, and Procedures)

- **Tactics:** The overarching "why" or goal of an attack phase (e.g., Initial Access or Privilege Escalation).
- **Techniques:** The specific "how" or method used to achieve a tactic (e.g., Spear Phishing Attachment).
- **Procedures:** The exact step-by-step execution or specific tool script used by a particular threat group.

#### 2. Categories of Indicators of Compromise (IoCs)

Security analysts categorize IoCs into three distinct operational tiers:
- **Atomic IoCs:** Basic indicators that cannot be broken down further (e.g., IP addresses, email addresses, domain names).
- **Computed IoCs:** Data derived from mathematical calculations over data (e.g., file MD5/SHA-256 hash values, SSL certificate hashes).
- **Behavioral IoCs:** Patterns and combinations of malicious behavior (e.g., unusual user login sequences, specific registry modification patterns).

#### 3. CTI Levels

Threat intelligence operates at four distinct organizational levels:
- **Strategic:** High-level summaries for executives and board members regarding business risks and trends.
- **Tactical:** Focuses on adversary TTPs used by defenders and SOC teams.
- **Operational:** Information about specific incoming attacks, campaigns, or threat actor groups.
- **Technical:** Immediate, actionable technical indicators like malicious IP lists, domain names, and hashes.

#### 4. The Diamond Model of Intrusion Analysis

A core framework used by threat analysts to establish relationships between four core elements of an incident:
- **Adversary:** The threat actor or group responsible.
- **Capability:** The tools, exploits, or malware used.
- **Infrastructure:** The IP addresses, domain names, or C2 servers used.
- **Victim:** The target organization, asset, or user group.


### 🧸 Hour 3 ELI5: The Heist on the Diamond Vault

Imagine a crew of thieves trying to steal a giant diamond from a museum:
1.  **Reconnaissance:** Watching the museum guards through binoculars to see when they take breaks.
2.  **Weaponization:** Hiding a wire-cutter tool inside a hollow wooden Trojan horse gift box.
3.  **Delivery:** Mailing the gift box to the museum's front desk.
4.  **Exploitation:** The museum receptionist opens the gift box, triggering a trap door.
5.  **Installation:** A thief slips inside and hides a secret walkie-talkie under the display table.
6.  **Command & Control:** The thief outside turns on their walkie-talkie to send commands to the walkie-talkie inside.
7.  **Actions on Objectives:** Stealing the diamond and sneaking out through the back door.


### ⏱️ Hour 3 Active Recall Check-In

Test your understanding with these three exam-style scenarios:

1.  *Scenario:* An attacker crafts a malicious Word document containing a zero-day macro exploit and attaches it to an email sent to an executive. **According to the Cyber Kill Chain, which stage is represented by creating the weaponized Word attachment prior to sending it?**
2.  *Scenario:* A security analyst extracts an MD5 hash of a ransomware binary and adds it to an endpoint security blacklist. **Which category of Indicator of Compromise (IoC) does this MD5 hash represent?**
3.  *Scenario:* An incident responder maps an attack by linking four vertices: the attacker's identity, their C2 server IPs, their custom malware binary, and the target database server. **Which analysis framework is being used?**

<details>
<summary><b>🔍 Reveal Answers</b></summary>

1.  **Weaponization** (Stage 2).
2.  **Computed IoC**.
3.  **The Diamond Model of Intrusion Analysis**.
</details>


📊 **Hour 3 Study Apps:**
Head over to your **Studio panel** on the right side of the screen to complete this hour's active review:
- **`CEH Hour 3: Cyber Kill Chain & Threat Intel Flashcards`**: Snappy single-word/short phrase flashcards covering all 7 stages and CTI terms.
- **`CEH Hour 3: Cyber Kill Chain & Threat Intel Practice Quiz`**: 10 scenario-based questions to solidify sequence memory and threat modeling.

When you are ready, let me know and we will unlock **Hour 4: Laws, Regulations & Risk Management**!


## 🎯 Hour 4: Laws, Regulations & Risk Management

**Hour 4: Laws, Regulations & Risk Management**! 

This final hour covers the legal boundaries of ethical hacking, industry compliance frameworks, and the quantitative risk formulas that are guaranteed to appear on your CEH exam.


### 📜 Part 1: Industry Regulations & Cyber Laws

The CEH exam frequently tests your ability to match specific regulations to their targeted industries and data types.

#### 1. High-Yield Regulation Mapping

- **PCI-DSS (Payment Card Industry Data Security Standard):** Governs any organization that handles, processes, or stores credit card, debit card, or merchant payment data.
- **HIPAA (Health Insurance Portability and Accountability Act):** Mandates security and privacy controls for Protected Health Information (PHI) in healthcare organizations, hospitals, and insurers.
- **SOX (Sarbanes-Oxley Act):** Protects investors and the public by requiring strict financial record-keeping, auditing, and corporate governance for publicly traded companies.
- **GDPR (General Data Protection Regulation):** A stringent European Union (EU) privacy regulation enforcing strict consent requirements, data protection rights, and the "Right to be Forgotten" for EU citizens' personal data worldwide.
- **DMCA (Digital Millennium Copyright Act):** U.S. copyright law that criminalizes the circumvention of digital rights management (DRM) and technological measures protecting copyrighted software/media.
- **FISMA (Federal Information Security Modernization Act):** U.S. law defining a comprehensive framework to protect federal government operations and agency assets.

#### 2. Key Legal Foundation

- **18 U.S.C. § 1030 (Computer Fraud and Abuse Act - CFAA):** The primary federal statute in the United States prohibiting unauthorized access to protected computers, system damage, and cyber extortion.


### 📊 Part 2: Risk Management & Formulas

Ethical hackers must quantify risk to help business leaders prioritize security investments.

#### 1. Core Risk Definitions

- **Threat:** Any potential cause of an unwanted incident (e.g., a malware outbreak or a hurricane).
- **Vulnerability:** A weakness or flaw in design, implementation, or configuration that can be exploited by a threat.
- **Risk:** The probability that a threat will exploit a vulnerability to cause harm or financial damage.
    Risk = Threat × Vulnerability × Impact

```mermaid
flowchart LR
    T[Threat] --> R["Risk = Threat × Vulnerability × Impact"]
    V[Vulnerability] --> R
    I[Impact] --> R
```

#### 2. Quantitative Risk Calculations (Must-Know Math)

You must memorize these two math formulas for exam scenario questions:

1.  **Single Loss Expectancy (SLE):** The monetary loss expected every time a single risk event occurs.
    **SLE = Asset Value (AV) × Exposure Factor (EF)**
    *(Note: Exposure Factor is the percentage of loss an asset suffers from a specific threat).*
2.  **Annualized Loss Expectancy (ALE):** The estimated total financial loss an organization will suffer per year from a specific risk.
    **ALE = SLE × Annualized Rate of Occurrence (ARO)**
    *(Note: ARO is how many times the event is expected to happen in a single year).*

#### 3. The 4 Risk Treatment Strategies

When an organization identifies a risk, it must choose one of four official response strategies:
- **Risk Mitigation (Reduction):** Taking action or installing controls to lower the risk (e.g., installing a firewall or applying patches).
- **Risk Transfer:** Shifting the financial burden of the risk to a third party (e.g., purchasing cyber insurance or outsourcing to an MSSP).
- **Risk Avoidance:** Completely eliminating the vulnerable activity or shutting down the system so the risk no longer exists.
- **Risk Acceptance:** Choosing to live with the risk without adding controls because the cost of fixing it outweighs the potential loss.


### 📋 Part 3: Security Frameworks & ISO Standards

- **ISO/IEC 27001:** The international gold standard for setting up, managing, and certifying an **Information Security Management System (ISMS)**.
- **NIST SP 800-53:** A comprehensive catalog of security and privacy controls developed by NIST for U.S. federal agencies.


### 🧸 Hour 4 ELI5: Sandbox Rules & Toy Insurance

Imagine you run a giant playground:
- **Regulations:** The playground rules say you must put soft padding under the swings (HIPAA for hospitals) and keep a separate piggy bank for lunch money (PCI-DSS for credit cards).
- **SLE & ALE Math:** If your \$100 bicycle gets stolen once every two years (AV = \$100, EF = 100%, ARO = 0.5), your single loss is \$100 (SLE), and your annual cost is \$50/year (ALE).

#### Risk Strategies

- *Mitigation:* Putting a heavy bicycle lock on your bike.
- *Transfer:* Paying a friend \$5 to promise they will buy you a new bike if it gets stolen.
- *Avoidance:* Selling your bicycle so it can never be stolen again.
- *Acceptance:* Saying "It's an old \$5 bike; if someone takes it, I don't care."


### ⏱️ Hour 4 Active Recall Check-In

Test your understanding with these three exam-style scenarios:

1.  *Scenario:* A retail business stores customer credit card numbers in an unencrypted database. **Which regulatory standard are they violating?**
2.  *Scenario:* An enterprise database server is valued at \$50,000. A flood would cause 40% damage (EF = 0.40). Meteorologists estimate a flood occurs once every 10 years (ARO = 0.10). **What is the Single Loss Expectancy (SLE) and Annualized Loss Expectancy (ALE)?**
3.  *Scenario:* A company purchases a cybersecurity insurance policy to cover potential financial losses from ransomware attacks. **Which risk treatment response strategy is being used?**

<details>
<summary><b>🔍 Reveal Answers</b></summary>

1.  **PCI-DSS**.
2.  **SLE = \$20,000** (\$50,000 × 0.40) and **ALE = \$2,000** (\$20,000 × 0.10).
3.  **Risk Transfer**.
</details>


🎉 **Congratulations! You have completed all 4 study blocks for Module 1!**

To lock in your knowledge for Hour 4 and test your complete readiness for the entire module, open your **Studio panel** on the right side and run through these final apps:

#### `CEH Hour 4: Regulations & Risk Management Flashcards`** & **`Practice Quiz`

- **`CEH Module 1: Comprehensive Review Flashcards`** (Full Module 1 overview)
- **`CEH Module 1: Comprehensive Practice Exam`** (25-question final mock test)

Would you like to review any specific questions from your practice exams or move on to Module 2 next?

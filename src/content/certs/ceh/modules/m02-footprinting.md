---
status: draft
topic: osint
tags: [recon, osint]
humanized: true
format: jksd-hourly
source: "courseware M02.pdf + CEH STUDY NOTES · NotebookLM (simple-language)"
day: 2
date: 2026-09-14
created: 2026-09-12
---

# CEH v13 — Module 02: Footprinting and Reconnaissance

> Hour-by-hour (jksd), simple-language. Dense module (4 Hours, roadmap Days 2–3).
> Quizzes: [[CEH v13 — M02 Session 1 Quiz]] · [[CEH v13 — M02 Session 2 Quiz]] · [[CEH v13 — M02 Session 3 Quiz]] · [[CEH v13 — M02 Session 4 Quiz]] · [[CEH v13 — M02 Final Exam]]

## 🎯 Hour 1: Core Footprinting Fundamentals & OSINT

### 1. Session Introduction & Objectives

Welcome to **Hour 1** of your review for **Module 02: Footprinting and Reconnaissance**. Before an ethical hacker or attacker tries to enter a target computer system, they must gather background information [footprinting] during the initial planning stage [reconnaissance]. On certification exams, this planning stage is known as the most time-consuming phase, often taking weeks or even months to map out network boundaries.

#### Hour 1 Learning Objectives

1. **Understand the 3 Main Pre-Attack Steps**: Learn how to tell the difference between background research [footprinting], testing open doors [scanning], and grabbing secret lists [enumeration].
2. **Memorize the 7 Target Data Items**: Remember the exact pieces of company information collected during initial background research.
3. **Spot the 2 Information Gathering Modes**: Compare quiet research [passive footprinting] with talking to real people to get secrets [active information gathering].
4. **Master Public Search Tricks**: Learn how to use special search engine commands [Google Advanced Search Operators] like `site:`, `inurl:`, `cache:`, and `link:`.
5. **Use Visual Map Software**: Understand how connection-mapping software [Maltego] uses automated search scripts [transforms] to draw visual charts [graphs] linking servers, domains, and people.

---

### 2. Core Technical Concept Breakdown

#### Sub-Concept 1: The 3 Main Pre-Attack Steps (Footprinting vs. Scanning vs. Enumeration)

The exam divides early attack steps into three distinct levels:

1. **Background Research [Footprinting]**: The very first step where an attacker gathers as much public information as possible about a target without directly touching or harming their private systems. This phase takes the longest time, often lasting from weeks to months.
2. **Testing Open Doors [Scanning]**: The second step where an attacker sends active network signals to find live computers, open communication doors [ports], and system weak spots [vulnerabilities]. This step directly touches target systems.
3. **Grabbing Secret Lists [Enumeration]**: The third step where an attacker makes an active connection to target hosts to extract specific internal resources, such as user account names, shared folders, and network paths.

```
[ Planning Stage / Reconnaissance (Weeks to Months) ]
       │
       ├──► 1. Background Research [Footprinting] (Quiet data collection; no direct touch)
       ├──► 2. Testing Open Doors [Scanning] (Active signals to find live hosts & open ports)
       └──► 3. Grabbing Secret Lists [Enumeration] (Direct connections to steal user/share lists)
```

> ⚠️ **Difference-Rule Warning**: 
> * **Background research [Footprinting]** collects baseline external information (like website names and staff emails) without touching private host applications.
> * **Testing open doors [Scanning]** discovers live computers, open network doors [ports], and running operating systems.
> * **Grabbing secret lists [Enumeration]** MUST make a direct, active connection to target services to pull out specific internal details like usernames, shared network folders, and routing tables.

> ❌ **Critical Exam Trap**: Exam questions often describe a story like *"Maria browses Super Security LLC's public corporate website to find employee email addresses."* Do not select **Enumeration** or **Scanning**—this is strictly **Background research [Footprinting]** because she is only looking at public web pages without probing security controls or connecting to private databases.

---

#### Sub-Concept 2: The 7 Target Items Collected During Background Research [Footprinting]

During initial background research [footprinting], an ethical hacker systematically collects seven main pieces of target information:
1. **[Domain Name]**: The official website name and sub-names.
2. **[IP Addresses]**: The digital addresses assigned to the target's computers.
3. **[Namespaces]**: The internal naming structure used by domain servers.
4. **[Employee Information]**: The names and job positions of company workers.
5. **[Phone Numbers]**: Direct phone extensions and office support lines.
6. **[E-mails]**: Email formats used across the organization.
7. **[Job Information]**: Tech job postings that reveal the company's software brands, hardware tools, and security setups.

---

#### Sub-Concept 3: Quiet Research [Passive Footprinting] vs. Direct Contact [Active Information Gathering]

Information collection is divided into two operational modes:

- **Quiet Research [Passive Footprinting]**: Gathering information without touching target servers or talking directly to company personnel.
- *Example*: Looking at public web pages, viewing archived web backups, or checking public domain registration records.
- **Direct Contact [Active Information Gathering]**: Extracting sensitive secrets by directly talking to company employees using sneaky questions or trickery [social engineering].
- *Example*: Calling an employee on the phone and pretending to be tech support to trick them into giving away internal secrets.

> ⚠️ **Difference-Rule Warning**: Reading public websites on your computer is **Quiet Research [Passive Footprinting]** because your web traffic looks completely normal. Directly contacting workers to get secret information is classified as **Direct Contact [Active Information Gathering]**.

---

#### Sub-Concept 4: Public Search Tricks [Google Advanced Search Operators]

Special search keywords allow ethical hackers to locate hidden web pages and unlinked files:

| Search Trick [Operator] | Plain Explanation | Example Syntax |
| :--- | :--- | :--- |
| `site:` | Restricts search results strictly to one specified website domain. | `site:targetcompany.com` |
| `inurl:` | Finds web pages containing a specific word inside their web address link. | `inurl:admin` or `inurl:login` |
| `cache:` | Displays the saved backup copy of a web page stored on search engine servers. | `cache:targetcompany.com` |
| `link:` | Finds outside web pages that contain a link pointing back to a target website. | `link:targetcompany.com` |

> ❌ **Critical Exam Trap**: If an exam question asks which search keyword limits results strictly to a single targeted website domain, the correct answer is `site:`. Do not confuse `site:` with `inurl:` (which searches for words inside the web address path) or `link:` (which searches for external pages pointing to the site).

---

#### Sub-Concept 5: Visual Map Tools [OSINT Link Analysis with Maltego]

Gathering public information [Open Source Intelligence / OSINT] uses smart tools to connect separate pieces of data:

- **Node Connection Graphs [Graph-Based Visualization]**: Displays people, websites, and server numbers as connected dots on a screen.
- **Automated Search Scripts [Transforms]**: Custom computer programs that query domain databases, search engines, and social networks to find hidden connections.
- **Relationship Mapping**: Shows real-world connections between staff members, email addresses, web domains, and computer networks.
- **IBM Security i2 Analyst's Notebook**: An alternate investigation tool based on a people-and-object pattern framework [Entity-Link-Property / ELP methodology], commonly used by law enforcement and fraud investigators.

> ⚠️ **Difference-Rule Warning**: 
> * **Maltego** uses **automated search scripts [transforms]** to draw visual node graphs connecting web addresses, server numbers, and staff names.
> * **IBM Security i2 Analyst's Notebook** relies on **ELP methodology** to analyze crime patterns for government agencies.

---

### 3. Everyday ELI5 Analogy

Imagine you are a detective inspecting a secure office building:

- **Quiet Background Research [Passive Footprinting]**: Sitting in a car across the street with binoculars. You read the company sign, write down phone numbers printed on delivery vans, and check public property records. You never touch the building or talk to anyone.
- **Direct Contact Research [Active Information Gathering]**: Putting on a fake uniform, walking up to the receptionist, and chatting them up to trick them into giving you an internal phone extension list.
- **Testing Open Doors [Scanning]**: Walking around the building at night and testing every door handle and window latch to see if any are unlocked.
- **Grabbing Secret Lists [Enumeration]**: Unlocking a door, stepping inside, opening a filing cabinet, and copying down the list of employee names and safe codes.

---

### 4. Active Recall Check-In

#### Scenario 1

An auditor is searching for hidden login pages on a target company's website. She types `site:example.com inurl:login` into a search engine. Later, she uses special software to draw a visual chart showing connections between the company's web domain, domain owner records, and staff email addresses using automated query scripts [transforms].

- **Question A**: What type of footprinting is the auditor performing during the search engine query?
- **Question B**: Which visual map tool is being used to draw the connection chart using automated search scripts [transforms]?

#### Scenario 2

A penetration tester performs three tasks:
1. Reading job postings on recruitment boards to see what software brands the target company uses.
2. Sending probing signals to network addresses to discover live computers and open entry doors [ports].
3. Connecting directly to a shared folder service on port 445 to dump internal user account names.

- **Question**: How are these three tasks categorized across the pre-attack steps?

#### Scenario 3

A security officer wants to view a web page that was taken down by a webmaster yesterday during a security incident. Which Google search keyword should be used to see the saved backup copy stored on search engine servers?

---

### 5. Reveal Answers

<details>
<summary>Click here to expand answer key & explanations</summary>

#### Scenario 1 Answers

- **Question A Answer**: **Quiet Research [Passive Footprinting]**. Browsing public search engine results does not touch or impact the target system directly.
- **Question B Answer**: **Maltego**. Maltego uses automated query scripts [transforms] to find public data connections and display them as visual node graphs.

#### Scenario 2 Answer

1. **Reading Job Postings**: **Background Research [Footprinting]** (specifically quiet research collecting job information).
2. **Sending Probing Signals**: **Testing Open Doors [Scanning]** (active probing to find live hosts and open ports).
3. **Connecting to Shared Folders**: **Grabbing Secret Lists [Enumeration]** (establishing active service connections to dump internal usernames and shares).

#### Scenario 3 Answer

- **Search Keyword**: `cache:`.
- **Explanation**: The `cache:` keyword pulls up the most recent saved backup copy [cached snapshot] of a web page stored on search engine servers, even if the live site is down.

</details>

---

### 6. Study Apps: Matching Practice

To reinforce these beginner concepts, try these study activities:

- 🎴 **Matching Flashcards**: Practice matching search engine commands (`site:`, `inurl:`, `cache:`, `link:`), the 7 target data items, and tool names (Maltego vs. Analyst's Notebook).
- 📝 **10-Question Active-Recall Quiz**: Complete the Hour 1 practice quiz to test your ability to distinguish background research [footprinting], open door testing [scanning], and secret list grabbing [enumeration] on exam scenarios!

---

## 🎯 Hour 2: Social Engineering Recon, Email Footprinting & WHOIS

### 1. Session Introduction & Objectives

Welcome to **Hour 2** of your review for **Module 02: Footprinting and Reconnaissance**. After learning how to gather public web information, this hour focuses on human trickery [social engineering], reading hidden email message details [email headers], and looking up official website owners [WHOIS domain registration]. On certification exams, understanding human vulnerabilities and email tracking tools is essential for identifying early attack vectors.

#### Hour 2 Learning Objectives

1. **Identify 6 Human Trickery Methods**: Learn the differences between casual questioning [elicitation], trading favors [quid pro quo], using free traps [baiting], fake story identity [pretexting], sneaking through doors [tailgating], and trickery in reverse [reverse social engineering].
2. **Deconstruct Email Hidden Information**: Understand how attackers scrape address lists [email harvesting], fake sender identities [email spoofing], and assume full user roles [email masquerading].
3. **Query Public Address Registries**: Use the official domain lookup tool [WHOIS protocol / RFC 3912] to find website owners, address blocks [IP ranges], and network routing IDs [Autonomous System Numbers / ASNs].

---

### 2. Core Technical Concept Breakdown

#### Sub-Concept 1: Human Trickery Methods [Social Engineering Vectors]

Human trickery [social engineering] relies on manipulating people into revealing confidential passwords or breaking security rules. Ethical hackers study six main human attack methods:

1. **Casual Questioning [Elicitation]**: Extracting secret information during a normal, friendly conversation without alerting the victim or revealing true intent.
2. **Trading a Favor [Quid Pro Quo]**: Promising a helpful service or benefit (like free IT assistance) in exchange for passwords or system access ("something for something").
3. **Using Free Gifts or Traps [Baiting]**: Leaving infected physical objects (like malicious USB thumb drives) in public areas or promising free software downloads to exploit human curiosity.
4. **Inventing Fake Stories [Pretexting]**: Creating a fake identity or made-up scenario to trick a victim into surrendering private data.
5. **Sneaking In Behind Someone [Tailgating / Piggybacking]**: Physically following an authorized worker through a locked door without scanning a badge.
6. **Trickery in Reverse [Reverse Social Engineering]**: A 3-step attack where the attacker makes the victim call them for help.

```
[ Trickery in Reverse / Reverse Social Engineering Steps ]
       │
       ├──► 1. Break Something [Sabotage]: Attacker creates or predicts a system problem.
       ├──► 2. Put Up Ads [Advertise]: Attacker distributes contact flyers offering emergency tech help.
       └──► 3. Help the Victim [Assistance]: The victim calls the attacker, giving them remote system control.
```

> ⚠️ **Difference-Rule Warning**: 
> * **Trading a favor [Quid Pro Quo]** promises an ongoing **service or assistance** (like fixing a slow computer) in trade for credentials. **Using free traps [Baiting]** offers a **tangible physical item or free digital gift** (or drops USB drives in parking lots).
> * In standard social engineering, the **attacker contacts the victim**. In **trickery in reverse [Reverse Social Engineering]**, the **victim contacts the attacker**.

> ❌ **Critical Exam Trap**: Exam questions often describe an attacker calling employees, pretending to be IT tech support, and offering a free software upgrade if the employee shares their password. This is strictly **Trading a favor [Quid Pro Quo]**, NOT Reverse Social Engineering, because the attacker initiated the phone call.

---

#### Sub-Concept 2: Email Hidden Details & Address Faking [Email Footprinting & Spoofing]

Inspecting raw email header information reveals the sender's true internet address, mail server paths, and software versions.

1. **Scraping Email Lists [Email Harvesting]**: Using automated computer bots to scrape public web pages and collect valid company email addresses.
2. **Fake Sender Addresses [Email Spoofing]**: Altering email header fields (like the `From:` line) to make an external message look like it came from an internal boss or trusted company.
3. **Impersonating a Worker [Email Masquerading]**: Taking over a person's complete identity or compromised email account to trick co-workers.

> ⚠️ **Difference-Rule Warning**: 
> * **Fake sender addresses [Email Spoofing]** only edits text inside email header lines without needing a real account password.
> * **Impersonating a worker [Email Masquerading]** is a broader identity takeover where the attacker uses real stolen account access.

> ❌ **Critical Exam Trap**: If an exam question asks *why* core email systems allow fake senders, the exact technical reason is that legacy email rules [Simple Mail Transfer Protocol / SMTP] were created without built-in sender proof [origin authentication].

---

#### Sub-Concept 3: Owner Lookup Service [WHOIS Protocol]

The **Owner Lookup Service [WHOIS Protocol]** is an official database lookup system:

- **Official Rule Standard**: WHOIS is defined under internet rules **RFC 3912** and presents records in plain text.
- **Database Results**: A WHOIS query reveals domain owners, technical support emails, registration dates, authoritative name servers, assigned network ranges [IP blocks], and network group numbers [Autonomous System Numbers / ASNs].
- **Global Internet Manager [IANA]**: The **Internet Assigned Numbers Authority [IANA]** oversees global IP address distribution and DNS root zones, while regional groups (like ARIN or RIPE) maintain local WHOIS records.

```bash
### Command line example to look up domain owner and network details

whois targetcompany.com
```

> ⚠️ **Difference-Rule Warning**: 
> * **WHOIS (RFC 3912)** looks up public registration databases for domain owner contact info, IP blocks, and ASNs.
> * **Domain Name Translation [DNS]** turns web names into numbered IP addresses.

> ❌ **Critical Exam Trap**: When asked which protocol queries registration databases for domain owners, IP ranges, or Autonomous System Numbers, select **WHOIS**. Do not select **IANA**—IANA is the global management group, whereas **WHOIS** is the query protocol tool.

---

### 3. Everyday ELI5 Analogy

Think of an office building's security:

- **Trading a Favor [Quid Pro Quo]**: Someone standing outside the door offering you a free cup of coffee if you hold the security door open for them.
- **Using Free Traps [Baiting]**: Leaving a fancy, unlabelled gift box in the breakroom with a note that says "Free Tech Toys" to see who opens it.
- **Trickery in Reverse [Reverse Social Engineering]**: Unplugging the office printer, sticking a flyer on it that says "Call Bob for Fast Printer Repair," and waiting for the secretary to call Bob.
- **Fake Sender Addresses [Email Spoofing]**: Dropping a letter into a public mailbox with a fake printed logo and false return address on the envelope—the mail carrier delivers it because they only check the destination address.
- **Owner Lookup Service [WHOIS Protocol]**: Visiting city hall to look up who owns a property, who pays the property taxes, and what emergency contact phone number is on the deed.

---

### 4. Active Recall Check-In

#### Scenario 1

An attacker secretly disables a company's network printer, posts flyers advertising "Fast Emergency Printer Repairs," and waits for a frustrated office manager to call his phone number for help.

- **Question A**: Which human trickery method did the attacker use?
- **Question B**: What step of this attack occurred when the office manager called the attacker's phone number?

#### Scenario 2

An employee receives an email showing `From: CEO@company.com`, but the email actually came from an untrusted outside server.

- **Question A**: What specific attack was performed?
- **Question B**: What missing feature in legacy email rules [SMTP] allows this attack to happen?

#### Scenario 3

A security tester needs to find out who officially registered a company's domain name, along with their assigned network ranges [IP blocks] and network group numbers [ASNs], without contacting the client's servers directly.

- **Question**: Which RFC 3912 query protocol should the tester use?

---

### 5. Reveal Answers

<details>
<summary>Click here to expand answer key & explanations</summary>

#### Scenario 1 Answers

- **Question A Answer**: **Trickery in Reverse [Reverse Social Engineering]**. The attacker created a problem, advertised help, and waited for the victim to call.
- **Question B Answer**: The **Assistance Step** (where the victim actively contacts the attacker for help).

#### Scenario 2 Answers

- **Question A Answer**: **Fake Sender Addresses [Email Spoofing]**.
- **Question B Answer**: Legacy email rules [SMTP] lack built-in sender proof [origin authentication].

#### Scenario 3 Answer

- **Protocol**: **WHOIS** (documented under **RFC 3912**).
- **Explanation**: WHOIS queries public registry databases for registered domain owners, IP blocks, and Autonomous System Numbers [ASNs] without touching target host servers.

</details>

---

### 6. Study Apps: Matching Practice

To reinforce these beginner concepts before moving forward, use these study tools:

- 🎴 **Matching Flashcards**: Practice matching Trading a Favor vs. Free Traps [Quid Pro Quo vs. Baiting], Fake Sender Addresses [Email Spoofing], and WHOIS RFC 3912 definitions.
- 📝 **10-Question Active-Recall Quiz**: Take the Hour 2 practice quiz to test your ability to spot human trickery scenarios and domain lookup questions!

---

## 🎯 Hour 3: DNS Footprinting, Banner Grabbing & Firewalking

### 1. Session Introduction & Objectives

Welcome to **Hour 3** of your review for **Module 02: Footprinting and Reconnaissance**. After studying public web research and human trickery, this hour looks at technical network probing: reading internet address directory systems [DNS footprinting], collecting software identity messages [banner grabbing], and testing firewall security rules [firewalking]. On certification exams, these technical methods help ethical hackers discover specific software versions and test network security barriers [firewalls].

#### Hour 3 Learning Objectives

1. **Understand Internet Directory Lookup [DNS Resolution & Security]**: Learn the 8-step address lookup chain over **UDP Port 53**, fake address injection [DNS cache poisoning], and the exact security protections of domain security extensions [DNSSEC].
2. **Read Server Hello Messages [Banner Grabbing]**: Collect exact software version details across file transfer [FTP / Port 21], email delivery [SMTP / Port 25], and web browsing [HTTP / Port 80] using terminal tools [Telnet, Netcat, Nmap].
3. **Test Firewall Rules [Firewalking]**: Learn how testing packet countdown timers [Time-To-Live / TTL] can map firewall permission lists [Access Control Lists / ACLs] and identify open network ports [Layer 4 protocols].

---

### 2. Core Technical Concept Breakdown

#### Sub-Concept 1: Internet Directory Lookup [DNS Resolution], Address Faking, & DNSSEC

The **Internet Phonebook System [Domain Name System / DNS]** converts human-friendly website names (like `example.com`) into computer number addresses [IP addresses]. This service runs over **UDP Port 53**. If UDP Port 53 is blocked, website name lookups fail completely.

```
[ Client Browser ] ──(1. Query)──► [ Local Lookup Server / Recursive Resolver ]
                                           │
       ┌───────────────────────────────────┼───────────────────────────────────┐
       ▼ (2-3)                             ▼ (4-5)                             ▼ (6-7)
[ World Root Server ]             [ Top Domain (.com) Server ]        [ Master Owner Server ]
```

##### The 8-Step Address Lookup Chain [DNS Lookup Sequence]

1. A user types a website name into a browser; the request goes to a **Local Lookup Server [DNS Recursive Resolver]**.
2. The local lookup server asks a **World Root Server [DNS Root Nameserver]**.
3. The world root server replies with the address of a **Top-Level Domain Server [TLD Server]** (like `.com`).
4. The local lookup server asks the **Top-Level Domain Server**.
5. The top-level server replies with the address of the domain's **Master Owner Server [Authoritative Nameserver]**.
6. The local lookup server asks the **Master Owner Server**.
7. The master owner server returns the exact computer number address [IP address].
8. The local lookup server sends the number address to the browser so it can load the website.

##### Fake Address Poisoning & Security Extensions [DNSSEC]

- **Fake Address Poisoning [DNS Cache Poisoning]**: An attacker injects false computer addresses into a lookup server's memory [cache] to trick users into visiting fake, malicious websites.
- **Domain Security Extensions [DNSSEC]**: A set of security add-ons that attach digital signatures to directory records to prove they are authentic.

##### What DNSSEC Guarantees (And What It Does NOT)

1. **Sender Proof [Origin Authentication]**: Confirms directory answers came from the true master server.
2. **Data Tamper Proofing [Data Integrity]**: Ensures lookup records were not changed during transmission.
3. **Proof of Missing Names [Authenticated Denial of Existence]**: Cryptographically proves that a requested domain or record does not exist.

> ⚠️ **Difference-Rule Warning**: 
> * **DNSSEC** guarantees **Sender Proof [Origin Authentication]**, **Data Tamper Proofing [Data Integrity]**, and **Proof of Missing Names [Authenticated Denial of Existence]**.
> * **DNSSEC** explicitly does **NOT** provide **Uptime Protection [Availability]** (it does not stop overload attacks [DoS/DDoS]) or **Secret Encryption [Confidentiality]** (lookup traffic is not hidden).

> ❌ **Critical Exam Trap**: Exam questions often test the exact limits of DNSSEC. If an answer choice claims that DNSSEC *"encrypts user queries to keep them secret"* or *"guarantees server uptime,"* mark it false. DNSSEC provides origin authentication, data integrity, and authenticated denial of existence **ONLY**.

---

#### Sub-Concept 2: Reading Server Hello Messages [Banner Grabbing]

**Reading Server Hello Messages [Banner Grabbing]** is a service discovery technique where an ethical hacker connects to a service port to read its welcome message, software name, and exact version number.

##### Core Service Ports

- **File Transfer [FTP]**: **Port 21**
- **Email Transfer [SMTP]**: **Port 25**
- **Web Pages [HTTP]**: **Port 80**

##### Banner Grabbing Tools

- **Telnet**: Opens a simple text connection to a target port to read initial welcome banners.
- **Netcat (`nc`)**: A flexible command-line network tool used to read and write data across network sockets.
- **Nmap**: A network scanner that uses service version detection (`-sV`) to probe open ports automatically.

##### Operational Modes

- **Active Banner Grabbing**: The tester sends custom request packets (like an HTTP GET command or Telnet connection) directly to target ports to force a service version reply.
- **Passive Banner Grabbing**: The tester silently listens to network traffic or inspects error messages without sending custom probes.

> ⚠️ **Difference-Rule Warning**: 
> * **Checking Open Doors [Port Scanning]** only reveals if a port is **open**, **closed**, or **blocked [filtered]**.
> * **Reading Hello Messages [Banner Grabbing]** communicates directly with the service to learn the **exact application name, version number, and operating system build**.

> ❌ **Critical Exam Trap**: When asked which technique provides exact application version numbers running on ports 21, 25, and 80, select **Banner Grabbing**. Do not select general port scanning.

---

#### Sub-Concept 3: Firewall Testing with Countdown Timers [Firewalking]

**Firewall Testing with Countdown Timers [Firewalking]** is an active reconnaissance technique. It uses route-tracing logic [traceroute mechanics] and packet lifetime timers [Time-To-Live / TTL fields] to test firewall permission lists [Access Control Lists / ACLs] and find open service ports [Layer 4 protocols].

```
[ Attacker Host ] ──(Timer = N+1)──► [ Firewall Guard (Hop N) ] ──(Check Rules)──► [ Target Host ]
                                                   │                                   │
                                      (Blocked: Dropped Silently)           (Allowed: Timer Expires)
                                                                                       │
                                                                           ◄──(Expiration Notice)
```

##### The 3-Step Firewalking Sequence

1. **Count Hops to Firewall**: The tester runs a path check [traceroute] to find the exact hop count (N) to the perimeter firewall gateway.
2. **Craft Packet with Timer**: The tester sends a packet addressed to an internal computer behind the firewall. They set the packet's lifetime timer [IP TTL value] to **N+1\** (exactly one hop past the firewall) and target a specific service port.
3. **Evaluate the Return Message**:
- **If the Port is ALLOWED by Firewall Rules**: The firewall passes the packet through. The timer expires (TTL=0) at the next computer, which sends back an **Expiration Notice [ICMP Time Exceeded / Type 11]**. This proves the firewall allowed the port traffic through!
- **If the Port is BLOCKED by Firewall Rules**: The firewall drops the packet silently or sends a rejection notice. No expiration notice is received from behind the firewall.

> ⚠️ **Difference-Rule Warning**: 
> * **Path Tracing [Traceroute]** discovers general network hops by increasing TTL timers starting from 1.
> * **Firewall Testing [Firewalking]** sets the TTL timer explicitly to **N+1\** (one hop past the firewall) to see if specific **service ports [Layer 4 protocols]** can pass through gateway **permission lists [ACLs]**.

> ❌ **Critical Exam Trap**: Exam scenarios that describe *"testing packet movement through a firewall to an internal host using TTL values to map ACL rules"* point specifically to **Firewalking**.

---

### 3. Everyday ELI5 Analogy

- **DNS Directory & DNSSEC**: Think of DNS as a public phonebook desk. Asking for "Acme Corp" makes clerks look up master records to give you their street address. **Address Faking [DNS Cache Poisoning]** is a trickster replacing the index card on the clerk's desk with a fake address. **DNSSEC** is stamping an unforgeable wax seal on every card—clerks can verify the card hasn't been changed [data integrity] and came from city hall [origin authentication], but the seal does not keep people from reading over the clerk's shoulder [no confidentiality] or stop a crowd from blocking the office doors [no availability].
- **Reading Hello Messages [Banner Grabbing]**: Imagine walking up to customer service desks (Ports 21, 25, 80) and knocking on the counter. When the worker opens the door, they state, *"Hello, welcome to MailServer Version 3.2 on Windows Server 2022!"* You write down their exact name tag details.
- **Firewall Testing [Firewalking]**: Imagine a guard at a castle gate (Hop N). You throw a ball addressed to "Kitchen" (Port 80) with a timer set to ring 1 second AFTER passing the gate (TTL = N+1). If the guard's rulebook permits "Kitchen" mail, the ball passes through, the timer expires inside, and you hear a bell ring from behind the wall [ICMP Time Exceeded]. If the guard's rulebook blocks "Kitchen" mail, the guard intercepts the ball at the gate, so no bell rings from inside.

---

### 4. Active Recall Check-In

#### Scenario 1

An organization adds security extensions [DNSSEC] to its domain name servers. An auditor confirms that clients can verify sender proof [origin authentication] and detect tampered records [data integrity]. However, the auditor notes that lookup messages are not encrypted and servers can still be overwhelmed by traffic floods.

- **Question A**: Which security add-on was installed on the domain servers?
- **Question B**: Which two security features are explicitly NOT provided by this add-on?

#### Scenario 2

A security tester types `nc -vv 192.168.1.50 25` to connect to a company's mail server. The server responds with `220 mail.target.com ESMTP Postfix (Ubuntu)`.

- **Question A**: What reconnaissance technique was performed?
- **Question B**: Which service port and protocol were tested?

#### Scenario 3

A penetration tester finds that a perimeter firewall sits at hop 4 (N=4). She sends a test packet to an internal server with the lifetime timer [TTL value] set to 5 (N+1) on port 1433. Two seconds later, she receives an Expiration Notice [ICMP Time Exceeded] from an internal router behind the firewall.

- **Question**: What reconnaissance technique was executed, and what does the return message prove about the firewall's permission list [ACL]?

---

### 5. Reveal Answers

<details>
<summary>Click here to expand answer key & explanations</summary>

#### Scenario 1 Answers

- **Question A Answer**: **Domain Security Extensions [DNSSEC]**.
- **Question B Answer**: **Secret Encryption [Confidentiality]** and **Uptime Protection [Availability]**. DNSSEC does not encrypt traffic or prevent traffic overload attacks.

#### Scenario 2 Answers

- **Question A Answer**: **Active Banner Grabbing**.
- **Question B Answer**: **Port 25** running **Simple Mail Transfer Protocol [SMTP]**.

#### Scenario 3 Answer

- **Technique & Result**: **Firewall Testing with Countdown Timers [Firewalking]**.
- **ACL Finding**: The Expiration Notice [ICMP Time Exceeded] proves that the firewall's **permission list [ACL] allowed port 1433 traffic** to pass through the gateway to the internal network, where its TTL timer expired at hop 5.

</details>

---

### 6. Study Apps: Matching Practice

To reinforce these beginner technical concepts, use these study tools:

- 🎴 **Matching Flashcards**: Practice matching DNS lookup steps, DNSSEC security limits, core service ports (21, 25, 80), and Firewalking TTL rules.
- 📝 **10-Question Active-Recall Quiz**: Take the Hour 3 practice quiz to test your ability to evaluate DNSSEC traits, banner grabbing outputs, and Firewalking firewall scenarios under exam conditions!

---

## 🎯 Hour 4: Recon Tools & Evasion Techniques

### 1. Session Introduction & Objectives

Welcome to **Hour 4** of your review for **Module 02: Footprinting and Reconnaissance**. In this final session, you will learn about network monitoring tools, wireless signal readers, and tricks used to bypass network security guards [Intrusion Detection Systems / IDS]. On certification exams, understanding how security tools inspect network traffic—and how attackers manipulate packets to slip past those tools—is critical for both offensive testing and defensive audit questions.

#### Hour 4 Learning Objectives

1. **Master Network Guard Software [Snort Architecture & Modes]**: Learn the 3 working modes of Snort (Console Reader [Sniffer Mode], File Saver [Packet Logger Mode], and Rule Alert Guard [NIDS Mode]) and analyze rule syntax.
2. **Differentiate Text & Wireless Sniffers**: Compare command-line packet readers [tcpdump], wireless network monitors [Kismet], and encryption key crackers [Aircrack-ng].
3. **Deploy Helper Modules [Metasploit Auxiliary Modules]**: Understand payload-free testing scripts used for network sweeps and vulnerability checks.
4. **Master Network Guard Evasion [Network Evasion Mechanics]**: Learn how attackers bypass firewalls and sensors using packet splitting [IP Fragmentation], timer tricks [Insertion Attacks], and chopped traffic [Session Splicing].

---

### 2. Core Technical Concept Breakdown

#### Sub-Concept 1: Network Guard Software & Rule Syntax [Snort Architecture & Rules]

**Snort** is an open-source network traffic monitor [Network Intrusion Detection System / NIDS] and traffic blocker [Network Intrusion Prevention System / NIPS].

##### The 3 Operational Modes of Snort

1. **Console Reader Mode [Sniffer Mode]**: Reads live network packets off the wire and prints them directly onto the terminal screen.
2. **File Saver Mode [Packet Logger Mode]**: Captures network traffic and saves raw packet files directly to disk without checking rules.
3. **Rule Alert Guard Mode [NIDS Mode]**: Analyzes live traffic against a set of pattern rules to trigger alerts or drop bad traffic.

```
[ Incoming Network Traffic ]
             │
             ▼
     ┌───────────────┐
     │  Snort NIDS   │ ──► Compares against Rule Set
     └───────┬───────┘
             │
 ┌───────────┼───────────┐
 ▼           ▼           ▼
[ Sniffer ] [ Logger ]  [ Alert/Drop ]
(Console)   (Disk Log)  (Rule Action)
```

##### Snort Rule Structure

A Snort rule consists of two main sections: the **Rule Header** and **Rule Options**.

```bash
### Snort Rule Syntax Example

alert tcp any any -> 10.199.10.3 21 (msg: "FTP on the network!"; sid:1000010;)
```
- **Rule Header**: Defines the action (`alert`), network protocol (`tcp`), source address/port (`any any`), direction arrow (`->`), and destination address/port (`10.199.10.3 21`).
- **Rule Options**: Written inside parentheses; defines metadata, alert messages (`msg:`), signature identification numbers (`sid:`), and pattern matching rules.

> ⚠️ **Difference-Rule Warning**: 
> * **Console Reader Mode [Sniffer Mode]** displays live packets on the terminal screen.
> * **File Saver Mode [Packet Logger Mode]** saves traffic files to disk without rule checks.
> * **Rule Alert Guard Mode [NIDS Mode]** compares live traffic against signature rules to detect attacks or stealth probes.

> ❌ **Critical Exam Trap**: Exam questions displaying rule syntax like `alert tcp any any -> 10.199.10.3 21 (msg: "FTP on the network!";)` ask which software uses this configuration. Select **Snort in NIDS Mode** (or IDS), NOT a firewall routing table or IPTables rule.

---

#### Sub-Concept 2: Text & Wireless Traffic Readers [CLI & Wireless Sniffing Tools]

Ethical hackers use specific command-line utilities and wireless card tools to inspect network packets:

- **Command-Line Packet Reader [tcpdump]**: A text-based packet analyzer that captures and displays TCP/IP network traffic inside a terminal window. On exams, it is known as **"Wireshark for CLI"**.
- **Wireless Network Monitor [Kismet]**: A passive 802.11 wireless network detector, packet sniffer, and wireless intrusion detection system [WIDS]. It works silently with wireless cards set to raw monitoring mode across 802.11a/b/g/n traffic.
- **Wireless Key Cracker [Aircrack-ng]**: A wireless software suite used for capturing frames, injecting traffic, and cracking WEP/WPA-PSK wireless encryption keys.

> ⚠️ **Difference-Rule Warning**: 
> * **tcpdump** captures wired network traffic inside a text terminal.
> * **Kismet** passively detects 802.11 wireless networks and acts as a wireless sensor [WIDS].
> * **Aircrack-ng** actively injects packets and cracks wireless encryption keys [WEP/WPA-PSK].

> ❌ **Critical Exam Trap**: If an exam question asks for a command-line packet tool analogous to Wireshark, select `tcpdump`. If asked for a wireless 802.11 sniffer/IDS requiring raw monitor mode, select `Kismet`.

---

#### Sub-Concept 3: Payload-Free Helper Programs [Metasploit Auxiliary Modules]

The **Metasploit Framework** divides its tools into specific categories based on their purpose:

- **Helper Modules [Auxiliary Modules]**: Programs used to perform standalone tasks such as port scanning, network sweeps, login fuzzing, and vulnerability probing.
- **Key Characteristic**: Auxiliary modules **do NOT require or accept a payload** (remote attack code) to run.
- **Attack Modules [Exploit Modules]**: Programs designed to break through system weaknesses, which carry payload modules (like Meterpreter remote control shells) to run commands on the target.

> ⚠️ **Difference-Rule Warning**: **Attack Modules [Exploit Modules]** deliver remote attack code [payloads] to a target machine. **Helper Modules [Auxiliary Modules]** run scans or checks without needing any payload.

> ❌ **Critical Exam Trap**: Exam questions asking *"Which Metasploit module is used to perform arbitrary actions like port scanning, DoS, or fuzzing without requiring a payload?"* require selecting **Auxiliary Module**. Do not choose Payload or Exploit module.

---

#### Sub-Concept 4: Bypassing Network Guards [Network Reconnaissance & Evasion Mechanics]

Attackers use specific packet manipulation techniques to trick network security sensors and bypass packet filters:

```
[ Normal Attack Stream ] ──► [ IDS Pattern Match ("phf") ] ──► [ ALERT TRIGGERED ]

[ Evasion Stream ]
├── Packet Splitting: Split TCP header across fragments ──► [ Bypasses Simple Filters ]
├── Timer Trick: Craft TTL to reach IDS, expire before Target ──► [ IDS & Host Reassemble Different Data ]
└── Chopped Payload: Send tiny payloads & pause transmission ──► [ IDS Times Out Before Reassembly ]
```

##### 1. Packet Splitting [IP Fragmentation Scanning / SYN-FIN Scanning]

- **How It Works**: Splits the TCP header across multiple small IP packet fragments.
- **Evasion Goal**: Simple packet filters fail to read the full TCP header or control flags across individual fragments, allowing probes to slip through.

##### 2. Timer Trick Attacks [Insertion Attacks / TTL Manipulation]

- **How It Works**: The attacker sends fake decoy packets with short lifetime countdown timers [Time-To-Live / TTL values] calibrated so they reach the network guard [IDS] but **expire (TTL=0) before reaching the target host**.
- **Evasion Goal**: The network guard accepts and processes the decoy packet, assuming the end host received it. As a result, the guard and the target host assemble two completely different data streams (for example, the guard reads "pleasedontdetectthis", while the target receives "phf"), defeating pattern matching.

##### 3. Chopped Payload Attacks [Session Splicing]

- **How It Works**: The attacker splits the attack payload into tiny byte fragments and introduces time delays between packet transmissions.
- **Evasion Goal**: Exploits network guards that fail to rebuild full TCP session streams or time out before reassembly finishes, blinding the sensor to attack signatures.

> ⚠️ **Difference-Rule Warning**: 
> * **Timer Trick Attacks [Insertion Attacks]** rely on **countdown timer manipulation [TTL fields]** to force the network guard to accept packets that never reach the end host.
> * **Chopped Payload Attacks [Session Splicing]** rely on **tiny payload fragments and timing delays** to force the guard's reassembler to time out.

> ❌ **Critical Exam Trap**: When an exam scenario mentions an attacker crafting packets with specific TTL values so the IDS accepts data that the end host drops, select **Insertion Attack**.

---

### 3. Everyday ELI5 Analogy

- **Snort Modes**:
- **Console Reader Mode [Sniffer Mode]** is standing on a balcony reading car license plates out loud as they pass by.
- **File Saver Mode [Packet Logger Mode]** is running a video camera that records every passing car onto tape without checking drivers.
- **Rule Alert Guard Mode [NIDS Mode]** is a security guard checking every car against a "Stolen Vehicle List" and sounding an alarm when a match appears.
- **tcpdump vs. Kismet**: `tcpdump` is an audio recorder plugged directly into a landline phone wire. `Kismet` is a directional antenna listening for radio signals in the air.
- **Metasploit Auxiliary Modules**: An Auxiliary module is a flashlight or tape measure—it lets you inspect a house without leaving anything inside. An Exploit module is a crowbar used to break a window, accompanied by a worker (Payload) who climbs inside.
- **Timer Trick Attack [Insertion Attack]**: Imagine sending secret letters to a friend through a mail scanner. You send extra decoy letters with short postage (low TTL) so they reach the mail scanner, get read, and thrown away before reaching your friend's house. The mail scanner reads a nonsense combined letter, while your friend only receives the real letters that made it all the way.

---

### 4. Active Recall Check-In

#### Scenario 1

An administrator configures a network sensor using the rule string `alert tcp any any -> 10.199.10.3 21 (msg: "FTP on the network!"; sid:1000010;)`. Later, a technician needs to run a command-line tool on a Linux server to monitor raw packet flows directly in terminal output.

- **Question A**: Which network security software uses the alert rule format shown above?
- **Question B**: Which command-line packet analyzer is referred to as "Wireshark for CLI"?

#### Scenario 2

A penetration tester sets up Metasploit to sweep a target subnet. She wants to run port scanners and login fuzzers without deploying or executing any remote payload code on target machines.

- **Question**: Which specific Metasploit module category must the tester select?

#### Scenario 3

An attacker attempts to slip an exploit payload past a network guard [IDS]. He crafts TCP packets where inserted decoy bytes contain lifetime timers [TTL values] set to 3, knowing the guard sits at hop 3 while the target server sits at hop 5.

- **Question**: What specific IDS evasion attack is being executed, and how does TTL manipulation cause signature matching to fail?

---

### 5. Reveal Answers

<details>
<summary>Click here to expand answer key & explanations</summary>

#### Scenario 1 Answers

- **Question A Answer**: **Snort** (specifically in NIDS Mode).
- **Question B Answer**: **tcpdump**.

#### Scenario 2 Answer

- **Module Type**: **Auxiliary Module**.
- **Explanation**: Auxiliary modules perform scanning, fuzzing, and probing operations without requiring or executing a payload on the target.

#### Scenario 3 Answer

- **Technique**: **Insertion Attack**.
- **Explanation**: Packets with TTL=3 expire at the network guard [IDS] and are accepted into its stream reassembler, but die before reaching the target host at hop 5. The guard reassembles a corrupted character string containing the inserted bytes, missing the actual malicious signature that reaches the end host.

</details>

---

### 6. Study Apps: Matching Practice

To complete your Module 02 preparation, utilize these study tools:

- 🎴 **Matching Flashcards**: Practice matching Snort working modes, tcpdump vs. Kismet definitions, Metasploit module types, and evasion terms (Insertion Attack vs. Session Splicing).
- 📝 **10-Question Active-Recall Quiz**: Take the Hour 4 practice quiz to test your ability to evaluate tool syntaxes, Snort rules, wireless sniffing, and packet evasion scenarios under exam conditions!

# Kerberoasting - Understanding Kerberos and How It Can Be Abused

## Introduction

Kerberoasting is probably one of the first attacks you'll come across when learning Active Directory security.

The attack itself is relatively straightforward to understand, but things get a lot more interesting when you understand what's happening behind the scenes.

Why are service accounts targeted? What exactly is a Kerberos ticket? Why does password complexity matter so much here? And why doesn't an account lockout policy prevent this attack?

Before getting into Kerberoasting, let's understand how Kerberos actually works.

---

## What is Kerberos?

Kerberos is a network authentication protocol developed at MIT and widely used in Microsoft Active Directory environments. It primarily operates over TCP and UDP port 88.

Instead of sending your password every time you want to access a network resource, Kerberos uses tickets to prove your identity.

Think of it as entering an amusement park. You purchase a ticket at the entrance and use it to access the rides instead of paying separately every time.

Kerberos follows a somewhat similar concept, although there's obviously a lot more cryptography involved.

Fun fact: Kerberos gets its name from Cerberus, the three-headed dog from Greek mythology that guards the entrance to the underworld.

---

## Kerberos Architecture

![Kerberos Architecture](images/Kerberoasting/01-kerberos-architecture.png)

There are a few components worth understanding before moving forward.

### Key Distribution Center (KDC)

The KDC is the trusted authority responsible for issuing Kerberos tickets. In Active Directory, the domain controller performs this role.

The KDC consists of two logical services:

- Authentication Server (AS)
- Ticket Granting Server (TGS)

The Authentication Server handles initial authentication, while the Ticket Granting Server issues tickets for individual services.

### Ticket Granting Ticket (TGT)

A TGT is what you receive after successfully authenticating to the KDC.

You can think of it as proof that you've already authenticated. Instead of providing your password every time you need access to a service, you use your TGT.

The TGT itself is encrypted using the long-term key associated with the krbtgt account.

### Service Ticket

While a TGT proves that you've authenticated to the domain, a service ticket allows you to authenticate to a particular service.

The service-facing portion of this ticket is encrypted using the target service account's long-term key.

Keep this particular detail in mind because it's essentially where the security concern behind Kerberoasting comes from.

### Session Keys

Kerberos also uses temporary session keys to protect communication between the parties involved in authentication.

These are different from the long-term cryptographic keys associated with user and service accounts.

---

## Understanding SPNs and Service Accounts

SPN stands for Service Principal Name.

An SPN identifies a particular service instance and associates it with an account in Active Directory.

Some common examples include:

| SPN Service Class | Service |
| --- | --- |
| MSSQLSvc | Microsoft SQL Server |
| HTTP | Web applications |
| CIFS | File sharing |
| LDAP | Directory services |
| HOST | Host-based services |

When Kerberos receives a request for a particular service, the SPN helps it identify the account associated with that service.

### Why are service accounts important?

Applications need identities to operate within a domain, just like users do.

A SQL Server instance, for example, might run under a dedicated domain service account.

The problem is that service accounts are sometimes created during application deployment and then forgotten about for years.

Their passwords might never expire, their permissions might be unnecessarily broad, and nobody wants to change anything because it could potentially break an application.

Unfortunately, operational convenience doesn't always translate into good security.

---

## How Kerberos Authentication Works

![Kerberos Authentication Flow](images/Kerberoasting/02-authentication-flow.png)

Suppose you've just logged into your domain-joined workstation and want to access an internal application.

There are three main exchanges involved.

### 1. AS-REQ and AS-REP

The first exchange takes place between the client and the Authentication Server.

The client sends an AS-REQ to initiate authentication.

In a typical password-based configuration, Kerberos pre-authentication allows the client to demonstrate knowledge of its cryptographic key without directly sending its password.

Once the KDC validates the authentication information, it responds with an AS-REP.

The response contains:

- A Ticket Granting Ticket (TGT).
- Client-TGS session-key information.

At this point, the client has successfully authenticated to the domain.

### 2. TGS-REQ and TGS-REP

Now suppose the client wants to access an internal application.

The client communicates with the Ticket Granting Server using a TGS-REQ.

The KDC validates the existing authentication information and responds with a TGS-REP containing a service ticket and session-key information.

The service-facing portion of the ticket is protected using the long-term key associated with the service identity.

This is an important distinction. The service ticket is protected using the service account's key, whereas the TGT is protected using the krbtgt account's key.

### 3. AP-REQ and AP-REP

The client presents its service ticket and an authenticator to the target application through an AP-REQ.

The application validates the ticket and establishes the client's identity.

An AP-REP can also be returned when mutual authentication is requested, allowing the client to verify the service's identity.

Once authentication is complete, the application determines what the user is actually allowed to access.

Remember that authentication and authorization are two different things. Having a valid ticket doesn't necessarily mean you have administrative access to the application.

### A quick summary

| Message | Purpose |
| --- | --- |
| AS-REQ | Initial authentication request |
| AS-REP | Returns the TGT |
| TGS-REQ | Requests a service ticket |
| TGS-REP | Returns the service ticket |
| AP-REQ | Authenticates to the service |
| AP-REP | Optional mutual authentication |

---

## So, What Exactly is Kerberoasting?

Now that we understand how Kerberos works, Kerberoasting becomes much easier to understand.

Kerberoasting is a credential access technique that targets service account credentials in Active Directory.

It's documented under MITRE ATT&CK as T1558.003.

What's interesting about Kerberoasting is that Kerberos isn't necessarily doing anything wrong. The protocol is performing its intended function by issuing service tickets.

The security problem arises when the accounts behind those tickets have weak credentials.

As discussed earlier, the service-facing portion of a Kerberos service ticket is encrypted using the long-term key associated with the service identity.

If that key is derived from a weak password, the encrypted material may be susceptible to offline password recovery.

In other words, the security of the service account's password becomes particularly important.

---

## Understanding the Security Weakness

![Service Account Security Risk](images/Kerberoasting/03-service-account-risk.png)

Consider an organization that has been running an internal SQL Server for several years.

The application uses a traditional domain service account with a manually configured password.

Nobody has reviewed the account's permissions recently, and the password hasn't changed since the application was deployed.

This is exactly the kind of configuration that makes service account security worth investigating.

The combination of predictable credentials and legitimate Kerberos ticket issuance introduces the risk of offline credential recovery.

If the account also has excessive privileges, the consequences of a credential compromise become significantly worse.

### Why does offline password recovery matter?

Normally, repeated unsuccessful authentication attempts can trigger account lockouts or generate failed-login events.

Offline password guessing is different because the guessing process doesn't require repeated authentication attempts against the domain controller.

This means account lockout policies and traditional failed-login monitoring aren't sufficient on their own.

It also explains why password complexity is particularly important for service accounts.

### Is every account with an SPN vulnerable?

Not necessarily.

Having an SPN is normal. Applications need them for Kerberos authentication.

The actual risk depends on the strength of the account's credentials, its encryption configuration, and its assigned privileges.

A service account with a long, randomly generated password and restricted permissions presents a very different risk from an account with predictable credentials and administrative access.

---

## RC4 vs AES

Another topic that frequently comes up when discussing Kerberoasting is Kerberos encryption.

Active Directory supports multiple Kerberos encryption types, including RC4-HMAC, AES128 and AES256.

RC4 is a legacy encryption type that provides weaker resistance to password recovery compared with modern AES-based Kerberos encryption.

AES is generally preferable, but switching to AES doesn't magically make a weak password secure.

Password strength still matters.

Ideally, organizations should move away from legacy encryption while also improving how service account credentials are generated, stored and managed.

---

## What Happens if a Service Account is Compromised?

It depends entirely on what the account has access to.

A compromised service account might provide access to a single application or database. In other cases, it could expose multiple systems or sensitive administrative functionality.

Some potential consequences include:

- Unauthorized access to applications and databases.
- Exposure of sensitive information.
- Privilege escalation.
- Lateral movement.
- Compromise of additional infrastructure.
- Potential domain compromise.

One misconception worth clearing up is that Kerberoasting automatically leads to Domain Administrator access.

It doesn't.

The impact depends on the privileges of the compromised account.

This is why assigning Domain Admin privileges to an application service account is such a dangerous practice.

An application that only needs access to a particular database shouldn't have administrative access to the entire domain.

---

## Detecting Kerberoasting

![Kerberoasting Detection and Mitigation](images/Kerberoasting/04-detection-mitigation.png)

From a SOC perspective, Kerberoasting is particularly interesting because requesting Kerberos service tickets is completely normal behavior.

If we generated an alert for every service ticket request, the SOC would probably have a very long day.

The challenge is distinguishing legitimate authentication activity from suspicious behavior.

### Windows Event ID 4769

Event ID 4769 is one of the primary Windows security events worth monitoring.

It is generated on domain controllers when a Kerberos service ticket is requested, provided the relevant auditing policy is enabled.

Some useful fields to investigate include:

- Requesting account.
- Target service.
- Client IP address.
- Ticket encryption type.
- Authentication outcome.
- Timestamp.

Other relevant Windows security events include:

| Event ID | Description |
| --- | --- |
| 4768 | Kerberos authentication ticket requested |
| 4769 | Kerberos service ticket requested |
| 4770 | Kerberos service ticket renewed |
| 4771 | Kerberos pre-authentication failed |
| 4624 | Successful logon |
| 4625 | Failed logon |

### What should the SOC look for?

Some potentially suspicious behaviors include unusual volumes of service ticket requests, unexpected encryption types, and service access patterns that don't match an account's normal activity.

Context matters here.

A legitimate application might generate a significant number of Kerberos events during normal operation.

Similarly, legacy encryption usage might indicate an outdated application rather than malicious activity.

Neither should automatically be treated as a confirmed attack.

### Detection Engineering

Whether you're using Wazuh, Splunk, Microsoft Sentinel or another SIEM, collecting domain controller logs is a good starting point.

However, collecting logs and having effective detection coverage are two different things.

Useful detections should incorporate historical authentication behavior, account privileges, endpoint telemetry and the criticality of the targeted service.

I'd also recommend reviewing service account configurations alongside authentication telemetry. Understanding which accounts are privileged makes it much easier to prioritize investigations.

---

## How Can We Prevent Kerberoasting?

There isn't a single configuration change that solves every service account security problem.

However, there are several controls that can significantly reduce the risk.

### Use Group Managed Service Accounts

Group Managed Service Accounts (gMSAs) are one of the better approaches to managing service identities in Active Directory.

Active Directory automatically manages their passwords, reducing the reliance on manually configured credentials.

Where application compatibility allows, migrating traditional service accounts to gMSAs is worth considering.

### Use Strong Service Account Passwords

For applications that don't support managed service accounts, use long, randomly generated and unique passwords.

Service account passwords shouldn't be something an administrator needs to remember.

Use an appropriate secrets management solution instead.

### Remove Unnecessary Privileges

Review the permissions assigned to service accounts.

If an account only needs access to a specific application or database, restrict its permissions accordingly.

Least privilege won't necessarily prevent credential exposure, but it can significantly limit the impact of a compromise.

### Move Away from RC4

Review legacy Kerberos encryption dependencies and migrate towards AES where possible.

Don't disable legacy encryption blindly in production, though. Older applications might depend on it.

Test compatibility before making changes.

### Review SPNs and Service Accounts

Regularly review registered SPNs, account ownership, application dependencies and privileged group memberships.

Unused service accounts and obsolete SPNs should be removed after confirming that they're no longer required.

### Monitor Kerberos Activity

Enable the appropriate auditing policies on domain controllers and forward relevant security events to your SIEM.

Build detections around suspicious authentication behavior rather than relying entirely on individual event IDs.

---

## Final Thoughts

What I find interesting about Kerberoasting is that it demonstrates how a legitimate authentication mechanism can introduce security risks when the underlying identities aren't properly managed.

There doesn't necessarily need to be an unpatched server or a vulnerable application involved.

Sometimes, the problem is simply a service account that was created years ago, given more permissions than it needed, and left untouched.

From an offensive security perspective, understanding Kerberos helps explain why service accounts are such an important part of Active Directory security assessments.

From a defensive perspective, strong credentials, managed service accounts, least privilege and meaningful detection coverage go a long way.

If you're currently learning Active Directory security, I'd recommend spending some time understanding Kerberos itself rather than jumping straight into the attacks.

Once you understand the protocol, the attacks associated with it start making a lot more sense.

---

## References

- [CrowdStrike - Kerberoasting](https://www.crowdstrike.com/en-us/cybersecurity-101/cyberattacks/kerberoasting/)
- [IBM - What is Kerberoasting?](https://www.ibm.com/think/topics/kerberoasting)
- [Kerberoasting Attack - Medium](https://medium.com/@walidsalah231911/kerberoasting-attack-001498d65359)
- [MITRE ATT&CK - T1558.003](https://attack.mitre.org/techniques/T1558/003/)
- [Microsoft - Kerberos Authentication Overview](https://learn.microsoft.com/en-us/windows-server/security/kerberos/kerberos-authentication-overview)
- [Microsoft - Event ID 4769](https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-4769)

---

Written by Shammas Qazi | Security Engineer

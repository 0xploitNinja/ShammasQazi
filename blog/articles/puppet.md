
*Who’s really pulling the strings?*

**Platform:** Hack The Box / VulnLab  
**Category:** Active Directory / Red Teaming / C2 Operations  
**Flags:** 4/4

## Lab Infrastructure

| Machine | OS |
| --- | --- |
| PUPPET-PM01 | Linux (Puppet Master) |
| PUPPET-DC01 | Windows (Domain Controller) |
| PUPPET-FILE01 | Windows (File Server) |

![Puppet Pro Lab Completion](images/puppet/completion.png)

## Synopsis

I recently decided to give Puppet a go, mainly to get some more hands-on experience with Sliver C2. Puppet is a hybrid Active Directory lab consisting of Windows machines and a Linux-based Puppet server. The lab covers C2 operations, privilege escalation, lateral movement, and the abuse of infrastructure automation. It’s a fairly interesting environment, especially if you’ve been looking for an excuse to play around with Sliver.

---

## Attack Surface & Reconnaissance

### Initial Enumeration

As usual, I started with an Nmap scan against the target IP, `10.13.38.33`, to see what we were dealing with.

The scan returned the following results:

```text
Host is up (0.20s latency).

PORT      STATE SERVICE        VERSION
21/tcp    open  ftp            vsftpd 3.0.5
| ftp-anon: Anonymous FTP login allowed (FTP code 230)
| -rw----r--    1 0        0            2119 Oct 11  2024 red_127.0.0.1.cfg
|_-rwxr-xr-x    1 0        0        36515304 Oct 12  2024 sliver-client_linux
| ftp-syst: 
|   STAT: 
| FTP server status:
|      Connected to ::ffff:10.10.16.13
|      Logged in as ftp
|      TYPE: ASCII
|      No session bandwidth limit
|      Session timeout in seconds is 300
|      Control connection is plain text
|      Data connections will be plain text
|      At session startup, client count was 2
|      vsFTPd 3.0.5 - secure, fast, stable
|_End of status
22/tcp    open  ssh            OpenSSH 8.9p1 Ubuntu 3ubuntu0.11 (Ubuntu Linux; protocol 2.0)
| ssh-hostkey: 
|   256 e2:70:df:74:8c:ed:e9:81:46:16:e4:88:bc:7f:69:32 (ECDSA)
|_  256 bf:f0:f1:8f:5b:66:93:9b:cb:8b:bc:78:37:b8:b8:3a (ED25519)
8140/tcp  open  ssl/http       WEBrick httpd 1.7.0 (Ruby 3.0.2 (2021-07-07); OpenSSL 3.0.2)
|_ssl-date: TLS randomness does not represent time
| ssl-cert: Subject: commonName=puppet.puppet.vl
| Subject Alternative Name: DNS:puppet, DNS:puppet.puppet.vl
| Not valid before: 2024-10-11T18:01:13
|_Not valid after:  2029-10-11T18:01:13
8443/tcp  open  ssl/https-alt?
| ssl-cert: Subject: commonName=0.0.0.0
| Subject Alternative Name: IP Address:0.0.0.0
| Not valid before: 2024-12-24T14:49:26
|_Not valid after:  2027-12-24T14:49:26
|_ssl-date: TLS randomness does not represent time
31337/tcp open  ssl/Elite?
|_ssl-date: TLS randomness does not represent time
| ssl-cert: Subject: commonName=multiplayer
| Subject Alternative Name: DNS:multiplayer
| Not valid before: 2024-05-11T12:31:48
|_Not valid after:  2027-05-11T12:31:48
Service Info: OSs: Unix, Linux; CPE: cpe:/o:linux:linux_kernel

Service detection performed. Please report any incorrect results at https://nmap.org/submit/ .
# Nmap done at Tue Dec 15 19:45:59 2026 -- 1 IP address (1 host up) scanned in 119.16 seconds
```

A couple of things immediately caught my attention:

- **21/tcp:** FTP with anonymous authentication enabled.
- **22/tcp:** OpenSSH.
- **8140/tcp:** Puppet configuration management service.
- **8443/tcp:** An unidentified TLS service.
- **31337/tcp:** A TLS service with a certificate named multiplayer.

The anonymous FTP access and the presence of a Sliver client were particularly interesting. Well, that saves me some enumeration.

### FTP Discovery

I connected to the FTP server using anonymous authentication.

The directory contained two files:

```text
red_127.0.0.1.cfg
sliver-client_linux
```

The first appeared to be a Sliver operator configuration, while the second was the Linux client binary. I downloaded both files for further inspection.

![FTP File Retrieval](images/puppet/flag%201/ftp%20retrivl.png)

Finding a C2 client along with its operator configuration on an anonymous FTP server was certainly a nice start.

---

## Flag 1: Sleep — Initial Access via C2

### Challenge

The recovered Sliver configuration referenced `127.0.0.1:31337`. The configuration was intended for a local connection, while the actual service was running on the remote lab infrastructure.

### Exploitation

#### Step 1: Establishing connectivity

I used Socat to establish a TCP relay between my machine and the remote Sliver server.

![Socat Setup](images/puppet/flag%201/socat%20setup2.png)

#### Step 2: Importing the Sliver configuration

With the connectivity issue addressed, I imported the recovered configuration into the Sliver client.

![Importing Sliver Configuration](images/puppet/flag%201/import%20config%203.png)

I then launched the client and successfully connected to the Sliver server.

![Connecting to Sliver](images/puppet/flag%201/connecting%20to%20sliver%204.png)

Looks like we won’t be needing our own implant just yet.

#### Step 3: Enumerating existing beacons

Once connected, I enumerated the available beacons. Several active beacons were running on the same machine:

```text
Hostname:  File01
Username:  PUPPET\bruce.smith
OS:        windows/amd64
Transport: mTLS
```

This confirmed that we had access to existing implants running under the context of a domain user.

![Enumerating Sliver Beacons](images/puppet/flag%201/sessions%20sliver%205.png)

### A Quick Note on Beacons and Sessions

Sliver provides two modes of interaction:

- **Beacon:** Tasks are executed asynchronously during periodic check-ins.
- **Session:** Provides interactive communication with the implant.

Since I wanted to interact with the machine without waiting for every beacon check-in, I opted for an existing interactive session.

![Sliver Interactive Session](images/puppet/flag%201/sliver%20session%20id%206.png)

#### Step 4: Retrieving the first flag

With access to File01, I checked Bruce Smith’s desktop and found the first flag.

![First Flag](images/puppet/flag%201/flag1.png)

And that’s our first flag. No fancy exploits, just someone leaving their C2 configuration where it definitely shouldn’t be.

### Key Lesson

The initial access was made possible by the exposure of sensitive C2 operator configuration files through an anonymously accessible FTP service. Even though Sliver uses encrypted communications, exposing valid operator authentication material defeats the purpose of those protections. Sometimes the biggest vulnerability isn’t the software itself, but how someone decided to configure it.

**Flag 1/4 — Captured.**

---


## Flag 2: Nightmare — Local Privilege Escalation on File01

### Local Enumeration

Now that I had access to File01 as `PUPPET\bruce.smith`, the next objective was to escalate my privileges. I decided to use [PrivescCheck](https://github.com/itm4n/PrivescCheck) by itm4n to enumerate potential privilege escalation vectors on the machine.

I uploaded PrivescCheck to File01 through the existing Sliver session.

![PrivescCheck Upload](images/puppet/flag2/uplod%20prives%201.png)

After running PrivescCheck, I downloaded the generated report to my local machine for further analysis.

![PrivescCheck Execution and Report Download](images/puppet/flag2/2.png)

### Identifying PrintNightmare

While going through the report, something interesting caught my attention under the Point and Print configuration. The printer driver installation restrictions were insecure, allowing non-administrative users to install printer drivers without the expected elevation prompts.

![Insecure Point and Print Configuration](images/puppet/flag2/3.png)

PrintNightmare in 2026? Some vulnerabilities really refuse to retire.

### Exploiting PrintNightmare

The insecure Print Spooler configuration provided a potential local privilege escalation vector associated with PrintNightmare. I uploaded a PowerShell-based proof of concept associated with CVE-2021-1675 to File01 to validate the finding within the lab.

![PrintNightmare PoC Upload](images/puppet/flag2/4.png)

The exploitation was successful, and a new local administrator account named `adm1n` was created.

![Successful PrintNightmare Exploitation](images/puppet/flag2/5.png)

### Obtaining an Administrator Beacon

With local administrator access established, I obtained another Sliver beacon under the newly created account.

![Obtaining an Administrator Beacon](images/puppet/flag2/6.png)

I selected the newly established beacon and requested an interactive session. I also used `whoami` to verify the associated user identity.

![Administrator Beacon Interaction](images/puppet/flag2/7.png)

Once the task completed, the output confirmed that the beacon was running under the newly created local administrator account.

```text
file01\adm1n
```

![Administrator Identity Verification](images/puppet/flag2/8.png)

However, running under a local administrator account does not necessarily mean the process is running with a fully elevated token, thanks to User Account Control (UAC).

### From Local Administrator to SYSTEM

To address the UAC restriction, I used SspiUacBypass from the [UAC-BOF-Bonanza](https://github.com/splintercode/UAC-BOF-Bonanza) project. The technique abuses SSPI authentication contexts to obtain an elevated security context.

I navigated to the SspiUacBypass directory within the UAC-BOF-Bonanza project and compiled the source using `make` to generate the standalone executable.

```bash
cd ~/.sliver-client/extensions/UAC-BOF-Bonanza/SspiUacBypass
make
```

After compilation, I uploaded the standalone executable to File01.

![SspiUacBypass Executable Upload](images/puppet/flag2/9.png)

The tool reported a successful UAC bypass, and another Sliver beacon was established under the SYSTEM security context.

![Successful UAC Bypass and SYSTEM Beacon](images/puppet/flag2/10.png)

I selected the newly established beacon and verified its privileges using `whoami`.

The output confirmed:

```text
nt authority\system
```

![SYSTEM Privilege Verification](images/puppet/flag2/11.png)

Much better. Windows and I were finally on the same page.

### Post-Exploitation Enumeration

With SYSTEM privileges on File01, I started looking for information that could be useful for the next stage of the lab. For this, I used Mimikatz to investigate authentication material available on the compromised machine.

![Post-Exploitation Enumeration Using Mimikatz](images/puppet/flag2/12.png)

While reviewing the results, I identified authentication material associated with a Puppet domain service account.

One account in particular stood out:

```text
Username: svc_puppet_win_t1
Domain:   PUPPET
```

![Puppet Service Account Discovery](images/puppet/flag2/13.png)

The account was particularly interesting given the presence of Puppet configuration management infrastructure within the environment.

### Service Account Process Enumeration and Flag Retrieval

Further process enumeration revealed multiple processes running under the Puppet service account, including Ruby processes.

I established an additional beacon associated with one of these processes for further investigation.

With SYSTEM access already established, I also retrieved the second flag from the Administrator’s desktop.

![Service Account Process Enumeration and Second Flag](images/puppet/flag2/flag2.png)

Two flags down, and we now have an interesting service account to investigate.

### Key Takeaways

- Insecure Point and Print configurations can expose Windows machines to local privilege escalation.
- Local administrator privileges and fully elevated execution contexts are not necessarily the same thing.
- SYSTEM-level compromise can expose authentication material belonging to domain service accounts.
- Service account privileges and credential protection play an important role in limiting the impact of a compromised endpoint.

**Flag 2/4 — Captured.**

---

## Flag 3: Dance — Compromising the Puppet Master

### Enumerating SMB Shares

With SYSTEM access on File01 and access to the Puppet Windows service account, I started looking for interesting files on the domain shares. While enumerating the IT share on DC01, I came across a `.ssh` directory containing an ED25519 key pair.

![SMB Share Enumeration](images/puppet/flag3/1.png)

An SSH private key sitting on an SMB share? Things were getting interesting again.

### Cracking the SSH Key Passphrase

The recovered private key was protected by a passphrase, so I decided to test its strength using John the Ripper. After approximately 76 seconds, John successfully recovered the passphrase.

![SSH Key Passphrase Recovery](images/puppet/flag3/2.png)

So much for the extra layer of protection.

### Pivoting to the Puppet Server

The next objective was to establish SSH connectivity to the Puppet server through the existing Sliver infrastructure. I used Sliver’s built-in port forwarding functionality to establish connectivity to the internal SSH service.

![Pivoting to the Puppet Server](images/puppet/flag3/3.png)

### SSH Access to the Puppet Master

Using the recovered SSH key and its passphrase, I successfully authenticated as the Linux Puppet service account.

```text
svc_puppet_lin_t1@puppet.vl
```

The target was running Ubuntu 22.04.5 LTS.

![SSH Access to Puppet Master](images/puppet/flag3/4.png)

Finally, a Linux shell. A nice little break from Windows.

### Linux Privilege Escalation — Sudo Misconfiguration

As part of the initial Linux enumeration, I checked the sudo permissions assigned to the current user.

```bash
sudo -l
```

The output revealed an interesting configuration: the service account was allowed to execute `/usr/bin/puppet` with elevated privileges without supplying a password. Since Puppet supports executing system commands through its configuration management resources, granting unrestricted sudo access to the binary effectively provided a path to root. I validated this misconfiguration and successfully obtained a shell with an effective UID of 0.

![Linux Privilege Escalation](images/puppet/flag3/5.png)

The Puppet Master was no longer the one pulling the strings.

### Retrieving the Third Flag

With root-level privileges established, I retrieved the third flag from the root directory.

![Third Flag](images/puppet/flag3/6.png)

Three down, one to go.

### Key Takeaways

- Sensitive SSH private keys should never be stored on broadly accessible SMB shares.
- Weak passphrases undermine the protection of encrypted private keys.
- Insufficient network segmentation can facilitate lateral movement between Windows and Linux infrastructure.
- Unrestricted sudo permissions on configuration management tools can lead to complete system compromise.

**Flag 3/4 — Captured.**

---

## Flag 4: Puppet Master — Domain Controller Compromise

### Abusing Puppet Configuration Management

With root access on the Puppet Master, it was time to investigate how the server managed the Windows machines within the domain. Puppet uses manifests (`.pp` files) to define the desired configuration of managed nodes. These manifests can manage files, services, packages, and command execution. Since I already had root access to the Puppet Master, I could modify the production manifests and influence the configuration applied to managed machines.

I modified the production `site.pp` manifest to target `dc01.puppet.vl`.

![Puppet Manifest Modification](images/puppet/flag4/1.png)

Why go knocking on the Domain Controller’s door when Puppet can do it for you?

### Obtaining a Beacon on DC01

I generated a new Windows Sliver beacon and used the existing file-sharing infrastructure within the lab to make it available to the managed node.

After waiting for Puppet to apply the configuration, a new beacon appeared in Sliver.

```text
Name:      NOTABLE_FILE
Hostname:  DC01
OS:        windows/amd64
Transport: mTLS
```

![Domain Controller Beacon](images/puppet/flag4/2.png)

Looks like Puppet delivered the update successfully. Just not the update it was expecting.

### Establishing an Interactive Session

With the new beacon available, I established an interactive session and checked the associated user context.

![Domain Controller Interactive Session](images/puppet/flag4/3.png)

The session was running under the following domain service account:

```text
PUPPET\svc_puppet_win_t0
```

![Tier 0 Service Account](images/puppet/flag4/4.png)

Unlike the previous Tier 1 service account discovered on File01, this was a Tier 0 service account running directly on the Domain Controller.

### DPAPI Credential Discovery

After confirming the current user context, I decided to investigate credentials protected by Windows Data Protection API (DPAPI).

For this, I used [SharpDPAPI](https://github.com/GhostPack/SharpDPAPI) by GhostPack.

![DPAPI Credential Assessment](images/puppet/flag4/5.png)

While reviewing the results, I came across an interesting credential associated with a scheduled task.

```text
Username:    PUPPET\root
Description: Local Credential Data
Target:      Task Scheduler
Credential:  [REDACTED]
```

![Final Flag Evidence](images/puppet/flag4/6.png)

The recovered credential belonged to the domain account `PUPPET\root`, bringing us to the final flag.

**Flag 4/4 — Captured.**

And that’s Puppet done. What started with anonymous FTP access ended with access to the Domain Controller and sensitive domain credentials.

### Key Takeaways

- Configuration management servers should be treated as highly privileged infrastructure.
- Compromising a centralized management server can affect the security of every managed node.
- Tier 0 and Tier 1 administrative infrastructure should be properly isolated.
- Scheduled tasks storing privileged credentials introduce additional security risks.
- DPAPI protection alone is insufficient against compromise of the relevant privileged execution context.

---

## Final Thoughts

Puppet was a fun lab, particularly for getting more comfortable with Sliver C2 and understanding how Windows and Linux infrastructure interact within an Active Directory environment.

What I liked most was that the lab wasn’t entirely focused on traditional Active Directory attacks. It also demonstrated how misconfigured services, exposed credentials, and trusted configuration management infrastructure can be chained together.

From anonymous FTP and PrintNightmare to SSH key exposure, sudo misconfigurations, Puppet manifest abuse, and DPAPI credential discovery, there was a bit of everything.

Definitely a good lab for anyone looking to get more hands-on experience with Sliver.

**Came for the Sliver practice, stayed for the questionable infrastructure configurations.**

Onto the next one!

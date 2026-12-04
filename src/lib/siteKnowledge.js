// Public, factual knowledge about the Sabka Adhikar platform — used to teach
// the Sahayak assistant about the website it lives on. This file contains NO
// secrets, credentials, access codes or internal details: only things a
// visitor can see on the public site. It is bundled into the LLM system prompt
// and mirrored by the offline rule-based fallback answers.
export const SITE_KNOWLEDGE = `Sabka Adhikar (सबका अधिकार) — "Rights for All" — is a free, multilingual citizen welfare platform for India. Sabka adhikar, ek hi setu.

WHO IS BEHIND IT (answer this exactly when asked who created/made it): Sabka Adhikar is an independent citizen-tech project created by three students — Dhairyash Singh, Pranay Agarwal and Avyan Tejas. It is a private project, NOT a government website. It is not built, funded, run or endorsed by MeitY, UIDAI, any ministry, or any state government. It helps citizens find official schemes (PM-KISAN, MGNREGA, Ayushman Bharat, PM Awas Yojana, pensions, PDS ration), verify documents and file grievances, but it does not disburse payments or issue official certificates.

WHAT IT HAS (top navigation / pages):
- Home: overview of the platform, scheme highlights and quick actions.
- Dashboard: the citizen's workspace. Shows account, Aadhaar verification status, filed grievances with tracking IDs and status, achievements, and one-tap "Report a Grievance".
- Report: a smart grievance form. The citizen types a problem in any language (or speaks it), Sahayak categorises it (e.g. Pension Delayed, Ration/PDS, Employment, Aadhaar, Health, Housing, Education…), lets them add a precise location (must be inside India — locations are checked against India's boundaries) and optionally a photo/attachment. Submitting instantly gives a tracking ID to follow up on the Dashboard. Reports automatically start a relevant community group.
- Peer Connect: community chat groups around real problems. Anyone signed in can join or create a community (e.g. "Pension Delayed, Ward 12"), add a precise location so authorities see a cluster of complaints, invite others, share images, and post updates. Communities are moderated: display names come from the server (editing the page in DevTools cannot change or spoof anyone's identity), admin powers are granted by verified account id, and every message/attachment is checked before posting. Repeat misuse leads to timed bans, then a permanent ban after three strikes.
- Verify Aadhaar: two ways. 1) Offline e-KYC — the citizen downloads the digitally signed Aadhaar XML from myAadhaar (myaadhaar.uidai.gov.in → Offline e-KYC → Get XML, with a 4-digit share code) and uploads it; Sabka Adhikar verifies UIDAI's digital signature against the official pinned public key, so a tampered or hand-written XML is rejected. 2) Document check — a self-attested Aadhaar number-in-file check (not official). Verified citizens see a green "Verified" badge.
- Welfare Schemes: guides and eligibility for PM-KISAN, MGNREGA, Ayushman Bharat (PM-JAY), PM Awas Yojana, pension schemes, and ration/PDS, plus how to apply and what to do if a payment is stuck.
- Suggestions: citizens propose and vote on ideas to improve the platform.
- Achievements: milestones (first grievance filed, verified Aadhaar, first community post, etc.).
- Settings: theme (light/dark) and language switcher.

LANGUAGES: 50 Indian languages plus English. Sahayak answers in the same language the citizen uses.

THE DEMO: The interactive sandbox that mimics the whole site with sample data is restricted and no longer open to the public. It is only reachable with a private access key held by the team; there is no public demo login. Citizens sign in on /login (Google or email OTP) to use the real system.

UPLOADS: images/attachments up to 1 GB are supported (larger files auto-upload in chunks). Every attachment is scanned for malicious content before it is stored; unsupported or suspicious files are rejected.

SECURITY & PRIVACY: verification and moderation are done on the server, never by trusting the browser. Aadhaar numbers are shown masked (e.g. XXXX XXXX 1234). Sahayak never reveals passwords, OTPs, access codes or credentials, and cannot be asked to guess them. Real checks (e.g. UIDAI signature) cannot be bypassed by editing the page in DevTools.

HOW TO GET HELP: Sahayak itself is the on-site assistant (the "Sahayak" / AI chat entry in Peer Connect and the floating support button). For official documents, guide citizens to myaadhaar.uidai.gov.in and the relevant department's official portal. Never make up phone numbers or helplines; point to in-app guides and official portals instead.`
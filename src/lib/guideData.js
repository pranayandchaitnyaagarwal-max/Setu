export { SITE_URL } from './siteUrl'

// The date the guides below were last checked against official scheme rules.
// Keep this in step with the visible "last reviewed" line on each guide.
export const CONTENT_UPDATED = '2026-12-05'

export const guides = [
  {
    slug: 'pm-kisan',
    name: 'PM-KISAN',
    tag: 'Agriculture',
    category: 'Income Support',
    title: 'PM-KISAN Scheme 2026: Eligibility, Application & ₹6,000 Help',
    metaTitle: 'PM-KISAN 2026: Eligibility, Status & ₹6,000',
    metaDescription:
      'PM-KISAN gives eligible farmer families ₹6,000 a year in three instalments. Check eligibility, beneficiary status and how to fix a missing payment.',
    description:
      'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi) gives eligible farmer families ₹6,000 per year in three instalments. Learn eligibility rules, how to check PM-KISAN status, and how to fix payment problems with Sabka Adhikar.',
    keywords: [
      'PM-KISAN', 'PM Kisan Samman Nidhi', 'PM-KISAN eligibility', 'PM-KISAN status check',
      'PM-KISAN application', '₹6000 farmer scheme', 'PM-KISAN beneficiary list',
      'PM-KISAN instalment not received',
    ],
    intro:
      'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi) is an income-support scheme for farmer families in India. Eligible families receive ₹6,000 per year, paid in three equal instalments of ₹2,000, directly into their bank account through Direct Benefit Transfer (DBT).',
    sections: [
      { h: 'Who is eligible for PM-KISAN?', p: 'All landholding farmer families with cultivable land are eligible, subject to some exclusions. The scheme covers farmers, small and marginal farmers, and their families across states and Union Territories. Land records are the key proof — eligibility is decided from your state land records database.' },
      { h: 'Who is NOT eligible?', p: 'Institutional landholders, farmers who pay income tax, government employees and pensioners, professionals like doctors and engineers, and families where any member held a constitutional post are generally excluded. Check with your local agriculture office for state-specific rules.' },
      { h: 'How do I get the ₹6,000 benefit?', p: 'You do not need to pay any agent or middleman. If your name is in the land records, your state uploads your details to the PM-KISAN portal and instalments go straight to the bank account linked to your Aadhaar. If your instalment has not arrived, you can raise a grievance on Sabka Adhikar and get help fixing it.' },
      { h: 'How can I check my PM-KISAN status?', p: 'You can check whether your name is on the beneficiary list on the official PM-KISAN website using your Aadhaar or bank account number. If you are missing from the list or your payment failed, report it on Sabka Adhikar to receive a tracking ID.' },
    ],
    faq: [
      { q: 'What is the PM-KISAN scheme?', a: 'PM-KISAN is a central government scheme that gives ₹6,000 per year to eligible farmer families in three instalments of ₹2,000 each, paid directly to their bank accounts via DBT.' },
      { q: 'Is PM-KISAN money credited directly to my account?', a: 'Yes. Benefit transfers go directly to the bank account linked to your Aadhaar — there are no middlemen and you never pay anyone to apply or receive the money.' },
      { q: 'My PM-KISAN instalment was not received. What should I do?', a: 'First verify your name on the PM-KISAN beneficiary list and confirm your bank account and Aadhaar are linked. If the money still has not arrived, register a grievance on Sabka Adhikar and you will get a tracking ID to follow up.' },
      { q: 'How many PM-KISAN instalments are released in a year?', a: 'Three. The ₹6,000 annual benefit is paid in three instalments of ₹2,000 each, roughly every four months, by Direct Benefit Transfer. Every release is numbered in sequence, so “instalment 21” simply means the 21st payment since the scheme began.' },
      { q: 'Which PM-KISAN instalment is being released now?', a: 'Instalment numbers keep rising with each release, and the government announces each one separately. Instead of relying on a number you saw online, check your own record on the official PM-KISAN portal: it shows the latest instalment credited to you and whether a payment has failed. If it shows a failure, report it on Sabka Adhikar.' },
      { q: 'How do I check my PM-KISAN status for 2026?', a: 'Open the official PM-KISAN portal, choose “Know Your Status”, and enter your Aadhaar number or registered mobile number. You will see your beneficiary status, the instalments credited and any payment that failed. Keep your Aadhaar linked to the same bank account where the money should arrive.' },
    ],
  },
  {
    slug: 'ayushman-bharat',
    name: 'Ayushman Bharat',
    tag: 'Health',
    category: 'Health Insurance',
    title: 'Ayushman Bharat PM-JAY: Free Health Insurance Eligibility & How to Get It',
    metaTitle: 'Ayushman Bharat: Eligibility & ₹5 Lakh Cover',
    metaDescription:
      'Ayushman Bharat PM-JAY gives ₹5 lakh health cover per family per year. Check eligibility, find your card and get help if treatment is denied.',
    description:
      'Ayushman Bharat (PM-JAY) provides ₹5 lakh health insurance per family per year. Check who is eligible, how to find your PM-JAY card, and get help when hospital treatment is denied with Sabka Adhikar.',
    keywords: [
      'Ayushman Bharat', 'PM-JAY', 'Ayushman card', '₹5 lakh health insurance',
      'Ayushman Bharat eligibility', 'Ayushman card check', 'free treatment scheme',
      'ECHS-like hospital cover for families',
    ],
    intro:
      'Ayushman Bharat Pradhan Mantri Jan Arogya Yojana (AB-PMJAY) is the world’s largest publicly funded health insurance scheme. It gives eligible beneficiary families health cover of up to ₹5 lakh per family per year for hospitalisation in empanelled public and private hospitals.',
    sections: [
      { h: 'Who is eligible for Ayushman Bharat?', p: 'Eligibility is based on the Socio-Economic Caste Census (SECC) 2011 data plus state-specific lists. It covers poor and vulnerable families — landless households, daily wage earners and families living in kutcha houses are typical entries. You do not pay any premium.' },
      { h: 'How do I find out if I have an Ayushman card?', p: 'You can check your name against the beneficiary list on the official PM-JAY portal or using the Ayushman app. It needs the mobile number registered in the SECC data or your ration card number.' },
      { h: 'How is treatment availed under PM-JAY?', p: 'Walk into any empanelled hospital with your Ayushman card (or e-card) and Aadhaar. The hospital verifies your eligibility, and covered treatments are processed cashless up to ₹5 lakh per year. No advance payment should be asked for covered procedures.' },
      { h: 'My hospital treatment was denied. What can I do?', p: 'If a hospital refuses treatment or tries to charge for a covered procedure, that is a serious grievance. Register it on Sabka Adhikar with the hospital and treatment details, get a tracking ID, and our communities can connect you with helplines and support.' },
    ],
    faq: [
      { q: 'What does Ayushman Bharat cover?', a: 'It covers up to ₹5 lakh per family per year for hospitalisation in empanelled hospitals, including medicines, diagnostics and pre-hospitalisation expenses under a defined package list.' },
      { q: 'Do I have to pay a premium for Ayushman Bharat?', a: 'No. Beneficiary families identified through SECC data receive the cover at no cost. Anyone asking you to pay to make an Ayushman card is a fraud.' },
      { q: 'I cannot avail free treatment even though I am eligible. What should I do?', a: 'Register a grievance on Sabka Adhikar with the hospital name and treatment details. You will get a tracking ID and can join a community of citizens facing the same problem for guidance.' },
    ],
  },
  {
    slug: 'pds-ration-card',
    name: 'PDS / Ration Card',
    tag: 'Food',
    category: 'Food Security',
    title: 'PDS Ration Card India: NFSA Entitlement, New Card & Complaint Help',
    metaTitle: 'PDS Ration Card: Eligibility & New Card',
    metaDescription:
      'Know your PDS ration entitlement under NFSA, how to apply for a new ration card, and what to do when your dealer gives you less than your quota.',
    description:
      'Understand your PDS ration card entitlement under NFSA — how much food you should get, how to apply for a new card, and how to complain when your ration quota is short with Sabka Adhikar.',
    keywords: [
      'ration card', 'PDS India', 'NFSA entitlements', 'new ration card apply',
      'ration not received', 'ration card complaint', 'food security India',
      'PDS quota rice wheat',
    ],
    intro:
      'The Public Distribution System (PDS) delivers subsidised food grains through ration cards. Under the National Food Security Act (NFSA), priority households get 5 kg of food grains per person per month at subsidised prices; Antyodaya households receive 35 kg per family per month.',
    sections: [
      { h: 'What food am I entitled to?', p: 'Under NFSA, priority households receive 5 kg of grains per person per month, and the poorest (Antyodaya Anna Yojana) families receive 35 kg per family per month at highly subsidised prices. Wheat and rice are the usual grains, with some states adding pulses and oil.' },
      { h: 'How do I apply for or renew a ration card?', p: 'Apply online through your state civil supplies portal or your local ration dealer. You need proof of identity, address and residence. Most states accept Aadhaar-linked applications. Keep your Aadhaar verified and your mobile number registered for updates.' },
      { h: 'My ration is short or not given. What can I do?', p: 'A short or missing ration quota is a common problem with PDS dealerships. Report it on Sabka Adhikar with your quota details — our grievance flow gives you a tracking ID and connects you to a community facing the same issue.' },
    ],
    faq: [
      { q: 'How much rice and wheat do I get with a ration card?', a: 'Priority NFSA households get 5 kg of food grains per person per month; Antyodaya (AAY) families get 35 kg per family per month, at subsidised prices.' },
      { q: 'Can I get a new ration card online?', a: 'Yes. Apply on your state civil supplies / food department portal with proof of identity and residence. Sabka Adhikar can guide you and help you report problems if your application is stuck.' },
      { q: 'The ration dealer is not giving my full quota. What should I do?', a: 'This is a grievance you can raise on Sabka Adhikar — describe the shortfall, get a tracking ID, and join a community of citizens reporting the same dealer.' },
      { q: 'What is the full form of PDS?', a: 'PDS stands for Public Distribution System. It is the network of fair-price shops (ration dealers) that supplies subsidised food grains to ration card holders under the National Food Security Act (NFSA).' },
      { q: 'Who is eligible for a PDS ration card?', a: 'Under NFSA, eligibility depends on your household’s income and category as decided by your state government. Priority households receive 5 kg of grains per person per month, and Antyodaya (AAY) households receive 35 kg per family per month. Your local ration office or state civil supplies portal can confirm whether your name is on the NFSA list.' },
      { q: 'What does PDS photo card mean?', a: 'A ration card that carries a photograph of the head of the household, used at the fair-price shop to confirm the family’s identity and prevent misuse. Most states now issue Aadhaar-linked e-ration cards, which serve the same purpose.' },
    ],
  },
  {
    slug: 'pension-schemes',
    name: 'Pension Schemes',
    tag: 'Social Security',
    category: 'Pensions',
    title: 'Senior Citizen & Widow Pension in India: NSAP, State Pension & Payment Issues',
    metaTitle: 'Pension Schemes: Eligibility & Payment Help',
    metaDescription:
      'NSAP pensions for senior citizens, widows and disabled citizens, plus state schemes. Check eligibility, apply, and chase delayed pension payments.',
    description:
      'National Social Assistance Programme (NSAP) pensions for elderly, widows and disabled citizens, plus state pensions. Learn eligibility, how to apply, and how to chase delayed pension payments with Sabka Adhikar.',
    keywords: [
      'old age pension India', 'widow pension', 'disability pension', 'NSAP pension',
      'pension not received', 'senior citizen pension', 'state pension scheme',
      'delayed pension payment help',
    ],
    intro:
      'Pensions for the elderly, widows and persons with disabilities are delivered in India mainly through the National Social Assistance Programme (NSAP) — the Indira Gandhi National Old Age Pension and related schemes — and through state-level pension schemes. Payments usually arrive monthly by DBT.',
    sections: [
      { h: 'Who is eligible for an old age pension?', p: 'Under NSAP, citizens aged 60–79 in BPL families get ₹200 per month and those 80+ get ₹500 per month, with state governments often adding their own amount. Many states have widened eligibility beyond BPL. The exact amount and rules depend on your state.' },
      { h: 'How do I apply for a pension?', p: 'Apply through your state social welfare / social security department, either online or at your local ward office. You will need proof of age, residence, income and bank account (Aadhaar linked). The application is free — never pay an agent.' },
      { h: 'My pension payment is delayed or stopped. What can I do?', p: 'Delayed or stopped pension is one of the most common welfare grievances. Report it on Sabka Adhikar with the number of months pending, and you will get a tracking ID plus community support to escalate with the right department.' },
    ],
    faq: [
      { q: 'How much is the national old age pension?', a: 'Under NSAP’s Indira Gandhi National Old Age Pension, beneficiaries aged 60–79 in BPL families receive ₹200 per month and those 80+ receive ₹500 per month, before state top-ups.' },
      { q: 'My pension has not been credited for months. How do I complain?', a: 'Register the grievance on Sabka Adhikar — note how many instalments are pending and your bank details. You will receive a tracking ID to follow up, and can join a pension community for guidance.' },
      { q: 'Do I have to pay anyone to get a pension?', a: 'No. Pension applications and payments are free. Anyone charging a fee to "get you a pension" is a fraudster and should be reported.' },
    ],
  },
  {
    slug: 'mgnrega',
    name: 'MGNREGA',
    tag: 'Employment',
    category: 'Employment',
    title: 'MGNREGA: 100 Days of Work, Job Card, Wages & Muster Roll Grievances',
    metaTitle: 'MGNREGA: Job Card, 100 Days & Wages',
    metaDescription:
      'MGNREGA guarantees 100 days of paid rural work a year. Get a job card, understand wage rules, and report unpaid wages or denied work.',
    description:
      'MGNREGA guarantees 100 days of wage employment a year to rural households. Learn how to get a job card, how wages are paid, and how to complain about unpaid wages or denied work with Sabka Adhikar.',
    keywords: [
      'MGNREGA', 'NREGA job card', '100 days work scheme', 'MGNREGA wages',
      'MGNREGA grievance', 'rural employment India', 'wage not paid NREGA',
      'muster roll check',
    ],
    intro:
      'The Mahatma Gandhi National Rural Employment Guarantee Act (MGNREGA) legally guarantees at least 100 days of wage employment in a financial year to every rural household whose adult members ask for work. It is India’s largest public works programme and a legal right—not charity.',
    sections: [
      { h: 'How do I get a MGNREGA job card?', p: 'Any rural household can apply at its Gram Panchayat for a job card. Registration is free. You will need proof of residence and a photo. Once registered, your household gets a job card that records the work and wages you are entitled to.' },
      { h: 'How are MGNREGA wages paid?', p: 'Wages are paid through bank or post office accounts, usually within 15 days of the muster roll closing. If payment is late, you are legally entitled to unemployment compensation for the delay.' },
      { h: 'My wages were not paid or work was denied. What can I do?', p: 'Denied work and unpaid wages are enforceable as a legal right. Report it on Sabka Adhikar with your job card and muster roll details, get a tracking ID, and join the MGNREGA community to escalate with your block office.' },
    ],
    faq: [
      { q: 'How many days of work does MGNREGA guarantee?', a: 'Every rural household is entitled to at least 100 days of unskilled wage employment in a financial year under MGNREGA.' },
      { q: 'Is the MGNREGA job card free?', a: 'Yes. Applying for a job card is completely free. If anyone charges you for a job card, that is a grievance to report.' },
      { q: 'My MGNREGA wages are not paid on time. What can I do?', a: 'Wages must be paid within about 15 days. For any delay you are entitled to compensation. Register a grievance on Sabka Adhikar to get a tracking ID and community-backed escalation help.' },
      { q: 'What is the MGNREGA daily wage?', a: 'The Centre notifies a separate daily wage for each state and Union Territory before the start of every financial year, so the rate differs from state to state. The wage for your state is published on the official MGNREGA portal and must be paid in full, without deductions.' },
      { q: 'How do I check my MGNREGA job card and payment status?', a: 'Use your job card number on the official MGNREGA portal (nrega.nic.in). It shows your job card details, the muster rolls you were on, and whether wages have been credited. If a muster roll shows you worked but the payment is missing, report it on Sabka Adhikar with the job card and muster roll numbers.' },
    ],
  },
  {
    slug: 'pm-awas-yojana',
    name: 'PM Awas Yojana',
    tag: 'Housing',
    category: 'Housing',
    title: 'PM Awas Yojana (PMAY-G): Housing Assistance, Beneficiary List & Application',
    metaTitle: 'PM Awas Yojana (PMAY-G): Who Qualifies',
    metaDescription:
      'PM Awas Yojana Gramin gives eligible rural families money to build a pucca house. Check who qualifies, the beneficiary list and how to complain.',
    description:
      'PM Awas Yojana Gramin builds pucca houses for eligible rural families with financial assistance. Learn who qualifies, how to check the PMAY beneficiary list, and how to report housing scheme grievances with Sabka Adhikar.',
    keywords: [
      'PM Awas Yojana', 'PMAY-G', 'housing for all', 'PMAY beneficiary list',
      'pucca house scheme', 'rural housing India', 'PMAY application',
      'housing scheme grievance',
    ],
    intro:
      'Pradhan Mantri Awas Yojana – Gramin (PMAY-G) aims to provide a pucca house with basic amenities to every rural household that does not have one. Beneficiaries receive financial assistance through DBT to build a house in their own name.',
    sections: [
      { h: 'Who is eligible for PMAY-G?', p: 'Households identified through the SECC 2011 housing deprivation list (e.g., families with kutcha houses, no house at all, or houses with no roof) are the primary beneficiaries. Some states add more families from their own lists.' },
      { h: 'How do I check if I am a beneficiary?', p: 'You can check the official PMAY-G beneficiary list with your Aadhaar or mobile number. If you are selected, assistance is paid in instalments linked to your house build progress.' },
      { h: 'I was selected but have not received assistance. What can I do?', p: 'Delayed or blocked housing assistance is a welfare grievance you can report on Sabka Adhikar. Mention whether you received the first instalment and the stage of construction, and get a tracking ID to follow up.' },
    ],
    faq: [
      { q: 'How much assistance does PMAY-G provide?', a: 'The financial assistance for a new house under PMAY-G is around ₹1.2 lakh in plain areas and ₹1.3 lakh in hilly/difficult areas, with some states adding top-ups. You also get assistance for a toilet.' },
      { q: 'Does the house have to be in the wife’s name?', a: 'PMAY-G rules give preference to allotting the house in the name of the female head of the household, or jointly with the male head.' },
      { q: 'Where do I report if I am a PMAY beneficiary but money is not credited?', a: 'Register a grievance on Sabka Adhikar with your beneficiary ID and instalment details. You will get a tracking ID and community guidance to escalate to the rural development department.' },
    ],
  },
]

export const relatedGuides = guides
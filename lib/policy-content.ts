export interface PolicyListItem {
  label?: string
  text: string
  subItems?: {
    label?: string
    text: string
  }[]
}

export interface PolicyTable {
  headers: string[]
  rows: string[][]
}

export type PolicyBlock =
  | {
      type: 'paragraph'
      label?: string
      text: string
      emphasis?: 'normal' | 'note' | 'alert'
    }
  | {
      type: 'subheading'
      title: string
    }
  | {
      type: 'list'
      items: PolicyListItem[]
    }
  | {
      type: 'table'
      table: PolicyTable
    }

export interface PolicySection {
  id: string
  number?: string
  title: string
  blocks: PolicyBlock[]
}

export type PolicyAudience = 'clients-and-platform' | 'practitioners'

export interface PolicyDocument {
  slug: string
  shortTitle: string
  title: string
  subtitle: string
  categoryLabel: string
  audience: PolicyAudience
  entity: string
  effectiveOrUpdatedLabel: string
  effectiveOrUpdatedValue: string
  canonicalHref: string
  aliases?: string[]
  summary: string
  intro: string[]
  sections: PolicySection[]
}

export const COMPANY_LEGAL_INFO = {
  companyName: 'PsycBridge Pvt. Ltd.',
  brandName: 'PsycBridge',
  website: 'psycbridge.com',
  founders: 'Mr. Ratnish Pandey and Mr. Kunwar Vedansh Pratap Singh',
  grievanceOfficer: 'Mr. Ratnish Pandey',
  authorizedSignatory: 'Mr. Ratnish Pandey, Co-Founder & Director',
  registeredOffice:
    'House No. 156, Flat No. 9, Brahamjeet Complex, Mandawali, Delhi - 110092, India',
  email: 'psycbridge@gmail.com',
  phone: '+91-7669577464',
  phoneHref: '+917669577464',
  copyrightLabel: 'PsycBridge © 2027',
  teleManasShort: '14416',
  teleManasTollFree: '1-800-891-4416',
  emergencyDial: '112',
} as const

/**
 * Exact content from `policy/Webpage Landing page Bottom.docx`
 */
export const LANDING_BOTTOM_CONTENT = {
  contactHeading: 'Questions, or just want to talk? We are here to help.',
  contactCta: 'Contact us anytime',
  contactEmail: 'psycbridge@gmail.com',
  copyright: 'PsycBridge © 2027',
  crisisTitle: 'In a crisis?',
  crisisBody:
    'If you or someone you know is facing a life-threatening emergency or severe mental health distress, please visit the nearest hospital or contact a trusted loved one for support. For immediate, 24/7 mental health assistance, call the national Tele MANAS helpline at 14416 or 1-800-891-4416.',
} as const

export const POLICY_DOCUMENTS: PolicyDocument[] = [
  {
    slug: 'terms-and-conditions',
    shortTitle: 'Terms & Conditions / ToS',
    title: 'Terms and Conditions (Terms of Service)',
    subtitle: 'User Agreement governing access to and use of the PsycBridge Platform',
    categoryLabel: 'Terms of Service & User Agreement',
    audience: 'clients-and-platform',
    entity: 'PsycBridge Pvt. Ltd.',
    effectiveOrUpdatedLabel: 'Last Updated',
    effectiveOrUpdatedValue: 'December 19, 2026',
    canonicalHref: '/terms',
    aliases: ['terms', 'terms-of-service', 'tos', 'user-agreement'],
    summary:
      'Governs platform eligibility, emergency disclaimers, consultation modes, At-Home KYC & safety rules, upfront payments, practitioner conduct, acceptable use, and intellectual property.',
    intro: [
      'Welcome to PsycBridge ("Company," "we," "our," or "us"). These Terms and Conditions ("Terms of Service" or "User Agreement") govern your access to and use of psycbridge.com and any associated web or mobile applications (the "Platform") operated by PsycBridge Pvt. Ltd.',
      'By accessing the Platform, creating an account, booking a consultation, or onboarding as a practitioner, you agree to be bound by this User Agreement and our Privacy Policy.',
    ],
    sections: [
      {
        id: 'definitions',
        number: '1',
        title: 'Definitions',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Company / PsycBridge',
                text: 'Refers to PsycBridge Pvt. Ltd., founded by Mr. Ratnish Pandey and Mr. Kunwar Vedansh Pratap Singh, having its registered office at House No. 156, Flat No. 9, Brahamjeet Complex, Mandawali, Delhi - 110092, India.',
              },
              {
                label: 'Client / User',
                text: 'Any individual visiting the Platform, browsing directories, or booking and receiving mental health consultations.',
              },
              {
                label: 'Practitioner / Mental Health Professional',
                text: 'Independent, verified psychologists, counselors, and clinical experts onboarded onto PsycBridge to offer consultations.',
              },
              {
                label: 'Services',
                text: 'Refers to the consultation modes and platform features offered via PsycBridge, including Online Video Consultations (45-minute slots), Online Audio-Only Consultations (30-minute slots), and At-Home Consultations (60-minute slots), along with scheduling, payment, and safety tools.',
              },
            ],
          },
        ],
      },
      {
        id: 'emergency-medical-disclaimer',
        number: '2',
        title: 'Emergency & Medical Disclaimer',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Not for Crisis or Emergencies',
                text: 'PsycBridge is not a crisis helpline or emergency medical service. Our Platform is not designed to handle acute psychiatric emergencies, active suicidal ideation, self-harm risks, or severe psychotic episodes requiring immediate in-person clinical intervention.',
              },
              {
                label: 'Seek Immediate Help',
                text: "If you or someone you know is in immediate danger or experiencing a mental health crisis, please go to the nearest hospital emergency room or call India's national Tele MANAS helpline at 14416 / 1-800-891-4416 or 112.",
              },
              {
                label: 'No Guaranteed Outcomes',
                text: 'Mental health support depends heavily on individual circumstances and active participation. PsycBridge acts strictly as a technology facilitator and does not guarantee specific clinical outcomes.',
              },
            ],
          },
        ],
      },
      {
        id: 'eligibility-user-agreement',
        number: '3',
        title: 'Eligibility & User Agreement',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Age & Capacity',
                text: "To use PsycBridge independently, you must be at least 18 years old and legally competent to contract under Indian law. If a client is under 18, a parent or lawful guardian must create the booking, provide verifiable informed consent, and accept these terms on the minor's behalf.",
              },
              {
                label: 'Accurate Information',
                text: 'You agree to provide truthful, complete, and up-to-date details during registration, intake, and verification.',
              },
              {
                label: 'Technology Facilitator Role',
                text: 'PsycBridge provides the digital portal, encrypted communication rooms, and scheduling infrastructure connecting clients with independent practitioners. While we verify practitioner credentials (degrees and RCI registration where applicable) during onboarding, practitioners exercise independent clinical judgment during sessions.',
              },
            ],
          },
        ],
      },
      {
        id: 'consultation-modes-safety-rules',
        number: '4',
        title: 'Consultation Modes & At-Home Safety Rules',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Online Video & Audio Sessions',
                text: 'Sessions take place in encrypted, browser-based rooms with server-side recording permanently disabled. Users and practitioners are strictly prohibited from recording, screenshotting, or broadcasting any part of a session.',
              },
              {
                label: 'At-Home Consultations (Safety & Verification)',
                text: 'In-person residential consultations are subject to strict safety and identity controls:',
                subItems: [
                  {
                    label: 'Mandatory KYC',
                    text: 'Clients booking an at-home consultation must complete Aadhaar-based KYC verification and provide an accurate residential address prior to confirmation.',
                  },
                  {
                    label: 'Safety Tracking',
                    text: "Practitioners are required to use the Platform's live GPS check-in upon arrival and departure, and have access to an in-app SOS alert system throughout the visit.",
                  },
                  {
                    label: 'Safe Environment',
                    text: 'Clients must ensure a safe, respectful, and private environment during home visits. Practitioners reserve the right to immediately terminate a visit and trigger safety protocols if they feel unsafe or face inappropriate behavior.',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'payments-cancellations-refunds',
        number: '5',
        title: 'Payments, Cancellations & Refunds',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: '100% Upfront Payment',
                text: 'Clients must pay the full consultation fee upfront online at the time of booking to confirm a slot. Direct off-platform payments (such as personal UPI transfers or cash) are prohibited.',
              },
              {
                label: 'No-Show & Late Cancellation Protection',
                text: "To respect practitioners' clinical hours, late cancellations (made within the restricted cancellation window prior to the session) and client no-shows are non-refundable, and the practitioner will receive their scheduled payout.",
              },
              {
                label: 'Practitioner Cancellations',
                text: 'If a practitioner cancels or fails to attend a confirmed session, the client is entitled to a full refund or a free reschedule.',
              },
            ],
          },
        ],
      },
      {
        id: 'practitioner-onboarding-payouts-conduct',
        number: '6',
        title: 'Practitioner Onboarding, Payouts & Conduct',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Verification & Live Activation',
                text: 'Practitioners must submit valid degree certificates, RCI registration (if applicable), PAN, and bank details. Onboarding and credential checks are completed within 2 working days.',
              },
              {
                label: 'Payouts & Tax Compliance',
                text: "Consultation payouts (based on consultation mode and experience tier) are settled automatically to the practitioner's bank account within T+2 working days, accompanied by automated GST and TDS statements.",
              },
              {
                label: 'Promotional & Founding Partner Terms',
                text: 'Eligible early partners under the "Founding 50" program receive 0% platform commission on their first consultation (standard rating-based commission applies thereafter) and qualify for the two-way referral bonus (+20% bonus on the next session) once referred practitioners complete their first session.',
              },
              {
                label: 'Professional Boundaries',
                text: 'Practitioners and clients must maintain strict ethical boundaries. Soliciting off-platform bookings, sharing personal phone numbers to bypass the Platform, or engaging in dual personal/social relationships is prohibited.',
              },
            ],
          },
        ],
      },
      {
        id: 'acceptable-use-prohibited-activities',
        number: '7',
        title: 'Acceptable Use & Prohibited Activities',
        blocks: [
          {
            type: 'paragraph',
            text: 'When using PsycBridge, you agree not to:',
          },
          {
            type: 'list',
            items: [
              {
                text: 'Use the Platform for any unlawful, fraudulent, or commercial scraping purpose.',
              },
              {
                text: 'Harass, abuse, threaten, or discriminate against any practitioner, client, or support staff.',
              },
              {
                text: 'Upload malware, attempt to reverse-engineer the Platform, or bypass security and encryption features.',
              },
              {
                text: 'Misrepresent your identity, qualifications, or location.',
              },
            ],
          },
        ],
      },
      {
        id: 'intellectual-property',
        number: '8',
        title: 'Intellectual Property',
        blocks: [
          {
            type: 'paragraph',
            text: 'All trademarks, logos, software, text, graphics, and branding associated with PsycBridge are the exclusive property of PsycBridge Pvt. Ltd. You may not copy, modify, distribute, or commercially exploit any part of the Platform without our prior written consent.',
          },
        ],
      },
    ],
  },

  {
    slug: 'privacy-policy',
    shortTitle: 'Privacy Policy',
    title: 'Privacy Policy',
    subtitle: 'Data protection, clinical confidentiality & DPDP Act 2023 compliance',
    categoryLabel: 'Privacy & Data Protection',
    audience: 'clients-and-platform',
    entity: 'PsycBridge Pvt. Ltd.',
    effectiveOrUpdatedLabel: 'Last Updated',
    effectiveOrUpdatedValue: 'December 19, 2026',
    canonicalHref: '/privacy',
    aliases: ['privacy'],
    summary:
      'Explains how personal and clinical data are collected, masked, pseudonymized, localized on encrypted servers in India, and retained for 3 years under the DPDP Act, 2023.',
    intro: [
      'At PsycBridge Pvt. Ltd. ("Company," "PsycBridge," "we," "our," or "us"), we are committed to respecting the privacy, safety, and confidentiality of the personal and clinical information entrusted to us by both clients and mental health practitioners. This Privacy Policy outlines our practices regarding the collection, use, storage, processing, and disclosure of Personal Information on psycbridge.com and any associated web or mobile applications (the "Platform").',
      'By accessing or using the Platform, creating an account, booking a consultation, or onboarding as a practitioner, you agree to the terms of this Privacy Policy and consent to our data practices in accordance with the Digital Personal Data Protection (DPDP) Act, 2023, the Information Technology Act, 2000, and other applicable laws of India.',
    ],
    sections: [
      {
        id: 'privacy-definitions',
        number: '1',
        title: 'Definitions',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Company / PsycBridge',
                text: 'Refers to PsycBridge Pvt. Ltd., founded by Mr. Ratnish Pandey and Mr. Kunwar Vedansh Pratap Singh, having its registered office at House No. 156, Flat No. 9, Brahamjeet Complex, Mandawali, Delhi - 110092, India.',
              },
              {
                label: 'Client / User',
                text: 'Any individual visiting the Platform, browsing directories, or booking and receiving mental health consultations. If a User is under 18 years of age, verifiable consent from a parent or lawful guardian is required prior to accessing Services.',
              },
              {
                label: 'Practitioner / Mental Health Professional',
                text: 'Verified psychologists, counselors, and clinical experts onboarded onto PsycBridge to provide consultations.',
              },
              {
                label: 'Platform',
                text: 'The website psycbridge.com and any associated digital portals used to deliver our services.',
              },
            ],
          },
        ],
      },
      {
        id: 'nature-of-services',
        number: '2',
        title: 'Nature of Services',
        blocks: [
          {
            type: 'paragraph',
            text: 'PsycBridge connects verified mental health professionals with clients across India through a secure, unified portal offering three dedicated consultation modes:',
          },
          {
            type: 'list',
            items: [
              {
                label: 'Online Video Consultations',
                text: 'Encrypted, browser-based therapy rooms with HD video where server-side recording is permanently disabled.',
              },
              {
                label: 'Online Audio-Only Consultations',
                text: 'Low-bandwidth, voice-only encrypted sessions designed for maximum discretion and comfort.',
              },
              {
                label: 'At-Home Consultations',
                text: 'In-person home visits (specifically tailored for elderly, pregnant, postpartum, or specially abled clients, among others) supported by Aadhaar KYC verification, live GPS check-in, and SOS safety tracking.',
              },
            ],
          },
        ],
      },
      {
        id: 'information-we-collect',
        number: '3',
        title: 'Information We Collect',
        blocks: [
          {
            type: 'subheading',
            title: 'A. From Clients (Users)',
          },
          {
            type: 'paragraph',
            text: 'To provide a seamless, private, and safe consultation experience, we collect:',
          },
          {
            type: 'list',
            items: [
              {
                label: 'Account & Contact Details',
                text: 'Name, email address, phone number, gender, age, and emergency contact details. (Note: Your personal phone number and contact details are kept masked and are never shared directly with practitioners during online sessions.)',
              },
              {
                label: 'Identity & Safety Verification (For At-Home Consultations)',
                text: 'Aadhaar-based KYC verification and residential address/location data to facilitate home visits and ensure practitioner and client safety.',
              },
              {
                label: 'Clinical & Session Information',
                text: 'Information shared during intake forms, self-assessments, booking notes, and cancellation/rescheduling reasons.',
              },
              {
                label: 'Payment & Billing Details',
                text: 'Transaction records, UPI/payment gateway references, and invoicing details.',
              },
            ],
          },
          {
            type: 'subheading',
            title: 'B. From Practitioners',
          },
          {
            type: 'paragraph',
            text: 'To verify clinical authenticity, manage payouts, and ensure tax compliance, we collect:',
          },
          {
            type: 'list',
            items: [
              {
                label: 'Professional Credentials',
                text: 'Academic degree certificates, Rehabilitation Council of India (RCI) registration details (where applicable), and years of field experience.',
              },
              {
                label: 'Financial & Tax Information',
                text: 'PAN card details, GST details (if applicable), and bank account information for automated T+2 working day payouts, TDS deductions, and tax statements.',
              },
              {
                label: 'Location & Safety Data',
                text: 'Live GPS check-in data and SOS triggers strictly during active At-Home Consultations.',
              },
            ],
          },
          {
            type: 'subheading',
            title: 'C. Automated Technical & Log Data',
          },
          {
            type: 'paragraph',
            text: 'When you visit the Platform, our servers automatically record log data, including your IP address, browser type, device information, operating system, pages visited, timestamps, and cookie data. We use cookies to maintain login sessions, improve site performance, and analyze aggregate traffic. You may disable cookies via your browser settings, though certain Platform features may not function properly.',
          },
        ],
      },
      {
        id: 'how-we-use-your-information',
        number: '4',
        title: 'How We Use Your Information',
        blocks: [
          {
            type: 'paragraph',
            text: 'We use collected information strictly to:',
          },
          {
            type: 'list',
            items: [
              {
                text: 'Facilitate, schedule, and manage Online Video, Online Audio, and At-Home consultations.',
              },
              {
                text: 'Verify practitioner credentials and client KYC for home visits.',
              },
              {
                text: 'Operate safety features, including GPS check-ins and SOS alerts during home consultations.',
              },
              {
                text: 'Process upfront client payments, manage automated cancellation/no-show protections, and disburse practitioner payouts within T+2 working days.',
              },
              {
                text: 'Generate automated GST and TDS compliance statements for practitioners.',
              },
              {
                text: 'Maintain platform security, prevent fraud, and enforce our Terms of Service.',
              },
              {
                text: 'Comply with legal and regulatory obligations under Indian law.',
              },
            ],
          },
        ],
      },
      {
        id: 'confidentiality-session-privacy',
        number: '5',
        title: 'Confidentiality, Session Privacy & Exceptions',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Zero Session Recording',
                text: 'Online video and audio sessions are end-to-end encrypted, and server-side recording is permanently disabled. Users and practitioners are strictly prohibited from making unauthorized screen or audio recordings.',
              },
              {
                label: 'Pseudonymization & Data Localization',
                text: "In compliance with India's DPDP Act, 2023, patient records are pseudonymized and stored on encrypted servers located within India.",
              },
              {
                label: 'Clinical Notes',
                text: 'Practitioners may maintain confidential clinical session notes in accordance with professional and ethical standards.',
              },
              {
                label: 'Mandatory Exceptions to Confidentiality',
                text: 'PsycBridge Pvt. Ltd. and its practitioners are legally and ethically obligated to disclose relevant information without prior consent in the following circumstances:',
                subItems: [
                  {
                    label: 'Risk of Harm',
                    text: 'If there is an imminent threat of self-harm, suicide, or harm to another person (information may be shared with emergency contacts, crisis helplines, or law enforcement).',
                  },
                  {
                    label: 'Legal Mandate & Abuse Reporting',
                    text: 'Knowledge of criminal activity, including past or present abuse of minors, senior citizens, or persons with disabilities, or when required by a court order or law enforcement authority.',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'third-party-disclosures',
        number: '6',
        title: 'Third-Party Disclosures',
        blocks: [
          {
            type: 'paragraph',
            text: 'PsycBridge Pvt. Ltd. does not sell, rent, or trade your personal or clinical data to third parties. We only share minimal, necessary information with trusted service providers who assist in operating our Platform under strict confidentiality obligations, including:',
          },
          {
            type: 'list',
            items: [
              {
                text: 'Payment gateway partners (for processing upfront payments and T+2 bank settlements).',
              },
              {
                text: 'KYC verification and cloud hosting providers (hosted on Indian servers).',
              },
              {
                text: 'Law enforcement or regulatory bodies when required under applicable Indian law.',
              },
            ],
          },
        ],
      },
      {
        id: 'data-retention-your-rights',
        number: '7',
        title: 'Data Retention & Your Rights (DPDP Compliance)',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Data Retention Period',
                text: 'We retain personal data, KYC logs, clinical records, and transaction history for a standard period of 3 years from the date of your last interaction or account closure, or longer if specifically mandated by applicable Indian tax (GST/TDS), healthcare, or legal regulations. After the retention period expires, data is securely deleted or irreversibly anonymized.',
              },
              {
                label: 'Access & Correction',
                text: 'You have the right to review and update your profile information directly through your Platform dashboard or by emailing us.',
              },
              {
                label: 'Withdraw Consent & Account Deletion',
                text: 'You may withdraw your consent or request deletion of your account and personal records at any time by writing to psycbridge@gmail.com. Withdrawal of consent will not affect the legality of processing carried out prior to withdrawal, and mandatory statutory records will be retained for the required 3-year period.',
              },
            ],
          },
        ],
      },
      {
        id: 'security-user-responsibility',
        number: '8',
        title: 'Security & User Responsibility',
        blocks: [
          {
            type: 'paragraph',
            text: 'We implement industry-standard administrative, technical, and physical safeguards—including encryption and pseudonymization—to protect your data. However, you are responsible for maintaining the confidentiality of your account credentials and ensuring that emails, WhatsApp messages, or SMS notifications sent to your personal devices are not accessed by unauthorized third parties.',
          },
        ],
      },
      {
        id: 'jurisdiction-governing-law',
        number: '9',
        title: 'Jurisdiction & Governing Law',
        blocks: [
          {
            type: 'paragraph',
            text: 'This Privacy Policy is governed by and construed in accordance with the laws of India. Any disputes arising out of or in connection with this Policy shall be subject to the exclusive jurisdiction of the competent courts in Delhi, India.',
          },
        ],
      },
      {
        id: 'changes-to-this-policy',
        number: '10',
        title: 'Changes to This Policy',
        blocks: [
          {
            type: 'paragraph',
            text: 'PsycBridge Pvt. Ltd. reserves the right to update or modify this Privacy Policy at any time. Significant changes will be notified via the Platform or email. Continued use of the Platform after such updates constitutes acceptance of the revised policy.',
          },
        ],
      },
      {
        id: 'grievance-redressal-contact',
        number: '11',
        title: 'Grievance Redressal & Contact Information',
        blocks: [
          {
            type: 'paragraph',
            text: 'In accordance with the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023, if you have any questions, concerns, or grievances regarding your privacy or data handling, please contact our designated Grievance Officer:',
          },
          {
            type: 'list',
            items: [
              { label: 'Company', text: 'PsycBridge Pvt. Ltd.' },
              { label: 'Grievance Officer', text: 'Mr. Ratnish Pandey' },
              {
                label: 'Registered Office Address',
                text: 'House No. 156, Flat No. 9, Brahamjeet Complex, Mandawali, Delhi - 110092, India',
              },
              { label: 'Email', text: 'psycbridge@gmail.com' },
              { label: 'Phone / WhatsApp', text: '+91-7669577464' },
              { label: 'Website', text: 'psycbridge.com' },
            ],
          },
          {
            type: 'paragraph',
            emphasis: 'note',
            text: 'We will acknowledge and address all privacy-related grievances within the timelines prescribed under Indian law.',
          },
        ],
      },
    ],
  },

  {
    slug: 'cancellation-and-refund-policy',
    shortTitle: 'Cancellation & Refunds',
    title: 'Cancellation & Refund Policy',
    subtitle: 'Upfront payment terms, rescheduling windows, no-show protection & refund timelines',
    categoryLabel: 'Payments, Cancellations & Refunds',
    audience: 'clients-and-platform',
    entity: 'PsycBridge Pvt. Ltd.',
    effectiveOrUpdatedLabel: 'Last Updated',
    effectiveOrUpdatedValue: 'December 19, 2026',
    canonicalHref: '/policies/cancellation-and-refund-policy',
    aliases: ['refund-policy', 'cancellation-policy', 'refunds'],
    summary:
      'Details cancellation windows (>24h, 6–24h, <6h), 15-minute no-show grace periods, practitioner cancellation protections, At-Home KYC deadlines, and 5–7 working day refund settlements.',
    intro: [
      'At PsycBridge Pvt. Ltd. ("PsycBridge," "Company," "we," "our," or "us"), we aim to provide a seamless, fair, and reliable consultation experience for both clients and mental health practitioners across psycbridge.com (the "Platform"). Because our practitioners reserve dedicated clinical time—and travel in advance for At-Home Consultations—we enforce a structured cancellation, rescheduling, and no-show policy.',
    ],
    sections: [
      {
        id: 'general-payment-terms',
        number: '1',
        title: 'General Payment Terms',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: '100% Upfront Payment',
                text: 'All consultation bookings (Online Video, Online Audio, and At-Home Consultations) require 100% upfront payment at the time of scheduling.',
              },
              {
                label: 'Slot Confirmation',
                text: 'A session slot is confirmed only after successful payment realization and, for At-Home Consultations, completion of mandatory Aadhaar KYC verification.',
              },
            ],
          },
        ],
      },
      {
        id: 'client-cancellation-rescheduling',
        number: '2',
        title: 'Client Cancellation & Rescheduling Policy',
        blocks: [
          {
            type: 'paragraph',
            text: 'Clients may cancel or reschedule appointments directly through their PsycBridge dashboard or by contacting support. Eligibility for refunds or rescheduling depends on when the request is made prior to the scheduled session start time:',
          },
          {
            type: 'table',
            table: {
              headers: [
                'Time Before Scheduled Session',
                'Online Video & Online Audio',
                'At-Home Consultations',
              ],
              rows: [
                [
                  'More than 24 Hours',
                  '100% Refund (less payment gateway fees) or free one-time reschedule',
                  '100% Refund (less payment gateway fees) or free one-time reschedule',
                ],
                [
                  'Between 6 to 24 Hours',
                  '50% Refund (less payment gateway fees) or one-time reschedule subject to practitioner availability',
                  '50% Refund (less payment gateway fees) to cover reserved travel and clinical block',
                ],
                [
                  'Less than 6 Hours (Late Cancellation)',
                  'No Refund (100% cancellation fee applies; practitioner receives full payout)',
                  'No Refund (100% cancellation fee applies; practitioner receives full payout)',
                ],
              ],
            },
          },
          {
            type: 'paragraph',
            emphasis: 'note',
            label: 'Note',
            text: 'A confirmed booking may be rescheduled a maximum of one (1) time at least 24 hours before the session without penalty. Any subsequent rescheduling requests will be treated as a new booking.',
          },
        ],
      },
      {
        id: 'client-no-show-late-arrival',
        number: '3',
        title: 'Client No-Show & Late Arrival Policy',
        blocks: [
          {
            type: 'paragraph',
            text: 'To protect practitioners against lost clinical hours:',
          },
          {
            type: 'list',
            items: [
              {
                label: 'Grace Period',
                text: 'Practitioners will wait in the encrypted Online Video/Audio room—or at the verified home address—for up to 15 minutes past the scheduled start time.',
              },
              {
                label: 'Client No-Show',
                text: 'If a client fails to join the online room or is unavailable at the verified address within 15 minutes of the start time without prior notice, the session is marked as a No-Show.',
              },
              {
                label: 'No Refund on No-Shows',
                text: '0% refund is issued for client no-shows. In accordance with our Practitioner Protection Policy, the practitioner receives their full session payout.',
              },
              {
                label: 'Late Arrivals',
                text: 'If a client joins within the 15-minute grace period, the session will still conclude at the originally scheduled end time so subsequent appointments are not delayed.',
              },
            ],
          },
        ],
      },
      {
        id: 'practitioner-cancellations-no-shows',
        number: '4',
        title: 'Practitioner Cancellations & No-Shows',
        blocks: [
          {
            type: 'paragraph',
            text: 'We hold our verified practitioners to strict punctuality and reliability standards:',
          },
          {
            type: 'list',
            items: [
              {
                label: 'Practitioner Cancellation',
                text: 'If a practitioner cancels a session at any time prior to the appointment, the client is entitled to either a 100% full refund (with no payment gateway fee deductions) or a free priority reschedule with the same or another verified practitioner.',
              },
              {
                label: 'Practitioner No-Show',
                text: 'If a practitioner fails to join an online session or arrive for an At-Home Consultation within 15 minutes of the scheduled start time, the client receives a 100% full refund (with no payment gateway fee deductions) or a complimentary rescheduled session.',
              },
            ],
          },
        ],
      },
      {
        id: 'at-home-consultation-rules',
        number: '5',
        title: 'At-Home Consultation Specific Rules (KYC & Safety)',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Incomplete KYC',
                text: 'For At-Home Consultations, clients must complete Aadhaar KYC verification at least 6 hours before the scheduled visit. Failure to complete KYC in time will result in automatic cancellation of the visit, treated as a Late Cancellation (no refund).',
              },
              {
                label: 'Safety Termination',
                text: 'If a practitioner triggers an SOS alert or terminates an At-Home Consultation due to unsafe environment conditions, harassment, or misrepresentation of address/identity, the session ends immediately with no refund to the client.',
              },
            ],
          },
        ],
      },
      {
        id: 'technical-issues-connectivity',
        number: '6',
        title: 'Technical Issues & Connectivity Failures',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Client-Side Issues',
                text: 'Clients are responsible for ensuring a stable internet connection and working device/audio before Online Video or Audio sessions. Interruptions caused by client-side network or device failure do not qualify for a refund.',
              },
              {
                label: 'Platform or Practitioner-Side Issues',
                text: "If a session cannot be conducted or completed due to a verified technical outage on PsycBridge's servers or the practitioner's internet failure, the client will be offered a free reschedule for the remaining/full duration or a 100% full refund (with no payment gateway fee deductions).",
              },
            ],
          },
        ],
      },
      {
        id: 'refund-processing-gateway-deductions',
        number: '7',
        title: 'Refund Processing & Gateway Deductions',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Payment Gateway Fee Deduction',
                text: 'For all voluntary client-initiated cancellations eligible for a refund, standard non-refundable payment gateway processing fees (and applicable GST on gateway fees) charged by our payment processor will be deducted from the refundable amount. No gateway fees are deducted if the cancellation is initiated by PsycBridge or the practitioner.',
              },
              {
                label: 'Refund Mode',
                text: 'All approved refunds are credited back to the original payment source (UPI, debit/credit card, or net banking) used during booking.',
              },
              {
                label: 'Processing Timeline',
                text: 'Refunds are initiated within 2–3 working days of cancellation approval and typically reflect in your bank account within 5–7 working days, depending on your bank or payment gateway.',
              },
            ],
          },
        ],
      },
      {
        id: 'contact-dispute-resolution',
        number: '8',
        title: 'Contact & Dispute Resolution',
        blocks: [
          {
            type: 'paragraph',
            text: 'For cancellation assistance, technical dispute reviews, or refund status inquiries, please reach out with your Booking ID:',
          },
          {
            type: 'list',
            items: [
              { label: 'Company', text: 'PsycBridge Pvt. Ltd.' },
              {
                label: 'Registered Office',
                text: 'House No. 156, Flat No. 9, Brahamjeet Complex, Mandawali, Delhi - 110092, India',
              },
              { label: 'Email', text: 'psycbridge@gmail.com' },
              { label: 'Phone / WhatsApp', text: '+91-7669577464' },
              { label: 'Website', text: 'psycbridge.com' },
            ],
          },
        ],
      },
    ],
  },

  {
    slug: 'informed-tele-therapy-consent',
    shortTitle: 'Tele-Therapy Consent',
    title: 'Informed Tele-Therapy & Consultation Consent',
    subtitle: 'Clinical scope, crisis boundaries, confidentiality guarantees & client responsibilities',
    categoryLabel: 'Clinical Informed Consent',
    audience: 'clients-and-platform',
    entity: 'PsycBridge Pvt. Ltd. | Website: psycbridge.com',
    effectiveOrUpdatedLabel: 'Last Updated',
    effectiveOrUpdatedValue: 'December 19, 2026',
    canonicalHref: '/policies/informed-tele-therapy-consent',
    aliases: ['tele-therapy-consent', 'informed-consent', 'consent'],
    summary:
      'Outlines consultation modes, non-emergency scope, benefits and clinical limitations of tele-therapy, zero-recording guarantee, mandatory legal confidentiality exceptions, and minor guardian rules.',
    intro: [
      'Before beginning mental health consultations through PsycBridge Pvt. Ltd. ("PsycBridge," "we," "our," or "us"), please read this Informed Consent document carefully. By checking the consent box, booking a session, or participating in a consultation, you acknowledge that you have read, understood, and agreed to the terms outlined below.',
    ],
    sections: [
      {
        id: 'consent-nature-of-services',
        number: '1',
        title: 'Nature of Services & Consultation Modes',
        blocks: [
          {
            type: 'paragraph',
            text: 'You are consenting to receive psychological counseling, psychotherapy, or mental wellness support from an independent, verified Mental Health Professional ("Practitioner") through one of PsycBridge’s three dedicated modes:',
          },
          {
            type: 'list',
            items: [
              {
                label: 'Online Video Consultation (45 Minutes)',
                text: 'Conducted via encrypted, browser-based HD video rooms.',
              },
              {
                label: 'Online Audio-Only Consultation (30 Minutes)',
                text: 'Conducted via low-bandwidth, voice-only encrypted rooms.',
              },
              {
                label: 'At-Home Consultation (60 Minutes)',
                text: 'In-person home visits conducted at your verified residential address.',
              },
            ],
          },
          {
            type: 'paragraph',
            emphasis: 'note',
            label: 'Scope of Practice',
            text: 'You understand that psychologists and counselors on PsycBridge provide psychological assessment, talk therapy, and emotional support. Unless explicitly consulting a licensed psychiatrist, Practitioners on the Platform do not prescribe psychiatric medications or provide medical diagnoses/certifications for medico-legal purposes.',
          },
        ],
      },
      {
        id: 'emergency-crisis-limitations',
        number: '2',
        title: 'Emergency & Crisis Limitations (Important)',
        blocks: [
          {
            type: 'paragraph',
            emphasis: 'alert',
            text: 'PsycBridge is not an emergency or crisis intervention service.',
          },
          {
            type: 'list',
            items: [
              {
                text: 'Online tele-therapy is not appropriate if you are experiencing acute psychiatric emergencies, active suicidal thoughts, severe self-harm urges, violent impulses, or acute psychotic episodes.',
              },
              {
                text: 'If you are in immediate danger or experiencing a mental health crisis, please stop using the Platform and immediately visit the nearest hospital emergency room, contact a trusted family member, or call India’s national 24/7 mental health helpline Tele MANAS at 14416 or 1-800-891-4416.',
              },
            ],
          },
        ],
      },
      {
        id: 'benefits-potential-risks',
        number: '3',
        title: 'Benefits & Potential Risks of Tele-Therapy',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Potential Benefits',
                text: 'Tele-therapy offers convenient, stigma-free access to verified mental health professionals from the privacy of your home without travel barriers.',
              },
              {
                label: 'Potential Risks & Limitations',
                text: 'Remote and digital mental health care carries certain inherent limitations:',
                subItems: [
                  {
                    label: 'Clinical Limitations',
                    text: 'Remote consultations (especially audio-only sessions) may limit a Practitioner’s ability to observe non-verbal body language or physical cues compared to in-person sessions.',
                  },
                  {
                    label: 'Technology Disruptions',
                    text: 'Sessions may occasionally be interrupted by internet bandwidth drops, power outages, or device malfunctions.',
                  },
                  {
                    label: 'Emotional Discomfort',
                    text: 'Discussing personal challenges or trauma in therapy may temporarily bring up difficult emotions, anxiety, or distress as part of the healing process.',
                  },
                  {
                    label: 'Referral to In-Person Care',
                    text: 'Your Practitioner may determine at any point that tele-therapy is unsuitable for your clinical needs and recommend transitioning to At-Home Consultations or in-person clinical care.',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'confidentiality-zero-recording',
        number: '4',
        title: 'Confidentiality, Zero-Recording & Legal Exceptions',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Strict Confidentiality',
                text: 'All information shared during your sessions is kept strictly confidential in accordance with professional ethical guidelines and India’s Digital Personal Data Protection (DPDP) Act, 2023. Your records are pseudonymized and stored on encrypted servers located in India.',
              },
              {
                label: 'Zero-Recording Guarantee',
                text: 'Server-side recording is permanently disabled on PsycBridge. Both clients and Practitioners are strictly prohibited from taking screenshots, screen recordings, or audio recordings of any session without prior written legal authorization.',
              },
              {
                label: 'Mandatory Exceptions to Confidentiality',
                text: 'Your Practitioner and PsycBridge are legally and ethically obligated to breach confidentiality and disclose necessary information without your consent if:',
                subItems: [
                  {
                    label: 'Risk of Harm to Self or Others',
                    text: 'There is an imminent, credible threat of suicide, severe self-harm, or physical harm to another identifiable person (in which case your emergency contact, crisis services, or local authorities will be notified).',
                  },
                  {
                    label: 'Abuse or Exploitation',
                    text: 'There is reasonable suspicion or disclosure of past or ongoing abuse, neglect, or exploitation of a minor (under 18), a senior citizen, or a person with a disability.',
                  },
                  {
                    label: 'Court Order / Legal Mandate',
                    text: 'Disclosure is compelled by a valid order from a competent Indian court or law enforcement agency.',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'client-responsibilities',
        number: '5',
        title: 'Client Responsibilities During Sessions',
        blocks: [
          {
            type: 'paragraph',
            text: 'To ensure a safe and effective therapeutic environment, you agree to:',
          },
          {
            type: 'list',
            items: [
              {
                label: 'Private Environment',
                text: 'Attend Online Video or Audio sessions from a quiet, private space where you cannot be overheard or interrupted by third parties.',
              },
              {
                label: 'Accurate Location & Emergency Contact',
                text: 'Provide accurate emergency contact details and confirm your physical location at the start of each session so emergency support can be dispatched if a crisis arises.',
              },
              {
                label: 'Sobriety & Conduct',
                text: 'Attend sessions free from the influence of alcohol or non-prescribed intoxicants, and treat Practitioners with mutual respect without harassment or abusive behavior.',
              },
              {
                label: 'At-Home Consultation Safety',
                text: 'For At-Home Consultations, complete mandatory Aadhaar KYC verification at least 6 hours prior to the visit and ensure a safe, respectful environment. Practitioners utilize live GPS check-ins and SOS tracking during home visits and may immediately terminate a session if safety is compromised.',
              },
            ],
          },
        ],
      },
      {
        id: 'consent-for-minors',
        number: '6',
        title: 'Consent for Minors (Under 18 Years)',
        blocks: [
          {
            type: 'paragraph',
            text: 'If the client is under 18 years of age, this Informed Consent must be reviewed and electronically signed by a parent or lawful guardian, who confirms their legal authority to consent to mental health services on behalf of the minor.',
          },
        ],
      },
      {
        id: 'voluntary-participation',
        number: '7',
        title: 'Voluntary Participation & Withdrawal of Consent',
        blocks: [
          {
            type: 'paragraph',
            text: 'Your participation in therapy is completely voluntary. You have the right to ask questions about your Practitioner’s therapeutic approach, decline any suggested exercise, switch Practitioners, or discontinue therapy at any time, subject to PsycBridge’s Cancellation & Refund Policy.',
          },
        ],
      },
      {
        id: 'electronic-acknowledgment',
        number: '8',
        title: 'Electronic Acknowledgment & Declaration',
        blocks: [
          {
            type: 'paragraph',
            text: 'By proceeding with booking and clicking "I Agree", you declare that:',
          },
          {
            type: 'list',
            items: [
              {
                text: 'You are at least 18 years of age (or are the parent/legal guardian consenting on behalf of a minor).',
              },
              {
                text: 'You have read and understood the scope, limitations, risks, and confidentiality exceptions of tele-therapy and home consultations.',
              },
              {
                text: 'You consent to data processing as outlined in PsycBridge’s Privacy Policy and Terms & Conditions, and agree to the 3-year statutory data retention policy.',
              },
            ],
          },
          {
            type: 'paragraph',
            emphasis: 'note',
            label: 'Grievance & Support Contact',
            text: 'PsycBridge Pvt. Ltd. | House No. 156, Flat No. 9, Brahamjeet Complex, Mandawali, Delhi - 110092, India | Grievance Officer: Mr. Ratnish Pandey | Email: psycbridge@gmail.com | Phone/WhatsApp: +91-7669577464',
          },
        ],
      },
    ],
  },

  {
    slug: 'practitioner-onboarding-agreement',
    shortTitle: 'Practitioner Onboarding',
    title: 'Practitioner Onboarding & Service Agreement',
    subtitle: 'Verification workflow, payout tiers, Founding 50 offer, referral bonus & T+2 settlement terms',
    categoryLabel: 'Practitioner Commercial Agreement',
    audience: 'practitioners',
    entity: 'PsycBridge Pvt. Ltd. | Platform: psycbridge.com',
    effectiveOrUpdatedLabel: 'Effective Date',
    effectiveOrUpdatedValue: 'Date of E-Signature',
    canonicalHref: '/policies/practitioner-onboarding-agreement',
    aliases: ['onboarding-agreement'],
    summary:
      'Governs 4-step practitioner verification, experience-based consultation payouts, Founding 50 0% first-session commission, rating-based tiers, +20% two-way referral bonuses, and T+2 settlements.',
    intro: [
      'This Practitioner Onboarding & Service Agreement ("Agreement") governs your registration, credential verification, listing, and commercial relationship with PsycBridge Pvt. Ltd. ("PsycBridge," "Company," "we," "our," or "us"), having its registered office at House No. 156, Flat No. 9, Brahamjeet Complex, Mandawali, Delhi - 110092, India, and you, the onboarded Mental Health Professional ("Practitioner," "Partner," or "you").',
    ],
    sections: [
      {
        id: 'purpose-platform-role',
        number: '1',
        title: 'Purpose & Platform Role',
        blocks: [
          {
            type: 'paragraph',
            text: 'PsycBridge operates a digital mental healthcare marketplace and clinical technology infrastructure connecting verified mental health professionals with clients across India via Online Video (45 mins), Online Audio-Only (30 mins), and At-Home Consultations (60 mins). By completing onboarding and e-signing this Agreement, you subscribe to PsycBridge’s listing, scheduling, encrypted consultation, and automated settlement services.',
          },
        ],
      },
      {
        id: 'four-step-digital-onboarding',
        number: '2',
        title: 'Four-Step Digital Onboarding & Credential Verification',
        blocks: [
          {
            type: 'paragraph',
            text: 'Your activation on the Platform follows a mandatory 4-step verification workflow:',
          },
          {
            type: 'list',
            items: [
              {
                label: 'Online Application',
                text: 'Submission of your practitioner profile via the official onboarding portal at psycbridge.com.',
              },
              {
                label: 'Document & KYC Submission',
                text: 'Uploading clear, valid copies of:',
                subItems: [
                  {
                    text: 'Relevant Master’s/M.Phil./Doctoral degree certificates in Psychology, Counseling, or Psychiatry;',
                  },
                  {
                    text: 'Valid Rehabilitation Council of India (RCI) registration certificate (mandatory for Clinical Psychologists);',
                  },
                  {
                    text: 'Permanent Account Number (PAN) card, Government ID, and active Indian bank account details (cancelled cheque/bank proof).',
                  },
                ],
              },
              {
                label: 'Credential Audit (2 Working Days)',
                text: 'PsycBridge conducts a clinical credential verification check within 2 working days. PsycBridge reserves the right to reject or hold applications that fail verification.',
              },
              {
                label: 'Agreement Execution & Go-Live',
                text: 'Upon approval and e-signing this Agreement, you configure your active consultation modes, working hours, and calendar slots to go live on the Platform.',
              },
            ],
          },
        ],
      },
      {
        id: 'commercial-terms-commissions',
        number: '3',
        title: 'Commercial Terms, Commissions & Introductory Offers',
        blocks: [
          {
            type: 'subheading',
            title: '3.1 Base Consultation Payouts',
          },
          {
            type: 'paragraph',
            text: 'Your base session payout is determined by your verified field experience and selected consultation mode:',
          },
          {
            type: 'table',
            table: {
              headers: [
                'Consultation Mode & Duration',
                '0–5 Years Exp.',
                '5–10 Years Exp.',
                '10–15 Years Exp.',
                '15+ Years Exp.',
              ],
              rows: [
                ['Online Video (45 mins)', '₹625', '₹1,050', '₹1,725', '₹2,450'],
                ['Online Audio-Only (30 mins)', '₹400', '₹720', '₹1,200', '₹2,080'],
                [
                  'At-Home Consultation (60 mins)',
                  '₹3,900 (All eligible experience tiers)',
                  '₹3,900',
                  '₹3,900',
                  '₹3,900',
                ],
              ],
            },
          },
          {
            type: 'subheading',
            title: '3.2 "Founding 50" First-Consultation Offer (0% Commission)',
          },
          {
            type: 'list',
            items: [
              {
                label: '100% Fee Retention',
                text: 'On your first completed consultation on PsycBridge, the Platform charges 0% commission, allowing you to retain 100% of your base session payout.',
              },
              {
                label: 'Founding 50 Perks',
                text: 'Practitioners onboarded within the initial "Founding 50" cohort receive a "Founding 50 Member" profile badge and priority placement in Delhi NCR search results, subject to maintaining active calendar availability.',
              },
            ],
          },
          {
            type: 'subheading',
            title: '3.3 Rating-Based Platform Commission (From 2nd Consultation Onward)',
          },
          {
            type: 'paragraph',
            text: 'Following your first consultation, standard Platform service fees apply dynamically based on your verified client rating and service reliability score:',
          },
          {
            type: 'table',
            table: {
              headers: ['Practitioner Rating Tier', 'Platform Commission', 'Practitioner Net Share'],
              rows: [
                [
                  'Tier 1: 4.8★ to 5.0★ (Top Rated)',
                  '[e.g., 15%]',
                  '[e.g., 85%] of Base Session Fee',
                ],
                [
                  'Tier 2: 4.2★ to 4.7★ (Standard)',
                  '[e.g., 20%]',
                  '[e.g., 80%] of Base Session Fee',
                ],
                [
                  'Tier 3: Below 4.2★ or New (<5 Ratings)',
                  '[e.g., 25%]',
                  '[e.g., 75%] of Base Session Fee',
                ],
              ],
            },
          },
          {
            type: 'paragraph',
            emphasis: 'note',
            label: 'Note',
            text: "Exact commission percentages are displayed transparently on your Practitioner Dashboard prior to slot confirmation and may be revised by PsycBridge with 15 days' prior notice.",
          },
        ],
      },
      {
        id: 'two-way-referral-bonus',
        number: '4',
        title: 'Two-Way Referral Bonus Program (+20%)',
        blocks: [
          {
            type: 'paragraph',
            text: 'PsycBridge rewards network growth through a mutual referral incentive:',
          },
          {
            type: 'list',
            items: [
              {
                label: 'Referrer Bonus (+20%)',
                text: 'When you refer another qualified mental health professional using your unique referral code/link and they successfully complete onboarding and their first paid consultation, you earn a +20% bonus on the base payout of your next completed consultation.',
              },
              {
                label: 'Referee Bonus (+20%)',
                text: 'The referred practitioner also receives a +20% bonus on their next consultation payout immediately after completing their first session.',
              },
              {
                label: 'Example',
                text: 'On a ₹625 Online Video session with 0% commission + 20% bonus, your direct payout equals ₹750 (₹625 + ₹125).',
              },
              {
                label: 'Anti-Fraud Condition',
                text: 'Self-referrals, duplicate accounts, or sham bookings will result in immediate forfeiture of bonuses and account suspension.',
              },
            ],
          },
        ],
      },
      {
        id: 'payout-settlements-taxes',
        number: '5',
        title: 'Payout Settlements, No-Show Protection & Taxes',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'T+2 Bank Settlement',
                text: 'All earned consultation payouts, referral bonuses, and protected cancellation fees are settled automatically via NEFT/IMPS to your verified bank account within T+2 working days (where T is the date of session completion).',
              },
              {
                label: 'No-Show & Late Cancellation Payouts',
                text: 'If a client cancels less than 6 hours before the session or fails to join/answer within the 15-minute grace period, you receive 100% of your applicable net payout.',
              },
              {
                label: 'TDS & GST Compliance',
                text: 'Payouts are subject to statutory TDS deductions under the Income Tax Act, 1961. PsycBridge generates automated monthly/quarterly TDS and GST compliance statements in your dashboard. You remain responsible for your personal tax filings and GST registration (if your aggregate annual turnover crosses statutory thresholds).',
              },
            ],
          },
        ],
      },
      {
        id: 'service-standards-safety',
        number: '6',
        title: 'Service Standards, Safety & Platform Integrity',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Calendar Accuracy',
                text: 'You agree to keep your availability calendar updated in real time. Unexcused practitioner cancellations or no-shows negatively impact your rating tier and search ranking.',
              },
              {
                label: 'Zero-Recording & DPDP Compliance',
                text: 'Server-side recording is permanently disabled. You must never record sessions or store client data outside PsycBridge’s encrypted, India-hosted servers (which retain records for 3 years under the DPDP Act, 2023).',
              },
              {
                label: 'At-Home Safety Protocol',
                text: 'For At-Home Consultations, you must only visit Aadhaar KYC-verified clients and activate the Platform’s live GPS check-in upon arrival and check-out. You may trigger the SOS alert and exit immediately if personal safety is threatened.',
              },
              {
                label: 'Non-Circumvention',
                text: 'You agree not to solicit PsycBridge clients for off-platform private consultations or direct UPI/cash payments for 12 months following their last booking on the Platform.',
              },
            ],
          },
        ],
      },
      {
        id: 'account-suspension-termination',
        number: '7',
        title: 'Account Suspension & Termination',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'By Practitioner',
                text: "You may deactivate your profile or terminate this Agreement at any time with 7 days' written notice, after fulfilling all previously booked appointments.",
              },
              {
                label: 'By PsycBridge',
                text: 'PsycBridge may suspend your listing or terminate this Agreement immediately if you provide false credentials, breach client confidentiality, violate anti-circumvention rules, or receive repeated verified safety/conduct complaints.',
              },
              {
                label: 'Final Payouts',
                text: 'All undisputed pending earnings will be disbursed within the standard T+2 working day cycle upon termination.',
              },
            ],
          },
        ],
      },
      {
        id: 'onboarding-governing-law',
        number: '8',
        title: 'Governing Law & Grievance Redressal',
        blocks: [
          {
            type: 'paragraph',
            text: 'This Agreement is governed by the laws of India, with exclusive jurisdiction vested in the courts of Delhi, India. For onboarding, payout, or compliance support, contact:',
          },
          {
            type: 'list',
            items: [
              { label: 'Company', text: 'PsycBridge Pvt. Ltd.' },
              { label: 'Grievance Officer', text: 'Mr. Ratnish Pandey' },
              {
                label: 'Registered Office',
                text: 'House No. 156, Flat No. 9, Brahamjeet Complex, Mandawali, Delhi - 110092, India',
              },
              {
                label: 'Email & Phone / WhatsApp',
                text: 'psycbridge@gmail.com | +91-7669577464',
              },
            ],
          },
          {
            type: 'paragraph',
            emphasis: 'note',
            label: 'Electronic Acceptance',
            text: 'By clicking "Complete Onboarding & E-Sign", you confirm that you have verified your credentials and agree to the commercial and service terms above.',
          },
        ],
      },
    ],
  },

  {
    slug: 'independent-contractor-agreement',
    shortTitle: 'Contractor Agreement',
    title: 'Psychologist Independent Contractor Agreement',
    subtitle: 'Independent clinical autonomy, non-exclusivity, ethical obligations & indemnification',
    categoryLabel: 'Practitioner Legal Contract',
    audience: 'practitioners',
    entity: 'PsycBridge Pvt. Ltd.',
    effectiveOrUpdatedLabel: 'Effective Date',
    effectiveOrUpdatedValue: 'Date of E-Signature',
    canonicalHref: '/policies/independent-contractor-agreement',
    aliases: ['contractor-agreement'],
    summary:
      'Defines independent contractor status, RCI/credential warranties, payout tiers, Section 194J TDS compliance, clinical ethics, 12-month non-solicitation, and clinical indemnification.',
    intro: [
      'This Independent Contractor Agreement ("Agreement") is entered into by and between PsycBridge Pvt. Ltd. ("Company," "PsycBridge," "we," "our," or "us"), a company incorporated under the Companies Act, 2013, having its registered office at House No. 156, Flat No. 9, Brahamjeet Complex, Mandawali, Delhi - 110092, India; AND [Practitioner Full Name] ("Practitioner," "Contractor," or "you"), residing at [Practitioner Address], holding PAN [PAN Number] and RCI/Professional Registration No. [Registration Number, if applicable].',
      '(Company and Practitioner are individually referred to as a "Party" and collectively as the "Parties.")',
    ],
    sections: [
      {
        id: 'engagement-independent-status',
        number: '1',
        title: 'Engagement & Independent Contractor Status',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: '1.1 Non-Exclusive Engagement',
                text: 'PsycBridge engages the Practitioner on a non-exclusive, independent contractor basis to provide professional psychological counseling and mental wellness consultations to clients ("Clients") via psycbridge.com (the "Platform").',
              },
              {
                label: '1.2 No Employer-Employee Relationship',
                text: 'Nothing in this Agreement creates an employment, agency, partnership, or joint venture relationship. The Practitioner has complete autonomy over their working hours, consultation modes selected, and clinical methodologies, and is not entitled to employee benefits, PF, ESI, or paid leave.',
              },
            ],
          },
        ],
      },
      {
        id: 'practitioner-credentials-verification',
        number: '2',
        title: 'Practitioner Credentials & Verification',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: '2.1 Mandatory Disclosures',
                text: 'Prior to onboarding, the Practitioner shall submit valid copies of their academic degree(s), Rehabilitation Council of India (RCI) registration certificate (where applicable for clinical psychologists), government ID, PAN card, and bank account details.',
              },
              {
                label: '2.2 Continuous Compliance',
                text: 'The Practitioner warrants that all submitted credentials are genuine, active, and valid under Indian law, and agrees to notify PsycBridge immediately if any license or registration is suspended, revoked, or challenged.',
              },
            ],
          },
        ],
      },
      {
        id: 'scope-of-consultation-modes',
        number: '3',
        title: 'Scope of Consultation Modes',
        blocks: [
          {
            type: 'paragraph',
            text: 'The Practitioner may opt into one or more of the following three consultation modes on the Platform:',
          },
          {
            type: 'list',
            items: [
              {
                label: 'Online Video Consultations (45-Minute Slot)',
                text: 'Encrypted, browser-based HD video sessions.',
              },
              {
                label: 'Online Audio-Only Consultations (30-Minute Slot)',
                text: 'Low-bandwidth, encrypted voice-only sessions.',
              },
              {
                label: 'At-Home Consultations (60-Minute Slot)',
                text: 'In-person home visits within designated service zones (such as Delhi NCR) for verified Clients.',
              },
            ],
          },
        ],
      },
      {
        id: 'compensation-payout-structure',
        number: '4',
        title: 'Compensation, Payout Structure & Founding 50 Perks',
        blocks: [
          {
            type: 'subheading',
            title: '4.1 Base Session Payout Tiers',
          },
          {
            type: 'paragraph',
            text: 'Subject to rating-based platform commission structures after the introductory offer, the standard base payout structure per completed session is as follows:',
          },
          {
            type: 'list',
            items: [
              {
                label: 'Online Video Consultations (45 mins)',
                text: 'Tiered by verified post-qualification experience:',
                subItems: [
                  { label: '0–5 Years Experience', text: '₹625 per session' },
                  { label: '5–10 Years Experience', text: '₹1,050 per session' },
                  { label: '10–15 Years Experience', text: '₹1,725 per session' },
                  { label: '15+ Years Experience', text: '₹2,450 per session' },
                ],
              },
              {
                label: 'Online Audio-Only Consultations (30 mins)',
                text: 'Tiered by verified post-qualification experience:',
                subItems: [
                  { label: '0–5 Years Experience', text: '₹400 per session' },
                  { label: '5–10 Years Experience', text: '₹720 per session' },
                  { label: '10–15 Years Experience', text: '₹1,200 per session' },
                  { label: '15+ Years Experience', text: '₹2,080 per session' },
                ],
              },
              {
                label: 'At-Home Consultations (60 mins)',
                text: 'Standardized residential visit payout:',
                subItems: [
                  { label: 'All Eligible Experience Levels', text: '₹3,900 per session' },
                ],
              },
            ],
          },
          {
            type: 'paragraph',
            emphasis: 'note',
            label: 'Note',
            text: 'Applicable platform commissions based on Practitioner ratings apply after the First Consultation Offer, as communicated on the Practitioner Dashboard.',
          },
          {
            type: 'subheading',
            title: '4.2 Founding 50 Early Partner Program Perks (If Applicable)',
          },
          {
            type: 'paragraph',
            text: 'If onboarded under the "Founding 50" cohort:',
          },
          {
            type: 'list',
            items: [
              {
                label: '0% Commission on First Consultation',
                text: 'You retain 100% of your consultation fee on your first completed session.',
              },
              {
                label: 'Two-Way Referral Bonus (+20%)',
                text: 'For every verified practitioner you refer who completes their first consultation on PsycBridge, both you and the referred practitioner receive a +20% bonus on your respective next consultation payouts.',
              },
              {
                label: 'Profile Visibility',
                text: 'You receive the "Founding 50 Member" profile badge.',
              },
            ],
          },
          {
            type: 'subheading',
            title: '4.3 No-Show & Late Cancellation Protection',
          },
          {
            type: 'list',
            items: [
              {
                text: 'If a Client cancels less than 6 hours before the scheduled session or fails to attend within the 15-minute grace period ("No-Show"), the Practitioner shall receive their full applicable session payout, provided the Practitioner was present and ready in the session room or at the verified home address.',
              },
              {
                text: 'If the Practitioner cancels a confirmed session or fails to join/arrive within 15 minutes of the start time, ₹0 payout is earned, and repeated unexcused no-shows may result in profile suspension.',
              },
            ],
          },
        ],
      },
      {
        id: 'settlement-tax-compliance',
        number: '5',
        title: 'Settlement & Tax Compliance',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: '5.1 T+2 Bank Settlement',
                text: 'Approved payouts for completed sessions (and protected no-shows) are settled directly to the Practitioner’s registered bank account within T+2 working days (where T is the date of session completion).',
              },
              {
                label: '5.2 TDS & GST',
                text: 'Payouts are subject to statutory Tax Deducted at Source (TDS) under the Income Tax Act, 1961 (e.g., Section 194J, as applicable). PsycBridge provides automated monthly/quarterly TDS and GST compliance statements via the Practitioner Portal. The Practitioner is solely responsible for filing their personal income tax returns and GST filings (if registered).',
              },
            ],
          },
        ],
      },
      {
        id: 'clinical-ethics-privacy-safety',
        number: '6',
        title: 'Clinical Ethics, Privacy & Safety Protocols',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: '6.1 Zero-Recording & Confidentiality',
                text: 'Server-side recording is permanently disabled on PsycBridge. The Practitioner shall never record, screenshot, or broadcast any session and shall maintain strict client confidentiality in compliance with the Digital Personal Data Protection (DPDP) Act, 2023 and ethical standards.',
              },
              {
                label: '6.2 Mandatory Exceptions',
                text: 'The Practitioner must promptly report and escalate situations involving imminent risk of suicide/self-harm, harm to others, or suspected abuse of minors, senior citizens, or persons with disabilities in accordance with Indian law.',
              },
              {
                label: '6.3 At-Home Consultation Safety',
                text: 'During At-Home Consultations, the Practitioner agrees to use PsycBridge’s mandatory GPS check-in/check-out feature and only visit Clients whose Aadhaar KYC has been verified on the Platform. If the Practitioner feels unsafe at any point, they are authorized to immediately terminate the visit and trigger the Platform’s SOS alert.',
              },
              {
                label: '6.4 No Off-Platform Solicitation',
                text: 'For a period of 12 months following a Client’s last session on PsycBridge, the Practitioner shall not solicit, divert, or accept direct private payments from Clients introduced through the Platform to bypass Platform fees.',
              },
            ],
          },
        ],
      },
      {
        id: 'data-retention-ip',
        number: '7',
        title: 'Data Retention & Intellectual Property',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Clinical Records',
                text: 'Session notes and records maintained on the Platform are encrypted, pseudonymized, and retained for a statutory period of 3 years in accordance with PsycBridge’s Privacy Policy.',
              },
              {
                label: 'Platform IP',
                text: 'All software, branding, logos, encrypted video/audio infrastructure, and content on psycbridge.com remain the exclusive intellectual property of PsycBridge Pvt. Ltd.',
              },
            ],
          },
        ],
      },
      {
        id: 'indemnification-limitation-liability',
        number: '8',
        title: 'Indemnification & Limitation of Liability',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Clinical Responsibility',
                text: 'The Practitioner is solely responsible for the clinical judgment, advice, and therapeutic services rendered to Clients. The Practitioner agrees to indemnify and hold harmless PsycBridge Pvt. Ltd., its directors, and employees against any claims, damages, or legal proceedings arising from clinical negligence, breach of confidentiality, or misrepresentation of credentials.',
              },
              {
                label: 'Platform Liability',
                text: 'PsycBridge acts solely as a technology facilitator connecting Clients and independent Practitioners and assumes no liability for clinical outcomes.',
              },
            ],
          },
        ],
      },
      {
        id: 'term-termination',
        number: '9',
        title: 'Term & Termination',
        blocks: [
          {
            type: 'list',
            items: [
              {
                label: 'Termination for Convenience',
                text: "Either Party may terminate this Agreement at any time by giving 7 days' written notice via email, provided all confirmed upcoming appointments are either completed or properly transitioned.",
              },
              {
                label: 'Immediate Termination',
                text: 'PsycBridge may suspend or terminate this Agreement immediately without notice in cases of credential fraud, ethical misconduct, breach of client privacy, off-platform solicitation, or repeated no-shows.',
              },
              {
                label: 'Post-Termination Settlement',
                text: 'Any undisputed payouts earned prior to termination shall be settled within the standard T+2 working day cycle.',
              },
            ],
          },
        ],
      },
      {
        id: 'contractor-governing-law',
        number: '10',
        title: 'Governing Law & Dispute Resolution',
        blocks: [
          {
            type: 'paragraph',
            text: 'This Agreement shall be governed by the laws of India. Any disputes arising out of or in connection with this Agreement shall be subject to the exclusive jurisdiction of the competent courts in Delhi, India.',
          },
        ],
      },
      {
        id: 'electronic-acceptance-signatures',
        title: 'Electronic Acceptance & Signatures',
        blocks: [
          {
            type: 'paragraph',
            text: 'By clicking "I Accept & E-Sign" on the PsycBridge Onboarding Portal, the Practitioner acknowledges that they have read, understood, and agreed to be legally bound by this Agreement.',
          },
          {
            type: 'list',
            items: [
              {
                label: 'For PsycBridge Pvt. Ltd.',
                text: 'Authorized Signatory: Mr. Ratnish Pandey, Co-Founder & Director | Registered Office: House No. 156, Flat No. 9, Brahamjeet Complex, Mandawali, Delhi - 110092, India',
              },
              {
                label: 'Practitioner / Independent Contractor',
                text: 'Name & Date captured electronically at time of E-Signature on the PsycBridge Onboarding Portal.',
              },
            ],
          },
        ],
      },
    ],
  },
]

export function getPolicyBySlug(slug: string): PolicyDocument | undefined {
  const normalized = slug.trim().toLowerCase()
  return POLICY_DOCUMENTS.find(
    (doc) =>
      doc.slug === normalized ||
      (doc.aliases && doc.aliases.some((alias) => alias.toLowerCase() === normalized)),
  )
}

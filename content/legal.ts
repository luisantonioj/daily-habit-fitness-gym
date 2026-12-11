export type LegalSection = {
  heading: string;
  paragraphs?: readonly string[];
  items?: readonly string[];
};

export type LegalDocument = {
  slug: "privacy" | "accessibility" | "terms";
  title: string;
  metaDescription: string;
  summary: string;
  lastUpdated: string;
  sections: readonly LegalSection[];
};

export const legalReviewNotice =
  "Draft for owner review. This page describes how the website currently works, but the wording has not yet been approved by the gym owner or reviewed by a legal adviser. Items marked [OWNER TO CONFIRM] must be completed before launch.";

export const legalLinks = [
  ["Privacy Notice", "/privacy"],
  ["Accessibility Statement", "/accessibility"],
  ["Terms of Use", "/terms"],
] as const;

export const privacyNotice: LegalDocument = {
  slug: "privacy",
  title: "Privacy Notice",
  metaDescription: "How Daily Habit Fitness Gym collects, uses, and protects the details you share through the website registration form.",
  summary:
    "This notice explains what information Daily Habit Fitness Gym collects when you request an introductory session through this website, why we collect it, and how you can reach us about it.",
  lastUpdated: "[OWNER TO CONFIRM]",
  sections: [
    {
      heading: "Who is responsible for your information",
      paragraphs: [
        "Daily Habit Fitness Gym, Purok 1, Brgy. Ibabao, Cuenca, Batangas, is responsible for the personal information collected through this website.",
        "Privacy contact: [OWNER TO CONFIRM — name, email, and phone of the person handling privacy requests].",
      ],
    },
    {
      heading: "What we collect",
      paragraphs: ["When you submit the registration form, we collect only:"],
      items: [
        "Your name and email address.",
        "Your phone number, if you choose to give it.",
        "How you prefer to be contacted, your main fitness goal, and any optional message you write.",
        "The date and time you agreed to this notice.",
        "Basic campaign information from the page link you used (for example, utm_source, utm_medium, or utm_campaign), when present.",
      ],
    },
    {
      heading: "What we do not collect",
      paragraphs: [
        "The form does not ask for medical history, diagnoses, injury details, payment details, or government ID numbers. Please do not include sensitive health information in the optional message.",
        "Your light or dark theme choice is saved only in your own browser and is never sent to us.",
      ],
    },
    {
      heading: "Why we use it",
      items: [
        "To contact you about your free introductory session and answer your questions.",
        "To send you a confirmation email after you submit the form.",
        "To give our coach a daily summary of new inquiries so nobody is missed.",
        "To understand which channels (such as Facebook posts) bring visitors to the website.",
      ],
      paragraphs: [
        "We use your information only for these purposes, based on the consent you give when you tick the box on the form. We do not sell your information.",
      ],
    },
    {
      heading: "Where your information is kept",
      paragraphs: [
        "Your submission is stored in a private Google Sheet that only authorized gym staff can open. Confirmation and coach summary emails are sent through Resend, an email delivery service. The website is hosted on Vercel. These providers process your information on our behalf and may store it outside the Philippines.",
      ],
    },
    {
      heading: "How long we keep it",
      paragraphs: [
        "[OWNER TO CONFIRM — how long inquiries are kept, for example a set number of months after the last contact, and how they are deleted.]",
      ],
    },
    {
      heading: "Your rights",
      paragraphs: [
        "Under the Data Privacy Act of 2012 (Republic Act No. 10173), you may ask to see the information we hold about you, correct it, or have it deleted, and you may withdraw your consent at any time. Withdrawing consent does not affect contact that already happened.",
        "To make a request, contact the privacy contact above. If you are not satisfied with our response, you may file a complaint with the National Privacy Commission.",
      ],
    },
    {
      heading: "Changes to this notice",
      paragraphs: ["If we change how we use your information, we will update this page and the date at the top."],
    },
  ],
};

export const accessibilityStatement: LegalDocument = {
  slug: "accessibility",
  title: "Accessibility Statement",
  metaDescription: "Daily Habit Fitness Gym's commitment to an accessible website and how to report a barrier.",
  summary:
    "We want everyone to be able to learn about Daily Habit Fitness Gym and request an introductory session, whatever device or assistive technology they use.",
  lastUpdated: "[OWNER TO CONFIRM]",
  sections: [
    {
      heading: "What we do",
      items: [
        "Use headings, landmarks, and labelled form fields so screen readers can navigate the page.",
        "Provide a skip link and support full keyboard navigation.",
        "Show form errors next to the field they relate to.",
        "Offer dark and light themes, both designed for readable contrast.",
        "Give images text descriptions and keep background video muted and decorative.",
        "Check pages with automated accessibility tests during development.",
      ],
    },
    {
      heading: "Our goal",
      paragraphs: [
        "We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.1 at level AA. Some content, such as sample photos supplied by third parties, may not yet fully meet this goal.",
      ],
    },
    {
      heading: "Report a barrier",
      paragraphs: [
        "If something on this website is hard to use, please tell us what page you were on and what went wrong, and we will try to help and fix it.",
        "Contact: [OWNER TO CONFIRM — email or phone for accessibility feedback].",
      ],
    },
  ],
};

export const termsOfUse: LegalDocument = {
  slug: "terms",
  title: "Terms of Use",
  metaDescription: "The terms for using the Daily Habit Fitness Gym website.",
  summary: "These terms cover your use of this website. They do not replace any membership agreement you sign at the gym.",
  lastUpdated: "[OWNER TO CONFIRM]",
  sections: [
    {
      heading: "About this website",
      paragraphs: [
        "This website introduces Daily Habit Fitness Gym and lets you request a free introductory session. Submitting the form is an inquiry only. It does not create a membership, booking, or payment obligation.",
      ],
    },
    {
      heading: "Information on the site",
      paragraphs: [
        "We try to keep details such as hours, programs, and membership options accurate, but they may change. Rates and session packages are confirmed in person at the gym.",
        "Nothing on this website is medical advice. Please check with a doctor before starting a new exercise program if you have any health concerns.",
      ],
    },
    {
      heading: "Your use of the site",
      paragraphs: [
        "Please give accurate details when you contact us and do not misuse the form, for example by sending spam or someone else's information.",
      ],
    },
    {
      heading: "Content ownership",
      paragraphs: [
        "Photos, videos, logos, and text on this website belong to Daily Habit Fitness Gym or are used with permission. Please do not copy them without asking.",
      ],
    },
    {
      heading: "Membership terms",
      paragraphs: ["[OWNER TO CONFIRM — where members can read the full membership and cancellation terms.]"],
    },
    {
      heading: "Contact",
      paragraphs: ["Questions about these terms: [OWNER TO CONFIRM — contact email or phone]."],
    },
  ],
};

import type { TranslationKey } from "./he";

// English UI text. Downloaded only when a visitor picks English (see
// LanguageContext), never part of the first page load. The type makes sure it
// has exactly the same keys as he.ts.
export const en: Record<TranslationKey, string> = {
  heroEyebrow: "Permanent makeup & eyebrow design in Jerusalem",
  heroTitleMain: "To treat your face",
  heroTitleLine2Prefix: "the precision",
  heroTitleHighlight: "That they deserve",
  heroSubtitle:
    "Advanced cosmetic treatments, permanent makeup, evening makeup, bridal makeup, eyebrow shaping, facial waxing, professional training courses.",
  whatsappCta: "Chat with us on WhatsApp",
  facebookCta: "Follow us on Facebook",
  facebookCtaMobile: "Facebook",
  whatsappCtaCore: "Chat with us",
  whatsappCtaSuffix: "on WhatsApp",
  featureDiagnostics: "A treatment tailored\njust for you",
  featurePersonalService: "Personal service\nand close guidance",
  featureEquipped: "Fully equipped clinic\nHigh standards",
  featureMaterials: "Quality natural materials",
  heroBadgeLine1: "A standard of",
  heroBadgeLine2: "luxury",
  heroBadgeLine3: "Professionalism and precision",

  servicesTitle: "Our Services",
  servicesTitleKicker: "Our",
  servicesTitleMain: "Services",
  servicesImageLabel: "Image coming soon",
  detailsLink: "Learn more",
  service1Title: "Permanent Makeup",
  service1Desc: "Eyebrows, eyeliner, and the lower lash line – for a natural and precise result.",
  service2Title: "Bridal & Evening Makeup",
  service2Desc: "Professional makeup for weddings and special events.",
  service3Title: "Training Courses",
  service3Desc: "Professional permanent makeup courses with personal guidance.",
  service4Title: "Facial Waxing",
  service4Desc: "Gentle hair removal from the upper lip, chin and cheeks.",
  service5Title: "Eyebrow Design",
  service5Desc: "A clean, precise shape that suits your features.",

  privateCoursesIntro: "Private training courses with close personal guidance, tailored to your pace and level.",
  pcCourse1Title: "Microblading Permanent Makeup",
  pcCourse1Desc:
    "Professional training in the microblading technique for natural, precise eyebrows, with personal step-by-step guidance.",
  pcCourse1MethodsLabel: "Three methods taught:",
  pcCourse1Method1: "Hair-stroke method",
  pcCourse1Method2: "Powder method",
  pcCourse1Method3: "Combined method",
  pcCourse2Title: "Eyebrow Shaping",
  pcCourse2Desc:
    "Providing professional tools for designing and sculpting natural, customized eyebrows, from theory to practical practice.",

  // Names of buttons that show only an icon, for screen readers.
  ariaOpenMenu: "Open menu",
  ariaCloseMenu: "Close menu",
  ariaClose: "Close",
  ariaGoHome: "Go to home page",
  notFoundTitle: "Page not found",
  notFoundText: "The address may have changed or been mistyped.",
  ariaChooseLanguage: "Choose language",
  ariaPhone: "Phone",
  ariaShowPassword: "Show password",
  ariaHidePassword: "Hide password",

  menu: "Menu",
  menuInfoTitle: "Useful Information",
  menuPrivacy: "Privacy\nPolicy",
  menuTerms: "Terms\nof Use",
  menuAccessibility: "Accessibility\nStatement",
  faq: "FAQ",
  healthDeclaration: "Health Declaration",
  careInstructions: "Treatment Instructions",
  privateCourses: "Course Guidance",
  login: "Login",
  privacyPolicy: "Privacy Policy",
  accessibility: "Accessibility Statement",
  termsOfUse: "Terms of Use",
  comingSoon: "Page content coming soon.",

  loginSubtitle: "Site admin sign-in",
  loginEmailLabel: "Email",
  loginPasswordLabel: "Password",
  loginSubmit: "Log In",
  loginSubmitting: "Logging in...",
  loginEmailRequired: "Email is required",
  loginEmailInvalid: "Please enter a valid email address",
  loginPasswordRequired: "Password is required",
  loginPasswordTooShort: "Password must be at least 6 characters",
  loginInvalidCredentials: "Invalid email or password",
  loginGenericError: "Something went wrong. Please try again later.",
  loginSuccessTitle: "Logged in successfully",
  loginSuccessText: "You are now signed in as the site admin.",
  adminBadge: "Admin",
  logout: "Log Out",
  editModeToggle: "Edit Mode",
  editFieldTitle: "Edit Text",
  editTextHebrewLabel: "Hebrew",
  editTextEnglishLabel: "English",
  editSave: "Save",
  editSaving: "Saving...",
  editBothFieldsRequired: "Both fields are required",
  editSessionExpired: "Your session has expired, please log in again",
  editGenericError: "Something went wrong. Please try again.",
  editImageTitle: "Edit Image",
  editImageUploadLabel: "Upload a new image",
  editImageInvalidType: "Please choose a JPEG, PNG or WebP file",
  editImageTooLarge: "Image is too large (max 15MB)",
  adminDashboardTitle: "Admin Area",
  adminDeclarationsTab: "Health declarations",
  adminHealthDeclarationsEmpty: "No health declarations received yet.",
  adminHealthDeclarationsLiveOnly: "Customers' health declarations only appear on the live site.",
  adminHealthDeclarationsError: "Failed to load declarations. Try refreshing the page.",
  adminUnauthorized: "You are not authorized to view this page.",
  adminAnswerYes: "Yes",
  adminAnswerNo: "No",
  adminAnswerMissing: "⚠ Not answered",
  adminAnswerNotAsked: "Not asked",
  adminDetailLabel: "Details",
  adminConsentsTitle: "Customer confirmations",
  adminConsentChecked: "✓ Checked",
  adminConsentNotChecked: "✕ Not checked",
  adminConsentNotRecorded: "⚠ Not recorded",
  adminDeclarationIssue: "⚠ Declaration issue",
  adminSearchPlaceholder: "Search by customer name or date",
  adminClearSearch: "Clear search",
  adminNoSearchResults: "No health declarations match your search.",
  adminLoadMore: "Show More",
  adminLoadingMore: "Loading more...",
  adminVisitsTitle: "Site visits",
  adminVisitsRangeLabel: "Time range",
  adminVisitsLast30: "30 days",
  adminVisitsAllTime: "All time",
  adminVisitsSince: "Since",
  adminVisitsVisitors: "visitors",
  adminVisitsVisitorsHeading: "Visitors",
  adminVisitsViewsHeading: "Page views",
  adminVisitsTodayHeading: "Visitors today",
  adminVisitsPagesHeading: "Pages viewed",
  visitsOptOutTitle: "This device isn't counted",
  visitsOptOutText: "Visits from this browser won't be added to the site's visit counter, even without logging in to the admin page. This is saved for good; there is no need to open the link again.",
  visitsOptOutOtherDevices: "To leave out another device too, open this link on it as well. Each browser is remembered separately, and only clearing its browsing data undoes this.",
  visitsOptOutUndo: "Count this device again",
  visitsOptInTitle: "This device is counted",
  visitsOptInText: "Visits from this browser are counted like any visitor's.",
  visitsOptInRedo: "Don't count this device",
  visitsOptOutSaving: "Saving...",
  visitsOptOutErrorTitle: "Couldn't save",
  visitsOptOutErrorText: "Check your internet connection and try again.",
  visitsOptOutRetry: "Try again",
  adminVisitsChartTitle: "Visitors per day",
  adminVisitsChartTitleWeek: "Visitors per week",
  adminVisitsChartTitleMonth: "Visitors per month",
  adminVisitsPageHome: "Home page",
  adminVisitsTableView: "Show as a table",
  adminVisitsDate: "Date",
  adminVisitsWeek: "Week",
  adminVisitsMonth: "Month",
  adminVisitsWeekOf: "Week of",
  adminVisitsError: "Error loading visit data. Try refreshing the page.",
  adminHostingTitle: "Server and storage",
  adminHostingError: "Couldn't load the server data. Please try again later.",
  adminHostingLiveOnly: "This data is only available on the live site.",
  adminHostingItem: "Item",
  adminHostingUsed: "Used in the last 30 days",
  adminHostingFree: "Free quota",
  adminHostingRequests: "Server requests",
  adminHostingServerTime: "Server running time",
  adminHostingTransfer: "Site traffic",
  adminHostingSiteStorage: "Site file storage",
  adminHostingDatabaseReads: "Database reads",
  adminHostingServerStorage: "Server version storage",
  adminHostingPerMonth: "per month",
  adminHostingPerDay: "per day",
  adminHostingBusiestDay: "Busiest day:",
  adminHostingGigabytes: "GB",
  adminHostingMegabytes: "MB",
  adminHostingHours: "hours",
  adminHostingMinutes: "min",
  adminHostingGroupServer: "Server",
  adminHostingGroupDatabase: "Database",
  adminHostingGroupSite: "Site and files",
  adminHostingServerMemory: "Server memory over time",
  adminHostingServerTraffic: "Traffic from the server",
  adminHostingBuilds: "Building server versions",
  adminHostingLogs: "Server logs",
  adminHostingSecrets: "Stored secrets in use",
  adminHostingDatabaseWrites: "Database writes",
  adminHostingDatabaseDeletes: "Database deletes",
  adminHostingDatabaseStorage: "Data size",
  adminHostingDatabaseBackups: "Backups",
  adminHostingUploadedFiles: "Uploaded images and files",
  adminHostingFileDownloads: "Downloads from file storage",
  adminHostingPerformance: "Server performance",
  adminHostingLast30: "In the last 30 days",
  adminHostingTypicalResponse: "Typical response time",
  adminHostingSlowResponse: "Response time, slowest 5%",
  adminHostingStartup: "Start after a rest",
  adminHostingPeakMemory: "Peak memory use",
  adminHostingPeakCpu: "Peak processor use",
  adminHostingFailedRequests: "Server errors",
  adminHostingRejectedRequests: "Rejected requests",
  adminHostingNoFree: "None",
  adminHostingNotAvailable: "Not available",
  adminHostingUpdatedAt: "Loaded:",
  adminHostingSeconds: "seconds",
  adminHostingGigabyteSeconds: "GB-seconds",
  adminHostingHealth: "Site health",
  adminHostingLastBackup: "Last database backup",
  adminHostingServerUpdate: "Last server update",
  adminHostingNoBackup: "No backup",
  adminHostingBackupLate: "More than two days ago",
  adminHostingLessThan: "Less than ",
  adminHostingOfQuota: "of the quota",
  adminHostingCostTitle: "Total cost: server, database and storage",
  adminHostingCurrentMonth: "This month so far",
  adminHostingPreviousMonth: "Last month",
  adminHostingCostNote: "Worked out from the usage and Google's price list, before VAT. The amount actually charged is on",
  adminHostingBillingLink: "Google's billing page",

  locationTitle: "Our Location",
  locationAddress: "Moshe Rachmilevitz 34, Jerusalem",
  wazeCta: "Waze",

  contactSectionTitle: "Contact Us",
  instagramCta: "Follow on Instagram",
  instagramCtaMobile: "Instagram",
  phoneCta: "Call Us",
  phoneCtaMobile: "Call",
  // Same value in both languages, like wazeCta above — a handle/name/phone
  // number doesn't translate. The link targets (contact.ts's INSTAGRAM_URL
  // / FACEBOOK_URL / PHONE_TEL_URL / whatsappUrl) are separate hardcoded
  // values, not derived from these — editing this text doesn't repoint them.
  instagramHandle: "reut_cosmetics_",
  facebookName: "Reut Yakobi",
  phoneDisplayNumber: "Tel",
  whatsappDisplayNumber: "WhatsApp",
  allRightsReserved: "All rights reserved.",
  footerRights: "© {year} All rights reserved to Reut Cosmetics",
  developedBy: "Developed by Codedly",

  consultationNamePlaceholder: "Full Name",
  consultationServicePlaceholder: "Service Area",
  consultationSubmit: "Send Details",
  consultationNameRequired: "Name is required",
  consultationNameTooShort: "Name must be at least 2 letters",
  consultationServiceRequired: "Please select a service area",
  consultationWhatsappMessage: "Hi, I'm",
  consultationWhatsappClosingWithService: "I'd love to get more details about",

  reviewsTitle: "Recommendations",
  addReviewButton: "Add a Review",
  reviewFormTitle: "Write a Review",
  requiredFieldsNote: "Fields marked with a red asterisk are required.",
  reviewNameLabel: "Name",
  reviewRatingLabel: "Rating",
  reviewTextLabel: "Your Review",
  reviewTextPlaceholder: "Tell us about your experience...",
  reviewSubmit: "Post Review",
  reviewSubmitting: "Posting...",
  reviewEditFormTitle: "Edit Review",
  reviewUpdate: "Update Review",
  reviewUpdating: "Updating...",
  reviewEditedLabel: "edited",
  reviewEditExpired: "This review can no longer be edited (more than 15 minutes have passed since posting).",
  reviewNameRequired: "Name is required",
  reviewRatingRequired: "Please select a rating",
  reviewTextRequired: "Please write a review",
  reviewTextTooShort: "Review is too short (at least 3 characters)",
  reviewProfanityError: "This review contains inappropriate language. Please rephrase.",
  reviewLinkError: "Links and email addresses can't be included in a review.",
  reviewTextTooLong: "Review is too long (max 500 characters)",
  reviewGenericError: "Something went wrong. Please try again later.",
  reviewDeleteButton: "Delete review",
  reviewDeleteConfirm: "Permanently delete this review?",
  reviewDeleteError: "The review cannot be deleted right now.",
  reviewRateLimited: "Too many reviews submitted from this device. Please try again in a few minutes.",
  reviewsEmpty: "No reviews yet. Be the first to write one!",
  reviewsHiddenNote: "Only you see this note: visitors see this section once it has at least 3 reviews. A link to send to customers who want to write one:",
  reviewsLoadError: "Unable to load reviews right now.",

  // ---------- Care instructions page ----------
  carePageTitle: "Permanent Makeup Aftercare Instructions",
  careIntroGreeting: "Dear client,",
  careIntroLine1: "If you're reading this page, you've likely completed your treatment and your brows look beautiful.",
  careIntroLine2:
    "Over the coming days, please follow these instructions carefully to support the best possible healing of your brows.",
  careWarningBold: "Starting today, do not wet or wash your brows for five full days.",
  careWarningNote:
    "When washing your hair, tilt your head back as you would at a salon. Wash your face only from the eye area downward.",
  careDailyTitle: "Daily Brow Care",
  careDaily1:
    "Starting tomorrow, moisten a cotton pad with a small amount of lukewarm water, squeeze it thoroughly until it is only damp, and gently pat your brows.",
  careDaily2:
    "Although the brows must not be washed for five days, it is important to gently clean the area in this way.",
  careDaily3: 'Immediately afterward, apply a very thin layer of "Bepanthen Plus" ointment.',
  careDaily4: "Apply the ointment once a day for five days only, preferably in the evening after cleansing your face.",
  careDaily5:
    "Important: begin this home-care routine on the day after your treatment. Do not do anything to your brows on the day of the treatment itself.",
  careImportantTitle: "Important to Know",
  careRule1:
    "Do not scratch or rub your brows. Doing so may damage the area and cause the pigment to spread beneath the skin.",
  careRule2:
    "Do not use active cosmetic products on the brow or forehead area, including acid-based creams, exfoliating products, skin-lightening creams, acne treatments, peels, or active facial cleansers, until both treatments are complete.",
  careRule3:
    "Do not apply even a natural, acid-free face cream to the brow area during the first ten days of healing. It may be applied from the eye area downward, and after ten days it may also be applied to the brow area.",
  careRule4: "A facial treatment may be performed only after one month has passed since the second session.",
  careRule5:
    "Do not apply makeup to the brow or forehead area for seven days. Makeup may be applied to the area afterward.",
  careRule6: "Do not engage in physical activity for one full week, even if it does not cause sweating.",
  careRule7: "Do not enter the sea, a swimming pool, a sauna, or a jacuzzi during the first seven days.",
  careRule8:
    "Avoid exposing the brow area to the sun to prevent the color from fading quickly. Sunscreen may be applied to the area only from the tenth day after treatment, to avoid applying it to skin that has not yet healed.",
  careHealingTitle: "The Healing Process",
  careHealing2: "On the day of treatment, the brows look defined and precise.",
  careHealing3:
    "Starting tomorrow, the brows may darken significantly. Do not be alarmed, this is a natural part of the healing and scab-forming process.",
  careHealing4: "Flaking in the brow area may begin between the fifth and fourteenth day.",
  careHealing5:
    "After flaking, the color may appear very light and some of the pigment may seem to disappear. At this stage, the shape, symmetry, and shade are not yet the final result. The permanent makeup process includes two sessions, and the result settles after the follow-up treatment and the completion of healing.",
  careHealingImageAlt: "Stages of eyebrow healing by day",
  careContactIntro: "If you have any questions, I'm here for you. You can contact me by phone:",
  carePhoneNumber: "050-998-8848",
  careSignoff: "With love,",
  careSignoffName: "Reut Yakobi ♥",


  // ---------- Privacy policy page ----------
  ppGeneralTitle: "General",
  ppGeneralText:
    "Reut Cosmetics respects your privacy. This policy is intended for clients and users of the site, not for its administrators. It is a notice about the collection of personal information: it explains what is collected, whether providing it is mandatory, the purposes of use, potential recipients, retention periods, and your rights. Browsing the site alone is not consent to processing that is not necessary for its operation. Where consent is required, it is requested expressly at the point of collection.",
  ppControllerTitle: "Data Controller and Contact Details",
  ppControllerText:
    "The data controller is Reut Yakobi, operator of Reut Cosmetics, at 34 Moshe Rachmilevitz Street, Jerusalem.\nFor privacy-related inquiries, you may contact:",
  ppDataCollectedTitle: "Information We Collect",
  ppDataItem1:
    "Reviews: name, rating, review text, and publication date. Providing them is optional. Without them, a review cannot be published. After express approval, the details and publication date are visible to the public in the reviews section of the home page. The section is shown once it has at least three reviews, or when opened through a direct link to it.",
  ppDataItem2:
    "Health declaration: full name, ID number, phone number, and health-questionnaire answers. Providing this information depends on your choice and consent. Without it, we cannot assess treatment suitability and safety or provide a treatment that requires such an assessment.",
  ppDataItem3:
    'A "Contact Us" inquiry: name and requested service area. Providing them is optional. Without a name and service area, a prepared WhatsApp message cannot be created. The information is not stored on the site servers and is sent to WhatsApp only after your action. Sending the message also reveals to us the phone number it was sent from.',
  ppDataItem4:
    "Information on your device: language preference is stored in a cookie for one year. Accessibility preferences and a temporary review-edit token are stored in browser local storage as needed.",
  ppDataItem6:
    "Technical and security data: hosting infrastructure may record IP address, request time, browser or device type, error data, and security events for operation, security, abuse prevention, and troubleshooting.",
  ppSensitiveTitle: "Specially Sensitive Information — Health Declaration",
  ppSensitiveIntro:
    'Health-declaration details, particularly medical answers and an ID number, may constitute "specially sensitive information" under the Israeli Privacy Protection Law, 5741-1981. They are collected only after notice and express consent for assessing treatment suitability and safety. Accordingly:',
  ppSensitiveItem1:
    "Declaration content is encrypted at rest using AES-256-GCM, so direct access to a record does not reveal plain text and unauthorized alteration can be detected.",
  ppSensitiveItem2: "Access to the information is limited to authorized staff only, via secure login.",
  ppSensitiveItem3:
    "The information is retained for up to seven years from submission and deleted at the end of that period through scheduled deletion and server-side cleanup checks.",
  ppSensitiveItem4: "Form submissions are rate-limited to prevent abuse of the system.",
  ppUsageTitle: "How We Use the Information",
  ppUsageText:
    "We use the information solely for the purposes for which it was collected: assessing suitability and safety before treatment, documenting the consents you gave, responding to inquiries, coordinating service, displaying customer reviews, securing the site and preventing abuse, and general anonymous statistics about visits to the site. We do not sell, rent, or share your personal information with third parties for marketing purposes.",
  ppSharingTitle: "Sharing With Third Parties",
  ppSharingText:
    "To operate and secure the site, we use Google/Firebase services, including Hosting, Cloud Run, Firestore, and Cloud Storage, which may process information for us as infrastructure providers. Contact inquiries are transferred to WhatsApp/Meta only after you choose to send them. An embedded Google Maps map loads when you scroll near the location section of the home page. Links to Waze, Instagram, and Facebook open only when clicked, and use of those services is subject to their own privacy policies. These providers may process information outside Israel according to their infrastructure and service settings. Information may also be disclosed to a competent authority where required by law. We do not sell personal information or disclose it to third parties for their advertising purposes.",
  ppRetentionTitle: "Retention and Deletion",
  ppRetentionText:
    "Health declarations are retained for up to seven years from submission. Reviews are retained while displayed or needed to manage the service, unless removal is requested and no legal duty requires retention. Contact details are not stored on the site server, but a sent message is retained by WhatsApp according to its policy and account settings. Browser preferences and tokens remain until expiry, user deletion, or clearing site data. The anonymous visit-counting code is deleted automatically, usually within two to three days, and daily visit totals, which contain no identifying information, are kept for statistics. Regular server logs are retained for 30 days. Other infrastructure-provider logs are retained according to the providers' settings and retention periods. The database is backed up daily and each backup is kept for 14 days, so deleted information, including a health declaration, a review, or a visit-counting code, may remain in a backup for up to 14 more days, after which the backup is deleted automatically. Health-declaration content is encrypted in backups too.",
  ppSecurityTitle: "Data Security",
  ppSecurityText:
    "We take reasonable technical and organizational security measures to protect the information provided to us, including encrypting sensitive information and rate-limiting form submissions. That said, absolute security of information transmitted or stored digitally can never be fully guaranteed.",
  ppCookiesTitle: "Cookies",
  ppCookiesText:
    "The site stores a language cookie for one year and uses browser local storage for accessibility preferences and a temporary review-edit token. The Google Maps embed may use Google cookies or storage when the map loads. The site itself does not run advertising cookies or a marketing analytics system. For general statistics, the site counts visits anonymously, without cookies and without storing anything on the device: each visit records only the date and the page viewed, and to count unique visitors the server derives a one-way code from the IP address and browser type that changes every day, cannot identify the visitor, and is deleted as described in the retention section. Cookies and local storage can be deleted or blocked through browser settings, but some preferences or features may no longer persist.",
  ppRightsTitle: "Your Rights",
  ppRightsText:
    "Subject to the Israeli Privacy Protection Law, you may inspect personal information held about you, personally or through a representative authorized in writing. If it is incorrect, incomplete, unclear, or outdated, you may request correction or deletion. You may also request removal of a review or information no longer needed. Deletion requests are assessed under applicable law, the collection purpose, and any retention duties, and are not an absolute right in every case. To protect your privacy, we may verify identity before disclosing or changing information.",
  ppContactTitle: "Contact Us About Privacy",
  ppContactIntro:
    "For any question or request regarding this policy or your personal information, you can reach us at:",
  ppUpdatesTitle: "Policy Updates",
  ppUpdatesText:
    "This policy may be updated from time to time, and the revision date will appear at the bottom of this page. If there is a material change in how information is used, a prominent notice will be posted and, where required by law, renewed consent will be requested. Continued browsing alone will not replace express consent required by law.",
  // The date itself is server-computed (see PrivacyPolicy.tsx) — this is
  // only the fixed lead-in text, no longer admin-editable as free text.
  ppLastUpdatedPrefix: "This privacy policy was last updated on",

  // ---------- Privacy notices at collection points ----------
  privacyPolicyLinkLabel: "Read the full privacy policy",
  hdPrivacyNoticeTitle: "Privacy and Consent to Provide Health Information",
  hdPrivacyNotice1:
    "The information in this form is provided voluntarily to the data controller, Reut Yakobi — Reut Cosmetics, and is used to assess treatment suitability and safety.",
  hdPrivacyNotice2: "Without it, the assessment or a treatment requiring it cannot be provided.",
  hdPrivacyNotice3:
    "Declaration content is encrypted and stored on Google/Firebase infrastructure for up to seven years, with access limited to authorized persons.",
  hdPrivacyNotice4:
    "Use the WhatsApp link in the policy to request access, correction, or deletion, subject to law.",
  hdPrivacyConsentText:
    "I have read the privacy notice and consent to the collection, use, and storage of the information I provided, as detailed in it",
  hdPrivacyConsentRequired: "You must accept the privacy notice to continue",
  reviewPublishConsentText:
    "I agree that my name, rating, and review text will be published on the site and visible to the public.",
  reviewConsentRequired: "You must approve publication of the review to continue",

  // ---------- Terms of use page ----------
  touGeneralTitle: "General",
  touGeneralText:
    "These terms govern use of the Reut Cosmetics website and the general terms for receiving the services it presents. The site lets you read information, contact us, post reviews, and complete a health declaration. Payments and bookings cannot currently be completed on the site itself. Use of the site is subject to these terms. If you do not agree, please refrain from using it. Feminine wording in the Hebrew version is used for convenience and refers to all users. These terms do not limit rights that cannot be waived under applicable law.",
  touOperatorTitle: "Website Operator and Business Details",
  touOperatorText:
    "The website and services are operated by Reut Yakobi (Reut Cosmetics), at 34 Moshe Rachmilevitz Street, Jerusalem.\nYou may contact us at:",
  touServicesTitle: "Services Offered",
  touServicesText:
    "Reut Cosmetics offers permanent makeup (including microblading), eyebrow shaping, bridal and evening makeup, facial waxing, and professional training courses. Service descriptions on the site are general. Before a transaction is concluded, the service details will be disclosed and agreed: suitability for your needs, scope, total amount payable, what is included, session dates, and related terms. Any extra that is not included in the price requires prior agreement. If general site information conflicts with an agreed individual quote or agreement, the individual agreement applies, subject to applicable law and your rights.",
  touBookingTitle: "Contact, Appointments, and Course Enrollment",
  touBookingText:
    "Submitting a form, opening a WhatsApp conversation, or requesting information does not by itself confirm an appointment, course enrollment, or purchase. An appointment or enrollment will be confirmed after you and Reut Cosmetics expressly agree on the service, price, payment terms, date, and cancellation terms. If a deposit is required, its amount and terms will be disclosed before payment. Availability may change until final confirmation. We recommend keeping your booking or enrollment confirmation and the terms provided to you.",
  touHealthTitle: "Health Declaration",
  touHealthText:
    "Before a treatment requiring a suitability assessment, you will be asked to complete an accurate and complete health declaration and tell the practitioner about any relevant changes up to the treatment date. Completing and submitting the declaration does not by itself confirm suitability for treatment. Missing or incorrect information may affect treatment safety and results. If there is a safety concern or information needed for the assessment is missing, Reut Cosmetics may postpone, stop, or decline treatment. Your responsibility to provide accurate information does not limit the practitioner's duties or your rights. Payments in these circumstances are addressed in the section on business cancellations and treatment suitability.",
  touPaymentTitle: "Payment and Permanent Makeup Packages",
  touPayment1:
    "Provisions referring to two sessions apply to a permanent-makeup package purchased on that basis. Service and payment terms for bridal and evening makeup, facial waxing, and courses will be provided separately before purchase.",
  touPayment2:
    "Unless otherwise agreed in writing, the permanent-makeup package includes two sessions and is paid in advance according to the quote provided to you. If payment is divided into a deposit and a balance, each amount, its due date, and how the deposit counts toward the total price will be specified in advance. Any additional treatment outside the package requires separate price agreement before it is performed.",
  touPayment3:
    "A request to cancel the purchase of a treatment, package, or course will be handled under the Israeli Consumer Protection Law, applicable regulations, and the circumstances of the transaction. Starting a service does not by itself remove a statutory cancellation right. Charges for services already provided or cancellation fees will apply only where and to the extent permitted by law. The refund amount and any deductions will be itemized in writing. Your rights in the event of a defect, non-conformity, or breach of an obligation remain unaffected.",
  touPayment4:
    "Pigment retention and results vary according to skin type, individual response, lifestyle, and adherence to aftercare instructions. If an additional session is recommended after the two included sessions, its purpose, price, and date will be disclosed and approved in advance.",
  touPayment5:
    "The second session should take place on the agreed date and generally within the professional timeframe communicated to the customer, which may be up to two months after the first session. A delay beyond the recommended period may affect the result and require a new professional assessment.",
  touPayment6:
    "To reschedule or cancel an appointment, contact us via WhatsApp with your full name, treatment type, and appointment date and time. A request to postpone an appointment and continue a package is not a request to cancel the package purchase. A new date will be agreed and confirmed by both parties, subject to availability and the appropriate treatment timeframe.",
  touPayment7:
    "If a transaction is concluded remotely, including via WhatsApp following contact through the site, the customer will receive the transaction details and cancellation methods required by law. The option to contact us via WhatsApp does not limit the right to cancel by any other legally provided method. Cancellation and refund deadlines depend on the service, how the transaction was concluded, and applicable law.",
  touPayment8:
    "Course enrollment is subject to the syllabus, dates, price, and terms provided in writing before enrollment. Course cancellation rights and refunds are determined by applicable law and the course start date. Individual terms do not limit rights that cannot lawfully be waived.",
  touSchedulingTitle: "Rescheduling, Late Arrival, and Missed Appointments",
  touSchedulingText:
    "Terms for rescheduling, late arrival, and missed appointments will be disclosed and agreed when booking. There is no uniform notice period or fixed charge for all appointments. If you expect to be late or cannot attend, please let us know promptly. We will assess whether treatment can proceed or a new appointment is needed, based on the time remaining and professional considerations. A charge or deposit deduction applies only if disclosed and agreed in advance and permitted by law. Rescheduling does not limit your statutory right to cancel a transaction.",
  touCancellationTitle: "Transaction Cancellation and Refunds",
  touCancellationNotice:
    "To cancel the purchase of a treatment, package, or course, clearly state that you wish to cancel the transaction and include your full name and the service purchased. Add the purchase or appointment date. An order or receipt number, if available, can help us locate the transaction. An ID number or further identifying detail should be provided where required by applicable law. You can send a cancellation notice here:",
  touCancellationReceipt:
    "After reviewing your message, we will reply on WhatsApp to acknowledge receipt and clarify whether the request concerns an appointment change or a transaction cancellation. Details of further handling and any refund due will follow. We recommend keeping your message and a record of sending it. If you receive no reply, you can follow up. A cancellation notice delivered in accordance with the law does not require the business's approval to be valid, and waiting for a reply does not extend statutory deadlines.",
  touBusinessCancellationTitle: "Business Cancellations, Postponements, and Treatment Suitability",
  touBusinessAppointment:
    "If Reut cancels an appointment: we will notify you and offer an alternative date by agreement. Your deposit or payment will be transferred to the new date only with your consent. If no alternative date is agreed, the amount paid for the service not provided will be refunded, with no cancellation fee for the business's cancellation and subject to your statutory rights.",
  touBusinessSuitability:
    "If treatment is found unsuitable: it will not be performed, and postponement will be considered only if professionally appropriate and with your consent. If treatment has not begun and will not take place, the payment collected for it, including any deposit, will be refunded. If part of the service has already been provided, the refund for the unprovided portion will be itemized using the pricing agreed in advance and applicable law, without retrospectively setting a new price for services already provided.",
  touBusinessSecondSession:
    "If the second session in a permanent-makeup package cannot be completed because the business cannot provide it or treatment is professionally unsuitable: we will consider an alternative date within the appropriate timeframe and with your consent. If completion is not possible, the payment for the unprovided portion will be refunded, with a calculation supplied to you under the package terms agreed in advance and applicable law. Failure to complete the session does not automatically forfeit the remaining payment.",
  touBusinessCourse:
    "If the business postpones or cancels a course: an alternative date will be offered where possible, and your enrollment and payment will transfer only with your consent. If the course has not begun and you do not accept the alternative date, or none is available, the full payment collected for the course will be refunded. If the course has already begun and cannot be completed under an agreed arrangement, payment for the unprovided portion will be refunded under the terms agreed in advance and applicable law.",
  touBusinessRefund:
    "In the cases described in this section, no cancellation fee will be charged for a service the business cannot provide or that is found professionally unsuitable for you. Refund details, calculation, and timing will be provided in writing, and refunds will be made within the time and by the method required by law. This does not limit any right to an additional refund or other legal remedy.",
  touCoursesTitle: "Course Details and Enrollment Terms",
  touCoursesDetails:
    "Before enrollment, you will receive a document setting out the syllabus, number of sessions, total hours, dates, location, price, and payment and cancellation terms. It will explain which equipment and materials are included, what must be purchased separately, attendance and absence rules, and whether makeup sessions are available and at what cost. It will also specify certificate requirements, the issuer, and what the certificate confirms about the training. Any external recognition will be identified along with its scope. A certificate should not be treated as a professional license or official recognition beyond what is expressly stated. Course descriptions and topics are available on the courses page:",
  touCoursesLink: "View course details",
  touReviewsTitle: "Customer Reviews",
  touReviewsText:
    "Reviews reflect their authors' opinions and personal experiences. By posting a review, you confirm that it describes your own genuine experience, that you are not impersonating anyone, and that the content does not violate the law or anyone else's rights. You retain the rights to your review and grant Reut Cosmetics non-exclusive permission, without payment, to display it on the site. Reviews may not include links, email addresses, or inappropriate language, and the site blocks reviews that contain them. A review can be edited for 15 minutes after publication using the browser in which it was posted, provided the stored editing data has not been deleted. Removal can be requested using the contact details. Reut Cosmetics may remove spam, impersonation, personal information about others shared without permission, threats, harassment, discriminatory, misleading, unlawful, or unrelated content, using reasonable judgment. A substantive review will not be removed merely because it is negative or expresses dissatisfaction.",
  touPrivacyTitle: "Privacy and Personal Information",
  touPrivacyText:
    "The collection, use, and retention of personal information and the rights relating to it are detailed in the Privacy Policy, which forms part of these terms:",
  touIpTitle: "Intellectual Property",
  touIpText:
    "Rights in the site's original content, including design, text, images, and logo, belong to Reut Cosmetics or are used under license. Third-party marks, services, and content, including Google, WhatsApp, and Waze, belong to their respective owners. Reviews remain their authors' content, subject to the display license above. Site content may not be copied, distributed, modified, or commercially used without prior permission or an express legal right.",
  touLiabilityTitle: "Website Information and Responsibility",
  touLiabilityText:
    "Information on the site is general and does not replace individual diagnosis or medical advice from a qualified professional. Treatment results vary. Images and examples on the site do not guarantee the same result for you. Before purchasing, you may contact us for an explanation of the service and its suitability for your needs. Third-party links and services are subject to their own terms, and their content and availability are outside Reut Cosmetics' control. Technical faults or temporary interruptions may occur. Nothing in this section releases the business from its duty of care, professional responsibility, commitments to you, or liability that cannot lawfully be limited.",
  touProhibitedTitle: "Prohibited Use",
  touProhibitedText:
    "Do not use the site for unlawful purposes, impersonate others, knowingly post false information, threaten, harass, or violate others' rights. Do not attempt unauthorized access to systems, accounts, or information, introduce malicious code, disrupt the site, or collect information automatically at a scale that harms the site or its users. These rules do not prevent lawful and reasonable use, use of accessibility tools, or substantive reviews that follow the rules above.",
  touChangesTitle: "Changes to These Terms",
  touChangesText:
    "Reut Cosmetics may update these terms from time to time. The revision date will appear at the bottom of the page, and material changes will be prominently announced where required by law. The updated wording applies to use of the site after publication. It will not retrospectively change the terms of an already confirmed transaction or reduce your statutory rights.",
  touJurisdictionTitle: "Governing Law and Jurisdiction",
  touJurisdictionText:
    "These terms are governed by the laws of the State of Israel. Any dispute will be heard by a competent court under applicable jurisdiction rules, without limiting any procedural right granted to the customer by law.",
  touSeverabilityTitle: "Severability",
  touSeverabilityText:
    "If a provision of these terms is found invalid or unenforceable, it will be limited or severed only to the extent necessary, and the remaining provisions will continue in effect. Mandatory legal provisions prevail in all cases.",
  touContactTitle: "Contact Us",
  touContactIntroBefore:
    "For questions about these terms, service details, or an appointment, purchase, or review, contact us via ",
  touContactIntroAfter: ". Please include the subject of your inquiry and the details needed to identify it.",
  // The date itself is server-computed (see TermsOfUse.tsx) — this is only
  // the fixed lead-in text, no longer admin-editable as free text.
  touLastUpdatedPrefix: "These terms of use were last updated on",

  // ---------- Accessibility statement page ----------
  asCommitmentTitle: "Accessibility Commitment",
  asCommitmentText:
    "At Reut Cosmetics, we work to make information and services convenient, respectful, and equally accessible to all customers, including people with disabilities. This statement describes the site's accessibility features, known limitations, and ways to request assistance or report a difficulty. We work to improve accessibility in accordance with applicable legal requirements.",
  asMeasuresTitle: "Accessibility Measures on the Site",
  asMeasure1:
    "A separate browser-tab name for each page, headings, a navigation region, and a main content region help users find their way around the site and read it with assistive technology.",
  asMeasure2: "Text descriptions for content images help convey information to people using screen readers.",
  asMeasure3:
    "On a computer, Tab and Shift+Tab move between links, buttons, and fields, and Enter or Space activates buttons, including the accessibility-menu button. Escape closes the side menu and the accessibility menu.",
  asMeasure4: "Form-field labels and error messages help identify missing or incorrect information.",
  asMeasure5:
    "An accessibility menu offers larger text, contrast adjustments, stopped animations, underlined links, grayscale display, and a more readable font in place of the decorative brand-name font.",
  asLevelTitle: "Accessibility Target and Scope of Assessment",
  asLevelText:
    "The site's accessibility target is Israeli Standard SI 5568 Part 1 at level AA, based on WCAG 2.0 and subject to the adaptations in the Israeli standard. This statement describes the features checked on the site and the limitations known as of the revision date. It is not certification of full compliance or a substitute for a comprehensive professional accessibility assessment.",
  asLimitationsTitle: "Known Limitations",
  asLimitationsText:
    "Your phone's text-size setting does not affect the site. Instead, you can enlarge the text through the accessibility menu or use browser zoom. External content and services, such as Google Maps, are not fully under our control and may present additional accessibility difficulties. This list is not the result of a comprehensive accessibility audit. If you encounter another difficulty, please report it so we can explore an alternative way to provide the information or service.",
  asContactTitle: "Accessibility Inquiries",
  asContactIntroBefore:
    "Having difficulty browsing, completing a form, or obtaining information? You can contact us to ask a question, request assistance, or suggest an improvement via ",
  asContactIntroAfter: " or email: ",
  asCoordinatorEmail: "codedly.il@gmail.com",
  asComplaintsTitle: "Contacting the Commission for Equal Rights of Persons with Disabilities",
  asComplaintsText:
    "In addition to contacting us, you may submit a complaint to the Ministry of Justice's Commission for Equal Rights of Persons with Disabilities about disability discrimination or failure to implement accessibility requirements. Submission instructions are available through the official service:",
  // The date itself is server-computed (see AccessibilityStatement.tsx) —
  // this is only the fixed lead-in text, no longer admin-editable as free
  // text.
  asLastUpdatedPrefix: "This accessibility statement was last updated on",
  asUsageTitle: "Using the Accessibility Options",
  asUsageText:
    "Click or tap the accessibility-symbol button at the edge of the screen to open the menu. On a computer you can also use the keyboard: move to the button with Tab and press Enter or Space. Repeatedly selecting the text-size option cycles through three sizes. Other options can be turned on and off individually. The reset button restores the default settings. You can also enlarge the site through your browser's zoom menu without opening the accessibility menu.",
  asContactDetails:
    "To help us investigate, please include the page address, what you were trying to do, and the difficulty encountered. If known, you can also include your device, browser, any assistive technology used, and a convenient way to reply. You do not need a technical diagnosis to contact us, and there is no need to attach medical information.",
  asContactResponse:
    "We will review your inquiry and reply as soon as possible. If further investigation is needed, we will update you on the next steps and explore an alternative way to provide the information or service that meets the need you described.",
  asVisitTitle: "Accessibility Information Before Visiting the Clinic",
  asVisitTextBefore:
    "For accessibility information about the clinic at 34 Moshe Rachmilevitz Street, Jerusalem, you can contact us via ",
  asVisitTextAfter:
    " before visiting. Street parking is subject to Jerusalem Municipality parking regulations, and the entrance includes stairs with no elevator. You may ask about space to move around, toilets, and other details, and describe any adjustment you need for your visit. Additional physical accessibility arrangements are not detailed in this statement. The description of website accessibility does not establish the accessibility of the premises.",
  asComplaintsLink: "Complaint information and submission on the Commission's website",

  // ---------- Health declaration page (substantive content only — field
  // validation errors are intentionally left untranslated/non-editable,
  // same as every other form in this app) ----------
  hdPersonalTitle: "Personal Details",
  hdFullNameLabel: "Full Name",
  hdIdNumberLabel: "ID Number",
  hdPhoneLabel: "Phone Number",
  hdQuestionnaireTitle: "Health Questionnaire",
  hdQ1: "Are you sensitive to cosmetic products (allergies to ointments/medications/any substances)?",
  hdQ2: "Do you have a skin condition, irritation, or a wound in the area intended for treatment?",
  hdQ3: "Do you suffer from slow wound healing or scarring?",
  hdQ4: "Are you pregnant?",
  hdQBreastfeeding: "Are you breastfeeding?",
  hdQ5: "Do you regularly take medication and/or blood-thinning pills?",
  hdQ6: "Are you currently under the influence of alcohol, drugs, or prescription medication?",
  hdQ7: "Do you have a G6PD enzyme deficiency?",
  hdQ8:
    "Do you suffer from a skin condition such as seborrhea, eczema, or psoriasis at the site intended for treatment?",
  hdQ9: "Are you taking Roaccutane-type medication?",
  hdQ10: "Are you taking hormones regularly or as part of IVF fertility treatment?",
  healthFormYes: "Yes",
  healthFormNo: "No",
  hdDetailLabel: "Please specify",
  hdConfirmationText: "I confirm that all my answers in the health declaration are true and complete",
  hdAgreementTitle: "Agreement",
  hdAgreementIntro: "I understand that:",
  hdAgreement1:
    "Before treatment begins, the practitioner will show me the proposed shape based on my facial features, using a stencil, ruler, or another suitable aid. Treatment will begin only after I approve the shape. I understand that once work begins, changes may be limited depending on the treatment stage, safety, and professional judgment.",
  hdAgreement2:
    'I understand that the resulting color depends on my skin pigment and therefore differs from person to person. I am accordingly aware that in some cases the color may be rejected by my skin, and I may be asked to come in for an additional paid treatment (hereinafter: "the third treatment").',
  hdAgreement3:
    "I understand that the quoted permanent-makeup package price includes two sessions only, unless otherwise agreed in writing. Any additional treatment is subject to separate advance agreement on its price.",
  hdAgreement4:
    "I understand that there is no guarantee regarding how the skin absorbs the pigment, and that the microblading procedure is individual and varies from person to person (different skin types, and so on).",
  hdAgreement5:
    "I understand that cancellations and refunds are handled under applicable law and the circumstances of the transaction. If cancellation occurs after service has begun, I may be charged for the portion actually provided and any cancellation fee permitted by law, without limiting my rights in the event of a defect, non-conformity, or breach of duty.",
  hdAgreement6:
    "I understand the importance of disclosing all information relevant to me before work begins, and I understand that withholding any relevant information about myself may harm the final result and even endanger my health.",
  hdAgreement7:
    "I understand the importance of the permanent-makeup aftercare instructions I will receive at the end of treatment, and that failing to follow them may affect healing and the result.",
  hdAgreement8:
    "I understand that the second session should take place on the scheduled date and within the professional timeframe communicated to me, which may be up to two months after the first session. A delay beyond the recommended period may affect the result and require a new professional assessment.",
  hdAgreement9:
    "If the professional timeframe for the second session has passed, the practitioner will reassess suitability and may, for safety or suitability reasons, offer another date or treatment or decline to perform it. Any additional charge will be disclosed and approved in advance, subject to law.",
  hdAgreement10:
    "Unless otherwise agreed in writing, the full price of the two-session package will be paid in advance according to the quote provided to me.",
  // Risk information: https://www.fda.gov/consumers/consumer-updates/think-you-ink-tattoo-safety
  hdAgreementRisks:
    "I understand that permanent makeup involves inserting pigment into the skin. Redness, swelling, and discomfort may occur in the treated area. Possible risks include infection, an allergic reaction to the pigment, and scarring, including raised scars. Reactions may occur soon after treatment or later. If a rash, fever, or failure to heal occurs, I should seek medical advice and inform the practitioner; contacting the practitioner does not replace a medical assessment. Before giving consent, I can ask questions and receive an explanation of the risks and whether the treatment is suitable for me.",
  hdAgreementCheckboxText: "I confirm that I have read and agree to this agreement",
  hdSubmit: "Submit Health Declaration",
  hdSuccessTitle: "Thank you for completing the health declaration.",
  hdSuccessText:
    "Your details have been saved and will be reviewed by Reut before your treatment, and we'll contact you if anything needs clarification.",
  hdRequiredNote: "Questions marked with a red asterisk are required.",
  hdNameRequired: "Full name is required",
  hdNameTooShort: "Name must be at least 2 letters",
  hdIdNumberRequired: "ID number is required",
  hdIdNumberInvalid: "ID number is invalid",
  hdPhoneRequired: "Phone number is required",
  hdPhoneInvalid: "Phone number is invalid",
  hdAnswerRequired: "Please select an answer",
  hdDetailRequired: "You selected Yes — please provide details",
  hdConfirmationRequired: "Please confirm that your health declaration answers are true and complete",
  hdAgreementRequired: "You must accept the agreement to continue",
  hdSubmitting: "Sending...",
  hdSubmitError: "An error occurred while submitting the form. Please try again or contact us by phone.",
  spinnerLoading: "Loading",

  // ---------- Site brand name (nav bar + footer, shared) ----------
  // Same value in both languages — a brand name doesn't translate. Stored
  // in the already-uppercase form: the nav bar's own CSS uppercases it a
  // second time (a harmless no-op), but the footer's does not, so this is
  // the one casing that renders correctly in both places.
  brandNameMain: "Reut",
  brandNameSub: "COSMETICS",

  // ---------- FAQ admin add/edit/delete UI (not admin-editable content
  // itself — chrome for the tool, same category as editSave/editModeToggle) ----------
  faqAddButton: "Add Question",
  faqEditTitle: "Edit Question",
  faqQuestionSectionLabel: "Question",
  faqAnswerSectionLabel: "Answer",
  faqDeleteButton: "Delete question",
  faqDeleteConfirm: "Delete this question?",
  faqValidationError: "Please fill in the question and answer in both languages",
  faqLoadError: "Unable to load questions right now.",

  // ---------- Service detail pages (permanent makeup, bridal/evening, facial waxing) ----------
  pmPageTitle: "Permanent Makeup",
  pmPageLead: "Eyebrows, eyeliner, and the lower lash line – for a natural and precise result.",
  service1Detail:
    "Permanent makeup (microblading) is an advanced cosmetic treatment that creates natural-looking, long-lasting brows, eyeliner, or the lower lash line.",
  pmStepsTitle: "Treatment Process",
  pmStep1Title: "Personal consultation",
  pmStep1Text: "Before every treatment, we choose together the shape, tone, and technique best suited to your features and style.",
  pmStep2Title: "First session",
  pmStep2Text: "We build the exact shape and color for your face.",
  pmStep3Title: "Second session",
  pmStep3Text: "About a month later, we make gentle adjustments to complete the result.",
  pmFactsTitle: "Good to know",
  pmFact1Title: "Session length",
  pmFact1Text: "1–2 hours, consultation included",
  pmFact2Title: "Number of sessions",
  pmFact2Text: "Two, about a month apart",
  pmFact3Title: "Initial healing",
  pmFact3Text: "One to two weeks",
  pmFact4Title: "How long it lasts",
  pmFact4Text: "1–3 years on average",
  pmMethodsTitle: "Three brow methods",
  pmMethod1Title: "Hair-stroke method",
  pmMethod1Text: "Fine lines that look like natural hairs.",
  pmMethod2Title: "Powder method",
  pmMethod2Text: "Soft shading, for the look of lightly made-up brows.",
  pmMethod3Title: "Combined method",
  pmMethod3Text: "Joins the hair strokes and the shading.",
  pmSuitability: "We do not perform permanent makeup during pregnancy or breastfeeding. Some medical conditions and medications need to be checked in advance, so a health declaration is filled out before treatment.",
  bmPageTitle: "Bridal & Evening Makeup",
  bmPageLead: "Professional makeup for weddings and special events.",
  service2Detail:
    "Bridal and evening makeup is fully personalized for your event — a wedding, engagement, gala, or any special evening.",
  bmTailoredIntro: "The look is tailored to",
  bmTailored1: "your appearance,",
  bmTailored2: "your outfit,",
  bmTailored3: "and the event's lighting,",
  bmTailoredResult: "so it lasts all night and photographs beautifully!",
  fwPageTitle: "Facial Waxing",
  fwPageLead: "Eyebrow shaping and cleaning in a clean, precise and professional manner",
  service4Detail:
    "Facial waxing is a gentle, precise method for removing unwanted hair from the face, leaving skin smooth and clear for longer than many other methods.",
  fwAreasLabel: "Areas of the face the treatment suits",
  fwAreaBrows: "Brows",
  fwAreaLip: "Upper lip",
  fwAreaChin: "Chin",
  fwAreaCheeks: "Cheeks",
  fwCare: "The treatment is performed with careful attention to comfort and to the delicate skin of the face.",
  ebPageTitle: "Eyebrow Design",
  ebPageLead: "Clean, precise and professional brow shaping.",
  ebDetail: "Brow shaping with wax removes the excess hair around the brow and brings out its natural line, to suit your features.",
  ebOptionsTitle: "Which suits you?",
  ebOption1Title: "Shaping with wax",
  ebOption1Text: "When the brow has enough hair and you want a clean, tidy line. The hair grows back, so the treatment is repeated from time to time.",
  ebOption2Title: "Permanent makeup",
  ebOption2Text: "When the brow is sparse or uneven and you want a fuller shape. Results last 1–3 years on average.",
  ebOption3Title: "Not sure?",
  ebOption3Text: "Send us a WhatsApp message and we will choose together what suits you.",

  // ---------- Works page ----------
  worksTitle: "Our Work",
  worksLead: "A selection of work from Reut's clinic in Jerusalem.",
  worksMoreLink: "See all our work",
  worksFilterLabel: "Filter by treatment",
  worksFilterAll: "All",
  worksPhoto: "photo",
  worksEmpty: "Our work will appear here soon.",
  worksLoadError: "The photos can't be loaded right now.",
  worksPrevious: "Previous photo",
  worksNext: "Next photo",
  worksAddButton: "Add work",
  worksServiceLabel: "Treatment",
  worksServicePlaceholder: "Choose a treatment",
  worksFilesLabel: "Photos (you can choose several)",
  worksConsentNote: "Only upload photos of clients who agreed to have them published on the site.",
  worksUploading: "Uploading photo",
  worksUploadFailed: "The upload stopped. The photos still shown here were not uploaded; you can try again.",
  worksDeleteButton: "Delete this work",
  worksDeleteConfirm: "Delete this work from the site?",
  worksDeleteFailed: "Deleting failed. You can try again.",

  // ---------- Accessibility widget (floating panel — intentionally not
  // admin-editable, per explicit earlier request) ----------
  a11yToggleLabel: "Accessibility menu (draggable)",
  a11yPanelLabel: "Accessibility options",
  a11yPanelTitle: "Accessibility",
  a11yFontSize: "Text size",
  a11yHighContrast: "High contrast",
  a11yReduceMotion: "Stop animations",
  a11yUnderlineLinks: "Underline links",
  a11yReadableFont: "Readable font",
  a11yGrayscale: "Grayscale",
  a11yResetSettings: "Reset settings",
  a11yResetPosition: "Reset position",

  // ---------- Home page: before/after comparison slider ----------
  // Descriptions of the photos, for screen readers and image search.
  clinicLineLabel: "Our clinic:",
  altHero: "Reut Cosmetics: permanent makeup, eyebrow design and bridal makeup in Jerusalem",
  altPermanentMakeup: "Close-up of full, precise brows with permanent makeup",
  altBridalMakeup: "Woman with soft, natural evening makeup and loose hair",
  altFacialWaxing: "Close-up of a clean, tidy brow after waxing",
  altEyebrowDesign: "Close-up of a brow shaped in a clean, natural line",
  altEyebrowCard: "Two brows shaped in a clean, precise line",
  altCourses: "Permanent makeup training in a microblading course",
  beforeAfterTitle: "Before and After",
  beforeAfterBeforeLabel: "Before",
  beforeAfterAfterLabel: "After",
  beforeAfterBeforeAlt: "Eyebrows before treatment",
  beforeAfterAfterAlt: "Eyebrows after treatment",
  beforeAfterHandleLabel: "Drag to compare before and after",
  beforeAfterExampleLabel: "Example",
};

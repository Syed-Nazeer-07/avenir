import type { CountryRecord } from "@/types/domain";

export const VERIFIED_COUNTRIES: CountryRecord[] = [
  {
    id: "country-us",
    slug: "united-states",
    name: "United States",
    code: "US",
    currency: "USD",
    region: "North America",
    heroImage: "/images/destinations/united-states.jpg",
    overview:
      "Home to flexible interdisciplinary curricula, funded doctoral research tracks, and major STEM OPT work authorization pathways.",
    gradingSystemSummary:
      "Standard 4.0 GPA scale (A = 4.0). Graduate admissions evaluate coursework rigor, research output, and recommendation letters holistically alongside GPA.",
    postStudyWorkSummary:
      "F-1 graduates may apply for 12 months of Optional Practical Training (OPT), with a 24-month STEM extension for qualifying degree fields.",
    officialStudyPortalUrl: "https://studyinthestates.dhs.gov/",
    visaGuideUrl: "https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html",
    estimatedLivingMinMonthly: 1850,
    estimatedLivingMaxMonthly: 3250,
    livingCostNotes:
      "Estimated monthly housing, food, transit, and health coverage across major university metro areas (Boston, Bay Area, Seattle, NYC). Confirm official I-20 financial minimums.",
    sourceUrl: "https://studyinthestates.dhs.gov/students",
    sourceOrganization: "U.S. Department of Homeland Security — Study in the States",
    lastVerifiedDate: "2026-12-01",
    academicYear: "2026–2027",
    verificationStatus: "verified",
  },
  {
    id: "country-uk",
    slug: "united-kingdom",
    name: "United Kingdom",
    code: "GB",
    currency: "GBP",
    region: "Europe",
    heroImage: "/images/destinations/united-kingdom.jpg",
    overview:
      "Concentrated one-year taught master's programs and structured three-to-four-year doctoral fellowships across historic collegiate and research universities.",
    gradingSystemSummary:
      "Honours classification (First Class, Upper Second 2:1, Lower Second 2:2). International equivalencies are published per country on each university portal.",
    postStudyWorkSummary:
      "The Graduate Route grants two years of unsponsored post-study work authorization (three years for doctoral graduates), subject to UKVI policy.",
    officialStudyPortalUrl: "https://study-uk.britishcouncil.org/",
    visaGuideUrl: "https://www.gov.uk/student-visa",
    estimatedLivingMinMonthly: 1350,
    estimatedLivingMaxMonthly: 2300,
    livingCostNotes:
      "UKVI financial maintenance benchmarks differ between London and outside London (e.g., Oxford, Cambridge, Edinburgh). Estimates exclude one-time Immigration Health Surcharge.",
    sourceUrl: "https://www.gov.uk/student-visa",
    sourceOrganization: "UK Visas and Immigration (GOV.UK)",
    lastVerifiedDate: "2026-12-01",
    academicYear: "2026–2027",
    verificationStatus: "verified",
  },
  {
    id: "country-ca",
    slug: "canada",
    name: "Canada",
    code: "CA",
    currency: "CAD",
    region: "North America",
    heroImage: "/images/destinations/canada.jpg",
    overview:
      "Public research universities offering co-op engineering tracks, transparent cohort tuition guarantees, and clear study-to-work permit rules.",
    gradingSystemSummary:
      "Uses 4.0, 4.3, 9.0, or percentage scales depending on province. Most institutions evaluate upper-division (final two years) averages for graduate entry.",
    postStudyWorkSummary:
      "Eligible graduates from Designated Learning Institutions (DLIs) may apply for a Post-Graduation Work Permit (PGWP) up to three years.",
    officialStudyPortalUrl: "https://www.educanada.ca/",
    visaGuideUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada.html",
    estimatedLivingMinMonthly: 1700,
    estimatedLivingMaxMonthly: 2600,
    livingCostNotes:
      "IRCC mandates minimum proof of funds excluding tuition alongside provincial health insurance (UHIP in Ontario, MSP/iMED in BC, RAMQ/Blue Cross in Quebec).",
    sourceUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit.html",
    sourceOrganization: "Immigration, Refugees and Citizenship Canada (IRCC)",
    lastVerifiedDate: "2026-12-01",
    academicYear: "2026–2027",
    verificationStatus: "verified",
  },
  {
    id: "country-de",
    slug: "germany",
    name: "Germany",
    code: "DE",
    currency: "EUR",
    region: "Europe",
    heroImage: "/images/destinations/germany.jpg",
    overview:
      "Leading engineering and applied science ecosystems where most public universities charge only semester contributions, while select institutions apply non-EU tuition bands.",
    gradingSystemSummary:
      "Inverted 1.0 (very good) to 4.0 (minimum pass) scale; 5.0 is fail. Bavarian Formula is commonly used to convert foreign grades.",
    postStudyWorkSummary:
      "Graduates may apply for an 18-month residence permit to seek qualified employment matching their German degree.",
    officialStudyPortalUrl: "https://www.study-in-germany.de/en/",
    visaGuideUrl: "https://www.make-it-in-germany.com/en/study-vocational-training/studies-in-germany",
    estimatedLivingMinMonthly: 992,
    estimatedLivingMaxMonthly: 1550,
    livingCostNotes:
      "Federal blocked-account (Sperrkonto) benchmark sets baseline living proof; Munich housing is typically higher than Aachen, Berlin, or Saarbrücken.",
    sourceUrl: "https://www.study-in-germany.de/en/plan-your-studies/requirements/proof-of-financing/",
    sourceOrganization: "DAAD — Study in Germany",
    lastVerifiedDate: "2026-12-01",
    academicYear: "2026–2027",
    verificationStatus: "verified",
  },
  {
    id: "country-ch",
    slug: "switzerland",
    name: "Switzerland",
    code: "CH",
    currency: "CHF",
    region: "Europe",
    heroImage: "/images/destinations/switzerland.jpg",
    overview:
      "Public federal institutes and cantonal universities delivering frontier research at low public tuition, paired with higher Swiss living costs.",
    gradingSystemSummary:
      "Swiss 6.0 (highest) to 4.0 (minimum pass) grading scale. ETH Zurich, EPFL, UZH, and Basel publish country-specific degree recognition rules.",
    postStudyWorkSummary:
      "Non-EU/EFTA university graduates may apply for a six-month permit to seek employment of high academic or economic interest.",
    officialStudyPortalUrl: "https://www.studyinswitzerland.plus/",
    visaGuideUrl: "https://www.sem.admin.ch/sem/en/home/themen/einreise/faq.html",
    estimatedLivingMinMonthly: 1900,
    estimatedLivingMaxMonthly: 2700,
    livingCostNotes:
      "Zurich, Basel, and Lausanne rent, mandatory cantonal health insurance, and food typically total CHF 1,900–2,700 monthly.",
    sourceUrl: "https://www.sem.admin.ch/sem/en/home.html",
    sourceOrganization: "State Secretariat for Migration (SEM Switzerland)",
    lastVerifiedDate: "2026-12-01",
    academicYear: "2026–2027",
    verificationStatus: "verified",
  },
  {
    id: "country-au",
    slug: "australia",
    name: "Australia",
    code: "AU",
    currency: "AUD",
    region: "Oceania",
    heroImage: "/images/destinations/australia.jpg",
    overview:
      "Group of Eight research universities using standardized EFTSL/UOC unit pricing, February and July intakes, and Temporary Graduate visa pathways.",
    gradingSystemSummary:
      "7-point GPA or Weighted Average Mark (WAM out of 100: High Distinction 80+, Distinction 70–79, Credit 65–69).",
    postStudyWorkSummary:
      "Temporary Graduate visa (Subclass 485) provides post-study work rights calibrated by qualification level and bilateral agreements.",
    officialStudyPortalUrl: "https://www.studyaustralia.gov.au/",
    visaGuideUrl: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500",
    estimatedLivingMinMonthly: 2100,
    estimatedLivingMaxMonthly: 2950,
    livingCostNotes:
      "Department of Home Affairs financial capacity rules and mandatory Overseas Student Health Cover (OSHC) apply before Subclass 500 visa grant.",
    sourceUrl: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500",
    sourceOrganization: "Australian Department of Home Affairs",
    lastVerifiedDate: "2026-12-01",
    academicYear: "2026–2027",
    verificationStatus: "verified",
  },
  {
    id: "country-nl",
    slug: "netherlands",
    name: "Netherlands",
    code: "NL",
    currency: "EUR",
    region: "Europe",
    heroImage: "/images/destinations/netherlands.jpg",
    overview:
      "Extensive English-taught bachelor's and master's offerings in engineering, AI, and design, with an orientation year visa after graduation.",
    gradingSystemSummary:
      "Dutch 1–10 scale where 5.5/6.0 passes and 8.0+ denotes distinction. Research universities (WO) distinguish strictly from applied sciences (HBO).",
    postStudyWorkSummary:
      "The Orientation Year (Zoekjaar) residence permit allows graduates one year to work or seek employment without prior sponsorship.",
    officialStudyPortalUrl: "https://www.studyinnl.org/",
    visaGuideUrl: "https://ind.nl/en/residence-permits/study/study-at-a-university-or-university-of-applied-sciences",
    estimatedLivingMinMonthly: 1150,
    estimatedLivingMaxMonthly: 1750,
    livingCostNotes:
      "IND annual subsistence minimum must be demonstrated upfront; housing in Delft, Eindhoven, and Amsterdam should be reserved months ahead of enrollment.",
    sourceUrl: "https://ind.nl/en/residence-permits/study",
    sourceOrganization: "Immigration and Naturalisation Service (IND Netherlands)",
    lastVerifiedDate: "2026-12-01",
    academicYear: "2026–2027",
    verificationStatus: "verified",
  },
  {
    id: "country-sg",
    slug: "singapore",
    name: "Singapore",
    code: "SG",
    currency: "SGD",
    region: "Asia",
    heroImage: "/images/destinations/singapore.jpg",
    overview:
      "Global research hub featuring subsidized MOE Tuition Grant pathways (with service bond) and competitive bond-free doctoral awards like SINGA.",
    gradingSystemSummary:
      "5.0 Grade Point Average (CAP/GPA) scale where 4.5+ corresponds to First Class Honours and 4.0+ to Second Upper Honours.",
    postStudyWorkSummary:
      "Graduates transition via Employment Pass or S Pass subject to MOM salary and COMPASS eligibility criteria.",
    officialStudyPortalUrl: "https://www.moe.gov.sg/post-secondary/overview",
    visaGuideUrl: "https://www.ica.gov.sg/reside/STP",
    estimatedLivingMinMonthly: 1500,
    estimatedLivingMaxMonthly: 2300,
    livingCostNotes:
      "On-campus university halls and residential colleges keep housing lower than private flats; GST (9%) is included in published cohort tuition.",
    sourceUrl: "https://www.ica.gov.sg/reside/STP/apply/ihl",
    sourceOrganization: "Immigration & Checkpoints Authority (ICA Singapore)",
    lastVerifiedDate: "2026-12-01",
    academicYear: "2026–2027",
    verificationStatus: "verified",
  },
  {
    id: "country-se",
    slug: "sweden",
    name: "Sweden",
    code: "SE",
    currency: "SEK",
    region: "Europe",
    heroImage: "/images/destinations/sweden.jpg",
    overview:
      "Centralized national admissions portal (UniversityAdmissions.se) with deep English-taught MSc engineering pipelines and tuition-free PhD employment tracks.",
    gradingSystemSummary:
      "Uses ECTS/Swedish Pass-with-Distinction or 5-point technical scales (3–5 pass at KTH/Chalmers). Minimum 180 ECTS Bachelor's required for MSc.",
    postStudyWorkSummary:
      "Non-EU graduates completing at least two semesters may apply for a 12-month residence permit to look for work or start a business.",
    officialStudyPortalUrl: "https://studyinsweden.se/",
    visaGuideUrl: "https://www.migrationsverket.se/English/Private-individuals/Studying-in-Sweden.html",
    estimatedLivingMinMonthly: 10500,
    estimatedLivingMaxMonthly: 14500,
    livingCostNotes:
      "Swedish Migration Agency requires monthly maintenance proof (~SEK 10,314+/month) for residence permit issuance.",
    sourceUrl: "https://www.migrationsverket.se/English/Private-individuals/Studying-in-Sweden.html",
    sourceOrganization: "Swedish Migration Agency (Migrationsverket)",
    lastVerifiedDate: "2026-12-01",
    academicYear: "2026–2027",
    verificationStatus: "verified",
  },
  {
    id: "country-fr",
    slug: "france",
    name: "France",
    code: "FR",
    currency: "EUR",
    region: "Europe",
    heroImage: "/images/destinations/france.jpg",
    overview:
      "Combines elite Grande École technical tracks (MSc&T) with low-tuition public university master's and national research laboratories around Paris-Saclay and central Paris.",
    gradingSystemSummary:
      "French 20-point scale (10/20 minimum pass; 14–16+ considered strong distinction/Mention Bien–Très Bien).",
    postStudyWorkSummary:
      "Master's graduates from recognized institutions qualify for the 12-month RECE (Recherche d'Emploi / Création d'Entreprise) residence permit.",
    officialStudyPortalUrl: "https://www.campusfrance.org/en",
    visaGuideUrl: "https://france-visas.gouv.fr/en/web/france-visas/student",
    estimatedLivingMinMonthly: 1050,
    estimatedLivingMaxMonthly: 1650,
    livingCostNotes:
      "Paris and Palaiseau student budgets reflect CROUS vs. private studio rents plus mandatory CVEC (~EUR 103/yr) student life contribution.",
    sourceUrl: "https://www.campusfrance.org/en/tuition-fees-France",
    sourceOrganization: "Campus France",
    lastVerifiedDate: "2026-12-01",
    academicYear: "2026–2027",
    verificationStatus: "verified",
  },
  {
    id: "country-jp",
    slug: "japan",
    name: "Japan",
    code: "JP",
    currency: "JPY",
    region: "Asia",
    heroImage: "/images/destinations/japan.jpg",
    overview:
      "National research universities charging uniform non-discriminatory JPY 535,800 annual tuition for both domestic and international graduate students alongside MEXT scholarships.",
    gradingSystemSummary:
      "Japanese 4-point GPA or S/A/B/C scale (60+ pass). Research graduate programs frequently require prior faculty advisor contact (kenkyu-shitsu).",
    postStudyWorkSummary:
      "Graduates transition to Engineer / Specialist in Humanities / International Services status or Designated Activities job-seeking visa (up to 1 year).",
    officialStudyPortalUrl: "https://www.studyinjapan.go.jp/en/",
    visaGuideUrl: "https://www.moj.go.jp/isa/applications/status/student.html?l=en",
    estimatedLivingMinMonthly: 110000,
    estimatedLivingMaxMonthly: 175000,
    livingCostNotes:
      "Kyoto living expenses are typically 15–25% lower than central Tokyo; excludes national health insurance (~JPY 2,000/mo for students).",
    sourceUrl: "https://www.studyinjapan.go.jp/en/planning/about-tuition/",
    sourceOrganization: "JASSO — Study in Japan",
    lastVerifiedDate: "2026-12-01",
    academicYear: "2026–2027",
    verificationStatus: "verified",
  },
  {
    id: "country-ie",
    slug: "ireland",
    name: "Ireland",
    code: "IE",
    currency: "EUR",
    region: "Europe",
    heroImage: "/images/destinations/ireland.jpg",
    overview:
      "English-speaking EU higher-education center hosting concentrated European tech hubs, one-year intensive MSc degrees, and Stay Back work permissions.",
    gradingSystemSummary:
      "Irish Honours scale: First Class (70%+), Second Class Grade I (60–69%), Second Class Grade II (50–59%).",
    postStudyWorkSummary:
      "Level 9 (Master's) and Level 10 (PhD) graduates may apply for up to 24 months under the Third Level Graduate Programme (Stamp 1G).",
    officialStudyPortalUrl: "https://www.educationinireland.com/en/",
    visaGuideUrl: "https://www.irishimmigration.ie/coming-to-study-in-ireland/",
    estimatedLivingMinMonthly: 1350,
    estimatedLivingMaxMonthly: 2100,
    livingCostNotes:
      "Dublin rental supply is tight; factor annual IRP registration fee (EUR 300) and mandatory private medical insurance.",
    sourceUrl: "https://www.irishimmigration.ie/coming-to-study-in-ireland/",
    sourceOrganization: "Irish Immigration Service Delivery",
    lastVerifiedDate: "2026-12-01",
    academicYear: "2026–2027",
    verificationStatus: "verified",
  },
];

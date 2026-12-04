const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting CyberSetu database seeding...");

  // 1. Seed Users (Admin, Staff, Customer)
  const admin = await prisma.user.upsert({
    where: { phone: "9876543210" },
    update: {},
    create: {
      phone: "9876543210",
      phoneVerified: true,
      fullName: "Admin / Cafe Owner",
      email: "owner@shreeganeshcyber.in",
      role: "ADMIN",
      language: "en",
    },
  });

  const operator = await prisma.user.upsert({
    where: { phone: "9123456789" },
    update: {},
    create: {
      phone: "9123456789",
      phoneVerified: true,
      fullName: "Ramesh Shinde (Staff)",
      email: "ramesh@shreeganeshcyber.in",
      role: "OPERATOR",
      language: "mr",
    },
  });

  const customer = await prisma.user.upsert({
    where: { phone: "9999988888" },
    update: {},
    create: {
      phone: "9999988888",
      phoneVerified: true,
      fullName: "Suresh Patil",
      email: "suresh.patil@example.com",
      role: "CUSTOMER",
      language: "mr",
    },
  });

  console.log("✅ Seeded Users: Admin, Operator, Customer");

  // 2. Seed Service Categories
  const categories = [
    {
      name: "Government Certificates & Tahsil",
      slug: "certificates",
      description: "Income, Caste, Domicile, Non-Creamy Layer, EWS and official affidavits",
      icon: "FileCheck",
      displayOrder: 1,
    },
    {
      name: "Identity & Citizen Services",
      slug: "identity",
      description: "Aadhaar updates, PAN card application/corrections, Voter ID, Ration card",
      icon: "IdCard",
      displayOrder: 2,
    },
    {
      name: "Driving Licence & Parivahan",
      slug: "transport",
      description: "Learner's licence, permanent driving licence, renewal and vehicle services",
      icon: "Car",
      displayOrder: 3,
    },
    {
      name: "Scholarship & Exam Forms",
      slug: "education",
      description: "MahaDBT scholarship, central schemes, university & recruitment form filling",
      icon: "GraduationCap",
      displayOrder: 4,
    },
    {
      name: "Remote Xerox & Printing",
      slug: "printing",
      description: "High-speed document printing, B&W, color, binding, and lamination from home",
      icon: "Printer",
      displayOrder: 5,
    },
    {
      name: "Tax, Business & Digital Services",
      slug: "business",
      description: "Udyam registration, GST application, passport photos, typing and scanning",
      icon: "Briefcase",
      displayOrder: 6,
    },
  ];

  const categoryMap = {};
  for (const cat of categories) {
    const record = await prisma.serviceCategory.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    categoryMap[cat.slug] = record.id;
  }
  console.log("✅ Seeded Service Categories");

  // 3. Seed Comprehensive Real-World Services with Dynamic Form Schemas
  const services = [
    // 1. Income Certificate
    {
      categoryId: categoryMap["certificates"],
      title: "Income Certificate (उत्पन्नाचा दाखला - 1/3 Years)",
      slug: "income-certificate",
      serviceType: "GOVERNMENT_SERVICE",
      description: "Official Tahsildar certified income certificate required for scholarships, admissions, and ration cards.",
      officialFee: 33.60,
      cafeCharge: 70.00,
      estimatedDays: 5,
      requiredDocsList: JSON.stringify([
        "Aadhaar Card (Self & Head of Family)",
        "Ration Card (All pages)",
        "Talathi / Patwari Income Report or Salary Slip / Form 16",
        "Electricity Bill or Tax Receipt (Address Proof)",
        "Self Declaration Affidavit (Form 1)",
      ]),
      formSchema: JSON.stringify([
        { id: "applicantName", label: "Full Name (as on Aadhaar)", type: "text", required: true, placeholder: "e.g. Ramesh Baburao Kadam" },
        { id: "aadhaarLast4", label: "Aadhaar Number (Last 4 Digits only)", type: "text", required: true, placeholder: "e.g. 4321", pattern: "^[0-9]{4}$" },
        { id: "annualIncome", label: "Estimated Annual Income (in ₹)", type: "number", required: true, placeholder: "e.g. 120000" },
        { id: "validityYears", label: "Validity Required", type: "select", options: ["1 Year", "3 Years"], required: true },
        { id: "purpose", label: "Purpose of Certificate", type: "select", options: ["Education / Scholarship", "Ration Card", "Government Scheme / Housing", "Other"], required: true },
        { id: "tahsilTaluka", label: "Taluka / Tahsil Name", type: "text", required: true, placeholder: "e.g. Haveli, Pune" },
      ]),
      instructions: "Ensure applicant photos and income proofs are clearly scanned without glare or shadows. All files will be automatically purged upon certificate delivery.",
    },

    // 2. Domicile & Age/Nationality Certificate
    {
      categoryId: categoryMap["certificates"],
      title: "Domicile & Nationality Certificate (अधिवास व राष्ट्रीयत्व दाखला)",
      slug: "domicile-certificate",
      serviceType: "GOVERNMENT_SERVICE",
      description: "Proof of residence in Maharashtra state for at least 15 continuous years, essential for government jobs and college admissions.",
      officialFee: 33.60,
      cafeCharge: 90.00,
      estimatedDays: 7,
      requiredDocsList: JSON.stringify([
        "Aadhaar Card",
        "School Leaving Certificate (LC / TC)",
        "Ration Card or Voter ID",
        "15 Years Residence Proof (Electricity Bills / Property Tax Receipts / Rental Deeds)",
        "Passport Size Photograph",
      ]),
      formSchema: JSON.stringify([
        { id: "applicantName", label: "Applicant Full Name", type: "text", required: true },
        { id: "dob", label: "Date of Birth", type: "date", required: true },
        { id: "birthPlace", label: "Place of Birth (Village/City, District)", type: "text", required: true },
        { id: "yearsInState", label: "Number of Years Living in Maharashtra", type: "number", required: true, placeholder: "Min 15" },
        { id: "schoolName", label: "School Name on Leaving Certificate", type: "text", required: true },
      ]),
      instructions: "Leaving certificate must clearly state place of birth and Indian nationality.",
    },

    // 3. Caste Certificate
    {
      categoryId: categoryMap["certificates"],
      title: "Caste Certificate (जातीचा दाखला - SC/ST/OBC/VJNT/SBC/SEBC)",
      slug: "caste-certificate",
      serviceType: "GOVERNMENT_SERVICE",
      description: "Official social category proof issued by Sub-Divisional Officer (SDO) for reserved category concessions.",
      officialFee: 33.60,
      cafeCharge: 120.00,
      estimatedDays: 15,
      requiredDocsList: JSON.stringify([
        "Applicant Aadhaar Card & School Leaving Certificate",
        "Father's School Leaving Certificate or Primary School Record (showing caste)",
        "Genealogy Tree / Family Vamshawali on Stamp / Self Declaration",
        "Old 1967/1961/1950 Proof (depending on category)",
      ]),
      formSchema: JSON.stringify([
        { id: "applicantName", label: "Full Name", type: "text", required: true },
        { id: "casteCategory", label: "Caste Category", type: "select", options: ["OBC", "SC", "ST", "VJNT", "SBC", "SEBC"], required: true },
        { id: "subCaste", label: "Exact Sub-Caste Name", type: "text", required: true, placeholder: "e.g. Maratha-Kunbi, Mali, Chambhar" },
        { id: "fatherName", label: "Father / Guardian Name", type: "text", required: true },
        { id: "grandfatherName", label: "Grandfather Name", type: "text", required: true },
      ]),
      instructions: "Father's pre-mandated year proof is mandatory for caste verification.",
    },

    // 4. Non-Creamy Layer Certificate
    {
      categoryId: categoryMap["certificates"],
      title: "Non-Creamy Layer Certificate (नॉन-क्रिमीलेअर प्रमाणपत्र)",
      slug: "non-creamy-layer",
      serviceType: "GOVERNMENT_SERVICE",
      description: "Income verification for OBC/VJNT/SBC candidates ensuring family income does not exceed ₹8 Lakhs p.a. over past 3 financial years.",
      officialFee: 33.60,
      cafeCharge: 100.00,
      estimatedDays: 7,
      requiredDocsList: JSON.stringify([
        "Applicant Caste Certificate",
        "Income Certificate for Last 3 Financial Years",
        "Aadhaar Card & Ration Card",
        "Self Declaration Affidavit Form",
      ]),
      formSchema: JSON.stringify([
        { id: "applicantName", label: "Applicant Name", type: "text", required: true },
        { id: "casteCertNumber", label: "Existing Caste Certificate Barcode / Outward No", type: "text", required: true },
        { id: "year1Income", label: "Income Year 1 (₹)", type: "number", required: true },
        { id: "year2Income", label: "Income Year 2 (₹)", type: "number", required: true },
        { id: "year3Income", label: "Income Year 3 (₹)", type: "number", required: true },
      ]),
      instructions: "Income over all three years must be verified by Tahsildar.",
    },

    // 5. PAN Card New / Correction
    {
      categoryId: categoryMap["identity"],
      title: "PAN Card Apply / Correction (Form 49A / NSDL / UTI)",
      slug: "pan-card-service",
      serviceType: "GOVERNMENT_SERVICE",
      description: "Instant e-PAN or physical PVC card delivery by post for new taxpayers, photo/signature update, or minor-to-major conversion.",
      officialFee: 107.00,
      cafeCharge: 80.00,
      estimatedDays: 10,
      requiredDocsList: JSON.stringify([
        "Aadhaar Card (Must have active mobile linked for e-Sign OTP)",
        "Passport Size Photo with white background",
        "Signature on plain white paper with black/blue pen",
        "Old PAN copy (only if correction / reissue)",
      ]),
      formSchema: JSON.stringify([
        { id: "applicationType", label: "Application Type", type: "select", options: ["New PAN (First Time)", "Correction / Name Change", "Reissue Lost PAN"], required: true },
        { id: "applicantName", label: "Full Name on PAN", type: "text", required: true },
        { id: "fatherName", label: "Father's Full Name", type: "text", required: true },
        { id: "dob", label: "Date of Birth", type: "date", required: true },
        { id: "cardType", label: "Delivery Mode", type: "select", options: ["Physical PVC Card + e-PAN (Delivery to Home)", "Only Digital e-PAN via Email"], required: true },
      ]),
      instructions: "Physical card will be delivered via India Post speed post to your Aadhaar address within 10 to 15 business days.",
    },

    // 6. Aadhaar Address Update Online
    {
      categoryId: categoryMap["identity"],
      title: "Aadhaar Address Update / Correction",
      slug: "aadhaar-address-update",
      serviceType: "GOVERNMENT_SERVICE",
      description: "Assistance with official UIDAI online portal for updating house address, village, PIN code with supporting proof.",
      officialFee: 50.00,
      cafeCharge: 60.00,
      estimatedDays: 3,
      requiredDocsList: JSON.stringify([
        "Aadhaar Card copy",
        "Valid Address Proof: Electricity Bill, Bank Passbook, Ration Card, or Head of Family (HoF) consent",
        "Active OTP phone for UIDAI authentication",
      ]),
      formSchema: JSON.stringify([
        { id: "newAddressLine1", label: "House / Building / Flat No", type: "text", required: true },
        { id: "newAddressLine2", label: "Street / Road / Lane", type: "text", required: true },
        { id: "landmark", label: "Landmark", type: "text", required: false },
        { id: "villageCity", label: "Village / Town / City", type: "text", required: true },
        { id: "pinCode", label: "6-Digit Postal PIN Code", type: "text", required: true, pattern: "^[0-9]{6}$" },
        { id: "proofDocumentType", label: "Supporting Proof Uploaded", type: "select", options: ["Electricity Bill (Latest)", "Bank Passbook with Photo", "Voter ID Card", "Ration Card"], required: true },
      ]),
      instructions: "A live UIDAI verification OTP will be requested during cafe operator processing.",
    },

    // 7. Voter ID New Registration / Epic Correction
    {
      categoryId: categoryMap["identity"],
      title: "Voter ID Card (Form 6 / Form 8 Correction)",
      slug: "voter-id-service",
      serviceType: "GOVERNMENT_SERVICE",
      description: "Election Commission of India (ECI) voter registration for 18+ citizens or constituency shift.",
      officialFee: 0.00,
      cafeCharge: 60.00,
      estimatedDays: 14,
      requiredDocsList: JSON.stringify([
        "Aadhaar Card",
        "Age Proof (Birth Certificate or 10th Marks Card)",
        "Address Proof",
        "Recent Passport Size Photograph",
      ]),
      formSchema: JSON.stringify([
        { id: "voterType", label: "Application Form", type: "select", options: ["New Voter Registration (Form 6)", "Shift of Residence / Correction (Form 8)"], required: true },
        { id: "fullName", label: "Full Name (English & Marathi)", type: "text", required: true },
        { id: "assemblyConstituency", label: "Vidhan Sabha / Assembly Constituency", type: "text", required: true, placeholder: "e.g. 214 - Pune Cantonment" },
        { id: "epicNumber", label: "Existing EPIC Number (if correction)", type: "text", required: false },
      ]),
      instructions: "Free government service; only digital cafe filing and documentation charge applies.",
    },

    // 8. MahaDBT Post-Matric Scholarship
    {
      categoryId: categoryMap["education"],
      title: "MahaDBT Scholarship & Freeship Form Filling",
      slug: "mahadbt-scholarship",
      serviceType: "GOVERNMENT_SERVICE",
      description: "End-to-end form submission for Maharashtra Government post-matric scholarships (Rajarshi Shahu Maharaj EBC, Samaj Kalyan, Tribal, Minorities).",
      officialFee: 0.00,
      cafeCharge: 150.00,
      estimatedDays: 2,
      requiredDocsList: JSON.stringify([
        "Aadhaar Card (Bank Seeding / NPCI Active)",
        "Income Certificate (Current Financial Year)",
        "Caste & Domicile Certificates (if applicable)",
        "Current Year College Fee Receipt & Bonafide Certificate",
        "Previous Year Marksheets (10th, 12th, Semesters)",
        "Bank Passbook (Self Account)",
      ]),
      formSchema: JSON.stringify([
        { id: "collegeName", label: "College / Institute Name", type: "text", required: true },
        { id: "courseName", label: "Course & Year (e.g. B.Tech / BE Computer Year 2)", type: "text", required: true },
        { id: "schemeName", label: "Scholarship Scheme", type: "select", options: ["Rajarshri Chhatrapati Shahu Maharaj EBC", "Social Justice (SC/Navboudha)", "OBC/VJNT/SBC Welfare", "Tribal Development (ST)", "Minority Scholarship"], required: true },
        { id: "applicationId", label: "MahaDBT Username (if registered earlier)", type: "text", required: false },
      ]),
      instructions: "Ensure your Aadhaar is linked with your bank account via NPCI mapper for direct DBT credit.",
    },

    // 9. Parivahan Driving Licence Learning
    {
      categoryId: categoryMap["transport"],
      title: "Learner's Driving Licence (LLR) Slot & Application",
      slug: "learners-licence-application",
      serviceType: "GOVERNMENT_SERVICE",
      description: "Online test booking and application submission on Parivahan Sarathi for Two-Wheeler (MCWG) and Four-Wheeler (LMV).",
      officialFee: 200.00,
      cafeCharge: 120.00,
      estimatedDays: 4,
      requiredDocsList: JSON.stringify([
        "Aadhaar Card",
        "Age Proof (10th Passing Certificate / Birth Certificate)",
        "Blood Group Report",
        "Passport Size Photo & Signature Scan",
      ]),
      formSchema: JSON.stringify([
        { id: "vehicleClass", label: "Class of Vehicles", type: "select", options: ["Motorcycle with Gear (MCWG)", "Light Motor Vehicle / Car (LMV)", "Both (MCWG + LMV)"], required: true },
        { id: "bloodGroup", label: "Blood Group", type: "select", options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], required: true },
        { id: "rtoOffice", label: "Preferred RTO Office", type: "text", required: true, placeholder: "e.g. MH-12 Pune / MH-14 Pimpri Chinchwad" },
      ]),
      instructions: "Applicant can take the computer test from home using Aadhaar authentication.",
    },

    // 10. Remote Xerox / Print Service
    {
      categoryId: categoryMap["printing"],
      title: "Document Xerox & Remote Printing Service",
      slug: "remote-xerox-print",
      serviceType: "PRINT_XEROX",
      description: "Upload PDFs, college project reports, study notes, or legal contracts. Choose black & white or vibrant color printing with home delivery or quick counter pickup.",
      officialFee: 0.00,
      cafeCharge: 2.00, // base per page
      estimatedDays: 1,
      requiredDocsList: JSON.stringify([
        "PDF or Word Document (Max 50MB)",
      ]),
      formSchema: JSON.stringify([
        { id: "colorMode", label: "Print Color", type: "select", options: ["Black & White (₹2/page)", "Full Color (₹8/page)"], required: true },
        { id: "paperSize", label: "Paper Size", type: "select", options: ["A4 Standard (75 GSM)", "A4 Heavy Bond (100 GSM)", "Legal / Bond Paper", "A3 Poster Size"], required: true },
        { id: "printSides", label: "Side Configuration", type: "select", options: ["Single Sided (One Side Only)", "Double Sided (Back-to-Back)"], required: true },
        { id: "bindingOption", label: "Finishing & Binding", type: "select", options: ["None (Corner Stapled)", "Spiral Binding (₹40)", "Hard Book Binding (₹150)", "Lamination (₹20/sheet)"], required: true },
        { id: "numberOfCopies", label: "Number of Sets / Copies", type: "number", required: true, placeholder: "1" },
        { id: "pickupOption", label: "Receiving Method", type: "select", options: ["Self Pickup at Cafe Counter", "Home Delivery (Pune City)"], required: true },
      ]),
      instructions: "Print files are strictly purged from both the web server and the shop PC spooler as soon as the print job completes.",
    },

    // 11. Passport Size Photo Pack
    {
      categoryId: categoryMap["business"],
      title: "Passport Size Photos (8 / 16 / 32 Copies)",
      slug: "passport-photo-pack",
      serviceType: "OTHER_SERVICE",
      description: "Professional background cleanup (white/blue/red), head resizing, and high-gloss photo paper printing.",
      officialFee: 0.00,
      cafeCharge: 50.00,
      estimatedDays: 1,
      requiredDocsList: JSON.stringify([
        "Clear selfie or portrait taken from mobile with decent lighting",
      ]),
      formSchema: JSON.stringify([
        { id: "photoQuantity", label: "Quantity of Photos", type: "select", options: ["8 Copies (₹50)", "16 Copies (₹80)", "32 Copies (₹130)"], required: true },
        { id: "bgPreference", label: "Background Color", type: "select", options: ["Standard White (Passport/Visa/Govt)", "Sky Blue", "Light Grey"], required: true },
        { id: "paperFinish", label: "Photo Paper Finish", type: "select", options: ["Glossy", "Matte"], required: true },
      ]),
      instructions: "Look straight into camera with neutral expression and both ears visible.",
    },

    // 12. Udyam MSME Registration
    {
      categoryId: categoryMap["business"],
      title: "Udyam MSME Registration (उद्योग आधार)",
      slug: "udyam-registration",
      serviceType: "GOVERNMENT_SERVICE",
      description: "Official Central Government MSME recognition certificate for shops, startups, cyber cafes, and businesses for bank loans and subsidies.",
      officialFee: 0.00,
      cafeCharge: 120.00,
      estimatedDays: 2,
      requiredDocsList: JSON.stringify([
        "Proprietor Aadhaar Card & PAN Card",
        "Business Bank Account Cheque / Passbook",
        "Shop Act Licence / Electricity Bill of Shop",
      ]),
      formSchema: JSON.stringify([
        { id: "enterpriseName", label: "Business / Shop Name", type: "text", required: true },
        { id: "businessActivity", label: "Major Activity", type: "select", options: ["Services (Cyber Cafe, Consulting, Repair)", "Trading / Retail", "Manufacturing"], required: true },
        { id: "panNumber", label: "Enterprise / Individual PAN", type: "text", required: true },
        { id: "employeeCount", label: "Number of Persons Employed", type: "number", required: true },
      ]),
      instructions: "Free registration on government portal; nominal cyber cafe filing assistance fee.",
    },
  ];

  for (const svc of services) {
    await prisma.serviceItem.upsert({
      where: { slug: svc.slug },
      update: svc,
      create: svc,
    });
  }
  console.log(`✅ Seeded ${services.length} Comprehensive Real-World Services`);

  console.log("🚀 Database seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

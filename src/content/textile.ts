import type { Locale } from "./translations";

export const textileReferences = {
  "prothom": {
    "href": "https://www.prothomalo.com/bangladesh/district/pmzr1t14wu",
    "en": "Prothom Alo — Tamai’s weaving village (reporting-period estimates; publication date not supplied)",
    "bn": "প্রথম আলো — লুঙ্গি তৈরির গ্রাম তামাই (প্রতিবেদনের সময়ের হিসাব; প্রকাশের তারিখ সরবরাহ করা হয়নি)"
  },
  "jago": {
    "href": "https://www.jagonews24.com/country/news/1099727",
    "en": "Jago News — Tamai’s weaving industry, 7 March 2026",
    "bn": "জাগো নিউজ — তামাইয়ের তাঁতশিল্প, ৭ মার্চ ২০২৬"
  },
  "pksf": {
    "href": "https://pksf.org.bd/micro-entrepreneurs-in-sirajganj-prioritize-waste-management-and-product-diversification/",
    "en": "PKSF — waste management and product diversification, 24 February 2025",
    "bn": "পিকেএসএফ — বর্জ্য ব্যবস্থাপনা ও পণ্যের বৈচিত্র্য, ২৪ ফেব্রুয়ারি ২০২৫"
  },
  "tbs": {
    "href": "https://www.tbsnews.net/economy/covid-19-puts-sirajganj-lungi-factories-dire-straits-289288",
    "en": "The Business Standard — pandemic pressures, August 2021",
    "bn": "দ্য বিজনেস স্ট্যান্ডার্ড — মহামারিকালীন সংকট, আগস্ট ২০২১"
  }
};
export type TextileReference = keyof typeof textileReferences;

const en = {
  sustainabilityLabel: "CLEANER PRODUCTION",
  referencesLabel: "PUBLISHED SOURCES",
  sourceLinksLabel: "Sources",
  referencesTitle: "References",
  sustainabilityText: "Like other textile-producing regions, Tamai faces challenges connected with production costs, energy supply and the environmental impact of dyeing processes.\n\nThe COVID-19 period also disrupted the wider Sirajganj weaving economy, affecting production and the financial stability of producers.\n\nEnvironmental management is an important area for future development.\n\nOn 24 February 2025, Palli Karma-Sahayak Foundation (PKSF) reported that participants in a sustainable microenterprise initiative visited a mini Effluent Treatment Plant (ETP) at a dyeing factory in Tamai.\n\nThe initiative discussed wastewater management, efficient resource use, cleaner production and potential product diversification.\n\nThis visit is evidence of a documented sustainability initiative, not proof that all factories in Tamai have adopted environmental treatment systems.",
  sustainabilityTitle: "Challenges and a Sustainable Future",
  peopleNote: "These are attributed individual experiences, not statements representing every worker.",
  statistics: [
    {
      "value": "10,000+",
      "label": "Reported looms",
      "context": "Jago News, 7 March 2026; Prothom Alo reporting-period estimate",
      "sources": [
        "jago",
        "prothom"
      ]
    },
    {
      "value": "≈95%",
      "label": "Reported household involvement",
      "context": "Prothom Alo — reporting-period estimate, not a current census",
      "sources": [
        "prothom"
      ]
    },
    {
      "value": "BDT 150–2,000",
      "label": "Reported lungi price range",
      "context": "Prothom Alo — prices during reporting, not live market rates",
      "sources": [
        "prothom"
      ]
    },
    {
      "value": "100+ years",
      "label": "Reported weaving tradition",
      "context": "Local accounts reported by Prothom Alo; exact founding year unverified",
      "sources": [
        "prothom"
      ]
    }
  ],
  industryText: "A report published by Jago News on 7 March 2026 described Tamai as a village with more than 10,000 weaving machines.\n\nProthom Alo also reported more than 10,000 power looms and estimated that approximately 95% of village households were involved in the textile industry in some capacity.\n\nThese figures illustrate the industry's reported scale, but they are journalistic estimates rather than an independently verified official industrial census.\n\nProthom Alo described lungis ranging in price from approximately BDT 150 to BDT 2,000 during its reporting period.\n\nThese figures describe the reporting period, not live production statistics or current market prices.",
  industryTitle: "Tamai's Textile Industry in Numbers",
  title: "Lungi & Textile Heritage",
  subtitle: "A living tradition woven through generations.",
  eyebrow: "THE FABRIC OF TAMAI",
  lead: "From the knowledge of the handloom to the rhythm of the power loom, textile work is part of Tamai’s story — and its everyday life.",
  explore: "Follow the thread",
  heroCaption: "A study in checks, stripes and woven borders.",
  illustration: "Illustrative patterns · not archival fabric samples",
  contents: "ON THIS PAGE",
  chapters: ["Our textile identity", "Across generations", "How a lungi is made", "Pattern & colour", "People & livelihoods", "Community archive"],
  introLabel: "MORE THAN A PIECE OF CLOTH",
  introTitle: "A Village Woven with Threads",
  introLead: "Tamai, a village in Belkuchi Upazila of Sirajganj District, is widely recognized for its lungi-weaving industry.",
  introText: "For generations, weaving has shaped the livelihoods and cultural identity of local families.\n\nTraditional skills have passed from one generation to another, while production has gradually expanded from household handlooms into mechanized textile workshops.\n\nThe sound of operating looms, the preparation of colourful yarn and the movement of finished fabrics through local markets are closely associated with Tamai's working life.\n\nToday, lungi production remains an important part of the village's economic identity.",
  introNote: "Published reporting describes the industry; individual workshop histories can be expanded with sourced community contributions.",
  historyLabel: "ACROSS GENERATIONS",
  historyTitle: "More Than a Century of Weaving",
  historyText: "According to local accounts reported by Prothom Alo, weaving in Tamai began more than a century ago.",
  historyNote: "The exact founding year of the village's weaving industry remains unverified.",
  history: [
    {
      "label": "ACROSS GENERATIONS",
      "title": "Handloom beginnings",
      "text": "Earlier generations produced sarees, lungis and gamchas on traditional handlooms."
    },
    {
      "label": "ACROSS GENERATIONS",
      "title": "A focus on lungis",
      "text": "Over time, many producers increasingly concentrated on lungis because their production was comparatively less complicated than saree weaving."
    },
    {
      "label": "ACROSS GENERATIONS",
      "title": "Gradual mechanization",
      "text": "Mechanized power looms gradually replaced traditional handlooms, bringing changes in production capacity and working practices."
    },
    {
      "label": "ACROSS GENERATIONS",
      "title": "A textile-production centre",
      "text": "The historical transition helped establish Tamai as a recognized centre for lungi production."
    }
  ],
  processLabel: "FROM THREAD TO CLOTH",
  processTitle: "From Yarn to Finished Lungi",
  processText: "Making a woven lungi involves several connected stages.",
  processNote: "These are general textile-production stages. Published reporting confirms yarn dyeing, drying, winding, power-loom weaving and finishing-related work in Tamai.\n\nThe exact sequence used by an individual Tamai factory should be verified before presenting this as a universal local workflow.",
  process: [
    {
      "title": "Yarn preparation",
      "text": "Yarn is selected and prepared according to the intended fabric."
    },
    {
      "title": "Dyeing",
      "text": "Yarn is coloured using dyes chosen for the required design."
    },
    {
      "title": "Drying",
      "text": "Dyed yarn is dried before further preparation."
    },
    {
      "title": "Winding",
      "text": "Threads are wound onto suitable packages or bobbins for weaving."
    },
    {
      "title": "Warping and loom preparation",
      "text": "Threads are arranged and prepared for the required fabric pattern."
    },
    {
      "title": "Weaving",
      "text": "The loom interlaces threads to create the woven fabric."
    },
    {
      "title": "Cutting and finishing",
      "text": "Fabric is cut to the required size, with sewing and finishing according to the product."
    },
    {
      "title": "Folding and distribution",
      "text": "Finished lungis are prepared for wholesalers, retailers or branded distribution."
    }
  ],
  processSource: "General weaving reference · University of Cambridge (PDF, pp. 7–8)",
  patternsLabel: "A LANGUAGE OF THREADS",
  patternsTitle: "Colours and Designs of Tamai Lungis",
  patternsText: "Tamai's weaving workshops produce lungis in varied colours and designs.\n\nLocal producer Asadul Islam of Uttar Para told Prothom Alo that producers use quality yarn and dyes while developing new designs to meet market demand.\n\nAnother producer, Amirul Islam of Dakkhin Para, emphasized colour durability, affordability and product quality as reasons buyers choose lungis made in Tamai.\n\nThe industry includes producers selling their own products and others supplying textiles to established lungi brands.",
  patterns: [
    { title: "Checks", text: "Crossing bands create a repeating grid, from small checks to broader blocks." },
    { title: "Stripes", text: "Parallel lines bring direction and rhythm to the surface of the cloth." },
    { title: "Colour & borders", text: "Contrasting colours and framed edges give a pattern its character." },
  ],
  patternNote: "These illustrative studies interpret a familiar textile vocabulary. They are not named traditional designs or authenticated Tamai samples. Community contributions can document the patterns used locally.",
  peopleLabel: "THE PEOPLE BEHIND THE FABRIC",
  peopleTitle: "The People Behind the Looms",
  peopleText: "Tamai's textile economy involves weavers, factory owners, yarn workers, traders and families.\n\nProthom Alo documented the experience of Saiful Islam, proprietor of Rajbithi Lungi, who described several decades of family involvement in lungi manufacturing.\n\nThe report also featured Ekramul Hossain, a worker from Kurigram who found employment in Tamai's weaving industry and supported his family through his earnings.\n\nJahanara Akter, from nearby Deluakandi, was reported to have worked winding yarn in Tamai for approximately eight years at the time of the interview.\n\nThese accounts show how the industry provides employment for local residents, women and workers from other districts.",
  roles: ["Weavers", "Loom operators", "Craftspeople", "Small business owners", "Traders", "Families connected to textile work"],
  peopleLink: "Help preserve a story",
  economyLabel: "WORK & EVERYDAY LIFE",
  economyTitle: "From Tamai to Wider Markets",
  economyText: "Tamai's lungi industry connects village manufacturers with textile traders and wider commercial markets.\n\nRajbithi Lungi is one documented example of a locally operated brand.\n\nProducers may sell finished lungis under their own labels or supply fabric to larger companies that market the products under separate brands.\n\nAccording to Prothom Alo, Tamai-produced lungis have gained buyers beyond the village, including in other parts of Bangladesh.\n\nThe Bangladesh Handloom Board information cited in the report also described demand in parts of India and Myanmar and among expatriate consumers in Europe, the United Arab Emirates and Malaysia.",
  economyMore: "These are reported market connections. Direct export volumes and specific export contracts remain unverified.",
  archiveLabel: "A HERITAGE WE CAN PRESERVE TOGETHER",
  archiveTitle: "There is more to this story.\nPerhaps you hold a thread.",
  archiveText: "An old loom photograph, a family memory or a workshop’s story can help make this record more complete. Community submissions are being prepared.",
  archiveButton: "Help document Tamai’s textile heritage",
  contributions: ["Old loom photographs", "Factory & workshop photographs", "Family stories", "Business histories", "Pattern samples", "Memories of the handloom era", "Information about local textile businesses"],
  archiveNote: "Keep the source, approximate date if known, and permission to share with your material. Submissions are not open yet.",
  galleryLabel: "THE TEXTILE PHOTO ARCHIVE",
  galleryTitle: "Space for the real stories.",
  galleryText: "Photographs from Tamai will give this collection its detail and its human faces.",
  gallery: ["Traditional loom", "Power loom", "Yarn", "Lungi patterns", "Workshop & factory", "Workers", "Old textile photographs"],
  galleryNote: "Archive spaces awaiting real photographs, captions and source details.",
};

const bn: typeof en = {
  sustainabilityLabel: "পরিবেশসম্মত উৎপাদন",
  referencesLabel: "প্রকাশিত তথ্যসূত্র",
  sourceLinksLabel: "তথ্যসূত্র",
  referencesTitle: "তথ্যসূত্র",
  sustainabilityText: "বাংলাদেশের অন্যান্য তাঁতশিল্প এলাকার মতো তামাইয়েও উৎপাদন ব্যয়, বিদ্যুৎ সরবরাহ এবং কাপড় রং করার প্রক্রিয়ায় পরিবেশগত প্রভাবের মতো চ্যালেঞ্জ রয়েছে।\n\nকোভিড-১৯ মহামারির সময় সিরাজগঞ্জ অঞ্চলের তাঁতশিল্পে উৎপাদন ও ব্যবসায়িক কার্যক্রম ব্যাহত হয়। এতে কারখানার মালিক ও শ্রমিকদের আর্থিক পরিস্থিতিতে প্রভাব পড়ে।\n\nভবিষ্যতের জন্য পরিবেশসম্মত উৎপাদনব্যবস্থা একটি গুরুত্বপূর্ণ বিষয়।\n\n২০২৫ সালের ২৪ ফেব্রুয়ারি পল্লী কর্ম-সহায়ক ফাউন্ডেশন (পিকেএসএফ) জানায়, টেকসই ক্ষুদ্র উদ্যোগসংক্রান্ত একটি কর্মসূচির অংশগ্রহণকারীরা তামাই গ্রামের একটি রং করার কারখানায় স্থাপিত ক্ষুদ্র বর্জ্যপানি পরিশোধনাগার (ইটিপি) পরিদর্শন করেন।\n\nসেখানে বর্জ্যপানি ব্যবস্থাপনা, সম্পদের দক্ষ ব্যবহার, পরিবেশবান্ধব উৎপাদন এবং পণ্যের বৈচিত্র্য নিয়ে আলোচনা হয়।\n\nএটি তামাইয়ে একটি পরিবেশগত উদ্যোগের নথিভুক্ত উদাহরণ। এর অর্থ এই নয় যে গ্রামের সব কারখানায় একই ব্যবস্থা চালু রয়েছে।",
  sustainabilityTitle: "সংকট ও টেকসই ভবিষ্যৎ",
  peopleNote: "এগুলো নির্দিষ্ট ব্যক্তির প্রকাশিত অভিজ্ঞতা; সব শ্রমিকের পরিস্থিতির প্রতিনিধিত্ব করে না।",
  statistics: [
    {
      "value": "১০,০০০+",
      "label": "প্রতিবেদনে উল্লিখিত তাঁতকল",
      "context": "জাগো নিউজ, ৭ মার্চ ২০২৬; প্রথম আলোর প্রতিবেদনকালীন হিসাব",
      "sources": [
        "jago",
        "prothom"
      ]
    },
    {
      "value": "প্রায় ৯৫%",
      "label": "প্রতিবেদনে উল্লিখিত পরিবারের অংশগ্রহণ",
      "context": "প্রথম আলো — প্রতিবেদনকালীন হিসাব, বর্তমান গণনা নয়",
      "sources": [
        "prothom"
      ]
    },
    {
      "value": "১৫০–২,০০০ টাকা",
      "label": "প্রতিবেদনে উল্লিখিত লুঙ্গির দাম",
      "context": "প্রথম আলো — প্রতিবেদনকালীন দাম, বর্তমান বাজারদর নয়",
      "sources": [
        "prothom"
      ]
    },
    {
      "value": "১০০+ বছর",
      "label": "প্রতিবেদনে উল্লিখিত তাঁতের ঐতিহ্য",
      "context": "প্রথম আলোতে প্রকাশিত স্থানীয় বিবরণ; শুরুর নির্দিষ্ট সাল যাচাই হয়নি",
      "sources": [
        "prothom"
      ]
    }
  ],
  industryText: "২০২৬ সালের ৭ মার্চ জাগো নিউজে প্রকাশিত এক প্রতিবেদনে তামাই গ্রামে ১০ হাজারের বেশি তাঁতকল থাকার কথা উল্লেখ করা হয়।\n\nপ্রথম আলোর একটি প্রতিবেদনেও ১০ হাজারের বেশি পাওয়ার লুমের কথা উল্লেখ করা হয়েছে। একই প্রতিবেদনে গ্রামের প্রায় ৯৫ শতাংশ পরিবারের মানুষ কোনো না কোনোভাবে তাঁতশিল্পের সঙ্গে যুক্ত বলে জানানো হয়।\n\nএই তথ্যগুলো শিল্পটির বিস্তৃতি সম্পর্কে ধারণা দিলেও এগুলো গণমাধ্যমে প্রকাশিত হিসাব; স্বাধীনভাবে যাচাইকৃত সরকারি শিল্পশুমারি নয়।\n\nপ্রথম আলোর প্রতিবেদনে প্রকাশকালীন সময়ে তামাইয়ে উৎপাদিত লুঙ্গির দাম প্রায় ১৫০ টাকা থেকে ২,০০০ টাকা পর্যন্ত হওয়ার কথা উল্লেখ রয়েছে।\n\nএই সংখ্যাগুলো প্রতিবেদনের সময়ের তথ্য; বর্তমান বাজারদর বা সরাসরি হালনাগাদ উৎপাদন-পরিসংখ্যান নয়।",
  industryTitle: "সংখ্যায় তামাইয়ের তাঁতশিল্প",
  title: "লুঙ্গি ও তাঁতশিল্পের ঐতিহ্য",
  subtitle: "প্রজন্মের পর প্রজন্ম ধরে বোনা এক জীবন্ত ঐতিহ্য।",
  eyebrow: "তামাইয়ের বুনন",
  lead: "হাততাঁতের অভিজ্ঞতা থেকে পাওয়ার লুমের ছন্দ—বস্ত্রশিল্প তামাইয়ের গল্পের অংশ, দৈনন্দিন জীবনেরও অংশ।",
  explore: "বুননের গল্প জানুন",
  heroCaption: "চেক, ডোরা ও বোনা পাড়ের নকশার নমুনা।",
  illustration: "প্রতীকী নকশা · আর্কাইভের কাপড়ের নমুনা নয়",
  contents: "এই পাতায়",
  chapters: ["তাঁতশিল্পে আমাদের পরিচয়", "প্রজন্মের পথ ধরে", "লুঙ্গি তৈরির ধাপ", "নকশা ও রং", "মানুষ ও জীবিকা", "কমিউনিটি আর্কাইভ"],
  introLabel: "শুধু এক টুকরো কাপড় নয়",
  introTitle: "সুতার বুননে গড়ে ওঠা এক গ্রাম",
  introLead: "সিরাজগঞ্জ জেলার বেলকুচি উপজেলার তামাই গ্রাম লুঙ্গি উৎপাদন ও তাঁতশিল্পের জন্য বিশেষভাবে পরিচিত।",
  introText: "প্রজন্মের পর প্রজন্ম ধরে তাঁতশিল্প এই গ্রামের মানুষের জীবন-জীবিকা, অর্থনীতি ও সাংস্কৃতিক পরিচয় গঠনে গুরুত্বপূর্ণ ভূমিকা পালন করেছে।\n\nবংশপরম্পরায় অর্জিত তাঁত বোনার দক্ষতা এক প্রজন্ম থেকে অন্য প্রজন্মে ছড়িয়ে পড়েছে। সময়ের সঙ্গে পারিবারিক হস্তচালিত তাঁত থেকে যন্ত্রচালিত তাঁত কারখানার বিস্তার ঘটেছে।\n\nতাঁতের শব্দ, রঙিন সুতা প্রস্তুত এবং স্থানীয় বাজারে তৈরি কাপড়ের কেনাবেচা তামাইয়ের কর্মজীবনের সঙ্গে গভীরভাবে জড়িয়ে আছে।\n\nলুঙ্গি উৎপাদন আজও গ্রামের অর্থনৈতিক পরিচয়ের গুরুত্বপূর্ণ অংশ।",
  introNote: "প্রকাশিত প্রতিবেদনে শিল্পটির বিবরণ রয়েছে; উৎসসহ কমিউনিটির অবদানে নির্দিষ্ট কর্মশালার ইতিহাস আরও সমৃদ্ধ হতে পারে।",
  historyLabel: "প্রজন্মের পথ ধরে",
  historyTitle: "শত বছরের বেশি সময়ের তাঁতশিল্প",
  historyText: "প্রথম আলোতে প্রকাশিত স্থানীয় বিবরণ অনুযায়ী, তামাইয়ে তাঁতশিল্পের সূচনা হয়েছিল এক শতাব্দীরও বেশি আগে।",
  historyNote: "তবে গ্রামটির তাঁতশিল্প ঠিক কোন সালে শুরু হয়েছিল, তা নির্ভরযোগ্যভাবে নিশ্চিত করা যায়নি।",
  history: [
    {
      "label": "প্রজন্মের পথ ধরে",
      "title": "হস্তচালিত তাঁতের শুরু",
      "text": "প্রথমদিকে এখানকার কারিগররা হস্তচালিত তাঁতে শাড়ি, লুঙ্গি ও গামছা তৈরি করতেন।"
    },
    {
      "label": "প্রজন্মের পথ ধরে",
      "title": "লুঙ্গি উৎপাদনে মনোযোগ",
      "text": "সময়ের সঙ্গে শাড়ির তুলনায় লুঙ্গি উৎপাদন অপেক্ষাকৃত সহজ হওয়ায় অনেক তাঁতি ধীরে ধীরে লুঙ্গি তৈরির দিকে বেশি মনোযোগ দেন।"
    },
    {
      "label": "প্রজন্মের পথ ধরে",
      "title": "যন্ত্রচালিত তাঁতের বিস্তার",
      "text": "পরবর্তীকালে হস্তচালিত তাঁতের পরিবর্তে যন্ত্রচালিত পাওয়ার লুমের ব্যবহার বৃদ্ধি পায়। এতে উৎপাদনক্ষমতা ও কাজের পদ্ধতিতে পরিবর্তন আসে।"
    },
    {
      "label": "প্রজন্মের পথ ধরে",
      "title": "বস্ত্র উৎপাদনকেন্দ্র",
      "text": "এই রূপান্তরের মধ্য দিয়ে তামাই লুঙ্গি উৎপাদনের একটি পরিচিত কেন্দ্রে পরিণত হয়।"
    }
  ],
  processLabel: "সুতো থেকে কাপড়",
  processTitle: "সুতা থেকে তৈরি হয় লুঙ্গি",
  processText: "একটি লুঙ্গি তৈরির পেছনে রয়েছে কয়েকটি গুরুত্বপূর্ণ ধাপ।",
  processNote: "এগুলো বস্ত্র উৎপাদনের সাধারণ ধাপ। তামাইয়ে সুতা রং করা, শুকানো, নলিতে পাকানো, পাওয়ার লুমে বোনা এবং ফিনিশিংয়ের কাজের উল্লেখ প্রকাশিত প্রতিবেদনে রয়েছে।\n\nকারখানাভেদে কাজের সঠিক ক্রম আলাদা হতে পারে।",
  process: [
    {
      "title": "সুতা প্রস্তুত",
      "text": "কাপড়ের ধরন অনুযায়ী সুতা নির্বাচন ও প্রস্তুত করা হয়।"
    },
    {
      "title": "সুতা রং করা",
      "text": "নির্ধারিত নকশা ও রঙের চাহিদা অনুযায়ী সুতা রং করা হয়।"
    },
    {
      "title": "সুতা শুকানো",
      "text": "রং করা সুতা পরবর্তী কাজের জন্য শুকানো হয়।"
    },
    {
      "title": "নলিতে সুতা পাকানো",
      "text": "তাঁতে ব্যবহারের উপযোগী করে সুতা নলি বা ববিনে পাকানো হয়।"
    },
    {
      "title": "তাঁত প্রস্তুত",
      "text": "কাপড়ের নকশা অনুযায়ী সুতা সাজানো এবং তাঁত প্রস্তুত করা হয়।"
    },
    {
      "title": "কাপড় বোনা",
      "text": "তাঁতের সাহায্যে সুতার বিন্যাসে কাপড় তৈরি করা হয়।"
    },
    {
      "title": "কাটা ও ফিনিশিং",
      "text": "প্রয়োজনীয় মাপ অনুযায়ী কাপড় কাটা, সেলাই ও ফিনিশিং করা হয়।"
    },
    {
      "title": "ভাঁজ ও বাজারজাতকরণ",
      "text": "তৈরি লুঙ্গি ভাঁজ করে পাইকার, খুচরা বিক্রেতা বা বিভিন্ন ব্র্যান্ডের মাধ্যমে বাজারজাত করা হয়।"
    }
  ],
  processSource: "সাধারণ বুননের তথ্যসূত্র · কেমব্রিজ বিশ্ববিদ্যালয় (পিডিএফ, পৃষ্ঠা ৭–৮)",
  patternsLabel: "সুতোর নিজস্ব ভাষা",
  patternsTitle: "তামাইয়ের লুঙ্গির রং ও নকশা",
  patternsText: "তামাইয়ের তাঁত কারখানাগুলোতে বিভিন্ন রং ও নকশার লুঙ্গি তৈরি হয়।\n\nউত্তরপাড়ার লুঙ্গি উৎপাদনকারী আসাদুল ইসলাম প্রথম আলোকে জানান, তাঁতিরা উন্নত মানের সুতা ও রং ব্যবহার করে বাজারের চাহিদা অনুযায়ী নতুন নতুন নকশার লুঙ্গি তৈরি করেন।\n\nদক্ষিণপাড়ার তাঁতি আমিরুল ইসলাম লুঙ্গির রঙের স্থায়িত্ব, সাশ্রয়ী দাম ও মানকে তামাইয়ের লুঙ্গির জনপ্রিয়তার গুরুত্বপূর্ণ কারণ হিসেবে উল্লেখ করেছেন।\n\nএখানকার কিছু উৎপাদনকারী নিজেদের ব্র্যান্ডে লুঙ্গি বাজারজাত করেন। আবার অনেকে প্রতিষ্ঠিত লুঙ্গি ব্র্যান্ডের জন্য কাপড় সরবরাহ করেন।",
  patterns: [
    { title: "চেক", text: "আড়াআড়ি ও লম্বালম্বি রেখার মিলনে ছোট চেক থেকে বড় ঘরের নকশা তৈরি হয়।" },
    { title: "ডোরা", text: "পাশাপাশি রেখা কাপড়ের ওপর দিক ও ছন্দের অনুভূতি তৈরি করে।" },
    { title: "রং ও পাড়", text: "ভিন্ন রঙের মিলন ও প্রান্তের বুনন নকশাকে নিজস্ব চেহারা দেয়।" },
  ],
  patternNote: "এগুলো পরিচিত বস্ত্রনকশা থেকে অনুপ্রাণিত প্রতীকী নমুনা। এগুলো কোনো নামযুক্ত ঐতিহ্যবাহী নকশা বা যাচাইকৃত তামাইয়ের নমুনা নয়। স্থানীয় নকশাগুলো সবার অবদানে নথিবদ্ধ করা যাবে।",
  peopleLabel: "কাপড়ের পেছনের মানুষ",
  peopleTitle: "তাঁতশিল্পের নেপথ্যের মানুষ",
  peopleText: "তামাইয়ের তাঁতশিল্পের সঙ্গে জড়িয়ে আছেন তাঁতি, কারখানার মালিক, সুতা প্রস্তুতকারক, ব্যবসায়ী এবং অসংখ্য পরিবারের সদস্য।\n\nপ্রথম আলোর প্রতিবেদনে রাজবিথি লুঙ্গির স্বত্বাধিকারী সাইফুল ইসলামের অভিজ্ঞতা তুলে ধরা হয়েছে। তিনি কয়েক দশক ধরে লুঙ্গি উৎপাদনের সঙ্গে যুক্ত এবং তাঁর পরিবারেও এই পেশার দীর্ঘ ঐতিহ্য রয়েছে।\n\nপ্রতিবেদনটিতে কুড়িগ্রাম থেকে আসা তাঁতশ্রমিক একরামুল হোসেনের কথাও উঠে এসেছে। তামাইয়ের তাঁতশিল্পে কাজ করে তিনি পরিবারের আর্থিক অবস্থার উন্নতিতে ভূমিকা রাখতে পেরেছেন।\n\nপার্শ্ববর্তী দেলুয়াকান্দি গ্রামের জাহানারা আক্তারের কথাও উল্লেখ করা হয়েছে। সাক্ষাৎকারের সময় তিনি প্রায় আট বছর ধরে তামাইয়ে নলিতে সুতা পাকানোর কাজ করছিলেন।\n\nএই অভিজ্ঞতাগুলো দেখায় যে তামাইয়ের তাঁতশিল্প স্থানীয় মানুষ, নারী শ্রমিক এবং অন্যান্য জেলার মানুষের কর্মসংস্থানে ভূমিকা রাখে।",
  roles: ["তাঁতি", "পাওয়ার লুম অপারেটর", "কারিগর", "ক্ষুদ্র ব্যবসায়ী", "কাপড়ের বণিক", "বস্ত্রশিল্পের সঙ্গে যুক্ত পরিবার"],
  peopleLink: "একটি গল্প সংরক্ষণে সাহায্য করুন",
  economyLabel: "কাজ ও দৈনন্দিন জীবন",
  economyTitle: "তামাই থেকে দেশ-বিদেশের বাজারে",
  economyText: "তামাইয়ের লুঙ্গিশিল্প গ্রামের উৎপাদনকারীদের সঙ্গে দেশের বিভিন্ন অঞ্চলের বস্ত্র ব্যবসায়ী ও বাজারের সংযোগ তৈরি করেছে।\n\nরাজবিথি লুঙ্গি স্থানীয়ভাবে পরিচালিত একটি ব্র্যান্ডের উদাহরণ, যার কথা প্রথম আলোর প্রতিবেদনে উল্লেখ রয়েছে।\n\nকিছু উৎপাদনকারী নিজেদের ব্র্যান্ডে লুঙ্গি বিক্রি করেন। আবার অনেকে বড় প্রতিষ্ঠানের কাছে কাপড় সরবরাহ করেন, যা পরবর্তীকালে অন্য ব্র্যান্ডে বাজারজাত হয়।\n\nপ্রথম আলোর প্রতিবেদন অনুযায়ী, তামাইয়ের লুঙ্গির চাহিদা গ্রামের বাইরে দেশের বিভিন্ন বাজারেও রয়েছে।\n\nপ্রতিবেদনে উদ্ধৃত বাংলাদেশ তাঁত বোর্ডের তথ্য অনুযায়ী, ভারতের কিছু অঞ্চল, মিয়ানমার এবং ইউরোপ, সংযুক্ত আরব আমিরাত ও মালয়েশিয়ায় বসবাসকারী প্রবাসীদের মধ্যেও এই লুঙ্গির চাহিদার কথা উল্লেখ করা হয়েছে।",
  economyMore: "এসব তথ্য প্রকাশিত বাজারসংযোগের বিবরণ; সরাসরি রপ্তানির পরিমাণ বা নির্দিষ্ট রপ্তানি চুক্তি আলাদাভাবে যাচাই করা হয়নি।",
  archiveLabel: "একসঙ্গে সংরক্ষণ করি ঐতিহ্য",
  archiveTitle: "গল্পের অনেকটাই এখনো বাকি।\nহয়তো একটি সূত্র আপনার কাছেই।",
  archiveText: "পুরোনো তাঁতের ছবি, পরিবারের স্মৃতি বা কোনো কর্মশালার গল্প এই সংকলনকে পূর্ণ করতে পারে। সবার অবদান জমা দেওয়ার ব্যবস্থা তৈরি হচ্ছে।",
  archiveButton: "তামাইয়ের তাঁত ও লুঙ্গি ঐতিহ্য সংরক্ষণে তথ্য দিন",
  contributions: ["পুরোনো তাঁতের ছবি", "কারখানা ও কর্মশালার ছবি", "পারিবারিক গল্প", "ব্যবসার ইতিহাস", "নকশার নমুনা", "হাততাঁতের সময়ের স্মৃতি", "স্থানীয় বস্ত্র ব্যবসার তথ্য"],
  archiveNote: "উপকরণের সঙ্গে উৎস, জানা থাকলে আনুমানিক সময় এবং শেয়ার করার অনুমতি রাখুন। অবদান জমা দেওয়া এখনো চালু হয়নি।",
  galleryLabel: "তাঁতশিল্পের ছবির আর্কাইভ",
  galleryTitle: "আসল গল্পের জন্য জায়গা।",
  galleryText: "তামাইয়ের ছবি এই সংগ্রহে আনবে বাস্তব বিবরণ ও আপন মানুষের মুখ।",
  gallery: ["ঐতিহ্যবাহী তাঁত", "পাওয়ার লুম", "সুতো", "লুঙ্গির নকশা", "কর্মশালা ও কারখানা", "শ্রমজীবী মানুষ", "পুরোনো বস্ত্রশিল্পের ছবি"],
  galleryNote: "আসল ছবি, বিবরণ ও তথ্যসূত্রের অপেক্ষায় আর্কাইভের এই স্থানগুলো।",
};
export const textileTranslations = { en, bn } satisfies Record<Locale, typeof en>;

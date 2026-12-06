import type { Locale } from "./translations";

export type HistoryStatus = "documented" | "oral" | "memory" | "review";
export const historyStatuses: HistoryStatus[] = ["documented", "oral", "memory", "review"];
export const historyPhases = ["settlement", "institutions", "weaving", "liberation", "powerlooms", "modern"] as const;
export type HistoryPhase = typeof historyPhases[number];
export const historyReferences = {
  "weaving": {
    "href": "https://www.prothomalo.com/bangladesh/district/pmzr1t14wu",
    "en": "Prothom Alo — Tamai’s weaving village",
    "bn": "প্রথম আলো — লুঙ্গি তৈরির গ্রাম তামাই"
  },
  "bazar": {
    "href": "https://www.ittefaq.com.bd/amp/536975/",
    "en": "The Daily Ittefaq — Tamai Bazar, 14 July 2013",
    "bn": "দৈনিক ইত্তেফাক — তামাই বাজার, ১৪ জুলাই ২০১৩"
  },
  "battle": {
    "href": "https://songramernotebook.com/archives/499565",
    "en": "Songramer Notebook — Tamai Poshchimpara battle (1971)",
    "bn": "সংগ্রামের নোটবুক — তামাই পশ্চিমপাড়া যুদ্ধ (১৯৭১)"
  },
  "belkuchi": {
    "href": "https://songramernotebook.com/archives/501659",
    "en": "Songramer Notebook — Belkuchi in the Liberation War",
    "bn": "সংগ্রামের নোটবুক — মুক্তিযুদ্ধে বেলকুচি উপজেলা"
  },
  "covid": {
    "href": "https://www.tbsnews.net/economy/covid-19-puts-sirajganj-lungi-factories-dire-straits-289288",
    "en": "The Business Standard — pandemic pressures, August 2021",
    "bn": "দ্য বিজনেস স্ট্যান্ডার্ড — মহামারিকালীন সংকট, আগস্ট ২০২১"
  }
};
export type HistoryReference = keyof typeof historyReferences;
export const historyChronology: ReadonlyArray<{ date: string; en: string; bn: string; title: Record<Locale, string>; sources: HistoryReference[] }> = [
  {
    "date": "1971-08-20",
    "en": "20 August 1971",
    "bn": "২০ আগস্ট ১৯৭১",
    "title": {
      "en": "Freedom fighters arrive in Tamai",
      "bn": "তামাইয়ে মুক্তিযোদ্ধাদের আগমন"
    },
    "sources": [
      "battle"
    ]
  },
  {
    "date": "1971-08-21",
    "en": "21 August 1971",
    "bn": "২১ আগস্ট ১৯৭১",
    "title": {
      "en": "The Tamai Poshchimpara battle",
      "bn": "তামাই পশ্চিমপাড়া যুদ্ধ"
    },
    "sources": [
      "battle",
      "belkuchi"
    ]
  },
  {
    "date": "1971-08-22",
    "en": "22 August 1971",
    "bn": "২২ আগস্ট ১৯৭১",
    "title": {
      "en": "Looting and arson in the village",
      "bn": "গ্রামে লুটপাট ও অগ্নিসংযোগ"
    },
    "sources": [
      "battle"
    ]
  },
  {
    "date": "2013-07-14",
    "en": "14 July 2013",
    "bn": "১৪ জুলাই ২০১৩",
    "title": {
      "en": "Ittefaq reports on Tamai Bazar; publication date, not its founding date",
      "bn": "তামাই বাজার নিয়ে ইত্তেফাকের প্রতিবেদন; এটি প্রকাশের তারিখ, প্রতিষ্ঠার নয়"
    },
    "sources": [
      "bazar"
    ]
  },
  {
    "date": "2021-08",
    "en": "August 2021",
    "bn": "আগস্ট ২০২১",
    "title": {
      "en": "The Business Standard reports pandemic disruption; publication period",
      "bn": "মহামারিকালীন সংকট নিয়ে দ্য বিজনেস স্ট্যান্ডার্ডের প্রতিবেদন প্রকাশের সময়"
    },
    "sources": [
      "covid"
    ]
  }
];
// Published accounts are attributed; settlement and name origins remain unresolved.
export const historyTimeline: ReadonlyArray<{ id: HistoryPhase; status: HistoryStatus; sources: HistoryReference[] }> = [
  {
    "id": "settlement",
    "status": "review",
    "sources": [
      "battle",
      "weaving"
    ]
  },
  {
    "id": "weaving",
    "status": "documented",
    "sources": [
      "weaving"
    ]
  },
  {
    "id": "institutions",
    "status": "documented",
    "sources": [
      "bazar"
    ]
  },
  {
    "id": "liberation",
    "status": "documented",
    "sources": [
      "battle",
      "belkuchi"
    ]
  },
  {
    "id": "powerlooms",
    "status": "documented",
    "sources": [
      "weaving"
    ]
  },
  {
    "id": "modern",
    "status": "documented",
    "sources": [
      "covid"
    ]
  }
];

const en = {
  memories:{"title":"Tamai Through the Years — Memories of the Past","eyebrow":"COMMUNITY PHOTOGRAPHIC MEMORIES","context":"Archival photographs shared by community members document flooding in Tamai, showing submerged homes, families travelling by boat, and everyday struggles during a major flood.","reconstructionLabel":"AI-assisted reconstruction","reconstructionNote":"This montage is an AI-assisted reconstruction, not an unaltered archival photograph. The historical context and date marking are supplied by the contributor.","markedYear":"1988 (marked on photograph; independently unverified)","yearScope":"The contributor reports this marking on one source photograph. It does not date all photographs in the collage.","originals":"Unmodified source photographs are retained privately, separately from this reconstruction.","originalsPending":"Unmodified source photographs have not been supplied for review.","permission":"Publication rights for the montage and source photographs confirmed by the project owner.","permissionPending":"Image display is awaiting publication permission.","view":"View the full montage"},
  sourceLinksLabel: "Sources",
  referencesTitle: "References",
  chronologyTitle: "Dated events and reports",
  title: "History of Tamai",
  subtitle: "A village remembered through records, stories and generations.",
  eyebrow: "OUR ROOTS, CAREFULLY REMEMBERED",
  lead: "A place for Tamai’s written records, spoken histories and shared memories — with room to ask questions, compare accounts and keep learning.",
  explore: "Explore the history",
  heroArtTitle: "Keeping our\npast in view.",
  heroArtLabel: "THE COMMUNITY ARCHIVE",
  heroArtCaption: "An illustrative archive study. Original records are yet to be added.",
  contents: "IN THIS CHAPTER",
  chapters: ["Reading our history", "Historical timeline", "The Liberation War", "Origin & settlement", "Institutions", "Voices of Tamai", "Sources & evidence"],
  introLabel: "HISTORY IS HELD IN MANY HANDS",
  introTitle: "Written in records.\nRemembered by people.",
  introLead: "Tamai’s history belongs in both the records that survive and the memories people carry.",
  introText: "Village histories are often kept by families, elders, institutions and community storytelling. This archive aims to bring those materials together, record where they came from, compare accounts and preserve them over time.",
  introNote: "The accounts below identify published sources. Oral traditions and future personal testimonies are kept distinct; publication does not resolve every historical uncertainty.",
  legendTitle: "How to read this archive",
  legendNote: "These labels describe the source or review state of an entry. They are not interchangeable, and a recollection is not automatically a verified historical fact.",
  statuses: {
    documented: { label: "Documented History", short: "Documented", description: "An account supported by identified records, with its sources and context reviewed." },
    oral: { label: "Oral History", short: "Oral", description: "A spoken account, preserved with the narrator’s context and permission. Its claims may still need corroboration." },
    memory: { label: "Community Memory", short: "Memory", description: "A shared or personal recollection, presented as remembered rather than independently verified." },
    review: { label: "Under Review", short: "Under Review", description: "A research question, incomplete account or material awaiting source checks and comparison." },
  },
  timelineLabel: "A HISTORY STILL TAKING SHAPE",
  timelineTitle: "Threads of the\nvillage story.",
  timelineText: "Dated events and reports, followed by overlapping themes in village history.",
  timelineNote: "The weaving account draws on local recollections reported by Prothom Alo. The settlement date remains unknown; figures belong to their reporting period.",
  timeline: {
    "settlement": {
      "title": "Origins and Identity",
      "text": "Tamai is a village in Bhangabari Union of Belkuchi Upazila, Sirajganj District, Bangladesh. It is located approximately 17 kilometres south of Sirajganj town.",
      "material": "Settlement date and name origin remain unverified."
    },
    "weaving": {
      "title": "A Village of Weavers",
      "text": "According to local historical accounts documented by Prothom Alo, weaving in Tamai began more than a century ago.\n\nEarlier generations of artisans produced lungis, sarees and gamchas using traditional handlooms. As demand and production methods changed, local producers increasingly concentrated on lungi manufacturing.\n\nOver time, mechanized power looms replaced many traditional handlooms, transforming the village into a major textile-production centre.\n\nThis transformation created opportunities for weavers, entrepreneurs, traders and workers, including people arriving from other districts.",
      "material": "Published local accounts; no exact founding year established."
    },
    "institutions": {
      "title": "The History of Tamai Bazar",
      "text": "Tamai Bazar has long served as an important commercial centre for the surrounding region.\n\nAccording to a report published by The Daily Ittefaq on 14 July 2013, the market was established during British colonial rule.\n\nAt the time of that report, it served approximately 35 villages across Belkuchi and Kamarkhand and was described as a principal marketplace for more than 50,000 people.\n\nThe market supported trade in yarn, dyes, textile products and everyday necessities. Its commercial activities were closely linked to Tamai's weaving industry.\n\nThe 2013 report also documented serious infrastructure problems, including damaged roads and flooding during rainfall, which affected local traders and customers.\n\nThese population and market figures describe conditions reported in 2013 and must not be presented as current statistics.",
      "material": "14 July 2013 — reporting date, not the market’s founding date."
    },
    "liberation": {
      "title": "Tamai During the Liberation War",
      "text": "On 21 August 1971, freedom fighters and Pakistani forces fought at Tamai Poshchimpara. The account records four deaths, including two freedom fighters, and four wounded freedom fighters. The dedicated section below preserves the names and wider account.",
      "material": "21 August 1971 — Tamai Poshchimpara battle."
    },
    "powerlooms": {
      "title": "From Handlooms to Power Looms",
      "text": "Tamai's weaving industry eventually developed into a substantial network of power-loom factories, textile producers and commercial traders.\n\nIn a published report, Prothom Alo described more than 10,000 power looms operating in the village and estimated that approximately 95% of households were connected to the industry in some way.\n\nThe report also described the employment of workers from other districts and the contribution of women involved in yarn preparation and related production activities.\n\nTamai-produced lungis have reached buyers beyond the village and are traded through national brands and commercial networks.\n\nThe loom and household figures are estimates from the reporting period, not independently verified current statistics.",
      "material": "Reporting-period estimates, not a verified current census."
    },
    "modern": {
      "title": "Challenges and Resilience",
      "text": "The COVID-19 pandemic severely disrupted Tamai's textile economy.\n\nAn August 2021 report by The Business Standard documented the closure of weaving factories, reduced sales, rising raw-material costs and mounting financial pressure on factory owners.\n\nWorkers faced unemployment or irregular wages, while some factory owners struggled to repay loans and maintain production.\n\nThese events demonstrate how closely the livelihoods of many Tamai families depend on weaving and the wider textile market.\n\nThe report describes conditions during the pandemic and does not establish the industry's present level of recovery.",
      "material": "August 2021 — pandemic reporting, not evidence of present recovery."
    }
  },
  warLabel: "REMEMBERING THE LIBERATION WAR",
  warTitle: "Tamai During the Liberation War",
  warText: "Tamai holds an important place in the local history of Bangladesh's Liberation War of 1971.\n\nHistorical accounts document that Tamai High School was among the places used for preliminary liberation-war training in Belkuchi.\n\nOn 20 August 1971, a group of 22 freedom fighters led by Iqbal Hossain arrived in Tamai and received assistance from local residents, including freedom fighter Khandakar Fazlul Haque Bhashani.\n\nOn 21 August 1971, Pakistani troops arrived by gunboat near the Eidgah field at Tamai Poshchimpara, beside the Hurashagar River.\n\nAn armed confrontation followed between the Pakistani forces and freedom fighters.\n\nThe battle resulted in four deaths, including two freedom fighters, and injuries to four freedom fighters.\n\nThe two fallen freedom fighters were:\n- Gaziar Rahman Gazi\n- Hasanuzzaman Lebu\n\nTwo civilians who were also killed were:\n- Abu Bakar Siddique\n- Sukhitannesa\n\nThe historical account records that the fallen freedom fighters were buried at Tamai Poshchimpara cemetery.\n\nOn 22 August, Pakistani troops returned to the village and carried out extensive looting and arson.\n\nA memorial was later constructed at the burial site of the two freedom fighters.\n\nThe account also describes an earlier attack on a passenger boat in the Hurashagar River in which nine people were killed, including Fatema Begum of Tamai Bazar and a Tamai resident named Siddique.",
  warNote: "These details are attributed to the historical accounts linked below. The burial-site memorial has not been independently identified as the website’s iconic arch landmark. The collection areas below still await original material.",
  warCollections: ["Eyewitness accounts", "Freedom fighter stories", "Old photographs", "Local sites", "Documents"],
  collectionPending: "Awaiting source material",
  originLabel: "A PLACE SHAPED OVER GENERATIONS",
  originTitle: "Origins and Identity",
  originText: "Tamai is a village in Bhangabari Union of Belkuchi Upazila, Sirajganj District, Bangladesh. It is located approximately 17 kilometres south of Sirajganj town.\n\nThe village is especially known for its textile industry, traditional weaving skills and production of lungis.\n\nFor generations, weaving has influenced local livelihoods and the development of Tamai's commercial identity.\n\nThe exact origin of the name \"Tamai\" and the date of the village's earliest settlement have not yet been established through verified historical records.",
  originThemes: ["Family settlement patterns", "Neighbourhoods & local areas", "Land, roads & waterways", "Changes in community life"],
  nameTitle: "Origin of the name Tamai",
  researchStatus: "Community research in progress",
  nameText: "The origin of the name has not been verified in this archive. Different local accounts can be collected, attributed and compared with available records before a historical interpretation is offered.",
  institutionsLabel: "PLACES THAT KEEP A RECORD",
  institutionsTitle: "Institutions through time.",
  institutionsText: "Registers, meeting notes, photographs and other institutional records can offer clues to how village life developed. Specific names and founding dates will be added when supported by sources.",
  institutions: ["Schools", "Madrasas", "Mosques", "Markets", "Social organizations", "Public & community facilities"],
  institutionLink: "Explore the institutions directory",
  institutionNote: "Verified institution records will be added through community contributions and source review.",
  voicesLabel: "THE LIVING ARCHIVE",
  voicesTitle: "Voices of Tamai",
  voicesText: "Elders and long-time residents can help preserve the texture of village life: what people did, how places changed and what families remember.",
  voicesTopics: ["Personal memories", "Family stories", "Old customs", "Changes in village life", "Textile memories", "1971 recollections", "Institution histories"],
  principleLabel: "OUR APPROACH TO ORAL HISTORY",
  principle: "A memory deserves to be heard.\nIts context deserves to be kept.",
  principleText: "Oral history has value in its own right. We will identify who is speaking, when an account was shared and what is remembered directly or passed down. A testimony will remain identified as testimony, even when it differs from a written record.",
  voicesNote: "No interview or personal quotation is presented here yet. Future accounts will be shared with permission.",
  sourcesLabel: "THE MATERIAL BEHIND THE STORY",
  sourcesTitle: "References and evidence.",
  sourcesText: "Published accounts used in this chapter are linked below, followed by the kinds of local material that can strengthen the archive.",
  sources: [
    { title: "Written records", description: "The record’s author, purpose and context, where known." },
    { title: "Old photographs", description: "Who shared the image, what it shows and when it may have been taken." },
    { title: "School documents", description: "Registers, reports and other material retained by schools or families." },
    { title: "Mosque & madrasa records", description: "Institutional documents with their origin and context identified." },
    { title: "Land or administrative documents", description: "Relevant records, with their source and historical context checked." },
    { title: "Newspaper clippings", description: "The publication, article and date preserved alongside the clipping." },
    { title: "Family collections", description: "Letters, papers and photographs with the family’s account of their origin." },
    { title: "Oral testimony", description: "The narrator, recording context and any limits of recollection." },
    { title: "Community photographs", description: "Contemporary images with captions, source details and permission." },
  ],
  sourceNote: "A source type is not a verification status. Written material can be incomplete, and oral accounts can offer valuable evidence. Entries will retain their provenance, review state and any unresolved differences.",
  sourceLegend: "ARCHIVE LABELS",
  contributeLabel: "HELP COMPLETE THE RECORD",
  contributeTitle: "What you have kept\nmay help us remember.",
  contributeText: "Old photographs, family papers and carefully recalled details can help build a fuller history. Corrections are welcome, and names and dates should come with sources that can be checked.",
  contributeItems: ["Old photographs", "Family documents", "Historical memories", "Institution records", "Corrections", "Names & dates with supporting sources"],
  contributeButton: "Help preserve Tamai’s history",
  contributeNote: "Sign in to save a draft or submit material for review. Include sources and permission to share.",
};

const bn: typeof en = {
  memories:{"title":"স্মৃতির পাতায় পুরোনো তামাই","eyebrow":"কমিউনিটির আলোকচিত্রের স্মৃতি","context":"স্থানীয়ভাবে সংরক্ষিত পুরোনো আলোকচিত্রে তামাই গ্রামের বন্যার স্মৃতি, পানিতে ডুবে থাকা ঘরবাড়ি, নৌকায় মানুষের যাতায়াত এবং দুর্যোগকালীন গ্রামীণ জীবনের চিত্র উঠে এসেছে।","reconstructionLabel":"এআই-সহায়তায় পুনর্গঠিত","reconstructionNote":"এই কোলাজটি এআই-সহায়তায় পুনর্গঠিত; এটি অপরিবর্তিত আর্কাইভ আলোকচিত্র নয়। ঐতিহাসিক প্রেক্ষাপট ও আলোকচিত্রের তারিখের তথ্য অবদানকারীর দেওয়া।","markedYear":"১৯৮৮ (আলোকচিত্রে লেখা; স্বাধীনভাবে যাচাই করা হয়নি)","yearScope":"অবদানকারী একটি মূল আলোকচিত্রে এই সাল লেখা থাকার কথা জানিয়েছেন। কোলাজের সব আলোকচিত্র এই সালের বলে দাবি করা হচ্ছে না।","originals":"মূল অপরিবর্তিত আলোকচিত্রগুলো এই পুনর্গঠন থেকে আলাদা করে ব্যক্তিগতভাবে সংরক্ষিত আছে।","originalsPending":"মূল অপরিবর্তিত আলোকচিত্রগুলো পর্যালোচনার জন্য সরবরাহ করা হয়নি।","permission":"প্রকল্পের মালিক কোলাজ ও মূল আলোকচিত্রের প্রকাশের অধিকার নিশ্চিত করেছেন।","permissionPending":"প্রকাশের অনুমতির অপেক্ষায় ছবি প্রদর্শন বন্ধ রাখা হয়েছে।","view":"সম্পূর্ণ কোলাজ দেখুন"},
  sourceLinksLabel: "তথ্যসূত্র",
  referencesTitle: "তথ্যসূত্র",
  chronologyTitle: "তারিখযুক্ত ঘটনা ও প্রতিবেদন",
  title: "তামাইয়ের ইতিহাস",
  subtitle: "নথি, স্মৃতি ও প্রজন্মের গল্পে সংরক্ষিত একটি গ্রামের ইতিহাস।",
  eyebrow: "যত্নে ফিরে দেখা আমাদের শিকড়",
  lead: "তামাইয়ের লিখিত নথি, মুখে বলা ইতিহাস ও সবার স্মৃতির একটি ঠিকানা—যেখানে প্রশ্ন করা, বিবরণ মেলানো ও আরও জানার সুযোগ থাকবে।",
  explore: "ইতিহাসের পথে দেখুন",
  heroArtTitle: "অতীতকে রাখি\nআমাদের কাছে।",
  heroArtLabel: "কমিউনিটি আর্কাইভ",
  heroArtCaption: "আর্কাইভের প্রতীকী চিত্র। মূল নথি এখনো যুক্ত করা হয়নি।",
  contents: "এই অধ্যায়ে",
  chapters: ["ইতিহাস পাঠের পরিচিতি", "ইতিহাসের রূপরেখা", "মুক্তিযুদ্ধ", "উৎপত্তি ও বসতি", "প্রতিষ্ঠান", "মানুষের স্মৃতি", "তথ্যসূত্র ও প্রমাণ"],
  introLabel: "অনেকের কাছে রাখা এক ইতিহাস",
  introTitle: "নথিতে লেখা।\nমানুষের মনে রাখা।",
  introLead: "টিকে থাকা নথি আর মানুষের বহন করা স্মৃতি—দুই জায়গাতেই তামাইয়ের ইতিহাসের ঠিকানা।",
  introText: "গ্রামের ইতিহাসের অনেকটাই থাকে পরিবার, প্রবীণ মানুষ, প্রতিষ্ঠান এবং মুখে মুখে বলা গল্পে। এই আর্কাইভের লক্ষ্য সেসব উপকরণ একত্র করা, উৎস লেখা, বিবরণ মিলিয়ে দেখা এবং সময়ের সঙ্গে সংরক্ষণ করা।",
  introNote: "নিচের বিবরণে প্রকাশিত তথ্যসূত্র উল্লেখ আছে। মৌখিক ঐতিহ্য ও ভবিষ্যতের ব্যক্তিগত সাক্ষ্য আলাদাভাবে চিহ্নিত থাকবে; প্রকাশিত বিবরণ সব ঐতিহাসিক অনিশ্চয়তা দূর করে না।",
  legendTitle: "এই আর্কাইভ যেভাবে পড়বেন",
  legendNote: "লেবেলগুলো কোনো বিবরণের উৎস বা যাচাইয়ের অবস্থা বোঝায়। এগুলো এক বিষয় নয়, আর কোনো স্মৃতি নিজে থেকেই যাচাইকৃত ঐতিহাসিক তথ্য হয়ে যায় না।",
  statuses: {
    documented: { label: "নথিভিত্তিক ইতিহাস", short: "নথিভিত্তিক", description: "চিহ্নিত নথির সমর্থন রয়েছে এবং উৎস ও প্রেক্ষাপট পর্যালোচনা করা হয়েছে—এমন বিবরণ।" },
    oral: { label: "মৌখিক ইতিহাস", short: "মৌখিক", description: "বক্তার প্রেক্ষাপট ও অনুমতিসহ সংরক্ষিত মুখে বলা বিবরণ। এর দাবিগুলোর জন্য আরও সমর্থন প্রয়োজন হতে পারে।" },
    memory: { label: "কমিউনিটির স্মৃতি", short: "স্মৃতি", description: "ব্যক্তিগত বা সবার মনে থাকা কথা, যা স্বাধীনভাবে যাচাইকৃত তথ্যের বদলে স্মৃতি হিসেবেই উপস্থাপিত।" },
    review: { label: "যাচাইাধীন", short: "যাচাইাধীন", description: "গবেষণার প্রশ্ন, অসম্পূর্ণ বিবরণ অথবা উৎস যাচাই ও তুলনার অপেক্ষায় থাকা উপকরণ।" },
  },
  timelineLabel: "যে ইতিহাস এখনো গড়ে উঠছে",
  timelineTitle: "গ্রামের গল্পের\nনানা সূত্র।",
  timelineText: "তারিখযুক্ত ঘটনা ও প্রতিবেদন, এরপর গ্রামের ইতিহাসের পরস্পর সম্পর্কিত বিষয়।",
  timelineNote: "তাঁতশিল্পের ইতিহাসে প্রথম আলোতে প্রকাশিত স্থানীয় বিবরণ ব্যবহার করা হয়েছে। প্রথম বসতির সময় অজানা; পরিসংখ্যানগুলো সংশ্লিষ্ট প্রতিবেদনের সময়ের।",
  timeline: {
    "settlement": {
      "title": "পরিচয় ও উৎপত্তি",
      "text": "তামাই বাংলাদেশের সিরাজগঞ্জ জেলার বেলকুচি উপজেলার ভাঙ্গাবাড়ী ইউনিয়নের একটি ঐতিহ্যবাহী গ্রাম। সিরাজগঞ্জ শহর থেকে প্রায় ১৭ কিলোমিটার দক্ষিণে গ্রামটির অবস্থান।",
      "material": "প্রথম বসতির সময় ও নামের উৎপত্তি এখনো যাচাই করা যায়নি।"
    },
    "weaving": {
      "title": "তাঁতিদের গ্রাম তামাই",
      "text": "প্রথম আলোতে প্রকাশিত স্থানীয় ইতিহাসভিত্তিক বিবরণ অনুযায়ী, তামাই গ্রামে তাঁতশিল্পের সূচনা হয়েছিল এক শতাব্দীরও বেশি আগে।\n\nপ্রথমদিকে এখানকার কারিগররা হস্তচালিত তাঁতে লুঙ্গি, শাড়ি ও গামছা তৈরি করতেন। সময়ের পরিবর্তনে উৎপাদনব্যবস্থা ও বাজারের চাহিদার সঙ্গে তাল মিলিয়ে তাঁতিরা ধীরে ধীরে লুঙ্গি উৎপাদনে বেশি মনোযোগী হন।\n\nপরবর্তীকালে হস্তচালিত তাঁতের জায়গায় যন্ত্রচালিত পাওয়ার লুমের ব্যবহার বৃদ্ধি পায়। এর ফলে তামাই একটি গুরুত্বপূর্ণ বস্ত্র উৎপাদনকেন্দ্রে পরিণত হয়।\n\nএই শিল্পের মাধ্যমে স্থানীয় তাঁতি, উদ্যোক্তা, ব্যবসায়ী ও শ্রমিকদের পাশাপাশি অন্যান্য জেলা থেকে আসা মানুষেরও কর্মসংস্থানের সুযোগ সৃষ্টি হয়েছে।",
      "material": "প্রকাশিত স্থানীয় বিবরণ; সূচনার নির্দিষ্ট সাল প্রতিষ্ঠিত নয়।"
    },
    "institutions": {
      "title": "তামাই বাজারের ইতিহাস",
      "text": "তামাই বাজার দীর্ঘদিন ধরে তামাই ও আশপাশের এলাকার একটি গুরুত্বপূর্ণ বাণিজ্যিক কেন্দ্র হিসেবে পরিচিত।\n\n২০১৩ সালের ১৪ জুলাই দৈনিক ইত্তেফাকে প্রকাশিত একটি প্রতিবেদন অনুযায়ী, ঐতিহ্যবাহী তামাই বাজার ব্রিটিশ শাসনামলে প্রতিষ্ঠিত হয়।\n\nপ্রতিবেদনটির সময়ে বাজারটি বেলকুচি ও কামারখন্দ উপজেলার প্রায় ৩৫টি গ্রামের ৫০ হাজারের বেশি মানুষের অন্যতম প্রধান বাণিজ্যকেন্দ্র হিসেবে ব্যবহৃত হতো।\n\nএখানে রং, সুতা, তাঁতপণ্য এবং নিত্যপ্রয়োজনীয় সামগ্রীর কেনাবেচা হতো। তামাইয়ের তাঁতশিল্পের বিকাশের সঙ্গে বাজারটির বাণিজ্যিক গুরুত্ব ঘনিষ্ঠভাবে জড়িত।\n\nওই প্রতিবেদনে বাজারের জরাজীর্ণ অবকাঠামো, ক্ষতিগ্রস্ত রাস্তা এবং বৃষ্টির সময় জলাবদ্ধতার সমস্যার কথাও উল্লেখ করা হয়।\n\nউল্লেখিত জনসংখ্যা ও বাজারসংক্রান্ত তথ্য ২০১৩ সালের প্রতিবেদনভিত্তিক; এগুলো বর্তমান সময়ের পরিসংখ্যান নয়।",
      "material": "১৪ জুলাই ২০১৩ — প্রতিবেদনের তারিখ, বাজার প্রতিষ্ঠার নয়।"
    },
    "liberation": {
      "title": "মুক্তিযুদ্ধে তামাই",
      "text": "১৯৭১ সালের ২১ আগস্ট তামাই পশ্চিমপাড়ায় মুক্তিযোদ্ধা ও পাকিস্তানি বাহিনীর যুদ্ধ হয়। বিবরণে দুজন মুক্তিযোদ্ধাসহ চারজন নিহত ও চারজন মুক্তিযোদ্ধা আহত হওয়ার কথা রয়েছে। নিচের বিশেষ অংশে নামসহ বিস্তারিত বিবরণ সংরক্ষিত আছে।",
      "material": "২১ আগস্ট ১৯৭১ — তামাই পশ্চিমপাড়া যুদ্ধ।"
    },
    "powerlooms": {
      "title": "হস্তচালিত তাঁত থেকে পাওয়ার লুম",
      "text": "সময়ের সঙ্গে তামাইয়ের তাঁতশিল্প একটি বৃহৎ পাওয়ার লুমভিত্তিক উৎপাদন ও বাণিজ্যিক ব্যবস্থায় বিকশিত হয়েছে।\n\nপ্রথম আলোর একটি প্রতিবেদনে তামাই গ্রামে ১০ হাজারের বেশি যন্ত্রচালিত তাঁত থাকার কথা উল্লেখ করা হয়। একই প্রতিবেদনে গ্রামের প্রায় ৯৫ শতাংশ পরিবারের মানুষ কোনো না কোনোভাবে তাঁতশিল্পের সঙ্গে যুক্ত বলে জানানো হয়।\n\nএই শিল্পে অন্যান্য জেলা থেকে আগত শ্রমিকদের পাশাপাশি সুতা প্রস্তুত ও সংশ্লিষ্ট কাজে নারীদের অংশগ্রহণের কথাও প্রতিবেদনে উঠে এসেছে।\n\nতামাইয়ে উৎপাদিত লুঙ্গি বিভিন্ন বাণিজ্যিক প্রতিষ্ঠান ও ব্র্যান্ডের মাধ্যমে দেশের বিভিন্ন বাজারে পৌঁছেছে।\n\nতাঁতের সংখ্যা ও পরিবারের অংশগ্রহণসংক্রান্ত তথ্যগুলো প্রতিবেদন প্রকাশের সময়ের হিসাব; বর্তমান সময়ের যাচাইকৃত পরিসংখ্যান নয়।",
      "material": "প্রতিবেদনের সময়ের হিসাব, বর্তমান সময়ের যাচাইকৃত গণনা নয়।"
    },
    "modern": {
      "title": "সংকট ও ঘুরে দাঁড়ানোর গল্প",
      "text": "কোভিড-১৯ মহামারির সময় তামাইয়ের তাঁতশিল্প বড় ধরনের সংকটের মুখোমুখি হয়।\n\n২০২১ সালের আগস্টে দ্য বিজনেস স্ট্যান্ডার্ডে প্রকাশিত এক প্রতিবেদনে তাঁত কারখানা বন্ধ হয়ে যাওয়া, বিক্রি কমে যাওয়া, কাঁচামালের মূল্যবৃদ্ধি এবং কারখানার মালিকদের আর্থিক চাপের বিষয়গুলো তুলে ধরা হয়।\n\nঅনেক শ্রমিক কর্মহীন হয়ে পড়েন অথবা নিয়মিত মজুরি পাননি। অন্যদিকে কিছু কারখানার মালিক ঋণ পরিশোধ ও উৎপাদন চালু রাখতে সমস্যায় পড়েন।\n\nএই সংকট দেখিয়ে দেয়, তামাইয়ের বহু পরিবারের জীবন-জীবিকা তাঁতশিল্প ও বস্ত্রবাজারের সঙ্গে কতটা গভীরভাবে জড়িত।\n\nপ্রতিবেদনটি মহামারিকালীন পরিস্থিতির বিবরণ; বর্তমান শিল্প পরিস্থিতি বা পুনরুদ্ধারের মাত্রা এর মাধ্যমে নিশ্চিত করা যায় না।",
      "material": "আগস্ট ২০২১ — মহামারিকালীন প্রতিবেদন, বর্তমান পুনরুদ্ধারের প্রমাণ নয়।"
    }
  },
  warLabel: "মুক্তিযুদ্ধের স্মরণে",
  warTitle: "মুক্তিযুদ্ধে তামাই",
  warText: "বাংলাদেশের মহান মুক্তিযুদ্ধের স্থানীয় ইতিহাসে তামাই গ্রামের গুরুত্বপূর্ণ স্থান রয়েছে।\n\nমুক্তিযুদ্ধবিষয়ক ঐতিহাসিক বিবরণে উল্লেখ রয়েছে যে, বেলকুচি অঞ্চলে মুক্তিযুদ্ধের প্রাথমিক প্রশিক্ষণের স্থানগুলোর মধ্যে তামাই উচ্চ বিদ্যালয়ও ছিল।\n\n১৯৭১ সালের ২০ আগস্ট ইকবাল হোসেনের নেতৃত্বে ২২ জন মুক্তিযোদ্ধার একটি দল তামাই গ্রামে আসেন। স্থানীয় মুক্তিযোদ্ধা খন্দকার ফজলুল হক ভাষানীসহ গ্রামের কয়েকজন বাসিন্দা তাঁদের সহযোগিতা করেন।\n\n২১ আগস্ট তামাই পশ্চিমপাড়ায় হুড়াসাগর নদীর তীরে ঈদগাহ মাঠের কাছে পাকিস্তানি সেনারা গানবোটযোগে আসে।\n\nএ সময় মুক্তিযোদ্ধাদের সঙ্গে পাকিস্তানি বাহিনীর সম্মুখযুদ্ধ সংঘটিত হয়।\n\nএই যুদ্ধে দুজন মুক্তিযোদ্ধাসহ মোট চারজন শহীদ হন এবং চারজন মুক্তিযোদ্ধা আহত হন।\n\nশহীদ দুই মুক্তিযোদ্ধা:\n- গাজিয়ার রহমান গাজী\n- হাসানুজ্জামান লেবু\n\nনিহত দুই বেসামরিক ব্যক্তি:\n- আবু বকর সিদ্দিক\n- সুখিতন্নেছা\n\nঐতিহাসিক বিবরণ অনুযায়ী, শহীদ দুই মুক্তিযোদ্ধাকে তামাই পশ্চিমপাড়া কবরস্থানে দাফন করা হয়।\n\n২২ আগস্ট পাকিস্তানি সেনারা আবার গ্রামে প্রবেশ করে ব্যাপক লুটপাট ও অগ্নিসংযোগ চালায়।\n\nপরবর্তীকালে শহীদ দুই মুক্তিযোদ্ধার সমাধিস্থলে একটি স্মৃতিসৌধ নির্মাণ করা হয়।\n\nএকই ঐতিহাসিক সূত্রে হুড়াসাগর নদীতে একটি যাত্রীবাহী নৌকায় গুলিবর্ষণের ঘটনাও বর্ণিত হয়েছে। এতে তামাই বাজারের ফাতেমা বেগম এবং তামাইয়ের বাসিন্দা সিদ্দিকসহ নয়জন নিহত হন।",
  warNote: "এই বিবরণ নিচের ঐতিহাসিক সূত্রের ভিত্তিতে উপস্থাপিত। সমাধিস্থলের স্মৃতিসৌধকে ওয়েবসাইটের পরিচিত খিলান স্থাপত্য হিসেবে আলাদাভাবে শনাক্ত করা হয়নি। নিচের সংগ্রহের বিষয়গুলোতে এখনো মূল উপকরণের অপেক্ষা রয়েছে।",
  warCollections: ["প্রত্যক্ষদর্শীর বিবরণ", "মুক্তিযোদ্ধাদের গল্প", "পুরোনো ছবি", "স্থানীয় স্মৃতিবিজড়িত স্থান", "নথিপত্র"],
  collectionPending: "উৎসসহ উপকরণের অপেক্ষায়",
  originLabel: "প্রজন্মের হাতে গড়া একটি জনপদ",
  originTitle: "পরিচয় ও উৎপত্তি",
  originText: "তামাই বাংলাদেশের সিরাজগঞ্জ জেলার বেলকুচি উপজেলার ভাঙ্গাবাড়ী ইউনিয়নের একটি ঐতিহ্যবাহী গ্রাম। সিরাজগঞ্জ শহর থেকে প্রায় ১৭ কিলোমিটার দক্ষিণে গ্রামটির অবস্থান।\n\nতামাই বিশেষভাবে পরিচিত তার তাঁতশিল্প, দক্ষ তাঁতশ্রমিক এবং উন্নত মানের লুঙ্গি উৎপাদনের জন্য।\n\nপ্রজন্মের পর প্রজন্ম ধরে তাঁতশিল্প এখানকার মানুষের জীবিকা, অর্থনীতি ও বাণিজ্যিক পরিচয় গঠনে গুরুত্বপূর্ণ ভূমিকা পালন করেছে।\n\nতবে 'তামাই' নামের সঠিক উৎপত্তি এবং গ্রামটিতে প্রথম বসতি স্থাপনের সময় সম্পর্কে এখনো নির্ভরযোগ্য ঐতিহাসিক তথ্য নিশ্চিত করা যায়নি।",
  originThemes: ["পারিবারিক বসতির ধারা", "পাড়া-মহল্লা ও স্থানীয় এলাকা", "জমি, সড়ক ও জলপথ", "সামাজিক জীবনের পরিবর্তন"],
  nameTitle: "তামাই নামের উৎপত্তি",
  researchStatus: "কমিউনিটির গবেষণা চলছে",
  nameText: "এই আর্কাইভে নামের উৎপত্তি এখনো যাচাই করা হয়নি। ঐতিহাসিক ব্যাখ্যা দেওয়ার আগে ভিন্ন স্থানীয় বিবরণ সংগ্রহ, বক্তা বা উৎস উল্লেখ এবং প্রাপ্ত নথির সঙ্গে তুলনা করা যেতে পারে।",
  institutionsLabel: "যে স্থানগুলো নথি ধরে রাখে",
  institutionsTitle: "সময়ের পথে প্রতিষ্ঠান।",
  institutionsText: "নিবন্ধনখাতা, সভার বিবরণ, ছবি ও প্রতিষ্ঠানের অন্যান্য নথি গ্রামের বিকাশের সূত্র দিতে পারে। তথ্যসূত্রের সমর্থন পাওয়া গেলে নির্দিষ্ট নাম ও প্রতিষ্ঠার সাল যুক্ত হবে।",
  institutions: ["বিদ্যালয়", "মাদ্রাসা", "মসজিদ", "বাজার", "সামাজিক সংগঠন", "জনসাধারণের ও কমিউনিটির সুবিধাকেন্দ্র"],
  institutionLink: "প্রতিষ্ঠানের তালিকা দেখুন",
  institutionNote: "সবার অবদান ও উৎস পর্যালোচনার মাধ্যমে যাচাইকৃত প্রতিষ্ঠানের বিবরণ যুক্ত হবে।",
  voicesLabel: "মানুষের কণ্ঠে জীবন্ত আর্কাইভ",
  voicesTitle: "তামাইয়ের মানুষের স্মৃতি",
  voicesText: "প্রবীণ ও দীর্ঘদিনের বাসিন্দারা গ্রামের জীবনের নানা দিক সংরক্ষণে সাহায্য করতে পারেন: মানুষ কী করত, জায়গাগুলো কীভাবে বদলেছে, আর পরিবারের মনে কী রয়ে গেছে।",
  voicesTopics: ["ব্যক্তিগত স্মৃতি", "পারিবারিক গল্প", "পুরোনো রীতিনীতি", "গ্রামীণ জীবনের পরিবর্তন", "তাঁতশিল্পের স্মৃতি", "১৯৭১-এর স্মৃতিচারণ", "প্রতিষ্ঠানের ইতিহাস"],
  principleLabel: "মৌখিক ইতিহাস সংরক্ষণে আমাদের ভাবনা",
  principle: "স্মৃতি শোনার যোগ্য।\nতার প্রেক্ষাপটও রাখার যোগ্য।",
  principleText: "মৌখিক ইতিহাসের নিজস্ব মূল্য রয়েছে। কে বলছেন, কখন বলেছেন এবং কোনটি নিজের স্মৃতি আর কোনটি অন্যের কাছে শোনা—তা উল্লেখ করা হবে। লিখিত নথির সঙ্গে অমিল থাকলেও সাক্ষ্যকে সাক্ষ্য হিসেবেই চিহ্নিত রাখা হবে।",
  voicesNote: "এখানে এখনো কোনো সাক্ষাৎকার বা ব্যক্তিগত উদ্ধৃতি দেওয়া হয়নি। ভবিষ্যতের বিবরণ অনুমতি নিয়ে প্রকাশ করা হবে।",
  sourcesLabel: "গল্পের পেছনের উপকরণ",
  sourcesTitle: "তথ্যসূত্র ও প্রমাণ।",
  sourcesText: "এই অধ্যায়ে ব্যবহৃত প্রকাশিত বিবরণের সংযোগ নিচে রয়েছে। এরপর আর্কাইভ সমৃদ্ধ করতে পারে এমন স্থানীয় উপকরণের ধরন উল্লেখ করা হয়েছে।",
  sources: [
    { title: "লিখিত নথি", description: "জানা থাকলে নথির লেখক, উদ্দেশ্য ও প্রেক্ষাপট।" },
    { title: "পুরোনো ছবি", description: "কে ছবিটি দিয়েছেন, কী দেখা যাচ্ছে এবং কখন তোলা হয়ে থাকতে পারে।" },
    { title: "বিদ্যালয়ের নথি", description: "বিদ্যালয় বা পরিবারের কাছে রাখা নিবন্ধনখাতা, প্রতিবেদন ও অন্যান্য উপকরণ।" },
    { title: "মসজিদ ও মাদ্রাসার নথি", description: "উৎস ও প্রেক্ষাপট চিহ্নিত করে রাখা প্রাতিষ্ঠানিক দলিল।" },
    { title: "জমি বা প্রশাসনিক নথি", description: "উৎস ও ঐতিহাসিক প্রেক্ষাপট যাচাই করা প্রাসঙ্গিক নথি।" },
    { title: "সংবাদপত্রের কাটিং", description: "কাটিংয়ের সঙ্গে পত্রিকার নাম, প্রতিবেদন ও তারিখ সংরক্ষণ।" },
    { title: "পারিবারিক সংগ্রহ", description: "চিঠি, কাগজপত্র ও ছবি—সেগুলোর উৎস সম্পর্কে পরিবারের বিবরণসহ।" },
    { title: "মৌখিক সাক্ষ্য", description: "বক্তার পরিচয়, ধারণের প্রেক্ষাপট এবং স্মৃতির সীমাবদ্ধতা।" },
    { title: "কমিউনিটির ছবি", description: "বিবরণ, উৎসের তথ্য ও অনুমতিসহ সমকালীন ছবি।" },
  ],
  sourceNote: "উৎসের ধরন আর যাচাইয়ের অবস্থা এক নয়। লিখিত উপকরণ অসম্পূর্ণ হতে পারে, আবার মৌখিক বিবরণেও মূল্যবান প্রমাণ মিলতে পারে। প্রতিটি বিবরণে উৎস, যাচাইয়ের অবস্থা ও অমীমাংসিত অমিল রাখা হবে।",
  sourceLegend: "আর্কাইভের লেবেল",
  contributeLabel: "ইতিহাসের বিবরণ পূর্ণ করতে সাহায্য করুন",
  contributeTitle: "আপনার রাখা উপকরণ\nআমাদের মনে রাখতে সাহায্য করতে পারে।",
  contributeText: "পুরোনো ছবি, পারিবারিক কাগজপত্র ও যত্নে মনে রাখা তথ্য আরও পূর্ণ ইতিহাস গড়তে সাহায্য করবে। সংশোধন স্বাগত; নাম ও তারিখের সঙ্গে যাচাই করা যায় এমন উৎস থাকা দরকার।",
  contributeItems: ["পুরোনো ছবি", "পারিবারিক নথি", "ঐতিহাসিক স্মৃতি", "প্রতিষ্ঠানের নথি", "সংশোধন", "সমর্থনকারী উৎসসহ নাম ও তারিখ"],
  contributeButton: "তামাইয়ের ইতিহাস সংরক্ষণে আপনার তথ্য দিন",
  contributeNote: "সাইন ইন করে খসড়া সংরক্ষণ বা পর্যালোচনার জন্য তথ্য জমা দিন। উৎস ও প্রকাশের অনুমতি যুক্ত করুন।",
};
export const historyTranslations = { en, bn } satisfies Record<Locale, typeof en>;

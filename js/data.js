// Gallery, Reunion, Teacher Tribute, and Memory Wall Data for Mashithandu
// GMHHS Punkunnam 1991 SSLC Batch (Class 10)
// Backed by 597 curated, visually verified distinct moments in window.MEDIA_MANIFEST (2017–2024 Reunions)

const REUNIONS_DATA = [
  {
    id: "r1",
    edition: 1,
    year: 2017,
    title_ml: "ആദ്യ സംഗമം: മഷിത്തണ്ട് 2017",
    title_en: "1st Reunion: Mashithandu 2017",
    theme: "26 വർഷങ്ങൾക്ക് ശേഷം പ്രിയ ഗുരുനാഥന്മാർക്കൊപ്പമുള്ള ആദ്യ മഹാസംഗമം",
    venue_ml: "ജി.എം.എച്ച്.എസ്.എസ് പൂങ്കുന്നം, തൃശ്ശൂർ",
    venue_en: "GMHHS Punkunnam, Thrissur",
    date: "23 July 2017",
    attendees: "1991 SSLC Batch & Teachers",
    highlights: "ഗുരുവന്ദനം, പൊന്നാടയണിയിക്കൽ, ചരിത്രപ്രസിദ്ധമായ ഗ്രൂപ്പ് ഫോട്ടോ, ഓണസദ്യ, കലാപരിപാടികൾ",
    count: 103,
    coverKey: "2017/group-july-2017.webp"
  },
  {
    id: "r2",
    edition: 2,
    year: 2017,
    title_ml: "ഓണസംഗമം: തുമ്പപ്പൂവ് 2017",
    title_en: "Onam Reunion: Thumpappoovu 2017",
    theme: "കുടുംബാംഗങ്ങളും കുട്ടികളും ഒന്നിച്ച 2017 ഓണാഘോഷം",
    venue_ml: "ജി.എം.എച്ച്.എസ്.എസ് പൂങ്കുന്നം, തൃശ്ശൂർ",
    venue_en: "GMHHS Punkunnam, Thrissur",
    date: "24 September 2017",
    attendees: "1991 SSLC Batch & Families",
    highlights: "അത്തപ്പൂക്കളം, ചെണ്ടമേളം, ഓണക്കളികൾ, ഓട്ടമത്സരം, വാഴയിലയിലെ ഓണസദ്യ, സമ്മാനദാനം",
    count: 75,
    coverKey: "2017/sep-img-9571.webp"
  },
  {
    id: "r8",
    edition: 8,
    year: 2024,
    title_ml: "8-ാം ഓണസംഗമം: ചിങ്ങനിലാവ് 2024",
    title_en: "8th Onam Reunion: Chinganilavu 2024",
    theme: "ചിങ്ങനിലാവിന്റെ കുളിരിൽ പൂങ്കുന്നം 1991 ബാച്ചിന്റെ സ്നേഹസംഗമം",
    venue_ml: "ജി.എം.എച്ച്.എസ്.എസ് പൂങ്കുന്നം, തൃശ്ശൂർ",
    venue_en: "GMHHS Punkunnam, Thrissur",
    date: "22 September 2024",
    attendees: "1991 SSLC Batch & Family",
    highlights: "ചിങ്ങനിലാവ് 2024 ഗ്രൂപ്പ് ഫോട്ടോ, ഓണസദ്യ, കലാപരിപാടികൾ, പഴയ സ്കൂൾ മുറ്റത്തെ ഒത്തുചേരൽ",
    count: 323,
    coverKey: "2024/1b1a9036.webp"
  },
  {
    id: "r7",
    edition: 7,
    year: 2023,
    title_ml: "7-ാം ഓണസംഗമം: മ്മടെ ഓണം 2023",
    title_en: "7th Onam Reunion: Mmade Onam 2023",
    theme: "മാതൃവിദ്യാലയത്തിന്റെ മുറ്റത്ത് മ്മടെ സ്വന്തം ഓണാഘോഷം",
    venue_ml: "ജി.എം.എച്ച്.എസ്.എസ് പൂങ്കുന്നം, തൃശ്ശൂർ",
    venue_en: "GMHHS Punkunnam, Thrissur",
    date: "10 September 2023",
    attendees: "1991 SSLC Batch & Teachers",
    highlights: "ഗുരുവന്ദനം, നിലവിളക്ക് തെളിയിക്കൽ, മ്മടെ ഓണം 2023 മെഗാ ഗ്രൂപ്പ് ഫോട്ടോ, ഓണസദ്യ",
    count: 96,
    coverKey: "2023/mg-0552.webp"
  }
];

const TEACHERS_DATA = [
  {
    id: "t1",
    name_ml: "ഗുരുവന്ദനം — ദീപം തെളിയിക്കൽ",
    name_en: "Guru Vandhanam — Ceremonial Lamp Lighting",
    role_ml: "മ്മടെ ഓണം 2023 • വേദി ഉദ്ഘാടനം",
    role_en: "Mmade Onam 2023 • Stage Inauguration",
    quote_ml: "അക്ഷരവെളിച്ചം പകർന്ന പ്രിയ ഗുരുനാഥന്മാർക്കൊപ്പം പൂങ്കുന്നം സ്കൂൾ വേദിയിൽ ദീപം തെളിയിച്ച ധന്യനിമിഷം.",
    imageKey: "2023/mg-0423.webp"
  },
  {
    id: "t2",
    name_ml: "അധ്യാപകർക്ക് സ്മരണിക സമർപ്പണം",
    name_en: "Honoring Teachers with Souvenir",
    role_ml: "മ്മടെ ഓണം 2023 • ആദരവ് സമ്മേളനം",
    role_en: "Mmade Onam 2023 • Felicitation Ceremony",
    quote_ml: "വർഷങ്ങൾക്കിപ്പുറവും അധ്യാപകരുടെ അനുഗ്രഹവും സ്നേഹവും ഏറ്റുവാങ്ങി മഷിത്തണ്ട് സ്മരണികയുമായി 1991 ബാച്ച്.",
    imageKey: "2023/mg-0463.webp"
  },
  {
    id: "t3",
    name_ml: "ഗുരുനാഥന്മാർക്കൊപ്പം സ്നേഹസംഗമം",
    name_en: "Batchmates & Teachers Official Gathering",
    role_ml: "മ്മടെ ഓണം 2023 • ജി.എം.എച്ച്.എസ്.എസ് പൂങ്കുന്നം",
    role_en: "Mmade Onam 2023 • GMHHS Punkunnam",
    quote_ml: "പഠിപ്പിച്ച പാഠങ്ങൾക്കപ്പുറം ജീവിതമൂല്യങ്ങൾ പകർന്നുനൽകിയ പ്രിയ അധ്യാപകരോടൊപ്പമുള്ള ഓർമ്മച്ചിത്രം.",
    imageKey: "2023/mg-0552.webp"
  }
];

const REUNION_TITLE_MAP = REUNIONS_DATA.reduce((acc, r) => {
  acc[r.id] = r.title_ml;
  return acc;
}, {});

const GALLERY_DATA = (window.MEDIA_MANIFEST || []).map(item => ({
  ...item,
  reunion_name_ml: item.reunion_name_ml || REUNION_TITLE_MAP[item.reunion] || "ഓണസംഗമം"
}));

// Preloaded nostalgic anonymous memories
const INITIAL_MEMORIES = [
  {
    id: "m1",
    author_ml: "Anonymous",
    author_en: "Anonymous",
    role: "1991 Batch",
    avatar: "slate",
    date: "07 Sep 2025",
    note_ml: "34 വർഷങ്ങൾക്ക് മുൻപ് മാർച്ച് മാസത്തിൽ സ്കൂൾ വിട്ടിറങ്ങുമ്പോൾ കരഞ്ഞത് ഓർമ്മയുണ്ട്. പക്ഷേ 2017 മുതൽ നടന്ന ഈ ഓണാഘോഷ സംഗമങ്ങൾ തന്ന ആശ്വാസം വാക്കുകൾക്ക് അതീതമാണ്. നന്ദി മഷിത്തണ്ട് കൂട്ടുകാരെ!",
    likes: 34
  },
  {
    id: "m2",
    author_ml: "Anonymous",
    author_en: "Anonymous",
    role: "10-B",
    avatar: "inkpot",
    date: "11 Nov 2024",
    note_ml: "മലയാളം ക്ലാസ്സിലെ 'കവിത ചൊല്ലൽ' ഇന്നും മനസ്സിലുണ്ട്. പൂങ്കുന്നം റെയിൽവേ ഗേറ്റിൽ കാത്തുനിന്ന ആ കാലത്തേക്ക് ഒരു നിമിഷം തിരിച്ചുപോയതുപോലെ തോന്നുന്നു.",
    likes: 29
  },
  {
    id: "m3",
    author_ml: "Anonymous",
    author_en: "Anonymous",
    role: "Last Bench",
    avatar: "cycle",
    date: "12 Nov 2024",
    note_ml: "പി.ടി വിസിലടിയും ഗ്രൗണ്ടിലെ പൊടിപടലങ്ങളും! കണക്ക് പീരിയഡിൽ പുറത്തു നിൽക്കാൻ പറഞ്ഞ അധ്യാപകരോട് ഇപ്പോൾ ഒരുപാട് സ്നേഹം മാത്രം തോന്നുന്നു.",
    likes: 41
  },
  {
    id: "m4",
    author_ml: "Anonymous",
    author_en: "Anonymous",
    role: "10-A",
    avatar: "bell",
    date: "12 Nov 2024",
    note_ml: "മഷിത്തണ്ട് വെച്ച് സ്ലേറ്റ് മായ്ക്കുമ്പോൾ കിട്ടുന്ന ആ ഒരു പ്രത്യേക മണം... ആ ശുദ്ധി നമ്മുടെ സൗഹൃദത്തിലും ഇന്നും മായാതെ നിലനിൽക്കുന്നു.",
    likes: 38
  }
];

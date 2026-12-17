/**
 * Canon-Aware Haki & World Power Systems Encyclopedia.
 *
 * All six Haki stages ("observation", "advanced_observation", "armament",
 * "advanced_armament", "conquerors", "advanced_conquerors") and major fighting styles
 * ("rokushiki", "fishman_karate") map directly to backend unlockable powers & AI abilities.
 */

export const HAKI_ENCYCLOPEDIA = [
  {
    id: "observation",
    name: "Kenbunshoku Haki (Observation Haki)",
    japaneseName: "見聞色の覇気",
    tier: "Foundational",
    implemented: true,
    description:
      "A keen sixth sense that attunes the user to the presence, emotional intent, strength, and immediate movements of others around them.",
    basicApplications: [
      "Presence Detection: Sense living beings even through stone walls or blindfolded.",
      "Intent & Emotion Reading: Anticipate incoming strikes and emotional state before impact.",
    ],
    advancedApplications: [
      "Voice Sensing: Hear faint distress calls across wide battlefields (e.g., Skypiea Mantra, Koby at Marineford).",
    ],
    knownUsers: ["Monkey D. Luffy", "Sanji", "Usopp", "Issho (Fujitora)", "Koby", "Enel"],
    distinction:
      "Reads real-time intent and spatial presence in the present instant without yet peering seconds ahead.",
  },
  {
    id: "advanced_observation",
    name: "Advanced Observation: Future Sight",
    japaneseName: "見聞色の覇気（未来予知）",
    tier: "Advanced",
    implemented: true,
    description:
      "Refined Observation Haki trained to the extreme until the user literally sees and hears events several seconds before they occur.",
    basicApplications: [
      "Instant Reactive Dodging: Combine with Devil Fruit morphing or footwork to slip around blows.",
    ],
    advancedApplications: [
      "Multi-Second Precognition: Observe exact spoken words and attacks ahead of time.",
      "Counter-Ambushes: Intercept high-speed opponents like Shanks countering Eustass Kid.",
    ],
    knownUsers: ["Charlotte Katakuri", "Monkey D. Luffy", "Shanks", "Kaidou"],
    distinction:
      "Demands absolute mental calm—losing composure disrupts Future Sight, and users of Observation Killing can mask their intent.",
  },
  {
    id: "armament",
    name: "Busoshoku Haki (Armament Haki)",
    japaneseName: "武装色の覇気",
    tier: "Foundational",
    implemented: true,
    description:
      "Projects spiritual willpower as invisible or blackened metallic armor around limbs and weapons, enabling the user to bypass Logia intangibility.",
    basicApplications: [
      "Invisible Coating: Strike the true physical body of Logia and Paramecia Devil Fruit users.",
      "Hardening (Koka): Compress Haki into pitch-black, shock-absorbing metallic armor.",
    ],
    advancedApplications: [
      "Black Blade Forging: Continuous Haki infusion over decades can turn supreme blades permanently black.",
    ],
    knownUsers: ["Monkey D. Luffy", "Roronoa Zoro", "Dracule Mihawk", "Smoker", "Tashigi", "Jinbe"],
    distinction:
      "Focuses on reinforcing outer surfaces and striking true Devil Fruit bodies rather than projecting force internally.",
  },
  {
    id: "advanced_armament",
    name: "Advanced Armament: Internal Destruction (Ryuo)",
    japaneseName: "武装色の覇気（流桜・内部破壊）",
    tier: "Advanced",
    implemented: true,
    description:
      "Known as Ryuo in Wano Country, this advanced form projects excess Armament outward without touching and channels it straight inside a target.",
    basicApplications: [
      "Emission: Project a shockwave barrier outward to block or strike without physical contact.",
    ],
    advancedApplications: [
      "Internal Destruction: Flow spiritual force past tough outer shells or scales to shatter targets from within.",
      "Explosive Collar Removal: Shatter locked cuffs cleanly from the inside out.",
    ],
    knownUsers: ["Monkey D. Luffy", "Silvers Rayleigh", "Hyogoro", "Sabo", "Sentomaru"],
    distinction:
      "Instead of hammering the surface armor, excess Haki enters the interior structure—vital for damaging monsters like Kaidou.",
  },
  {
    id: "conquerors",
    name: "Haoshoku Haki (Conqueror's Haki)",
    japaneseName: "覇王色の覇気",
    tier: "Foundational",
    implemented: true,
    description:
      "Possessed by only one in several million people, Conqueror's Haki exerts the user's innate kingly willpower directly over surrounding life.",
    basicApplications: [
      "Willpower Knockouts: Render overwhelming numbers of weak-willed foes unconscious instantaneously.",
      "Beast Taming: Subdue ferocious Sea Kings and wild beasts with a single glare.",
    ],
    advancedApplications: [
      "Sky-Splitting Clashes: Equal Conqueror's bursts collide to part clouds overhead.",
    ],
    knownUsers: ["Monkey D. Luffy", "Shanks", "Boa Hancock", "Donquixote Doflamingo", "Eustass Kid", "Portgas D. Ace"],
    distinction:
      "Cannot be taught by physical drills alone—an innate trait that scales only alongside the user's own spiritual growth.",
  },
  {
    id: "advanced_conquerors",
    name: "Advanced Conqueror's Coating",
    japaneseName: "覇王色の纏い（覇王色纏い）",
    tier: "Supreme",
    implemented: true,
    description:
      "Only a tiny handful of the world's strongest warriors can infuse their fists and blades directly with Conqueror's Haki, generating black lightning without physical contact.",
    basicApplications: [
      "Black Lightning Infusion: Dramatic leap in striking power far surpassing Armament Hardening.",
    ],
    advancedApplications: [
      "Zero-Contact Supreme Strikes: Deliver Emperor-level blows that split the heavens (e.g., Divine Departure, Bajrang Gun).",
      "Observation Killing (Shanks): Suppress one's own presence from enemy Future Sight.",
    ],
    knownUsers: ["Gol D. Roger", "Edward Newgate", "Shanks", "Kaidou", "Monkey D. Luffy", "Roronoa Zoro", "Monkey D. Garp"],
    distinction:
      "Represents the absolute pinnacle of Haki mastery in the New World.",
  },
];

export const OTHER_POWER_CATEGORIES = [
  "All",
  "Martial Arts",
  "Racial Abilities",
  "Technology",
  "Special Abilities",
];

export const OTHER_POWERS_ENCYCLOPEDIA = [
  {
    id: "rokushiki",
    name: "Rokushiki (Six Powers)",
    category: "Martial Arts",
    unlockable: true,
    implemented: true,
    description:
      "Superhuman six-form martial discipline mastered by Cipher Pol agents (CP9, CP0) and elite Marine officers.",
    techniques: [
      "Soru: Kick the ground ten times in an instant for high-speed bursts.",
      "Geppo: Kick off thin air to walk through the sky.",
      "Tekkai: Harden muscles to the density of iron.",
      "Rankyaku: Slice targets from range with compressed supersonic wind kicks.",
      "Shigan: Pierce armor with bullet-speed finger thrusts.",
      "Kami-e: Relax body joints completely to flow around incoming attacks.",
      "Rokuogan: Secret seventh form releasing devastating internal shockwaves.",
    ],
    knownUsers: ["Rob Lucci", "Kaku", "Jabra", "Stussy", "Koby", "Who's-Who"],
  },
  {
    id: "fishman_karate",
    name: "Fish-Man Karate & Fish-Man Jujutsu",
    category: "Martial Arts",
    unlockable: true,
    implemented: true,
    description:
      "Aquatic martial arts manipulating water molecules in the ocean, humid air, and inside opponents' own bodies.",
    techniques: [
      "Fish-Man Karate: Five Thousand Tile True Punch, Vagabond Drill, and Samegawara Seiken shockwaves.",
      "Fish-Man Jujutsu: Mizugokoro and Ocean Current Shoulder Throw seizing seawater directly.",
    ],
    knownUsers: ["Jinbe", "Fisher Tiger", "Hack", "Koala", "S-Shark"],
  },
  {
    id: "hasshoken",
    name: "Hasshoken (Eight-Impact Fist)",
    category: "Martial Arts",
    unlockable: false,
    description:
      "Martial art of the Kano Country's Happo Navy generating shockwave vibrations capable of shattering armored shields cleanly.",
    techniques: ["Drill Dragon Nail", "Kiryu Kirikugi"],
    knownUsers: ["Chinjao", "Sai", "Boo"],
  },
  {
    id: "electro",
    name: "Electro",
    category: "Racial Abilities",
    unlockable: false,
    description:
      "Natural bio-electric trait of the Mink Tribe channeled cleanly through fur, gauntlets, and blades.",
    techniques: ["Electrical Luna", "Electro Claw", "Electrical Missile"],
    knownUsers: ["Carrot", "Inuarashi", "Nekomamushi", "Pedro", "Bepo"],
  },
  {
    id: "sulong",
    name: "Sulong (Moon Lion)",
    category: "Racial Abilities",
    unlockable: false,
    description:
      "Primal transformation triggered when a Mink gazes upon the full moon (or uses Chopper's modified Rumble Ball), massively amplifying speed and Electro.",
    techniques: ["Full-moon transformation (risks exhaustion if uncontrolled)"],
    knownUsers: ["Carrot", "Inuarashi", "Nekomamushi", "Pekoms", "Bepo"],
  },
  {
    id: "lunarian",
    name: "Lunarian Flame & Wing Physiology",
    category: "Racial Abilities",
    unlockable: false,
    description:
      "Ancient traits of the near-extinct Red Line tribe: dorsal flames provide near-total invulnerability while extinguishing them trades defense for blinding speed.",
    techniques: [
      "Flame-On: Nearly impervious even to advanced Conqueror's strikes.",
      "Flame-Off: Blinding burst speed with lowered durability.",
    ],
    knownUsers: ["King (Alber)", "Seraphim (S-Hawk, S-Snake, S-Shark, S-Bear)"],
  },
  {
    id: "germa_tech",
    name: "Germa 66 Lineage & Raid Suits",
    category: "Technology",
    unlockable: false,
    description:
      "Genetic exoskeleton modifications and shape-memory Raid Suits crafted by Vinsmoke Judge and Queen's MADS colleagues.",
    techniques: ["Steel-tough Exoskeleton healing", "Stealth Black / Elemental Raid Suit flight", "Ifrit Jambe flames"],
    knownUsers: ["Sanji", "Vinsmoke Reiju", "Ichiji", "Niji", "Yonji"],
  },
  {
    id: "cyborg_mods",
    name: "Cyborg & Pacifista Engineering",
    category: "Technology",
    unlockable: false,
    description:
      "Battlefield robotics running on cola fuel or Dr. Vegapunk's Green Blood and laser research.",
    techniques: ["Radical Beam", "Coup de Vent", "General Franky", "Vegapunk Bubble Shield"],
    knownUsers: ["Franky", "Bartholomew Kuma", "Pacifistas", "Sentomaru"],
  },
  {
    id: "voice_of_all_things",
    name: "Voice of All Things",
    category: "Special Abilities",
    unlockable: false,
    description:
      "Rare metaphysical sensitivity enabling select individuals to understand Sea Kings, Zunesha, and the resonance of Poneglyphs without formal reading.",
    techniques: ["Passive attunement to ancient creatures and historic stones"],
    knownUsers: ["Gol D. Roger", "Monkey D. Luffy", "Kozuki Oden", "Kozuki Momonosuke", "Charlotte Pudding (Three-Eye Awakening potential)"],
  },
];

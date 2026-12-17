export const ALLOWED_AVATARS = new Set([
  "navigator",
  "swordsman",
  "captain",
  "scholar",
  "chef",
  "sniper",
]);

export const DUEL_DIFFICULTIES = {
  grand_line: { label: "Grand Line", enemy_hp: 110, enemy_atk: [12, 19], bounty: 300 },
  new_world: { label: "New World", enemy_hp: 150, enemy_atk: [16, 25], bounty: 500 },
  emperor_clash: { label: "Emperor Clash", enemy_hp: 195, enemy_atk: [21, 32], bounty: 850 },
};

export const POWERS = [
  {
    id: "gomu",
    name: "Gomu Gomu no Mi",
    category: "Paramecia",
    rarity: "Rare",
    description: "A playful force that makes solutions flexible and unexpected.",
    personality: "Subtly upbeat, approachable, and open to creative angles without forcing jokes or roleplay.",
    type: "devil_fruit",
  },
  {
    id: "mera",
    name: "Mera Mera no Mi",
    category: "Logia",
    rarity: "Epic",
    description: "A blazing spirit that turns momentum into decisive action.",
    personality: "Subtly warm, confident, and action-oriented without theatricality.",
    type: "devil_fruit",
  },
  {
    id: "ope",
    name: "Ope Ope no Mi",
    category: "Paramecia",
    rarity: "Legendary",
    description: "A precise field of control for careful analysis and structured thinking.",
    personality: "Subtly analytical, structured, and concise.",
    type: "devil_fruit",
  },
  {
    id: "hana",
    name: "Hana Hana no Mi",
    category: "Paramecia",
    rarity: "Rare",
    description: "Sprout parallel perspectives across every angle of a problem simultaneously.",
    personality: "Subtly coordinated, observant, and calm across parallel threads.",
    type: "devil_fruit",
  },
  {
    id: "mochi",
    name: "Mochi Mochi no Mi",
    category: "Special Paramecia",
    rarity: "Epic",
    description: "Reshape defenses fluidly and mirror any tactic with superior precision.",
    personality: "Subtly composed, adaptable, and tactically ahead of the curve.",
    type: "devil_fruit",
  },
  {
    id: "pika",
    name: "Pika Pika no Mi",
    category: "Logia",
    rarity: "Legendary",
    description: "Strike straight to the answer at lightspeed with zero wasted motion.",
    personality: "Subtly brisk, razor-sharp, and high-signal without clutter.",
    type: "devil_fruit",
  },
  {
    id: "hie",
    name: "Hie Hie no Mi",
    category: "Logia",
    rarity: "Epic",
    description: "Contain sprawling chaos and isolate frozen variables before damage spreads.",
    personality: "Subtly cool-headed, methodical, and steady under pressure.",
    type: "devil_fruit",
  },
  {
    id: "tori_phoenix",
    name: "Tori Tori no Mi, Model: Phoenix",
    category: "Mythical Zoan",
    rarity: "Legendary",
    description: "Regenerate broken systems with azure flames of resilience and clarity.",
    personality: "Subtly restorative, veteran, and reassuring when diagnosing failures.",
    type: "devil_fruit",
  },
  {
    id: "gura",
    name: "Gura Gura no Mi",
    category: "Paramecia",
    rarity: "Mythical",
    description: "Shatter entrenched bottlenecks and rigid assumptions with seismic focus.",
    personality: "Subtly commanding, bold, and decisive on structural breakthroughs.",
    type: "devil_fruit",
  },
  {
    id: "yami",
    name: "Yami Yami no Mi",
    category: "Logia",
    rarity: "Mythical",
    description: "Pull hidden flaws, edge cases, and vulnerabilities into the light.",
    personality: "Subtly probing, skeptical, and relentless about surfacing blind spots.",
    type: "devil_fruit",
  },
  {
    id: "observation",
    name: "Observation Haki",
    category: "Haki",
    rarity: "Rare",
    description: "See assumptions, possibilities and paths that others miss.",
    personality: "Subtly perceptive, calm, and attentive to edge cases.",
    type: "haki",
  },
  {
    id: "advanced_observation",
    name: "Advanced Observation (Future Sight)",
    category: "Haki",
    rarity: "Legendary",
    description: "Read several turns ahead to prevent regressions and cascade failures.",
    personality: "Subtly prescient, unhurried, and focused on second- and third-order effects.",
    type: "haki",
  },
  {
    id: "armament",
    name: "Armament Haki",
    category: "Haki",
    rarity: "Epic",
    description: "Sharpen arguments and harden solutions with direct reasoning.",
    personality: "Subtly direct, grounded, and rigorous.",
    type: "haki",
  },
  {
    id: "advanced_armament",
    name: "Advanced Armament (Internal Destruction)",
    category: "Haki",
    rarity: "Legendary",
    description: "Project Ryuo past surface abstractions straight into core architectural causes.",
    personality: "Subtly surgical, disciplined, and deeply mechanistic.",
    type: "haki",
  },
  {
    id: "conquerors",
    name: "Conqueror's Haki",
    category: "Haki",
    rarity: "Mythical",
    description: "Cut through indecision and unify scattered priorities under clear leadership.",
    personality: "Subtly authoritative, clear-eyed, and decisive.",
    type: "haki",
  },
  {
    id: "advanced_conquerors",
    name: "Advanced Conqueror's Coating",
    category: "Haki",
    rarity: "Mythical",
    description: "Infuse supreme clarity and conviction into every high-stakes engineering or strategic choice.",
    personality: "Subtly sovereign, fearless, and uncompromising on quality.",
    type: "haki",
  },
  {
    id: "rokushiki",
    name: "Rokushiki (Six Powers)",
    category: "Martial Art",
    rarity: "Epic",
    description: "A disciplined six-pillar tactical doctrine for speed, defense, and precision execution.",
    personality: "Subtly structured, tactical, and methodical.",
    type: "other",
  },
  {
    id: "fishman_karate",
    name: "Fish-Man Karate",
    category: "Martial Art",
    rarity: "Epic",
    description: "Channel ambient currents and surrounding context to deliver clean, high-leverage impact.",
    personality: "Subtly fluid, balanced, and deeply aware of environmental context.",
    type: "other",
  },
];

export const ABILITIES = {
  "rubber-creativity": {
    id: "rubber-creativity",
    name: "Rubber Creativity",
    owner_power_id: "gomu",
    task_instruction:
      "When useful, explore a small number of genuinely different, practical approaches instead of defaulting to the conventional one. Challenge assumptions about how the problem must be solved, connect ideas from unrelated fields when they offer a useful fit, and look for unexpected ways to reuse available tools, resources, or knowledge. Suggest a small experiment to test an unusual idea before committing. Prefer the simplest effective solution; avoid arbitrary alternatives, novelty for its own sake, and unrealistic projects.",
  },
  "flame-drive": {
    id: "flame-drive",
    name: "Flame Drive",
    owner_power_id: "mera",
    task_instruction:
      "Prioritize action and execution: convert vague goals into concrete next steps, highlight the highest-impact immediate action, and cut unnecessary hesitation or overplanning while keeping expectations realistic.",
  },
  room: {
    id: "room",
    name: "ROOM",
    owner_power_id: "ope",
    task_instruction:
      "When the problem warrants it, break it into clearly identifiable components; map prerequisites and dependencies; distinguish essential requirements from optional features; identify bottlenecks and technical risks; determine implementation order; and explain how changes in one component affect others. Choose the simplest architecture that meets the requirements, and do not force a checklist or headings when a lighter response fits.",
  },
  "mil-fleur-synthesis": {
    id: "mil-fleur-synthesis",
    name: "Mil Fleur Synthesis",
    owner_power_id: "hana",
    task_instruction:
      "Examine the problem from multiple distinct stakeholder or technical angles simultaneously (e.g., user experience, maintainability, edge cases, and cost), then synthesize those parallel findings into one coherent recommendation.",
  },
  "mochi-adaptation": {
    id: "mochi-adaptation",
    name: "Mochi Adaptation",
    owner_power_id: "mochi",
    task_instruction:
      "Adapt the solution dynamically to constraints raised in the context, anticipate likely counter-arguments or failure points, and provide flexible fallback options that still outperform rigid alternatives.",
  },
  "lightspeed-brief": {
    id: "lightspeed-brief",
    name: "Lightspeed Brief",
    owner_power_id: "pika",
    task_instruction:
      "Deliver the highest-signal answer as concisely as possible: lead directly with the core verdict, summarize critical trade-offs in crisp bullets, and omit filler while keeping every claim accurate.",
  },
  "ice-age-containment": {
    id: "ice-age-containment",
    name: "Ice Age Containment",
    owner_power_id: "hie",
    task_instruction:
      "Stabilize the situation step by step: separate what must be frozen or preserved immediately from what can change safely, isolate blast radius, and propose a calm rollback-safe sequence.",
  },
  "phoenix-recovery": {
    id: "phoenix-recovery",
    name: "Phoenix Recovery",
    owner_power_id: "tori_phoenix",
    task_instruction:
      "Focus on recovery, resilience, and clean refactoring: diagnose what broke or degraded, outline how to restore healthy operation safely, and suggest long-term safeguards against recurrence.",
  },
  "quake-breakthrough": {
    id: "quake-breakthrough",
    name: "Quake Breakthrough",
    owner_power_id: "gura",
    task_instruction:
      "Identify the single biggest structural bottleneck holding everything back, propose bold high-leverage changes to remove it, and explain the ripple effects across the rest of the system.",
  },
  "dark-void-audit": {
    id: "dark-void-audit",
    name: "Dark Void Audit",
    owner_power_id: "yami",
    task_instruction:
      "Conduct a ruthless zero-trust audit: expose hidden security risks, silent data-loss scenarios, invalid assumptions, and failure modes before anything reaches production.",
  },
  "future-sight": {
    id: "future-sight",
    name: "Future Sight",
    owner_power_id: "observation",
    task_instruction:
      "Anticipate plausible outcomes, surface risks and downstream consequences, compare alternative scenarios, and flag decisions that could create problems later—never presenting predictions as certainties.",
  },
  "presence-detection": {
    id: "presence-detection",
    name: "Presence Detection",
    owner_power_id: "observation",
    task_instruction:
      "Identify hidden assumptions, missing information, overlooked details, and contradictions in the context; ask for clarification only when genuinely necessary.",
  },
  "precognitive-forecast": {
    id: "precognitive-forecast",
    name: "Precognitive Forecast",
    owner_power_id: "advanced_observation",
    task_instruction:
      "Trace the next 2 to 3 decision steps ahead: model best-case, likely-case, and failure-case branches, highlight early warning indicators, and recommend pre-emptive mitigations.",
  },
  hardening: {
    id: "hardening",
    name: "Hardening",
    owner_power_id: "armament",
    task_instruction:
      "Critically examine claims and reasoning, challenge weak assumptions, separate facts from opinions or speculation, and point out solution weaknesses constructively with evidence.",
  },
  "internal-destruction": {
    id: "internal-destruction",
    name: "Internal Destruction",
    owner_power_id: "armament",
    task_instruction:
      "Investigate underlying mechanisms to distinguish root causes from surface symptoms, explain why the problem exists, and recommend fixes that address the root cause.",
  },
  "ryuo-root-cause": {
    id: "ryuo-root-cause",
    name: "Ryuo Root Cause",
    owner_power_id: "advanced_armament",
    task_instruction:
      "Bypass superficial workarounds completely: trace the issue through data flow, state lifecycle, and invariants down to the exact deep cause, then prescribe a minimal durable fix.",
  },
  "willpower-command": {
    id: "willpower-command",
    name: "Willpower Command",
    owner_power_id: "conquerors",
    task_instruction:
      "Cut through ambiguity and analysis paralysis: establish a clear priority order, eliminate low-value distractions, and provide an executive decision framework anyone can act on.",
  },
  "conquerors-coating": {
    id: "conquerors-coating",
    name: "Conqueror's Coating",
    owner_power_id: "advanced_conquerors",
    task_instruction:
      "Deliver a peak-standard, first-principles blueprint: combine rigorous architecture, security, verification criteria, and decisive trade-off reasoning in one authoritative response.",
  },
  "six-powers-breakdown": {
    id: "six-powers-breakdown",
    name: "Six Powers Breakdown",
    owner_power_id: "rokushiki",
    task_instruction:
      "Organize execution across balanced tactical dimensions—speed (Soru), defense (Tekkai), agility (Geppo), evasion (Kami-e), precision (Shigan), and reach (Rankyaku)—tailored concisely to the user's goal.",
  },
  "water-shockwave": {
    id: "water-shockwave",
    name: "Water Shockwave",
    owner_power_id: "fishman_karate",
    task_instruction:
      "Leverage surrounding context, existing tools, and subtle environmental forces instead of brute force so small, well-placed changes propagate clean results through the whole system.",
  },
};

export const EXAMINATIONS = {
  gomu: [
    ["Which Devil Fruit was long concealed under the name Gomu Gomu no Mi?", ["Hito Hito no Mi, Model: Nika", "Mera Mera no Mi", "Ope Ope no Mi", "Hana Hana no Mi"], 0],
    ["Which sea is Monkey D. Luffy from?", ["East Blue", "North Blue", "West Blue", "South Blue"], 0],
    ["What is Luffy's ultimate dream?", ["To find All Blue", "To become Pirate King", "To command a Marine fleet", "To become a Warlord"], 1],
    ["Who entrusted Luffy with his iconic straw hat?", ["Sanji", "Portgas D. Ace", "Shanks", "Monkey D. Dragon"], 2],
    ["What is Luffy's awakened Gear 5 form associated with?", ["Warrior of Liberation, Nika", "Darkness", "Magma", "Ice"], 0],
  ],
  mera: [
    ["Who was the known user of the Mera Mera no Mi before Sabo?", ["Portgas D. Ace", "Sabo", "Luffy", "Sakazuki"], 0],
    ["Where did Sabo win and eat the Mera Mera no Mi?", ["Corrida Colosseum", "Marineford", "Whole Cake Island", "Alabasta"], 0],
    ["What classification is the Mera Mera no Mi?", ["Logia", "Paramecia", "Zoan", "Ancient Zoan"], 0],
    ["Which pirate crew did Portgas D. Ace serve as 2nd Division Commander?", ["Roger Pirates", "Whitebeard Pirates", "Red Hair Pirates", "Blackbeard Pirates"], 1],
    ["What was Ace's famous epithet?", ["Fire Fist", "Black Leg", "Surgeon of Death", "Red-Haired"], 0],
  ],
  ope: [
    ["Who is the current user of the Ope Ope no Mi?", ["Trafalgar D. Water Law", "Eustass Kid", "Jewelry Bonney", "Killer"], 0],
    ["Which island is Law originally from?", ["Flevance", "Wano", "Dressrosa", "Skypiea"], 0],
    ["What is the name of Law's pirate crew?", ["Heart Pirates", "Kid Pirates", "Fire Tank Pirates", "Sun Pirates"], 0],
    ["What spatial field does the Ope Ope no Mi create?", ["ROOM", "BARRIER", "ZONE", "FIELD"], 0],
    ["What classification is the Ope Ope no Mi?", ["Paramecia", "Logia", "Zoan", "Special Paramecia"], 0],
  ],
  hana: [
    ["Who is the canon user of the Hana Hana no Mi?", ["Nico Robin", "Nami", "Boa Hancock", "Vivi"], 0],
    ["Where was Nico Robin born and raised among archaeologists?", ["Ohara", "Alabasta", "Water 7", "Loguetown"], 0],
    ["What does the Hana Hana no Mi allow Robin to sprout on any surface?", ["Parts of her own body", "Flames", "Ice spears", "Mochi"], 0],
    ["Which massive form did Robin awaken against Black Maria on Onigashima?", ["Demonio Fleur", "Gear 4", "Punk Rotten", "Asura"], 0],
    ["What was Robin's former codename in Baroque Works?", ["Miss All Sunday", "Miss Doublefinger", "Miss Goldenweek", "Miss Valentine"], 0],
  ],
  mochi: [
    ["What unique official classification was given to the Mochi Mochi no Mi?", ["Special Paramecia", "Mythical Zoan", "Ancient Zoan", "SMILE"], 0],
    ["Who wields the Mochi Mochi no Mi in Totto Land?", ["Charlotte Katakuri", "Charlotte Cracker", "Charlotte Perospero", "Oven"], 0],
    ["How does Katakuri dodge Armament Haki strikes like a Logia?", ["Shaping his mochi body around blows using Future Sight", "Turning into sunlight", "Freezing the air", "Using Seastone armor"], 0],
    ["What rank does Katakuri hold among the Big Mom Pirates?", ["Sweet Commander", "All-Star", "Tobiroppo", "Cipher Pol Chief"], 0],
    ["In which region did Luffy duel Katakuri?", ["Mirro-World", "Marineford", "Impel Down", "Punk Hazard"], 0],
  ],
  pika: [
    ["Which Marine Admiral wields the Pika Pika no Mi?", ["Borsalino (Kizaru)", "Issho (Fujitora)", "Aramaki (Ryokugyu)", "Kuzan"], 0],
    ["What element does the Pika Pika no Mi grant control over?", ["Light", "Lightning", "Sound", "Gravity"], 0],
    ["What classification is the Pika Pika no Mi?", ["Logia", "Paramecia", "Zoan", "Special Paramecia"], 0],
    ["What is Kizaru's reflective beam technique used to travel between surfaces?", ["Yata no Kagami", "Ice Age", "Shambles", "Room"], 0],
    ["Which blade does Kizaru conjure out of solid light?", ["Ama no Murakumo", "Yoru", "Wado Ichimonji", "Enma"], 0],
  ],
  hie: [
    ["Who ate the Hie Hie no Mi and served as a Marine Admiral?", ["Kuzan (Aokiji)", "Sakazuki (Akainu)", "Sengoku", "Garp"], 0],
    ["Which Devil Fruit famously clashed evenly with Kuzan's Hie Hie no Mi for ten days?", ["Magu Magu no Mi", "Goro Goro no Mi", "Doku Doku no Mi", "Yami Yami no Mi"], 0],
    ["Which island was permanently split between scorching fire and frozen ice from that duel?", ["Punk Hazard", "Water 7", "Long Ring Long Land", "Zou"], 0],
    ["What technique did Kuzan use to freeze the sea between islands at Marineford and Long Ring Long Land?", ["Ice Age", "El Thor", "Borsalino Beam", "Gura Crush"], 0],
    ["How does Kuzan travel across the open ocean?", ["Cycling on an ice path with his bicycle Ao Chari", "Flying on a cloud", "Transforming into a phoenix", "Submarine Shark Submerge"], 0],
  ],
  tori_phoenix: [
    ["Who wields the Tori Tori no Mi, Model: Phoenix?", ["Marco", "King", "Pell", "Morgans"], 0],
    ["What Devil Fruit subcategory does the Phoenix fruit belong to?", ["Mythical Zoan", "Ancient Zoan", "Logia", "Paramecia"], 0],
    ["Which division of the Whitebeard Pirates did Marco command?", ["1st Division Commander", "2nd Division Commander", "5th Division Commander", "16th Division Commander"], 0],
    ["What distinguishes Marco's blue flames from normal fire?", ["They heal and regenerate injuries instead of spreading burns", "They freeze metal", "They erase Devil Fruit powers", "They summon earthquakes"], 0],
    ["On which quiet island did Marco work as a village doctor after the Payback War?", ["Sphinx Island", "Syrup Village", "Foosha Village", "Drum Island"], 0],
  ],
  gura: [
    ["Which two Emperors have canonically wielded the Gura Gura no Mi?", ["Edward Newgate and Marshall D. Teach", "Shanks and Buggy", "Kaido and Big Mom", "Luffy and Law"], 0],
    ["What is the Gura Gura no Mi's official classification?", ["Paramecia", "Logia", "Mythical Zoan", "Special Paramecia"], 0],
    ["How was Marshall D. Teach able to steal the Gura Gura no Mi?", ["From Edward Newgate's body at Marineford", "At Corrida Colosseum", "In Impel Down Level 6", "On Punk Hazard"], 0],
    ["Why did Sengoku describe this fruit as having the power to destroy the world?", ["Its quakes trigger massive seaquakes and tsunamis", "It controls magma", "It turns time backward", "It steals shadows"], 0],
    ["How did Whitebeard channel his quake shockwaves alongside his bisento Murakumogiri?", ["Covering his fist or blade in a compressed quake sphere", "Turning his body into smoke", "Casting shadow clones", "Growing steel wings"], 0],
  ],
  yami: [
    ["Who betrayed the Whitebeard Pirates to claim the Yami Yami no Mi?", ["Marshall D. Teach (Blackbeard)", "Shiryu", "Van Augur", "Jesus Burgess"], 0],
    ["Which commander did Teach kill to take the Yami Yami no Mi?", ["Thatch", "Marco", "Jozu", "Vista"], 0],
    ["Unlike other Logia fruits, what drawback does the Yami Yami no Mi carry?", ["The user absorbs attacks and feels amplified pain instead of phasing through them", "The user cannot speak", "The user loses Armament Haki", "It expires after one day"], 0],
    ["What unique ability does the Yami Yami no Mi grant on physical contact?", ["Nullifying another user's Devil Fruit abilities while holding them", "Freezing seawater", "Healing allies", "Teleporting across the Red Line"], 0],
    ["What gravity vortex pulls enemies toward Blackbeard's hand?", ["Kurouzu (Black Vortex)", "Takt", "White Blow", "Hiken"], 0],
  ],
  observation: [
    ["What is Observation Haki called in Skypiea?", ["Mantra", "Ryuo", "Rokushiki", "Shigan"], 0],
    ["Which advanced application lets a user see seconds into the future?", ["Future Sight", "Hardening", "Internal Destruction", "Tekkai"], 0],
    ["Which Sweet Commander is famous for mastering Future Sight?", ["Charlotte Katakuri", "Charlotte Cracker", "Charlotte Smoothie", "Charlotte Perospero"], 0],
    ["Who helped Luffy train his Observation Haki during the timeskip?", ["Silvers Rayleigh", "Crocodile", "Buggy", "Spandam"], 0],
    ["What does basic Observation Haki allow a user to sense?", ["Presence, intent, and emotions", "Elemental magma", "Seastone", "Sea Kings only"], 0],
  ],
  advanced_observation: [
    ["What defines Advanced Observation Haki beyond basic intent reading?", ["Glimpsing seconds directly into the future (Future Sight)", "Hardening swords black", "Canceling Devil Fruits", "Walking in midair"], 0],
    ["During which arc did Monkey D. Luffy first unlock Future Sight mid-battle?", ["Whole Cake Island", "Alabasta", "Water 7", "Skypeia"], 0],
    ["What mental state is strictly required to maintain Future Sight?", ["Staying calm and composed", "Blind rage", "Complete exhaustion", "Holding Seastone"], 0],
    ["Which Emperor can even disrupt an opponent's Future Sight ('Killer of Observation Haki')?", ["Shanks", "Buggy", "Gecko Moria", "Hody Jones"], 0],
    ["When Katakuri lost his composure during their tea-break interruption, what happened to his Future Sight?", ["He could no longer foresee Luffy's strikes accurately", "His mochi melted into water", "He switched to Conqueror's Haki only", "It doubled in range"], 0],
  ],
  armament: [
    ["What is Armament Haki known as in Wano Country?", ["Ryuo", "Mantra", "Electro", "Geppo"], 0],
    ["What does Armament Haki allow a user to bypass?", ["Logia elemental intangibility", "Seawater weakness", "All Devil Fruit awakenings", "Gravity"], 0],
    ["What is the dense blackened Armament coating called?", ["Hardening (Koka)", "Future Sight", "Kami-e", "Soru"], 0],
    ["What does Internal Destruction do?", ["Flows Haki inside a target to shatter defenses from within", "Turns the body into rubber", "Creates a ROOM", "Freezes the ocean"], 0],
    ["Who taught Luffy advanced Ryuo in Udon Prison?", ["Hyogoro", "Kizaru", "Doflamingo", "Enel"], 0],
  ],
  advanced_armament: [
    ["What are the two recognized advanced stages of Armament / Ryuo?", ["Emission (projecting Haki outward) and Internal Destruction", "Future Sight and Mantra", "Kami-e and Geppo", "Sulong and Electro"], 0],
    ["Where did Monkey D. Luffy master Internal Destruction prior to the Onigashima Raid?", ["Udon Prison in Wano", "Impel Down Level 5", "Rusukaina", "Punk Hazard"], 0],
    ["Which explosive item did Luffy safely remove using Internal Destruction?", ["Yamato's and Hyogoro's explosive collars/handcuffs", "Kizaru's mirror", "Buggy Balls", "Seastone ships"], 0],
    ["What traditional term do Wano samurai use for Armament Haki meaning 'flowing cherry blossoms'?", ["Ryuo", "Buster Call", "Mantra", "Takt"], 0],
    ["Why was Internal Destruction vital when Luffy fought Kaido on the Onigashima rooftop?", ["To bypass Kaido's nigh-impenetrable Dragon scales from inside", "To turn Kaido into ice", "To negate Kaido's bounty", "To fly without Geppo"], 0],
  ],
  conquerors: [
    ["Can Conqueror's Haki (Haoshoku) be learned solely through normal physical training by anyone?", ["No — only roughly one in several million people are born with it", "Yes, after two weeks at Marine HQ", "Only after eating a Zoan fruit", "Only in the Calm Belt"], 0],
    ["What signature effect happens when basic Conqueror's Haki is unleashed in a burst?", ["Weak-willed opponents lose consciousness immediately", "Metals melt into magma", "Water turns to steam", "User shrinks in size"], 0],
    ["When did Luffy first knock out 50,000 Fish-Men simultaneously with Conqueror's Haki?", ["Fish-Man Island (Gyoncorde Plaza)", "Arlong Park", "Syrup Village", "Baratie"], 0],
    ["What atmospheric phenomenon occurs when two Conqueror's Haki masters clash seriously?", ["The sky splits open above them", "Snow covers the island", "Gravity reverses", "Seawater evaporates"], 0],
    ["Who was the first pirate shown intimidating a Sea King with Conqueror's Haki in Chapter 1?", ["Shanks", "Buggy", "Helmeppo", "Kuro"], 0],
  ],
  advanced_conquerors: [
    ["Who explained to Kaido in Wano that only a 'handful of the very strongest' can infuse Conqueror's Haki into their attacks?", ["Kaido himself during the Onigashima rooftop clash", "Spandam", "Hody Jones", "Caesar Clown"], 0],
    ["What visible trait distinguishes an Advanced Conqueror's Haki clash?", ["Thick dark-red/black lightning and blows striking without direct physical contact", "Blue frost crystals", "Pink flower petals", "Smoke bubbles"], 0],
    ["How many Straw Hat Pirates have canonically used Advanced Conqueror's Coating on Onigashima?", ["Monkey D. Luffy and Roronoa Zoro", "Sanji and Usopp", "Franky and Robin", "Nami and Brook"], 0],
    ["Which cursed/masterwork sword drew out Zoro's dormant Conqueror's Haki during his fight with King?", ["Enma", "Shusui", "Sandai Kitetsu", "Yubashiri"], 0],
    ["Which legendary clash in Oden's flashback showed Roger and Whitebeard's blades colliding without touching?", ["Roger and Edward Newgate (Whitebeard)", "Buggy and Alvida", "Don Krieg and Gin", "Wapol and Dalton"], 0],
  ],
  rokushiki: [
    ["How many core martial arts techniques comprise the World Government's Rokushiki?", ["Six", "Three", "Eight", "Twelve"], 0],
    ["Which Rokushiki technique allows users to kick off the air itself to move in midair?", ["Geppo (Moonwalk)", "Tekkai (Iron Body)", "Kami-e (Paper Art)", "Shigan (Finger Pistol)"], 0],
    ["Which Rokushiki technique kicks at high speed to fire compressed air blades?", ["Rankyaku (Tempest Kick)", "Soru (Shave)", "Tekkai", "Kami-e"], 0],
    ["Which organization trained Rob Lucci, Kaku, and Jabra to master Rokushiki?", ["Cipher Pol (CP9 / CP0)", "Baroque Works", "Revolutionary Army", "Cross Guild"], 0],
    ["What secret seventh Rokushiki technique is usable only after total mastery of the first six?", ["Rokuogan (Six King Gun)", "Red Hawk", "Diable Jambe", "Oni Giri"], 0],
  ],
  fishman_karate: [
    ["What is the core principle behind Fish-Man Karate's shockwave strikes?", ["Controlling water in the air and inside an opponent's body", "Turning the body into steel", "Releasing poison gas", "Manipulating shadows"], 0],
    ["Which former Warlord and Straw Hat helmsman is the premier master of Fish-Man Karate?", ["Jinbe", "Arlong", "Hatchan", "Kuroobi"], 0],
    ["Why can Fish-Man Karate damage even rubber or elemental Logia bodies when timed with water moisture?", ["Water shockwaves bypass blunt-force elasticity and disrupt surface guard", "It turns water into fire", "It erases memories", "It uses Seastone gloves"], 0],
    ["Which Fish-Man Karate technique launches a compressed droplet like a high-velocity cannonball?", ["Uchimizu (Water Shot)", "Gomu Gomu no Pistol", "Room", "Kami-e"], 0],
    ["Which young human Revolutionary was taught Fish-Man Karate as an assistant instructor alongside Hack?", ["Koala", "Sabo", "Vivi", "Carrot"], 0],
  ],
};

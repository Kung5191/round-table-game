/**
 * ศึกโต๊ะกลม (Round Table Game) — Anime Character Style & Prompt Spec (All 25 Characters)
 * Style: High-contrast Japanese Action Anime (Demon Slayer / Ufotable-inspired)
 *        Bold black ink outlines, crisp cel-shading, sharp expressive anime eyes,
 *        traditional Japanese ukiyo-e elemental VFX fused with Arthurian armor & robes.
 */

export const STYLE_BIBLE = {
  artDirection:
    "Japanese action anime character art style inspired by Demon Slayer (Ufotable), bold clean black ink outlines, crisp high-contrast cel-shading, sharp expressive anime eyes, dynamic pose, stylized traditional Japanese ukiyo-e elemental effects, rich medieval Arthurian armor and ornate patterned cloaks/haori fusion, clean neutral off-white background, no text, no watermark",
  portraitFraming:
    "Upper-body to three-quarter dynamic hero portrait, centered composition, ready for game character card (webp)",
  toon3D: {
    outlineColor: "#14121d",
    outlineThickness: 0.028,
    celSteps: 3, // Highlight / Base / Deep Shadow
    rimLightStrength: 0.45,
    eyeHighlightStyle: "sharp-anime-dual-catchlight",
  },
};

export const CHARACTERS = {
  // ==================== ฝ่ายธรรมะ (GOOD) ====================
  arthur: {
    name: "อาเธอร์ (King Arthur)",
    side: "good",
    palette: { primary: "#1f4e9e", secondary: "#d4af37", accent: "#ff6b2b", hair: "#e8c455", eyes: "#2b7de9", vfx: "#ff7b29" },
    vfx: "ukiyo-e golden flames and cyan lightning arcs",
    design: "Young noble king, spiky golden-blonde hair, ornate gold crown with sapphire gem, silver plate armor with lion crest, royal blue cloak with golden dragon Celtic embroidery, wielding radiant Excalibur sword",
  },
  merlin: {
    name: "เมอร์ลิน (Merlin)",
    side: "good",
    palette: { primary: "#1b2a4a", secondary: "#7dd3fc", accent: "#e2e8f0", hair: "#dce6f2", eyes: "#38bdf8", vfx: "#60a5fa" },
    vfx: "ukiyo-e swirling starlight mist and glowing cyan arcane runes",
    design: "Mysterious young-faced silver-haired sage with long flowing bangs, deep midnight-blue layered mage haori-robe with gold celestial constellations, holding an ornate crystal-topped wooden staff",
  },
  percival: {
    name: "เพอร์ซิวัล (Percival)",
    side: "good",
    palette: { primary: "#1e7a5f", secondary: "#f59e0b", accent: "#fef3c7", hair: "#a84b2b", eyes: "#10b981", vfx: "#34d399" },
    vfx: "ukiyo-e emerald wind currents and floating glowing leaves",
    design: "Energetic young knight with messy auburn spiky hair, bright determined emerald eyes, forest-green patterned surcoat over light silver armor, wielding a gleaming holy spear",
  },
  lancelot: {
    name: "แลนสล็อต (Lancelot)",
    side: "good",
    palette: { primary: "#2563eb", secondary: "#cbd5e1", accent: "#93c5fd", hair: "#1e293b", eyes: "#3b82f6", vfx: "#38bdf8" },
    vfx: "ukiyo-e surging ocean waves and razor-sharp water slashes",
    design: "Handsome stoic swordsman, sleek dark navy hair swept to one side, sharp blue eyes, polished silver-white knight armor with flowing azure-and-white wave-patterned cape, wielding Arondight longsword",
  },
  guinevere: {
    name: "กวินิเวียร์ (Guinevere)",
    side: "good",
    palette: { primary: "#be185d", secondary: "#fcd34d", accent: "#fdf2f8", hair: "#c26a3b", eyes: "#f59e0b", vfx: "#f472b6" },
    vfx: "ukiyo-e drifting sakura petals and golden sunbeams",
    design: "Graceful noble queen, long wavy chestnut-amber hair with delicate golden tiara, crimson-and-ivory regal gown with gold floral brocade and flowing sleeves, composed and resolute expression",
  },
  galahad: {
    name: "กาลาฮัด (Galahad)",
    side: "good",
    palette: { primary: "#f8fafc", secondary: "#dc2626", accent: "#fbbf24", hair: "#f1f5f9", eyes: "#60a5fa", vfx: "#fef08a" },
    vfx: "ukiyo-e radiant white-gold holy light ribbons and sparkles",
    design: "Pure-hearted young paladin, neat silver-white spiky hair, serene sky-blue eyes, gleaming white-and-gold armor with crimson cross tabard, holding a white kite shield and silver sword",
  },
  gawain: {
    name: "กาเวน (Gawain)",
    side: "good",
    palette: { primary: "#ea580c", secondary: "#facc15", accent: "#7c2d12", hair: "#f59e0b", eyes: "#ea580c", vfx: "#fb923c" },
    vfx: "ukiyo-e blazing solar flares and fiery sunburst rings",
    design: "Fierce sunlit warrior, wild flame-like golden-orange hair, confident grin, bronze-and-gold heavy shoulder armor with sunburst cape, swinging a massive glowing greatsword",
  },
  bedivere: {
    name: "เบดิเวียร์ (Bedivere)",
    side: "good",
    palette: { primary: "#0f766e", secondary: "#94a3b8", accent: "#e2e8f0", hair: "#475569", eyes: "#14b8a6", vfx: "#5eead4" },
    vfx: "ukiyo-e silver-teal moonlight trails and mist blades",
    design: "Loyal composed knight, short slate-gray hair, calm teal eyes, asymmetrical silver armor with one armored gauntlet, deep teal half-cloak with geometric cloud pattern, wielding a slender rapier-blade",
  },
  kay: {
    name: "เคย์ (Sir Kay)",
    side: "good",
    palette: { primary: "#991b1b", secondary: "#d97706", accent: "#1f2937", hair: "#3f2e21", eyes: "#b45309", vfx: "#ef4444" },
    vfx: "ukiyo-e fiery sparks and crimson battle aura",
    design: "Sharp-tongued veteran knight, spiky dark brown hair, furrowed brows, charcoal-and-crimson plated tunic with gold trim, resting a heavy broadsword over his shoulder",
  },
  ector: {
    name: "เอกเตอร์ (Sir Ector)",
    side: "good",
    palette: { primary: "#334155", secondary: "#b45309", accent: "#e2e8f0", hair: "#94a3b8", eyes: "#475569", vfx: "#cbd5e1" },
    vfx: "ukiyo-e sturdy earth-gold shockwaves and steel gleams",
    design: "Wise seasoned guardian knight, graying swept-back hair and neat short beard, warm stern eyes, sturdy steel breastplate with brown leather straps and dark blue mantle, holding a kite shield",
  },
  dagonet: {
    name: "ดาโกเน็ต (Sir Dagonet)",
    side: "good",
    palette: { primary: "#7c3aed", secondary: "#fbbf24", accent: "#ec4899", hair: "#f59e0b", eyes: "#a855f7", vfx: "#c084fc" },
    vfx: "ukiyo-e playful violet-gold smoke swirls and twinkling stars",
    design: "Clever royal jester-knight, messy bright hair with a stylized twin-tailed jester hood with gold bells, checkered purple-and-gold haori-tunic over light chainmail, mischievous smirk, holding a bell-tipped scepter",
  },
  nimue: {
    name: "นิมูเอ (Nimue / Lady of the Lake)",
    side: "good",
    palette: { primary: "#0284c7", secondary: "#67e8f9", accent: "#f0f9ff", hair: "#38bdf8", eyes: "#06b6d4", vfx: "#22d3ee" },
    vfx: "ukiyo-e translucent lake water ribbons and glowing lotus ripples",
    design: "Ethereal water spirit maiden, long flowing aqua-blue hair, luminous cyan eyes, layered translucent sea-foam and deep-blue kimono-gown with silver water-ripple motifs, floating gracefully",
  },
  knight: {
    name: "อัศวินโต๊ะกลม (Loyal Knight)",
    side: "good",
    palette: { primary: "#1d4ed8", secondary: "#e2e8f0", accent: "#fbbf24", hair: "#334155", eyes: "#2563eb", vfx: "#60a5fa" },
    vfx: "ukiyo-e crisp blue wind slashes and steel sparks",
    design: "Valiant young Camelot knight, neat dark hair, determined expression, classic silver plate armor with royal blue tabard and gold crest, gripping a steel longsword in ready stance",
  },

  // ==================== ฝ่ายอธรรม (EVIL) ====================
  mordred: {
    name: "มอร์เดร็ด (Mordred)",
    side: "evil",
    palette: { primary: "#7f1d1d", secondary: "#18181b", accent: "#ef4444", hair: "#18181b", eyes: "#dc2626", vfx: "#ef4444" },
    vfx: "ukiyo-e jagged crimson-black lightning and dark flames",
    design: "Rebellious dark prince, sharp spiky jet-black hair with crimson streaks, glowing blood-red eyes, jagged obsidian-and-crimson spiked armor with tattered dark red cloak, wielding dark sword Clarent",
  },
  morgana: {
    name: "มอร์กานา (Morgana)",
    side: "evil",
    palette: { primary: "#4c1d95", secondary: "#db2777", accent: "#1e1b4b", hair: "#1e1b4b", eyes: "#e879f9", vfx: "#c026d3" },
    vfx: "ukiyo-e swirling magenta-violet curse flames and raven feathers",
    design: "Alluring dark sorceress, long flowing midnight-purple hair, sharp glowing violet eyes, dark velvet and obsidian-gold gothic-haori dress with crow-feather collar, casting wicked arcane magic",
  },
  assassin: {
    name: "มือสังหาร (The Assassin)",
    side: "evil",
    palette: { primary: "#0f172a", secondary: "#dc2626", accent: "#475569", hair: "#09090b", eyes: "#f43f5e", vfx: "#991b1b" },
    vfx: "ukiyo-e razor-thin crimson shadow slashes and black smoke",
    design: "Lethal hooded shadow killer, sleek black stealth attire with crimson sash and half-face Oni-inspired dark mask, glowing red eyes under hood, dual-wielding curved dark daggers",
  },
  oberon: {
    name: "โอเบอรอน (Oberon)",
    side: "evil",
    palette: { primary: "#14532d", secondary: "#a855f7", accent: "#fde047", hair: "#d8b4fe", eyes: "#eab308", vfx: "#a855f7" },
    vfx: "ukiyo-e eerie violet-green fairy mist and glowing butterflies",
    design: "Enigmatic fae king, wavy pale lavender hair, golden slit-pupil eyes, antlered dark-wood crown, emerald-and-violet layered fae robes with thorny vine embroidery, eerie enigmatic smile",
  },
  agravain: {
    name: "อากราเวน (Agravain)",
    side: "evil",
    palette: { primary: "#3f3f46", secondary: "#991b1b", accent: "#a1a1aa", hair: "#27272a", eyes: "#f87171", vfx: "#b91c1c" },
    vfx: "ukiyo-e dark iron chains and crimson aura",
    design: "Cold ruthless knight, slicked-back black hair with sharp bangs, narrow calculating red-tinted eyes, dark gunmetal armor with crimson-trimmed high collar, gripping a notched iron broadsword",
  },
  accolon: {
    name: "แอคโคลอน (Accolon)",
    side: "evil",
    palette: { primary: "#1e3a5f", secondary: "#9f1239", accent: "#cbd5e1", hair: "#312e81", eyes: "#fb7185", vfx: "#e11d48" },
    vfx: "ukiyo-e dark crimson-indigo blade waves",
    design: "Cunning dark-hearted swordsman, windswept dark indigo hair, sly smirk, dark navy-and-burgundy battle haori over blackened steel armor, wielding a stolen enchanted sword",
  },
  morgause: {
    name: "มอร์กอส (Morgause)",
    side: "evil",
    palette: { primary: "#881337", secondary: "#fbbf24", accent: "#1f2937", hair: "#450a0a", eyes: "#f43f5e", vfx: "#fb7185" },
    vfx: "ukiyo-e poisonous rose thorns and crimson mist",
    design: "Regal scheming dark queen, long deep-burgundy hair with gold hairpin ornaments, sharp seductive eyes, wine-red and black silk royal robes with gold spiderweb-floral patterns, holding a golden goblet",
  },
  meleagant: {
    name: "เมเลียแกนต์ (Meleagant)",
    side: "evil",
    palette: { primary: "#292524", secondary: "#ea580c", accent: "#78716c", hair: "#57534e", eyes: "#f97316", vfx: "#f97316" },
    vfx: "ukiyo-e brutal ember bursts and dark ash winds",
    design: "Brutal warlord knight, wild ash-gray spiky hair, fierce scarred face, heavy blackened iron armor with charred orange-trimmed fur mantle, hefting a jagged battle axe-sword",
  },
  claudas: {
    name: "คลอดัส (King Claudas)",
    side: "evil",
    palette: { primary: "#451a03", secondary: "#ca8a04", accent: "#991b1b", hair: "#292524", eyes: "#eab308", vfx: "#d97706" },
    vfx: "ukiyo-e dark golden dust storms and crimson lightning",
    design: "Ambitious rival tyrant king, sharp dark hair with spiked iron-gold crown, stern arrogant glare, dark bronze-and-crimson royal warlord armor with heavy fur-lined cape",
  },
  vortigern: {
    name: "วอร์ติเกิร์น (Vortigern)",
    side: "evil",
    palette: { primary: "#18181b", secondary: "#b91c1c", accent: "#52525b", hair: "#e4e4e7", eyes: "#ef4444", vfx: "#991b1b" },
    vfx: "ukiyo-e monstrous dark-red dragon flames and black vortex",
    design: "Ancient usurper dark king, long wild silver-white hair, glowing demonic red eyes, imposing black dragon-scale armor with torn crimson war-cloak, radiating overwhelming dark aura",
  },
  annowre: {
    name: "แอนโนร์ (Annowre)",
    side: "evil",
    palette: { primary: "#134e4a", secondary: "#a21caf", accent: "#0f172a", hair: "#064e3b", eyes: "#e879f9", vfx: "#d946ef" },
    vfx: "ukiyo-e venomous jade-and-magenta fog and glowing talismans",
    design: "Sinister forest witch, dark emerald hair braided with bone-and-gold charms, piercing magenta eyes, dark teal and black layered shamanic robes, conjuring cursed purple-green flames",
  },
  minion: {
    name: "สมุนมอร์เดร็ด (Minion of Mordred)",
    side: "evil",
    palette: { primary: "#27272a", secondary: "#b91c1c", accent: "#71717a", hair: "#18181b", eyes: "#ef4444", vfx: "#dc2626" },
    vfx: "ukiyo-e dark shadow wisps and red sparks",
    design: "Ominous dark foot-soldier, dark iron half-helm with glowing red eyes peering from shadow, ragged crimson scarf over blackened armor, gripping a curved dark blade",
  },
};

/**
 * สร้าง Prompt สมบูรณ์สำหรับส่งเข้า Image Generator (สร้างภาพ public/cast/<id>.webp)
 */
export function buildPortraitPrompt(id) {
  const c = CHARACTERS[id];
  if (!c) throw new Error(`Unknown character id: ${id}`);
  return [
    `${STYLE_BIBLE.artDirection}.`,
    `${STYLE_BIBLE.portraitFraming}.`,
    `Character: ${c.design}.`,
    `Elemental VFX: ${c.vfx}.`,
    `Color palette accents: ${c.palette.primary}, ${c.palette.secondary}, ${c.palette.accent}.`,
  ].join(" ");
}

/**
 * สร้างรายการ Prompt ทั้งหมด 25 ตัวในรูปแบบ JSON Array (พร้อมส่งต่อเข้า Pipeline)
 */
export function exportAllPrompts() {
  return Object.keys(CHARACTERS).map((id) => ({
    id,
    file: `public/cast/${id}.webp`,
    name: CHARACTERS[id].name,
    side: CHARACTERS[id].side,
    palette: CHARACTERS[id].palette,
    prompt: buildPortraitPrompt(id),
  }));
}

// ตัวอย่างการใช้งานเมื่อรันด้วย Node.js: node anime_cast_spec.js
if (typeof process !== "undefined" && process.argv?.[1]?.endsWith("anime_cast_spec.js")) {
  console.log(JSON.stringify(exportAllPrompts(), null, 2));
}

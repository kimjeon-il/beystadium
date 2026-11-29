const mediaBeyKoreanNames = new Map([
  ["Virgo", "비르고"],
  ["Poison Virgo", "포이즌 비르고"],
  ["Burn Wolf", "번 울프"],
  ["Grand Capricorne", "그랜드 카프리콘"],
  ["Ray Cancer", "레이 캔서"],
  ["Rock Escolpio", "로크 에스콜피오"],
  ["Rock Orso", "로크 오르소"],
  ["Cyber Aquario", "사이버 아쿠아리오"]
]);

/** Localize displayed media usage without changing recorded names or combinations. */
export const characterBeyDisplayName = name => {
  const value = String(name || "").trim();
  for (const [english, korean] of mediaBeyKoreanNames) {
    if (value === english || value.startsWith(`${english} `)) return korean + value.slice(english.length);
  }
  return value;
};

/** Short labels for character displays; keep source combinations and edition IDs intact. */
export const characterBeyNames = character => [...new Set((character?.beys || [])
  .map(name => characterBeyDisplayName(name)
    .replace(/\s+(?:[A-Z]*\d+[A-Z][A-Z\d²³/:-]*|\d+-\d+[A-Z][A-Z\d]*|[A-Z]:[A-Z])(?=\s|$).*$/i, "")
    .replace(/[.·].*$/, ""))
  .filter(Boolean))];

export const characterBeyEntries = (character, { beyNamesById, mediaBeys }) => {
  const linked = new Map();
  const add = (name, id) => {
    const [label] = characterBeyNames({ beys: [name] });
    if (label) linked.set(label, linked.has(label) ? null : id);
  };
  const beyIds = character.beyIds || characterUsageGroups(character).flatMap(group => group.beyIds || []);
  for (const id of new Set(beyIds)) add(beyNamesById[id], id);
  for (const item of mediaBeys) {
    const name = `${item.name} ${item.combination}`;
    if (item.characterIds.includes(character.id) && character.beys?.includes(name)) add(name, item.id);
  }
  return characterBeyNames(character).map(label => ({ label, id: linked.get(label) }));
};

/** Preserve one identity while displaying only usage recorded for the chosen season. */
export const characterUsageGroups = character => {
  const groups = Array.isArray(character?.usages)
    ? character.usages
    : character?.additionalUsage && !Object.hasOwn(character, "season")
      ? []
      : [{ season: character?.season || "", beys: character?.beys || [], beyIds: character?.beyIds || [] }];
  return character?.additionalUsage
    ? [...groups, { ...character.additionalUsage, season: "" }]
    : groups;
};

const portraitSeasonOrder = ["metal-fight", "metal-fight-2", "metal-fight-4d", "metal-fight-zerog"];

/** Illustration dates do not establish an appearance or a toy usage. */
export const characterPortraits = character => (Array.isArray(character?.portraits) ? character.portraits : [])
  .filter(portrait => portraitSeasonOrder.includes(portrait.season) && portrait.image)
  .slice().sort((a, b) => portraitSeasonOrder.indexOf(a.season) - portraitSeasonOrder.indexOf(b.season));

export const characterPortraitImage = (character, season = "all") => {
  const portraits = characterPortraits(character);
  if (season === "all") return character?.image || portraits.at(-1)?.image || "";
  return portraits.find(portrait => portrait.season === season)?.image
    || (!portraits.length && character?.season === season ? character?.image : "") || "";
};

export const characterForSeason = (character, season = "all") => {
  if (season === "all") return character;
  const portraitFields = Array.isArray(character?.portraits) ? { image: characterPortraitImage(character, season) } : {};
  if (!Array.isArray(character?.usages)) return character?.season === season
    ? Object.keys(portraitFields).length ? { ...character, ...portraitFields } : character
    : null;
  const groups = characterUsageGroups(character).filter(group => group.season === season);
  if (!groups.length) return null;
  return {
    ...character,
    ...portraitFields,
    season,
    beys: [...new Set(groups.flatMap(group => group.beys || []))],
    beyIds: [...new Set(groups.flatMap(group => group.beyIds || []))]
  };
};

const classicBattleTypeLabels = { attack: "공격형", defense: "방어형", stamina: "지구형", balance: "균형형" };
const modernBattleTypeLabels = { attack: "어택형", defense: "디펜스형", stamina: "스태미나형", balance: "밸런스형" };
const catalogBattleTypeLabelsForSeries = series => series === "burst" || series === "x" ? modernBattleTypeLabels : classicBattleTypeLabels;

const burstSystems = {
  single: { label: "싱글레이어", partTypes: ["layer"] },
  dual: { label: "듀얼레이어", partTypes: ["duallayer"] },
  god: { label: "갓레이어", partTypes: ["godlayer"] },
  choz: { label: "초제트레이어", partTypes: ["chozlayer"] },
  gachi: { label: "진검레이어", partTypes: ["gachichip", "gachiweight", "gachibase", "gachilayer", "gachiupgrade"] },
  superking: { label: "슈퍼킹레이어", partTypes: ["superkingchip", "superkingring", "superkingchassis", "superkingupgrade"] },
  db: { label: "DB레이어", partTypes: ["dbcore", "dbblade", "dbarmor", "dblayer"] }
};

const battleTypeByLabel = new Map([classicBattleTypeLabels, modernBattleTypeLabels]
  .flatMap(labels => Object.entries(labels).map(([type, label]) => [label, type])));
const catalogBattleTypeForTerm = term => battleTypeByLabel.get(term);
const catalogBattleTypeQueryValue = term => classicBattleTypeLabels[catalogBattleTypeForTerm(term)] || term;
const catalogSearchQueryTerms = query => String(query || "").split(/[\s,]+/).map(term => term.trim()).filter(Boolean);

export {
  burstSystems,
  catalogBattleTypeLabelsForSeries,
  catalogBattleTypeForTerm,
  catalogBattleTypeQueryValue,
  catalogSearchQueryTerms,
  classicBattleTypeLabels,
  modernBattleTypeLabels
};

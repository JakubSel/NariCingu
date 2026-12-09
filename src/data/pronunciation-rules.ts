// Content of the "Pravidlá výslovnosti" tab. Order = order on the page (by importance).
// `id` is the stable anchor (#rule-<id>, route /pravidla/<id>); sections with `ruleId` are rules
// reported by the engine, so course words that use them are added to the examples automatically.

import type { RuleId } from '../lib/pronunciation';

export type RuleGroup = 'main' | 'details' | 'later';

export interface RuleExample {
  korean: string;
  meaning: string;
  note?: string;
  /** Counter-example: shows when the rule does NOT apply. */
  contrast?: boolean;
}

export interface RuleSection {
  id: string;
  ruleId?: RuleId;
  group: RuleGroup;
  /** Clear Slovak name (heading). */
  name: string;
  /** Linguistic term, shown in brackets. */
  term?: string;
  /** Short label for chips on words. */
  chip: string;
  when: string;
  what: string;
  examples: RuleExample[];
}

export const RULE_SECTIONS: RuleSection[] = [
  {
    id: 'final-seven',
    ruleId: 'final-seven',
    group: 'main',
    name: 'Koncová spoluhláska má len 7 zvukov',
    term: 'neutralizácia, 받침 대표음',
    chip: '7 koncoviek',
    when: 'Keď je spoluhláska na konci slabiky a nenasleduje po nej samohláska.',
    what:
      'Na konci slabiky môžu zaznieť len zvuky k, n, t, l, m, p, ŋ. ㄱ ㄲ ㅋ znejú ako k, ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ ako t, ㅂ ㅍ ako p. Ústa sa na koncovej spoluhláske zavrú, ale vzduch „nevybuchne“ – koncovka je krátka a tichá.',
    examples: [
      { korean: '부엌', meaning: 'kuchyňa', note: 'ㅋ na konci → k' },
      { korean: '앞', meaning: 'predok, vpredu', note: 'ㅍ na konci → p' },
      { korean: '밖', meaning: 'vonku', note: 'ㄲ na konci → k' },
      { korean: '낮', meaning: 'deň (denná doba)', note: 'ㅈ na konci → t' },
    ],
  },
  {
    id: 'liaison',
    ruleId: 'liaison',
    group: 'main',
    name: 'Presun do ďalšej slabiky',
    term: 'zreťazenie, 연음',
    chip: 'presun',
    when: 'Keď po spoluhláske na konci slabiky nasleduje slabika, ktorá začína nemým ㅇ.',
    what:
      'Koncová spoluhláska sa presunie na začiatok ďalšej slabiky a vysloví sa celá, nie oslabená: 옷이 znie o-ši, nie ot-i. Koncové ㅇ (ŋ) sa nepresúva nikdy.',
    examples: [
      { korean: '옷이', meaning: 'oblečenie (podmet)', note: 'ㅅ sa presunie celé ako s/š, nie ako t' },
      { korean: '꽃이', meaning: 'kvet (podmet)' },
      { korean: '한국어', meaning: 'kórejčina' },
      { korean: '사람이에요', meaning: 'je to človek' },
      { korean: '영어', meaning: 'angličtina', note: 'koncové ㅇ ostáva: jŏŋ-ŏ', contrast: true },
    ],
  },
  {
    id: 'nasalization',
    ruleId: 'nasalization',
    group: 'main',
    name: 'Zmena na nosovku',
    term: 'nazalizácia, 비음화',
    chip: 'nosovka',
    when: 'Keď sa koncový zvuk k, t alebo p stretne so ㄴ alebo ㅁ. Ide o zvuky, nie o písmená: k = ㄱ ㄲ ㅋ (ㄳ ㄺ), t = ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ, p = ㅂ ㅍ (ㅄ ㄿ).',
    what: 'Koncovka sa zmení na nosovku: k → ŋ, t → n, p → m. Ústa sa už chystajú na n / m, a tak sa nosovkou stane aj spoluhláska pred ním. Najprv platí pravidlo o 7 koncovkách (옷 → ot), až potom nosovka: 옷만 → [옫만] → [온만].',
    examples: [
      { korean: '입니다', meaning: 'je (formálne)' },
      { korean: '감사합니다', meaning: 'ďakujem' },
      { korean: '한국말', meaning: 'kórejčina (reč)' },
      { korean: '작년', meaning: 'minulý rok' },
      { korean: '있습니다', meaning: 'je, mám (formálne)' },
    ],
  },
  {
    id: 'tensing',
    ruleId: 'tensing',
    group: 'main',
    name: 'Napätá hláska',
    term: 'tenzifikácia, 경음화',
    chip: 'napätá',
    when: 'Keď po koncovom zvuku k, t alebo p nasleduje ㄱ ㄷ ㅂ ㅅ alebo ㅈ. Ide o zvuky, nie o písmená: k = ㄱ ㄲ ㅋ (ㄳ ㄺ), t = ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ, p = ㅂ ㅍ (ㅄ ㄿ).',
    what:
      'Nasledujúca spoluhláska sa vysloví napäto, ako keby bola zdvojená: ㄱ → ㄲ, ㄷ → ㄸ, ㅂ → ㅃ, ㅅ → ㅆ, ㅈ → ㅉ. Hrdlo je stiahnuté a bez výdychu. Často pracujú dve pravidlá za sebou: 옷장 → [옫장] (koncová ㅅ znie ako t) → [옫짱] (po t je ㅈ napäté).',
    examples: [
      { korean: '학교', meaning: 'škola' },
      { korean: '학생', meaning: 'študent' },
      { korean: '식당', meaning: 'reštaurácia' },
      { korean: '옷장', meaning: 'šatník', note: 'ㅅ na konci = t, po ňom napäté ㅈ' },
      { korean: '꽃집', meaning: 'kvetinárstvo', note: 'ㅊ na konci = t, po ňom napäté ㅈ' },
    ],
  },
  {
    id: 'aspiration',
    ruleId: 'aspiration',
    group: 'main',
    name: 'Spoluhláska s výdychom',
    term: 'aspirácia, 격음화',
    chip: 'výdych',
    when: 'Keď sa ㅎ stretne so ㄱ ㄷ ㅂ alebo ㅈ – je jedno, či je ㅎ prvé alebo druhé.',
    what: 'Obe hlásky sa spoja do jednej spoluhlásky s výdychom: ㄱ + ㅎ → kh, ㄷ + ㅎ → th, ㅂ + ㅎ → ph, ㅈ + ㅎ → čh.',
    examples: [
      { korean: '좋지만', meaning: 'je to dobré, ale' },
      { korean: '축하', meaning: 'blahoželanie' },
      { korean: '입학', meaning: 'nástup do školy' },
      { korean: '좋다', meaning: 'byť dobrý' },
    ],
  },
  {
    id: 'h-drop',
    ruleId: 'h-drop',
    group: 'main',
    name: 'Zánik a oslabenie ㅎ',
    term: 'ㅎ탈락',
    chip: 'tiché ㅎ',
    when: 'Keď je ㅎ na konci slabiky pred samohláskou, alebo keď stojí medzi ㄴ ㄹ ㅁ ㅇ a samohláskou.',
    what:
      'Koncové ㅎ pred samohláskou úplne zmizne: 좋아요 → čo-a-jo. Po ㄴ ㄹ ㅁ ㅇ sa ㅎ v rýchlej reči oslabí až stratí a spoluhláska pred ním sa presunie: 은행 → ŭ-neŋ. Túto podobu uvádzame ako „hovorovo“ – v pomalej, starostlivej reči sa h ešte počuje.',
    examples: [
      { korean: '좋아요', meaning: 'je to dobré, páči sa mi' },
      { korean: '괜찮아요', meaning: 'to je v poriadku' },
      { korean: '은행', meaning: 'banka' },
      { korean: '전화번호', meaning: 'telefónne číslo' },
      { korean: '일하다', meaning: 'pracovať' },
    ],
  },
  {
    id: 'lateralization',
    ruleId: 'lateralization',
    group: 'main',
    name: 'ㄴ + ㄹ = ll',
    term: 'lateralizácia, 유음화',
    chip: 'll',
    when: 'Keď sa ㄴ stretne so ㄹ (v akomkoľvek poradí).',
    what: 'Obe sa vyslovia ako ㄹ – vznikne dlhé „ll“.',
    examples: [
      { korean: '신라', meaning: 'Silla (staré kórejské kráľovstvo)' },
      { korean: '연락', meaning: 'kontakt, ozvať sa' },
      { korean: '설날', meaning: 'lunárny Nový rok' },
      { korean: '일년', meaning: 'jeden rok' },
    ],
  },
  {
    id: 'r-to-n',
    ruleId: 'r-to-n',
    group: 'main',
    name: 'ㄹ sa mení na ㄴ',
    term: 'nazalizácia ㄹ',
    chip: 'ㄹ → n',
    when: 'Keď ㄹ nasleduje po ㅁ, ㅇ alebo po koncovom k / p.',
    what: 'ㄹ sa vysloví ako n. Po k a p sa navyše aj tie zmenia na nosovku, takže sa menia obe hlásky: 국립 → kuŋ-nip.',
    examples: [
      { korean: '종로', meaning: 'Čongno (štvrť v Soule)' },
      { korean: '음료수', meaning: 'nápoj' },
      { korean: '정리', meaning: 'upratovanie' },
      { korean: '국립', meaning: 'národný, štátny' },
    ],
  },
  {
    id: 'palatalization',
    ruleId: 'palatalization',
    group: 'main',
    name: 'Zmäkčenie',
    term: 'palatalizácia, 구개음화',
    chip: 'zmäkčenie',
    when: 'Keď za koncovým ㄷ alebo ㅌ nasleduje 이.',
    what: 'ㄷ + 이 sa vysloví ako dži, ㅌ + 이 ako čhi. Podobne ako sa v slovenčine mäkčí d pred i.',
    examples: [
      { korean: '같이', meaning: 'spolu' },
      { korean: '해돋이', meaning: 'východ slnka' },
      { korean: '밭이', meaning: 'pole (podmet)' },
    ],
  },
  {
    id: 'ui-vowel',
    ruleId: 'ui-vowel',
    group: 'main',
    name: 'Tri výslovnosti 의',
    chip: '의',
    when: 'Samohláska ㅢ sa číta podľa toho, kde v slove stojí.',
    what:
      'Na začiatku slova bez spoluhlásky ako ŭi (의자). Inde v slove alebo po spoluhláske ako i (회의, 희망). Ako privlastňovacia častica „koho, čí“ (저의 = môj) ako e. Privlastňovaciu časticu aplikácia automaticky nerozpozná.',
    examples: [
      { korean: '의자', meaning: 'stolička', note: 'na začiatku slova: ŭi', contrast: true },
      { korean: '회의', meaning: 'porada, schôdza', note: 'v slove: i' },
      { korean: '희망', meaning: 'nádej', note: 'po spoluhláske: i' },
      { korean: '주의', meaning: 'pozor, pozornosť' },
    ],
  },
  {
    id: 'voicing',
    ruleId: 'voicing',
    group: 'details',
    name: 'Znelosť medzi samohláskami',
    chip: 'znelá',
    when: 'Keď ㄱ ㄷ ㅂ ㅈ stoja medzi samohláskami alebo po ㄴ ㄹ ㅁ ㅇ.',
    what: 'Znejú mäkko, takmer ako slovenské g, d, b, dž. Na začiatku slova sú neznelé (k, t, p, č) – preto má 바지 dve rôzne „b/p“: pa-dži.',
    examples: [
      { korean: '바지', meaning: 'nohavice' },
      { korean: '구두', meaning: 'elegantné topánky' },
      { korean: '고기', meaning: 'mäso' },
    ],
  },
  {
    id: 'r-l',
    group: 'details',
    name: 'ㄹ: r alebo l',
    chip: 'r / l',
    when: 'Podľa toho, kde ㄹ v slove stojí.',
    what: 'Na začiatku slova a medzi samohláskami znie ako r (러시아, 나라), na konci slabiky ako l (물). Dve ㄹ za sebou znejú ako ll (콜라).',
    examples: [
      { korean: '나라', meaning: 'krajina' },
      { korean: '물', meaning: 'voda' },
      { korean: '콜라', meaning: 'kola' },
      { korean: '러시아', meaning: 'Rusko' },
    ],
  },
  {
    id: 'ye-e',
    group: 'details',
    name: 'ㅖ po spoluhláske je e',
    chip: 'ㅖ → e',
    when: 'Keď ㅖ stojí po spoluhláske (nie po nemom ㅇ).',
    what:
      'Vyslovuje sa ako obyčajné e: 시계 → ši-ge. Samostatné 예 sa spisovne číta je (예요 → je-jo); vnútri slova, napríklad v 의자예요, ho ľudia v bežnej reči často vyslovujú len ako e.',
    examples: [
      { korean: '시계', meaning: 'hodiny' },
      { korean: '계산', meaning: 'účet, počítanie' },
    ],
  },
  {
    id: 'ae-e',
    group: 'details',
    name: 'ㅐ a ㅔ znejú rovnako',
    chip: 'ㅐ = ㅔ',
    when: 'Vždy.',
    what: 'V dnešnej kórejčine sa ㅐ aj ㅔ vyslovujú ako e. Líšia sa len v písme, takže pri každom slove si treba zapamätať, ktoré sa píše.',
    examples: [
      { korean: '개', meaning: 'pes' },
      { korean: '게', meaning: 'krab' },
      { korean: '배우', meaning: 'herec' },
      { korean: '네', meaning: 'áno' },
    ],
  },
  {
    id: 's-sh',
    group: 'details',
    name: 'ㅅ pred i znie ako š',
    chip: 'ㅅ → š',
    when: 'Keď po ㅅ / ㅆ nasleduje ㅣ alebo samohláska s j (ㅑ ㅕ ㅛ ㅠ).',
    what: 'ㅅ sa vysloví ako š, ㅆ ako napäté šš: 시장 → ši-džaŋ, 신문 → šin-mun.',
    examples: [
      { korean: '시장', meaning: 'trh' },
      { korean: '신문', meaning: 'noviny' },
      { korean: '커피숍', meaning: 'kaviareň' },
    ],
  },
  {
    id: 'double-final',
    ruleId: 'double-final',
    group: 'later',
    name: 'Dvojité koncové spoluhlásky',
    term: '겹받침',
    chip: 'dvojitá koncovka',
    when: 'Keď sú na konci slabiky napísané dve spoluhlásky.',
    what:
      'Pred spoluhláskou sa vysloví len jedna z nich (읽다 → ik-tta, 앉다 → an-tta). Pred samohláskou sa druhá presunie do ďalšej slabiky (읽어요 → il-gŏ-jo). Ktorá z dvoch zaznie, závisí od slova – zatiaľ stačia tieto príklady.',
    examples: [
      { korean: '읽다', meaning: 'čítať' },
      { korean: '읽어요', meaning: 'čítam' },
      { korean: '앉다', meaning: 'sadnúť si' },
      { korean: '앉아요', meaning: 'sadám si' },
      { korean: '없어요', meaning: 'nie je, nemám' },
      { korean: '많아요', meaning: 'je toho veľa' },
    ],
  },
  {
    id: 'n-insertion',
    ruleId: 'n-insertion',
    group: 'later',
    name: 'Vložené ㄴ',
    term: 'ㄴ 첨가',
    chip: 'vložené n',
    when: 'V niektorých zložených slovách, keď druhá časť začína na 이, 야, 여, 요 alebo 유.',
    what:
      'Pred samohlásku sa vloží n, ktoré môže zmeniť aj spoluhlásku pred ním: 꽃잎 → kkon-nip. Z písma sa to nedá spoľahlivo predpovedať, preto sú takéto slová v aplikácii zapísané ručne v zozname výnimiek.',
    examples: [
      { korean: '꽃잎', meaning: 'okvetný lístok' },
      { korean: '솜이불', meaning: 'vatová perina' },
    ],
  },
];

export const RULE_GROUPS: { id: RuleGroup; title: string; intro: string }[] = [
  { id: 'main', title: 'Hlavné pravidlá', intro: 'Tieto zmeny počuješ v takmer každej vete. Sú zoradené od najdôležitejšej.' },
  { id: 'details', title: 'Drobnosti', intro: 'Malé rozdiely medzi písmom a zvukom, ktoré sa oplatí poznať.' },
  { id: 'later', title: 'Na neskôr', intro: 'Prídu na rad pri ďalších lekciách – zatiaľ stačí o nich vedieť.' },
];

export const ruleSection = (id: string) => RULE_SECTIONS.find((r) => r.id === id || r.ruleId === id);

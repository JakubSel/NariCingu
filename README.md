# NariCingu – Korean for Slovak learners

**[English](#english) · [Slovensky](#slovensky)**

<a id="english"></a>

## 🇬🇧 English

A web application for Slovak learners of Korean, built around the beginner course *Nováčci 2.0*: its vocabulary,
grammar and pronunciation rules, **sentence exercises** with typical traps and an explanation after every answer,
plus **listening** training – telling ㄱ / ㄲ / ㅋ apart, understanding sound changes (한국말 → [한궁말]) and
understanding real speech.

**🌐 App: https://jakubsel.github.io/NariCingu/**

React + TypeScript + Vite + Tailwind CSS. No backend – content is stored in JSON files, progress in `localStorage`.

### Getting started

```bash
npm install
npm run dev        # development server
npm run validate   # validate content in public/data/*.json
npm test           # unit tests (pronunciation engine, grammar forms, exercises, vocabulary import, storage migration, content)
npm run build      # production build into dist/
npm run preview    # preview the build
npm run import-vocabulary   # rebuild src/data/vocabulary.json from the course word list (see below)
```

### Sections

| Section | Contents |
| --- | --- |
| **Prehľad** (Overview) | continue learning, daily plan, problem sounds and confusions, progress, statistics, day streak |
| **Hangul** | consonants, vowels, diphthongs – pronunciation, Slovak equivalent, examples, quiz |
| **Slovná zásoba** (Vocabulary) | the course word list by lesson: search, pronunciation (+ colloquial form), audio, rule chips, flashcards KR→SK / SK→KR, listening quizzes |
| **Gramatika** (Grammar) | grammar of the course lessons: pattern, explanation, form tables, examples with pronunciation, common mistakes, class notes (“Doplnok z hodiny”); topics used across lessons are grouped as “Doplnky z hodín”; chapter **Častice** (은/는, 이/가, 을/를, 에서, 의, 도, 만, (으)로, …) with a glossary of terms, a particle picker and the “Rozober vetu” sentence breakdown; chapter **Slovesá** (stem, 아요/어요, 안, formal endings) with a verb conjugator |
| **Cvičenia** (Exercises) | sentence exercises with traps: 8 types (is it correct?, fill the gap, pick the translation, near or far, build the sentence from tiles, find the mistake, read and answer with a picture, transform), chosen by lesson, vocabulary scope and type; feedback after every answer (why, pronunciation with rule chips, audio, grammar link), mistake statistics per trap; **Častice** = a particle-only drill with six more types; **Slovesá** = a verb drill with six more types |
| **Pravidlá výslovnosti** (Pronunciation rules) | every sound-change rule with examples from the course, a “Vyskúšaj” input that transcribes any word |
| **Precvičovanie** (Practice) | three sub-sections: pronunciation trainer (ㄱㄲㅋ, ㄷㄸㅌ …), listening training (5 types × 3 levels), handwriting |
| **Príbehy** (Stories) | short Korean stories with a real voice: the current sentence is highlighted, click a sentence to jump, repeat a sentence, speed 0.75–1.25×, Slovak translation and pronunciation notes |

Quizzes adapt to the learner: sounds you get wrong appear more often. After a mistake, the correct sound
and your choice are played back to back for comparison. Mistakes can be repeated right away.

### Audio

By default the browser’s speech synthesis is used (`speechSynthesis`, `ko-KR`). Chrome or Edge work best.
To use your own recordings, put them into `public/audio/` and add an `audio` field to the item in JSON:

```json
{ "ko": "달", "sk": "mesiac", "char": "ㄷ", "audio": "audio/dal.mp3" }
```

If a recording is missing or fails to load, speech synthesis is used automatically.

### Stories

Stories are made in the separate Korean Story Lab app. Each story is `storyNNN.json` + `storyNNN.mp3`
in `public/stories/`, listed in `public/stories/index.json`. To add or update stories:

```bash
npm run sync-stories -- C:/path/to/korean-story-lab/data/stories                # the whole folder
npm run sync-stories -- C:/path/to/korean-story-lab/data/stories/story005.json  # a single story
npm run sync-stories                                                            # only rebuild index.json
```

The script copies each JSON with its MP3 (skipping `demo.*` and stories tagged `demo`) and rebuilds
`index.json` from the files in `public/stories/`. Only stories whose MP3 exists are listed.
Don't edit `index.json` by hand.

### Adding a course lesson

**Vocabulary.** The course word list is a private text file in `content/` (git-ignored, never committed).
Format: a lesson number line (`8`) followed by a `=====` line, then either two lines per word (Korean, meaning)
or one line per word (`백화점 obchodní dům`). Lines like `Image: …` are ignored.

1. Copy the new list from the handout PDF in `content/` into the `.txt` file, as a new section in the same
   format (the PDFs are scanned: check the Korean for OCR typos). Neither file is ever committed.
2. Add Slovak meanings to `src/data/vocabulary.sk.json` (keyed by the Korean word). Set `"type"` for
   countries (`country`), professions (`profession`), adjectives (`adjective`) and non-nouns (`other`). Verbs
   ending in 다 are detected automatically – except words like 캐나다, which need `"type": "country"`. Verbs and
   adjectives get a `head` (the conjugated word: 잘 지내다 → 지내다) for the verb engine.
3. Run `npm run import-vocabulary` (Node ≥ 22.18; optionally pass the path to the `.txt`). It writes
   `src/data/vocabulary.json` and lists words without a Slovak translation (those fall back to the source meaning).
4. Run `npm test` and commit `src/data/vocabulary.json` and `src/data/vocabulary.sk.json`.

Word ids are derived from content (`lesson-<n>:<korean>`), so adding words never resets anyone's progress.
Lesson *n* is the handout “Slovná zásoba *n*”, taught in week *n* + 3 (`LESSON_WEEK_OFFSET` in `src/strings/sk.ts`).

**Grammar.** Topics are data in `src/data/grammar/topics.ts` (types in `types.ts`): `id`, `lesson`, `title`,
`pattern`, `explanation`, `formRules` (tables), `examples` (each with a stable `id`), `commonMistakes`,
`relatedVocabularyIds`, `relatedRuleIds`. Pronunciation of examples is generated, not stored. Write original
explanations and examples – do not copy textbook text. `npm test` checks that every referenced word and rule exists.
Topic and example ids are stable (exercise items reference them): never rename or renumber them.
`lesson: null` puts a topic into the “Doplnky z hodín” group (class additions used across many lessons).

**Class notes** (“Doplnok z hodiny”) are in `src/data/grammar/notes.ts`: `id`, `topicId`, `lesson` (or `null`),
`title`, `body` (paragraphs), optional `table`. They are shown as a separate box in the topic and as feedback in
exercises (items and traps can point to a note via `noteId`). Ids are anchors (`note-<id>`) – don't rename them.

### Exercises (Cvičenia)

Pure logic lives in `src/lib/exercises/`, data in `src/data/exercises/`, UI in `src/features/exercises/`.

- **Model** (`types.ts`): an item holds a correct sentence split into segments (`Seg`: word / particle written
  together with the previous one, optional word reference) plus *slots* – positions where a plausible wrong form
  can go. Every wrong form carries a **trap id**. One item can be asked as several exercise types
  (`questions.ts` derives judge / fill / translate / build / error questions from a sentence item; scene items add
  “Blízko alebo ďaleko”; answer and transform items have their own types). Every item lists all accepted variants
  (word orders, 이건 / 이것은, 뭐 / 무엇 …), and tests make sure no wrong option equals an accepted one.
- **Forms** are never hardcoded: particles, copula, demonstrative contractions and verb endings come from
  `src/lib/grammar/forms.ts` (also used by the particle helper in Gramatika).
- **Generators** (`generators.ts`) build sentences per topic from templates, the vocabulary in the chosen scope and
  the selected names, in both registers (해요체 / 합쇼체) where the topic has them. `TOPIC_TEMPLATES` maps topic ids
  to templates.
- **Sessions** (`session.ts`): topics come from the selected lessons (+ “Doplnky z hodín”); exercise types rotate;
  items are weighted by the learner's mistakes per trap and per item (`naricingu:exercises:v1`).

How to add …

- **a grammar topic for exercises**: add the topic to `topics.ts` (see above), then a template in `generators.ts`
  (use `SB.withParticle` and the helpers in `forms.ts`; set slots with trap ids) and register it in
  `TOPIC_TEMPLATES`. Hand-written items alone are enough for a start.
- **hand-written items**: `src/data/exercises/items.ts`. Compact notation: tokens separated by spaces, `+` = written
  together with the previous token, `_` = a space inside one tile:
  ```ts
  { topicId: 'itda-eopda', n: 4, register: 'polite', sk: 'Mina má dáždnik.',
    ko: '미나_씨 +는 우산 +이 있어요', end: '.',
    slots: [[3, '+가', 'ending-subject'], [3, '+이에요', 'copula-vs-itda', 2]],  // [index, wrong form, trap, replaced segments?, note?]
    variants: [], why: 'Majiteľ dostane 는, vec 이: 우산이 있어요.' }
  ```
  Ids are `h:<topic>:<n>` – add new numbers, never renumber. Write original sentences, not textbook ones.
- **a trap**: add the id to `TRAP_IDS` and an entry (short title, Slovak explanation, topic, optional note) in
  `src/data/exercises/traps.ts`. Trap ids are stored in users' statistics – never rename them.
- **extra words** (words outside the course for exercise sentences): `src/data/extra-words.json` (`korean`, Slovak
  `meaning`), then give them semantic tags in `src/data/exercises/lexicon.ts` (`WORD_TAGS`) so generators can use
  them, and optionally a picture (`PICTURES`, OpenMoji code). Slovak forms the generators need (gender, “v …”,
  “z …”) are in `src/data/exercises/slovak.ts`. Extra words never count towards vocabulary progress; at most one
  appears per sentence and never as the tested element, and only when the setting “Neznáme slová v cvičeniach” is on.
- **names**: `src/data/exercises/names.ts` (name sets selectable in Settings). A person can carry facts
  (nationality, profession); generators then only state true facts about them, positive and negative.
- **pictures**: OpenMoji black SVGs (CC BY-SA 4.0) in `src/assets/openmoji/`, see the README there. No remote images.

### Particles (Častice)

The chapter is data: `src/data/grammar/chapters.ts` lists its pages, links to topics elsewhere and particles still to
come; the pages are ordinary grammar topics with `chapter: 'castice'` (`src/data/grammar/particles.ts` and
`particles-more.ts`; 은/는 and 을/를 stay in `topics.ts`, 에서 in `lesson8.ts`, because they belong to lessons). The chapter
glossary (term → particle → Korean name → rough Slovak case) is `glossary` in `chapters.ts`; the class note
`particles-cases` maps particles to Slovak cases (Slovak numbering: 5 = lokál, 6 = inštrumentál). Example `parts` (compact notation) enable the breakdown and word
popovers. Particle items are in `src/data/exercises/particle-items.ts` (ids `p:<slug>`), the generators, questions and
checks in `src/lib/exercises/particles.ts`, the sentence breakdown in `src/lib/grammar/breakdown.ts`.

- Lesson sessions contain at most 30 % particle items (`PARTICLE_SHARE`), only with particles introduced by the
  selected lessons (`PARTICLE_LESSON`). Notes-only sessions use the latest `knownFrom` of the notes topics –
  set it on every new `lesson: null` topic outside a chapter. With “Častice” on, the session has nothing else.
- Wrong forms of 은/는, 이/가, 을/를 are added automatically. 은/는 ↔ 이/가 and 을/를 → 은/는 are grammatical, so they are
  wrong only in “Podľa situácie” items, where the context decides. In tile building they are accepted and explained
  (`src/lib/exercises/nuance.ts`).

To add another particle (e.g. 도):

1. **Form**: if it depends on 받침, add it to `PARTICLES` in `src/lib/grammar/forms.ts`; for the picker add a row in
   `ParticlePicker.tsx`.
2. **Page**: add a topic to `src/data/grammar/particles-more.ts`, put its id into `pages` in `chapters.ts` and remove the
   particle from `reserved` (or from `links`, if the topic lived elsewhere).
3. **Breakdown**: map the particle to a role in `PARTICLE_ROLE` (`breakdown.ts`). A new role also needs a label in
   `sk.ts`, a style in `SentenceBreakdown.tsx`, and an entry in `SENTENCE_ROLES` if learners should assign it.
4. **Items**: extend `ParticleRole` (`types.ts`), then `PARTICLE_LESSON` and `ENDING_TRAP` (`particles.ts`); add items
   to `particle-items.ts` and, if useful, a generator. If swapping it with another particle is grammatical, add a note
   to `NOTES` in `nuance.ts`.
5. **Traps**: reuse an existing trap id when it covers the concept; otherwise add one to `traps.ts`.
6. Run `npm test`.

### Verbs (Slovesá)

The conjugation engine is `src/lib/verbs/conjugate.ts` – pure functions, no UI. `conjugate(dictionary, form)`
returns the stem, the result, the steps (`VerbStep`) and the rules used; `acceptedForms` adds correct but unusual
forms (보아요, 마시어요 – accepted with a note, never used as distractors); `wrongForms` lists typical wrong forms with
their trap id (가아요, 먹아요, 하아요, 먹다 in a sentence …). `src/lib/verbs/index.ts` adds the pronunciation. Golden
tests are in `conjugate.test.ts`. Slovak names of rules, steps and forms are in `src/strings/verbs.ts`.

- **Regular verbs** need nothing: the stem's last vowel decides (ㅏ/ㅗ → 아요, 하 → 해요, else 어요), contractions
  follow from the vowels.
- **Irregular verbs**: ㅡ, ㄹ and 르 verbs are recognised from the stem (a 르 verb that behaves like ㅡ, e.g. 따르다,
  goes to `REU_AS_EU`). For ㅂ, ㄷ and ㅅ the stem does not decide: add an irregular verb to `IRREGULAR_VERBS` with
  its kind (`b`, `d`, `s`) and a regular one (입다, 받다, 웃다 …) to `REGULAR_VERBS`; a verb in neither list gets a
  “check the dictionary” warning in the helper. Rules not taught yet stay out of `TAUGHT_RULES`; exercises skip such forms
  (that is why 알다 has no formal items). Add a golden test for every new verb.
- **Course verbs** come from the vocabulary (`type` verb / adjective, `head`). For sentence items add the Slovak
  3rd person to `VERB_SK` in `src/data/exercises/slovak.ts` (clitics first: `sa učí taekwondo`) and, for 에서,
  the places to `ACTIVITIES_AT`.
- **Practice verbs** (from class examples, not in the vocabulary) are in `src/data/exercises/practice-verbs.ts` with
  their meaning in `extra-words.json`; they never count towards progress and make at most 30 % of the drill
  (`PRACTICE_SHARE`).
- **Exercises**: `src/lib/exercises/verbs.ts` (pool, six `v-*` types, checks). Lesson sessions from lesson 7 on
  contain at most 30 % verb items (`VERB_SHARE`; 25 % + 25 % when particles are mixed in too).
- **Formal forms** (-ㅂ니다 / -습니다 of other verbs than 이다 / 있다 / 없다) are a class addition behind the setting
  “Formálne tvary slovies” (`formalVerbs`, off by default). Topics in `VERB_DRILL_TOPICS` (`generators.ts`) produce
  formal items only when it is on.

### Pronunciation engine

`src/lib/pronunciation/` turns Hangul into a Slovak-friendly transcription (`학생` → `hak-sseŋ`) and reports which
rules changed the sound. It is pure and dependency-free (the import script uses it too) and it is the only place
with pronunciation logic – Vocabulary, Grammar and the Rules tab all call it.

```ts
import { pronounce } from './lib/pronunciation';
pronounce('은행'); // { pronunciation: 'ŭn-heŋ', alt: 'ŭ-neŋ', hangul: '은행', rules: ['h-drop'] }
```

- Rules apply inside a word (space-separated chunk), never across spaces, in this order: ㅎ (aspiration, h-drop),
  palatalization, liaison incl. double finals → neutralization to 7 finals → ㄹ assimilation → nasalization →
  tensing → Latin transcription (voicing, ㄹ r/l, ㅅ → š, ㅖ → e, ㅢ).
- `alt` is the colloquial form when it differs (ㅎ weakened after ㄴ ㄹ ㅁ ㅇ).
- Rule ids (`final-seven`, `liaison`, `nasalization`, `tensing`, `aspiration`, `h-drop`, `lateralization`,
  `r-to-n`, `palatalization`, `ui-vowel`, `voicing`, `double-final`, `n-insertion`) are stable. Their texts are in
  `src/data/pronunciation-rules.ts`; `#/pravidla/<id>` links to a rule.
- **Overrides** for sounds that spelling does not predict (Sino-Korean tensing like 물가, ㄴ insertion like 꽃잎,
  거 after 누구 / 제 in 거예요 → 꺼예요)
  go to `src/data/pronunciation-overrides.json` and win over the engine. Prefer `respell` (the pronounced form in
  Hangul): it still works with particles (태권도 → 태꿘도 also gives 태권도를 → the-kkwŏn-do-rŭl).
  `pronunciation` / `alt` set an exact transcription for that exact word. Re-run `npm run import-vocabulary` afterwards.
- Golden tests: `src/lib/pronunciation/engine.test.ts`.

### Progress

Stored in `localStorage` (`naricingu:progress:v1`, `naricingu:settings`, `naricingu:stories:v1` for stories,
`naricingu:exercises:v1` for the exercise setup and mistake statistics). In Settings you can download
a backup, load it on another device, or reset your progress.

Storage is versioned (`naricingu:schemaVersion`). `src/lib/storage/migrate.ts` runs once before any store loads
(first import in `main.tsx`): it saves a snapshot of the old keys (`naricingu:backup:pre-v2`), rewrites saved links
to the new routes, maps old vocabulary progress to course word ids by Korean word, and moves anything that cannot
be mapped to `naricingu:legacy` – nothing is deleted. Migrations run step by step and each step writes its version
only on success: schema 2 is the course restructure above, schema 3 adds the exercise settings (name set, unknown
words) to existing settings without overwriting anything (snapshot `naricingu:backup:pre-v3`), schema 4 adds the particle options to the exercise setup (snapshot
`naricingu:backup:pre-v4`), schema 5 adds the verb options to the setup and `formalVerbs: false` to the settings
(snapshot `naricingu:backup:pre-v5`). Backups (format 6)
include the legacy data and the exercise statistics; older backup files are migrated on import. Old routes
(`#/trener`, `#/asimilacia/…`, `#/slovicka`, …) redirect to the new tabs.

### License

© 2026 JakubSel. All rights reserved. The source code is public for viewing only – it may not be used,
copied, modified or distributed without the author’s written permission. Using the
[app](https://jakubsel.github.io/NariCingu/) for personal learning is permitted. See [LICENSE](LICENSE) for details.

Third-party assets: the exercise pictures in `src/assets/openmoji/` are [OpenMoji](https://openmoji.org/) emojis,
licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) – that license applies to those files.

---

<a id="slovensky"></a>

## 🇸🇰 Slovensky

### NariCingu – kórejčina pre Slovákov

Webová aplikácia pre slovenských študentov kórejčiny postavená na kurze pre začiatočníkov *Nováčci 2.0*:
jeho slovíčka, gramatika a pravidlá výslovnosti, **cvičenia s vetami** s typickými pascami a vysvetlením po každej
odpovedi, k tomu tréning **sluchu** – rozlíšiť ㄱ / ㄲ / ㅋ, pochopiť zvukové zmeny (한국말 → [한궁말]) a rozumieť
skutočnej reči.

**🌐 Aplikácia: https://jakubsel.github.io/NariCingu/**

React + TypeScript + Vite + Tailwind CSS. Bez backendu – obsah je v JSON súboroch, pokrok v `localStorage`.

### Spustenie

```bash
npm install
npm run dev        # vývojový server
npm run validate   # kontrola obsahu v public/data/*.json
npm test           # testy (výslovnosť, gramatické tvary, cvičenia, import slovíčok, migrácia pokroku, obsah)
npm run build      # produkčný build do dist/
npm run preview    # náhľad buildu
npm run import-vocabulary   # znova vytvorí src/data/vocabulary.json zo zoznamu slovíčok kurzu
```

Ako pridať lekciu (slovíčka, gramatiku, doplnky z hodín), cvičenia a ako funguje prepis výslovnosti, popisuje
anglická časť (*Adding a course lesson*, *Exercises*, *Pronunciation engine*).

### Sekcie

| Sekcia | Čo obsahuje |
| --- | --- |
| **Prehľad** | pokračovanie, denný plán, problematické zvuky a zámeny, pokrok, štatistiky, séria dní |
| **Hangul** | spoluhlásky, samohlásky, dvojhlásky – výslovnosť, slovenský ekvivalent, príklady, kvíz |
| **Slovná zásoba** | slovíčka kurzu podľa lekcií: vyhľadávanie, výslovnosť (aj hovorová), zvuk, pravidlá výslovnosti, kartičky KR→SK / SK→KR, kvízy počúvania |
| **Gramatika** | gramatika z lekcií kurzu: vzor, vysvetlenie, tabuľky tvarov, príklady s výslovnosťou, časté chyby, doplnky z hodín; kapitola **Častice** (은/는, 이/가, 을/를, 에서, 의, 도, 만, (으)로, …) so slovníčkom pojmov, pomocníkom a rozborom viet; kapitola **Slovesá** s časovaním slovies |
| **Cvičenia** | vety s pascami: 8 typov cvičení (je veta správna?, doplň, vyber preklad, blízko alebo ďaleko, poskladaj vetu, nájdi chybu, prečítaj a odpovedz, premeň vetu) podľa lekcií, slovnej zásoby a typu; po každej odpovedi vysvetlenie, výslovnosť, zvuk a odkaz na gramatiku; štatistika najčastejších chýb; voľba **Častice** = len cvičenia na častice (šesť ďalších typov); voľba **Slovesá** = cvičenia na časovanie (šesť typov), formálne tvary sa zapínajú v Nastaveniach |
| **Pravidlá výslovnosti** | všetky zvukové zmeny s príkladmi zo slovíčok kurzu, pole „Vyskúšaj“ pre ľubovoľné slovo |
| **Precvičovanie** | tri časti: tréner výslovnosti (ㄱㄲㅋ, ㄷㄸㅌ …), tréning počúvania (5 typov × 3 úrovne), písanie rukou |
| **Príbehy** | krátke kórejské príbehy s ozajstným hlasom: zvýraznená aktuálna veta, skok na vetu kliknutím, opakovanie vety, rýchlosť 0,75–1,25×, slovenský preklad a poznámky k výslovnosti |

Kvízy sa prispôsobujú: zvuky, pri ktorých sa mýliš, sa objavujú častejšie. Po chybe sa automaticky
prehrá správny zvuk a tvoja voľba za sebou na porovnanie. Chyby sa dajú hneď zopakovať.

### Zvuk

Predvolene sa používa syntéza reči prehliadača (`speechSynthesis`, `ko-KR`). Najlepšie funguje Chrome alebo Edge.
Ak chceš použiť vlastné nahrávky, ulož ich do `public/audio/` a pridaj k položke v JSON pole `audio`:

```json
{ "ko": "달", "sk": "mesiac", "char": "ㄷ", "audio": "audio/dal.mp3" }
```

Ak nahrávka chýba alebo sa nenačíta, automaticky sa použije syntéza reči.

### Príbehy

Príbehy vznikajú v samostatnej aplikácii Korean Story Lab. Každý príbeh je `storyNNN.json` + `storyNNN.mp3`
v `public/stories/` a zoznam je v `public/stories/index.json`. Pridanie alebo aktualizácia:

```bash
npm run sync-stories -- C:/cesta/ku/korean-story-lab/data/stories                # celý priečinok
npm run sync-stories -- C:/cesta/ku/korean-story-lab/data/stories/story005.json  # jeden príbeh
npm run sync-stories                                                             # len prepočítať index.json
```

Skript skopíruje každý JSON aj s MP3 (vynechá `demo.*` a príbehy so štítkom `demo`) a znova vytvorí
`index.json` zo súborov v `public/stories/`. V zozname sú len príbehy, ktorých MP3 existuje.
`index.json` neupravuj ručne.

### Pokrok

Ukladá sa v `localStorage` (`naricingu:progress:v1`, `naricingu:settings`, pri príbehoch `naricingu:stories:v1`,
pri cvičeniach `naricingu:exercises:v1`). V Nastaveniach sa dá stiahnuť záloha, načítať ju na inom zariadení alebo
pokrok vymazať.

Obrázky v cvičeniach sú z projektu [OpenMoji](https://openmoji.org/) (licencia CC BY-SA 4.0).

### Licencia

© 2026 JakubSel. Všetky práva vyhradené. Kód je verejný iba na nahliadnutie – bez písomného súhlasu
autora ho nie je dovolené používať, kopírovať, upravovať ani šíriť. Používanie
[aplikácie](https://jakubsel.github.io/NariCingu/) na osobné učenie je povolené. Podrobnosti v [LICENSE](LICENSE).

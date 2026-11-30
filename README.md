# NariCingu – Korean Pronunciation Trainer

**[English](#english) · [Slovensky](#slovensky)**

<a id="english"></a>

## 🇬🇧 English

A web application for Slovak learners of Korean, built around the beginner course *Nováčci 2.0*: its vocabulary,
grammar and pronunciation rules, plus **listening** training – telling ㄱ / ㄲ / ㅋ apart, understanding sound
changes (한국말 → [한궁말]) and understanding real speech.

**🌐 App: https://jakubsel.github.io/NariCingu/**

React + TypeScript + Vite + Tailwind CSS. No backend – content is stored in JSON files, progress in `localStorage`.

### Getting started

```bash
npm install
npm run dev        # development server
npm run validate   # validate content in public/data/*.json
npm test           # unit tests (pronunciation engine, vocabulary import, storage migration, content)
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
| **Gramatika** (Grammar) | grammar of the course lessons: pattern, explanation, form tables, examples with pronunciation, common mistakes; particle helper (은/는, 이/가, 이에요/예요 …) |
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

1. Add the new section to the `.txt` file in `content/`.
2. Add Slovak meanings to `src/data/vocabulary.sk.json` (keyed by the Korean word). Set `"type"` for
   countries (`country`), professions (`profession`) and non-nouns (`other`). Verbs ending in 다 are detected
   automatically – except words like 캐나다, which need `"type": "country"`.
3. Run `npm run import-vocabulary` (Node ≥ 22.18; optionally pass the path to the `.txt`). It writes
   `src/data/vocabulary.json` and lists words without a Slovak translation (those fall back to the source meaning).
4. Run `npm test` and commit `src/data/vocabulary.json` and `src/data/vocabulary.sk.json`.

Word ids are derived from content (`lesson-<n>:<korean>`), so adding words never resets anyone's progress.
Lesson *n* is the handout “Slovná zásoba *n*”, taught in week *n* + 3 (`LESSON_WEEK_OFFSET` in `src/strings/sk.ts`).

**Grammar.** Topics are data in `src/data/grammar/topics.ts` (types in `types.ts`): `id`, `lesson`, `title`,
`pattern`, `explanation`, `formRules` (tables), `examples` (each with a stable `id`), `commonMistakes`,
`relatedVocabularyIds`, `relatedRuleIds`. Pronunciation of examples is generated, not stored. Write original
explanations and examples – do not copy textbook text. `npm test` checks that every referenced word and rule exists.
Topic and example ids are stable (future exercises will reference them): never rename or renumber them.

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
- **Overrides** for sounds that spelling does not predict (Sino-Korean tensing like 물가, ㄴ insertion like 꽃잎)
  go to `src/data/pronunciation-overrides.json` and win over the engine. Prefer `respell` (the pronounced form in
  Hangul): it still works with particles (태권도 → 태꿘도 also gives 태권도를 → the-kkwŏn-do-rŭl).
  `pronunciation` / `alt` set an exact transcription for that exact word. Re-run `npm run import-vocabulary` afterwards.
- Golden tests: `src/lib/pronunciation/engine.test.ts`.

### Progress

Stored in `localStorage` (`naricingu:progress:v1`, `naricingu:settings`, `naricingu:stories:v1` for stories). In Settings you can download
a backup, load it on another device, or reset your progress.

Storage is versioned (`naricingu:schemaVersion`). `src/lib/storage/migrate.ts` runs once before any store loads
(first import in `main.tsx`): it saves a snapshot of the old keys (`naricingu:backup:pre-v2`), rewrites saved links
to the new routes, maps old vocabulary progress to course word ids by Korean word, and moves anything that cannot
be mapped to `naricingu:legacy` – nothing is deleted. Backups (format 3) include the legacy data; older backup files
are migrated on import. Old routes (`#/trener`, `#/asimilacia/…`, `#/slovicka`, …) redirect to the new tabs.

### License

© 2026 JakubSel. All rights reserved. The source code is public for viewing only – it may not be used,
copied, modified or distributed without the author’s written permission. Using the
[app](https://jakubsel.github.io/NariCingu/) for personal learning is permitted. See [LICENSE](LICENSE) for details.

---

<a id="slovensky"></a>

## 🇸🇰 Slovensky

### NariCingu – tréner kórejskej výslovnosti

Webová aplikácia pre slovenských študentov kórejčiny postavená na kurze pre začiatočníkov *Nováčci 2.0*:
jeho slovíčka, gramatika a pravidlá výslovnosti, k tomu tréning **sluchu** – rozlíšiť ㄱ / ㄲ / ㅋ, pochopiť
zvukové zmeny (한국말 → [한궁말]) a rozumieť skutočnej reči.

**🌐 Aplikácia: https://jakubsel.github.io/NariCingu/**

React + TypeScript + Vite + Tailwind CSS. Bez backendu – obsah je v JSON súboroch, pokrok v `localStorage`.

### Spustenie

```bash
npm install
npm run dev        # vývojový server
npm run validate   # kontrola obsahu v public/data/*.json
npm test           # testy (výslovnosť, import slovíčok, migrácia pokroku, obsah)
npm run build      # produkčný build do dist/
npm run preview    # náhľad buildu
npm run import-vocabulary   # znova vytvorí src/data/vocabulary.json zo zoznamu slovíčok kurzu
```

Ako pridať lekciu (slovíčka, gramatiku) a ako funguje prepis výslovnosti, popisuje anglická časť
(*Adding a course lesson*, *Pronunciation engine*).

### Sekcie

| Sekcia | Čo obsahuje |
| --- | --- |
| **Prehľad** | pokračovanie, denný plán, problematické zvuky a zámeny, pokrok, štatistiky, séria dní |
| **Hangul** | spoluhlásky, samohlásky, dvojhlásky – výslovnosť, slovenský ekvivalent, príklady, kvíz |
| **Slovná zásoba** | slovíčka kurzu podľa lekcií: vyhľadávanie, výslovnosť (aj hovorová), zvuk, pravidlá výslovnosti, kartičky KR→SK / SK→KR, kvízy počúvania |
| **Gramatika** | gramatika z lekcií kurzu: vzor, vysvetlenie, tabuľky tvarov, príklady s výslovnosťou, časté chyby; pomocník pre častice (은/는, 이/가, 이에요/예요 …) |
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

Ukladá sa v `localStorage` (`naricingu:progress:v1`, `naricingu:settings`, pri príbehoch `naricingu:stories:v1`). V Nastaveniach sa dá
stiahnuť záloha, načítať ju na inom zariadení alebo pokrok vymazať.

### Licencia

© 2026 JakubSel. Všetky práva vyhradené. Kód je verejný iba na nahliadnutie – bez písomného súhlasu
autora ho nie je dovolené používať, kopírovať, upravovať ani šíriť. Používanie
[aplikácie](https://jakubsel.github.io/NariCingu/) na osobné učenie je povolené. Podrobnosti v [LICENSE](LICENSE).

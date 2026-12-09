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
| **Cvičenia** (Exercises) | sentence exercises with traps: 10 types (is it correct?, fill the gap, pick the translation, what does the sentence mean?, near or far, build the sentence from tiles, find the mistake, read and answer with a picture, transform, build from syllables), chosen by topic, vocabulary scope and type, limited to what was taught up to the lesson set in „Prebraté po lekciu“; feedback after every answer (why, pronunciation with rule chips, audio, grammar link), mistake statistics per trap, „Nahlásiť problém“ under every question; **Častice** = a particle-only drill with six more types; **Slovesá** = a verb drill with six more types; **Obrázky** (“Čo je na obrázku”) = questions about mini-scenes drawn from a picture (where is it, what is there, near / far, what does the teacher say); **Scénky** = chat dialogues with animated characters, sympathy hearts, easy (choose) or hard (build) answers, an optional Slovak translation, optional TWICE role-play |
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
- **Generators** (`generators.ts`) build sentences per topic from templates, the selected words and the selected
  names, in both registers (해요체 / 합쇼체) where the topic has them. `TOPIC_TEMPLATES` maps topic ids to templates.
- **Setup** (`context.ts` `ExerciseSetup`, stored per device in `naricingu:exercises:v1`): the learner picks
  *topics* (“Čo chcem precvičiť”) and *words* (“Ktoré slovíčka”: lessons × word groups × “viem / ešte neviem”),
  independently of lesson numbers. `GenContext.words` is the resulting set of word refs; the `Picker` draws only from
  it, so a topic never silently falls back to other words. The page shows three numbered sections (topics, words,
  exercise types) – steps with Späť / Ďalej on phones, all three on wide screens – and a sticky bar with the summary
  and Začať. Collapsed sections and topic groups are remembered per device in `naricingu:exercises:ui`
  (`setup-ui.ts`).
- **Sessions** (`session.ts`): `topicPool` collects main items, particle items and verb items of the selected topics;
  `drawQuestions` rotates evenly over the topics, prefers the exercise type used least so far, and weights items by
  the learner's mistakes per trap and per item. Practice-only verbs stay at most 30 % of the verb items.
  `missingTopics` lists selected topics that would produce nothing with the chosen words – the setup shows them
  with “Doplniť potrebné slovíčka” (`fillWords` in `words.ts`) and never starts an empty session.

#### Choosing what to practise

- **Topic chips** are data: `src/data/exercises/topic-menu.ts` (groups, Slovak label, Korean pattern). The `T8`
  tag is the week of the topic's lesson (week = lesson + 3, `sk.lesson.tag`). A chip's `topicId` is a grammar topic
  id; every topic with exercise items needs a chip (a test checks it).
- **Word groups** (Miesta, Predmety, Jedlo a nápoje, Ľudia a povolania, Krajiny, Slovesá, Ostatné) come from the
  vocabulary type and the lexicon tags (`wordCategory` in `context.ts`). Only course words count; extra words follow
  the setting “Neznáme slová v cvičeniach”.
- **“Viem”** (`words.ts` `isKnownWord`): at least 2 flashcard answers, ≥ 80 % correct and the last answer not wrong.

**How a generator declares its topic and the words it needs** – this drives the missing-words check and
“Doplniť potrebné slovíčka”:

- a main template: `TemplateDef.needs` (word groups it draws from; `[]` = names / numbers only) and its key in
  `TOPIC_TEMPLATES` (= the topic);
- a particle generator: an entry in `PARTICLE_GENERATORS` (`particles.ts`) with `topicId` and `needs`;
- verb topics (`VERB_POOL_TOPICS`) need `verbs`;
- topics with hand-written items only: `topicNeeds` takes the groups of the item that needs the fewest. A
  hand-written item is used only when **all** its content words are selected (`fitsWords`); function words, names
  and numbers never block it.

Tests in `topics.test.ts` check that the declared groups alone really feed each topic.

#### “Prebraté po lekciu” (the learner's level)

- **The setting**: `knownLesson` (`null` = the latest lesson) and `extraParticles` in `naricingu:settings`, chosen in
  Nastavenia and at the top of Cvičenia (`LevelPicker.tsx`). `src/lib/level.ts` gives every grammar topic the lesson
  it was taught in (`topicLesson`: the topic's lesson, or `CLASS_TOPIC_LESSON` when the class took it in another
  week). The particle pages outside the course (`EXTRA_PARTICLE_TOPICS`: 의, 도, 만, (으)로, …) count as taught only
  with “Doplnkové častice (mimo kurzu)” (off by default); their grammar pages stay readable.
- **Everything follows it.**
  - Topic chips after the level are greyed out with „ešte neprebraté“, and so are lessons after it in the word choice.
  - `limitItem` (`level-filter.ts`) drops slots, traps and hand-written items whose grammar is not taught yet.
    `segNeeds` (`src/lib/grammar/needs.ts`) reads the grammar a sentence uses.
  - Distractors, picture types (`pictureTypeTaught`), scene turns and taught-word detection follow it too.
- **Scenes** (`src/lib/scenes/level.ts`):
  - A scene exchange (lead-in lines + question + reply lines) is skipped as a whole when anything in it is untaught.
  - A scene left with fewer than `MIN_SCENE_ASKS` (4) questions is locked („Odomkne sa po T…“).
- **Dropped particles.** An example or expected answer that drops a particle shows „hovorovo bez častice – plná veta:
  …“ (`DroppedNote`). The full sentence is always accepted in fill and build (`fullForm` in `src/lib/grammar/dropped.ts`).
- **Tests**: `level.test.ts`, `scenes/level.test.ts`.

#### “Čo znamená veta?”

The learner sees a Korean sentence, with audio and a pronunciation toggle, and picks its meaning from 3–4 Slovak
translations.

- **Where the wrong translations come from.** The generators make them (`SentenceItem.meanings`). Each differs from
  the right translation in one point:
  - 있어요 / 없어요 (`meaning-exists`);
  - positive / 안 (`meaning-negation`);
  - 에 / 에서 (`e-vs-eseo`);
  - 이 / 그 / 저 (`distance`);
  - the position word (`position-word`);
  - another word or person.
- **Counting mistakes.** A grammar mistake counts under its trap and the topic of the difference
  (`AnswerResult.topicId`). A vocabulary mistake counts under „Porozumenie“ (`COMPREHENSION`) and names the word that
  is really in the sentence.
- **Level.** Only differences taught at the level are offered (`meaningsAt`). The type respects the topic and word
  choice like the others.
- **Tests**: `meaning.test.ts`.

#### “Skladaj zo slabík”

`src/lib/exercises/syllables.ts` (pure) and `SyllableQuestion.tsx`. Five steps built from the same sentence items:
1 word from syllables, 2 word + particle / ending (into a gap), 3 short phrase from words, 4 whole sentence from
words (accepted word orders as in “Poskladaj vetu”), 5 whole sentence from syllables, checked ignoring spaces (a
spacing difference is a note, not a mistake). Tasks are made lazily for the current step (`resolveSyllables` falls
back to the nearest step the item supports). Distractors come from the item's grammar slots, look-alike syllables
(받침, similar vowels) and other words, and pass `safeDistractors`: no accepted answer (variants, nuance forms,
synonyms in `SYNONYMS`) may be buildable with them. Progression: 3 correct in a row → next step, a mistake keeps the
step (`advance`). “Skladanie krok za krokom” is a session of this type only, without a length, that ends after
3 correct in a row on step 5 or with “Ukončiť”. From step 2 on the question shows the item's situation and Korean
context. Spelling traps link to the Hangul page (`?s=batchim` – the 받침 section, `?g=vowels`); the trap
`syllable-sound` catches answers built from the pronounced syllables (우사니 for 우산이, `soundWords`), shows how the
word is written and pronounced and links the pronunciation rule.

How to add …

- **a grammar topic for exercises**: add the topic to `topics.ts` (see above), a chip to `topic-menu.ts`, then a
  template in `generators.ts` (use `SB.withParticle` and the helpers in `forms.ts`; set slots with trap ids;
  declare `needs`) and register it in `TOPIC_TEMPLATES`. Hand-written items alone are enough for a start.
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

- Particle topics are chips in the “Častice” group; preset “Iba častice” selects them all. Each generator is
  registered in `PARTICLE_GENERATORS` with its topic and needed word groups. Wrong forms only use particles the
  course has introduced (`PARTICLE_LESSON`).
- Wrong forms of 은/는, 이/가, 을/를 are added automatically. 은/는 ↔ 이/가 on the same word (also 저는 / 제가,
  이건 / 이게) and 을/를 → 은/는 are grammatical, so they are a mistake only where the item *shows* what decides it: a
  situation or a Korean question (`contextDecides` in `src/lib/exercises/nuance.ts`). `topicPool` drops such wrong
  forms from every other item (`withoutNuanceTraps`), and tile building accepts them with a short note
  (`itemNuanceNote`). A test checks every generated choice question for this.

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
- **Exercises**: `src/lib/exercises/verbs.ts` (pool, six `v-*` types, checks). Verb items come with the chips of
  the “Slovesá” group (and the 에서 / 에 가요 topics); preset “Iba slovesá” selects the group.
- **Formal forms** (-ㅂ니다 / -습니다 of other verbs than 이다 / 있다 / 없다) are a class addition behind the setting
  “Formálne tvary slovies” (`formalVerbs`, off by default). Topics in `VERB_DRILL_TOPICS` (`generators.ts`) produce
  formal items only when it is on.

### Pictures (Čo je na obrázku)

A picture is data, not an image: `src/data/pictures/layouts.ts` describes fixed objects (furniture, buildings) with
boxes and *slots* where small things can be put (object + position word 위 / 밑 / 앞 / 뒤 / 옆). `placeItems`
(`src/lib/pictures/place.ts`) fills the slots at random, and every question and answer is computed from what is
actually placed (`src/lib/pictures/questions.ts`, one maker per `pic-*` type).

**Mini-scenes.** A question is not shown on the whole picture.
- `src/lib/pictures/mini.ts` cuts a mini-scene for it from the placement: 1–3 large icons and a speaker smiley. The
  icons are the thing asked about, its reference object and at most one other thing, never two at the same spot.
- `src/features/pictures/MiniPicture.tsx` draws it, with the shapes from `shapes.tsx` and OpenMoji images.
- The 이것 / 그것 / 저것 types (`pic-this` and „Čo povie učiteľka?“ `pic-say`) use a fixed stage:
  - the teacher on the left with a thing right next to her;
  - the student on the right with a thing by them (for 그것);
  - a thing far from both.
- **One marker only.** The teacher smiley points with an arrow and the target has a pulsing outline. The question text
  names the situation (`situation`).
- **Feedback.** After the answer the correct thing is outlined green and a wrong choice red, with an explanation.
- „Ukázať popisky“ and the text list of things stay. Every tap target is at least 44 px.

**Ambiguity check.** `ambiguity.test.ts` generates 120 seeds per layout and type. For what is drawn, it checks:
- every thing sits on its reference object's surface or side;
- a question has a single marker;
- tap targets are at least 44 px;
- the stage zones (near / listener / far) never hold two candidates.

It then reads every relation back from the geometry (`relation`, `stageZone`). Exactly one option may be true,
including the meaning traps (another thing, another position, distance, yes ↔ no).

**Adding a layout**

1. Add the id to `LayoutId` (`src/lib/pictures/types.ts`) and a `Layout` to `layouts.ts`. Register it in `LAYOUTS`.
   Give it `place` (the Korean place word), its size, `objects`, `slots`, `items` per slot kind, `count`, and the
   `types` it supports. If a reference word is new, add it to `newWords` and give it a meaning in `extra-words.json`.
2. Draw every new `shape` in `src/features/pictures/shapes.tsx` (`SHAPES`). In a question maker, give an
   alternative that says something else (another position, another thing, yes ↔ no) its Slovak meaning `sk`. Add an OpenMoji code for every new
   thing word (`PICTURES` in the exercise data). Add its Slovak name to `SK_NOUN` if the vocabulary meaning does not fit.
3. Add the Slovak “v …” form of the place to `PLACE_SK` and absent-thing candidates to `ABSENT_EXTRA`.
4. Run `npm test`. `pictures.test.ts` checks the rules that keep answers unambiguous:
   - one slot per (reference, position);
   - unique reference words;
   - 옆 slots on a free side and 뒤 slots partly hidden;
   - every type can be generated;
   - every word is known or listed in `newWords`.

   `ambiguity.test.ts` then runs the new layout through the ambiguity check above.

### Scenes (Scénky)

Chat dialogues with animated smiley characters. The learner answers either by choosing (Ľahšie) or by building
from tiles (Ťažšie). Data is in `src/data/scenes/` (one file per scene, listed in `index.ts`), the engine in
`src/lib/scenes/`, and the UI in `src/features/scenes/`. Sympathy (hearts) starts at 2, with a maximum of 5:

| Answer | Hearts |
| --- | --- |
| correct on the first try | +1 |
| correct on the second try | +0 |
| wrong twice | the answer is shown and the scene goes on |

The best result per scene, the „O mne“ data and the preferences are stored in `naricingu:scenes:v1`.

Scenes follow „Prebraté po lekciu“:
- Exchanges with untaught grammar are skipped.
- A scene with fewer than 4 questions left is locked until its week.
- Formal verb forms in character lines are glossed (갑니다 – formálny tvar slovesa 가다, hovorovo 가요).
- Expected answers stay polite unless „Formálne tvary“ is on.

**Adding a scene.** Create `src/data/scenes/<letter>-<name>.ts` exporting a `SceneDef` (`src/lib/scenes/types.ts`)
and add it to `SCENES`. The `id` is stable: it keys the best result, the statistics and the URL. A scene has
`roles`, a `register` (polite / formal), optional `vars`, an optional `picture` and a list of `turns`:

- `line` – the character says something (`ko`, `sk`, `mood`). Set `reply: true` when it reacts to the previous
  answer, so no generic reaction comes before it. A `prop` shows the scene picture, a thing, an emoji or people.
- `ask` – the learner answers:
  - `answers`: every correct answer, with its `variants` and with `noted` (accepted with a note). With more than one
    answer the turn is *open*: each answer has an `intent` (the Ľahšie mode first shows the intents) and may `set` a
    flag that later turns react to.
  - `wrong`: wrong options, each with a `trap` id from `src/data/exercises/traps.ts` and/or a `note`; `for: n` ties
    one to answer `n`. `sk` is the option's Slovak meaning, shown under its „Preklad“ button. A grammar slip means the
    same as its answer and needs none. An option that says something else needs its own `sk` (the tests check this):
    yes ↔ no, stay ↔ go, this ↔ that, live ↔ come from, 이에요 ↔ 있어요, or no trap.
  - `topics`: grammar topics for the statistics and the grammar link.
  - `hint`: a glossed word the learner needs.
- `pic` – a picture question about the scene picture (`type`: where / what / has / two / this, an optional
  `target`).

Korean text uses the `parseSegs` notation (`+` = written together, `_` = space inside one tile) and these
placeholders:

| Placeholder | Meaning |
| --- | --- |
| `{name}`, `{country}`, `{job}`, `{city}` | the learner's „O mne“ data |
| `{@}`, `{@barista}` | the name of the speaker / of a role |
| `{@.country}`, `{@friend.job}` | true facts of a cast member |
| `{d1}` | a scene variable |
| `+(이에요)`, `+(은)`, `+(이)`, `+(을)`, `+(과)` | the ending that fits the previous word (from `forms.ts`) |
| `+(!이에요)` | the other form of the ending (for wrong options) |

In Slovak text, `{country:g}` and `{d1:a}` choose a case, and `{country:ko}` gives the Korean value.
`{@.country:nat}` gives a cast member's nationality (Japonka). `{@?žartoval|žartovala}` picks the form that fits
the speaker's gender (`{@friend?…|…}` for another role).

**Translations.** Translations are hidden by default. Every character bubble and every answer option has its own
„Preklad“ button (tiles have none), which shows or hides the translation of that bubble or option only. A revealed
translation stays until the turn ends (`revealedAfter`: a retry is the same turn); the next turn starts hidden.
Revealing never touches hearts or statistics. „Vždy zobraziť preklady“ (`prefs.translation`, off by default) shows all
translations and hides the buttons. The feedback after an answer may always show the correct answer's translation.
`translation.test.tsx` renders every turn to check this.

Turns can carry `when` conditions:

| Condition | True when |
| --- | --- |
| `flag` / `!flag` | an earlier answer set the flag (or did not) |
| `twice` | the speaker is played by a TWICE member |
| `joke:id` | the joke is part of this playthrough |
| `pic:word` | the word is in the scene picture |
| `job:학생` | the learner's job is this word |
| `samecountry` | the learner and the speaker come from the same country |
| `var:far:의사` | a scene variable has this value |
| `coin:leave` | a coin flipped once per playthrough came up |

Shared turns (name, “nice to meet you”, “are you going to …?”) are in `kit.ts`; variable pools are in `pools.ts`.

**The vocabulary rule** (enforced by `scenes.test.ts` over many seeded playthroughs, in both modes):

- Every Korean token is one of these:
  - a course word up to the lesson of the scene's topics;
  - a taught word (`taught.ts`), a taught phrase or an ending;
  - a glossed extra word (`extra-words.json`);
  - a name or the learner's personal data.
- Answers use only known words. The one exception is a new word that a line, a `hint` or the picture's
  `newWords` introduced first.
- Deliberate wrong forms that are not words (가아요) go to `WRONG_FORMS` in the test.

The tests also check:

- every ask has exactly one correct option;
- the tiles can build every answer;
- open turns lead to different reactions;
- endings are right with and without 받침;
- the number of asks is 6–9.

Run `npm test` after every change.

**Adding a joke turn.** Give a `line` and the following `ask` (and the replies to it) the same `joke: '<id>'`.
A wrong option that believes the joke is a *misreading*: `misread: true`, no `trap`, its own `sk`, and a `note`
that explains the meaning, e.g. `'{@} {@?žartoval|žartovala} (농담이에요 = žartujem) – v skutočnosti je
{@.country:nat}.'`. A misreading counts under „Porozumenie“ in the statistics, never under a grammar trap
(`COMPREHENSION`, `ExerciseData.comprehension`). A
joke appears in about half of the playthroughs (`sceneJokes`); when it does, all turns with that id are played and
the others are skipped. The tests require that:

- a joke is resolved within 1–2 lines;
- a user turn follows it;
- its line uses the `playful` mood.

Keep it optional: the scene must make sense without it.

**Adding a character.** Add a `CharacterId` and an entry to `CHARACTERS` in `src/data/scenes/characters.ts`:

- `role`: the Slovak feminine and masculine forms and the feminine accusative (“hrá baristku”);
- `accessory`, and `face` colours for the light and the dark theme;
- the textbook person (`name`, `sk`, `female`);
- `twice`: whether a TWICE member may play the role.

For a new accessory, extend `Accessory`, draw it in `src/features/scenes/Smiley.tsx` and add its colour classes
(`.acc-*`, with a `.dark` variant) to `src/index.css`. TWICE members play roles with their true facts. The K-drama
partners (`partner-m` / `partner-f`) are always fictional (`twice: false`).

### Reporting a problem (Nahlásiť problém)

Every exercise, picture and scene question has a „Nahlásiť problém“ button (`src/components/ReportButton.tsx`,
`src/lib/report.ts`). It copies one line of JSON to the clipboard. If the clipboard is not available, the text is
shown selected, to copy by hand.

The JSON holds:
- `where`, `seed` and `n` (the position of the question);
- `type` and `item` (the stable item id);
- `settings`: the level, names, unknown words, formal verbs and the setup;
- `shown`: the Korean / Slovak prompt;
- `options` (the correct one marked ✓) or `tiles` (with their traps);
- `answer`: what was given, whether it was correct, and the trap.

Nothing personal is sent, beyond what the options themselves contain.

Exercise, picture and scene sessions are drawn from the seed (`seeded(seed)`). The same seed, settings and mistake
statistics give the same questions again.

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
`naricingu:exercises:v1` for the exercise setup and mistake statistics, `naricingu:scenes:v1` for „O mne“, the scene
preferences and the best sympathy per scene). In Settings you can download
a backup, load it on another device, or reset your progress.

Storage is versioned (`naricingu:schemaVersion`). `src/lib/storage/migrate.ts` runs once before any store loads
(first import in `main.tsx`): it saves a snapshot of the old keys (`naricingu:backup:pre-v2`), rewrites saved links
to the new routes, maps old vocabulary progress to course word ids by Korean word, and moves anything that cannot
be mapped to `naricingu:legacy` – nothing is deleted. Migrations run step by step and each step writes its version
only on success: schema 2 is the course restructure above, schema 3 adds the exercise settings (name set, unknown
words) to existing settings without overwriting anything (snapshot `naricingu:backup:pre-v3`), schema 4 adds the particle options to the exercise setup (snapshot
`naricingu:backup:pre-v4`), schema 5 adds the verb options to the setup and `formalVerbs: false` to the settings
(snapshot `naricingu:backup:pre-v5`), schema 6 turns the lesson-based exercise setup into topics + words: the topics
of the selected lessons (plus the particle / verb topics if those options were on) and the words of those lessons
(`setup-migration.ts`, snapshot `naricingu:backup:pre-v6`; mistake statistics are kept), schema 7 adds the picture
question types to the setup (all on) and starts the scenes store empty (snapshot `naricingu:backup:pre-v7`), schema 8
switches the new question types („Čo znamená veta?“, „Čo povie učiteľka?“) on in a saved setup next to the types
already chosen (snapshot `naricingu:backup:pre-v8`). Backups (format 8) include the legacy data, the exercise statistics and the scene
data; older backup files are migrated on import. Old routes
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
| **Cvičenia** | vety s pascami; vyberáš, **čo chceš precvičiť** (témy podľa významu: byť a nebyť, mať a kde niečo je, častice, slovesá, vety a frázy – značka T8 = týždeň) a **ktoré slovíčka** (lekcie, druhy slov, len tie, ktoré už vieš / ešte nevieš); 10 typov cvičení (je veta správna?, doplň, vyber preklad, čo znamená veta?, blízko alebo ďaleko, poskladaj vetu, nájdi chybu, prečítaj a odpovedz, premeň vetu, skladaj zo slabík) plus šesť typov na častice a šesť na slovesá; **Skladanie krok za krokom** – od slova zo slabík po celú vetu v piatich krokoch; po každej odpovedi vysvetlenie, výslovnosť, zvuk a odkaz na gramatiku; chyby a štatistika podľa tém; formálne tvary slovies sa zapínajú v Nastaveniach; **Prebraté po lekciu** – cvičenia, obrázky aj scénky sa držia len toho, čo ste už prebrali; pod každou otázkou tlačidlo **Nahlásiť problém** |
| **Pravidlá výslovnosti** | všetky zvukové zmeny s príkladmi zo slovíčok kurzu, pole „Vyskúšaj“ pre ľubovoľné slovo |
| **Precvičovanie** | tri časti: tréner výslovnosti (ㄱㄲㅋ, ㄷㄸㅌ …), tréning počúvania (5 typov × 3 úrovne), písanie rukou |
| **Cvičenia – Obrázky a Scénky** | **Čo je na obrázku**: otázky o malých scénach z obrázkov (izba, trieda, ulica, kaviareň) – kde čo je, čo tam je, blízko / ďaleko, čo povie učiteľka; učiteľka ukazuje šípkou na jednu vec; **Scénky**: rozhovory so smajlíkmi (fanmeeting, kaviareň, mesto, izba, trieda, trh, spolužiak, kdráma), sympatie ❤️, ľahšia (vyberáš) alebo ťažšia (skladáš) verzia, údaje „O mne“, slovenský preklad pri každej bubline a možnosti (tlačidlo „Preklad“ alebo „Vždy zobraziť preklady“), s menami TWICE ako hranie rolí |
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
pri cvičeniach `naricingu:exercises:v1`, pri scénkach `naricingu:scenes:v1` – „O mne“, nastavenia a najlepšie sympatie). V Nastaveniach sa dá stiahnuť záloha, načítať ju na inom zariadení alebo
pokrok vymazať.

**Prebraté po lekciu.**
- V Nastaveniach a hore v Cvičeniach si vyberieš lekciu, po ktorú ste prebrali učivo (predvolene posledná).
- Témy, ktoré ešte prídu, sú sivé s „ešte neprebraté“.
- Cvičenia, obrázky a scénky používajú len prebranú gramatiku.
- Scénke, v ktorej by zostali menej ako 4 otázky, sa zobrazí „Odomkne sa po T…“.
- Častice mimo kurzu (의, 도, 만, …) zapneš prepínačom „Doplnkové častice (mimo kurzu)“.

**Nahlásiť problém.** Tlačidlo pod každou otázkou skopíruje krátky popis otázky: ponúknuté možnosti, tvoju odpoveď a
nastavenia. Vlož ho do správy autorovi a pripíš, čo je zle.

Obrázky v cvičeniach sú z projektu [OpenMoji](https://openmoji.org/) (licencia CC BY-SA 4.0).

### Licencia

© 2026 JakubSel. Všetky práva vyhradené. Kód je verejný iba na nahliadnutie – bez písomného súhlasu
autora ho nie je dovolené používať, kopírovať, upravovať ani šíriť. Používanie
[aplikácie](https://jakubsel.github.io/NariCingu/) na osobné učenie je povolené. Podrobnosti v [LICENSE](LICENSE).

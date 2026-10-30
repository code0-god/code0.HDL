# Product

<!-- impeccable:product-schema 1 -->

## Platform

Web.

## Identity

**Build circuits in code. Understand them through waveforms.**

code0.HDL teaches digital hardware through three equal courses, one per language: BSV, Verilog, and Chisel. A learner picks one language, learns the hardware fundamentals the site itself teaches, reads a chapter of that language's textbook, runs real code, edits it, inspects output and waveform, solves a graded problem, and returns to the concept when needed.

## Audience

Beginners to digital design, in English or Korean, who may know no HDL at all. Someone who already knows digital logic or another HDL can skip the fundamentals; nothing requires them to. English and Korean receive equal functional coverage and independently authored prose.

## Language Priority

There is none. BSV, Verilog, and Chisel are independent courses of equal standing.

- No language is the centre, the default, the recommended first choice, or a prerequisite for another.
- Equality is measured by what each course provides, not by chapter counts: one complete textbook from a first module through the language's advanced rules, fundamentals coverage, runnable examples, graded Practice with explanations, and both locales.
- The stable order BSV, Verilog, Chisel in menus is a sequence, not a ranking.
- A first-time visitor is not steered to any language. A chosen language is remembered in this browser and respected afterwards.

## Core Experience

### Home

Home presents the three courses equally and selects none for a new visitor.

- A full-width title block, one explanation naming all three languages, and two actions that do not depend on a chosen language: choose a language (`#home-tracks`) and the hardware fundamentals.
- One full-width execution panel showing the same 2-bit counter written in each language, with source and result side by side where the width allows. Before Run it shows a recorded behaviour preview labelled as such; Run executes the source for real.
- Three course cards in one format, each leading to its course overview and Practice index.
- No CI claims, repository links, quality badges, statistics, or open-source claims in public UI.

### Learn

Learn is one textbook per course, with one table of contents, one reading order and one record of progress. Reading in order and looking a rule up are two ways into the same prose.

- **Current inventory** (2026-10-21): 8 Fundamentals chapters; 24 BSV chapters and 52 BSV Practice problems; 13 Verilog chapters and 13 Verilog Practice problems; 17 Chisel chapters and 30 Chisel Practice problems.
- **Structure**: course → chapter → section. `learn/{course}/course.yaml` is the only source of chapter order and part headings (basics, applied, advanced); chapter numbers, previous/next, the overview and progress derive from it. URLs carry chapter ids, never numbers: `/learn/{locale}/{course}/{chapter}#{section}`.
- **Fundamentals** (`/learn/{locale}/fundamentals`): eight language-neutral chapters (bits and numbers; logic and truth tables; wiring and combinational circuits; width and sign; state and registers; clock, reset and enable; waveforms and time; design and verification), with worked examples, browser experiments labelled as concept experiments, judged checks, and a variation. They are optional and never lock a course; a language chapter links the exact fundamentals section it assumes.
- **Language courses** (`/learn/{locale}/{hdl}`): one overview (outcomes, prerequisites, a single `Start` or `Continue`, every chapter with its one-line goal and progress, the Practice index) and the chapters in order, from a first module to the language's advanced rules. A chapter states its objectives and what it assumes, explains the idea, shows the code and asks for a prediction, runs it, interprets output and waveform, gives the exact rules and caveats, and ends in checks and Practice. Detailed rules (BSV CF/SB/SBR and the scheduling semantics, Verilog event regions, X/Z and literal rules, Chisel width and elaboration rules) live in the chapters that first teach them or in advanced chapters of the same table of contents.
- **Search** (`/learn/{locale}/search`): indexes the chapters themselves — titles, summaries, section headings, syntax names and concept terms in both locales — and opens the exact section. A search visit does not move the continue position.

### Practice

Each language has its own Practice index grouped by chapter. Every problem provides starter source, Run, Submit, Reset, progressive hints, diagnostics or output, and a waveform when execution produces one. Passing is decided by server-owned hidden checks against a functional contract, never by matching the reference source; a different implementation with the same behaviour passes.

Each language carries two independent-design checkpoints with no finished code in the starter: a selectable combinational operator and a 4-bit counter with a synchronous clear that wins over enable. Problem copy states the contract (ports, widths, select mapping, priority, sampling time, boundary cases), the editable region, and completion conditions a hard-coded sample cannot satisfy. Failed submissions report the first mismatch within the public contract; expected values and reference solutions never reach the browser; test inputs and observation sequences may be visible.

The problem page keeps the loop visible: a link back to the textbook chapter that teaches the problem, previous and next in launch order, draft source and solved state in this browser only. A problem opened from a chapter shows that chapter as its context and returns to it; the same problem opened from the index keeps index navigation. Launch order and reading order are separate on purpose; the link between them is the chapter's `problems` list.

## Language and Voice

- English navigation uses `Learn` and `Practice`; Korean uses `학습` and `실습`.
- Korean and English prose are authored independently for each language, not translated word for word; the same chapter keeps the same id, section ids, check ids, code, and progress in both.
- Direct, active sentences. Status text states the fact and the next useful action.
- HDL identifiers and established technical terms stay intact. Controls fit full Korean labels.

## Data, Execution, and Privacy

- Reading, running, solving, and submitting require no account. No authentication, database, profiles, ranking, streaks, badges, or social mechanics.
- Drafts, solved state, chapter check results, and the last-opened chapter per course use localStorage under versioned keys; nothing syncs across devices. Records of the old lessons are carried into their chapters by an idempotent migration that never deletes the old keys; a chapter counts only its own current checks, so a visit or an answer to a check that no longer exists never completes it. Running an example records nothing. Concept checks, example runs, and graded passes are separate records that are never merged into a single "complete".
- Source stays in the browser for Run and Submit. Submit sends only a versioned observation trace; the server does not retain it.
- Verilog and BSV use dedicated browser Workers with bundled Icarus and BSC WebAssembly. Chisel uses a fresh CheerpJ iframe per job. Run and Submit never execute code on the server or upload source as a fallback. BSV native C/BDPI linking is unsupported. The server only compares observations with private expected values.
- Grading rejects realistic wrong answers and explains failures. Adversarial anti-cheat protection is out of scope.
- No waveform grading, no account, no promise of one grader kind per problem.

## Visual and Interaction Commitments

See DESIGN.md. In short: the incumbent palette and type system; documentation in the site theme, execution surfaces dark; keyboard-complete; readable in English and Korean; no horizontal page scroll from 320px; status never by colour alone; interactive experiments labelled as browser models.

## Launch Success

A new learner can:

1. Choose any of the three languages from the first viewport without being steered.
2. Learn bits, logic, state, and clocks in the fundamentals with experiments they operate themselves.
3. Follow one language's path from a first module to a small combinational and a small sequential design, running real examples on the way.
4. Pass the two independent-design checkpoints of that language with their own code and read a specific failure when they do not.
5. Revisit drafts, check results, and solved problems in the same browser without signing in.

No testimonials, usage statistics, learning benchmarks, or public repository access should be invented to support these goals.

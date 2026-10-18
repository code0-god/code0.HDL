# Product

<!-- impeccable:product-schema 1 -->

## Platform

Web.

## Identity

**Build circuits in code. Understand them through waveforms.**

code0.HDL teaches digital hardware through three equal courses, one per language: BSV, Verilog, and Chisel. A learner picks one language, learns the hardware fundamentals the site itself teaches, reads a lesson, runs real code, edits it, inspects output and waveform, solves a graded problem, and returns to the concept when needed.

## Audience

Beginners to digital design, in English or Korean, who may know no HDL at all. Someone who already knows digital logic or another HDL can skip the fundamentals; nothing requires them to. English and Korean receive equal functional coverage and independently authored prose.

## Language Priority

There is none. BSV, Verilog, and Chisel are independent courses of equal standing.

- No language is the centre, the default, the recommended first choice, or a prerequisite for another.
- Equality is measured by what each course provides, not by chapter counts: a complete learning path from a first module to a design written from a requirement, fundamentals coverage, runnable examples, graded Practice with explanations, and both locales.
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

Learn has three layers per language, all on the site:

- **Fundamentals** (`/learn/{locale}/fundamentals`): eight language-neutral units (bits and numbers; logic and truth tables; wiring and combinational circuits; width and sign; state and registers; clock, reset and enable; waveforms and time; design and verification). Each unit has a worked example, browser experiments labelled as concept experiments, judged checks, and a variation. They are optional and never lock a course.
- **Learning path** (`/learn/{locale}/{hdl}`): the recommended lesson order for one language, from a first module through logic, width, selection, registers, conditional update, timing, modules, and a small state machine, to a design written from a requirement. Lessons reuse chapter examples and Practice problems rather than copying them, state what they teach and what they need first, and end in a checkpoint: concept checks, a run, or a graded problem.
- **Chapters** (`/docs/{locale}/{hdl}/{topic}`): the full reference for the language, read from disk, with runnable examples and Practice callouts. The course overview links the path and the chapters separately.

### Practice

Each language has its own Practice index grouped by chapter. Every problem provides starter source, Run, Submit, Reset, progressive hints, diagnostics or output, and a waveform when execution produces one. Passing is decided by server-owned hidden checks against a functional contract, never by matching the reference source; a different implementation with the same behaviour passes.

Each language carries two independent-design checkpoints with no finished code in the starter: a selectable combinational operator and a 4-bit counter with a synchronous clear that wins over enable. Problem copy states the contract (ports, widths, select mapping, priority, sampling time, boundary cases), the editable region, and completion conditions a hard-coded sample cannot satisfy. Failed submissions report the first mismatch within the public contract; hidden graders and reference solutions never reach the browser.

The problem page keeps the loop visible: a concept-return link to the related chapter, previous and next in launch order, draft source and solved state in this browser only.

## Language and Voice

- English navigation uses `Learn` and `Practice`; Korean uses `학습` and `실습`.
- Korean and English prose are authored independently for each language, not translated word for word; the same lesson keeps the same id, code, and progress in both.
- Direct, active sentences. Status text states the fact and the next useful action.
- HDL identifiers and established technical terms stay intact. Controls fit full Korean labels.

## Data, Execution, and Privacy

- Reading, running, solving, and submitting require no account. No authentication, database, profiles, ranking, streaks, badges, or social mechanics.
- Drafts, solved state, lesson check results, and the last-opened lesson use localStorage under versioned keys; nothing syncs across devices. Running an example records nothing. Concept checks, example runs, and graded passes are separate records that are never merged into a single "complete".
- Submitted source is processed temporarily by the server and is not retained.
- Execution goes through the same-origin API to self-hosted Piston executors; public execution and hidden grading use separate executor roles.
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

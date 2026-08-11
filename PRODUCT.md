# Product

<!-- impeccable:product-schema 1 -->

## Platform

Web.

## Identity

**Learn BSV, run it, solve it.**

code0.HDL teaches Bluespec SystemVerilog through connected documentation, runnable examples, and focused practice. A learner should be able to read a concept, run real BSV, edit it, inspect the result, solve a related problem, and return to the concept when needed.

## Audience

Primary users are BSV beginners. They may know digital logic or another HDL, but the first experience must not assume Bluespec knowledge. English and Korean receive equal functional coverage and independently authored prose.

## Language Priority

Product priority is **BSV > Verilog > Chisel**.

- BSV owns the home experience, learning path, and all new product features.
- Existing Verilog and Chisel documentation and runnable examples remain available.
- This launch adds no new Verilog or Chisel learning or Practice features.
- Verilog and Chisel appear as quiet reference choices, never as equal home-page tracks.

## Core Experience

### Home

Home is a BSV learning entry point, not a generic multi-HDL showcase.

- Lead with the identity "Learn BSV, run it, solve it" and direct supporting copy.
- Show one BSV Counter demo. Source and result are visible together in the established dark execution surface.
- Before the learner selects Run, show a pre-rendered Counter waveform so the page explains the source without making a server request.
- Run executes the Counter and replaces the preview with the real output and waveform.
- Provide exactly two primary paths: the first BSV documentation chapter and the Practice index.
- Below the demo, show a short BSV learning path that connects first concepts, types, modules and interfaces, rules, scheduling, and data types to relevant docs and Practice groups.
- Keep Verilog and Chisel as low-emphasis reference links below the BSV path.
- Do not market CI, internal quality checks, repository activity, implementation details, or engineering process.
- Do not expose GitHub, source-code, or repository links in public UI. The repository is private.

### Learn

Learn is the documentation area. Existing BSV, Verilog, and Chisel docs remain. BSV docs are the primary curriculum and should move learners toward related Practice problems after relevant runnable examples.

Each related BSV example ends with one concise Practice callout containing:

- the related problem title and concept,
- a direct action labeled `Practice` in English or `실습` in Korean,
- no progress claim or grading promise.

Related Practice problems may return to existing BSV chapters for introduction,
types, modules and interfaces, static and dynamic semantics, user-defined types,
typeclasses and provisos, variable declarations and statements, and expressions.
A problem only links to a chapter that helps solve or review its concept.

### Practice

Practice contains BSV-only exercises. The index groups problems by concept rather than presenting one flat list. Every problem page provides starter source, Run, Submit, Reset, a concise hint when authored, diagnostics or output, and waveform only when execution produces one. Passing is based on server-owned checks, not waveform grading.

Exercise copy distinguishes the two problem kinds:

- Implementation problems provide an incomplete skeleton and state what behavior the learner must implement.
- Verification problems explicitly state the intended behavior, the starter's current incorrect behavior, and the defect the learner must fix.
- A verification problem must not merely list the expected result or ask the learner to find an unspecified mistake.

The problem page keeps the learning loop visible:

- A concept-return link near the problem statement leads to the related BSV documentation.
- Previous and next links follow the exact launch order below.
- The first problem has no previous link. The last problem has no next link.
- Completing a problem records solved state in the current browser only.
- Draft source also remains in the current browser.

## Initial Practice Curriculum

Launch contains exactly these 15 problems in this order. IDs are stable route and storage keys.

### Types

1. `types/narrowing`
2. `types/bit-width`
3. `types/signedness`
4. `types/polymorphism`
5. `types/width-proviso`

### Modules and Interfaces

6. `modules-and-interfaces/value-method`
7. `modules-and-interfaces/action-method`
8. `modules-and-interfaces/actionvalue-method`
9. `scheduling/implicit-condition`

### Static and Dynamic Semantics

10. `rules/atomic-update`
11. `static-and-dynamic-semantics/ordered-rule-transitions`

### User-Defined Types

12. `data-types/tagged-union`

### Typeclasses and Provisos

13. `typeclasses-and-provisos/priority-instance`

### Variable Declarations and Statements

14. `variable-declarations-and-statements/overloaded-literals`

### Expressions

15. `expressions/parity-frame`

Related documentation can point to existing introduction, types,
modules-and-interfaces, static-and-dynamic-semantics, user-defined-types, and
typeclasses-and-provisos, variable-declarations-and-statements, and expressions
chapters. Problem copy must not imply that each problem has a unique grader type
or waveform-based assessment.

## Language and Voice

- English navigation uses `Learn` and `Practice`.
- Korean navigation uses `학습` and `실습`.
- Korean and English prose are authored naturally for each language, not translated word for word.
- Use direct, active sentences. Name the action and result: "Run the counter" or "카운터를 실행하세요."
- Status text reports the current fact and useful next action. Avoid machine-translated fragments, passive system prose, slogans, and internal implementation language.
- Keep HDL identifiers and established technical terms intact when translation would reduce clarity.
- Controls must fit full Korean labels. Do not shorten Korean to match English widths.

## Data, Execution, and Privacy

- Reading, running, solving, and submitting require no account.
- Do not add authentication, OAuth, database-backed profiles, ranking, streaks, achievements, or social mechanics.
- Draft source and solved state use localStorage. No generic progress service or cross-device sync is needed.
- Submitted source is processed temporarily by the server and is not retained as learner data.
- Public execution continues through the existing same-origin API and self-hosted Piston sandbox.
- Initial grading should reject realistic wrong answers and explain failures. Adversarial anti-cheat protection is outside launch scope.
- Do not promise waveform grading, accounts, public profiles, or one distinct grader kind per problem.

## Visual and Interaction Commitments

- Preserve the incumbent palette, type system, spacing scale, and restrained technical character.
- Preserve the mixed world: documentation uses site light or dark theme, while editor, terminal, waveform, and Practice execution panes stay dark.
- Reuse current editor, terminal, waveform, menu, and lab interaction patterns.
- Practice must work by keyboard, remain readable in English and Korean, and adapt without horizontal page scrolling from 375px upward.
- Status never relies on color alone. Async results are announced to assistive technology.

## Launch Success

The launch contract is met when a new learner can:

1. Recognize BSV as the product's primary language from the first viewport.
2. Run the home Counter and inspect its real output or waveform.
3. Enter the first BSV doc or grouped Practice index from home.
4. Move from a related doc example to Practice, return to the concept, and continue through previous or next problems.
5. Revisit a draft or solved problem in the same browser without signing in.

No testimonials, usage statistics, learning benchmarks, open-source claims, or public repository access should be invented to support these goals.

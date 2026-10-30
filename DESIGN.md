# code0.HDL Design Contract

## 1. Visual Identity

code0.HDL is a restrained bilingual technical workspace for learning three hardware description languages: BSV, Verilog, and Chisel. Readable documentation chrome surrounds a dense, dark execution surface. This mixed surface is the product's visual signature:

- Documentation and navigation follow the selected site theme.
- Editors, terminals, waveforms, the home Counter, and Practice execution panes stay dark in both themes.
- Practice extends current lab patterns. It does not introduce gamified chrome, a new palette, or promotional styling.
- BSV, Verilog, and Chisel are equal tracks. No HDL is visually primary or treated as a quieter reference; the site order BSV, Verilog, Chisel is only a stable sequence. Navigation groups and order come from the shipped content inventory rather than a duplicated fixed list.
- The 2026-10-21 content inventory used for this contract is 8 Fundamentals chapters; 24 BSV chapters and 52 BSV Practice problems; 13 Verilog chapters and 13 Verilog Practice problems; and 17 Chisel chapters and 30 Chisel Practice problems. UI counts and lists still derive from disk rather than these dated figures.

## 2. Existing Tokens

These values are fixed for this redesign. New screens must use them before proposing another token.

The site keeps Tailwind's `slate-*` names but redefines the scale in `app/globals.css`
as a quieter cool gray whose dark end sits just below the lab panel: `50 #f6f8fa`,
`100 #eef1f4`, `200 #e1e6eb`, `300 #cad2da`, `400 #8e9aa7`, `500 #64707d`, `600 #4a5561`,
`700 #333b46`, `800 #232a33`, `900 #151b23`, `950 #0c1016`. Checked contrast: body text
17:1 in both themes, light muted text 5.0:1 on white, dark secondary text 6.7:1, light
accent 4.95:1 even on the `slate-100` selected surface, dark accent 6.9:1 on the page.

### Site chrome

| Role | Light | Dark | Usage |
|---|---|---|---|
| Page surface | `white` (`#ffffff`) | `slate-950` (`#0c1016`) | Body and persistent header |
| Elevated surface | `white` (`#ffffff`) | `slate-900` (`#151b23`) | Menus and raised chrome |
| Quiet surface | `slate-50` (`#f6f8fa`) | `slate-900/40` | Notes and low-emphasis containers |
| Selected or hover | `slate-100` (`#eef1f4`) | `slate-800` (`#232a33`) | Navigation and control state |
| Primary text | `slate-900` (`#151b23`) | `slate-100` (`#eef1f4`) | Headings and body |
| Secondary text | `slate-600` (`#4a5561`) | `slate-400` (`#8e9aa7`) | Supporting text and controls |
| Muted text | `slate-500` (`#64707d`) | `slate-400` (`#8e9aa7`) | Labels and metadata |
| Default border | `slate-200` (`#e1e6eb`) | `slate-800` (`#232a33`) | Dividers, rails, and cards |
| Secondary border | `slate-300` (`#cad2da`) | `slate-700` (`#333b46`) | Secondary buttons and hover |
| Accent | `--accent: #08737a` | `--accent: #00adb5` | Links, current state, primary action, and focus |

The light accent stays darker because `#00adb5` does not meet text contrast on white.

### Dark execution world

| Role | Value | Usage |
|---|---|---|
| Lab panel | `#1b1f24` | Editor, panel, and demo shell |
| Terminal canvas | `#14181d` | Terminal and waveform base |
| Window chrome | `#171a1f` | Title bars |
| Control or input | `#181d24` | Terminal prompt and dense controls |
| Hover or active | `#22272e`, `#262c33`, `#262c34` | Rows, tabs, and controls |
| Default rule | `#2b3138` | Pane, tab, gutter, and waveform dividers |
| Strong rule | `#333c47` | Open lab boundary |
| Hover rule | `#3f4956` | Raised boundary and disabled mark |
| Primary text | `#d5dae1` | Source, commands, output, and labels |
| Secondary text | `#8b95a1` | Inactive tabs and metadata |
| Muted text | `#6a7684`, `#5a636e`, `#3f4750` | Comments, hints, and placeholders |
| Accent | `#00ADB5` | Run, caret, current tab, trace, and pass |
| Accent hover | `#28c8d0` | Primary action hover |
| Running or numeric | `#f2b866` | Running state and syntax numbers |
| Edited or warning | `#d7a65b` | Unsaved state |
| Failed or invalid | `#ff6b6b` | Failed state and invalid syntax |
| Terminal error | `#f8918e` | Failed stderr |
| Terminal warning | `#c8b17a` | Non-failing warnings |

Preserve existing syntax and waveform colors: `#ff7b9c`, `#9ecbff`, `#7ee0d0`, `#c8a2ff`, `#8b95a1`, `#00ADB5`, `#1f3a3d`, `#9fe6ea`, `#3a2a2a`, `#a05a5a`, `#e0a0a0`, `#ffd93d`, `#1c2229`, and `#242b33`.

Accent means action, focus, selection, trace, or pass. It is not decoration, with one
exception: a single soft radial wash of the accent (10% light, 14% dark) behind the home
stage. Every status also needs text, an icon, or structure.

## 3. Typography and Spacing

### Type

- Sans: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- Mono: `ui-monospace, "SF Mono", "Cascadia Code", "JetBrains Mono", Menlo, Consolas, monospace`.
- Use sans for prose, navigation, and explanatory UI.
- Use mono for code, terminal content, filenames, compact labels, statuses, and the wordmark.
- Add no display or serif family.

| Role | Size | Weight and line height |
|---|---|---|
| Home H1 | 36px, 48px from 640px, 56px from 1024px | 700; tight tracking for English, normal tracking and 1.18 line height for Korean |
| Page title | 30px | 700, tight tracking; one step above prose H2 (24px) |
| Practice problem H2 | 20px | Narrow problem pane; stays below the 30px problem title |
| Lead | 18px | 400, 1.625 |
| Body | 16px | 400, prose rhythm |
| Small body or control | 14px | 400 to 500 |
| Code or editor | 13px | 400, 1.5 |
| Terminal or output | 12px to 12.5px | 400, 1.6 |
| Mono label | 11px | 400 to 600 |

Docs keep `prose prose-slate`. Do not restyle individual MDX headings. Mono is functional, not a decorative technical costume.

### Space and shape

- Keep the 4px Tailwind spacing scale.
- Standard page gutter is 16px, then 24px from 640px.
- Shared page, header, and footer maximum width is `max-w-6xl`, 1152px. Practice detail
  uses full-width page, header, and footer containers with the same standard gutters.
- Reading content uses `max-w-3xl`, 768px.
- Controls use 6px radius. Code blocks use 8px. Menus, demos, and open lab shells use 12px.
- Use borders and tonal changes for structure. Reserve existing shadows for menus, the overlapping home demo, and the floating lab.

## 4. Global Header

The header contains, in source and focus order:

1. `code0.HDL` wordmark linking home.
2. An HDL selector: three equal segmented tabs, BSV, Verilog, and Chisel, labelled as the hardware language navigation.
3. `Learn` or `학습`, linking to the current HDL's course overview, or to the Learn chooser when none is current.
4. `Practice` or `실습`, linking to the current HDL's grouped Practice index, or to the Practice chooser when none is current.
5. `Search` or `검색`, linking to the textbook search (`/learn/{locale}/search`).
6. Theme control.
7. Locale control.

The current HDL is the one named by a textbook or Practice path; on any other page it is the reader's last choice, remembered in a cookie so the server renders the same HDL. When no choice exists there is no current HDL: no tab is marked, and Learn and Practice lead to the language choosers (`/learn/{locale}`, `/practice/{locale}`). The current tab uses accent text on the raised segment and `aria-current`. Selecting a tab keeps the reader in the section they are in: from Practice it opens that HDL's Practice index, elsewhere that HDL's course overview (`/learn/{locale}/{hdl}`). Learn opens the current HDL's course overview. Chapter lists live in the chapter rail and compact chapter disclosure, not in a header menu.

There is no GitHub, source, repository, CI, or internal-quality link in the public header or footer.

At 640px and wider the header is one 56px row pinned to the top of the page with a translucent blurred surface. Below 640px the first row keeps the wordmark, Learn, Practice, theme, and locale, and the HDL selector becomes a full-width second row of three equal segments; every HDL label stays visible and none becomes an icon. Below 640px the header scrolls away with the page, and every header control is at least 44px tall. Menus open from their trigger, set `aria-expanded`, close with Escape or outside pointer input, and return focus to the trigger.

Current route uses accent text and `aria-current`. Hover uses the selected surface. Focus uses a visible 2px accent outline with enough offset to remain distinct from borders.

## 5. Home

Home presents the three HDLs equally and selects none of them for a first-time visitor.

### First viewport

- Title block, full content width and no card: the two-line title (`코드로 회로를 만들고, / 파형으로 이해하세요.` / `Build circuits in code. / Understand them through waveforms.`) at 30px, 36px from 640px and 48px from 1024px; one explanation naming all three HDLs; and two actions of fixed destination: the primary action scrolls to the course cards (`#home-tracks`), the secondary opens the fundamentals course (`/learn/{locale}/fundamentals`). Neither action follows a chosen HDL. From 1024px the explanation and the actions share one row under the title, so the block stays about 170–210px tall. No blueprint grid, accent edge, or editor chrome around the copy; the panel below is the only framed surface.
- Execution panel, full content width, in the established dark editor and result shell: one toolbar with the three equal language tabs, the status word, Reset and Run; then the source and the result. From 1024px they sit side by side, source 3/5 and result 2/5 (at least 560px and 320px at the narrowest), sharing one top edge; the source is headed by its file name and `click to edit`, the result by the `waveform` and `output` tabs. Below 1024px the panes are tabs, one shown at a time: the file name, `waveform`, `output`. The source opens first; a run opens `output`, then `waveform` once one arrives. Nothing repeats the language name outside the toolbar tabs.
- With no remembered choice no language tab is open: the left cell asks the reader to choose and carries the semantics caveat, the right cell states the shared behaviour (width, reset value, step, wrap, when the new value is observed) with the cycle table, labelled as a behaviour preview. A tab the reader opens, or a choice carried in the `hdl` cookie, shows that language's source and recorded preview; choosing a tab records it as the current HDL. Each tab keeps its own edits and last run.
- Title emphasis never comes out of the panel: at every width the panel keeps the whole content width, and the title block shrinks before the code or the waveform does.

The Counter starts with source and a pre-rendered waveform labelled as a behaviour preview, never as fresh execution. Selecting Run enters a textual running state, executes the source, then replaces preview data with real output and waveform. Run errors appear in the result pane with a useful next action. Title and actions stay visible after a run.

### Shared execution controls

Home, the persistent lab, and Practice run all three HDLs only in the browser.
Verilog and BSV use dedicated Workers; Chisel uses a fresh same-origin CheerpJ
iframe per job. They expose no backend selector or server fallback.
Practice Submit runs an expectation-free observation program in the same browser runtime. The server compares the trace with private expected values.
Primary action: Run, replaced by Stop during a browser job. Reading priorities:
editable source and command, execution state, then diagnostics/output/waveform.
Keep the existing dark controls and their focus states; add no new badges,
workspace, pane, or tab.
Layout: Existing wrapped toolbars keep their current source order and scroll
owners; removing the backend selector leaves Run/Stop with the existing actions.
Loading, compiling, simulating, and execution failures use shared English/Korean
copy. Run becomes Stop only for an active browser job. Stopping terminates that
job. Submit uses the same progress and Stop control, including while the trace comparison request is pending. Parking the persistent lab or navigating normally does not stop its job.
Chisel keeps a quiet, wrapping credit and cold-download/compile-time explanation
below the existing toolbar. Its phase label distinguishes waiting for another
tab, Java/JAR loading, compilation, simulation, cleanup and one watchdog retry.
No percentage claims, extra pane, or execution workspace is introduced.

### Course cards

Below the demo, the section `#home-tracks` shows the three courses in one format (`components/docs/CourseCards.tsx`), side by side at 768px and wider and stacked below that. Each card names its HDL, the course title, one summary, what the course builds, what it assumes, its opening chapters from the shipped inventory with zero-padded reading-order numbers, and one primary action `View the course` / `과정 보기` leading to the course overview, with a secondary action to the Practice index when one exists. The cards share one visual weight, one size, and one action treatment. Do not show CI claims, repository links, quality badges, statistics, or open-source claims.

### Choosers and course overview

- `/learn/{locale}` and `/practice/{locale}` are the Learn and Practice entries when no HDL is current. They show the same course cards, and Learn adds the fundamentals course; the Practice chooser lists only courses that ship problems and does not show the others as disabled.
- `/learn/{locale}/{course}` is the course overview and the course's one table of contents: course label and HDL, title, summary, one primary action (`Start` at the first chapter, replaced by `Continue: <chapter>` once this browser has opened one; never both), `Open the Practice index`, what the course builds, what it assumes with links to the fundamentals, and every chapter in reading order under its part heading (basics, applied, advanced) with its number, one-line goal, checkpoint and progress. It is where `View the course`, the header's Learn, and the HDL tabs land.
- `/learn/{locale}/fundamentals` is the fundamentals course in the same shape. It is optional, not a prerequisite, and names no HDL as the first one. The former primer at `/{locale}/fundamentals` and the former `/docs/...` addresses redirect into the textbook.

## 6. Learn and Practice Loop

### Learn callout

Place one related Practice callout after the runnable example that teaches the needed concept. It contains a short sentence, problem title, and `Practice` or `실습` action. Use a quiet site surface, 1px border, 8px radius, and accent link. It must read as the next learning step, not an advertisement.

Number Learn chapters and Practice problems with zero-padded two-digit labels. A chapter keeps its reading-order number, derived from `course.yaml`, in the chapter rail and article heading. A Practice problem keeps its launch-order number on the index, related Learn callout, problem rail, problem heading, and previous or next navigation.

### Chapter navigation

At desktop widths, keep the complete current-HDL chapter rail sticky beside the article. On narrower screens, replace the rail with a closed disclosure whose trigger names the current HDL, chapter number, and chapter title. Opening it reveals the complete inventory-derived chapter list in normal document flow; it does not create a nested scroll region.

Keep the compact previous and next chapter row separate from the disclosure. Escape closes an open chapter list and returns focus to its trigger. A chapter-path change closes it after navigation. At the article end, render one previous and next chapter sequence after the prose and optional source note. Omit the unavailable direction on the first or last chapter rather than showing a disabled placeholder; keyboard order is previous, then next.

### Practice concept return

Place a visible `Review this concept` or natural Korean equivalent near the problem introduction, before the editor. Link to the exact related chapter of the problem's HDL and preserve the learner's local draft when navigating away.

### Previous and next Practice path

After problem feedback and again at the page end when the workspace is long, provide previous and next problem links in launch order. Include direction, problem title, and group context. Do not render a disabled placeholder at either end of the curriculum. Keyboard focus follows previous, then next.

## 7. Practice Index

Each HDL has its own Practice index whose title and intro name that HDL. Derive group boundaries, names, order, and problem order from the same shipped documentation and Practice inventory used by Learn. Omit chapters without Practice problems; do not hard-code a second fixed group list or total in the UI.

A solved progress record takes precedence over attempted progress or any draft. Attempted progress, or the existence of a draft key even when its value is empty, is `In progress` or `진행 중`; all other known problems are untouched. Status is always text-backed, with the solved accent check as supporting structure rather than the only signal. Malformed stored progress or drafts produce the untouched state.

When at least one known problem is in progress, show one `Continue` or `이어서 풀기` row before the groups. It points to the first in-progress problem in canonical curriculum order, not the most recently edited problem, and makes no recency claim. Solved and untouched problems are not Continue candidates.

Follow Continue with a closed native chapter-jump disclosure. Its links target the existing group sections, leave the disclosure open after activation, move focus to the target section, and remain in normal page flow. The jump list uses one column on mobile, two on tablet, and four at wide desktop widths without becoming a scroll owner.

Each problem row contains its two-digit curriculum number, kind, title, one concise concept description, and solved or in-progress state when present. The whole row is the link; it carries no second action label. Do not reserve blank status space for untouched rows. Do not show points, rank, completion percentage, locked problems, streaks, account prompts, or a fabricated Continue fallback.

Desktop uses a readable inventory-derived grouped list, not a dashboard card grid. Mobile keeps headings and rows in one column. Group labels remain visible so learners understand the curriculum structure.

## 8. Practice Problem

### Anatomy

1. Breadcrumb or group context.
2. Problem title and concise goal.
3. Related concept-return link.
4. Problem statement and requirements.
5. Dark starter editor.
6. Action bar with Run, Submit, Reset, and Hint only when a hint exists.
7. Result tabs for available diagnostics, output, and waveform.
8. Previous and next problem navigation.

Reuse lab pane headers, rules, CodeMirror behavior, terminal, and waveform controls. Run checks execution. Submit runs browser observation checks and sends their trace for server-side comparison. Waveform is an execution aid only. Never describe it as grading evidence unless a future contract changes that rule.

Draft and solved state come from localStorage. Reset requires confirmation only when it would discard a changed draft. Public Run keeps source in the browser for all HDLs; Submit sends only its temporary observation trace, never the source. UI must not imply cloud save, profile history, or cross-device progress.

### States

Support initial, dirty, running, run result, submitting, passed, failed, empty result, and recoverable execution error. State labels use direct language:

- English: `Ready`, `Running`, `Passed`, `Not passed`, `Run again`.
- Korean: write natural active status copy for the exact context. Prefer `실행 중`, `통과`, and a direct correction step over translated system narration.

Loading and result changes use a polite `aria-live` region. Pass, fail, and solved pair text or icon with color. Disable only actions that conflict with current execution.

## 9. Responsive Behavior

- The page owns vertical scrolling. No layout wrapper becomes the scroll container; sticky
  rails and the Practice action bar offset themselves below the pinned header from 640px.
- At 1024px and wider, docs use a 208px sticky complete-chapter rail with 48px gap to fluid content. Below that breakpoint, the closed current-chapter disclosure and its separate adjacent row precede the article.
- Practice detail shows its problem rail beside the content only from 1440px. Below that,
  the rail follows the content so the problem text and executor keep the width.
- Practice detail pages are exempt from the shared 1152px page maximum. They use the full
  viewport width with standard page gutters so problem text and the executor can share available
  desktop space. Their global header and footer use the same full-width container and gutters;
  other routes keep the shared maximum.
- Below 1024px, rails move above content in normal flow. The page owns vertical scrolling.
- Desktop execution may split editor and results. Below 1024px, stack editor above results.
- At 1280px and wider, Practice problem text and the executor share one resizable row. Below that
  breakpoint, they stack in source order with no width handle.
- The desktop Practice problem pane owns previous/next navigation. Its full content height sets
  the shared row height, and the executor stretches to the same bottom edge.
- At 375px, actions wrap in source order, the Home planes stack without overlap, full Korean labels remain visible, and primary prose never causes horizontal page scroll.
- The HDL selector and Practice chapter jump stay within the viewport at 375px; the Practice chapter jump stacks into one column there.
- File and result tab strips may scroll horizontally. Editor, terminal, waveform, and long diagnostics own bounded internal overflow.
- Use `min-width: 0` on flexible text. Truncate only filenames, commands, or paths when the complete value remains available.
- Test English and Korean at 375px, 768px, and 1280px.

## 10. Keyboard and Accessibility

- Target WCAG 2.2 AA: 4.5:1 normal text contrast, 3:1 large text and meaningful graphics, and 3:1 focus or component boundaries.
- Keep skip link, landmarks, headings, and reading order valid on every route.
- Every path works by keyboard: header, HDL selector, docs rail or compact chapter disclosure, chapter jump, callout, problem groups, editor, actions, tabs, terminal, waveform controls, concept return, and previous or next links.
- Escape closes the locale menu and compact chapter disclosure, then restores focus to the relevant trigger. Route changes close either open navigation surface; outside pointer input also closes header menus.
- Result tabs use a real tablist with arrow-key navigation, `aria-selected`, and one active panel.
- Do not intercept standard CodeMirror or terminal keyboard behavior.
- Sticky chrome must not cover focused controls. Modal focus enters deliberately and returns to its trigger.
- Respect `prefers-reduced-motion`. Remove nonessential transitions, stop caret blink, and retain understandable busy text.
- English and Korean are authored independently. Controls wrap rather than shrinking below 14px or clipping Korean labels.

## 11. Motion and Scope Limits

Use existing 200ms state transitions, 180ms menu entry, and current lab open and close motion. Motion explains origin, selection, or processing. Practice adds no page entrance, celebration, confetti, or progress animation.

This contract adds no new palette, font, dependency, account surface, public
source link, waveform grading claim, or unique grader architecture per problem.
New visual or product scope requires a separate decision.

## 12. Practice Resizing

- Below 1280px, a horizontal handle below the Practice workspace changes the full executor height.
- At 1280px and wider, the executor follows the problem pane height instead of exposing its own
  height handle.
- An open Results panel has its own top handle, which changes only Results height.
- A vertical handle between the Practice problem and executor changes their desktop width ratio
  from 25% through 60%, starting at 40% for the problem.
- The width ratio is shared across Practice problems and retained for the current browser tab.
- Handles use `role="separator"`, expose current and allowed values, and support pointer drag,
  `Home`, and `End`. Height handles use `ArrowUp` and `ArrowDown`; the width handle uses
  `ArrowLeft` and `ArrowRight`.
- Resizing has no transition. The editor keeps usable space, and Results remains bounded within
  the executor.

## 13. Executor Scrolling

- The Practice action bar stays pinned to the top of the page scroll viewport while its
  executor remains visible, on stacked and split layouts.
- The Practice workspace shell clips its rounded boundary without becoming a scroll owner.
  The page scrolls the workspace while the editor and Results keep their existing internal
  scroll regions.
- Below 640px the action bar pins to the viewport top; from 640px it pins below the header.
- Every executor keeps wheel, trackpad, touch, and keyboard scrolling while hiding native
  scrollbar tracks and thumbs.
- This applies to CodeMirror, terminal output, waveform plots, file and result tabs, and
  Practice result panels.
- An open lab dialog locks background page scrolling, so the page scrollbar does not remain
  visible beside the executor.

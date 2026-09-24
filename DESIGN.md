# code0.HDL Design Contract

## 1. Visual Identity

code0.HDL is a restrained bilingual technical workspace built around BSV learning. Readable documentation chrome surrounds a dense, dark execution surface. This mixed surface is the product's visual signature:

- Documentation and navigation follow the selected site theme.
- Editors, terminals, waveforms, the home Counter, and Practice execution panes stay dark in both themes.
- Practice extends current lab patterns. It does not introduce gamified chrome, a new palette, or promotional styling.
- Visual hierarchy makes BSV primary. Verilog and Chisel remain quiet reference destinations, and navigation groups and order come from the shipped content inventory rather than a duplicated fixed list.

## 2. Existing Tokens

These values are fixed for this redesign. New screens must use them before proposing another token.

### Site chrome

| Role | Light | Dark | Usage |
|---|---|---|---|
| Page surface | `white` (`#ffffff`) | `slate-950` (`oklch(12.9% 0.042 264.695)`) | Body and persistent header |
| Elevated surface | `white` (`#ffffff`) | `slate-900` (`oklch(20.8% 0.042 265.755)`) | Menus and raised chrome |
| Quiet surface | `slate-50` (`oklch(98.4% 0.003 247.858)`) | `slate-900/40` | Notes and low-emphasis containers |
| Selected or hover | `slate-100` (`oklch(96.8% 0.007 247.896)`) | `slate-800` (`oklch(27.9% 0.041 260.031)`) | Navigation and control state |
| Primary text | `slate-900` (`oklch(20.8% 0.042 265.755)`) | `slate-100` (`oklch(96.8% 0.007 247.896)`) | Headings and body |
| Secondary text | `slate-600` (`oklch(44.6% 0.043 257.281)`) | `slate-400` (`oklch(70.4% 0.04 256.788)`) | Supporting text and controls |
| Muted text | `slate-500` (`oklch(55.4% 0.046 257.417)`) | `slate-400` (`oklch(70.4% 0.04 256.788)`) | Labels and metadata |
| Default border | `slate-200` (`oklch(92.9% 0.013 255.508)`) | `slate-800` (`oklch(27.9% 0.041 260.031)`) | Dividers, rails, and cards |
| Secondary border | `slate-300` (`oklch(86.9% 0.022 252.894)`) | `slate-700` (`oklch(37.2% 0.044 257.287)`) | Secondary buttons and hover |
| Accent | `--accent: #0a7b82` | `--accent: #00adb5` | Links, current state, primary action, and focus |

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

Accent means action, focus, selection, trace, or pass. It is not decoration. Every status also needs text, an icon, or structure.

## 3. Typography and Spacing

### Type

- Sans: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- Mono: `ui-monospace, "SF Mono", "Cascadia Code", "JetBrains Mono", Menlo, Consolas, monospace`.
- Use sans for prose, navigation, and explanatory UI.
- Use mono for code, terminal content, filenames, compact labels, statuses, and the wordmark.
- Add no display or serif family.

| Role | Size | Weight and line height |
|---|---|---|
| Home H1 | 30px, 36px from 640px | 700, tight tracking |
| Page title | 24px | 700, tight tracking |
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

The 56px header contains, in source and focus order:

1. `code0.HDL` wordmark linking home.
2. `Learn` or `학습`, linking to the BSV documentation entry.
3. `Practice` or `실습`, linking to the grouped Practice index.
4. `HDLs` menu containing BSV, Verilog, and Chisel documentation links, in that order.
5. Theme control.
6. Locale control.

There is no GitHub, source, repository, CI, or internal-quality link in the public header or footer.

On narrow screens, Learn and Practice remain directly reachable. HDLs, theme, and locale may move into one menu if needed, but labels cannot become unlabeled icons. Menus open from their trigger, set `aria-expanded`, close with Escape or outside pointer input, and return focus to the trigger.

The opened HDLs menu projects the discovered documentation inventory in BSV, Verilog, then Chisel order. BSV is the wider primary pane with its chapters in two columns when space permits. Verilog and Chisel share a quieter bordered reference pane. The panes stack in the same BSV-first order on mobile. Each current documentation route is marked in the menu; selecting a route closes it without changing the closed header geometry.

Current route uses accent text and `aria-current`. Hover uses the selected surface. Focus uses a visible 2px accent outline with enough offset to remain distinct from borders.

## 5. Home

Home is BSV-only above the quiet reference area.

### First viewport

- Copy plane: identity, one short BSV explanation, and two actions.
- Primary action leads to the first BSV doc.
- Secondary action leads to the Practice index.
- Demo plane: one BSV Counter in the established dark editor and result shell.
- Desktop renders the copy and demo as equal-width, equal-height cards sharing one grid area inside the 1152px container. One card occupies the rear top-left position and the selected card occupies the front position 40px down and right, making both card layers visibly legible at the wide desktop scale.
- The copy card is a technical BSV cover rather than a plain content panel: a restrained 24px blueprint grid, accent edge, editor-like top and bottom chrome, 56px desktop title, and stronger action treatment give it visual density comparable to the dark executor without copying the executor surface.
- Clicking a card or moving keyboard focus into it physically exchanges both cards' positions with a 300ms transform: the rear card moves down and right to the front while the former front card moves up and left to the rear. Their shared frame, 40px offset, opacity, filter, blur, and scale stay unchanged throughout. Reduced-motion preference makes the same exchange immediate.
- Selection remains until the other card is clicked or focused. The exposed top-left or bottom-right edge of the rear card remains a direct pointer target.
- Mobile removes the overlap and stacks copy, actions, editor, and result in source order.

The Counter starts with source and a pre-rendered waveform. Label the preview as an example result, not as fresh execution. Selecting Run enters a textual running state, executes the source, then replaces preview data with real output and waveform. Run errors appear in the result pane with a useful next action. Do not imply that the preview was executed for this visitor.

### Lower learning path

Below the demo, show a compact ordered BSV path:

1. First Steps
2. Types
3. Modules and Interfaces
4. Scheduling
5. Rules
6. Data Types

Each item names its concept and links to a relevant Learn chapter, Practice group, or both. Use one connected sequence, not six marketing cards. After the path, show quiet text links to Verilog and Chisel references. Do not show CI claims, repository links, quality badges, statistics, or open-source claims.

## 6. Learn and Practice Loop

### Learn callout

Place one related Practice callout after the runnable example that teaches the needed concept. It contains a short sentence, problem title, and `Practice` or `실습` action. Use a quiet site surface, 1px border, 8px radius, and accent link. It must read as the next learning step, not an advertisement.

Number Learn chapters and Practice problems with zero-padded two-digit labels. A chapter keeps its reading-order number in the Docs rail and article heading. A Practice problem keeps its launch-order number on the index, related Learn callout, problem rail, problem heading, and previous or next navigation.

### Chapter navigation

At desktop widths, keep the complete current-HDL chapter rail sticky beside the article. On narrower screens, replace the rail with a closed disclosure whose trigger names the current HDL, chapter number, and chapter title. Opening it reveals the complete inventory-derived chapter list in normal document flow; it does not create a nested scroll region.

Keep the compact previous and next chapter row separate from the disclosure. Escape closes an open chapter list and returns focus to its trigger. A chapter-path change closes it after navigation. At the article end, render one previous and next chapter sequence after the prose and optional source note. Omit the unavailable direction on the first or last chapter rather than showing a disabled placeholder; keyboard order is previous, then next.

### Practice concept return

Place a visible `Review this concept` or natural Korean equivalent near the problem introduction, before the editor. Link to the exact related BSV chapter and preserve the learner's local draft when navigating away.

### Previous and next Practice path

After problem feedback and again at the page end when the workspace is long, provide previous and next problem links in launch order. Include direction, problem title, and group context. Do not render a disabled placeholder at either end of the curriculum. Keyboard focus follows previous, then next.

## 7. Practice Index

Practice index title and intro identify BSV clearly. Derive group boundaries, names, order, and problem order from the same shipped documentation and Practice inventory used by Learn. Omit chapters without Practice problems; do not maintain a second fixed group list or current total in this contract.

A solved progress record takes precedence over attempted progress or any draft. Attempted progress, or the existence of a draft key even when its value is empty, is `In progress` or `진행 중`; all other known problems are untouched. Status is always text-backed, with the solved accent check as supporting structure rather than the only signal. Malformed stored progress or drafts produce the untouched state.

When at least one known problem is in progress, show one `Continue` or `이어서 풀기` row before the groups. It points to the first in-progress problem in canonical curriculum order, not the most recently edited problem, and makes no recency claim. Solved and untouched problems are not Continue candidates.

Follow Continue with a closed native chapter-jump disclosure. Its links target the existing group sections, leave the disclosure open after activation, move focus to the target section, and remain in normal page flow. The jump list uses one column on mobile, two on tablet, and four at wide desktop widths without becoming a scroll owner.

Each problem row contains its two-digit curriculum number, kind, title, one concise concept description, action, and solved or in-progress state when present. The whole row may be a link if semantics remain valid. Do not reserve blank status space for untouched rows. Do not show points, rank, completion percentage, locked problems, streaks, account prompts, or a fabricated Continue fallback.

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

Reuse lab pane headers, rules, CodeMirror behavior, terminal, and waveform controls. Run checks execution. Submit runs server-owned correctness checks. Waveform is an execution aid only. Never describe it as grading evidence unless a future contract changes that rule.

Draft and solved state come from localStorage. Reset requires confirmation only when it would discard a changed draft. Source sent for execution or submission is temporary server input. UI must not imply cloud save, profile history, or cross-device progress.

### States

Support initial, dirty, running, run result, submitting, passed, failed, empty result, and recoverable execution error. State labels use direct language:

- English: `Ready`, `Running`, `Passed`, `Not passed`, `Run again`.
- Korean: write natural active status copy for the exact context. Prefer `실행 중`, `통과`, and a direct correction step over translated system narration.

Loading and result changes use a polite `aria-live` region. Pass, fail, and solved pair text or icon with color. Disable only actions that conflict with current execution.

## 9. Responsive Behavior

- At 1024px and wider, docs use a 208px sticky complete-chapter rail with 48px gap to fluid content. Below that breakpoint, the closed current-chapter disclosure and its separate adjacent row precede the article.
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
- The opened HDLs menu and Practice chapter jump stack into one column at 375px; their wider responsive layouts must remain viewport-bounded.
- File and result tab strips may scroll horizontally. Editor, terminal, waveform, and long diagnostics own bounded internal overflow.
- Use `min-width: 0` on flexible text. Truncate only filenames, commands, or paths when the complete value remains available.
- Test English and Korean at 375px, 768px, and 1280px.

## 10. Keyboard and Accessibility

- Target WCAG 2.2 AA: 4.5:1 normal text contrast, 3:1 large text and meaningful graphics, and 3:1 focus or component boundaries.
- Keep skip link, landmarks, headings, and reading order valid on every route.
- Every path works by keyboard: header, HDLs menu, docs rail or compact chapter disclosure, chapter jump, callout, problem groups, editor, actions, tabs, terminal, waveform controls, concept return, and previous or next links.
- Escape closes the HDLs menu and compact chapter disclosure, then restores focus to the relevant trigger. Route changes close either open navigation surface; outside pointer input also closes header menus.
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
- Every executor keeps wheel, trackpad, touch, and keyboard scrolling while hiding native
  scrollbar tracks and thumbs.
- This applies to CodeMirror, terminal output, waveform plots, file and result tabs, and
  Practice result panels.
- An open lab dialog locks background page scrolling, so the page scrollbar does not remain
  visible beside the executor.

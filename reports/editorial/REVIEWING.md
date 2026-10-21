# Editorial review evidence

Baseline: `b28dfbc98b359ceda495e4db124984899eda0d71`, fetched from
`origin/main` on October 21, 2026. Work branch:
`editorial/full-site-copyedit`. The working tree was clean before this work.

## Scope and boundaries

Read every assigned file in full, including both prose locales, activity
attributes, tables, hints, metadata copy, and comment overlays. Follow reads
through truncation. Compare prose against the actual shared examples or
problem starter and reference behavior. Search matches are candidates, not
evidence that the whole file was reviewed.

Edit only sentences that need correction. Preserve depth, behavior, IDs,
section anchors, component contracts, option ordering and answer values, URLs,
storage keys, grading contracts, and executable code. Do not translate HDL
identifiers. Do not expose grader implementation details in public prose.
Use `apply_patch` for every edit. Do not commit or run builds, servers, lab
suites, or global tests; the coordinating reviewer owns integrated validation.
Other reviewers edit disjoint paths in the shared worktree.

`STYLE-ko.md` now permits topic-appropriate introductions and useful metaphors
with explicit limits. Korean explanations use 합니다체, activity instructions
use 하세요/해 보세요, and table entries and comments may be concise. Do not
shorten every sentence or force every introduction to start with a rule.
English is independently edited, not aligned sentence by sentence.

Prefer 조합 회로, 순차 회로, 클록, 클록 에지, 상승 에지, 하강 에지,
비트 폭, 레지스터, 테스트벤치, 자리올림, 절단, 부호 확장, 0 확장,
상태 전이, 시작 코드, 기대 출력, 실제 출력, 비공개 테스트. Preserve
syntax names such as `rule`, `method`, `ActionValue`, `RegNext`, and `Wire`.
Korean UI execution and submission buttons are 실행 and 제출; English
instructions use the label actually rendered (Run/Submit, allowing case
differences). Do not change command names.

Technical corrections need the old ambiguity/error, exact rule, revised
explanation, official source or minimal executable check, and validation
status. Consult primary sources for uncertain language rules. Do not make an
unverified correction sound authoritative. Record unresolved facts explicitly.
Do not change legal policy, licensing obligations, or privacy claims.

## Review fragments

Write one JSON fragment at the assigned
`reports/editorial/reviews/<name>.json` using this shape:

```json
{
  "reviewer": "domain-name",
  "files": [
    {
      "path": "learn/example/chapter/ko.mdx",
      "locale": "KO",
      "category": "bsv",
      "reviewed": true,
      "styleIssues": [],
      "clarityIssues": [],
      "terminologyIssues": [],
      "technicalIssues": [],
      "actions": "유지",
      "changeSummary": "Specific retained explanation or actual correction.",
      "verified": false,
      "reviewEvidence": "Specific sections, conditions, activity answers, and code compared.",
      "crossLocale": "What was compared and whether technical meaning agrees."
    }
  ],
  "cases": [
    {
      "path": "actual/path",
      "section": "existing section ID or symbol",
      "before": "Exact old sentence.",
      "after": "Exact new sentence.",
      "reason": "Why this edit helps.",
      "technicalMeaningChanged": false
    }
  ],
  "technicalCorrections": [],
  "unresolved": []
}
```

Use inventory locale/category values. Actions are 유지, 부분 수정, 구조 수정,
or 기술 검증 필요. A retained file needs a content-specific reason. A changed
file records actual changes, not planned work. `reviewed` means the whole
file was read; `verified` remains false until integrated validation is known.
Do not populate rows for unread files. Technical and unresolved entries need
paths, evidence, and what still needs checking. Include at least three useful
exact before/after cases if edits warrant them; never invent edits to meet a
quota. Include every owned metadata/overlay file, even when unchanged.

The final CSV is merged by the coordinator, who checks coverage and duplicate
ownership against `inventory.json`, inspects diffs, and records checks and
residual limitations. Generated runtime output (`content/home/preview.json`)
is excluded from editorial rewriting; its source and displayed labels are
reviewed separately.

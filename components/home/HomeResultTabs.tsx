import { useRef, type KeyboardEvent } from "react";

const DEMO_VIEWS = ["code", "waveform", "output"] as const;
export type HomeDemoView = (typeof DEMO_VIEWS)[number];

type HomeResultTabLabels = Readonly<{
  group: string;
  code: string;
  waveform: string;
  output: string;
}>;

/**
 * The view tabs above the demo's panes.
 *
 * Side by side the source is always on screen, so only waveform and output are
 * tabs and the code tab is not displayed. Narrower than that the two panes
 * would each be too thin to read, so the code joins the tabs and one pane
 * shows at a time. Arrow keys move among the tabs actually displayed.
 */
export function HomeResultTabs({
  active,
  labels,
  onSelect,
}: Readonly<{
  active: HomeDemoView;
  labels: HomeResultTabLabels;
  onSelect: (view: HomeDemoView) => void;
}>) {
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const shown = DEMO_VIEWS.filter((_, index) => (tabsRef.current[index]?.getClientRects().length ?? 0) > 0);
    const current = shown.indexOf(active);
    let next = current;
    switch (event.key) {
      case "ArrowLeft":
        next = (current - 1 + shown.length) % shown.length;
        break;
      case "ArrowRight":
        next = (current + 1) % shown.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = shown.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const nextView = shown[next];
    if (!nextView) return;
    onSelect(nextView);
    tabsRef.current[DEMO_VIEWS.indexOf(nextView)]?.focus();
  }

  return (
    <div id="home-demo-views" role="tablist" aria-label={labels.group} className="flex min-w-0 items-center gap-0.5">
      {DEMO_VIEWS.map((view, index) => (
        <button
          key={view}
          ref={(node) => { tabsRef.current[index] = node; }}
          id={`home-demo-${view}-tab`}
          type="button"
          role="tab"
          aria-selected={active === view}
          aria-controls={view === "code" ? "home-demo-source" : "home-demo-result"}
          tabIndex={active === view ? 0 : -1}
          onClick={() => onSelect(view)}
          onKeyDown={handleKeyDown}
          className={`truncate rounded px-2 py-0.5 font-mono text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] ${
            view === "code" ? "lg:hidden" : ""
          } ${active === view ? "text-[#d5dae1]" : "text-[#8b95a1] hover:text-[#d5dae1]"}`}
        >
          {labels[view]}
        </button>
      ))}
    </div>
  );
}

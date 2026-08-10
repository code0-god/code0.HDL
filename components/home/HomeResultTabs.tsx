import { useRef, type KeyboardEvent } from "react";

const DEMO_VIEWS = ["waveform", "output"] as const;
export type HomeDemoView = (typeof DEMO_VIEWS)[number];

type HomeResultTabLabels = Readonly<{
  group: string;
  waveform: string;
  output: string;
}>;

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
    const current = DEMO_VIEWS.indexOf(active);
    let next = current;
    switch (event.key) {
      case "ArrowLeft":
        next = (current - 1 + DEMO_VIEWS.length) % DEMO_VIEWS.length;
        break;
      case "ArrowRight":
        next = (current + 1) % DEMO_VIEWS.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = DEMO_VIEWS.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const nextView = DEMO_VIEWS[next];
    if (!nextView) return;
    onSelect(nextView);
    tabsRef.current[next]?.focus();
  }

  return (
    <div role="tablist" aria-label={labels.group} className="flex items-center gap-0.5 border-b border-[#2b3138]/70 px-2 py-1.5">
      {DEMO_VIEWS.map((view, index) => (
        <button
          key={view}
          ref={(node) => { tabsRef.current[index] = node; }}
          id={`home-demo-${view}-tab`}
          type="button"
          role="tab"
          aria-selected={active === view}
          aria-controls="home-demo-result"
          tabIndex={active === view ? 0 : -1}
          onClick={() => onSelect(view)}
          onKeyDown={handleKeyDown}
          className={`rounded px-2 py-0.5 font-mono text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ADB5] ${
            active === view ? "text-[#d5dae1]" : "text-[#8b95a1] hover:text-[#d5dae1]"
          }`}
        >
          {labels[view]}
        </button>
      ))}
    </div>
  );
}

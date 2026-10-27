import type { Locale } from "@/lib/i18n";

export default function ChiselRuntimeNote({ locale }: Readonly<{ locale: Locale }>) {
  return (
    <p data-chisel-runtime-note className="shrink-0 border-b border-[#2b3138] px-3 py-2 text-xs leading-relaxed text-[#8b95a1] [word-break:keep-all] [overflow-wrap:anywhere]">
      <a href="https://cheerpj.com" target="_blank" rel="noreferrer" className="text-[#00ADB5] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-[#00ADB5]">CheerpJ</a>
      {locale === "ko"
        ? "로 브라우저에서 실행합니다. 첫 실행에는 Java 약 14.5 MB와 JAR 약 47 MB를 내려받습니다. 컴파일에 1분 정도 걸릴 수 있습니다. "
        : " runs Chisel in your browser. A cold Run downloads about 14.5 MB of Java and 47 MB of JARs. Compilation can take a minute. "}
      <a href={`/${locale}/licenses#chisel-runtime`} className="underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-[#00ADB5]">
        {locale === "ko" ? "라이선스" : "Licenses"}
      </a>
    </p>
  );
}

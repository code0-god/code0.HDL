import type { Locale } from "@/lib/i18n";
import licenses from "@/lib/chisel-runtime/licenses.json";
import embedded from "@/lib/chisel-runtime/embedded.json";

/** Server-only inventory; no runtime or JAR is loaded by reading these notices. */
export default function ChiselNotices({ locale }: Readonly<{ locale: Locale }>) {
  const ko = locale === "ko";
  return (
    <section id="chisel-runtime" className="[overflow-wrap:anywhere]">
      <h2>{ko ? "Chisel 브라우저 실행 도구" : "Chisel browser runtime"}</h2>
      <p>
        {ko ? "브라우저의 Java 17 실행에는 " : "Java 17 execution in the browser is powered by "}
        <a href="https://cheerpj.com">CheerpJ 4.3</a>
        {ko
          ? "을 사용합니다. CheerpJ는 Community CDN에서 불러오며 이 사이트에서 복제하거나 재배포하지 않습니다."
          : ". CheerpJ is loaded from its Community CDN, not mirrored or redistributed by this site."}
        {" "}<a href="https://cheerpj.com/docs/licensing.html">{ko ? "CheerpJ 이용 조건" : "CheerpJ license terms"}</a>
      </p>
      <p>
        {ko
          ? "아래 81개 JAR은 버전과 해시를 고정하여 제공합니다. scala-library-2.13.16.jar에는 기본형 배열과 참조형 배열을 구분하도록 Array.copy의 호환성 검사 한 곳을 수정했습니다. 그 밖의 JAR은 원본 그대로입니다. JNA에는 선택 가능한 Apache-2.0을 적용합니다. directories-26은 수정 없이 제공하며 해당 버전의 소스를 각 항목에서 확인할 수 있습니다. 비공개 기대값과 참고 답안은 포함하지 않습니다."
          : "These 81 JARs have pinned versions and hashes. The browser copy of scala-library-2.13.16.jar changes one Array.copy assignability guard to distinguish primitive and reference arrays. Other JARs are unmodified. We elect JNA's Apache-2.0 option. Unmodified directories-26 is provided with a link to its exact source release below. Private expected values and reference solutions are not included."}
      </p>
      <p>
        {ko
          ? "라이선스는 Maven POM과 상위 POM, 배포 파일의 고지를 확인했습니다. 항목을 펼치면 출처와 전문을 볼 수 있습니다. JAR에 포함된 NOTICE는 원문을 아래에 함께 제공합니다."
          : "License declarations were checked against Maven POMs, parent POMs and distribution notices. Expand an entry for provenance and full texts. Embedded NOTICE contents are reproduced below."}
      </p>
      {licenses.map((entry) => {
        const bundled = embedded.find((item) => item.name === entry.name)?.documents ?? [];
        return (
          <details key={entry.name} className="my-2 border-b border-slate-200 pb-2 dark:border-slate-800">
            <summary className="cursor-pointer text-sm">
              <code className="whitespace-normal">{entry.name}</code>
              {" — "}{entry.licenses.map((license) => license.name).join(" / ")}
            </summary>
            <ul className="text-sm">
              {entry.licenses.map((license) => (
                <li key={license.name}>{license.url ? <a href={license.url}>{license.name}</a> : license.name}</li>
              ))}
              <li><a href={entry.source}>{ko ? "해당 버전의 소스" : "Matching source release"}</a></li>
              {entry.chain.map((url, index) => (
                <li key={url}><a href={url}>{index === 0 ? "Maven POM" : `Parent POM ${index}`}</a></li>
              ))}
              {[...entry.documents, ...bundled].map((document) => (
                <li key={document.label + document.href}><a href={document.href}>{document.label}</a></li>
              ))}
            </ul>
            {bundled.filter((document) => document.text).map((document) => (
              <pre key={document.href} className="whitespace-pre-wrap text-xs">{document.text}</pre>
            ))}
          </details>
        );
      })}
    </section>
  );
}

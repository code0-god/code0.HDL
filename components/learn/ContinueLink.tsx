"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { migrateLearnStorage, readLearnVisited, type LegacyLessonMap } from "@/lib/learn-storage";

/**
 * The course's one way in: `Start` at the first chapter, or `Continue` at the
 * chapter this browser last opened in the course. Never both, so a reader is
 * not asked to choose between two beginnings. The server renders `Start`; the
 * remembered chapter replaces it after mount.
 */
export default function ContinueLink({
  track,
  lessons,
  hrefBase,
  label,
  startLabel,
  className,
  migration,
}: {
  /** The course. */
  track: string;
  /** The course's chapters, in order; the first is where `Start` leads. */
  lessons: readonly Readonly<{ id: string; title: string }>[];
  /** The course's URL; the chapter id is appended. */
  hrefBase: string;
  label: string;
  startLabel: string;
  className: string;
  /** Carries the older lesson records forward before reading, so a reader who stopped at a lesson continues at its chapter. */
  migration?: Readonly<{ legacy: LegacyLessonMap; chapters: Readonly<Record<string, readonly string[]>> }>;
}) {
  const [lessonId, setLessonId] = useState<string | null>(null);
  useEffect(() => {
    if (migration) migrateLearnStorage(migration.legacy, migration.chapters);
    setLessonId(readLearnVisited()[track] ?? null);
  }, [track, migration]);
  const lesson = lessons.find((candidate) => candidate.id === lessonId);
  if (!lesson) {
    return (
      <Link href={`${hrefBase}/${lessons[0].id}`} data-learn-start className={className}>
        {startLabel}
      </Link>
    );
  }
  return (
    <Link href={`${hrefBase}/${lesson.id}`} data-learn-continue className={className}>
      {label}: {lesson.title}
    </Link>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { migrateLearnStorage, readLearnVisited, type LegacyLessonMap } from "@/lib/learn-storage";

/** The chapter this browser last opened in a course, when there is one. */
export default function ContinueLink({
  track,
  lessons,
  hrefBase,
  label,
  className,
  migration,
}: {
  /** The course. */
  track: string;
  /** The course's chapters. */
  lessons: readonly Readonly<{ id: string; title: string }>[];
  /** The course's URL; the chapter id is appended. */
  hrefBase: string;
  label: string;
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
  if (!lesson) return null;
  return (
    <Link href={`${hrefBase}/${lesson.id}`} data-learn-continue className={className}>
      {label}: {lesson.title}
    </Link>
  );
}

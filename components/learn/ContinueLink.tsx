"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readLearnVisited } from "@/lib/learn-storage";

/** The lesson this browser last opened in a path, when there is one. */
export default function ContinueLink({
  track,
  lessons,
  hrefBase,
  label,
  className,
}: {
  track: string;
  lessons: readonly Readonly<{ id: string; title: string }>[];
  /** The path's URL; the lesson id is appended. */
  hrefBase: string;
  label: string;
  className: string;
}) {
  const [lessonId, setLessonId] = useState<string | null>(null);
  useEffect(() => {
    setLessonId(readLearnVisited()[track] ?? null);
  }, [track]);
  const lesson = lessons.find((candidate) => candidate.id === lessonId);
  if (!lesson) return null;
  return (
    <Link href={`${hrefBase}/${lesson.id}`} data-learn-continue className={className}>
      {label}: {lesson.title}
    </Link>
  );
}

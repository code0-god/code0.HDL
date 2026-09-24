import assert from "node:assert/strict";
import { test } from "node:test";
import { chapterNavigation } from "../lib/docs-navigation.ts";

const request = {
  locale: "en",
  language: "bsv",
  topics: ["first", "middle", "last"],
};

test("chapter navigation derives canonical adjacent hrefs from inventory order", () => {
  // Given a current topic in the machine-consumed inventory
  // When its navigation model is projected
  const navigation = chapterNavigation({ ...request, currentTopic: "middle" });

  // Then position and adjacent route values preserve canonical order
  assert.deepEqual(navigation, {
    position: 1,
    previous: { slug: "first", href: "/docs/en/bsv/first" },
    next: { slug: "last", href: "/docs/en/bsv/last" },
  });
});

test("chapter navigation omits unavailable endpoints", () => {
  assert.deepEqual(chapterNavigation({ ...request, currentTopic: "first" }), {
    position: 0,
    next: { slug: "middle", href: "/docs/en/bsv/middle" },
  });
  assert.deepEqual(chapterNavigation({ ...request, currentTopic: "last" }), {
    position: 2,
    previous: { slug: "middle", href: "/docs/en/bsv/middle" },
  });
});

test("chapter navigation rejects a topic outside its inventory", () => {
  assert.equal(chapterNavigation({ ...request, currentTopic: "missing" }), null);
});

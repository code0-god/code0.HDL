/**
 * Verifies that code0.HDL carries no database dependencies.
 * No running server required — purely static checks.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8"));

const DB_PACKAGES = [
  "@prisma/client",
  "prisma",
  "pg",
  "postgres",
  "mysql",
  "mysql2",
  "mongodb",
  "mongoose",
  "sequelize",
  "typeorm",
  "knex",
  "drizzle-orm",
  "better-sqlite3",
  "sqlite3",
  "next-auth",
];

const allDeps = {
  ...pkg.dependencies,
  ...pkg.devDependencies,
  ...pkg.peerDependencies,
  ...pkg.optionalDependencies,
};

test("package.json contains no database dependencies", () => {
  const found = DB_PACKAGES.filter((dep) => dep in allDeps);
  assert.deepEqual(
    found,
    [],
    `Found forbidden DB packages: ${found.join(", ")}`
  );
});

test("no Prisma schema file in repo", () => {
  const candidates = [
    resolve(ROOT, "prisma/schema.prisma"),
    resolve(ROOT, "schema.prisma"),
  ];
  const found = candidates.filter(existsSync);
  assert.deepEqual(found, [], `Found Prisma schema files: ${found.join(", ")}`);
});

test("no database-related environment variables referenced in package scripts", () => {
  const scripts = Object.values(pkg.scripts ?? {}).join(" ");
  const dbEnvVars = ["DATABASE_URL", "POSTGRES_", "MYSQL_", "MONGODB_URI"];
  const found = dbEnvVars.filter((v) => scripts.includes(v));
  assert.deepEqual(
    found,
    [],
    `DB env vars in scripts: ${found.join(", ")}`
  );
});

test("package name and license are set correctly", () => {
  assert.ok(pkg.name, "package.json must have a name");
  assert.equal(pkg.license, "MIT", "license must be MIT");
});

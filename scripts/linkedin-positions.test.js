import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";
import { parsePositions, planImport, readPositions } from "./linkedin-positions.js";

const HEADER = "Company Name,Title,Description,Location,Started On,Finished On";
const FIXTURE = fileURLToPath(new URL("./fixtures/linkedin-positions.csv", import.meta.url));
const fixtureRows = () => readPositions(readFileSync(FIXTURE));

const position = (role, startDate, endDate, extra = {}) => ({
  id: `id-${role}-${startDate}`,
  role,
  startDate,
  endDate,
  description: "Site description",
  bullets: ["Site bullet"],
  ...extra,
});

const site = () => ({
  work: [
    {
      id: "work-acme",
      org: "Acme Robotics",
      score: 80,
      image: "/images/work/acme.webp",
      positions: [
        position("Technician", "2022-03-01", "2024-05-01"),
        position("Technician II", "2024-05-01", null),
      ],
    },
    {
      id: "work-corner-shop",
      org: "Corner Shop",
      score: 10,
      image: "/images/work/shop.webp",
      positions: [position("Cashier", "2019-01-01", "2020-01-01")],
    },
  ],
  education: [{ id: "edu-1", org: "Acme Robotics", positions: [position("Course", "2022-03-01", null)] }],
});

function zip(files) {
  const locals = [];
  const central = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = deflateRawSync(Buffer.from(text));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(Buffer.byteLength(name), 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt16LE(Buffer.byteLength(name), 28);
    entry.writeUInt32LE(offset, 42);
    locals.push(local, Buffer.from(name), data);
    central.push(entry, Buffer.from(name));
    offset += 30 + Buffer.byteLength(name) + data.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...central, end]);
}

test("reads quoted values, line breaks, a BOM and Windows line endings", () => {
  const csv = `\uFEFF${readFileSync(FIXTURE, "utf8").replace(/\r?\n/g, "\r\n")}`;
  const rows = parsePositions(csv);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[0], {
    company: "Northwind Labs",
    title: "Platform Engineer",
    description: 'Runs the "build" platform, and keeps it fast.',
    start: "2026-02",
    end: null,
  });
  assert.equal(rows[1].company, "Acme Robotics, Ltd.");
});

test("finds the positions file in a ZIP, even under a translated name", () => {
  const csv = readFileSync(FIXTURE, "utf8");
  const other = "School Name,Start Date\nSome School,2010\n";
  assert.deepEqual(readPositions(zip({ "Education.csv": other, "Positions.csv": csv })), fixtureRows());
  assert.deepEqual(readPositions(zip({ "Education.csv": other, "Positionen.csv": csv })), fixtureRows());
  assert.throws(() => readPositions(zip({ "Education.csv": other })), /no Positions\.csv/);
  assert.throws(() => readPositions(Buffer.from("PK but not a ZIP")), /Can't read this ZIP/);
});

test("rejects unexpected columns and dates with a clear message", () => {
  assert.throws(
    () => parsePositions("Company Name,Title,Start Date,Finished On\nA,B,Jan 2020,\n"),
    /Missing: Started On\n {2}Unexpected: Start Date/
  );
  assert.throws(() => parsePositions(`${HEADER},Pay\n`), /Unexpected: Pay/);
  assert.throws(() => parsePositions(""), /Missing: Company Name/);
  assert.throws(() => parsePositions(`${HEADER}\nA,B,,,01/02/2020,\n`), /"Started On" is "01\/02\/2020"/);
  assert.throws(() => parsePositions(`${HEADER}\nA,B\n`), /has 2 values/);
});

test("adds, updates and keeps entries without touching the site's own content", () => {
  const before = site();
  const { next, added, updated, missing } = planImport(before, fixtureRows());

  assert.deepEqual(before, site());
  assert.deepEqual(next.education, before.education);

  const [acme, shop, northwind] = next.work;
  assert.deepEqual(acme, {
    ...before.work[0],
    positions: [
      before.work[0].positions[0],
      { ...before.work[0].positions[1], role: "Senior Technician", endDate: "2026-01-01" },
    ],
  });
  assert.deepEqual(shop, before.work[1]);
  assert.deepEqual(northwind, {
    id: "work-northwind-labs",
    org: "Northwind Labs",
    positions: [
      {
        id: "work-northwind-labs-platform-engineer-2026",
        role: "Platform Engineer",
        startDate: "2026-02-01",
        endDate: null,
        description: 'Runs the "build" platform, and keeps it fast.',
        bullets: [],
      },
    ],
  });

  assert.equal(added.length, 1);
  assert.equal(updated.length, 1);
  assert.deepEqual(missing.map((entry) => entry.position.role), ["Cashier"]);

  const again = planImport(next, fixtureRows());
  assert.deepEqual([again.added, again.updated], [[], []]);
  assert.deepEqual(again.next, next);
});

test("puts a new position in its existing organisation, in date order", () => {
  const rows = parsePositions(`${HEADER}\nAcme Robotics - Haifa,Intern,,,Jun 2021,Feb 2022\n`);
  const { next } = planImport(site(), rows);
  assert.equal(next.work.length, 2);
  assert.deepEqual(next.work[0].positions.map((p) => p.role), ["Intern", "Technician", "Technician II"]);
});

test("prefers an exact organisation name over a longer one", () => {
  const data = site();
  data.work.push({ id: "work-acme-short", org: "Acme", positions: [position("Tester", "2022-03-01", null)] });
  const { next } = planImport(data, parsePositions(`${HEADER}\nAcme Inc.,QA Lead,,,Mar 2022,\n`));
  assert.equal(next.work[2].positions[0].role, "QA Lead");
  assert.equal(next.work[0].positions[0].role, "Technician");
});

test("tells two positions with the same title apart by start date", () => {
  const data = site();
  data.work[0].positions = [
    position("Consultant & Instructor", "2023-12-01", "2025-03-01", { bullets: ["First time"] }),
    position("Consultant & Instructor", "2025-08-01", null, { bullets: ["Second time"] }),
  ];
  const rows = parsePositions(
    `${HEADER}\nAcme Robotics,Consultant & Instructor,,,Aug 2025,Aug 2026\n` +
      "Acme Robotics,Consultant & Instructor,,,Dec 2023,Mar 2025\n"
  );
  const { next, added, updated, uncertain } = planImport(data, rows);
  assert.deepEqual([added, uncertain], [[], []]);
  assert.deepEqual(updated.map((u) => u.changes), [{ endDate: "2026-08-01" }]);
  assert.deepEqual(next.work[0].positions[0], data.work[0].positions[0]);
  assert.deepEqual(next.work[0].positions[1].bullets, ["Second time"]);
});

test("updates a reworded title when organisation and start date match", () => {
  const data = site();
  data.work[1].positions = [position("Freelance IT Support", "2017-02-01", "2019-07-01")];
  const rows = parsePositions(`${HEADER}\nCorner Shop,Tech Support,,,Feb 2017,Jul 2019\n`);
  const { added, updated, uncertain } = planImport(data, rows);
  assert.deepEqual([added, uncertain], [[], []]);
  assert.deepEqual(updated.map((u) => u.changes), [{ role: "Tech Support" }]);
});

test("asks when the start date differs, then follows the answer", () => {
  const rows = parsePositions(`${HEADER}\nCorner Shop,Till Operator,,,Feb 2019,Jan 2020\n`);
  const [{ row, candidates }] = planImport(site(), rows).uncertain;
  assert.deepEqual(candidates.map((c) => c.position.role), ["Cashier"]);

  const same = planImport(site(), rows, new Map([[row, candidates[0].position.id]]));
  assert.deepEqual(same.updated[0].changes, { role: "Till Operator", startDate: "2019-02-01" });
  assert.deepEqual([same.added, same.uncertain], [[], []]);

  const separate = planImport(site(), rows, new Map([[row, null]]));
  assert.equal(separate.added.length, 1);
  assert.deepEqual([separate.updated, separate.uncertain], [[], []]);
});

test("asks when two positions at one organisation start in the same month", () => {
  const data = site();
  data.work[1].positions.push(position("Stock Clerk", "2019-01-01", "2019-06-01"));
  const rows = parsePositions(`${HEADER}\nCorner Shop,Assistant,,,Jan 2019,Jan 2020\n`);
  assert.equal(planImport(data, rows).uncertain[0].candidates.length, 2);
});

test("a year without a month matches the site's date in that year", () => {
  const { added, updated } = planImport(site(), parsePositions(`${HEADER}\nCorner Shop,Cashier,,,2019,2020\n`));
  assert.deepEqual([added, updated], [[], []]);
});

test("asks about a different organisation name once, then remembers it", () => {
  const rows = parsePositions(`${HEADER}\nMain Street Retail,Cashier,,,Jan 2019,Jan 2020\n`);
  const [{ row, candidates }] = planImport(site(), rows).uncertain;
  assert.equal(candidates[0].org.org, "Corner Shop");

  const { next } = planImport(site(), rows, new Map([[row, candidates[0].position.id]]));
  assert.equal(next.work[1].org, "Corner Shop");
  assert.deepEqual(next.work[1].linkedinNames, ["Main Street Retail"]);

  const again = planImport(next, rows);
  assert.deepEqual([again.added, again.updated, again.uncertain], [[], [], []]);
});

test("skips rows without a start date", () => {
  const { added, skipped } = planImport(site(), parsePositions(`${HEADER}\nSomewhere,Helper,,,,\n`));
  assert.equal(added.length, 0);
  assert.equal(skipped.length, 1);
});

test("the command writes only after a yes, and a second run changes nothing", (t) => {
  const root = mkdtempSync(join(tmpdir(), "linkedin import "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "src/data"), { recursive: true });
  cpSync(fileURLToPath(new URL(".", import.meta.url)), join(root, "scripts"), { recursive: true });
  cpSync(fileURLToPath(new URL("../package.json", import.meta.url)), join(root, "package.json"));

  const dataFile = join(root, "src/data/experience.json");
  const original = JSON.stringify(site(), null, 2).replaceAll("\n", "\r\n");
  writeFileSync(dataFile, original);

  const script = join(root, "scripts/import-linkedin.js");
  const run = (input, args = [FIXTURE]) =>
    execFileSync(process.execPath, [script, ...args], { input, encoding: "utf8" });

  assert.match(run("n\n"), /Nothing was written/);
  assert.match(run(""), /Nothing was written/);
  assert.equal(readFileSync(dataFile, "utf8"), original);

  const output = run("y\n");
  assert.match(output, /\+ Northwind Labs: Platform Engineer \(2026-02 to present\)/);
  assert.match(output, /title: Technician II -> Senior Technician/);
  assert.match(output, /- Corner Shop: Cashier/);

  const written = readFileSync(dataFile, "utf8");
  assert.deepEqual(JSON.parse(written), planImport(site(), fixtureRows()).next);
  assert.doesNotMatch(written, /[^\r]\n/);

  assert.match(run(""), /No changes/);
  assert.equal(readFileSync(dataFile, "utf8"), written);

  const unsure = join(root, "unsure.csv");
  writeFileSync(unsure, `${HEADER}\nMain Street Retail,Cashier,,,Jan 2019,Jan 2020\n`);
  assert.match(run("", [unsure]), /Is it one of these[^]*Nothing was written/);
  assert.equal(readFileSync(dataFile, "utf8"), written);
  assert.match(run("7\n1\ny\n", [unsure]), /remembers that LinkedIn calls it "Main Street Retail"/);
  assert.match(run("", [unsure]), /No changes/);

  const failed = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /^Usage:/);
});

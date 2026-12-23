import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import { createInterface } from "node:readline";
import { planImport, readPositions } from "./linkedin-positions.js";

const DATA_FILE = new URL("../src/data/experience.json", import.meta.url);
const USAGE = 'Usage: npm run import:linkedin "C:\\path\\to\\Positions.csv" (or the downloaded .zip)';

const month = (iso) => (iso ? iso.slice(0, 7) : "present");
const describe = (org, p) => `${org.org}: ${p.role} (${month(p.startDate)} to ${month(p.endDate)})`;

function printPlan({ added, updated, missing, skipped }) {
  const section = (title, lines) => {
    if (lines.length) console.log(`\n${title}\n${lines.map((line) => `  ${line}`).join("\n")}`);
  };

  section(
    "New positions",
    added.flatMap(({ org, position, company, isNewOrg }) => [
      `+ ${describe(org, position)}`,
      ...(!isNewOrg && company !== org.org ? [`    LinkedIn calls it "${company}"`] : []),
      ...(position.description ? [`    Description: ${position.description}`] : []),
    ])
  );
  section(
    "Changed positions",
    updated.flatMap(({ org, before, changes, linkedinName }) => [
      `~ ${describe(org, before)}`,
      ...Object.entries(changes).map(([field, value]) =>
        field === "role"
          ? `    title: ${before.role} -> ${value}`
          : `    ${field === "startDate" ? "start" : "end"}: ${month(before[field])} -> ${month(value)}`
      ),
      ...(linkedinName ? [`    remembers that LinkedIn calls it "${linkedinName}"`] : []),
    ])
  );
  section(
    "On the site but not in the export (kept as they are)",
    missing.map(({ org, position }) => `- ${describe(org, position)}`)
  );
  section(
    "Skipped, because LinkedIn has no company, title or start date for them",
    skipped.map((row) => `- ${row.company || "(no company)"}: ${row.title || "(no title)"}`)
  );
}

/** Asks questions on one stdin reader, so that piped answers aren't lost between them. */
function createPrompt() {
  const reader = createInterface({ input: process.stdin, output: process.stdout });
  const lines = reader[Symbol.asyncIterator]();
  return {
    /** Resolves to null when there is no more input, for example after Ctrl+C. */
    async ask(question) {
      reader.setPrompt(question);
      reader.prompt();
      const { value, done } = await lines.next();
      return done ? null : value.trim().toLowerCase();
    },
    close: () => reader.close(),
  };
}

/** Returns the id of the matching position, null for a new one, or undefined to stop. */
async function askWhichPosition(prompt, { row, candidates }) {
  const dates = `${row.start} to ${row.end ?? "present"}`;
  console.log(`\nNot sure about this LinkedIn position:\n  ${row.company}: ${row.title} (${dates})`);
  console.log("Is it one of these on the site?");
  candidates.forEach(({ org, position }, i) => console.log(`  ${i + 1}  ${describe(org, position)}`));
  console.log("  n  No, it is a new position");

  for (;;) {
    const answer = await prompt.ask(`Type 1${candidates.length > 1 ? `-${candidates.length}` : ""} or n: `);
    if (answer === null) return undefined;
    if (answer === "n") return null;
    const chosen = /^\d+$/.test(answer) && candidates[Number(answer) - 1];
    if (chosen) return chosen.position.id;
  }
}

async function main() {
  const [exportPath, ...extra] = process.argv.slice(2);
  if (!exportPath) throw new Error(USAGE);
  if (extra.length) throw new Error(`Put quotes around the path if it contains spaces.\n${USAGE}`);

  // npm runs scripts from the project root; INIT_CWD is where the user typed the command.
  const rows = readPositions(readFileSync(resolve(process.env.INIT_CWD ?? "", exportPath)));
  if (!rows.length) throw new Error("The export contains no positions.");

  const source = readFileSync(DATA_FILE, "utf8");
  const experience = JSON.parse(source);
  const prompt = createPrompt();
  try {
    const answers = new Map();
    let plan = planImport(experience, rows, answers);
    while (plan.uncertain.length) {
      const id = await askWhichPosition(prompt, plan.uncertain[0]);
      if (id === undefined) {
        console.log("\nNothing was written.");
        return;
      }
      answers.set(plan.uncertain[0].row, id);
      plan = planImport(experience, rows, answers);
    }

    printPlan(plan);
    if (!plan.added.length && !plan.updated.length) {
      console.log("\nNo changes. The site already matches the export.");
      return;
    }
    const answer = await prompt.ask("\nWrite these changes to src/data/experience.json? (y/N) ");
    if (answer !== "y" && answer !== "yes") {
      console.log("\nNothing was written.");
      return;
    }
    save(plan, source);
  } finally {
    prompt.close();
  }
}

function save(plan, source) {
  // Keep the file's own line endings so that a Windows checkout gets a small diff.
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const json = JSON.stringify(plan.next, null, 2) + (source.endsWith("\n") ? "\n" : "");
  writeFileSync(DATA_FILE, json.replaceAll("\n", eol));

  console.log("\nUpdated src/data/experience.json. Check it with: git diff");
  if (plan.added.length) {
    console.log("New positions have no bullets. Add them, and any description, by hand.");
  }
  if (plan.added.some((entry) => entry.isNewOrg)) {
    console.log(
      'New organisations also need an "image" (a logo in public/images/work) and a "score".\n' +
        "/resume shows only the highest-scored organisations; without a score they rank last."
    );
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

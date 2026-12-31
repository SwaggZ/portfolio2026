import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { HEADLINE, DESCRIPTION } from "../src/data/headline.js";
import { getResumeData } from "../src/resume/getResumeData.js";
import workProjects from "../src/data/workProjects.json" with { type: "json" };
import personal from "../src/data/projects.json" with { type: "json" };
import technologies from "../src/data/technologies.json" with { type: "json" };
import experience from "../src/data/experience.json" with { type: "json" };

test("homepage metadata matches professional positioning", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes(HEADLINE));
  assert.ok(html.includes(DESCRIPTION));
  assert.doesNotMatch(html, /Game Developer/);
});

test("infrastructure projects lead the featured carousel", () => {
  const featured = [...personal.featured, ...workProjects.filter((p) => p.featured)]
    .sort((a, b) => b.score - a.score).slice(0, 5);
  assert.deepEqual(featured.slice(0, 3).map((p) => p.id), [
    "technion-mcp", "classroom-manager", "classroom-control",
  ]);
  assert.ok(featured.some((p) => p.id === "semoriq"));
});

test("skill groups and resume reflect supported experience", () => {
  assert.equal(technologies.groups[0].title, "Infrastructure & networking");
  const names = technologies.groups.flatMap((g) => g.items.map((t) => t.name));
  assert.ok(names.includes("Linux fundamentals"));
  assert.ok(names.includes("PowerShell"));
  assert.ok(names.includes("Render & Vercel Hosting"));
  assert.ok(names.includes("Supabase"));
  assert.ok(!names.includes("Fl Studio"));
  assert.equal(new Set(names).size, names.length);
  assert.doesNotMatch(names.join(" "), /Kubernetes|Red Hat|Ansible|Jenkins|Slurm|InfiniBand|RDMA/i);
  assert.match(JSON.stringify(getResumeData().work[0]), /24 classroom workstations/);
  assert.match(JSON.stringify(experience.work[0]), /24 classroom workstations/);
});

test("technology icon component has no undefined references", async () => {
  const { ESLint } = await import("eslint");
  const eslint = new ESLint();
  const results = await eslint.lintFiles(["src/components/TechnologiesGrid.jsx"]);
  assert.equal(results.reduce((total, result) => total + result.errorCount, 0), 0,
    (await eslint.loadFormatter("stylish")).format(results));
});

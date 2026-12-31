import assert from "node:assert/strict";
import test from "node:test";
import { getInfrastructureResumeData } from "../src/resume/getInfrastructureResumeData.js";

test("infrastructure resume retains all four military roles and current position", () => {
  const data = getInfrastructureResumeData({ name: "Aviv", links: [] });
  assert.equal(data.work.length, 5);
  assert.equal(data.work[0].role, "Network Administrator");
  assert.equal(data.work.at(-1).role, "Technology Specialist");
  assert.equal(data.work.at(-1).start, "Sep 2020");
  assert.equal(data.work.at(-1).end, "Apr 2023");
  assert.equal(data.header.title, "IT Infrastructure | AI Systems & Automation");
  assert.ok(data.projects.some((p) => p.title === "Technion MCP"));
  assert.ok(!JSON.stringify(data).includes("Slurm"));
});

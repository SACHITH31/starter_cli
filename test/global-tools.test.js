"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { collectGlobalTools, formatGlobalToolsReport } = require("../bin/global-tools");

test("collects globally installed npm packages and tool versions", () => {
  const commands = [];
  const exec = (command) => {
    commands.push(command);
    if (command === "npm --version") return "10.8.2";
    if (command === "pnpm --version") return "9.15.0";
    if (command === "git --version") return "git version 2.47.1";
    if (command === "npm list --global --depth=0 --json") {
      return JSON.stringify({
        dependencies: {
          typescript: { version: "5.7.3" },
          "npm-check-updates": { version: "17.1.14" }
        }
      });
    }
    throw new Error("Unexpected command: " + command);
  };

  const result = collectGlobalTools({ packageManager: "pnpm", exec, nodeVersion: "v22.13.1" });
  assert.equal(result.nodeVersion, "v22.13.1");
  assert.equal(result.npmVersion, "10.8.2");
  assert.equal(result.packageManagerVersion, "9.15.0");
  assert.equal(result.gitVersion, "git version 2.47.1");
  assert.deepEqual(result.packages, [
    { name: "npm-check-updates", version: "17.1.14" },
    { name: "typescript", version: "5.7.3" }
  ]);
  assert.ok(commands.includes("npm list --global --depth=0 --json"));
});

test("formats an inventory and clearly distinguishes global tools from project dependencies", () => {
  const report = formatGlobalToolsReport({
    nodeVersion: "v22.13.1",
    npmVersion: "10.8.2",
    packageManager: "npm",
    packageManagerVersion: "10.8.2",
    gitVersion: "git version 2.47.1",
    packages: [{ name: "typescript", version: "5.7.3" }]
  });

  assert.match(report, /# Global Development Tools/);
  assert.match(report, /\`typescript\` — 5\.7\.3/);
  assert.match(report, /installs application dependencies locally/);
  assert.match(report, /point-in-time snapshot/);
});

test("handles unavailable or invalid global package output", () => {
  const result = collectGlobalTools({
    exec: () => { throw new Error("command unavailable"); }
  });
  assert.deepEqual(result.packages, []);
  assert.equal(result.npmVersion, "Not detected");
  assert.match(formatGlobalToolsReport(result), /No global npm packages were detected/);
});

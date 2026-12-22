"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execSync } = require("node:child_process");

function run(command, exec = execSync, shell) {
  try {
    return exec(command, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], shell }).trim();
  } catch (error) {
    return typeof error.stdout === "string" ? error.stdout.trim() : "";
  }
}

function collectGlobalTools({ packageManager = "npm", exec = execSync, nodeVersion = process.version, shell } = {}) {
  const npmVersion = run("npm --version", exec, shell) || "Not detected";
  const packageManagerVersion = run(packageManager + " --version", exec, shell) || "Not detected";
  const gitVersion = run("git --version", exec, shell) || "Not detected";
  let packages = [];

  const output = run("npm list --global --depth=0 --json", exec, shell);
  if (output) {
    try {
      const parsed = JSON.parse(output);
      packages = Object.entries(parsed.dependencies || {})
        .map(([name, details]) => ({ name, version: details.version || "unknown" }))
        .sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      // Keep the report useful even when npm returns malformed or partial JSON.
    }
  }

  return { nodeVersion, npmVersion, packageManager, packageManagerVersion, gitVersion, packages };
}

function formatGlobalToolsReport(info) {
  const packageLines = info.packages.length
    ? info.packages.map(({ name, version }) => `- \`${name}\` — ${version}`).join("\n")
    : "- No global npm packages were detected, or the global package list was unavailable.";

  return `# Global Development Tools

This file is an environment snapshot captured when this project was generated.
It lists tools available globally on the machine; it does not mean stack-starter-cli installed them.

## Runtime and tooling

| Tool | Detected version |
| --- | --- |
| Node.js | ${info.nodeVersion} |
| npm | ${info.npmVersion} |
| Selected package manager | ${info.packageManager} (${info.packageManagerVersion}) |
| Git | ${info.gitVersion} |

## Globally installed npm packages

${packageLines}

## Notes

- Dependencies for this generated project are installed locally in its \`client/\` and/or \`server/\` directory.
- This is a point-in-time snapshot. Re-run \`npm list --global --depth=0\` to inspect the current global npm packages.
- Global package names and versions are recorded; machine-specific installation paths are intentionally omitted.
`;
}

function writeGlobalToolsReport(projectPath, options) {
  const info = collectGlobalTools(options);
  fs.writeFileSync(path.join(projectPath, "GLOBAL-TOOLS.md"), formatGlobalToolsReport(info), "utf8");
  return info;
}

module.exports = { collectGlobalTools, formatGlobalToolsReport, writeGlobalToolsReport };

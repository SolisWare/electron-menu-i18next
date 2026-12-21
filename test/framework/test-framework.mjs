/**
 * Copyright (c) 2026 SolisWare and contributors.
 *
 * All rights reserved. Licensed under the MIT license.
 * See the LICENSE file in the project root directory for details.
 */
import { appendFile } from "node:fs/promises";

const tests = [];
let testContext = "";

export function setTestContext(context) {
  testContext = context;
}

export function test(name, callback) {
  tests.push({
    file: testContext || name,
    name: testContext ? `${testContext} > ${name}` : name,
    callback,
  });
}

export async function run(suite) {
  const failures = [];

  for (const test of tests) {
    try {
      await test.callback();
      console.log(`pass: ${test.name}`);
    } catch (error) {
      failures.push(test);
      console.error(`fail: ${test.name}`);
      console.error(error);
    }
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    const files = new Set(tests.map((test) => test.file));
    const failedFiles = new Set(failures.map((test) => test.file));
    const summary = [
      `## ${suite} Test Report`,
      "",
      "### Summary",
      "",
      formatResult("Test Files", files.size, failedFiles.size),
      formatResult("Test Results", tests.length, failures.length),
      "",
    ];

    if (failures.length > 0) {
      summary.push("### Failed tests", "");
      for (const { name } of failures) {
        summary.push(`- \`${name.replaceAll("`", "'")}\``);
      }
      summary.push("");
    }

    await appendFile(process.env.GITHUB_STEP_SUMMARY, summary.join("\n"));
  }

  if (failures.length > 0) {
    throw new Error(`${failures.length} test(s) failed`);
  }
}

function formatResult(label, total, failed) {
  const passed = total - failed;
  const counts = [`✅ **${passed} ${passed === 1 ? "pass" : "passes"}**`];
  if (failed > 0) {
    counts.push(`❌ **${failed} failed**`);
  }
  counts.push(`${total} total`);
  return `- **${label}**: ${counts.join(" · ")}`;
}

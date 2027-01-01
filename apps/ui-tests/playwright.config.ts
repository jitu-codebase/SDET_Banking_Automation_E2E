import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";
import { config, testEnvironment } from "../../config/environment";
import { resolve } from "node:path";

const testDir = defineBddConfig({
  features: "./src/features/**/*.feature",
  steps: ["./src/steps/**/*.ts", "../api-tests/src/steps/**/*.ts"],
  outputDir: ".feature-gen/ui-tests",
  importTestFrom: "./src/fixtures/hybrid.fixture.ts",
  disableWarnings: { importTestFrom: true },
});

const requiresLogin = /(?:^|\s)@automationLab(?=\s|$)/;
const configuredWorkers = process.env.WORKERS;

const workers = configuredWorkers
  ? Number(configuredWorkers)
  : process.env.CI
    ? 4
    : undefined;

if (workers !== undefined && (!Number.isInteger(workers) || workers < 1)) {
  throw new Error(
    `Invalid WORKERS value: "${configuredWorkers}". WORKERS must be a positive integer.`,
  );
}

const slowMo = Number(process.env.SLOW_MO ?? "0");

if (!Number.isFinite(slowMo) || slowMo < 0) {
  throw new Error(
    `Invalid SLOW_MO value: "${process.env.SLOW_MO}". SLOW_MO must be a non-negative number.`,
  );
}

export default defineConfig({
  testDir,

  fullyParallel: true,

  workers,

  forbidOnly: !!process.env.CI,

  retries: process.env.CI ? 1 : 0,

  reporter: [
    ["list"],
    [
      "html",
      {
        outputFolder: "playwright-report",
        open: "never",
      },
    ],
    [
      "junit",
      {
        outputFile: "reports/junit.xml",
      },
    ],
  ],
  
  use: {
    baseURL: config.BASE_URL,
    headless: process.env.HEADLESS !== "false",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    trace: "on-first-retry",
    navigationTimeout: 30_000,
    actionTimeout: 20_000,
    launchOptions: {
      slowMo,
    },
  },

  expect: {
    timeout: 20_000,
  },

  projects: [
    {
      name: "CHROME_UI",
      testDir,
      grepInvert: requiresLogin,
      use: {
        ...devices["Desktop Chrome"],
      },
    },
    // {
    //   name: "FIREFOX",
    //   testDir,
    //   use: {
    //     ...devices["Desktop Firefox"],
    //   },
    // },
    {
      name: "setup",
      testDir: "./src/auth",
      testMatch: /auth\.setup\.ts/,
      use: {
        ...devices["Desktop Chrome"],
      },
    },
    {
      name: "CHROME",
      testDir,
      grep: requiresLogin,
      dependencies: ["setup"],
      use: {
        ...devices["Desktop Chrome"],
        storageState: resolve(__dirname, ".auth/automation-user.json"),
      },
    },
  ],
});

console.log(`Test Environment: ${testEnvironment}`);
console.log(`Base URL: ${config.BASE_URL}`);
console.log(`Workers: ${workers ?? "Playwright default"}`);
console.log(`Slow Motion: ${slowMo}ms`);

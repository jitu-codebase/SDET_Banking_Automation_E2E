# Playwright-BDD Transform Cache and `bddTestData` Lookup Failure

## 1. Issue identified

During API test execution, the test was discovered but failed before the
API request was executed.

**Command used:**

``` bash
LOG_LEVEL=DEBUG pnpm test:api --grep="@apiDeleteUser"
```

**Observed error:**

``` text
Error: bddTestData not found for test:
.../delete-user.feature.spec.js:7
at errorBddTestDataNotFound ...
```

The failure occurred during Playwright-BDD test metadata lookup. It was
not caused by the API endpoint, request payload, authentication, or
backend response.

## 2. Root cause

The framework uses Playwright-BDD to convert Gherkin feature files into
generated Playwright test specifications.

The relevant execution flow is:

``` text
Gherkin feature file
        |
        v
playwright-bdd (bddgen)
        |
        v
Generated Playwright spec
        |
        v
Playwright transforms the generated spec
        |
        v
Playwright-BDD resolves test metadata (bddTestData)
        |
        v
Step definitions and test execution
```

Playwright-BDD associates generated Playwright tests with BDD metadata,
including the generated test's source line.

In this incident:

-   BDD metadata recorded the test declaration at line **6**.
-   Playwright reported the transformed test location at line **7**.
-   The transform cache contained a compiled JavaScript file (`.js`)
    without its corresponding source map (`.map`).
-   Without the source map, the original source location could not be
    mapped reliably.
-   The line mismatch prevented the metadata lookup from finding the
    corresponding `bddTestData`.

As a result, the test failed before reaching its step execution.

### Why the source map matters

A source map maps transformed JavaScript locations back to the original
generated test file and line number.

For example:

``` text
Generated spec: line 6
        |
        | source-map mapping
        v
Transformed JavaScript: corresponding original location
```

If the source map is missing or stale, the reported location can differ
from the location stored in BDD metadata. In this incident, that
mismatch was line 6 versus line 7.

## 3. Immediate recovery

The issue was resolved locally by clearing the stale Playwright
transform cache and rerunning the test.

This forced Playwright to regenerate the transformed test artifacts and
their source maps.

**Important:** Clearing the cache was a recovery action. It does not, by
itself, prevent the same cache inconsistency from recurring.

## 4. Why this is relevant to Playwright-BDD

This failure is related to the way Playwright-BDD generates Playwright
tests and associates them with BDD metadata.

It should not be described as a general failure of all BDD frameworks.

Cucumber.js has a different execution model. It runs feature files
through its own runtime and step-definition matching mechanism. It does
not use this same Playwright-BDD generated-test metadata lookup path.

That means this particular `bddTestData` line-mapping failure is
specific to the Playwright-BDD and Playwright integration path. It does
**not** prove that Cucumber-BDD is universally more reliable or that
Playwright-BDD is inherently unstable.

## 5. Proposed preventive fix

The repository contains a wrapper script:

``` text
scripts/run-playwright.mjs
```

The purpose of this wrapper is to start Playwright with a predictable
transform-cache directory.

Playwright 1.65.0 supports the `PLAYWRIGHT_TRANSFORM_CACHE_DIR`
environment variable. The repository's resolved Playwright version is
1.65.0.

### Recommended cache structure

Use separate persistent cache directories for each test project:

``` text
repo-root/
├── scripts/
│   └── run-playwright.mjs
├── tmp/
│   └── playwright-transform-cache/
│       ├── api-tests/
│       ├── ui-tests/
│       └── db-tests/
└── apps/
    ├── api-tests/
    ├── ui-tests/
    └── db-tests/
```

Project-specific directories reduce the risk of different test projects
interfering with each other's cache. They do not, by themselves,
eliminate races between two simultaneous runs of the same project.

### Recommended `scripts/run-playwright.mjs`

``` javascript
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, "..");
const projectName = basename(process.cwd());

const cacheDir =
  process.env.PLAYWRIGHT_TRANSFORM_CACHE_DIR ||
  resolve(
    repoRoot,
    "tmp",
    "playwright-transform-cache",
    projectName
  );

mkdirSync(cacheDir, { recursive: true });

const args = process.argv.slice(2);

console.log(`[Playwright] Project: ${projectName}`);
console.log(`[Playwright] Transform cache: ${cacheDir}`);

const result = spawnSync(
  "pnpm",
  ["exec", "playwright", "test", ...args],
  {
    cwd: process.cwd(),
    stdio: "inherit",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      PLAYWRIGHT_TRANSFORM_CACHE_DIR: cacheDir,
    },
  }
);

if (result.error) {
  console.error("[Playwright] Execution failed:", result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
```

This implementation: - Sets a persistent transform-cache directory. -
Separates API, UI, and DB project caches based on the current project
directory. - Creates the cache directory if it does not exist. -
Preserves the current environment variables. - Forwards CLI arguments
such as `--grep`, `--project`, and `--list`. - Returns the Playwright
process exit status to Nx and the calling shell. - Avoids deleting cache
files recursively on every run.

If `PLAYWRIGHT_TRANSFORM_CACHE_DIR` is explicitly set in the
environment, it overrides the project-specific default. Ensure that any
custom value is intentional.

## 6. Update Nx project targets

Update the `test` command in all three project files:

-   `apps/api-tests/project.json`
-   `apps/ui-tests/project.json`
-   `apps/db-tests/project.json`

Replace:

``` json
"command": "pnpm exec bddgen && pnpm exec playwright test"
```

With:

``` json
"command": "pnpm exec bddgen && node ../../scripts/run-playwright.mjs"
```

Keep each project's existing `cwd` unchanged:

  Project file                    `cwd`
  ------------------------------- ------------------
  `apps/api-tests/project.json`   `apps/api-tests`
  `apps/ui-tests/project.json`    `apps/ui-tests`
  `apps/db-tests/project.json`    `apps/db-tests`

The wrapper inherits the Nx-provided working directory. Therefore, it
can identify the project and execute Playwright from the correct
application directory.

## 7. Cache cleanup and concurrency considerations

The earlier wrapper implementation recursively deleted `.js` cache files
that did not have a matching `.map` file.

That can help recover from orphaned cache entries, but automatically
deleting cache files during every run has a concurrency risk: another
Playwright process could be writing to the cache at the same time.

Recommended approach:

1.  Keep the cache persistent during normal test execution.
2.  Use separate cache directories for API, UI, and DB projects.
3.  If the same error returns, stop the affected Playwright processes
    and clear only the affected project's cache.
4.  Rerun the test to regenerate the transformed artifacts.
5.  If automatic cache repair is required, implement synchronization or
    a lock so concurrent runs cannot delete files being written by
    another process.

Do not treat a cache directory change as a substitute for verifying the
underlying Playwright-BDD and Playwright versions.

## 8. Environment and version consistency

The repository specifies:

``` json
"engines": {
  "node": ">=20.20.2 <21"
}
```

The CI workflow uses Node.js 20.20.2.

Use the same Node.js version locally and in CI unless the project
intentionally updates and validates its supported runtime range.

Also keep the resolved versions of these dependencies consistent across
local development and CI:

-   `@playwright/test`
-   `playwright-bdd`
-   Node.js
-   pnpm

Avoid changing multiple dependency versions while diagnosing a
transform-cache issue. Otherwise, it becomes difficult to isolate the
actual cause.

## 9. Validation plan

After updating the wrapper and the three Nx project targets, validate
the following.

### A. Validate wrapper syntax

``` bash
node --check scripts/run-playwright.mjs
```

### B. Validate API test discovery

``` bash
pnpm exec nx run api-tests:test -- --list
```

### C. Validate UI test discovery

``` bash
pnpm exec nx run ui-tests:test -- --list
```

### D. Validate DB test discovery

``` bash
pnpm exec nx run db-tests:test -- --list
```

Check that the project-specific cache directories are created:

``` bash
find tmp/playwright-transform-cache -type f
```

### E. Execute a targeted test

``` bash
pnpm test:api --grep="@apiDeleteUser"
```

Then validate UI and DB execution using appropriate non-destructive test
cases.

**Note:** Test discovery with `--list` confirms that tests can be
discovered. It does not prove that test execution, BDD metadata
resolution, or API behavior is correct. Run actual tests as a separate
validation step. Use a disposable test user or safe test data for
destructive API scenarios such as DELETE.

### F. Validate repeatability

Run the same targeted test multiple times, including after restarting
the terminal or machine. Then run the relevant test projects in CI.

The fix should be considered validated only after repeated local and CI
runs complete without the `bddTestData not found` error.

## 10. Additional repository cleanup

The root `package.json` contains:

``` json
"diagnose:api": "pnpm exec playwright test --list"
```

This command bypasses the wrapper and may not use the intended project
configuration when invoked from the repository root.

Either replace it with a project-aware diagnostic command or remove it.
Ensure diagnostic commands use the same configuration and
transform-cache setup as normal test execution.

## 11. Trade-offs: Playwright-BDD vs Cucumber-BDD

  -----------------------------------------------------------------------
  Consideration           Playwright-BDD          Cucumber-BDD
  ----------------------- ----------------------- -----------------------
  Execution runtime       Playwright Test         Cucumber.js

  Playwright fixtures     Direct integration      Requires
                                                  integration/setup

  Browser contexts and    Native Playwright       Used through the
  Playwright features     capabilities            Playwright integration

  BDD metadata            Generated-test metadata Cucumber runtime
                          is involved             manages scenarios and
                                                  steps

  This specific           Possible in this        Not the same lookup
  source-map/metadata     integration path        mechanism
  lookup failure                                  

  Reporting               Strong Playwright       Cucumber reporting
                          reporter integration    ecosystem
  -----------------------------------------------------------------------

### Assessment

For a framework already built around Nx, pnpm, Playwright TypeScript,
and Playwright fixtures, retaining Playwright-BDD is a reasonable
decision.

However, the framework should make its generated-test and
transform-cache behavior reproducible. If the team requires an execution
model independent of Playwright's generated-test integration,
Cucumber-BDD can be evaluated as an architectural alternative. That
decision should include the additional integration and maintenance work,
not just this one incident.

## 12. Final status checklist

-   [ ] Root cause documented: missing/stale transform source map caused
    a source-line mismatch during BDD metadata lookup.
-   [ ] Immediate recovery completed by clearing the stale cache.
-   [ ] Wrapper script reviewed and updated.
-   [ ] API Nx target updated to use the wrapper.
-   [ ] UI Nx target updated to use the wrapper.
-   [ ] DB Nx target updated to use the wrapper.
-   [ ] Local Node.js version aligned with the repository's declared
    version.
-   [ ] API, UI, and DB test discovery validated.
-   [ ] Targeted tests executed successfully.
-   [ ] Repeatability validated locally.
-   [ ] CI execution validated.

------------------------------------------------------------------------

## References

-   Playwright v1.65.0 release notes:
    https://github.com/microsoft/playwright/releases/tag/v1.65.0
-   Playwright documentation:
    https://playwright.dev/docs/test-configuration

**Scope note:** This document records the observed failure and a
proposed preventive implementation based on the repository snapshot
reviewed. The wrapper changes and full local/CI validation must be
completed in the actual repository before describing the preventive fix
as fully verified.

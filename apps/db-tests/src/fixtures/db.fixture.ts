import { test as base } from "playwright-bdd";
import { Pool } from "pg";
import { config } from "@config/environment";
import { ApiClient, ApiOperationExecutor } from "@api-lib";
import { OnboardingDataRepository } from "../repositories/onboarding-data.repository";

type DbFixtures = {
  apiOperationExecutor: ApiOperationExecutor;
  onboardingDataRepository: OnboardingDataRepository;
  onboardingScenarioData: {
    accessToken?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
  };
};

export const test = base.extend<DbFixtures>({
  apiOperationExecutor: async ({ request }, use) => {
    await use(new ApiOperationExecutor(new ApiClient(request)));
  },

  onboardingScenarioData: async ({}, use) => {
    await use({});
  },

  onboardingDataRepository: async ({}, use) => {
    if (!config.DATABASE_URL) {
      throw new Error(
        "DATABASE_URL is required for database tests. Set it in the selected local env file or CI secrets.",
      );
    }

    // Neon requires TLS. Verify the certificate and hostname, even if the
    // copied connection URL omitted its sslmode query parameter.
    const connectionUrl = new URL(config.DATABASE_URL);
    connectionUrl.searchParams.set("sslmode", "verify-full");
    if (!connectionUrl.username || !connectionUrl.password) {
      throw new Error(
        "DATABASE_URL is missing its database role or password. Copy the full connection string from Neon Console > Connect; a host-only URL cannot authenticate.",
      );
    }

    const pool = new Pool({
      connectionString: connectionUrl.toString(),
      max: 1,
      connectionTimeoutMillis: 5_000,
    });

    try {
      // Check connectivity before the test starts creating application data.
      await pool.query("SELECT 1");
      await use(new OnboardingDataRepository(pool));
    } finally {
      await pool.end();
    }
  },
});

export { expect } from "@playwright/test";

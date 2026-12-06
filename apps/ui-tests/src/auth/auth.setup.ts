import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { test, expect } from "../fixtures/hybrid.fixture";
import { config } from "@config/environment";
import {
  createAdminLoginPayload,
  onboardCustomer,
} from "@api-lib";
import { DynamicDataHelper } from "@core";

const storageStatePath = resolve(
  __dirname,
  "../../.auth/automation-user.json",
);

test("authenticate automation lab customer", async ({
  page,
  loginPage,
  adminLoginService,
  testDataContext,
  registerUserService,
  onboardingPersonalService,
  onboardingContactDetailsService,
  onboardingAccountDetailsService,
  onboardingIdentityService,
  financialOnboardingDetailService,
  declarationService,
}) => {
  test.setTimeout(120_000);

  // 1. Admin API login
  const adminLoginResponse = await adminLoginService.adminLogin(
    createAdminLoginPayload(),
  );

  expect(adminLoginResponse.success).toBe(true);
  expect(adminLoginResponse.data.accessToken).toBeTruthy();

  const adminAccessToken = adminLoginResponse.data.accessToken;

  testDataContext.set("adminAccessToken", adminAccessToken);

  // 2. Generate a unique customer email
  const email = DynamicDataHelper.generateRandomEmailId();

  // 3. Complete customer onboarding
  const onboardingResult = await onboardCustomer(
    {
      registerUserService,
      onboardingPersonalService,
      onboardingContactDetailsService,
      onboardingAccountDetailsService,
      onboardingIdentityService,
      financialOnboardingDetailService,
      declarationService,
    },
    {
      adminAccessToken,
      email,
      accountType: "savings",
      sourceOfIncome: "Salaried",
      declarationAccepted: true,
    },
  );

  // 4. Navigate to application and login through UI
  await page.goto(config.BASE_URL);

  await loginPage.login(
    onboardingResult.email,
    config.DEMO_PASSWORD,
  );

  // 5. Verify successful authentication
  await expect(page).toHaveURL(/\/dashboard\/?$/);

  // 6. Save authenticated browser state
  await mkdir(resolve(__dirname, "../../.auth"), {
    recursive: true,
  });

  await page.context().storageState({
    path: storageStatePath,
  });
});

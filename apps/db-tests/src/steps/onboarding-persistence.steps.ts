import { createBdd } from "playwright-bdd";
import {
  AdminLoginService,
  RegisterUserService,
  OnboardingPersonalService,
  OnboardingContactDetailsService,
  OnboardingAccountDetailsService,
  OnboardingIdentityService,
  FinancialOnboardingDetailService,
  DeclarationService,
  createAdminLoginPayload,
  createRegisterCustomerPayload,
  createPersonalDetailsPayload,
  createOnboardingContactDetailsPayload,
  createOnboardingAccountDetailsPayload,
  createOnboardingIdentityPayload,
  createOnboardingFinancialDetailsPayload,
  createDeclarationPayload,
} from "@api-lib";
import { DynamicDataHelper } from "@core";
import { test, expect } from "../fixtures/db.fixture";

const { Given, When, Then } = createBdd(test);

Given(
  "admin logs in for database verification",
  async ({ apiOperationExecutor, onboardingScenarioData }) => {
    const loginService = new AdminLoginService(apiOperationExecutor);
    const login = await loginService.adminLogin(createAdminLoginPayload());
    onboardingScenarioData.accessToken = login.data.accessToken;
  },
);

When(
  "user registers with a unique email",
  async ({ apiOperationExecutor, onboardingScenarioData }) => {
    const accessToken = onboardingScenarioData.accessToken;
    if (!accessToken) throw new Error("Admin access token is missing");

    const email = DynamicDataHelper.generateRandomEmailId();
    await new RegisterUserService(apiOperationExecutor).registerUser(
      createRegisterCustomerPayload(email),
      accessToken,
    );
    onboardingScenarioData.email = email;
  },
);

When(
  "user submits personal details",
  async ({ apiOperationExecutor, onboardingScenarioData }) => {
    const accessToken = onboardingScenarioData.accessToken;
    if (!accessToken) throw new Error("Admin access token is missing");

    const personalDetails = createPersonalDetailsPayload();
    await new OnboardingPersonalService(
      apiOperationExecutor,
    ).savePersonalDetails(personalDetails, accessToken);
    onboardingScenarioData.firstName = personalDetails.firstName;
    onboardingScenarioData.lastName = personalDetails.lastName;
  },
);

When(
  "user submits contact details",
  async ({ apiOperationExecutor, onboardingScenarioData }) => {
    const { accessToken, email } = onboardingScenarioData;
    if (!accessToken || !email) throw new Error("Registration data is missing");

    await new OnboardingContactDetailsService(
      apiOperationExecutor,
    ).sendContactDetail(
      createOnboardingContactDetailsPayload(email),
      accessToken,
    );
  },
);

When(
  "user submits current account details",
  async ({ apiOperationExecutor, onboardingScenarioData }) => {
    const accessToken = onboardingScenarioData.accessToken;
    if (!accessToken) throw new Error("Admin access token is missing");

    await new OnboardingAccountDetailsService(
      apiOperationExecutor,
    ).sendAccountDetails(
      createOnboardingAccountDetailsPayload("current"),
      accessToken,
    );
  },
);

When(
  "user submits identity details",
  async ({ apiOperationExecutor, onboardingScenarioData }) => {
    const accessToken = onboardingScenarioData.accessToken;
    if (!accessToken) throw new Error("Admin access token is missing");

    await new OnboardingIdentityService(
      apiOperationExecutor,
    ).executeOnboardingIdentityDetails(
      await createOnboardingIdentityPayload(),
      accessToken,
    );
  },
);

When(
  "user submits source of income as {string}",
  async ({ apiOperationExecutor }, sourceOfIncome: string) => {
    await new FinancialOnboardingDetailService(
      apiOperationExecutor,
    ).submitFinancialDetails(
      createOnboardingFinancialDetailsPayload(sourceOfIncome),
    );
  },
);

When(
  "user accepts the declaration",
  async ({ apiOperationExecutor, onboardingScenarioData }) => {
    const accessToken = onboardingScenarioData.accessToken;
    if (!accessToken) throw new Error("Admin access token is missing");

    await new DeclarationService(apiOperationExecutor).submitDeclarationDetails(
      createDeclarationPayload(true),
      accessToken,
    );
  },
);

Then(
  "the onboarding details should be persisted in the database",
  async ({ onboardingDataRepository, onboardingScenarioData }) => {
    const { email, firstName, lastName } = onboardingScenarioData;
    if (!email || !firstName || !lastName) {
      throw new Error(
        "Expected onboarding values are missing from the scenario context",
      );
    }

    const record = await onboardingDataRepository.findByEmail(email);
    console.log("Record: ", record);
    expect(
      record,
      "No onboarding database row was found for this scenario",
    ).toBeTruthy();
    expect(
      record?.email === email &&
        record.firstName === firstName &&
        record.lastName === lastName,
      "Persisted onboarding details did not match the values sent through the API",
    ).toBe(true);
  },
);

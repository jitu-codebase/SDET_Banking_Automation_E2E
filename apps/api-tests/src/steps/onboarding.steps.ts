import { createBdd } from "playwright-bdd";
import {
  createOnboardingContactDetailsPayload,
  createOnboardingAccountDetailsPayload,
  createOnboardingIdentityPayload,
  createOnboardingFinancialDetailsPayload,
  AccountType,
  createDeclarationPayload,
  createRegisterCustomerPayload,
} from "@api-lib";
import { createPersonalDetailsPayload } from "@api-lib";
import { test, expect } from "../fixtures/api.fixture";
import { DynamicDataHelper, HELPER } from "@core";
import { onboardCustomer } from "@api-lib";

const { When, Then } = createBdd(test);

When(
  "user submits personal details",
  async ({ onboardingPersonalService, testDataContext }) => {
    const accessToken = testDataContext.get<string>("adminAccessToken");
    const payload = createPersonalDetailsPayload();
    const response = await onboardingPersonalService.savePersonalDetails(
      payload,
      accessToken,
    );
    testDataContext.set("firstName", payload.firstName);
    testDataContext.set("lastName", payload.lastName);
    const result = response;
    expect(result).toBeDefined();
    expect(result!.success).toBe(true);
    expect(result!.data.step).toBe(1);
    expect(result!.data.nextStep).toBe("/onboarding/contact");
    expect(result!.message).toBe("Personal details saved");
  },
);

When(
  "user do the registration",
  async ({ registerUserService, testDataContext }) => {
    const accessToken = testDataContext.get<string>("adminAccessToken");
    const emailId = DynamicDataHelper.generateRandomEmailId();
    testDataContext.set<string>("emailId", emailId);
    const registerCustomerPayload = createRegisterCustomerPayload(emailId);
    const response = await registerUserService.registerUser(
      registerCustomerPayload,
      accessToken,
    );
    const result = response;
    expect(result).toBeDefined();
    expect(result!.success).toBe(true);
    testDataContext.set("registrationCustomerId", result.data.customerId);
  },
);

When(
  "user submits contact details",
  async ({ onboardingContactDetailsService, testDataContext }) => {
    const accessToken = testDataContext.get<string>("adminAccessToken");
    const emailId = testDataContext.get<string>("emailId");
    const contactDetailsPayload =
      createOnboardingContactDetailsPayload(emailId);
    const response = await onboardingContactDetailsService.sendContactDetail(
      contactDetailsPayload,
      accessToken,
    );
    const result = response;
    expect(result).toBeDefined();
    expect(result!.success).toBe(true);
    expect(result!.data.step).toBe(2);
  },
);

When(
  "user submits account details for accountType {string}",
  async (
    { onboardingAccountDetailsService, testDataContext },
    accountType: string,
  ) => {
    const accessToken = testDataContext.get<string>("adminAccessToken");
    const accountDetailsPayload = createOnboardingAccountDetailsPayload(
      accountType as AccountType,
    );
    const response = await onboardingAccountDetailsService.sendAccountDetails(
      accountDetailsPayload,
      accessToken,
    );
    const result = response;
    expect(result).toBeDefined();
    expect(result!.success).toBe(true);
    expect(result!.data.step).toBe(3);
  },
);

When(
  "user submits identity details",
  async ({ onboardingIdentityService, testDataContext }) => {
    const accessToken = testDataContext.get<string>("adminAccessToken");
    const identityDetailsPayload = await createOnboardingIdentityPayload();
    const response =
      await onboardingIdentityService.executeOnboardingIdentityDetails(
        identityDetailsPayload,
        accessToken,
      );
    const result = response;
    expect(result).toBeDefined();
    expect(result!.success).toBe(true);
    expect(result!.data.step).toBe(4);
  },
);

When(
  "user submits source of income as {string}",
  async ({ financialOnboardingDetailService }, sourceOfIncome: string) => {
    const financialDetailsPayload =
      createOnboardingFinancialDetailsPayload(sourceOfIncome);
    const response =
      await financialOnboardingDetailService.submitFinancialDetails(
        financialDetailsPayload,
      );
    const result = response;
    expect(result).toBeDefined();
    expect(result!.success).toBe(true);
    expect(result!.data.step).toBe(5);
  },
);

When(
  "user {string} declaration details",
  async (
    { declarationService, testDataContext },
    declarationAccepted: string,
  ) => {
    expect(
      ["accept", "reject"],
      `Invalid declaration input: "${declarationAccepted}". Expected "accept" or "reject".`,
    ).toContain(declarationAccepted);

    const isAccepted = declarationAccepted === "accept";
    const accessToken = testDataContext.get<string>("adminAccessToken");

    const declarationDetailsPayload = createDeclarationPayload(isAccepted);
    const response = await declarationService.submitDeclarationDetails(
      declarationDetailsPayload,
      accessToken,
    );

    expect(
      response,
      "Declaration submission returned no response",
    ).toBeDefined();
    expect(response!.success, "Declaration submission was not successful").toBe(
      true,
    );
    expect(
      response!.data,
      "Declaration response missing required data",
    ).toMatchObject({
      customerId: expect.any(String),
      accountNumber: expect.any(String),
      ifscCode: expect.any(String),
    });

    testDataContext.set("customerID", response!.data.customerId);
    testDataContext.set("accountNumber", response!.data.accountNumber);
    testDataContext.set("ifscCode", response!.data.ifscCode);
  },
);

Then(
  "verify account is available in the customer account list",
  async ({ testDataContext }) => {
    HELPER.verifyCustomerDetailsAfterOnboarding(
      testDataContext.get("Customer_Account_List"),
      testDataContext.get("customerID"),
      testDataContext.get("accountNumber"),
      true,
    );
  },
);

When(
  "user completes onboarding using reusable workflow",
  async ({
    testDataContext,
    registerUserService,
    onboardingPersonalService,
    onboardingContactDetailsService,
    onboardingAccountDetailsService,
    onboardingIdentityService,
    financialOnboardingDetailService,
    declarationService,
  }) => {
    const email = DynamicDataHelper.generateRandomEmailId();

    const adminAccessToken = testDataContext.get<string>("adminAccessToken");

    const result = await onboardCustomer(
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

    testDataContext.set("emailId", result.email);
    testDataContext.set("firstName", result.firstName);
    testDataContext.set("lastName", result.lastName);
    testDataContext.set(
      "registrationCustomerId",
      result.registrationCustomerId,
    );
    testDataContext.set("customerID", result.customerId);
    testDataContext.set("accountNumber", result.accountNumber);
    testDataContext.set("ifscCode", result.ifscCode);
  },
);

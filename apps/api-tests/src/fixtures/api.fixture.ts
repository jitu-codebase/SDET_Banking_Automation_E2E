import { test as base } from "playwright-bdd";
import { expect, request as playwrightRequest } from "@playwright/test";
import { config } from "@config/environment";
import { TestDataContext, maskSensitiveData, logger } from "@core";
import {
  ApiClient,
  ApiOperationExecutor,
  AdminLoginService,
  GetAllCustomerService,
  OnboardingPersonalService,
  OnboardingContactDetailsService,
  OnboardingAccountDetailsService,
  OnboardingIdentityService,
  FinancialOnboardingDetailService,
  DeclarationService,
  RegisterUserService,
  DeleteCustomerRecordService,
} from "@api-lib";
import type { AdminLoginResponse, getAllCustomerResponse } from "@api-lib";

type ScenarioContext = {
  loginResult?: AdminLoginResponse;
  customerResult?: getAllCustomerResponse;
};

type ApiFixtures = {
  apiClient: ApiClient;
  apiOperationExecutor: ApiOperationExecutor;
  adminLoginService: AdminLoginService;
  scenarioContext: ScenarioContext;
  testDataContext: TestDataContext;
  getAllCustomerService: GetAllCustomerService;
  onboardingPersonalService: OnboardingPersonalService;
  onboardingContactDetailsService: OnboardingContactDetailsService;
  onboardingAccountDetailsService: OnboardingAccountDetailsService;
  onboardingIdentityService: OnboardingIdentityService;
  financialOnboardingDetailService: FinancialOnboardingDetailService;
  declarationService: DeclarationService;
  registerUserService: RegisterUserService;
  adminApiClient: ApiClient;
  adminApiOperationExecutor: ApiOperationExecutor;
  deleteCustomerRecordService: DeleteCustomerRecordService;
};

export const test = base.extend<ApiFixtures>({
  apiClient: async ({ request }, use) => {
    await use(new ApiClient(request));
  },

  adminApiClient: async ({}, use) => {
    const requestContext = await playwrightRequest.newContext({
      baseURL: config.BASE_URL,
      extraHTTPHeaders: { Accept: "application/json" },
    });

    try {
      await use(new ApiClient(requestContext));
    } finally {
      await requestContext.dispose();
    }
  },

  adminApiOperationExecutor: async ({ adminApiClient }, use) => {
    await use(new ApiOperationExecutor(adminApiClient));
  },

  apiOperationExecutor: async ({ apiClient }, use) => {
    await use(new ApiOperationExecutor(apiClient));
  },

  adminLoginService: async ({ adminApiOperationExecutor }, use) => {
    await use(new AdminLoginService(adminApiOperationExecutor));
  },

  scenarioContext: async ({}, use) => {
    await use({});
  },

  testDataContext: async ({}, use) => {
    const dataContext = new TestDataContext();
    try {
      await use(dataContext);
    } finally {
      try {
        logger.section("TEST DATA CONTEXT", "FIXTURE");
        logger.logPayload(
          "Scenario Data",
          maskSensitiveData(dataContext.getAll()),
          "FIXTURE",
        );
      } finally {
        dataContext.clear();
      }
    }
  },

  getAllCustomerService: async ({ adminApiOperationExecutor }, use) => {
    await use(new GetAllCustomerService(adminApiOperationExecutor));
  },

  onboardingPersonalService: async ({ apiOperationExecutor }, use) => {
    await use(new OnboardingPersonalService(apiOperationExecutor));
  },

  onboardingContactDetailsService: async ({ apiOperationExecutor }, use) => {
    await use(new OnboardingContactDetailsService(apiOperationExecutor));
  },

  onboardingAccountDetailsService: async ({ apiOperationExecutor }, use) => {
    await use(new OnboardingAccountDetailsService(apiOperationExecutor));
  },

  onboardingIdentityService: async ({ apiOperationExecutor }, use) => {
    await use(new OnboardingIdentityService(apiOperationExecutor));
  },

  financialOnboardingDetailService: async ({ apiOperationExecutor }, use) => {
    await use(new FinancialOnboardingDetailService(apiOperationExecutor));
  },

  declarationService: async ({ apiOperationExecutor }, use) => {
    await use(new DeclarationService(apiOperationExecutor));
  },

  registerUserService: async ({ apiOperationExecutor }, use) => {
    await use(new RegisterUserService(apiOperationExecutor));
  },

  deleteCustomerRecordService: async ({ adminApiOperationExecutor }, use) => {
    await use(new DeleteCustomerRecordService(adminApiOperationExecutor));
  },
  
});

export { expect };

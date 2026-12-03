import { test as base } from "playwright-bdd";
import { expect } from "@playwright/test";
import {
  LandingPage,
  RegisterPage,
  PersonalDetailPage,
  ContactDetailPage,
  AccountDetailPage,
  IdentityDetailPage,
  FinancialDetailPage,
  DeclarationDetailPage,
  OnboardingSuccessPage,
  LoginPage,
  DashboardPage,
  AutomationPracticePage,
  JsalertComponents,
} from "@ui-lib";

type UiFixtures = {
  landingPage: LandingPage;
  registerPage: RegisterPage;
  personalDetailPage: PersonalDetailPage;
  contactDetailPage: ContactDetailPage;
  accountDetailPage: AccountDetailPage;
  identityDetailPage: IdentityDetailPage;
  financialDetailPage: FinancialDetailPage;
  declarationDetailPage: DeclarationDetailPage;
  onboardingSuccessPage: OnboardingSuccessPage;
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  automationPracticePage: AutomationPracticePage;
  jsalertComponents: JsalertComponents;
};

export const test = base.extend<UiFixtures>({
  landingPage: async ({ page }, use) => {
    await use(new LandingPage(page));
  },
  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page));
  },
  personalDetailPage: async ({ page }, use) => {
    await use(new PersonalDetailPage(page));
  },
  contactDetailPage: async ({ page }, use) => {
    await use(new ContactDetailPage(page));
  },
  accountDetailPage: async ({ page }, use) => {
    await use(new AccountDetailPage(page));
  },
  identityDetailPage: async ({ page }, use) => {
    await use(new IdentityDetailPage(page));
  },
  financialDetailPage: async ({ page }, use) => {
    await use(new FinancialDetailPage(page));
  },
  declarationDetailPage: async ({ page }, use) => {
    await use(new DeclarationDetailPage(page));
  },
  onboardingSuccessPage: async ({ page }, use) => {
    await use(new OnboardingSuccessPage(page));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  automationPracticePage: async ({ page }, use) => {
    await use(new AutomationPracticePage(page));
  },
  jsalertComponents: async ({ page }, use) => {
    await use(new JsalertComponents(page));
  },
});

export { expect };

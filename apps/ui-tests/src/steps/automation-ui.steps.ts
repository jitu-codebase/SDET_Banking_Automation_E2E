import { test, expect } from "../fixtures/hybrid.fixture";
import { createBdd } from "playwright-bdd";
import { config } from "@config/environment";

export const { Given, When, Then } = createBdd(test);

When(
  "I do the login using api data context in UI",
  async ({ testDataContext, loginPage }) => {
    await loginPage.login(
      testDataContext.get<string>("emailId"),
      config.DEMO_PASSWORD,
    );
  },
);

When(
  "I navigate to {string} page from nav_menu",
  async ({ dashboardPage }, nav_page: string) => {
    const pageKey = nav_page.toLowerCase();
    if (pageKey.includes("automation")) {
      await dashboardPage.clickAutomationLabLink();
      return;
    }
    throw new Error(`Invalid navigation page: ${nav_page}`);
  },
);

Then("I land on {string} page", async ({ page }, page_name: string) => {
  const baseURL = config.BASE_URL;
  const expectedURL = new URL(
    `/${page_name.toLowerCase()}`,
    config.BASE_URL,
  ).toString();
  await expect(page).toHaveURL(expectedURL);
});

Then(
  "I select {string} from fruits drop down",
  async ({ automationPracticePage }, fruits: string) => {
    await automationPracticePage.selectFruit(fruits);
    await automationPracticePage.verifySelectedFruit(fruits);
  },
);

Then(
  "I select {string} radio button",
  async ({ automationPracticePage }, radioButton: string) => {
    await automationPracticePage.selectRadioButton(radioButton);
  },
);

Then(
  "I select {string} check box",
  async ({ automationPracticePage }, checkBox: string) => {
    await automationPracticePage.selectCheckBox(checkBox);
  },
);

Then("I upload file", async ({ automationPracticePage }) => {
  await automationPracticePage.uploadDoc();
});

Then(
  "I fill full name {string} and select role {string} in iframe",
  async ({ automationPracticePage }, fullName: string, role: string) => {
    await automationPracticePage.fillApplicationInIframe(fullName, role);
  },
);

Then(
  "I validate javascript {string} alerts",
  async ({ automationPracticePage }, alertType: string) => {
    switch (alertType.toLowerCase()) {
      case "normal":
        await automationPracticePage.handleNormalAlert();
        break;
      case "confirm":
        await automationPracticePage.handleConfirmAlert();
        break;
      case "prompt":
        await automationPracticePage.handlePromptAlert();
        break;
      default:
        throw new Error(
          `Unsupported JavaScript alert type: "${alertType}". Expected "normal", "confirm", or "prompt".`,
        );
    }
  },
);

Then("I validate new tab", async ({ automationPracticePage }) => {
  await automationPracticePage.handleNewTab();
});

Then("I validate pop up window", async ({ automationPracticePage }) => {
  await automationPracticePage.handlePopUpWindow();
});

// Then(
//   "I fill form in new tab and then in parent tab",
//   async ({ automationPracticePage, testDataContext }) => {
//     await automationPracticePage.fillFormInNewTab(
//       testDataContext.get<string>("emailId"),
//       config.DEMO_PASSWORD,
//     );
//   },
// );

Then(
  "I fill form in new tab and then in parent tab",
  async ({ automationPracticePage }) => {
    await automationPracticePage.fillFormInNewTab(
      config.DEMO_EMAIL,
      config.DEMO_PASSWORD,
    );
  },
);

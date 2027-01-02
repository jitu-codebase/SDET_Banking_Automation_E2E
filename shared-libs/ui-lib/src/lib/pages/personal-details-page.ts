import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "./base-page";

export class PersonalDetailPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  get firstNameInputBox(): Locator {
    return this.page.getByRole("textbox", { name: "First Name" });
  }
  get lastNameInputBox(): Locator {
    return this.page.getByRole("textbox", { name: "Last Name" });
  }
  get dateOfBirthInputBox(): Locator {
    return this.page.getByRole("textbox", { name: "Date of Birth" });
  }
  get addressInputBox(): Locator {
    return this.page.getByRole("textbox", { name: "Residential Address" });
  }
  get nextButton(): Locator {
    return this.page.getByRole("button", { name: "Next: Contact Details" });
  }

  async enterPersonalDetails(
    firstName: string,
    lastName: string,
    dob: string,
    address: string,
  ): Promise<void> {
    await this.action("enterPersonalDetails", async () => {
      expect(
        dob,
        `DOB "${dob}" must be in YYYY-MM-DD format with a 4-digit year`,
      ).toMatch(/^(19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
      await this.firstNameInputBox.fill(firstName);
      await this.lastNameInputBox.fill(lastName);
      await this.dateOfBirthInputBox.fill(dob);
      await expect(this.dateOfBirthInputBox).toHaveValue(dob);
      await this.addressInputBox.fill(address);
      await this.nextButton.click();
    });
  }
}

import { Locator, Page } from "@playwright/test";
import { logger } from "@core";
import { BasePage } from "@ui-lib/pages/base-page";

export class JsalertComponents extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async handleJsAlert(
    locator: Locator,
    action: string,
    options: { prompt?: string; confirm?: string } = {},
  ): Promise<void> {
    await this.action(`handleAlert:${action}`, async () => {
      const dialogPromise = this.page.waitForEvent("dialog");
      await locator.click();
      const dialog = await dialogPromise;

      switch (action.toLowerCase()) {
        case "normal": {
          await dialog.accept();
          break;
        }
        case "confirm": {
          const choice = (options.confirm ?? "accept").toLowerCase();
          if (choice === "dismiss") {
            await dialog.dismiss();
          } else {
            await dialog.accept();
          }
          break;
        }
        case "prompt": {
          await dialog.accept(options.prompt ?? "");
          break;
        }
        default:
          throw new Error(`Unsupported alert action: "${action}"`);
      }

      logger.debug(`Dialog ${action} handled`, this.pageName);
    });
  }
}

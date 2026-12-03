import { Page } from "@playwright/test";
import { logger } from "@core";
import { NavigationError, UIActionError } from "../errors/ui-errors";

/**
 * Abstract base for every Page Object.
 *
 * `action(name, fn)` wraps interactions with:
 *   - A single compact log line on success: `PageName ▸ actionName (Xms)`
 *   - On failure: error log + re-throw as UIActionError
 *
 * No entry log, no exit log — just one line per action. Clean.
 */
export abstract class BasePage {
  protected readonly pageName: string;

  constructor(protected readonly page: Page) {
    this.pageName = this.constructor.name;
  }

  protected async action<T>(
    actionName: string,
    fn: () => Promise<T>,
  ): Promise<T> {
    const startMs = Date.now();

    try {
      const result = await fn();
      const ms = Date.now() - startMs;
      logger.debug(`${actionName} (${ms}ms)`, this.pageName);
      return result;
    } catch (error) {
      if (error instanceof UIActionError) throw error;

      const ms = Date.now() - startMs;
      const url = this.page.url();

      logger.error(`${actionName} failed (${ms}ms) | ${url}`, this.pageName);
      if (error instanceof Error) {
        logger.error(`  └─ ${error.message}`, this.pageName);
      }

      throw new UIActionError(actionName, this.pageName, url, error);
    }
  }

  protected async navigateTo(
    urlPath: string,
    expectedUrlPart?: string,
  ): Promise<void> {
    await this.action(`goto ${urlPath}`, async () => {
      try {
        await this.page.goto(urlPath);
      } catch (error) {
        throw new NavigationError(this.pageName, urlPath, this.page.url(), error);
      }
      if (expectedUrlPart && !this.page.url().includes(expectedUrlPart)) {
        throw new NavigationError(
          this.pageName,
          expectedUrlPart,
          this.page.url(),
        );
      }
    });
  }

  protected async waitForPageReady(): Promise<void> {
    await this.page.waitForLoadState("domcontentloaded");
  }
}

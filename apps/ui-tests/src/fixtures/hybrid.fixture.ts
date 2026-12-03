import { expect, mergeTests } from "@playwright/test";
import { test as apiTest } from "../../../api-tests/src/fixtures/api.fixture";
import { test as uiTest } from "./ui.fixture";

export const test = mergeTests(apiTest, uiTest);

export { expect };

import { config } from "@config/environment";
import type { AdminLoginRequest } from "@api-lib";

export const createAdminLoginPayload = (
  overrides: Partial<AdminLoginRequest> = {},
): AdminLoginRequest => {
  return {
    email: config.DEMO_EMAIL,
    password: config.DEMO_PASSWORD,
    ...overrides,
  };
};

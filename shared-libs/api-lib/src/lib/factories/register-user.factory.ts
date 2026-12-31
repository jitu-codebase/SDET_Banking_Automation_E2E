import type { RegisterCustomerServiceRequest } from "@api-lib";

export const createRegisterCustomerPayload = (
  emailID: string,
  overrides: Partial<RegisterCustomerServiceRequest> = {},
): RegisterCustomerServiceRequest => {
  return {
    email: emailID,
    ...overrides,
  };
};

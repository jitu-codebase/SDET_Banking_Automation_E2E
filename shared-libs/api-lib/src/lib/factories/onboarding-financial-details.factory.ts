import type { FinancialDetailsServiceRequest } from "@api-lib";

export const createOnboardingFinancialDetailsPayload = (
  sourceOfIncome: string,
  overrides: Partial<FinancialDetailsServiceRequest> = {},
): FinancialDetailsServiceRequest => {
  return {
    sourceOfIncome,
    ...overrides,
  };
};

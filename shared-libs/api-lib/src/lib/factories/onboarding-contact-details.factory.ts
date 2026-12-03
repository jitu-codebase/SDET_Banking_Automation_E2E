import type { OnboardingContactDetailRequest } from "@api-lib/schemas/onboarding-contact-details.schema";

export const createOnboardingContactDetailsPayload = (
  emailId: string,
  overrides: Partial<OnboardingContactDetailRequest> = {},
): OnboardingContactDetailRequest => {
  return {
    email: emailId,
    mobile: "8169075328",
    ...overrides,
  };
};

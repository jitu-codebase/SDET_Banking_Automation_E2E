import { createOnboardingContactDetailsPayload } from "../factories/onboarding-contact-details.factory";
import { createOnboardingAccountDetailsPayload } from "../factories/onboarding-account-details.factory";
import { createOnboardingIdentityPayload } from "../factories/onboarding-identity-details.factory";
import { createOnboardingFinancialDetailsPayload } from "../factories/onboarding-financial-details.factory";
import { createDeclarationPayload } from "../factories/onboarding-declaration-details.factory";
import { createPersonalDetailsPayload } from "../factories/onboarding-personal.factory";
import { createRegisterCustomerPayload } from "../factories/register-user.factory";
import { RegisterUserService } from "../services/register-user.service";
import { OnboardingPersonalService } from "../services/onboarding-personal.service";
import { OnboardingContactDetailsService } from "../services/onboarding-contact-details.service";
import { OnboardingAccountDetailsService } from "../services/onboarding-account-details.service";
import { OnboardingIdentityService } from "../services/onboarding-identity-details.service";
import { FinancialOnboardingDetailService } from "../services/onboarding-financial-details.service";
import { DeclarationService } from "../services/onboarding-declaration-details.service";

export type CustomerOnboardingInput = {
  email: string;
  accountType: Parameters<typeof createOnboardingAccountDetailsPayload>[0];
  sourceOfIncome: string;
  declarationAccepted: boolean;
};

export type CustomerOnboardingServices = {
  registerUserService: RegisterUserService;
  onboardingPersonalService: OnboardingPersonalService;
  onboardingContactDetailsService: OnboardingContactDetailsService;
  onboardingAccountDetailsService: OnboardingAccountDetailsService;
  onboardingIdentityService: OnboardingIdentityService;
  financialOnboardingDetailService: FinancialOnboardingDetailService;
  declarationService: DeclarationService;
};

export type CustomerOnboardingResult = {
  email: string;
  firstName: string;
  lastName: string;
  registrationCustomerId: string;
  customerId: string;
  accountNumber: string;
  ifscCode: string;
};

export async function onboardCustomer(
  services: CustomerOnboardingServices,
  input: CustomerOnboardingInput,
): Promise<CustomerOnboardingResult> {
  const { email, accountType, sourceOfIncome, declarationAccepted } = input;

  // Step 1: Register customer (sets customer session cookie on the API context)
  const registrationPayload = createRegisterCustomerPayload(email);

  const registrationResponse =
    await services.registerUserService.registerUser(registrationPayload);

  if (!registrationResponse?.success) {
    throw new Error("Customer registration failed");
  }

  const registrationCustomerId = registrationResponse.data.customerId;

  // Step 2: Submit personal details
  const personalPayload = createPersonalDetailsPayload();

  const personalResponse =
    await services.onboardingPersonalService.savePersonalDetails(
      personalPayload,
    );

  if (!personalResponse?.success || personalResponse.data.step !== 1) {
    throw new Error("Customer personal details onboarding failed");
  }

  // Step 3: Submit contact details
  const contactPayload = createOnboardingContactDetailsPayload(email);

  const contactResponse =
    await services.onboardingContactDetailsService.sendContactDetail(
      contactPayload,
    );

  if (!contactResponse?.success || contactResponse.data.step !== 2) {
    throw new Error("Customer contact details onboarding failed");
  }

  // Step 4: Submit account details
  const accountPayload = createOnboardingAccountDetailsPayload(accountType);

  const accountResponse =
    await services.onboardingAccountDetailsService.sendAccountDetails(
      accountPayload,
    );

  if (!accountResponse?.success || accountResponse.data.step !== 3) {
    throw new Error("Customer account details onboarding failed");
  }

  // Step 5: Submit identity details
  const identityPayload = await createOnboardingIdentityPayload();

  const identityResponse =
    await services.onboardingIdentityService.executeOnboardingIdentityDetails(
      identityPayload,
    );

  if (!identityResponse?.success || identityResponse.data.step !== 4) {
    throw new Error("Customer identity onboarding failed");
  }

  // Step 6: Submit financial details
  const financialPayload =
    createOnboardingFinancialDetailsPayload(sourceOfIncome);

  const financialResponse =
    await services.financialOnboardingDetailService.submitFinancialDetails(
      financialPayload,
    );

  if (!financialResponse?.success || financialResponse.data.step !== 5) {
    throw new Error("Customer financial details onboarding failed");
  }

  // Step 7: Submit declaration
  const declarationPayload = createDeclarationPayload(declarationAccepted);

  const declarationResponse =
    await services.declarationService.submitDeclarationDetails(
      declarationPayload,
    );

  if (!declarationResponse?.success) {
    throw new Error("Customer declaration submission failed");
  }

  const declarationData = declarationResponse.data;

  if (
    !declarationData.customerId ||
    !declarationData.accountNumber ||
    !declarationData.ifscCode
  ) {
    throw new Error("Customer declaration response is missing account details");
  }

  if (declarationData.customerId !== registrationCustomerId) {
    throw new Error(
      `Customer declaration completed for customerId=${declarationData.customerId}, expected ${registrationCustomerId}`,
    );
  }

  return {
    email,
    firstName: personalPayload.firstName,
    lastName: personalPayload.lastName,
    registrationCustomerId,
    customerId: declarationData.customerId,
    accountNumber: declarationData.accountNumber,
    ifscCode: declarationData.ifscCode,
  };
}

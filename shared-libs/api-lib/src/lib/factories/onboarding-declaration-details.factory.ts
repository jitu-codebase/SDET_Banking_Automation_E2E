import type { DeclarationServiceRequest } from "@api-lib";

export const createDeclarationPayload = (
  declarationAccepted: boolean,
  overrides: Partial<DeclarationServiceRequest> = {},
): DeclarationServiceRequest => {
  return {
    declarationAccepted,
    ...overrides,
  };
};

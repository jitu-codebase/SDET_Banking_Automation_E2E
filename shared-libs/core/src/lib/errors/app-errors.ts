/**
 * Base error for all automation framework failures.
 * Preserves error code, contextual metadata, timestamp, and ES2022 cause chain.
 */
export class AutomationError extends Error {
  public readonly code: string;
  public readonly context: Record<string, unknown>;
  public readonly timestamp: string;

  constructor(
    message: string,
    options: {
      code?: string;
      context?: Record<string, unknown>;
      cause?: unknown;
    } = {},
  ) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = new.target.name;
    this.code = options.code ?? "AUTOMATION_ERROR";
    this.context = options.context ?? {};
    this.timestamp = new Date().toISOString();
  }
}

/** Thrown when environment or framework configuration is invalid or missing. */
export class ConfigurationError extends AutomationError {
  constructor(message: string, context?: Record<string, unknown>, cause?: unknown) {
    super(message, { code: "CONFIGURATION_ERROR", context, cause });
  }
}

/** Thrown when a required key is missing from TestDataContext. */
export class TestDataContextError extends AutomationError {
  public readonly missingKey: string;
  public readonly availableKeys: string[];

  constructor(missingKey: string, availableKeys: string[]) {
    const available =
      availableKeys.length > 0 ? availableKeys.join(", ") : "<empty>";
    super(
      `Key "${missingKey}" is not present in TestDataContext. Available keys: [${available}]`,
      {
        code: "TEST_DATA_CONTEXT_MISSING_KEY",
        context: { missingKey, availableKeys },
      },
    );
    this.missingKey = missingKey;
    this.availableKeys = availableKeys;
  }
}

/** Thrown when a domain verification helper assertion fails. */
export class AssertionHelperError extends AutomationError {
  constructor(
    message: string,
    context?: Record<string, unknown>,
    cause?: unknown,
  ) {
    super(message, { code: "ASSERTION_HELPER_ERROR", context, cause });
  }
}

export const DESTRUCTIVE_NAME_PATTERN = /^\s*(choose (a|another) file)\s*$/i;

interface ExpectedFailedRequest {
  readonly status: number;
  readonly urlPattern: RegExp;
}

export const EXPECTED_FAILED_REQUESTS: ReadonlyArray<ExpectedFailedRequest> = [];

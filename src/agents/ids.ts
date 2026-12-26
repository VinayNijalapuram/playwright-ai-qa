/** Sample project key for this portfolio. Not an employer ticket prefix. */
export const PROJECT_KEY = 'SHOP';

/**
 * Requirement ids are `SHOP-<number>` when a sample ticket exists, or
 * `NO-TICKET-<number>` for a local change with no ticket.
 */
export const REQUIREMENT_ID_PATTERN = /^(?:SHOP|NO-TICKET)-\d+$/;

export function isRequirementId(value: string): boolean {
  return REQUIREMENT_ID_PATTERN.test(value.trim());
}

export function assertRequirementId(value: string): string {
  const id = value.trim();
  if (!isRequirementId(id)) {
    throw new Error(
      `Requirement id "${value}" is not valid. Use ${PROJECT_KEY}-<number> or NO-TICKET-<number>.`,
    );
  }
  return id;
}

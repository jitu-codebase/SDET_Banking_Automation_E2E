import type { Pool } from "pg";

export type OnboardingDataRecord = {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
};

/** Read-only queries for onboarding persistence assertions. */
export class OnboardingDataRepository {
  constructor(private readonly pool: Pool) {}

  async findByEmail(email: string): Promise<OnboardingDataRecord | null> {
    const result = await this.pool.query<OnboardingDataRecord>(
      `SELECT "userId", "firstName", "lastName", "email"
       FROM public."OnboardingData"
       WHERE "email" = $1
       LIMIT 1`,
      [email],
    );

    return result.rows[0] ?? null;
  }
}

/**
 * Risk-only mode.
 *
 * `true`  — the client form asks for a name and the 14 risk questions, nothing
 *           else. The advisor report shows the risk profile only, because the
 *           financial facts behind the 13 health measures were never collected.
 * `false` — the full fact-finder: family, income, assets, loans, insurance,
 *           goals and risk.
 *
 * Typed as `boolean` on purpose, so both branches stay type-checked.
 */
export const RISK_ONLY: boolean = true;

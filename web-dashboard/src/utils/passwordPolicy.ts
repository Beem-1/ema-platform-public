// The same rule as the Supabase project (supabase/config.toml):
// at least 12 characters with lowercase, uppercase and a digit.


export const PASSWORD_MIN_LENGTH = 12;

export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Use lowercase and uppercase letters and at least one digit.';
  }
  return null;
}

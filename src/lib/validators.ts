export const USERNAME_MIN = 3;
export const USERNAME_MAX = 24;
export const PASSWORD_MIN = 8;
export const NAME_MIN = 2;
export const NAME_MAX = 24;

export function validateUsername(value: string): string | null {
  const username = value.trim();
  if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
    return `Username must be between ${USERNAME_MIN} and ${USERNAME_MAX} characters.`;
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
    return "Username may contain only letters, numbers, dot, dash and underscore.";
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < PASSWORD_MIN) {
    return `Password must be at least ${PASSWORD_MIN} characters.`;
  }
  return null;
}

export function validateCharacterName(value: string): string | null {
  const name = value.trim();
  if (name.length < NAME_MIN || name.length > NAME_MAX) {
    return `Character name must be between ${NAME_MIN} and ${NAME_MAX} characters.`;
  }
  return null;
}

export const ERROR_MESSAGES = {
  DEVICE_LIMIT_REACHED: 'This user already has the maximum number of active devices. Remove one before adding another.',
  ENTITLEMENT_REQUIRED: 'This action requires an active entitlement.',
  DAILY_A1_LIMIT_REACHED: 'Daily A1 download limit reached for this user.',
  PREVIOUS_LESSON_NOT_COMPLETED: 'The previous lesson must be completed before downloading the next one.',
  LESSON_NOT_FOUND: 'Lesson not found.',
  DEVICE_NOT_REGISTERED: 'Device is not registered.',
  NOT_AUTHORIZED: 'You do not have permission to perform this action.',
  NOT_AUTHENTICATED: 'Please sign in again.',
  REQUEST_NOT_FOUND: 'Access request not found.',
  REQUEST_ALREADY_REVIEWED: 'This request has already been reviewed.',
  INVALID_LEVEL: 'Invalid level specified.',
  INVALID_EMAIL: 'Please enter a valid email address.',
  USER_NOT_FOUND: 'No user found with that email.',
  ENTITLEMENT_NOT_FOUND: 'Entitlement not found.',
};

export function explainError(err) {
  if (!err) return 'Unknown error.';
  const raw = (typeof err === 'string' ? err : err.message || JSON.stringify(err)).toUpperCase();
  for (const code of Object.keys(ERROR_MESSAGES)) {
    if (raw.includes(code)) return ERROR_MESSAGES[code];
  }
  return (typeof err === 'string' ? err : err.message) || 'Something went wrong.';
}
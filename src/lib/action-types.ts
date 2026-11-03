export interface ActionState {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>;
  redirectTo?: string;
  resetUrl?: string;
}

export const emptyActionState: ActionState = {};

import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';

/** Mirrors IdentitySetup.ConfigureOptions in the API, which stays the authority. */
export const PASSWORD_HINT =
  'At least 10 characters, with upper and lower case letters and a number.';

const strongEnough: ValidatorFn = (control: AbstractControl<string>): ValidationErrors | null => {
  const value = control.value ?? '';
  return value.length >= 10 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /[0-9]/.test(value)
    ? null
    : { weakPassword: true };
};

export const newPasswordValidators = [Validators.required, strongEnough];

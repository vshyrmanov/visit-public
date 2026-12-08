import type {
  AssignableRole,
  CreateUserInput,
  FieldErrorDetail,
  ManagedUser,
  UpdateUserInput,
} from "@/api/types";
import { ASSIGNABLE_ROLES } from "@/api/types";
import type { TKey } from "@/i18n/dictionaries";

export type UserFormMode = "create" | "edit";

export type UserFormValues = {
  login: string;
  password: string;
  role: AssignableRole | "";
  fullName: string;
  position: string;
};

export type UserFormField = keyof UserFormValues;

export type UserFormErrors = Partial<Record<UserFormField, TKey>>;

export const EMPTY_VALUES: UserFormValues = {
  login: "",
  password: "",
  role: "",
  fullName: "",
  position: "",
};

const LOGIN_PATTERN = /^[a-z0-9._-]+$/;

export function isAssignableRole(value: string): value is AssignableRole {
  return (ASSIGNABLE_ROLES as readonly string[]).includes(value);
}

export function valuesFromUser(user: ManagedUser): UserFormValues {
  return {
    login: user.login,
    password: "",
    role: isAssignableRole(user.role) ? user.role : "",
    fullName: user.fullName,
    position: user.position,
  };
}

function clean(values: UserFormValues) {
  return {
    login: values.login.trim().toLowerCase(),
    password: values.password,
    role: values.role,
    fullName: values.fullName.trim(),
    position: values.position.trim(),
  };
}

export function validate(values: UserFormValues, mode: UserFormMode): UserFormErrors {
  const v = clean(values);
  const errors: UserFormErrors = {};

  if (!v.login) errors.login = "users.err.loginRequired";
  else if (v.login.length < 3 || v.login.length > 64) errors.login = "users.err.loginLength";
  else if (!LOGIN_PATTERN.test(v.login)) errors.login = "users.err.loginPattern";

  if (mode === "create" && !v.password) errors.password = "users.err.passwordRequired";
  else if (v.password && (v.password.length < 8 || v.password.length > 128)) {
    errors.password = "users.err.passwordLength";
  }

  if (!v.role) errors.role = "users.err.roleRequired";

  if (v.fullName.length < 2) errors.fullName = "users.err.fullNameRequired";
  else if (v.fullName.length > 150) errors.fullName = "users.err.fullNameLength";

  if (!v.position) errors.position = "users.err.positionRequired";
  else if (v.position.length > 100) errors.position = "users.err.positionLength";

  return errors;
}

export function toCreateInput(values: UserFormValues): CreateUserInput {
  const v = clean(values);
  return {
    login: v.login,
    password: v.password,
    role: v.role as AssignableRole,
    fullName: v.fullName,
    position: v.position,
  };
}

export function toUpdateInput(values: UserFormValues, original: ManagedUser): UpdateUserInput {
  const v = clean(values);
  const input: UpdateUserInput = {};

  if (v.login !== original.login) input.login = v.login;
  if (v.password) input.password = v.password;
  if (v.role && v.role !== original.role) input.role = v.role;
  if (v.fullName !== original.fullName) input.fullName = v.fullName;
  if (v.position !== original.position) input.position = v.position;

  return input;
}

export function errorsFromServer(details: unknown, code: string): UserFormErrors {
  if (code === "LOGIN_TAKEN") return { login: "users.err.loginTaken" };

  const errors: UserFormErrors = {};
  if (!Array.isArray(details)) return errors;

  for (const item of details as FieldErrorDetail[]) {
    if (item && typeof item.field === "string" && item.field in EMPTY_VALUES) {
      errors[item.field as UserFormField] = "users.err.invalid";
    }
  }
  return errors;
}

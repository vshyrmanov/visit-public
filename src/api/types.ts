import type { ClientExtra } from "@/lib/clientExtraFields";

export type Role = "superadmin" | "manager" | "executor" | "participant";

export const ASSIGNABLE_ROLES = ["manager", "executor", "participant"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export type PublicUser = {
  id: string;
  login: string;
  role: Role;
  fullName: string;
  position: string;
};

export type ManagedUser = PublicUser & {
  createdAt: string;
  updatedAt: string;
};

export type CreateUserInput = {
  login: string;
  password: string;
  role: AssignableRole;
  fullName: string;
  position: string;
};

export type UpdateUserInput = Partial<CreateUserInput>;

export type Purpose = {
  id: string;
  name: string;
  isArchived: boolean;
};

export const VISIT_STATUSES = ["in_progress", "ready", "issued"] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];

export const VISIT_WRITE_ROLES = ["superadmin", "manager", "executor"] as const satisfies readonly Role[];

export type Visit = {
  id: string;
  clientId: string | null;
  lastName: string;
  firstName: string;
  middleName: string | null;
  fullName: string;
  birthDate: string;
  eid: string | null;
  phone: string | null;
  visitDate: string;
  receiveDate: string | null;
  purposes: { id: string; name: string; isArchived: boolean }[];
  status: VisitStatus;
  notes: string | null;
  createdBy: { id: string; fullName: string; login: string } | null;
  createdAt: string;
  updatedAt: string;
};

export type VisitSort = "visitDate" | "receiveDate" | "name" | "createdAt";
export type SortOrder = "asc" | "desc";

export type VisitListParams = {
  page: number;
  limit: number;
  q: string;
  sort: VisitSort;
  order: SortOrder;
  clientId?: string;
};

export type VisitPage = {
  items: Visit[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type Person = {
  lastName: string;
  firstName: string;
  middleName: string | null;
  birthDate: string;
  eid: string | null;
  phone: string | null;
};

export type Client = Person &
  ClientExtra & {
  id: string;
  fullName: string;
  createdAt: string;
  updatedAt: string;
};

export type ClientPage = {
  items: Client[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ClientUpdateInput = Partial<Person & ClientExtra>;

export type NewClientInput = Person & Partial<ClientExtra>;

export type ClientLookupKey = {
  eid: string | null;
  lastName: string;
  firstName: string;
  birthDate: string;
};

export type ClientMatchParams = {
  eid?: string;
  lastName?: string;
  firstName?: string;
  birthDate?: string;
};

export type VisitFields = {
  visitDate: string;
  purposes: string[];
  receiveDate: string | null;
  status: VisitStatus;
  notes: string | null;
};

export type VisitInput = VisitFields & ({ clientId: string } | { client: NewClientInput });

export type VisitUpdateInput = Partial<VisitFields>;

export type VisitSnapshot = {
  lastName: string;
  firstName: string;
  middleName: string | null;
  birthDate: string;
  eid: string | null;
  phone: string | null;
  visitDate: string;
  receiveDate: string | null;
  purposes: { id: string; name: string }[];
  status: VisitStatus;
  notes: string | null;
};

export type ActivitySnapshot = Partial<VisitSnapshot & ClientExtra>;

export type ActivityAction = "create" | "update" | "delete";

export type ActivityEntity = "visit" | "client";

export type Activity = {
  id: string;
  action: ActivityAction;
  entity: ActivityEntity;
  entityId: string;
  createdAt: string;
  actor: { id: string; name: string; login: string; role: Role };
  subjectName: string;
  subjectBirthDate: string;
  changes: (keyof ActivitySnapshot)[];
  before: ActivitySnapshot | null;
  after: ActivitySnapshot | null;
};

export type ActivityPage = {
  items: Activity[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export type FieldErrorDetail = {
  field: string;
  message: string;
};

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_CREDENTIALS"
  | "UNAUTHENTICATED"
  | "TOKEN_EXPIRED"
  | "TOKEN_INVALID"
  | "SESSION_REVOKED"
  | "FORBIDDEN"
  | "TOO_MANY_ATTEMPTS"
  | "NOT_FOUND"
  | "USER_NOT_FOUND"
  | "LOGIN_TAKEN"
  | "USER_PROTECTED"
  | "PURPOSE_NOT_FOUND"
  | "PURPOSE_EXISTS"
  | "VISIT_NOT_FOUND"
  | "INVALID_PURPOSE"
  | "CLIENT_NOT_FOUND"
  | "CLIENT_EID_EXISTS"
  | "INTERNAL_ERROR"
  | "NETWORK_ERROR"
  | "BAD_RESPONSE";

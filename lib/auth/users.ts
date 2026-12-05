// lib/auth/users.ts

import "server-only";

import { compare, hash } from "bcryptjs";
import { randomUUID } from "node:crypto";

import { getDb } from "../db";
import {
  roleForSignUp,
  type PatientAccountInput,
  type PatientProfileInput,
  type SignUpInput,
  type SignUpRole,
  type UserRole,
} from "./schemas";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  patientId: string | null;
  specialistId: string | null;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  patient_id: string | null;
  specialist_id: string | null;
}

interface CreatedOAuthUser {
  id: string;
  name: string;
  email: string;
  emailVerified: Date | null;
  image: string | null;
}

export type CreatePasswordUserResult =
  | { ok: true; user: AppUser }
  | { ok: false; reason: "email-taken" };

export type UpdatePatientAccountResult =
  | { ok: true }
  | { ok: false; reason: "email-taken" | "patient-not-found" };

const USER_COLUMNS = "id, name, email, role, patient_id, specialist_id";
const BCRYPT_ROUNDS = 12;
const UNIQUE_VIOLATION = "23505";
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let dummyHash: Promise<string> | undefined;

function mapUser(row: UserRow): AppUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    patientId: row.patient_id,
    specialistId: row.specialist_id,
  };
}

function patientNameParts(name: string): {
  firstName: string;
  lastName: string;
} {
  const [firstName, ...lastNameParts] = name.trim().split(/\s+/);

  if (!firstName) {
    throw new Error("A patient name is required.");
  }

  return { firstName, lastName: lastNameParts.join(" ") };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === UNIQUE_VIOLATION
  );
}

export async function getUserById(id: string): Promise<AppUser | null> {
  if (!UUID_PATTERN.test(id)) {
    return null;
  }

  const rows = await getDb().query<UserRow>(
    `SELECT ${USER_COLUMNS} FROM users WHERE id = $1 LIMIT 1`,
    [id],
  );

  return rows[0] ? mapUser(rows[0]) : null;
}

export async function emailExists(email: string): Promise<boolean> {
  const rows = await getDb().query(
    "SELECT 1 FROM users WHERE lower(email) = lower($1) LIMIT 1",
    [email],
  );

  return rows.length > 0;
}

export async function hasLinkedAccount(
  provider: string,
  providerAccountId: string,
): Promise<boolean> {
  const rows = await getDb().query(
    'SELECT 1 FROM accounts WHERE provider = $1 AND "providerAccountId" = $2 LIMIT 1',
    [provider, providerAccountId],
  );

  return rows.length > 0;
}

/** Lists the providers (google, github, facebook) already connected to this user. */
export async function getLinkedProviders(userId: string): Promise<string[]> {
  if (!UUID_PATTERN.test(userId)) {
    return [];
  }

  const rows = await getDb().query<{ provider: string }>(
    'SELECT provider FROM accounts WHERE "userId" = $1 ORDER BY provider',
    [userId],
  );

  return rows.map((row) => row.provider);
}

/**
 * Returns the user only when the email and password match.
 * A dummy hash is checked when the email does not exist, so both cases take similar time.
 */
export async function verifyPasswordLogin(
  email: string,
  password: string,
): Promise<AppUser | null> {
  const rows = await getDb().query<UserRow & { password_hash: string | null }>(
    `SELECT ${USER_COLUMNS}, password_hash FROM users WHERE lower(email) = lower($1) LIMIT 1`,
    [email],
  );
  const row = rows[0];

  dummyHash ??= hash("dummy-password-for-timing", BCRYPT_ROUNDS);
  const passwordMatches = await compare(
    password,
    row?.password_hash ?? (await dummyHash),
  );

  return row?.password_hash && passwordMatches ? mapUser(row) : null;
}

export async function createPasswordUser(
  input: SignUpInput,
): Promise<CreatePasswordUserResult> {
  const passwordHash = await hash(input.password, BCRYPT_ROUNDS);

  try {
    const role = roleForSignUp(input.role);
    let rows: UserRow[];

    if (input.role === "patient") {
      const { firstName, lastName } = patientNameParts(input.name);
      rows = await getDb().query<UserRow>(
        `WITH new_patient AS (
           INSERT INTO patients (
             id, hospital_id, first_name, last_name, date_of_birth,
             gender, email, phone, blood_type
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           RETURNING id
         )
         INSERT INTO users (name, email, role, password_hash, patient_id)
         SELECT $10, $11, $12, $13, new_patient.id
         FROM new_patient
         RETURNING ${USER_COLUMNS}`,
        [
          randomUUID(),
          input.hospitalId,
          firstName,
          lastName,
          input.dateOfBirth,
          input.gender,
          input.email,
          input.phone,
          input.bloodType,
          input.name,
          input.email,
          role,
          passwordHash,
        ],
      );
    } else {
      rows = await getDb().query<UserRow>(
        `INSERT INTO users (name, email, role, password_hash)
         VALUES ($1, $2, $3, $4)
         RETURNING ${USER_COLUMNS}`,
        [input.name, input.email, role, passwordHash],
      );
    }

    if (!rows[0]) {
      throw new Error("The new user was not returned after insertion.");
    }

    return { ok: true, user: mapUser(rows[0]) };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, reason: "email-taken" };
    }

    throw error;
  }
}

export async function createPatientRecordForUser(
  user: Pick<AppUser, "id" | "name">,
  profile: PatientProfileInput,
): Promise<string | null> {
  const { firstName, lastName } = patientNameParts(user.name);
  const rows = await getDb().query<{ patient_id: string }>(
    `WITH eligible_user AS MATERIALIZED (
       SELECT id, email
       FROM users
       WHERE id = $1 AND role = 'patient' AND patient_id IS NULL
       FOR UPDATE
     ),
     new_patient AS (
       INSERT INTO patients (
         id, hospital_id, first_name, last_name, date_of_birth,
         gender, email, phone, blood_type
       )
       SELECT $2, $3, $4, $5, $6, $7, eligible_user.email, $8, $9
       FROM eligible_user
       RETURNING id
     ),
     linked_user AS (
       UPDATE users AS target
       SET patient_id = new_patient.id
       FROM eligible_user, new_patient
       WHERE target.id = eligible_user.id
       RETURNING target.patient_id
     )
     SELECT patient_id FROM linked_user`,
    [
      user.id,
      randomUUID(),
      profile.hospitalId,
      firstName,
      lastName,
      profile.dateOfBirth,
      profile.gender,
      profile.phone,
      profile.bloodType,
    ],
  );

  return rows[0]?.patient_id ?? null;
}

export async function updatePatientAccount(
  user: Pick<AppUser, "id" | "role" | "patientId">,
  input: PatientAccountInput,
): Promise<UpdatePatientAccountResult> {
  if (user.role !== "patient" || !user.patientId) {
    return { ok: false, reason: "patient-not-found" };
  }

  try {
    const rows = await getDb().query<UserRow>(
      `WITH eligible_user AS MATERIALIZED (
         SELECT id, patient_id
         FROM users
         WHERE id = $1 AND role = 'patient' AND patient_id IS NOT NULL
         FOR UPDATE
       ),
       updated_patient AS (
         UPDATE patients AS target
         SET hospital_id = $4,
             first_name = $5,
             last_name = $6,
             date_of_birth = $7,
             gender = $8,
             email = $3,
             phone = $9,
             blood_type = $10
         FROM eligible_user
         WHERE target.id = eligible_user.patient_id
         RETURNING target.id
       )
       UPDATE users AS target
       SET name = $2, email = $3
       FROM eligible_user, updated_patient
       WHERE target.id = eligible_user.id
       RETURNING ${USER_COLUMNS}`,
      [
        user.id,
        input.name,
        input.email,
        input.hospitalId,
        input.firstName,
        input.lastName,
        input.dateOfBirth,
        input.gender,
        input.phone,
        input.bloodType,
      ],
    );

    return rows[0]
      ? { ok: true }
      : { ok: false, reason: "patient-not-found" };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, reason: "email-taken" };
    }

    throw error;
  }
}

/** Used by Auth.js when someone creates an account with Google, GitHub, or Facebook. */
export async function createOAuthUser(input: {
  name: string;
  email: string;
  image: string | null;
  emailVerified: Date | null;
  role: SignUpRole;
}): Promise<CreatedOAuthUser> {
  const rows = await getDb().query<CreatedOAuthUser>(
    `INSERT INTO users (name, email, "emailVerified", image, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, "emailVerified", image`,
    [
      input.name,
      input.email,
      input.emailVerified,
      input.image,
      roleForSignUp(input.role),
    ],
  );

  return rows[0];
}
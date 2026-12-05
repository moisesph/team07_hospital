import { z } from "zod";

import { isValidIsoDate, isValidPhoneNumber } from "../booking/schema";

export const USER_ROLES = [
  "patient",
  "pending_doctor",
  "rejected_doctor",
  "doctor",
  "admin",
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const SIGN_UP_ROLES = ["patient", "doctor"] as const;
export type SignUpRole = (typeof SIGN_UP_ROLES)[number];

export const PATIENT_GENDERS = ["female", "male"] as const;
export const PATIENT_BLOOD_TYPES = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export const PASSWORD_MIN_LENGTH = 8;
// bcrypt only reads the first 72 bytes of a password.
export const PASSWORD_MAX_BYTES = 72;

export type FieldErrors = Partial<Record<string, string>>;

const nameSchema = z
  .string()
  .trim()
  .min(1, "Enter your name.")
  .max(100, "Use 100 characters or fewer.");

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Use 254 characters or fewer.")
  .email("Enter a valid email address.");

const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
  .refine(
    (value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES,
    "This password is too long.",
  );

export const signUpRoleSchema = z.enum(SIGN_UP_ROLES, {
  message: "Choose Patient or Doctor to continue.",
});

const pastDateSchema = z
  .string()
  .trim()
  .refine(
    (value) => {
      const today = new Date().toISOString().slice(0, 10);
      return isValidIsoDate(value) && value < today;
    },
    "Enter a valid date of birth in the past.",
  );

export const patientProfileSchema = z.object({
  hospitalId: z.string().trim().min(1, "Choose a hospital."),
  dateOfBirth: pastDateSchema,
  gender: z.enum(PATIENT_GENDERS, {
    message: "Choose a valid gender.",
  }),
  phone: z
    .string()
    .trim()
    .refine(isValidPhoneNumber, "Enter a valid phone number."),
  bloodType: z.enum(PATIENT_BLOOD_TYPES, {
    message: "Choose a valid blood type.",
  }),
});

export type PatientProfileInput = z.infer<typeof patientProfileSchema>;

export const patientAccountSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  firstName: nameSchema,
  lastName: nameSchema,
  ...patientProfileSchema.shape,
});

export type PatientAccountInput = z.infer<typeof patientAccountSchema>;

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(1024),
});

const signUpFields = z.object({
  name: nameSchema,
  email: emailSchema,
  password: newPasswordSchema,
  confirmPassword: z.string(),
  role: signUpRoleSchema,
  hospitalId: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.string().optional(),
  phone: z.string().optional(),
  bloodType: z.string().optional(),
});

export const signUpSchema = signUpFields
  .superRefine((data, context) => {
    if (data.role !== "patient") {
      return;
    }

    const profile = patientProfileSchema.safeParse(data);

    if (!profile.success) {
      for (const issue of profile.error.issues) {
        context.addIssue({
          code: "custom",
          path: issue.path,
          message: issue.message,
        });
      }
    }
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
  .transform((data) => {
    if (data.role === "doctor") {
      return {
        name: data.name,
        email: data.email,
        password: data.password,
        confirmPassword: data.confirmPassword,
        role: "doctor" as const,
      };
    }

    return {
      name: data.name,
      email: data.email,
      password: data.password,
      confirmPassword: data.confirmPassword,
      role: "patient" as const,
      ...patientProfileSchema.parse(data),
    };
  });

export type SignUpInput = z.infer<typeof signUpSchema>;

export function safeRedirectPath(
  value: string | undefined,
  fallback: string,
): string {
  if (
    value?.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/\\")
  ) {
    return value;
  }

  return fallback;
}

/** Turns zod issues into one message per form field. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (typeof field === "string" && !errors[field]) {
      errors[field] = issue.message;
    }
  }

  return errors;
}

/** A doctor sign-up stays pending until an admin approves it. */
export function roleForSignUp(choice: SignUpRole): UserRole {
  return choice === "doctor" ? "pending_doctor" : "patient";
}

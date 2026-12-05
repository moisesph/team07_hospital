"use client";

import { useActionState } from "react";

import {
  updatePatientAccountAction,
  type AuthFormState,
} from "../../lib/auth/actions";
import type { AppUser } from "../../lib/auth/users";
import type { Hospital, Patient } from "../../lib/types";
import Button, { ButtonLink } from "../ui/Button";
import Input from "../ui/Input";
import AuthCard from "./AuthCard";
import PatientProfileFields from "./PatientProfileFields";

interface PatientAccountEditFormProps {
  user: Pick<AppUser, "name" | "email">;
  patient: Patient;
  hospitals: Hospital[];
  maxBirthDate: string;
}

const initialState: AuthFormState = {};

export default function PatientAccountEditForm({
  user,
  patient,
  hospitals,
  maxBirthDate,
}: PatientAccountEditFormProps) {
  const [state, formAction, isPending] = useActionState(
    updatePatientAccountAction,
    initialState,
  );

  return (
    <AuthCard
      titleId="patient-account-edit-title"
      title="Edit personal information"
      description="Update the personal details connected to your patient account."
      alert={state.formError}
      footer={
        <ButtonLink href="/account" direction="back" variant="secondary">
          Return to My account
        </ButtonLink>
      }
    >
      <form action={formAction} className="mt-6 grid gap-4">
        <Input
          id="account-edit-name"
          name="name"
          label="Name"
          autoComplete="name"
          required
          defaultValue={state.values?.name ?? user.name}
          errorMessage={state.fieldErrors?.name}
        />
        <Input
          id="account-edit-email"
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          required
          defaultValue={state.values?.email ?? user.email}
          errorMessage={state.fieldErrors?.email}
        />
        <Input
          id="account-edit-first-name"
          name="firstName"
          label="Patient first name"
          autoComplete="given-name"
          required
          defaultValue={state.values?.firstName ?? patient.firstName}
          errorMessage={state.fieldErrors?.firstName}
        />
        <Input
          id="account-edit-last-name"
          name="lastName"
          label="Patient last name"
          autoComplete="family-name"
          required
          defaultValue={state.values?.lastName ?? patient.lastName}
          errorMessage={state.fieldErrors?.lastName}
        />
        <PatientProfileFields
          hospitals={hospitals}
          maxBirthDate={maxBirthDate}
          fieldErrors={state.fieldErrors}
          values={{
            hospitalId: state.values?.hospitalId ?? patient.hospitalId,
            dateOfBirth: state.values?.dateOfBirth ?? patient.dateOfBirth,
            gender: state.values?.gender ?? patient.gender,
            phone: state.values?.phone ?? patient.phone,
            bloodType: state.values?.bloodType ?? patient.bloodType,
          }}
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving information…" : "Save personal information"}
        </Button>
      </form>
    </AuthCard>
  );
}

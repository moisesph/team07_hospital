"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  completePatientProfileAction,
  type AuthFormState,
} from "../../lib/auth/actions";
import type { Hospital } from "../../lib/types";
import Button from "../ui/Button";
import AuthCard from "./AuthCard";
import PatientProfileFields from "./PatientProfileFields";

interface PatientProfileFormProps {
  hospitals: Hospital[];
  maxBirthDate: string;
}

const initialState: AuthFormState = {};

export default function PatientProfileForm({
  hospitals,
  maxBirthDate,
}: PatientProfileFormProps) {
  const [state, formAction, isPending] = useActionState(
    completePatientProfileAction,
    initialState,
  );

  return (
    <AuthCard
      titleId="patient-profile-title"
      title="Complete your patient profile"
      description="Add the required patient details to continue to delivery and patient services."
      alert={state.formError}
      footer={
        <p className="m-0">
          <Link className="font-bold text-(--color-primary)" href="/">
            Return to home
          </Link>
        </p>
      }
    >
      <form action={formAction} className="mt-6 grid gap-4">
        <PatientProfileFields
          hospitals={hospitals}
          maxBirthDate={maxBirthDate}
          fieldErrors={state.fieldErrors}
          values={state.values}
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving profile…" : "Save and continue"}
        </Button>
      </form>
    </AuthCard>
  );
}

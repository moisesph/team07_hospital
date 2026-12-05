import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import PatientAccountEditForm from "../../../components/auth/PatientAccountEditForm";
import { ButtonStyles } from "../../../components/ui/Button";
import { InputStyles } from "../../../components/ui/Input";
import { SelectStyles } from "../../../components/ui/Select";
import { PatientProfileSkeleton } from "../../../components/ui/Skeletons";
import { getCurrentUser } from "../../../lib/auth/current-user";
import { getHospitals } from "../../../lib/hospitals-db";
import { getPatientById } from "../../../lib/patients";

export const metadata: Metadata = {
  title: "Edit Personal Information",
  description: "Update the personal information on your patient account.",
  robots: { index: false, follow: false },
};

async function EditPatientAccountContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?callbackUrl=/account/edit");
  }

  if (user.role !== "patient") {
    redirect("/account");
  }

  if (!user.patientId) {
    redirect("/complete-patient-profile");
  }

  const [patient, hospitals] = await Promise.all([
    getPatientById(user.patientId),
    getHospitals(),
  ]);

  if (!patient) {
    redirect("/account");
  }

  const yesterday = new Date();
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-16">
      <PatientAccountEditForm
        user={user}
        patient={patient}
        hospitals={hospitals}
        maxBirthDate={yesterday.toISOString().slice(0, 10)}
      />
    </div>
  );
}

export default function EditPatientAccountPage() {
  return (
    <>
      <Suspense fallback={<PatientProfileSkeleton />}>
        <EditPatientAccountContent />
      </Suspense>
      <ButtonStyles />
      <InputStyles />
      <SelectStyles />
    </>
  );
}

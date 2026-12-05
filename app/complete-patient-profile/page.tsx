import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import PatientProfileForm from "../../components/auth/PatientProfileForm";
import { ButtonStyles } from "../../components/ui/Button";
import { InputStyles } from "../../components/ui/Input";
import { SelectStyles } from "../../components/ui/Select";
import { PatientProfileSkeleton } from "../../components/ui/Skeletons";
import { getCurrentUser } from "../../lib/auth/current-user";
import { getHospitals } from "../../lib/hospitals-db";

export const metadata: Metadata = {
  title: "Complete Your Patient Profile",
  description: "Complete the required details for your patient account.",
  robots: { index: false, follow: false },
};

async function CompletePatientProfileContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?callbackUrl=/complete-patient-profile");
  }

  if (user.role !== "patient") {
    redirect("/account");
  }

  if (user.patientId) {
    redirect("/delivery-tracking");
  }

  const hospitals = await getHospitals();
  const yesterday = new Date();
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-16">
      <PatientProfileForm
        hospitals={hospitals}
        maxBirthDate={yesterday.toISOString().slice(0, 10)}
      />
    </div>
  );
}

export default function CompletePatientProfilePage() {
  return (
    <>
      <Suspense fallback={<PatientProfileSkeleton />}>
        <CompletePatientProfileContent />
      </Suspense>
      <ButtonStyles />
      <InputStyles />
      <SelectStyles />
    </>
  );
}

import type { Metadata } from "next";
// app/account/page.tsx

import { redirect } from "next/navigation";
import { Suspense } from "react";

import AccountPanel from "../../components/auth/AccountPanel";
import { ButtonStyles } from "../../components/ui/Button";
import { AccountSkeleton } from "../../components/ui/Skeletons";
import { getOAuthProviderOptions } from "../../lib/auth/auth";
import { getCurrentUser } from "../../lib/auth/current-user";
import { getAuthErrorMessage } from "../../lib/auth/error-messages";
import { getLinkedProviders } from "../../lib/auth/users";
import { getPatientById } from "../../lib/patients";
import { getHospitalById } from "../../lib/hospitals-db";

export const metadata: Metadata = {
  title: "My Account",
  description:
    "Manage your Team 07 Hospital profile, linked sign-in providers, and patient account settings.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "My Account | Team 07 Hospital",
    description:
      "Manage your Team 07 Hospital profile, linked sign-in providers, and patient account settings.",
    url: "/account",
    siteName: "Team 07 Hospital",
    type: "website",
  },
};

interface AccountPageProps {
  searchParams: Promise<{
    linked?: string | string[];
    updated?: string | string[];
    error?: string | string[];
  }>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function AccountContent({ searchParams }: AccountPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?callbackUrl=/account");
  }

  const [query, linkedProviders, patient] = await Promise.all([
    searchParams,
    getLinkedProviders(user.id),
    user.role === "patient" && user.patientId
      ? getPatientById(user.patientId)
      : Promise.resolve(null),
  ]);
  const hospital = patient ? await getHospitalById(patient.hospitalId) : null;

  return (
    <AccountPanel
      user={user}
      patient={patient}
      hospitalName={hospital?.name ?? patient?.hospitalId ?? null}
      providers={getOAuthProviderOptions()}
      linkedProviders={linkedProviders}
      successMessage={
        firstValue(query.updated) === "1"
          ? "Your personal information was updated."
          : firstValue(query.linked) === "1"
            ? "Your account was connected."
            : null
      }
      errorMessage={getAuthErrorMessage(firstValue(query.error))}
    />
  );
}

export default function AccountPage({ searchParams }: AccountPageProps) {
  return (
    <>
      <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-16">
        <Suspense fallback={<AccountSkeleton />}>
          <AccountContent searchParams={searchParams} />
        </Suspense>
      </div>

      <ButtonStyles />
    </>
  );
}
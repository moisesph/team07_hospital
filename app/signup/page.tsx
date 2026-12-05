import type { Metadata } from "next";
// app/signup/page.tsx

import { Suspense } from "react";

import SignUpForm from "../../components/auth/SignUpForm";
import { ButtonStyles } from "../../components/ui/Button";
import { InputStyles } from "../../components/ui/Input";
import { SelectStyles } from "../../components/ui/Select";
import { SignUpSkeleton } from "../../components/ui/Skeletons";
import { getOAuthProviderOptions } from "../../lib/auth/auth";
import { getAuthErrorMessage } from "../../lib/auth/error-messages";
import { getHospitals } from "../../lib/hospitals-db";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Register a new Team 07 Hospital patient account to book appointments and access pharmacy services.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Create Account | Team 07 Hospital",
    description:
      "Register a new Team 07 Hospital patient account to book appointments and access pharmacy services.",
    url: "/signup",
    siteName: "Team 07 Hospital",
    type: "website",
  },
};

interface SignUpPageProps {
  searchParams: Promise<{ error?: string | string[] }>;
}

async function SignUpContent({ searchParams }: SignUpPageProps) {
  const [{ error }, hospitals] = await Promise.all([
    searchParams,
    getHospitals(),
  ]);
  const yesterday = new Date();
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);

  return (
    <SignUpForm
      providers={getOAuthProviderOptions()}
      errorMessage={getAuthErrorMessage(Array.isArray(error) ? error[0] : error)}
      hospitals={hospitals}
      maxBirthDate={yesterday.toISOString().slice(0, 10)}
    />
  );
}

export default function SignUpPage({ searchParams }: SignUpPageProps) {
  return (
    <>
      <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-16">
        <Suspense fallback={<SignUpSkeleton />}>
          <SignUpContent searchParams={searchParams} />
        </Suspense>
      </div>

      <ButtonStyles />
      <InputStyles />
      <SelectStyles />
    </>
  );
}
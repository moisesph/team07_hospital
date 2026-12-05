import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DeliveryRequestForm } from "../../../components/DeliveryRequestForm";
import { DeliveryRequestSkeleton } from "../../../components/ui/Skeletons";
import { getCurrentUser } from "../../../lib/auth/current-user";
import { getSignedInPatientSession } from "../../../lib/auth/session";
import { getHospitals } from "../../../lib/hospitals-db";
import { getMedicines } from "../../../lib/medicines";

export const metadata: Metadata = {
  title: "Request Medicine Home Delivery",
  description:
    "Submit a home delivery request for available hospital pharmacy medications.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Request Medicine Home Delivery | Team 07 Hospital",
    description:
      "Submit a home delivery request for available hospital pharmacy medications.",
    url: "/delivery-requests/new",
    siteName: "Team 07 Hospital",
    type: "website",
  },
};

interface NewDeliveryRequestPageProps {
  searchParams: Promise<{ medicineId?: string; qty?: string }>;
}

async function NewDeliveryRequestContent({
  searchParams,
}: NewDeliveryRequestPageProps) {
  const user = await getCurrentUser();

  if (user?.role === "patient" && !user.patientId) {
    redirect("/complete-patient-profile");
  }

  const session = await getSignedInPatientSession();

  if (!session) {
    redirect("/login?callbackUrl=/delivery-requests/new");
  }

  const [hospitals, medicines, resolvedParams] = await Promise.all([
    getHospitals(),
    getMedicines(),
    searchParams,
  ]);
  const parsedQty = resolvedParams.qty
    ? Number.parseInt(resolvedParams.qty, 10)
    : 1;

  return (
    <DeliveryRequestForm
      medicines={medicines}
      hospitals={hospitals}
      patientName={session.name ?? session.email ?? "Signed-In Patient"}
      initialMedicineId={resolvedParams.medicineId}
      initialQuantity={Number.isNaN(parsedQty) ? 1 : parsedQty}
    />
  );
}

export default function NewDeliveryRequestPage({
  searchParams,
}: NewDeliveryRequestPageProps) {
  return (
    <Suspense fallback={<DeliveryRequestSkeleton />}>
      <NewDeliveryRequestContent searchParams={searchParams} />
    </Suspense>
  );
}

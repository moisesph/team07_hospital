// components/auth/AccountPanel.tsx

import Link from "next/link";

import { linkProviderAction, signOutAction } from "../../lib/auth/actions";
import type { OAuthProviderOption } from "../../lib/auth/auth";
import type { UserRole } from "../../lib/auth/schemas";
import type { AppUser } from "../../lib/auth/users";
import type { Patient } from "../../lib/types";
import Button, { ButtonLink } from "../ui/Button";
import AuthCard from "./AuthCard";

const ROLE_LABELS: Record<UserRole, string> = {
  patient: "Patient",
  pending_doctor: "Doctor (waiting for approval)",
  rejected_doctor: "Doctor (application rejected)",
  doctor: "Doctor",
  admin: "Administrator",
};

interface AccountPanelProps {
  user: AppUser;
  patient: Patient | null;
  hospitalName: string | null;
  providers: OAuthProviderOption[];
  linkedProviders: string[];
  successMessage: string | null;
  errorMessage: string | null;
}

/** Shows the signed-in user's profile, sign-in options, and Sign out. */
export default function AccountPanel({
  user,
  patient,
  hospitalName,
  providers,
  linkedProviders,
  successMessage,
  errorMessage,
}: AccountPanelProps) {
  const linked = new Set(linkedProviders);
  const details: Array<{ label: string; value: string }> = [
    { label: "Name", value: user.name },
    { label: "Email", value: user.email },
    { label: "Role", value: ROLE_LABELS[user.role] },
  ];

  if (user.role === "patient" && patient) {
    details.push(
      { label: "First name", value: patient.firstName },
      { label: "Last name", value: patient.lastName },
      { label: "Date of birth", value: patient.dateOfBirth },
      {
        label: "Gender",
        value: patient.gender === "female" ? "Female" : "Male",
      },
      { label: "Phone", value: patient.phone },
      { label: "Blood type", value: patient.bloodType },
      { label: "Hospital", value: hospitalName ?? patient.hospitalId },
    );
  }

  return (
    <AuthCard
      titleId="account-title"
      title="My account"
      description="Your profile and the ways you can sign in."
      alert={errorMessage}
      footer={
        <form action={signOutAction}>
          <Button type="submit" variant="secondary">
            Sign out
          </Button>
        </form>
      }
    >
      {successMessage ? (
        <p
          role="status"
          className="mt-5 mb-0 rounded-(--radius-control) border border-(--color-primary) bg-(--color-primary-soft) px-4 py-3 text-sm font-semibold text-(--color-primary)"
        >
          {successMessage}
        </p>
      ) : null}

      {user.role === "pending_doctor" ? (
        <p className="mt-5 mb-0 rounded-(--radius-control) border border-(--color-border) bg-(--color-background) px-4 py-3 text-sm">
          Your doctor account is waiting for an administrator to approve it.
          Until then, you cannot see patient information.
        </p>
      ) : null}
      {user.role === "rejected_doctor" ? (
        <p className="mt-5 mb-0 rounded-(--radius-control) border border-(--color-border) bg-(--color-background) px-4 py-3 text-sm">
          Your doctor application was not approved. Contact an administrator if
          you believe this decision should be reviewed.
        </p>
      ) : null}
      {user.role === "admin" ? (
        <p className="mt-5 mb-0">
          <Link
            href="/admin/doctor-approvals"
            className="font-semibold text-(--color-primary) underline"
          >
            Manage doctor applications
          </Link>
        </p>
      ) : null}

      <dl className="mt-6 mb-0 grid gap-4">
        {details.map(({ label, value }) => (
          <div key={label} className="grid gap-1 sm:grid-cols-[8rem_1fr]">
            <dt className="font-semibold text-(--color-muted)">{label}</dt>
            <dd className="m-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>

      {user.role === "patient" && patient ? (
        <div className="mt-6">
          <ButtonLink href="/account/edit" variant="secondary">
            Edit personal information
          </ButtonLink>
        </div>
      ) : null}

      {providers.length > 0 ? (
        <section
          aria-labelledby="sign-in-options-title"
          className="mt-6 border-t border-(--color-border) pt-5"
        >
          <h2 id="sign-in-options-title" className="m-0 text-lg">
            Sign-in options
          </h2>
          <p className="mt-1 mb-0 text-sm text-(--color-muted)">
            Connect a provider to sign in without your password.
          </p>

          <ul className="m-0 mt-4 grid list-none gap-3 p-0">
            {providers.map(({ id, name }) => (
              <li
                key={id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-(--radius-control) border border-(--color-border) px-4 py-3"
              >
                <span className="font-semibold">{name}</span>

                {linked.has(id) ? (
                  <span className="text-sm font-semibold text-(--color-primary)">
                    Connected
                  </span>
                ) : (
                  <form action={linkProviderAction}>
                    <input type="hidden" name="provider" value={id} />
                    <Button type="submit" variant="secondary">
                      Connect {name}
                    </Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </AuthCard>
  );
}
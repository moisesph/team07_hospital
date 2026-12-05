import { beforeEach, describe, expect, it, vi } from "vitest";

const { query } = vi.hoisted(() => ({
  query: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("../db", () => ({
  getDb: () => ({ query }),
}));

import { patientAccountSchema } from "./schemas";
import { updatePatientAccount } from "./users";

const accountInput = {
  name: "  Patient Name  ",
  email: "  Patient@Example.com ",
  firstName: "  Pat  ",
  lastName: "  Example  ",
  hospitalId: "hospital-001",
  dateOfBirth: "1990-01-01",
  gender: "female",
  phone: "+1 (202) 555-0101",
  bloodType: "A+",
};

describe("patient account editing", () => {
  beforeEach(() => {
    query.mockReset();
  });

  it("normalizes names and email and rejects invalid patient details", () => {
    const result = patientAccountSchema.safeParse(accountInput);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toMatchObject({
        name: "Patient Name",
        email: "patient@example.com",
        firstName: "Pat",
        lastName: "Example",
      });
    }

    expect(
      patientAccountSchema.safeParse({
        ...accountInput,
        email: "not-an-email",
        bloodType: "C+",
      }).success,
    ).toBe(false);
  });

  it("updates the linked patient and user in one atomic statement", async () => {
    query.mockResolvedValue([
      {
        id: "10000000-0000-4000-8000-000000000001",
        name: "Patient Name",
        email: "patient@example.com",
        role: "patient",
        patient_id: "patient-record-001",
        specialist_id: null,
      },
    ]);

    const result = await updatePatientAccount(
      {
        id: "10000000-0000-4000-8000-000000000001",
        role: "patient",
        patientId: "patient-record-001",
      },
      patientAccountSchema.parse(accountInput),
    );

    expect(result).toEqual({ ok: true });
    expect(query).toHaveBeenCalledTimes(1);
    const [statement, parameters] = query.mock.calls[0] as [
      string,
      unknown[],
    ];
    expect(statement).toContain("UPDATE patients AS target");
    expect(statement).toContain("UPDATE users AS target");
    expect(statement).toContain("target.id = eligible_user.patient_id");
    expect(parameters).toEqual([
      "10000000-0000-4000-8000-000000000001",
      "Patient Name",
      "patient@example.com",
      "hospital-001",
      "Pat",
      "Example",
      "1990-01-01",
      "female",
      "+1 (202) 555-0101",
      "A+",
    ]);
  });

  it("returns an email error when the unique email index rejects the update", async () => {
    query.mockRejectedValue({ code: "23505" });

    const result = await updatePatientAccount(
      {
        id: "10000000-0000-4000-8000-000000000001",
        role: "patient",
        patientId: "patient-record-001",
      },
      patientAccountSchema.parse(accountInput),
    );

    expect(result).toEqual({ ok: false, reason: "email-taken" });
  });

  it("does not run an update for a non-patient account", async () => {
    const result = await updatePatientAccount(
      {
        id: "10000000-0000-4000-8000-000000000001",
        role: "doctor",
        patientId: null,
      },
      patientAccountSchema.parse(accountInput),
    );

    expect(result).toEqual({ ok: false, reason: "patient-not-found" });
    expect(query).not.toHaveBeenCalled();
  });
});

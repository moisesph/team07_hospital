import { beforeEach, describe, expect, it, vi } from "vitest";

const { query } = vi.hoisted(() => ({
  query: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("bcryptjs", () => ({
  compare: vi.fn(),
  hash: vi.fn().mockResolvedValue("hashed-password"),
}));
vi.mock("../db", () => ({
  getDb: () => ({ query }),
}));

import { createPasswordUser } from "./users";

describe("createPasswordUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates and links a patient record in the same atomic statement", async () => {
    query.mockResolvedValue([
      {
        id: "10000000-0000-4000-8000-000000000001",
        name: "Test Patient",
        email: "patient@example.com",
        role: "patient",
        patient_id: "patient-record-001",
        specialist_id: null,
      },
    ]);

    const result = await createPasswordUser({
      name: "Test Patient",
      email: "patient@example.com",
      password: "password123",
      confirmPassword: "password123",
      role: "patient",
      hospitalId: "hospital-001",
      dateOfBirth: "1990-01-01",
      gender: "female",
      phone: "+1 (202) 555-0101",
      bloodType: "A+",
    });

    expect(result).toMatchObject({
      ok: true,
      user: {
        role: "patient",
        patientId: "patient-record-001",
      },
    });
    expect(query).toHaveBeenCalledTimes(1);
    const [statement, parameters] = query.mock.calls[0] as [
      string,
      unknown[],
    ];
    expect(statement).toContain("INSERT INTO patients");
    expect(statement).toContain("INSERT INTO users");
    expect(statement.indexOf("INSERT INTO patients")).toBeLessThan(
      statement.indexOf("INSERT INTO users"),
    );
    expect(parameters).toContain("hospital-001");
    expect(parameters).toContain("patient@example.com");
  });
});

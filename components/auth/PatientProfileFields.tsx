import type { Hospital } from "../../lib/types";
import {
  PATIENT_BLOOD_TYPES,
  PATIENT_GENDERS,
  type FieldErrors,
} from "../../lib/auth/schemas";
import Input from "../ui/Input";
import Select from "../ui/Select";

interface PatientProfileFieldsProps {
  hospitals: Hospital[];
  maxBirthDate: string;
  fieldErrors?: FieldErrors;
  values?: {
    hospitalId?: string;
    dateOfBirth?: string;
    gender?: string;
    phone?: string;
    bloodType?: string;
  };
}

export default function PatientProfileFields({
  hospitals,
  maxBirthDate,
  fieldErrors,
  values,
}: PatientProfileFieldsProps) {
  return (
    <>
      <Select
        id="patient-hospital"
        name="hospitalId"
        label="Hospital"
        required
        placeholder="Choose a hospital"
        options={hospitals.map((hospital) => ({
          value: hospital.id,
          label: `${hospital.name} (${hospital.location.city}, ${hospital.location.region})`,
        }))}
        defaultValue={values?.hospitalId}
        errorMessage={fieldErrors?.hospitalId}
      />

      <Input
        id="patient-date-of-birth"
        name="dateOfBirth"
        type="date"
        label="Date of birth"
        autoComplete="bday"
        required
        max={maxBirthDate}
        defaultValue={values?.dateOfBirth}
        errorMessage={fieldErrors?.dateOfBirth}
      />

      <Select
        id="patient-gender"
        name="gender"
        label="Gender"
        required
        placeholder="Choose a gender"
        options={PATIENT_GENDERS.map((gender) => ({
          value: gender,
          label: gender === "female" ? "Female" : "Male",
        }))}
        defaultValue={values?.gender}
        errorMessage={fieldErrors?.gender}
      />

      <Input
        id="patient-phone"
        name="phone"
        type="tel"
        label="Phone"
        autoComplete="tel"
        required
        defaultValue={values?.phone}
        errorMessage={fieldErrors?.phone}
      />

      <Select
        id="patient-blood-type"
        name="bloodType"
        label="Blood type"
        required
        placeholder="Choose a blood type"
        options={PATIENT_BLOOD_TYPES.map((bloodType) => ({
          value: bloodType,
          label: bloodType,
        }))}
        defaultValue={values?.bloodType}
        errorMessage={fieldErrors?.bloodType}
      />
    </>
  );
}

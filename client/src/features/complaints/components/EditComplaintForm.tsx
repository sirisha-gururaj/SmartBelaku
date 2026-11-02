import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { complaintSchema, FAULT_CATEGORIES } from "../schemas/complaint.schema";
import type { ComplaintFormValues } from "../schemas/complaint.schema";
import { updateComplaint } from "../services/complaint.service";

const WARDS = Array.from({ length: 60 }, (_, i) => i + 1);

export interface EditableComplaint {
  id: string;
  citizen_name: string;
  contact_number: string;
  ward_number: number;
  area: string;
  landmark: string;
  fault_category: string;
  description: string | null;
}

interface Props {
  complaint: EditableComplaint;
  onSuccess: () => void;
}

const EditComplaintForm = ({ complaint, onSuccess }: Props) => {
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<ComplaintFormValues>({
    resolver: zodResolver(complaintSchema),
    defaultValues: {
      citizen_name: complaint.citizen_name,
      contact_number: complaint.contact_number,
      ward_number: complaint.ward_number,
      area: complaint.area,
      landmark: complaint.landmark,
      fault_category: complaint.fault_category as ComplaintFormValues["fault_category"],
      description: complaint.description ?? "",
    },
  });

  const onSubmit = async (data: ComplaintFormValues) => {
    setServerError(null);
    setSubmitting(true);
    try {
      await updateComplaint(complaint.id, data);
      onSuccess();
    } catch (err: any) {
      setServerError(err?.response?.data?.message ?? "Failed to update complaint. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = "w-full border rounded-lg p-3 text-base focus:ring-2 focus:ring-teal-600 focus:outline-none";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 sm:space-y-5" noValidate>
      {serverError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">{serverError}</div>
      )}

      <Field label="Citizen Name" error={errors.citizen_name?.message}>
        <input {...register("citizen_name")} className={inputClass} placeholder="Full name" />
      </Field>

      <Field label="Contact Number" error={errors.contact_number?.message}>
        <input {...register("contact_number")} className={inputClass} placeholder="10-digit mobile number" maxLength={10} inputMode="numeric" />
      </Field>

      <Field label="Ward" error={errors.ward_number?.message}>
        <select {...register("ward_number", { valueAsNumber: true })} className={inputClass}>
          {WARDS.map((w) => <option key={w} value={w}>Ward {w}</option>)}
        </select>
      </Field>

      <Field label="Street / Area" error={errors.area?.message}>
        <input {...register("area")} className={inputClass} placeholder="e.g. Kadri Temple Road" />
      </Field>

      <Field label="Landmark" error={errors.landmark?.message}>
        <input {...register("landmark")} className={inputClass} placeholder="e.g. Near Kadri Park entrance" />
      </Field>

      <Field label="Fault Category" error={errors.fault_category?.message}>
        <select {...register("fault_category")} className={inputClass}>
          {FAULT_CATEGORIES.map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
      </Field>

      <Field label="Description" error={errors.description?.message} required={false}>
        <textarea {...register("description")} rows={4} className={inputClass} placeholder="Describe the issue in detail (optional)" />
      </Field>

      <button type="submit" disabled={submitting} className="w-full bg-teal-700 hover:bg-teal-800 disabled:bg-teal-400 text-white py-3 rounded-lg font-medium transition text-base">
        {submitting ? "Saving..." : "Save Changes"}
      </button>
    </form>
  );
};

const Field = ({ label, error, required = true, children }: { label: string; error?: string; required?: boolean; children: React.ReactNode }) => (
  <div>
    <label className="block text-sm font-medium text-slate-700 mb-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
    {error && <p className="text-red-600 text-xs mt-1">{error}</p>}
  </div>
);

export default EditComplaintForm;

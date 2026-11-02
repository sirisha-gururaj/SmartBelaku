import type { Complaint } from "../pages/Complaints";
import type { MslvlAccount } from "../../admin/services/mslvl.service";

// Wraps a field in quotes (doubling any internal quotes) whenever it contains
// a character that would otherwise break the CSV structure.
const escapeCsvField = (value: string): string =>
  /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

const HEADERS = [
  "Complaint No", "Citizen Name", "Contact Number", "Ward", "Area", "Landmark",
  "Fault Category", "Description", "Status", "Source", "Assigned To", "Filed At",
];

const toRow = (c: Complaint, mslvlAccounts: MslvlAccount[]): string[] => [
  c.complaint_number ?? "",
  c.citizen_name ?? "",
  c.contact_number ?? "",
  c.ward_number ? String(c.ward_number) : "",
  c.area ?? "",
  c.landmark ?? "",
  c.fault_category ?? "",
  c.description ?? "",
  c.status ?? "",
  c.complaint_source ?? "",
  c.assigned_mslvl_id
    ? (mslvlAccounts.find((m) => m.id === c.assigned_mslvl_id)?.full_name ?? "Unknown crew")
    : "Unassigned",
  c.created_at ? new Date(c.created_at).toLocaleString() : "",
];

export const exportComplaintsToCsv = (complaints: Complaint[], mslvlAccounts: MslvlAccount[], filename: string) => {
  const rows = [HEADERS, ...complaints.map((c) => toRow(c, mslvlAccounts))];
  const csvContent = rows
    .map((row) => row.map((cell) => escapeCsvField(cell)).join(","))
    .join("\r\n");

  // Leading BOM so Excel auto-detects UTF-8 instead of garbling special characters.
  const blob = new Blob(["﻿" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

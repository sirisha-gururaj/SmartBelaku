import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MdVisibility, MdEdit, MdDeleteOutline } from "react-icons/md";

import { assignComplaint, deleteComplaint } from "../services/complaint.service";
import StatusBadge from "../components/StatusBadge";
import Modal from "../../../components/ui/Modal";
import ComplaintForm from "../components/ComplaintForm";
import EditComplaintForm from "../components/EditComplaintForm";
import { exportComplaintsToCsv } from "../utils/csv";
import { useAdminModals } from "../../admin/context/AdminModalContext";

export interface Complaint {
  id: string;
  complaint_number: string;
  citizen_name: string;
  contact_number: string;
  area: string;
  landmark: string;
  ward_number: number;
  fault_category: string;
  description: string | null;
  status: string;
  complaint_source: string;
  assigned_mslvl_id: string | null;
  created_at: string;
}

const STATUS_OPTIONS = ["NEW", "ASSIGNED", "IN_PROGRESS", "COMPLETED", "VERIFIED", "CLOSED"];
const SOURCE_OPTIONS = ["Citizen Portal", "Phone Calls", "Field Inspection", "Office Register", "Internal Survey"];

const Complaints = () => {
  const [searchParams] = useSearchParams();
  const { openComplaint, openMslvl, complaints, mslvlAccounts, refreshAll } = useAdminModals();

  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [showNewComplaintModal, setShowNewComplaintModal] = useState(false);
  const [editingComplaint, setEditingComplaint] = useState<Complaint | null>(null);
  const [deletingComplaint, setDeletingComplaint] = useState<Complaint | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") ?? "");
  const [sourceFilter, setSourceFilter] = useState(searchParams.get("source") ?? "");
  const [assignedFilter, setAssignedFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [faultFilter, setFaultFilter] = useState(searchParams.get("fault") ?? "");
  const [wardFilter, setWardFilter] = useState(searchParams.get("ward") ?? "");

  const handleAssign = async (complaintId: string, mslvlId: string) => {
    if (!mslvlId) return;
    setAssigningId(complaintId);
    try {
      await assignComplaint(complaintId, mslvlId);
      await refreshAll();
    } catch (error) {
      console.error(error);
      alert("Failed to assign complaint");
    } finally {
      setAssigningId(null);
    }
  };

  const handleDeleteClick = (e: React.MouseEvent, complaint: Complaint) => {
    e.stopPropagation();
    setDeletingComplaint(complaint);
  };

  const confirmDelete = async () => {
    if (!deletingComplaint) return;
    setDeleting(true);
    try {
      await deleteComplaint(deletingComplaint.id);
      setDeletingComplaint(null);
      await refreshAll();
    } catch (error) {
      console.error(error);
      alert("Failed to delete complaint");
    } finally {
      setDeleting(false);
    }
  };

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (sourceFilter && c.complaint_source !== sourceFilter) return false;
      if (faultFilter && c.fault_category !== faultFilter) return false;
      if (wardFilter && String(c.ward_number) !== wardFilter) return false;
      if (assignedFilter === "unassigned" && c.assigned_mslvl_id) return false;
      if (assignedFilter && assignedFilter !== "unassigned" && c.assigned_mslvl_id !== assignedFilter) return false;
      if (dateFilter && new Date(c.created_at).toISOString().slice(0, 10) !== dateFilter) return false;
      if (q) {
        const assignedName = mslvlAccounts.find((m) => m.id === c.assigned_mslvl_id)?.full_name ?? "";
        const haystack = [c.citizen_name, c.description ?? "", c.fault_category, c.complaint_number, c.area, c.landmark, assignedName].join(" ").toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, statusFilter, sourceFilter, faultFilter, wardFilter, assignedFilter, dateFilter, searchQuery, mslvlAccounts]);

  const clearFilters = () => {
    setStatusFilter(""); setSourceFilter(""); setAssignedFilter("");
    setDateFilter(""); setFaultFilter(""); setWardFilter(""); setSearchQuery("");
  };
  const hasActiveFilters = statusFilter || sourceFilter || assignedFilter || dateFilter || faultFilter || wardFilter || searchQuery;

  const AssignControl = ({ complaint }: { complaint: Complaint }) =>
    complaint.assigned_mslvl_id ? (
      <button onClick={() => openMslvl(complaint.assigned_mslvl_id!)} className="text-sm text-teal-700 hover:underline font-medium">
        {mslvlAccounts.find((m) => m.id === complaint.assigned_mslvl_id)?.full_name ?? "Assigned"}
      </button>
    ) : (
      <select defaultValue="" disabled={assigningId === complaint.id} onChange={(e) => handleAssign(complaint.id, e.target.value)} className="border rounded-lg p-2 text-sm w-full sm:w-auto">
        <option value="" disabled>{assigningId === complaint.id ? "Assigning..." : "Assign to..."}</option>
        {mslvlAccounts.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
      </select>
    );

  const ActionIcons = ({ complaint }: { complaint: Complaint }) => (
    <div className="flex items-center gap-3">
      <button
        onClick={(e) => { e.stopPropagation(); openComplaint(complaint.id); }}
        title="View"
        className="text-slate-500 hover:text-teal-700"
      >
        <MdVisibility size={20} />
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); setEditingComplaint(complaint); }}
        title="Edit"
        className="text-slate-500 hover:text-teal-700"
      >
        <MdEdit size={20} />
      </button>
      <button
        onClick={(e) => handleDeleteClick(e, complaint)}
        title="Delete"
        className="text-slate-500 hover:text-red-600"
      >
        <MdDeleteOutline size={20} />
      </button>
    </div>
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold">Complaints</h1>
        <div className="flex gap-2 sm:gap-3">
          <button onClick={refreshAll} className="flex-1 sm:flex-none border border-teal-700 text-teal-700 px-4 sm:px-5 py-2 rounded-lg hover:bg-teal-50 text-sm sm:text-base">Refresh</button>
          <button
            onClick={() => exportComplaintsToCsv(filteredComplaints, mslvlAccounts, `complaints-export-${new Date().toISOString().slice(0, 10)}.csv`)}
            disabled={filteredComplaints.length === 0}
            className="flex-1 sm:flex-none border border-teal-700 text-teal-700 px-4 sm:px-5 py-2 rounded-lg hover:bg-teal-50 disabled:opacity-40 disabled:cursor-not-allowed text-sm sm:text-base"
          >
            Export CSV
          </button>
          <button onClick={() => setShowNewComplaintModal(true)} className="flex-1 sm:flex-none bg-teal-700 hover:bg-teal-800 text-white px-4 sm:px-5 py-2 rounded-lg text-sm sm:text-base">+ New Complaint</button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow border p-3 sm:p-4 mb-5 space-y-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search citizen, vehicle, description, fault..."
          className="w-full border rounded-lg p-2 text-sm"
        />
        <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border rounded-lg p-2 text-xs sm:text-sm flex-1 min-w-[45%] sm:flex-none sm:min-w-0">
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}
          </select>
          <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="border rounded-lg p-2 text-xs sm:text-sm flex-1 min-w-[45%] sm:flex-none sm:min-w-0">
            <option value="">All Sources</option>
            {SOURCE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={assignedFilter} onChange={(e) => setAssignedFilter(e.target.value)} className="border rounded-lg p-2 text-xs sm:text-sm flex-1 min-w-[45%] sm:flex-none sm:min-w-0">
            <option value="">All Assignments</option>
            <option value="unassigned">Unassigned</option>
            {mslvlAccounts.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
          </select>
          <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="border rounded-lg p-2 text-xs sm:text-sm flex-1 min-w-[45%] sm:flex-none sm:min-w-0" />
          {faultFilter && <span className="text-xs bg-teal-50 text-teal-700 px-3 py-1.5 rounded-full">Fault: {faultFilter} <button onClick={() => setFaultFilter("")} className="ml-1 font-bold">×</button></span>}
          {wardFilter && <span className="text-xs bg-teal-50 text-teal-700 px-3 py-1.5 rounded-full">Ward: {wardFilter} <button onClick={() => setWardFilter("")} className="ml-1 font-bold">×</button></span>}
          {hasActiveFilters && <button onClick={clearFilters} className="text-sm text-red-600 hover:underline sm:ml-auto w-full sm:w-auto text-left sm:text-right">Clear filters</button>}
        </div>
      </div>

      {/* Desktop: table */}
      <div className="hidden md:block bg-white rounded-xl shadow border overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-100">
            <tr>
              <th className="text-left p-4">Complaint No</th>
              <th className="text-left p-4">Citizen</th>
              <th className="text-left p-4">Ward</th>
              <th className="text-left p-4">Status</th>
              <th className="text-left p-4">Assign</th>
              <th className="text-left p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredComplaints.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-gray-500">No complaints match these filters.</td></tr>
            ) : (
              filteredComplaints.map((complaint) => (
                <tr key={complaint.id} className="border-t hover:bg-slate-50 cursor-pointer" onClick={() => openComplaint(complaint.id)}>
                  <td className="p-4 font-mono">{complaint.complaint_number}</td>
                  <td className="p-4">{complaint.citizen_name}</td>
                  <td className="p-4">Ward {complaint.ward_number}</td>
                  <td className="p-4"><StatusBadge status={complaint.status} /></td>
                  <td className="p-4" onClick={(e) => e.stopPropagation()}>
                    <AssignControl complaint={complaint} />
                  </td>
                  <td className="p-4" onClick={(e) => e.stopPropagation()}>
                    <ActionIcons complaint={complaint} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile: stacked cards */}
      <div className="md:hidden space-y-3">
        {filteredComplaints.length === 0 ? (
          <div className="bg-white rounded-xl shadow border p-8 text-center text-gray-500">No complaints match these filters.</div>
        ) : (
          filteredComplaints.map((complaint) => (
            <div key={complaint.id} onClick={() => openComplaint(complaint.id)} className="bg-white rounded-xl shadow border p-4 cursor-pointer active:bg-slate-50">
              <div className="flex justify-between items-start gap-2 mb-2">
                <span className="font-mono font-medium text-slate-800">{complaint.complaint_number}</span>
                <StatusBadge status={complaint.status} />
              </div>
              <p className="text-sm text-slate-700 font-medium">{complaint.citizen_name}</p>
              <p className="text-sm text-slate-500 truncate">{complaint.area}</p>
              <div className="mt-3 pt-3 border-t flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                <AssignControl complaint={complaint} />
                <ActionIcons complaint={complaint} />
              </div>
            </div>
          ))
        )}
      </div>

      <Modal isOpen={showNewComplaintModal} onClose={() => setShowNewComplaintModal(false)} title="Register Complaint">
        <ComplaintForm mode="admin" onSuccess={() => { setShowNewComplaintModal(false); refreshAll(); }} />
      </Modal>

      <Modal isOpen={!!editingComplaint} onClose={() => setEditingComplaint(null)} title={editingComplaint ? `Edit ${editingComplaint.complaint_number}` : "Edit Complaint"}>
        {editingComplaint && (
          <EditComplaintForm
            complaint={editingComplaint}
            onSuccess={() => { setEditingComplaint(null); refreshAll(); }}
          />
        )}
      </Modal>

      <Modal isOpen={!!deletingComplaint} onClose={() => setDeletingComplaint(null)} title="Delete Complaint">
        {deletingComplaint && (
          <div className="space-y-5">
            <p className="text-slate-700">
              Permanently delete complaint <span className="font-mono font-medium">{deletingComplaint.complaint_number}</span>
              {" "}({deletingComplaint.citizen_name})? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeletingComplaint(null)}
                disabled={deleting}
                className="flex-1 border rounded-lg py-3 text-base font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white rounded-lg py-3 text-base font-medium"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Complaints;
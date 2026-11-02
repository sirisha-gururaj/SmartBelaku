import api from "../../../services/api";

export interface AssignedComplaint {
  id: string;
  complaint_number: string;
  citizen_name: string;
  contact_number: string;
  area: string;
  landmark: string;
  ward_number: number;
  fault_category: string;
  description: string | null;
  priority: string;
  status: string;
  repair_activities: string[] | null;
  repair_notes: string | null;
  remarks: string | null;
  repair_photo_urls: string[] | null;
  repair_latitude: string | null;
  repair_longitude: string | null;
  assigned_at: string;
  work_started_at: string | null;
  completed_at: string | null;
}

export const getAssignedComplaints = async (): Promise<AssignedComplaint[]> => {
  const res = await api.get("/complaints/mine/assigned");
  return res.data;
};

export interface CrewMember {
  name: string;
  phone: string;
}

export interface CrewLog {
  id: string;
  log_date: string;
  crew_members: CrewMember[];
}

export const getTodayCrewLog = async (): Promise<CrewLog | null> => {
  const res = await api.get("/mslvl/crew-log/today");
  return res.data;
};

export const submitCrewLog = async (crewMembers: CrewMember[]): Promise<CrewLog> => {
  const res = await api.post("/mslvl/crew-log", { crew_members: crewMembers });
  return res.data;
};

export const startWork = async (complaintId: string) => {
  const res = await api.patch(`/mslvl/${complaintId}/start`);
  return res.data;
};

export interface MarkCompletedInput {
  repair_activities: string[];
  repair_notes?: string;
  remarks?: string;
  repair_latitude?: string;
  repair_longitude?: string;
}

export const markCompleted = async (complaintId: string, input: MarkCompletedInput, photos: File[] = []) => {
  const fd = new FormData();
  fd.append("repair_activities", JSON.stringify(input.repair_activities));
  fd.append("repair_notes", input.repair_notes ?? "");
  fd.append("remarks", input.remarks ?? "");
  fd.append("repair_latitude", input.repair_latitude ?? "");
  fd.append("repair_longitude", input.repair_longitude ?? "");
  photos.forEach((file) => fd.append("photos", file));

  const res = await api.patch(`/mslvl/${complaintId}/complete`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};
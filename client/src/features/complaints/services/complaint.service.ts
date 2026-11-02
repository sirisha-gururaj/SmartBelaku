import api from "../../../services/api";

export const getComplaints = async () => {
  const response = await api.get("/complaints");
  return response.data;
};

export const createComplaint = async (data: any) => {
  const response = await api.post("/complaints", data);
  return response.data;
};

export const trackComplaint = async (complaintNumber: string) => {
  const res = await api.get(`/complaints/track/${complaintNumber}`);
  return res.data;
};

export const assignComplaint = async (complaintId: string, mslvlId: string) => {
  const res = await api.patch(`/complaints/${complaintId}/assign`, { mslvl_id: mslvlId });
  return res.data;
};

export const getComplaintById = async (id: string) => {
  const res = await api.get(`/complaints/${id}`);
  return res.data;
};

export const verifyAndClose = async (complaintId: string) => {
  const res = await api.patch(`/mslvl/${complaintId}/verify-close`);
  return res.data;
};

export const updateComplaint = async (id: string, data: any) => {
  const res = await api.patch(`/complaints/${id}`, data);
  return res.data;
};

export const deleteComplaint = async (id: string) => {
  await api.delete(`/complaints/${id}`);
};
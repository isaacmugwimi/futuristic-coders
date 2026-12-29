import api from "@/src/utils/api/axiosInstance";
import { API_PATHS } from "@/src/utils/api/apiPaths";

export const getAnalytics = async (params = {}) => {
  const { data } = await api.get(API_PATHS.ANALYTICS.GET_DASHBOARD, { params });
  return data;
};

export const getProgression = async (params) => {
  const { data } = await api.get(API_PATHS.ANALYTICS.GET_PROGRESSION, {
    params,
  });
  return data;
};


export const getProgramStudents = async (programId) => {
  const { data } = await api.get(
    API_PATHS.STUDENTS.ENROLLMENTS.GET_BY_PROGRAM(programId),
  );
  return data;
};

export const getOutstandingFees = async () => {
  const { data } = await api.get(API_PATHS.ANALYTICS.GET_OUTSTANDING_FEES);
  return data;
};
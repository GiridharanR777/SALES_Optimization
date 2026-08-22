import { api, asList, setSessionId } from "./apiClient";

export async function uploadDatasets(hcpFile, repFile) {
  if (!hcpFile || !repFile) {
    throw { detail: "Both the HCP dataset and the sales representative dataset are required." };
  }

  const formData = new FormData();
  formData.append("hcp_file", hcpFile);
  formData.append("rep_file", repFile);

  const data = await api("/api/upload", {
    method: "POST",
    formData,
    attachSession: false,
    timeoutMs: 120000,
  });

  if (data?.session_id) {
    setSessionId(data.session_id);
  }

  return {
    session_id: data?.session_id,
    upload_id: data?.upload_id,
    user_email: data?.user_email,
    hcp_count: data?.hcp_count ?? data?.hcpCount ?? 0,
    rep_count: data?.rep_count ?? data?.repCount ?? 0,
    cities: asList(data?.cities ?? data, ["cities", "city_list"]),
    hcpFileName: hcpFile.name,
    hcp_filename: data?.hcp_filename || hcpFile.name,
    hcpFileSize: hcpFile.size,
    repFileName: repFile.name,
    rep_filename: data?.rep_filename || repFile.name,
    repFileSize: repFile.size,
    raw: data,
  };
}

export async function getRegions(city, sessionId) {
  const data = await api("/api/regions", {
    query: {
      city,
      ...(sessionId ? { session_id: sessionId } : {}),
    },
  });

  return asList(data, ["regions", "region_list", "data"]);
}

export async function getPriorityOptions() {
  const data = await api("/api/priority-options", { attachSession: false });
  return asList(data, ["options", "priority_options", "priorities", "data"]);
}

export async function getCapacityModes() {
  const data = await api("/api/capacity-modes", { attachSession: false });
  return asList(data, ["options", "capacity_modes", "modes", "data"]);
}

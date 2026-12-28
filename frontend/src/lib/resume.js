import { supabase } from "../supabaseClient";

/**
 * Opens a signed, 60-second link in a new tab. The tab is opened first (while
 * the click is still "fresh") so popup blockers allow it, then pointed at the link.
 */
const openSigned = async (getUrl) => {
  const win = window.open("", "_blank");
  try {
    const url = await getUrl();
    if (!url) throw new Error("No link");
    if (win) {
      win.opener = null;
      win.location.href = url;
    } else {
      window.location.href = url;
    }
  } catch {
    if (win) win.close();
    alert("Could not open the resume. Please try again.");
  }
};

/** Applicant opening their own saved resume (the bucket is private). */
export const openOwnResume = (path) =>
  openSigned(async () => {
    const { data, error } = await supabase.storage.from("resumes").createSignedUrl(path, 60);
    if (error) throw error;
    return data.signedUrl;
  });

/** Admin opening an applicant's resume through the backend. */
export const openApplicationResume = (applicationId, getAuthHeaders) =>
  openSigned(async () => {
    const res = await fetch(`/api/applications/${applicationId}/resume`, {
      headers: await getAuthHeaders(),
    });
    if (!res.ok) throw new Error("Resume unavailable");
    return (await res.json()).url;
  });

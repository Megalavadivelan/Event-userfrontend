export const USER_API_BASE_URL = (
  import.meta.env.VITE_USER_API_URL ||
  "https://event-userbackend.vercel.app"
).replace(/\/+$/, "");
const API_URL = `${USER_API_BASE_URL}/events/getevents`;
const SINGLE_EVENT_API_URL = `${USER_API_BASE_URL}/events/get`;

export const getAllEvents = async ({ signal } = {}) => {
  const response = await fetch(API_URL, {
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error("Failed to fetch events");
  }

  return response.json();
};

export const getEventById = async (eventId, { signal } = {}) => {
  const response = await fetch(
    `${SINGLE_EVENT_API_URL}/${encodeURIComponent(eventId)}`,
    {
      cache: "no-store",
      signal,
    }
  );

  const responseData = await response.json();
  if (!response.ok || responseData?.success !== true || !responseData.data) {
    throw new Error(
      responseData?.message || "Failed to fetch event availability."
    );
  }

  return responseData.data;
};

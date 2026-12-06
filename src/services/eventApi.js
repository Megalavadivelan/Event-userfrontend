export const USER_API_BASE_URL = (
  import.meta.env.VITE_USER_API_URL ||
  "https://event-userbackend.vercel.app"
).replace(/\/+$/, "");
const API_URL = `${USER_API_BASE_URL}/events/getevents`;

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

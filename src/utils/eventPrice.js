export const getEventPrice = (event) => {
  if (event?.priceConfigured === false) {
    return null;
  }

  const price = event?.ticketPrice;
  return typeof price === "number" &&
    Number.isFinite(price) &&
    price >= 0
    ? price
    : null;
};

export const formatEventPrice = (event) => {
  const price = getEventPrice(event);
  if (price === null) {
    return "Price Unavailable";
  }
  return price === 0 ? "Free" : `₹${price.toLocaleString("en-IN")}`;
};

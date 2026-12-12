/** The nursery's public details. Change them here; pages and the plant assistant read from this. */
export const BUSINESS = {
  name: "Diary Saha's Happy Leaf Nursery",
  address: "No. 1/2, Tamarai Salai (Karur Bypass Rd), Annamalai Nagar, near Modern Furniture, Woraiyur, Tiruchirappalli, Tamil Nadu 620018",
  phone: "+91 99428 72777",
  hours: "Monday – Sunday, 9:00 AM – 8:00 PM",
  instagram: "@diarysahashappyleaf",
  instagramUrl: "https://www.instagram.com/diarysahashappyleaf/",
  // The nursery's Google Maps listing.
  lat: 10.832681,
  lng: 78.686505,
};

export const phoneLink = `tel:${BUSINESS.phone.replace(/\s/g, "")}`;

export const whatsappLink = (message = `Hello ${BUSINESS.name}, I have a question.`) =>
  `https://wa.me/${BUSINESS.phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

export const directionsLink = `https://www.google.com/maps/dir/?api=1&destination=${BUSINESS.lat},${BUSINESS.lng}`;

import d1 from "../assets/1.png";
import d2 from "../assets/2.jpg";
import d3 from "../assets/3.jpg";
import d4 from "../assets/4.png";
import d5 from "../assets/5.jpg";
import d6 from "../assets/6.png";
import d7 from "../assets/7.png";
import d8 from "../assets/8.jpg";

const DOCTOR_IMAGES = {
  1: d1,
  2: d2,
  3: d3,
  4: d4,
  5: d5,
  6: d6,
  7: d7,
  8: d8,
};

const DEGREE_SHORT_VI = {
  BS: "BS.",
  CKI: "CKI.",
  CKII: "CKII.",
  MS: "ThS.",
  PHD: "TS.",
  ASSOC_PROF: "PGS.",
  PROF: "GS.",
};

export const getDoctorAvatarById = (doctorId) => {
  // doctorId có thể là string -> cast sang number
  const id = Number(doctorId);
  return DOCTOR_IMAGES[id] || d1; // fallback ảnh 1
};

export const formatDoctorNameWithDegree = (doctor) => {
  const fullName = doctor?.user?.fullName || doctor?.fullName || "-";
  const prefix = DEGREE_SHORT_VI[doctor?.degree];
  return prefix ? `${prefix} ${fullName}` : fullName;
};

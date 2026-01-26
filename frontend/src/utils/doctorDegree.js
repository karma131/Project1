export const DOCTOR_DEGREE_LABEL_VI = {
  BS: "Bác sĩ",
  CKI: "Chuyên khoa I",
  CKII: "Chuyên khoa II",
  MS: "Thạc sĩ",
  PHD: "Tiến sĩ",
  ASSOC_PROF: "Phó giáo sư",
  PROF: "Giáo sư",
};

// options cho Select/Dropdown
export const DOCTOR_DEGREE_OPTIONS = Object.entries(DOCTOR_DEGREE_LABEL_VI).map(
  ([value, label]) => ({ value, label })
);

// helper
export const getDoctorDegreeLabel = (degree) =>
  DOCTOR_DEGREE_LABEL_VI[degree] || "";

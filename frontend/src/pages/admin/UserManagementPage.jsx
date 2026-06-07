import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiFilter,
  FiMoreHorizontal,
  FiPlus,
  FiSearch,
  FiX,
} from "react-icons/fi";
import {
  createStaff,
  fetchDoctors,
  fetchPatients,
  fetchStaff,
  updateStaff,
} from "../../services/adminApi";

const DEGREE_SHORT_VI = {
  BS: "BS.",
  CKI: "CKI.",
  CKII: "CKII.",
  MS: "ThS.",
  PHD: "TS.",
  ASSOC_PROF: "PGS.",
  PROF: "GS.",
};

const TABS = [
  { key: "doctors", label: "Bác sĩ" },
  { key: "patients", label: "Bệnh nhân" },
  { key: "staff", label: "Nhân viên" },
];

const SPECIALTY_ACCENTS = [
  "from-sky-100 to-blue-50 text-sky-600",
  "from-teal-100 to-cyan-50 text-teal-600",
  "from-violet-100 to-fuchsia-50 text-violet-600",
  "from-amber-100 to-orange-50 text-orange-600",
  "from-rose-100 to-pink-50 text-rose-600",
];

function formatDoctorName(d) {
  const fullName = d?.fullName || "-";
  const prefix = DEGREE_SHORT_VI[d?.degree];
  return prefix ? `${prefix} ${fullName}` : fullName;
}

function getInitials(name) {
  return (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function getAvatarUrl(item) {
  return item?.avatarUrl || item?.avatar || item?.user?.avatarUrl || item?.user?.avatar || "";
}

function UserAvatar({ item, name, accent = "from-sky-100 to-cyan-50 text-cyan-700" }) {
  const avatarUrl = getAvatarUrl(item);

  return (
    <div
      className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br text-sm font-bold ${accent}`}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name || "Avatar"}
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        getInitials(name)
      )}
    </div>
  );
}

function getSpecialtyAccent(value) {
  if (!value) return SPECIALTY_ACCENTS[0];
  const total = Array.from(value).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return SPECIALTY_ACCENTS[total % SPECIALTY_ACCENTS.length];
}

function getStatusLabel(status) {
  return status === "ACTIVE" ? "Đang hoạt động" : "Tạm khóa";
}

export default function UserManagementPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab = TABS.some((tab) => tab.key === tabParam) ? tabParam : "doctors";

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState("Tất cả khoa");
  const [pageSize, setPageSize] = useState(8);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const [doctorData, setDoctorData] = useState([]);
  const [patientData, setPatientData] = useState([]);
  const [staffData, setStaffData] = useState([]);

  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [staffSubmitting, setStaffSubmitting] = useState(false);
  const [staffForm, setStaffForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    role: "STAFF",
  });

  const handleChangeTab = (tab) => {
    setSearchParams({ tab });
  };

  useEffect(() => {
    if (activeTab !== "doctors") return;

    (async () => {
      setLoading(true);
      try {
        const res = await fetchDoctors();
        setDoctorData(res.data.data || []);
      } catch (err) {
        console.error("fetchDoctors error:", err);
        setDoctorData([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== "patients") return;

    (async () => {
      setLoading(true);
      try {
        const res = await fetchPatients();
        setPatientData(res.data.data || []);
      } catch (err) {
        console.error("fetchPatients error:", err);
        setPatientData([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [activeTab]);

  const loadStaff = async () => {
    setLoading(true);
    try {
      const res = await fetchStaff();
      setStaffData(res.data.data || []);
    } catch (err) {
      console.error("fetchStaff error:", err);
      setStaffData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== "staff") return;
    loadStaff();
  }, [activeTab]);

  const specialties = useMemo(() => {
    const set = new Set();
    doctorData.forEach((doctor) => {
      if (doctor.specialty) set.add(doctor.specialty);
    });
    return ["Tất cả khoa", ...Array.from(set)];
  }, [doctorData]);

  const filteredDoctors = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return doctorData
      .filter((doctor) => {
        const name = doctor.fullName?.toLowerCase() || "";
        const email = doctor.email?.toLowerCase() || "";
        const phone = doctor.phone?.toLowerCase() || "";
        const specialty = doctor.specialty || "";

        const matchSearch =
          !term || name.includes(term) || email.includes(term) || phone.includes(term);
        const matchSpecialty =
          selectedSpecialty === "Tất cả khoa" || specialty === selectedSpecialty;

        return matchSearch && matchSpecialty;
      })
      .sort((a, b) => (a.fullName || "").localeCompare(b.fullName || ""));
  }, [doctorData, searchTerm, selectedSpecialty]);

  const filteredPatients = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return patientData
      .filter((patient) => {
        const name = patient.fullName?.toLowerCase() || "";
        const email = patient.email?.toLowerCase() || "";
        const phone = patient.phone?.toLowerCase() || "";
        return !term || name.includes(term) || email.includes(term) || phone.includes(term);
      })
      .sort((a, b) => (a.fullName || "").localeCompare(b.fullName || ""));
  }, [patientData, searchTerm]);

  const filteredStaff = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return staffData
      .filter((staff) => {
        const name = staff.fullName?.toLowerCase() || "";
        const email = staff.email?.toLowerCase() || "";
        const phone = staff.phone?.toLowerCase() || "";
        const role = staff.role?.toLowerCase() || "";
        return !term || name.includes(term) || email.includes(term) || phone.includes(term) || role.includes(term);
      })
      .sort((a, b) => (a.fullName || "").localeCompare(b.fullName || ""));
  }, [staffData, searchTerm]);

  const currentData =
    activeTab === "doctors"
      ? filteredDoctors
      : activeTab === "patients"
        ? filteredPatients
        : filteredStaff;

  const totalItems = currentData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return currentData.slice(start, start + pageSize);
  }, [currentData, currentPage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchTerm, selectedSpecialty, pageSize]);

  const openStaffModal = () => {
    setStaffForm({
      fullName: "",
      email: "",
      password: "",
      phone: "",
      role: "STAFF",
    });
    setStaffModalOpen(true);
  };

  const submitStaff = async () => {
    if (!staffForm.fullName.trim() || !staffForm.email.trim() || !staffForm.password.trim()) return;

    try {
      setStaffSubmitting(true);
      await createStaff({
        fullName: staffForm.fullName.trim(),
        email: staffForm.email.trim(),
        password: staffForm.password,
        phone: staffForm.phone.trim() || null,
        role: staffForm.role,
      });
      setStaffModalOpen(false);
      await loadStaff();
    } catch (err) {
      alert(err?.response?.data?.message || "Không tạo được nhân viên");
    } finally {
      setStaffSubmitting(false);
    }
  };

  const toggleStaffStatus = async (staff) => {
    const nextStatus = staff.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    try {
      await updateStaff(staff.id, { status: nextStatus });
      await loadStaff();
    } catch (err) {
      alert(err?.response?.data?.message || "Không cập nhật được nhân viên");
    }
  };

  const handleAdd = () => {
    if (activeTab === "doctors") {
      navigate("/admin/doctors/new");
      return;
    }
    if (activeTab === "patients") {
      navigate("/admin/patient/new");
      return;
    }
    openStaffModal();
  };

  const addLabel =
    activeTab === "doctors"
      ? "Thêm bác sĩ"
      : activeTab === "patients"
        ? "Thêm bệnh nhân"
        : "Thêm nhân viên";

  const searchPlaceholder =
    activeTab === "doctors"
      ? "Tìm theo tên, email, SĐT bác sĩ..."
      : activeTab === "patients"
        ? "Tìm theo tên, email, SĐT bệnh nhân..."
        : "Tìm theo tên, email, SĐT, vai trò nhân viên...";

  const totalLabel =
    activeTab === "doctors"
      ? "bác sĩ"
      : activeTab === "patients"
        ? "bệnh nhân"
        : "nhân viên";

  const showingFrom = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const showingTo = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="mx-auto max-w-6xl">
      <section className="mb-6">
        <div>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">
              Quản lý người dùng
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Quản lý hồ sơ bác sĩ, bệnh nhân và nhân viên trong hệ thống.
            </p>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-[34px] border border-white/80 bg-white/88 shadow-[0_24px_60px_rgba(32,74,126,0.10)] backdrop-blur">
        <div className="flex flex-col gap-4 border-b border-slate-200/80 px-5 py-5 md:px-8">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap gap-8 text-sm font-bold text-slate-400">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => handleChangeTab(tab.key)}
                  className={`relative pb-4 transition ${
                    activeTab === tab.key ? "text-cyan-600" : "hover:text-slate-700"
                  }`}
                >
                  {tab.label}
                  {activeTab === tab.key && (
                    <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-cyan-500" />
                  )}
                </button>
              ))}
            </div>

            <button
              onClick={handleAdd}
              className="inline-flex items-center justify-center gap-2 self-start rounded-2xl bg-gradient-to-r from-cyan-600 to-teal-400 px-5 py-3 text-sm font-bold text-white shadow-[0_16px_30px_rgba(45,212,191,0.32)] transition hover:-translate-y-0.5"
            >
              <FiPlus size={18} />
              <span>{addLabel}</span>
            </button>
          </div>

          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <div className="relative flex-1">
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-4 text-sm text-slate-700 shadow-inner shadow-slate-100/60 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100"
                placeholder={searchPlaceholder}
              />
            </div>

            {activeTab === "doctors" && (
              <div className="relative xl:w-[270px]">
                <FiFilter className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <FiChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={selectedSpecialty}
                  onChange={(event) => setSelectedSpecialty(event.target.value)}
                  className="h-14 w-full appearance-none rounded-2xl border border-slate-200 bg-white pl-12 pr-10 text-sm font-semibold text-slate-700 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100"
                >
                  {specialties.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-5 md:px-8 md:pb-7">
          <div className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-[linear-gradient(180deg,#f4fdff_0%,#edf7fb_100%)] text-left text-slate-500">
                  {activeTab === "doctors" && (
                    <tr className="[&>th]:px-5 [&>th]:py-4 [&>th]:font-bold">
                      <th className="w-[8%]">Mã</th>
                      <th className="w-[30%]">Họ tên</th>
                      <th className="w-[20%]">Khoa</th>
                      <th className="w-[20%]">Bệnh nhân đang theo dõi</th>
                      <th className="w-[14%]">Trạng thái</th>
                      <th className="w-[8%] text-center">Thao tác</th>
                    </tr>
                  )}
                  {activeTab === "patients" && (
                    <tr className="[&>th]:px-5 [&>th]:py-4 [&>th]:font-bold">
                      <th className="w-[8%]">Mã</th>
                      <th className="w-[28%]">Họ tên</th>
                      <th className="w-[18%]">SĐT</th>
                      <th className="w-[28%]">Email</th>
                      <th className="w-[10%]">Trạng thái</th>
                      <th className="w-[8%] text-center">Thao tác</th>
                    </tr>
                  )}
                  {activeTab === "staff" && (
                    <tr className="[&>th]:px-5 [&>th]:py-4 [&>th]:font-bold">
                      <th className="w-[8%]">Mã</th>
                      <th className="w-[24%]">Họ tên</th>
                      <th className="w-[24%]">Email</th>
                      <th className="w-[16%]">SĐT</th>
                      <th className="w-[14%]">Vai trò</th>
                      <th className="w-[14%]">Trạng thái</th>
                    </tr>
                  )}
                </thead>

                <tbody className="divide-y divide-slate-100/90">
                  {loading && (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                        Đang tải dữ liệu...
                      </td>
                    </tr>
                  )}

                  {!loading && pageItems.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                        Không có dữ liệu.
                      </td>
                    </tr>
                  )}

                  {activeTab === "doctors" &&
                    !loading &&
                    pageItems.map((doctor) => (
                      <tr
                        key={doctor.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => navigate(`/admin/doctors/${doctor.id}`)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            navigate(`/admin/doctors/${doctor.id}`);
                          }
                        }}
                        className="transition hover:bg-[#f8fdff]"
                      >
                        <td className="px-5 py-4 font-bold text-slate-700">{doctor.id}</td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-4">
                            <UserAvatar item={doctor} name={doctor.fullName} />
                            <div className="font-semibold text-slate-800">{formatDoctorName(doctor)}</div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div
                            className={`inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r px-3 py-2 font-semibold shadow-sm ring-1 ring-inset ring-white/70 ${getSpecialtyAccent(doctor.specialty)}`}
                          >
                            <span className="inline-block h-2.5 w-2.5 rounded-full bg-current opacity-75" />
                            <span>{doctor.specialty || "-"}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-700">
                          {doctor.patientCount ?? 0}
                        </td>
                        <td className="px-5 py-4">
                          <StatusPill active />
                        </td>
                        <td className="px-5 py-4 text-center">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              navigate(`/admin/doctors/${doctor.id}`);
                            }}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 text-slate-500 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-600"
                          >
                            <FiMoreHorizontal size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}

                  {activeTab === "patients" &&
                    !loading &&
                    pageItems.map((patient) => (
                      <tr
                        key={patient.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => navigate(`/admin/patients/${patient.id}`)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            navigate(`/admin/patients/${patient.id}`);
                          }
                        }}
                        className="transition hover:bg-[#f8fdff]"
                      >
                        <td className="px-5 py-4 font-bold text-slate-700">{patient.id}</td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-4">
                            <UserAvatar
                              item={patient}
                              name={patient.fullName}
                              accent="from-emerald-100 to-teal-50 text-emerald-700"
                            />
                            <div className="font-semibold text-slate-800">{patient.fullName}</div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-slate-600">{patient.phone || "-"}</td>
                        <td className="px-5 py-4 text-slate-600">{patient.email || "-"}</td>
                        <td className="px-5 py-4">
                          <StatusPill active />
                        </td>
                        <td className="px-5 py-4 text-center">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              navigate(`/admin/patients/${patient.id}`);
                            }}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 text-slate-500 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-600"
                          >
                            <FiMoreHorizontal size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}

                  {activeTab === "staff" &&
                    !loading &&
                    pageItems.map((staff) => (
                      <tr key={staff.id} className="transition hover:bg-[#f8fdff]">
                        <td className="px-5 py-4 font-bold text-slate-700">{staff.id}</td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-4">
                            <UserAvatar
                              item={staff}
                              name={staff.fullName}
                              accent="from-violet-100 to-fuchsia-50 text-violet-700"
                            />
                            <div className="font-semibold text-slate-800">{staff.fullName}</div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-slate-600">{staff.email || "-"}</td>
                        <td className="px-5 py-4 text-slate-600">{staff.phone || "-"}</td>
                        <td className="px-5 py-4">
                          <span className="inline-flex rounded-2xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600">
                            {staff.role === "ACCOUNTANT" ? "Kế toán" : "Nhân viên y tế"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <button
                            onClick={() => toggleStaffStatus(staff)}
                            className="rounded-full"
                          >
                            <StatusPill active={staff.status === "ACTIVE"} label={getStatusLabel(staff.status)} />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-sm text-slate-500">
              Hiển thị {showingFrom} - {showingTo} trong tổng số {totalItems} {totalLabel}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <span>Hiển thị</span>
                <select
                  value={pageSize}
                  onChange={(event) => setPageSize(Number(event.target.value))}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-cyan-400"
                >
                  {[8, 10, 20].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={currentPage === 1}
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:border-cyan-200 hover:text-cyan-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FiChevronLeft size={18} />
                </button>

                <div className="flex h-11 min-w-[44px] items-center justify-center rounded-2xl bg-gradient-to-r from-cyan-600 to-teal-400 px-4 text-sm font-bold text-white shadow-[0_16px_30px_rgba(45,212,191,0.26)]">
                  {currentPage}
                </div>

                <button
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  disabled={currentPage === totalPages}
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:border-cyan-200 hover:text-cyan-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FiChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {staffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/30 backdrop-blur-sm" onClick={() => setStaffModalOpen(false)} />
          <div className="relative w-full max-w-xl overflow-hidden rounded-[30px] bg-white shadow-[0_30px_80px_rgba(15,23,42,0.25)]">
            <div className="border-b border-slate-200 bg-[linear-gradient(180deg,#f4fdff_0%,#f8fbff_100%)] p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xl font-black text-[#143b66]">Thêm nhân viên</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Tạo tài khoản cho nhân viên y tế hoặc kế toán.
                  </p>
                </div>
                <button
                  onClick={() => setStaffModalOpen(false)}
                  className="rounded-2xl border border-slate-200 p-3 text-slate-500 transition hover:bg-slate-50"
                >
                  <FiX size={18} />
                </button>
              </div>
            </div>

            <div className="space-y-4 p-5">
              <StaffField label="Họ và tên">
                <input
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100"
                  value={staffForm.fullName}
                  onChange={(event) =>
                    setStaffForm((prev) => ({ ...prev, fullName: event.target.value }))
                  }
                />
              </StaffField>
              <StaffField label="Email">
                <input
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100"
                  value={staffForm.email}
                  onChange={(event) =>
                    setStaffForm((prev) => ({ ...prev, email: event.target.value }))
                  }
                  type="email"
                />
              </StaffField>
              <StaffField label="Mật khẩu">
                <input
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100"
                  value={staffForm.password}
                  onChange={(event) =>
                    setStaffForm((prev) => ({ ...prev, password: event.target.value }))
                  }
                  type="password"
                />
              </StaffField>
              <StaffField label="Số điện thoại">
                <input
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100"
                  value={staffForm.phone}
                  onChange={(event) =>
                    setStaffForm((prev) => ({ ...prev, phone: event.target.value }))
                  }
                />
              </StaffField>
              <StaffField label="Vai trò">
                <select
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100"
                  value={staffForm.role}
                  onChange={(event) =>
                    setStaffForm((prev) => ({ ...prev, role: event.target.value }))
                  }
                >
                  <option value="STAFF">Nhân viên y tế</option>
                  <option value="ACCOUNTANT">Kế toán</option>
                </select>
              </StaffField>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setStaffModalOpen(false)}
                  className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  onClick={submitStaff}
                  disabled={
                    staffSubmitting ||
                    !staffForm.fullName.trim() ||
                    !staffForm.email.trim() ||
                    !staffForm.password.trim()
                  }
                  className="rounded-2xl bg-gradient-to-r from-cyan-600 to-teal-400 px-5 py-3 text-sm font-bold text-white shadow-[0_16px_30px_rgba(45,212,191,0.24)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {staffSubmitting ? "Đang lưu..." : "Lưu"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusPill({ active, label }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ${
        active ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />
      <span>{label || (active ? "Đang hoạt động" : "Tạm khóa")}</span>
    </span>
  );
}

function StaffField({ label, children }) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-bold text-slate-600">{label}</span>
      {children}
    </label>
  );
}

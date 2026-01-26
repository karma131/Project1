// src/pages/admin/UserManagementPage.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  FiSearch,
  FiPlus,
  FiChevronLeft,
  FiChevronRight,
} from "react-icons/fi";
import { fetchDoctors, fetchPatients } from "../../services/adminApi";

const DEGREE_SHORT_VI = {
  BS: "BS.",
  CKI: "CKI.",
  CKII: "CKII.",
  MS: "ThS.",
  PHD: "TS.",
  ASSOC_PROF: "PGS.",
  PROF: "GS.",
};
const formatDoctorName = (d) => {
  const fullName = d?.fullName || "-";
  const prefix = DEGREE_SHORT_VI[d?.degree];
  return prefix ? `${prefix} ${fullName}` : fullName;
};

export default function UserManagementPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") === "patients"
      ? "patients"
      : "doctors";

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState("Tất cả khoa");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [doctorData, setDoctorData] = useState([]);
  const [patientData, setPatientData] = useState([]);
  const [loading, setLoading] = useState(false);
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

  const specialties = useMemo(() => {
    const set = new Set();
    doctorData.forEach((d) => {
      if (d.specialty) set.add(d.specialty);
    });
    return ["Tất cả khoa", ...Array.from(set)];
  }, [doctorData]);

  const filteredDoctors = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return doctorData
      .filter((d) => {
        const name = d.fullName?.toLowerCase() || "";
        const email = d.email?.toLowerCase() || "";
        const phone = d.phone?.toLowerCase() || "";
        const spec = d.specialty || "";

        const matchSearch =
          !term ||
          name.includes(term) ||
          email.includes(term) ||
          phone.includes(term);

        const matchSpec =
          selectedSpecialty === "Tất cả khoa" ||
          spec === selectedSpecialty;

        return matchSearch && matchSpec;
      })
      .sort((a, b) =>
        (a.fullName || "").localeCompare(b.fullName || "")
      );
  }, [doctorData, searchTerm, selectedSpecialty]);

  const filteredPatients = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return patientData
      .filter((p) => {
        const name = p.fullName?.toLowerCase() || "";
        const email = p.email?.toLowerCase() || "";
        const phone = p.phone?.toLowerCase() || "";

        return (
          !term ||
          name.includes(term) ||
          email.includes(term) ||
          phone.includes(term)
        );
      })
      .sort((a, b) =>
        (a.fullName || "").localeCompare(b.fullName || "")
      );
  }, [patientData, searchTerm]);

  const totalItems =
    activeTab === "doctors"
      ? filteredDoctors.length
      : filteredPatients.length;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const pageItems = useMemo(() => {
    const data =
      activeTab === "doctors" ? filteredDoctors : filteredPatients;
    const start = (currentPage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [activeTab, filteredDoctors, filteredPatients, currentPage, pageSize]);

  // reset page khi đổi tab / filter / search
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchTerm, selectedSpecialty, pageSize]);


  return (
    <div className="max-w-6xl mx-auto">
      {/* Title */}
      <div className="mb-6">
        <h1 className="text-3xl font-semibold text-slate-900">
          Quản lý người dùng
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Quản lý hồ sơ bác sĩ và bệnh nhân trong hệ thống.
        </p>
      </div>

      {/* Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
        {/* Tabs + Add btn */}
        <div className="px-6 pt-4 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex gap-8 text-sm font-medium">
              <button
                onClick={() => handleChangeTab("doctors")}
                className={`pb-3 border-b-2 transition-colors ${
                  activeTab === "doctors"
                    ? "border-sky-500 text-sky-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Bác sĩ
              </button>
              <button
                onClick={() => handleChangeTab("patients")}
                className={`pb-3 border-b-2 transition-colors ${
                  activeTab === "patients"
                    ? "border-sky-500 text-sky-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Bệnh nhân
              </button>
            </div>

            <button 
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                navigate(activeTab === "doctors" ? "/admin/doctors/new" : "/admin/patient/new")
              }}
              className="inline-flex items-center gap-2 rounded-full bg-slate-900 text-white text-sm font-medium px-4 py-2 hover:bg-slate-800">
              <FiPlus size={16} />
              <span>
                {activeTab === "doctors" ? "Thêm bác sĩ" : "Thêm bệnh nhân"}
              </span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="px-6 pt-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
            {/* Search */}
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500"
                placeholder={
                  activeTab === "doctors"
                    ? "Tìm theo tên, email, SĐT bác sĩ..."
                    : "Tìm theo tên, email, SĐT bệnh nhân..."
                }
              />
            </div>

            {/* Specialty filter – only doctors */}
            {activeTab === "doctors" && (
              <select
                value={selectedSpecialty}
                onChange={(e) => setSelectedSpecialty(e.target.value)}
                className="w-full md:w-52 rounded-xl border border-slate-200 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500"
              >
                {specialties.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="px-6 pb-5">
          <div className="border border-slate-200 rounded-2xl overflow-hidden">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-slate-500">
                {activeTab === "doctors" ? (
                  <tr className="[&>th]:py-3 [&>th]:px-4 text-left">
                    <th className="w-[10%]">Mã</th>
                    <th className="w-[30%]">Họ tên</th>
                    <th className="w-[20%]">Khoa</th>
                    <th className="w-[20%]">Bệnh nhân đang theo dõi</th>
                    <th className="w-[20%] text-center">Trạng thái</th>
                  </tr>
                ) : (
                  <tr className="[&>th]:py-3 [&>th]:px-4 text-left">
                    <th className="w-[10%]">Mã</th>
                    <th className="w-[30%]">Họ tên</th>
                    <th className="w-[20%]">SĐT</th>
                    <th className="w-[25%]">Email</th>
                    <th className="w-[15%] text-center">Trạng thái</th>
                  </tr>
                )}
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Đang tải dữ liệu...
                    </td>
                  </tr>
                )}

                {!loading && pageItems.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Không có dữ liệu.
                    </td>
                  </tr>
                )}

                {/* Doctors rows */}
                {activeTab === "doctors" &&
                  !loading &&
                  pageItems.map((d) => (
                    <tr
                      key={d.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/admin/doctors/${d.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " "){
                          navigate(`/admin/doctors/${d.id}`)
                        }
                      }}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="w-[10%] px-4 py-3 font-medium text-slate-800">
                        {d.id}
                      </td>
                      <td className="w-[30%] px-4 py-3">{formatDoctorName(d)}</td>
                      <td className="w-[20%] px-4 py-3">{d.specialty}</td>
                      <td className="w-[20%] px-4 py-3">
                        {d.patientCount ?? 0}
                      </td>
                      <td className="w-[20%] px-4 py-3 text-center">
                        <span className="inline-flex items-center rounded-full bg-sky-50 text-sky-600 text-xs font-medium px-3 py-1">
                          Hoạt động
                        </span>
                      </td>
                    </tr>
                  ))}

                {/* Patients rows */}
                {activeTab === "patients" &&
                  !loading &&
                  pageItems.map((p) => (
                    <tr
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/admin/patients/${p.id}`)}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="w-[10%] px-4 py-3 font-medium text-slate-800">
                        {p.id}
                      </td>
                      <td className="w-[30%] px-4 py-3">{p.fullName}</td>
                        <td className="w-[20%] px-4 py-3">{p.phone}</td>
                        <td className="w-[25%] px-4 py-3">{p.email}</td>
                      <td className="w-[15%] px-4 py-3 text-center">
                        <span className="inline-flex items-center rounded-full bg-emerald-50 text-emerald-600 text-xs font-medium px-3 py-1">
                          Hoạt động
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="mt-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <span>Hiển thị:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="rounded-lg border border-slate-200 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              >
                {[10, 20, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 md:justify-end">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40"
              >
                <FiChevronLeft size={16} />
              </button>

              <span className="px-3">
                {currentPage} / {totalPages}
              </span>

              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40"
              >
                <FiChevronRight size={16} />
              </button>
            </div>
          </div>

          <p className="mt-2 text-xs text-slate-500 text-right">
            Tổng: {totalItems}{" "}
            {activeTab === "doctors" ? "bác sĩ" : "bệnh nhân"}
          </p>
        </div>
      </div>
    </div>
  );
}

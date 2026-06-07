import Home from "./pages/Home";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import AdminDashboard from "./pages/AdminDashboard";
import DoctorCreatePage from "./pages/admin/DoctorCreatePage";
import PatientCreatePage from "./pages/admin/PatientCreatePage";
import ProtectedRoute from "./components/ProtectedRoute";
import ScheduleManagementPage from "./pages/admin/ScheduleManagementPage";
import UserManagementPage from "./pages/admin/UserManagementPage";
import DoctorDetailPage from "./pages/admin/DoctorDetailPage";
import PatientDetailPage from "./pages/admin/PatientDetailPage";
import DoctorLayout from "./layouts/DoctorLayout";
import DoctorDashboard from "./pages/doctor/DoctorDashboard";
import DoctorAppointments from "./pages/doctor/DoctorAppointments";
import DoctorAppointmentDetail from "./pages/doctor/DoctorAppointmentDetail";
import DoctorPatients from "./pages/doctor/DoctorPatients";
import DoctorPatientDetailPage from "./pages/doctor/DoctorPatientDetailPage";
import DoctorMedicalRecords from "./pages/doctor/DoctorMedicalRecords";
import DoctorFeedback from "./pages/doctor/DoctorFeedback";
import DoctorProfile from "./pages/doctor/DoctorProfile";
import PatientLayout from "./layouts/PatientLayout";
import PatientDashboard from "./pages/patient/PatientDashboard";
import PatientProfile from "./pages/patient/PatientProfile";
import PatientAppointments from "./pages/patient/PatientAppointments";
import PatientAppointmentCreate from "./pages/patient/PatientAppointmentCreate";
import PatientDoctors from "./pages/patient/PatientDoctors";
import PatientMedicalRecords from "./pages/patient/PatientMedicalRecords";
import PatientFeedback from "./pages/patient/PatientFeedback";
import PatientDoctorDetail from "./pages/patient/PatientDoctorDetail";
import AdminPaymentsPage from "./pages/admin/AdminPaymentsPage";
import PatientInvoicesPage from "./pages/patient/PatientInvoicesPage";
import AdminServices from "./pages/admin/AdminServices";
import AdminInvoicesPage from "./pages/admin/AdminInvoicesPage";
import AdminReportsDashboard from "./pages/admin/AdminReportsDashboard";
import AuthShell from "./layouts/AuthShell";
import HospitalManagementPage from "./pages/admin/HospitalManagementPage";
import AdmissionsPage from "./pages/admin/AdmissionsPage";
import StaffLayout from "./layouts/StaffLayout";
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route element={<AuthShell />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        {/* Admin */}
        <Route path="/admin/*" element={<ProtectedRoute role="ADMIN"><AdminDashboard /></ProtectedRoute>}>
          <Route index element={<Navigate to="reports" replace />} />
          <Route path="reports" element={<AdminReportsDashboard />} />
          <Route path="users" element={<UserManagementPage />} />
          <Route path="schedules" element={<ScheduleManagementPage />} />
          <Route path="doctors/new" element={<DoctorCreatePage />} />
          <Route path="patient/new" element={<PatientCreatePage />} />
          <Route path="doctors/:id" element={<DoctorDetailPage />} />
          <Route path="patients/:id" element={<PatientDetailPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="services" element={<AdminServices />} />
          <Route path="invoices" element={<AdminInvoicesPage />} />
          <Route path="hospital" element={<HospitalManagementPage />} />
          <Route path="admissions" element={<AdmissionsPage />} />
        </Route>
        {/* Staff */}
        <Route path="/staff/*" element={<ProtectedRoute role="STAFF"><StaffLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="admissions" replace />} />
          <Route path="admissions" element={<AdmissionsPage />} />
          <Route path="beds" element={<HospitalManagementPage />} />
        </Route>
        {/* Doctor */}
        <Route path="/doctor/*" element={<ProtectedRoute role="DOCTOR"><DoctorLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DoctorDashboard />} />
          <Route path="appointments" element={<DoctorAppointments />} />
          <Route path="appointments/:id" element = {<DoctorAppointmentDetail />} />
          <Route path="patients" element={<DoctorPatients />} />
          <Route path="patients/:id" element={<DoctorPatientDetailPage />} />
          <Route path="medical-records" element={<DoctorMedicalRecords />} />
          <Route path="feedback" element={<DoctorFeedback />} />
          <Route path="profile" element={<DoctorProfile />} />
        </Route>
        {/* Patient */}
        <Route path="/patient/*" element={<ProtectedRoute role="PATIENT"><PatientLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<PatientDashboard />} />
          <Route path="appointments" element={<PatientAppointments />} />
          <Route path="appointments/new" element={<PatientAppointmentCreate />} />
          <Route path="doctors" element={<PatientDoctors />} />
          <Route path="doctors/:id" element={<PatientDoctorDetail />} />
          <Route path="medical-records" element={<PatientMedicalRecords />} />
          <Route path="feedback" element={<PatientFeedback />} />
          <Route path="profile" element={<PatientProfile />} />
          <Route path="invoices" element={<PatientInvoicesPage />} />
        </Route>
        {/* fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

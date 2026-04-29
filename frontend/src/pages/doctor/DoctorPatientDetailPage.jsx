import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PatientDetailView from "../../components/patient/PatientDetailView";
import { getDoctorPatientDetail } from "../../services/doctorApi";

export default function DoctorPatientDetailPage() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [loading, setLoading] = useState(true);
    const [patient, setPatient] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let mounted = true;

        async function loadPatient() {
            try {
                setLoading(true);
                setError("");
                const data = await getDoctorPatientDetail(id);
                if (mounted) setPatient(data);
            } catch (err) {
                if (mounted) {
                    setPatient(null);
                    setError(err?.response?.data?.message || err?.message || "Không tải được hồ sơ bệnh nhân.");
                }
            } finally {
                if (mounted) setLoading(false);
            }
        }

        loadPatient();
        return () => {
            mounted = false;
        };
    }, [id]);

    return (
        <PatientDetailView
            mode="doctor"
            patient={patient}
            loading={loading}
            error={error}
            payments={patient?.payments || []}
            defaultTab="overview"
            onBack={() => navigate(-1)}
        />
    );
}

import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PatientDetailView from "../../components/patient/PatientDetailView";
import api from "../../services/api";

export default function PatientDetailPage() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [loading, setLoading] = useState(true);
    const [patient, setPatient] = useState(null);
    const [error, setError] = useState("");
    const [payments, setPayments] = useState([]);
    const [paymentsLoading, setPaymentsLoading] = useState(false);

    useEffect(() => {
        let mounted = true;

        async function loadPatient() {
            try {
                setLoading(true);
                setError("");
                const res = await api.get(`/patients/${id}`);
                if (mounted) setPatient(res?.data?.data || res?.data || null);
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

    useEffect(() => {
        let mounted = true;

        async function loadPayments() {
            try {
                setPaymentsLoading(true);
                const res = await api.get("/billing/admin/payments", {
                    params: { patientProfileId: id },
                });
                const items = res?.data?.items || res?.data?.data?.items || res?.data?.data || [];
                if (mounted) setPayments(Array.isArray(items) ? items : []);
            } catch (err) {
                console.error("fetch patient payments error:", err);
                if (mounted) setPayments([]);
            } finally {
                if (mounted) setPaymentsLoading(false);
            }
        }

        loadPayments();
        return () => {
            mounted = false;
        };
    }, [id]);

    return (
        <PatientDetailView
            mode="admin"
            patient={patient}
            loading={loading}
            error={error}
            payments={payments}
            paymentsLoading={paymentsLoading}
            defaultTab="overview"
            onBack={() => navigate(-1)}
        />
    );
}

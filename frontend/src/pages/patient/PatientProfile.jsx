import React, { useEffect, useState } from "react";
import PatientDetailView from "../../components/patient/PatientDetailView";
import {
    getMyPatientProfile,
    updateMyPatientProfile,
} from "../../services/patientApi";

export default function PatientProfile() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [patient, setPatient] = useState(null);
    const [error, setError] = useState("");

    const loadProfile = async () => {
        try {
            setLoading(true);
            setError("");
            const profile = await getMyPatientProfile();
            setPatient(profile || null);
        } catch (err) {
            setPatient(null);
            setError(err?.response?.data?.message || err?.message || "Không tải được hồ sơ.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let mounted = true;

        async function run() {
            try {
                setLoading(true);
                setError("");
                const profile = await getMyPatientProfile();
                if (mounted) setPatient(profile || null);
            } catch (err) {
                if (mounted) {
                    setPatient(null);
                    setError(err?.response?.data?.message || err?.message || "Không tải được hồ sơ.");
                }
            } finally {
                if (mounted) setLoading(false);
            }
        }

        run();
        return () => {
            mounted = false;
        };
    }, []);

    const handleSave = async (payload) => {
        try {
            setSaving(true);
            setError("");
            await updateMyPatientProfile(payload);
            await loadProfile();
        } catch (err) {
            setError(err?.response?.data?.message || err?.message || "Không cập nhật được hồ sơ.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <PatientDetailView
            mode="patient"
            patient={patient}
            loading={loading}
            error={error}
            canEdit
            saving={saving}
            defaultTab="overview"
            onSave={handleSave}
        />
    );
}

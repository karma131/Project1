import React, { useEffect, useState } from "react";
import PatientDetailView from "../../components/patient/PatientDetailView";
import {
    getMyPatientProfile,
    updateMyPatientProfile,
} from "../../services/patientApi";
import { updateMyAvatar } from "../../services/meApi";

function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

function syncStoredUser(user) {
    const current = JSON.parse(localStorage.getItem("user") || "{}");
    localStorage.setItem("user", JSON.stringify({ ...current, ...user }));
    window.dispatchEvent(new Event("user:updated"));
}

export default function PatientProfile() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [avatarSaving, setAvatarSaving] = useState(false);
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

    const handleAvatarChange = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        try {
            setAvatarSaving(true);
            setError("");
            const avatarDataUrl = await fileToDataUrl(file);
            const updatedUser = await updateMyAvatar(avatarDataUrl);
            syncStoredUser(updatedUser);
            setPatient((prev) => ({
                ...prev,
                user: {
                    ...(prev?.user || {}),
                    avatar: updatedUser.avatar,
                    avatarUrl: updatedUser.avatarUrl || updatedUser.avatar,
                },
            }));
        } catch (err) {
            setError(err?.response?.data?.message || err?.message || "Không cập nhật được avatar.");
        } finally {
            setAvatarSaving(false);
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
            avatarSaving={avatarSaving}
            defaultTab="overview"
            onSave={handleSave}
            onAvatarChange={handleAvatarChange}
        />
    );
}

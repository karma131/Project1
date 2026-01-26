
/**
 * Upload file (bill) lên Cloudinary
 * @param {File} file
 * @returns {Promise<string>} secure_url
 */
export async function uploadBillToCloudinary(file) {
    if (!file) {
        throw new Error("No file provided");
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "evidence_Residence");
    formData.append("folder", "fee_evidence");

    const res = await fetch(
        "https://api.cloudinary.com/v1_1/ddmpj6u9f/image/upload",
        {
            method: "POST",
            body: formData,
        }
    );

    if (!res.ok) {
        const err = await res.text();
        throw new Error("Cloudinary upload failed: " + err);
    }

    const data = await res.json();
    return data.secure_url;
}

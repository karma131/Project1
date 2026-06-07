import { useEffect, useRef, useState } from "react";
import api from "../services/api";

const GOOGLE_SCRIPT_ID = "google-identity-services";
const GOOGLE_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existing = document.getElementById(GOOGLE_SCRIPT_ID);
    if (existing) {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.id = GOOGLE_SCRIPT_ID;
    script.src = GOOGLE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

export default function GoogleAuthButton({
  onAuthenticated,
  onError,
  text = "continue_with",
}) {
  const buttonRef = useRef(null);
  const authenticatedRef = useRef(onAuthenticated);
  const errorRef = useRef(onError);
  const [loading, setLoading] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  authenticatedRef.current = onAuthenticated;
  errorRef.current = onError;

  useEffect(() => {
    if (!clientId || !buttonRef.current) return undefined;
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !buttonRef.current) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async ({ credential }) => {
            try {
              setLoading(true);
              const response = await api.post("/auth/google", { credential });
              authenticatedRef.current(response.data);
            } catch (error) {
              errorRef.current?.(error);
            } finally {
              setLoading(false);
            }
          },
        });

        buttonRef.current.replaceChildren();
        window.google.accounts.id.renderButton(buttonRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text,
          shape: "rectangular",
          width: buttonRef.current.offsetWidth || 360,
          locale: "vi",
        });
      })
      .catch((error) => errorRef.current?.(error));

    return () => {
      cancelled = true;
    };
  }, [clientId, text]);

  if (!clientId) {
    return (
      <p className="text-center text-xs text-amber-600">
        Chưa cấu hình VITE_GOOGLE_CLIENT_ID.
      </p>
    );
  }

  return (
    <div className={loading ? "pointer-events-none opacity-60" : ""}>
      <div ref={buttonRef} className="flex min-h-10 w-full justify-center" />
    </div>
  );
}

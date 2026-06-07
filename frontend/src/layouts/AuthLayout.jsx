// src/layouts/AuthLayout.jsx
import introVideo from "../assets/intro1.mp4";

export default function AuthLayout({
  title,
  subtitle,
  children,

  brandName = "Anna Hospital",
  brandDesc = "Chăm sóc sức khỏe dễ dàng hơn mỗi ngày",
  logoText = "A",
  videoSrc = introVideo,
  overlayClass = "bg-black/20",
}) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Video background */}
      <video
        className="absolute inset-0 h-full w-full object-cover"
        src={videoSrc}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
      />

      {/* Dark overlay */}
      <div className={`absolute inset-0 ${overlayClass}`} />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center">
        <div className="mx-auto w-full max-w-5xl grid gap-10 md:grid-cols-2 px-4">
          {/* Info side */}
          <div className="hidden md:flex flex-col justify-center text-white">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-full bg-sky-500 flex items-center justify-center text-white font-semibold">
                {logoText}
              </div>
              <div>
                <p className="font-semibold text-3xl">{brandName}</p>
                <p className="text-lg text-white">{brandDesc}</p>
              </div>
            </div>

            <h1 className="text-4xl font-bold mb-3">{title}</h1>
            <p className="text-white text-xl leading-relaxed">{subtitle}</p>
          </div>

          {/* Form side */}
          <div className="flex items-center">
            <div className="w-full bg-white/95 backdrop-blur rounded-2xl shadow-lg p-6 md:p-8 border border-white/30">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

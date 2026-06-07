// Home.jsx
import React from "react";
import { useNavigate } from "react-router-dom";
import bannerImg from "../assets/banner.jpg";

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 overflow-x-auto">
      {/* NAVBAR */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-full bg-sky-500 flex items-center justify-center text-white font-semibold">
              A
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-semibold text-lg">Anna Hospital</span>
              <span className="text-xs text-slate-500">
                Hệ thống bệnh viện đa khoa
              </span>
            </div>
          </div>

          {/* Menu */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            <a href="#home" className="text-sky-600">
              Trang chủ
            </a>
            <a href="#booking" className="text-slate-600 hover:text-slate-900">
              Đặt lịch
            </a>
            <a href="#about" className="text-slate-600 hover:text-slate-900">
              Giới thiệu
            </a>
            <a href="#contact" className="text-slate-600 hover:text-slate-900">
              Liên hệ
            </a>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/login")}
              className="hidden md:inline-flex px-4 py-2 text-sm font-medium text-sky-600 border border-sky-200 rounded-full hover:bg-sky-50 transition"
            >
              Đăng nhập
            </button>

            <button
              onClick={() => navigate("/register")}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-500 rounded-full hover:bg-sky-600 transition shadow-sm"
            >
              Đăng ký
            </button>
          </div>
        </div>
      </header>

      {/* MAIN WRAPPER – NGĂN THU NHỎ */}
      <div className="min-w-[1024px] mx-auto">
        {/* MAIN */}
        <main className="max-w-6xl mx-auto px-4 pb-16">
          {/* HERO */}
          <section
            id="home"
            className="mt-4 md:mt-6 grid md:grid-cols-2 gap-10 items-center"
          >
            {/* Left */}
            <div className="order-2 md:order-1">
              <span className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-600 mb-4">
                Tiếp nhận nhanh • Điều phối theo khoa
              </span>

              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-slate-900 leading-tight mb-4">
                Đặt lịch khám tại bệnh viện
                <br />
                <span className="block mt-2 text-sky-500">với đội ngũ chuyên khoa</span>
              </h1>

              <p className="text-slate-600 text-sm md:text-base mb-6 max-w-xl">
                Dễ dàng chọn khoa khám, xem lịch tiếp nhận và đặt lịch với đội ngũ bác sĩ chuyên khoa chỉ trong vài thao tác. Hồ sơ bệnh án, lịch sử khám và thanh toán được quản lý tập trung theo quy trình bệnh viện.
              </p>

              {/* Avatars */}
              <div className="flex items-center gap-3 mb-6">
                <div className="flex -space-x-2">
                  <div className="h-9 w-9 rounded-full border-2 border-white bg-slate-300" />
                  <div className="h-9 w-9 rounded-full border-2 border-white bg-slate-400" />
                  <div className="h-9 w-9 rounded-full border-2 border-white bg-slate-500" />
                </div>
                <p className="text-xs md:text-sm text-slate-500">
                  Hơn{" "}
                  <span className="font-semibold text-slate-700">20.000</span> lượt
                  tiếp nhận và đặt lịch mỗi tháng.
                </p>
              </div>

              {/* CTA */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => {
                    const el = document.getElementById("booking");
                    if (el) el.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-white text-sky-600 font-semibold text-sm shadow-sm hover:bg-slate-50 transition"
                >
                  Đặt lịch ngay →
                </button>

                <button
                  onClick={() => navigate("/doctors")}
                  className="text-sm text-slate-500 hover:text-slate-700 underline underline-offset-4"
                >
                  Xem danh sách bác sĩ
                </button>
              </div>
            </div>

            {/* Right – banner */}
            <div className="order-1 md:order-2 relative">
              {/* <div className="absolute top-5 left-5 rounded-full bg-white/15 border border-white/30 px-3 py-1 text-xs text-white flex items-center gap-2 backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-emerald-300" />
                Đặt lịch online & tại bệnh viện
              </div> */}

              <div className="flex justify-center mt-6 md:mt-8">
                <img
                  src={bannerImg}
                  alt="Banner"
                  className="w-full max-w-md md:max-w-lg object-cover rounded-t-[40px] shadow-md"
                />
              </div>
            </div>
          </section>

          {/* FIND BY SPECIALITY */}
          <section id="booking" className="mt-16">
            <div className="text-center mb-8">
              <h2 className="text-2xl md:text-3xl font-bold text-slate-900">
                Tìm theo khoa khám
              </h2>
              <p className="text-sm md:text-base text-slate-500 mt-2 max-w-2xl mx-auto">
                Chọn khoa khám phù hợp, xem lịch tiếp nhận của bác sĩ và đặt lịch khám tại bệnh viện chỉ trong vài bước.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {[
                "Nội tổng hợp",
                "Nhi khoa",
                "Da liễu",
                "Tim mạch",
                "Tai - Mũi - Họng",
                "Sản phụ khoa",
              ].map((name) => (
                <button
                  key={name}
                  onClick={() => navigate("/booking", { state: { specialtyName: name } })}
                  className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-4 hover:border-sky-400 hover:shadow-sm transition"
                >
                  <div className="h-10 w-10 rounded-full bg-sky-50 flex items-center justify-center text-sky-500 text-lg">
                    🩺
                  </div>
                  <span className="text-xs md:text-sm font-medium text-slate-700 text-center">
                    {name}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* WHY CHOOSE US */}
          <section
            id="about"
            className="mt-16 grid md:grid-cols-2 gap-10 items-start"
          >
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
                Vì sao chọn Anna Hospital?
              </h2>
              <p className="text-sm md:text-base text-slate-600 mb-6">
                Anna Hospital hỗ trợ bệnh nhân đặt lịch khám, điều phối chuyên khoa, quản lý bệnh án và thanh toán trên một nền tảng thống nhất cho quy mô bệnh viện đa khoa.
              </p>
              <ul className="space-y-3 text-sm md:text-base text-slate-700">
                <li>✔ Đặt lịch online 24/7, giảm thời gian chờ tại khu tiếp nhận.</li>
                <li>✔ Đội ngũ bác sĩ chuyên khoa được cập nhật hồ sơ và lịch làm việc rõ ràng.</li>
                <li>✔ Lưu trữ bệnh án, đơn thuốc, dịch vụ cận lâm sàng và lịch sử tái khám.</li>
                <li>✔ AI hỗ trợ gợi ý khoa khám và bác sĩ phù hợp với triệu chứng.</li>
              </ul>
            </div>

            <div className="bg-white rounded-3xl shadow-md p-6 border border-slate-100">
              <h3 className="font-semibold text-slate-900 mb-4">
                Quy trình tiếp nhận trong 3 bước
              </h3>
              <ol className="space-y-4 text-sm md:text-base text-slate-700">
                <li>
                  <span className="font-semibold text-sky-500">Bước 1:</span>{" "}
                  Chọn khoa khám hoặc bác sĩ chuyên khoa phù hợp.
                </li>
                <li>
                  <span className="font-semibold text-sky-500">Bước 2:</span>{" "}
                  Chọn khung giờ tiếp nhận phù hợp.
                </li>
                <li>
                  <span className="font-semibold text-sky-500">Bước 3:</span>{" "}
                  Xác nhận thông tin và nhận mã đặt lịch qua SMS/email.
                </li>
              </ol>
            </div>
          </section>

          {/* CONTACT / FOOTER */}
          <section
            id="contact"
            className="mt-16 bg-white border border-slate-200 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
          >
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-900 mb-2">
                Liên hệ & hỗ trợ
              </h2>
              <p className="text-sm md:text-base text-slate-600">
                Cần hỗ trợ đặt lịch, tiếp nhận viện phí hoặc tư vấn sử dụng hệ thống? Tổng đài bệnh viện luôn sẵn sàng.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button className="px-5 py-2.5 rounded-full border border-sky-200 text-sky-600 text-sm font-medium hover:bg-sky-50 transition">
                Gọi hotline: 1900 0000
              </button>
              <button
                onClick={() => navigate("/support")}
                className="px-5 py-2.5 rounded-full bg-sky-500 text-white text-sm font-semibold hover:bg-sky-600 transition"
              >
                Gửi yêu cầu tư vấn
              </button>
            </div>
          </section>

          <footer className="mt-10 py-6 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} Anna Hospital. Đã đăng ký bản quyền.
          </footer>
        </main>
      </div>
    </div>
  );
}

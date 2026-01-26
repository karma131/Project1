import { useEffect, useRef, useState } from "react";

/**
 * Props:
 * - title?: string
 * - onSend?: async (text) => string | { text: string }  
 */
export default function PatientChatbot({
  title = "Chuyên viên Tư vấn",
  onSend,
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      id: "m1",
      role: "bot",
      text: "Chào bạn 👋 Bạn đang gặp vấn đề gì? (Ví dụ: dị ứng, ho, sốt...)",
      at: Date.now(),
    },
  ]);

  const listRef = useRef(null);

  // auto scroll xuống cuối
  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, open, loading]);

  const defaultBotReply = async (text) => {
    // demo: trả lời giả lập
    await new Promise((r) => setTimeout(r, 600));
    return `Mình đã nhận: "${text}". Bạn có thể mô tả thêm triệu chứng/ thời gian xuất hiện không?`;
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg = {
      id: crypto.randomUUID(),
      role: "user",
      text,
      at: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const reply = await (onSend ? onSend(text) : defaultBotReply(text));
      const botText = typeof reply === "string" ? reply : reply?.text;

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "bot",
          text: botText || "Mình chưa có câu trả lời, bạn thử hỏi lại nhé.",
          at: Date.now(),
        },
      ]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "bot",
          text:
            e?.response?.data?.message ||
            e?.message ||
            "Có lỗi xảy ra. Bạn thử lại nhé.",
          at: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Nút mở chat */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-50 rounded-full bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-blue-700 active:scale-[0.99]"
        >
          Chat tư vấn
        </button>
      )}

      {/* Khung chat */}
      {open && (
        <div className="fixed bottom-5 right-5 z-50 w-[320px] max-w-[calc(100vw-40px)] rounded-2xl border border-slate-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 rounded-t-2xl border-b border-slate-200 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">
                {title}
              </p>
              <p className="text-xs text-slate-500">Hỗ trợ tư vấn nhanh</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="rounded-lg px-2 py-1 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Đóng
            </button>
          </div>

          {/* Messages */}
          <div
            ref={listRef}
            className="max-h-[340px] overflow-y-auto px-3 py-3"
          >
            <div className="space-y-2">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={[
                      "max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed",
                      m.role === "user"
                        ? "bg-blue-600 text-white rounded-br-md"
                        : "bg-slate-100 text-slate-800 rounded-bl-md",
                    ].join(" ")}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {/* typing indicator */}
              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-md bg-slate-100 px-3 py-2 text-sm text-slate-600">
                    Đang xử lý…
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Input */}
          <div className="flex items-end gap-2 border-t border-slate-200 px-3 py-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Nhập tin nhắn..."
              rows={2}
              className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-200"
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className={[
                "shrink-0 rounded-xl px-4 py-2 text-sm font-semibold text-white",
                loading || !input.trim()
                  ? "bg-blue-300 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700",
              ].join(" ")}
            >
              Gửi
            </button>
          </div>
        </div>
      )}
    </>
  );
}

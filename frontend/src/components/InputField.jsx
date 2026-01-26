// components/InputField.jsx
import React from "react";

export default function InputField({
  label,
  name,
  type = "text",
  value,
  onChange,
  error,
}) {
  return (
    <div className="w-full">
      <div className="relative">
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder=" "
          className={`
            w-full rounded-xl px-4 pt-6 pb-2 text-sm outline-none 
            border transition-all
            ${error ? "border-red-500 bg-red-50" : "border-slate-300 bg-slate-50"}
            focus:border-sky-500 focus:bg-white
          `}
        />

        <label
          className={`
            absolute left-4 pointer-events-none text-slate-500 transition-all
            ${value
              ? "-top-1.5 text-xs"
              : "top-3 text-sm"
            }
            ${error ? "text-red-500" : "peer-focus:text-sky-500"}
          `}
        >
          {label}
        </label>
      </div>

      {error && (
        <p className="flex items-center gap-1 mt-1 text-xs text-red-500">
          ⚠️  {error}
        </p>
      )}
    </div>
  );
}

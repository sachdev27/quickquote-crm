import { useState } from "react";

// A positive number the user can retype freely ("0.", empty) without the field snapping back mid-edit.
export function NumberInput({
  value,
  onValue,
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: number;
  onValue: (v: number) => void;
}) {
  const [text, setText] = useState<string | null>(null);
  return (
    <input
      {...rest}
      inputMode="decimal"
      value={text ?? String(value)}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        setText(e.target.value);
        const v = Number(e.target.value);
        if (v > 0) onValue(v);
      }}
      onBlur={() => setText(null)}
    />
  );
}

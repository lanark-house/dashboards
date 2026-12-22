import React from "react";

interface UnconfiguredStateProps {
  title: string;
  line: string;
}

/**
 * The grid's honest empty state: a slot whose source is not wired
 * rests on a calm lavender block with the sleepy frog. It never
 * shows an invented value or an error colour.
 */
export const UnconfiguredState: React.FC<UnconfiguredStateProps> = ({
  title,
  line,
}) => (
  <div className="grid-unconfigured">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img
      src="/froggy/webp/icon-sleepy-frog.webp"
      alt=""
      width={30}
      height={30}
      className="h-[30px] w-[30px] object-contain"
    />
    <div className="text-[14px] font-semibold">{title}</div>
    <div className="max-w-[42ch] text-[12px] leading-snug opacity-85">
      {line}
    </div>
  </div>
);

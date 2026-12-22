"use client";

import { useId, useState } from "react";
import { suggestCities } from "@/lib/places";
import { cx, Input } from "./ui";

/** A place field that suggests well-known cities as you type (WAI-ARIA combobox). Any other text is fine too. */
export function CityInput({
  label,
  name,
  value,
  onChange,
  error,
  placeholder,
  className,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  placeholder?: string;
  className?: string;
}) {
  const list = useId();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const options = open ? suggestCities(value) : [];
  const pick = (i: number) => {
    onChange(`${options[i].name}, ${options[i].country}`);
    setOpen(false);
  };
  return (
    <div className={cx("relative", className)}>
      <Input
        label={label}
        name={name}
        value={value}
        error={error}
        placeholder={placeholder}
        maxLength={120}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={options.length > 0}
        aria-controls={list}
        aria-activedescendant={options[at] ? `${list}-${at}` : undefined}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setAt(-1);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (!options.length) return;
          if (e.key === "ArrowDown") setAt((at + 1) % options.length);
          else if (e.key === "ArrowUp") setAt((at <= 0 ? options.length : at) - 1);
          else if (e.key === "Enter" && at >= 0) pick(at);
          else if (e.key === "Escape") setOpen(false);
          else return;
          e.preventDefault();
        }}
      />
      <ul
        id={list}
        role="listbox"
        aria-label={`${label}: suggestions`}
        hidden={!options.length}
        className="absolute inset-x-0 top-[4.75rem] z-30 overflow-hidden rounded-[var(--radius-control)] border border-rule bg-card py-1 text-ink shadow-lift"
      >
        {options.map((c, i) => (
          <li
            key={`${c.name}${c.country}`}
            id={`${list}-${i}`}
            role="option"
            aria-selected={i === at}
            // mousedown, not click: it runs before the field's blur closes the list
            onMouseDown={(e) => {
              e.preventDefault();
              pick(i);
            }}
            onMouseEnter={() => setAt(i)}
            className={cx("flex cursor-pointer items-baseline justify-between gap-3 px-3.5 py-2", i === at && "bg-marigold-soft")}
          >
            <span className="font-semibold">{c.name}</span>
            <span className="text-sm text-ink-soft">{c.country}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

"use client";

import clsx from "clsx";
import { Plus, X } from "lucide-react";
import { useId, useState } from "react";
import type { ProductColor } from "@/lib/products-api";
import { FIELD, LABEL, LINE_BUTTON } from "../fields";
import { COMMON_COLORS, MAX_COLORS, MAX_SIZES, SIZE_SETS } from "./options";

const QUICK = "flex h-9 items-center gap-2 border border-night-line px-3 text-sm text-dust transition-colors hover:border-chalk hover:text-chalk";

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const tidy = (text: string) => text.trim().replace(/\s+/g, " ");

function Chip({ children, remove, onRemove }: { children: React.ReactNode; remove: string; onRemove: () => void }) {
  return (
    <li className="flex h-11 items-center gap-2 border border-[#7a7263] bg-night-lift pl-3 font-semibold">
      {children}
      <button type="button" aria-label={remove} onClick={onRemove} className="grid size-10 place-items-center text-dust hover:text-flare focus-visible:outline-offset-[-3px]">
        <X size={16} aria-hidden />
      </button>
    </li>
  );
}

export function SizePicker({ sizes, onChange }: { sizes: string[]; onChange: (sizes: string[]) => void }) {
  const [text, setText] = useState("");
  const id = useId();

  const add = (more: string[]) => {
    const next = [...sizes];
    for (const size of more.map(tidy)) {
      if (size && next.length < MAX_SIZES && !next.some((other) => same(other, size))) next.push(size);
    }
    onChange(next);
  };
  // "S, M, L" adds three.
  const addTyped = () => {
    add(text.split(","));
    setText("");
  };

  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        Sizes
      </label>
      {sizes.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {sizes.map((size) => (
            <Chip key={size} remove={`Remove size ${size}`} onRemove={() => onChange(sizes.filter((other) => other !== size))}>
              {size}
            </Chip>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          id={id}
          value={text}
          maxLength={100}
          autoComplete="off"
          placeholder="Such as M, or S, M, L"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            // Enter would otherwise save the whole product.
            e.preventDefault();
            addTyped();
          }}
          // A size typed but not added yet would be lost when saving.
          onBlur={addTyped}
          className={FIELD}
        />
        <button type="button" onClick={addTyped} className={clsx(LINE_BUTTON, "h-13")}>
          Add
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {SIZE_SETS.map((set) => (
          <button key={set.label} type="button" onClick={() => add(set.sizes)} className={QUICK}>
            <Plus size={14} aria-hidden /> {set.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ColorPicker({ colors, onChange }: { colors: ProductColor[]; onChange: (colors: ProductColor[]) => void }) {
  const [name, setName] = useState("");
  const [hex, setHex] = useState("#f5b800");
  const id = useId();

  const add = (color: ProductColor) => {
    if (!color.name || colors.length >= MAX_COLORS || colors.some((other) => same(other.name, color.name))) return;
    onChange([...colors, color]);
  };
  const addTyped = () => {
    add({ name: tidy(name), hex });
    setName("");
  };

  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        Colors
      </label>
      {colors.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {colors.map((color) => (
            <Chip key={color.name} remove={`Remove ${color.name}`} onRemove={() => onChange(colors.filter((other) => other !== color))}>
              <Swatch hex={color.hex} />
              {color.name}
            </Chip>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          type="color"
          aria-label="Pick the color"
          value={hex}
          onChange={(e) => setHex(e.target.value)}
          className="h-13 w-13 shrink-0 cursor-pointer border border-[#7a7263] bg-night p-1.5 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
        />
        <input
          id={id}
          value={name}
          maxLength={30}
          autoComplete="off"
          placeholder="Its name, such as Mint"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            addTyped();
          }}
          className={FIELD}
        />
        <button type="button" onClick={addTyped} className={clsx(LINE_BUTTON, "h-13")}>
          Add
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {COMMON_COLORS.filter((color) => !colors.some((other) => same(other.name, color.name))).map((color) => (
          <button key={color.name} type="button" onClick={() => add(color)} className={QUICK}>
            <Swatch hex={color.hex} /> {color.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export const Swatch = ({ hex }: { hex: string }) => (
  <span aria-hidden style={{ backgroundColor: hex }} className="size-4 shrink-0 ring-1 ring-white/35" />
);

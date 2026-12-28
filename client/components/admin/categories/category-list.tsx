"use client";

import clsx from "clsx";
import { ChevronDown, ChevronUp, GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Category } from "@/lib/categories-api";
import type { Draft } from "./category-manager";

type Actions = {
  /** Saves the new order of the categories under one parent. The text tells the admin what moved. */
  onReorder: (parent: string | null, siblings: Category[], text: string) => void;
  onEdit: (draft: Draft) => void;
  onDelete: (category: Category) => void;
};

export function CategoryList({ categories, ...actions }: { categories: Category[] } & Actions) {
  return <Siblings parent={null} categories={categories} {...actions} />;
}

/** The categories in one place, which can be put in another order by dragging or with the arrows. */
function Siblings({ parent, categories, ...actions }: { parent: Category | null; categories: Category[] } & Actions) {
  const saved = categories.filter((category) => category.parent === (parent?.id ?? null));
  // While a row is dragged the new order is only on screen. It is saved when the row is let go.
  const [dragged, setDragged] = useState<string[] | null>(null);
  const shown = dragged ? dragged.flatMap((id) => saved.find((category) => category.id === id) ?? []) : saved;

  const save = (siblings: Category[], moved: Category) =>
    actions.onReorder(
      parent?.id ?? null,
      siblings,
      `${moved.name} is now number ${siblings.indexOf(moved) + 1} of ${siblings.length}.`,
    );

  return (
    <Reorder.Group
      axis="y"
      values={shown.map((category) => category.id)}
      onReorder={setDragged}
      aria-label={parent ? `Subcategories of ${parent.name}` : "Categories"}
      className={parent ? "border-t border-night-line" : "grid grid-cols-[minmax(0,1fr)] gap-3"}
    >
      {shown.map((category, index) => (
        <Row
          key={category.id}
          category={category}
          first={index === 0}
          last={index === shown.length - 1}
          onMove={(step) => {
            const next = shown.filter((other) => other !== category);
            next.splice(index + step, 0, category);
            save(next, category);
          }}
          onDrop={() => {
            if (dragged && dragged.some((id, i) => id !== saved[i]?.id)) save(shown, category);
            setDragged(null);
          }}
          onEdit={() => actions.onEdit({ category, parent: category.parent })}
          onDelete={() => actions.onDelete(category)}
        >
          {!parent && (
            <>
              {categories.some((other) => other.parent === category.id) && (
                <Siblings parent={category} categories={categories} {...actions} />
              )}
              <button
                type="button"
                onClick={() => actions.onEdit({ parent: category.id })}
                aria-label={`Add subcategory to ${category.name}`}
                className="flex h-11 w-full items-center gap-2 border-t border-night-line pl-4 text-sm font-medium text-dust transition-colors hover:bg-night-lift hover:text-chalk focus-visible:outline-offset-[-2px] sm:pl-13"
              >
                <Plus size={16} aria-hidden /> Add subcategory
              </button>
            </>
          )}
        </Row>
      ))}
    </Reorder.Group>
  );
}

function Row({
  category,
  first,
  last,
  onMove,
  onDrop,
  onEdit,
  onDelete,
  children,
}: {
  category: Category;
  first: boolean;
  last: boolean;
  onMove: (step: 1 | -1) => void;
  onDrop: () => void;
  onEdit: () => void;
  onDelete: () => void;
  children?: React.ReactNode;
}) {
  const controls = useDragControls();
  const sub = category.parent !== null;
  // Moving a row can take the focus off the arrow that was pressed. This gives it back.
  const pressed = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    pressed.current?.focus();
    pressed.current = null;
  });

  const move = (step: 1 | -1) => (e: React.MouseEvent<HTMLButtonElement>) => {
    if (step === 1 ? last : first) return;
    pressed.current = e.currentTarget;
    onMove(step);
  };

  return (
    <Reorder.Item
      value={category.id}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      className={clsx("relative bg-night-side", sub ? "not-first:border-t not-first:border-night-line" : "border border-night-line")}
    >
      <div className={clsx("flex min-h-16 items-center gap-1 py-2 pr-2 pl-4 sm:pl-1", sub && "pl-8 sm:pl-10")}>
        {/* For a mouse or pen. On phones, and with a keyboard, the arrows do the same. */}
        <span
          aria-hidden
          title="Drag to reorder"
          onPointerDown={(e) => controls.start(e)}
          className="hidden size-11 shrink-0 cursor-grab touch-none place-items-center text-dust hover:text-chalk active:cursor-grabbing sm:grid"
        >
          <GripVertical size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className={clsx("leading-snug font-semibold wrap-break-word", !sub && "text-lg", !category.visible && "text-dust")}>
            {category.name}
          </p>
          <p className="text-sm break-all text-dust">
            {!category.visible && <span className="font-semibold text-brand">Hidden · </span>}
            {category.slug}
          </p>
        </div>
        <div className="flex shrink-0">
          <IconButton label={`Move ${category.name} up`} aria-disabled={first} onClick={move(-1)}>
            <ChevronUp size={20} />
          </IconButton>
          <IconButton label={`Move ${category.name} down`} aria-disabled={last} onClick={move(1)}>
            <ChevronDown size={20} />
          </IconButton>
          <IconButton label={`Edit ${category.name}`} onClick={onEdit}>
            <Pencil size={18} />
          </IconButton>
          <IconButton label={`Delete ${category.name}`} onClick={onDelete} className="hover:text-flare">
            <Trash2 size={18} />
          </IconButton>
        </div>
      </div>
      {children}
    </Reorder.Item>
  );
}

function IconButton({ label, className, ...props }: { label: string } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx(
        "grid h-11 w-9 place-items-center text-dust transition-colors hover:bg-night-lift hover:text-chalk focus-visible:outline-offset-[-2px] sm:w-11",
        "aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:bg-transparent aria-disabled:hover:text-dust",
        className,
      )}
      {...props}
    />
  );
}

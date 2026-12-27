"use client";

import type { ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";

/** Moves one entry of a list, returning a new list. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

interface SortableGridProps<T> {
  items: T[];
  idOf: (item: T) => string;
  nameOf: (item: T) => string;
  onMove: (from: number, to: number) => void;
  children: (item: T, index: number) => ReactNode;
  layout?: "grid" | "list";
  className?: string;
}

/** Items that can be dragged into order with a mouse, a finger (press and hold) or the keyboard. */
export function SortableGrid<T>({ items, idOf, nameOf, onMove, children, layout = "grid", className }: SortableGridProps<T>) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Holding first keeps ordinary swipes free for scrolling
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const ids = items.map(idOf);
  const label = (id: string | number) => {
    const item = items[ids.indexOf(String(id))];
    return item ? nameOf(item) : "";
  };
  const place = (id: string | number) => ids.indexOf(String(id)) + 1;

  const end = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) onMove(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={end}
      accessibility={{
        screenReaderInstructions: {
          draggable: "Tekan Spasi untuk mengangkat, tombol panah untuk memindahkan, Spasi lagi untuk meletakkan, Esc untuk batal.",
        },
        announcements: {
          onDragStart: ({ active }) => `${label(active.id)} diangkat.`,
          onDragOver: ({ active, over }) => (over ? `${label(active.id)} di posisi ${place(over.id)} dari ${ids.length}.` : undefined),
          onDragEnd: ({ active, over }) => (over ? `${label(active.id)} diletakkan di posisi ${place(over.id)}.` : `${label(active.id)} kembali ke tempatnya.`),
          onDragCancel: ({ active }) => `${label(active.id)} batal dipindahkan.`,
        },
      }}
    >
      <SortableContext items={ids} strategy={layout === "list" ? verticalListSortingStrategy : rectSortingStrategy}>
        <ul className={className}>
          {items.map((item, i) => (
            <SortableItem key={ids[i]} id={ids[i]} name={nameOf(item)}>
              {children(item, i)}
            </SortableItem>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableItem({ id, name, children }: { id: string; name: string; children: ReactNode }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-roledescription="bisa digeser"
      aria-label={name}
      className={cn(
        "cursor-grab select-none rounded-xl outline-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing",
        isDragging && "relative z-10 opacity-80 shadow-lg"
      )}
    >
      {children}
    </li>
  );
}

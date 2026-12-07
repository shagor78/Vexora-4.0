import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface CategoryPickerOption {
  id: number;
  name: string;
}

interface AdminCategoryPickerProps {
  label?: string;
  categories: CategoryPickerOption[];
  selectedIds: number[];
  onChange: (nextIds: number[]) => void;
  placeholder?: string;
}

export function AdminCategoryPicker({
  label = 'Categories',
  categories,
  selectedIds,
  onChange,
  placeholder = 'Choose Category',
}: AdminCategoryPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => a.name.localeCompare(b.name));
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedCategories;
    return sortedCategories.filter((c) => c.name.toLowerCase().includes(q));
  }, [sortedCategories, search]);

  const selectedItems = useMemo(() => {
    const idSet = new Set(selectedIds);
    return sortedCategories.filter((c) => idSet.has(c.id));
  }, [sortedCategories, selectedIds]);

  const toggleCategory = (id: number) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((existingId) => existingId !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div ref={rootRef} className="relative space-y-2">
      <label className="block text-xs text-slate-300">{label}</label>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-white/15 bg-[#0A0D14] px-3 text-left text-xs text-white transition-colors hover:border-amber-400/60"
      >
        <span className="truncate font-medium">
          {selectedItems.length > 0
            ? `${placeholder} (${selectedItems.length} selected)`
            : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
            open ? 'rotate-180 text-amber-400' : ''
          }`}
        />
      </button>

      {selectedItems.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedItems.map((cat) => (
            <span
              key={cat.id}
              className="inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300"
            >
              <span>{cat.name}</span>
              <button
                type="button"
                onClick={() => toggleCategory(cat.id)}
                aria-label={`Remove ${cat.name}`}
                className="rounded p-0.5 hover:bg-amber-500/20"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-xl border border-white/15 bg-[#10141E] shadow-2xl">
          <div className="border-b border-white/10 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search category..."
                autoFocus
                className="h-8 w-full rounded-lg border border-white/15 bg-[#0A0D14] pl-8 pr-3 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-1.5">
            {filteredCategories.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-slate-400">No categories match "{search}".</p>
            ) : (
              filteredCategories.map((cat) => {
                const checked = selectedIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      checked
                        ? 'bg-amber-500/15 font-semibold text-amber-300'
                        : 'text-slate-200 hover:bg-white/5'
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? 'border-amber-500 bg-amber-500 text-slate-950'
                          : 'border-white/25 bg-[#0A0D14]'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, X } from 'lucide-react';
import type { Language, MemoryCategory } from '../types/story.ts';

interface CategorySelectorProps {
  categories: MemoryCategory[];
  value: string;
  lang: Language;
  label?: string;
  disabled?: boolean;
  onChange: (name: string, nameBn: string) => void;
  onCreateCategory: (
    name: string,
    nameBn: string,
  ) => Promise<{ name: string; nameBn: string } | null>;
}

function formatBilingualCategory(cat: { name: string; nameBn?: string }, lang: Language): string {
  const en = cat.name.trim();
  const bn = (cat.nameBn || '').trim();
  if (!bn) return en;
  if (!en) return bn;
  if (en === bn) return en;
  return lang === 'bn' ? `${bn} • ${en}` : `${en} • ${bn}`;
}

export function CategorySelector({
  categories,
  value,
  lang,
  label,
  disabled = false,
  onChange,
  onCreateCategory,
}: CategorySelectorProps) {
  const [open, setOpen] = useState(false);
  const [addingNew, setAddingNew] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickNameBn, setQuickNameBn] = useState('');
  const [creating, setCreating] = useState(false);
  const [quickError, setQuickError] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const selectedCat = categories.find((c) => c.name === value);
  const displayValue = selectedCat
    ? formatBilingualCategory(selectedCat, lang)
    : value || (lang === 'bn' ? 'বিভাগ নির্বাচন করুন' : 'Select a category');

  async function handleQuickCreate() {
    const trimmedName = quickName.trim();
    const trimmedBn = quickNameBn.trim();
    if (!trimmedName) {
      setQuickError(
        lang === 'bn'
          ? 'ইংরেজিতে বিভাগের নাম লিখুন।'
          : 'Please enter a category name.',
      );
      return;
    }

    setQuickError('');
    setCreating(true);
    try {
      const created = await onCreateCategory(trimmedName, trimmedBn);
      if (created) {
        onChange(created.name, created.nameBn);
        setQuickName('');
        setQuickNameBn('');
        setAddingNew(false);
        setOpen(false);
      }
    } catch (err) {
      setQuickError(err instanceof Error ? err.message : 'Failed to create category.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label className="block text-xs uppercase tracking-wider text-[#D4AF70] mb-1">
          {label}
        </label>
      )}

      <div className="flex items-stretch gap-2">
        <button
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-[#24151D]/90 border border-[#D4AF70]/25 hover:border-[#D4AF70]/60 focus:outline-none focus:border-[#D4AF70] text-left text-sm text-[#F4E9E9] flex items-center justify-between gap-2 transition-colors disabled:opacity-50"
        >
          <span className="truncate">{displayValue}</span>
          <ChevronDown
            className={`w-4 h-4 text-[#D4AF70] shrink-0 transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        <button
          type="button"
          disabled={disabled}
          title={lang === 'bn' ? 'নতুন বিভাগ যোগ করুন' : 'Add New Category'}
          aria-label={lang === 'bn' ? 'নতুন বিভাগ যোগ করুন' : 'Add New Category'}
          onClick={() => {
            setOpen(false);
            setAddingNew((prev) => !prev);
            setQuickError('');
          }}
          className="px-3 rounded-xl bg-[#24151D]/90 border border-[#D4AF70]/30 text-[#D4AF70] hover:bg-[#3B202D] hover:border-[#D4AF70] transition-colors inline-flex items-center justify-center shrink-0"
        >
          {addingNew ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        </button>
      </div>

      {/* Dropdown Listbox */}
      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-2 z-30 rounded-xl bg-[#24151D] border border-[#D4AF70]/35 shadow-2xl overflow-hidden"
        >
          <div className="max-h-56 overflow-y-auto py-1 divide-y divide-[#D4AF70]/10">
            {categories.length === 0 ? (
              <p className="px-3.5 py-2.5 text-xs text-[#F4E9E9]/60">
                {lang === 'bn' ? 'এখনও কোনো বিভাগ নেই।' : 'No categories yet.'}
              </p>
            ) : (
              categories.map((c) => {
                const isSelected = c.name === value;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(c.name, c.nameBn || '');
                      setOpen(false);
                    }}
                    className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-[#3B202D] text-[#D4AF70] font-medium'
                        : 'text-[#F4E9E9]/85 hover:bg-[#3B202D]/60 hover:text-[#F4E9E9]'
                    }`}
                  >
                    <span className="truncate">{formatBilingualCategory(c, lang)}</span>
                    {isSelected && <Check className="w-4 h-4 text-[#D4AF70] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-[#D4AF70]/25 bg-[#1B0F15] p-1.5">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setAddingNew(true);
                setQuickError('');
              }}
              className="w-full px-3 py-2 rounded-lg text-xs font-medium text-[#E7A6B9] hover:bg-[#3B202D] hover:text-[#F4E9E9] flex items-center gap-2 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#D4AF70]" />
              <span>
                {lang === 'bn' ? '+ নতুন বিভাগ যোগ করুন' : '+ Add New Category'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Quick Inline Category Creator */}
      {addingNew && (
        <div className="mt-2.5 rounded-xl bg-[#1B0F15]/95 border border-[#D4AF70]/35 p-3 space-y-2.5 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-[#D4AF70] font-medium">
              {lang === 'bn' ? 'নতুন বিভাগ তৈরি করুন' : 'Quick Add Category'}
            </span>
            <button
              type="button"
              onClick={() => {
                setAddingNew(false);
                setQuickError('');
              }}
              className="text-[#F4E9E9]/60 hover:text-[#F4E9E9]"
              aria-label="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {quickError && (
            <p className="text-[11px] text-[#E7A6B9]">{quickError}</p>
          )}

          <input
            type="text"
            value={quickName}
            onChange={(e) => setQuickName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleQuickCreate();
              }
            }}
            placeholder={lang === 'bn' ? 'ইংরেজি নাম (যেমন: Rainy Days)' : 'English name (e.g. Rainy Days)'}
            className="w-full px-3 py-2 rounded-lg bg-[#24151D] border border-[#D4AF70]/25 text-xs text-[#F4E9E9] placeholder:text-[#F4E9E9]/35 focus:outline-none focus:border-[#D4AF70]"
          />
          <input
            type="text"
            value={quickNameBn}
            onChange={(e) => setQuickNameBn(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleQuickCreate();
              }
            }}
            placeholder={lang === 'bn' ? 'বাংলা নাম (ঐচ্ছিক, যেমন: বৃষ্টির দিন)' : 'Bengali name (optional, e.g. বৃষ্টির দিন)'}
            className="w-full px-3 py-2 rounded-lg bg-[#24151D] border border-[#D4AF70]/25 text-xs text-[#F4E9E9] placeholder:text-[#F4E9E9]/35 focus:outline-none focus:border-[#D4AF70]"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={creating}
              onClick={() => void handleQuickCreate()}
              className="flex-1 py-1.5 px-3 rounded-lg bg-[#D4AF70] text-[#24151D] text-xs font-semibold hover:brightness-105 disabled:opacity-50"
            >
              {creating
                ? lang === 'bn'
                  ? 'তৈরি হচ্ছে...'
                  : 'Adding...'
                : lang === 'bn'
                  ? 'যোগ ও নির্বাচন করুন'
                  : 'Add & Select'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAddingNew(false);
                setQuickError('');
              }}
              className="py-1.5 px-3 rounded-lg border border-[#D4AF70]/30 text-xs text-[#F4E9E9]/80 hover:bg-[#3B202D]"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

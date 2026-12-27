import { useId, useState, useRef, type ReactNode } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

export function SearchField({
  value,
  onChange,
  label = "搜索题目",
  placeholder = "搜索题号、关键词…",
}: {
  value: string;
  onChange: (s: string) => void;
  label?: string;
  placeholder?: string;
}) {
  return (
    <div className="search search-field">
      <Search size={20} aria-hidden="true" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        placeholder={placeholder}
      />
      {value && (
        <button
          type="button"
          className="search-clear"
          aria-label="清空搜索"
          onClick={() => onChange("")}
        >
          <X size={17} />
        </button>
      )}
    </div>
  );
}
export function ListControls({
  search,
  children,
  active = 0,
  reset,
  filter,
}: {
  search: ReactNode;
  children?: ReactNode;
  active?: number;
  reset?: () => void;
  filter?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    toggle.current?.focus();
  };
  return (
    <div className="list-controls">
      <div className="list-search-row">
        {search}
        {filter && (
          <button
            ref={toggle}
            className={"filter-toggle" + (active ? " active" : "")}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
            筛选{active > 0 && <span className="filter-count">{active}</span>}
          </button>
        )}
      </div>
      {children}
      {filter && (
        <div
          id={id}
          hidden={!open}
          className="filter-panel"
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        >
          <div className="filter-fields">{filter}</div>
          <div className="filter-footer">
            {reset && active > 0 && (
              <button className="link" onClick={reset}>
                重置筛选
              </button>
            )}
            <button className="link" onClick={close}>
              完成
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
export function FilterField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="filter-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

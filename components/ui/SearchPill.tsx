import { Search } from 'lucide-react';

type SearchPillProps = {
  value: string;
  onChange: (value: string) => void;
};

export function SearchPill({ value, onChange }: SearchPillProps) {
  return (
    <label className="search-pill">
      <Search size={20} strokeWidth={1.6} aria-hidden="true"/>
      <span className="visually-hidden">Axtarış</span>
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder="Search" aria-label="Axtarış"/>
    </label>
  );
}

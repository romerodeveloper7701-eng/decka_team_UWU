import { useId } from 'react';
import { SearchIcon } from './Icons';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  label,
  placeholder = '',
  className = '',
}: SearchBarProps) {
  const inputId = useId();

  return (
    <div className={`relative w-full ${className}`}>
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <input
        id={inputId}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="w-full h-10 rounded-full bg-[#171717]/90 border border-white/10 pl-4 pr-11 text-sm text-white placeholder:text-[#777777] focus:border-[#DB19DF]/60 focus:outline-none transition-colors"
      />
      <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#ABABAB]">
        <SearchIcon className="w-4 h-4" />
      </span>
    </div>
  );
}

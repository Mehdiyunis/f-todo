import { PenLine } from 'lucide-react';
import { CircleButton } from './CircleButton';
import { SearchPill } from './SearchPill';

type BottomBarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  onCreate: () => void;
  createLabel: string;
};

export function BottomBar({ query, onQueryChange, onCreate, createLabel }: BottomBarProps) {
  return (
    <div className="bottom-bar">
      <SearchPill value={query} onChange={onQueryChange}/>
      <CircleButton label={createLabel} onClick={onCreate} size={56} className="compose-button"><PenLine size={22} strokeWidth={1.6}/></CircleButton>
    </div>
  );
}

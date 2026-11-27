import { LayoutGrid, ListFilter, PanelLeft } from 'lucide-react';
import { CircleButton } from './CircleButton';
import type { AppView } from './SegmentedControl';
import { SegmentedControl } from './SegmentedControl';

type HeaderProps = {
  view: AppView;
  onViewChange: (view: AppView) => void;
  onSidebar: () => void;
  gridView: boolean;
  onToggleView: () => void;
  sortLabel: string;
  onSort: () => void;
};

export function Header({ view, onViewChange, onSidebar, gridView, onToggleView, sortLabel, onSort }: HeaderProps) {
  return (
    <header className="app-header">
      <CircleButton label="Qovluqları aç" onClick={onSidebar}><PanelLeft size={20} strokeWidth={1.6}/></CircleButton>
      <SegmentedControl value={view} onChange={onViewChange}/>
      {view === 'notes' ? (
        <CircleButton label={gridView ? 'Siyahı görünüşünə keç' : 'Şəbəkə görünüşünə keç'} onClick={onToggleView}>
          {gridView ? <ListFilter size={20} strokeWidth={1.6}/> : <LayoutGrid size={20} strokeWidth={1.6}/>}
        </CircleButton>
      ) : (
        <CircleButton label={sortLabel} onClick={onSort}><ListFilter size={20} strokeWidth={1.6}/></CircleButton>
      )}
    </header>
  );
}

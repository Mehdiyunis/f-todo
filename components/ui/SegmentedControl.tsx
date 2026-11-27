export type AppView = 'notes' | 'tasks';

type SegmentedControlProps = {
  value: AppView;
  onChange: (value: AppView) => void;
};

export function SegmentedControl({ value, onChange }: SegmentedControlProps) {
  return (
    <div className="segmented" role="group" aria-label="Görünüş">
      <span className="segmented-thumb" data-active={value} aria-hidden="true" />
      <button type="button" className="segment" aria-pressed={value === 'notes'} onClick={() => onChange('notes')}>Notes</button>
      <button type="button" className="segment" aria-pressed={value === 'tasks'} onClick={() => onChange('tasks')}>Tasks</button>
    </div>
  );
}

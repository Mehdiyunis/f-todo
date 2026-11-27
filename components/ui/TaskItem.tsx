import { Check } from 'lucide-react';

type TaskItemProps = {
  title: string;
  done: boolean;
  onToggle: () => void;
  onOpen: () => void;
  meta?: string;
};

export function TaskItem({ title, done, onToggle, onOpen, meta }: TaskItemProps) {
  return (
    <div className={`task-item ${done ? 'is-done' : ''}`}>
      <button type="button" className="task-check" aria-pressed={done} aria-label={done ? 'Tamamlanmadı kimi işarələ' : 'Tamamlandı kimi işarələ'} onClick={onToggle}>
        {done && <Check size={16} strokeWidth={2.2} aria-hidden="true"/>}
      </button>
      <button type="button" className="task-text" onClick={onOpen}>
        <span>{title}</span>
        {meta && <small>{meta}</small>}
      </button>
    </div>
  );
}

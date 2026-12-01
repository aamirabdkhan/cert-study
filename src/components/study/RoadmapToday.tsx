import { useEffect, useMemo, useState } from 'react';
import type { RoadmapDay, RoadmapIndex } from '../../lib/study/roadmap.ts';
import { dayProgress, getDayTask, setDayTask } from '../../lib/roadmap/progress.ts';
import { todayState } from '../../lib/roadmap/today.ts';

interface Props { cert: string; roadmap: RoadmapIndex; }
interface Task { id: string; label: string; href?: string; }

function tasksFor(cert: string, day: RoadmapDay): Task[] {
  if (day.type === 'teach') {
    const moduleHref = `/certs/${cert}/${day.moduleId}`;
    return [
      { id: 'read', label: 'Read note', href: moduleHref }, { id: 'flashcards', label: 'Flashcards', href: moduleHref },
      { id: 'recall', label: 'Recall', href: `/certs/${cert}/recall` }, { id: 'grade', label: 'Grade miss-log', href: `/certs/${cert}/misses` },
      { id: 'audio', label: '5-min audio', href: moduleHref },
    ];
  }
  if (day.type === 'practice' || day.type === 'mock') return [{ id: 'exam', label: 'Open exam', href: `/certs/${cert}/exam/${day.examRef}` }];
  if (day.type === 'repair') return [{ id: 'repair', label: 'Work miss-log', href: `/certs/${cert}/misses` }];
  if (day.type === 'sweep') return [{ id: 'sweep', label: 'Run recall + trap-list', href: `/certs/${cert}/recall` }];
  return [{ id: 'buffer', label: day.focus }];
}

export function RoadmapToday({ cert, roadmap }: Props) {
  const [revision, setRevision] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  void revision;
  const current = todayState(roadmap.startDate, roadmap.days.length);
  const allTasks = useMemo(() => roadmap.days.flatMap((day) => tasksFor(cert, day).map((task) => ({ day: day.day, ...task }))), [cert, roadmap.days]);
  useEffect(() => { setHydrated(true); setRevision((value) => value + 1); }, []);
  const completed = hydrated ? allTasks.filter((task) => getDayTask(cert, task.day, task.id)).length : 0;
  const status = current.state === 'active' ? `Today · Day ${current.day}` : current.state === 'complete' ? 'Sprint complete' : 'Sprint not started';

  return <>
    <div className="sprint-meta" aria-live="polite">
      <span className="today mono"><i aria-hidden="true" />{status}</span>
      <span className="mono">{completed}/{allTasks.length} tasks</span>
    </div>
    <div className="progress" aria-label={`Sprint progress: ${completed} of ${allTasks.length} tasks complete`}><span style={{ width: `${allTasks.length ? (completed / allTasks.length) * 100 : 0}%` }} /></div>
    <ol className="roadmap-list">
      {roadmap.days.map((day) => {
        const tasks = tasksFor(cert, day);
        const progress = hydrated ? dayProgress(cert, day.day, tasks.map((task) => task.id)) : { done: 0, total: tasks.length };
        const active = current.state === 'active' && current.day === day.day;
        return <li className={`roadmap-day ${active ? 'is-today' : ''}`} key={day.day} data-day={day.day}>
          <div className="day-main">
            <span className="day-number mono">{String(day.day).padStart(2, '0')}</span>
            <div>
              <p className="date lbl">{day.date}</p>
              {day.moduleId ? <a className="focus" href={`/certs/${cert}/${day.moduleId}`}>{day.focus}</a> : <p className="focus">{day.focus}</p>}
            </div>
            <span className="type mono">{day.type}</span>
          </div>
          <ul className="day-tasks" aria-label={`Day ${day.day} tasks`}>
            {tasks.map((task) => {
              const done = hydrated && getDayTask(cert, day.day, task.id);
              return <li key={task.id}><label><input type="checkbox" checked={done} onChange={(event) => { setDayTask(cert, day.day, task.id, event.currentTarget.checked); setRevision((value) => value + 1); }} />
                <span>{task.href ? <a href={task.href}>{task.label}</a> : task.label}</span></label></li>;
            })}
          </ul>
          <span className="day-count mono">{progress.done}/{progress.total}</span>
        </li>;
      })}
    </ol>
  </>;
}

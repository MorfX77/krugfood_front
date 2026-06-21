import React, { useState, useEffect, useMemo, useCallback } from 'react';

import type { Workshift, CreateWorkshiftData } from '../../types';
import { workshiftsApi } from '../../api';
import { ShiftModal } from './ShiftModal';
import { GenerateShiftsModal } from './GenerateShiftsModal';
import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

import './Shifts.css';

const SHIFT_COLORS = [
  { bg: '#E0F7F5', border: '#26A69A', text: '#00695C' },
  { bg: '#F3E5F5', border: '#AB47BC', text: '#6A1B9A' },
  { bg: '#FFEBEE', border: '#EF5350', text: '#B71C1C' },
  { bg: '#E8EAF6', border: '#5C6BC0', text: '#283593' },
  { bg: '#FFF3E0', border: '#FFA726', text: '#E65100' },
  { bg: '#E8F5E9', border: '#66BB6A', text: '#2E7D32' },
  { bg: '#FCE4EC', border: '#EC407A', text: '#880E4F' },
  { bg: '#E1F5FE', border: '#29B6F6', text: '#01579B' },
];

const START_HOUR = 0;
const HOURS_COUNT = 24;
const HOURS = Array.from({ length: HOURS_COUNT }, (_, i) => i + START_HOUR);
const HOUR_HEIGHT = 72;

interface ShiftLayoutInfo {
  column: number;
  totalColumns: number;
  colorIndex: number;
}

export const ShiftsPage: React.FC = () => {
  const { toast, confirm } = useFeedback();

  const [shifts, setShifts] = useState<Workshift[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isGenModalOpen, setIsGenModalOpen] = useState(false);
  const [editing, setEditing] = useState<Workshift | null>(null);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await workshiftsApi.getAll();
      setShifts(data);
    } catch (err) {
      console.error('Ошибка загрузки смен:', err);
      toast.error('Не удалось загрузить смены');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const dayShifts = useMemo(() => {
    return shifts.filter((s) => {
      const d = new Date(s.shift_start);
      return (
        d.getDate() === selectedDate.getDate() &&
        d.getMonth() === selectedDate.getMonth() &&
        d.getFullYear() === selectedDate.getFullYear()
      );
    });
  }, [shifts, selectedDate]);

  const shiftsLayout = useMemo(() => {
    const layout = new Map<number, ShiftLayoutInfo>();
    if (dayShifts.length === 0) return layout;

    const getShiftTimes = (shift: Workshift) => {
      const start = new Date(shift.shift_start);
      const end = shift.shift_end
        ? new Date(shift.shift_end)
        : new Date(start.getTime() + 8 * 3600_000);
      return { start, end };
    };

    const shiftsOverlap = (a: Workshift, b: Workshift) => {
      const aT = getShiftTimes(a);
      const bT = getShiftTimes(b);
      return aT.start < bT.end && aT.end > bT.start;
    };

    const sorted = [...dayShifts].sort((a, b) => {
      const aT = getShiftTimes(a);
      const bT = getShiftTimes(b);
      const startDiff = aT.start.getTime() - bT.start.getTime();
      if (startDiff !== 0) return startDiff;

      const aDuration = aT.end.getTime() - aT.start.getTime();
      const bDuration = bT.end.getTime() - bT.start.getTime();
      return bDuration - aDuration;
    });

    const columns: Workshift[][] = [];

    sorted.forEach((shift, idx) => {
      let placedColumn = -1;

      for (let colIdx = 0; colIdx < columns.length; colIdx++) {
        const column = columns[colIdx];
        const hasOverlap = column.some((s) => shiftsOverlap(s, shift));
        if (!hasOverlap) {
          placedColumn = colIdx;
          break;
        }
      }

      if (placedColumn === -1) {
        placedColumn = columns.length;
        columns.push([]);
      }

      columns[placedColumn].push(shift);
      layout.set(shift.pk_workshift, {
        column: placedColumn,
        totalColumns: 0,
        colorIndex: idx,
      });
    });

    sorted.forEach((shift) => {
      const info = layout.get(shift.pk_workshift)!;
      const overlapping = sorted.filter(
        (s) => s.pk_workshift === shift.pk_workshift || shiftsOverlap(s, shift)
      );

      const columnsUsed = new Set<number>();
      overlapping.forEach((s) => {
        const sInfo = layout.get(s.pk_workshift);
        if (sInfo) columnsUsed.add(sInfo.column);
      });

      info.totalColumns = Math.max(columnsUsed.size, 1);
    });

    return layout;
  }, [dayShifts]);

  const activeShifts = useMemo<Workshift[]>(() => {
    const now = currentTime;
    return shifts.filter((s) => {
      if (s.active !== 1) return false;
      const start = new Date(s.shift_start);
      const end = s.shift_end
        ? new Date(s.shift_end)
        : new Date(start.getTime() + 8 * 3600_000);
      return now >= start && now <= end;
    });
  }, [shifts, currentTime]);

  const activeStaff = useMemo(() => {
    const seen = new Set<number>();
    const result: any[] = [];

    activeShifts.forEach((s) => {
      s.schedules?.forEach((sch) => {
        if (sch.user && !seen.has(sch.fk_user)) {
          seen.add(sch.fk_user);
          result.push({
            pk_user: sch.fk_user,
            firstname: sch.user.firstname,
            lastname: sch.user.lastname,
            patronymic: sch.user.patronymic,
            workshiftId: s.pk_workshift,
          });
        }
      });
    });

    return result;
  }, [activeShifts]);

  const handleSubmit = async (data: CreateWorkshiftData) => {
    try {
      if (editing) {
        await workshiftsApi.update(editing.pk_workshift, {
          shift_start: data.shift_start,
          shift_end: data.shift_end,
          user_ids: data.user_ids,
        });
        toast.success('Смена обновлена');
      } else {
        await workshiftsApi.create(data);
        toast.success('Смена создана');
      }

      await fetchData();
      setIsModalOpen(false);
      setEditing(null);
    } catch (e) {
      console.error(e);
      toast.error('Ошибка сохранения смены');
      throw e;
    }
  };

  const handleGenerate = async (data: any) => {
    try {
      await workshiftsApi.generate(data);
      await fetchData();
      toast.success('Расписание успешно сгенерировано');
    } catch (e) {
      console.error(e);
      toast.error('Ошибка при генерации расписания');
      throw e;
    }
  };

  const handleDelete = async (pk: number) => {
    const ok = await confirm({
      title: 'Удаление смены',
      message: 'Удалить смену?',
      confirmText: 'Удалить',
      cancelText: 'Отмена',
      danger: true,
    });

    if (!ok) return;

    try {
      await workshiftsApi.delete(pk);
      await fetchData();
      toast.success('Смена удалена');
    } catch {
      toast.error('Ошибка удаления смены');
    }
  };

  const openCreate = () => {
    setEditing(null);
    setIsModalOpen(true);
  };

  const openEdit = (s: Workshift) => {
    setEditing(s);
    setIsModalOpen(true);
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const days = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const offset = firstDay === 0 ? 6 : firstDay - 1;
    return { days, offset };
  };

  const changeMonth = (dir: number) => {
    setCalendarMonth((prev) => {
      const d = new Date(prev);
      d.setMonth(d.getMonth() + dir);
      return d;
    });
  };

  const hasShiftOnDay = (date: Date) => {
    return shifts.some((s) => {
      const d = new Date(s.shift_start);
      return (
        d.getDate() === date.getDate() &&
        d.getMonth() === date.getMonth() &&
        d.getFullYear() === date.getFullYear()
      );
    });
  };

  const renderShiftBlock = (s: Workshift) => {
    const layoutInfo = shiftsLayout.get(s.pk_workshift);
    if (!layoutInfo) return null;

    const { column, totalColumns, colorIndex } = layoutInfo;
    const start = new Date(s.shift_start);
    const end = s.shift_end
      ? new Date(s.shift_end)
      : new Date(start.getTime() + 8 * 3600_000);

    const startHour = start.getHours() + start.getMinutes() / 60;
    let endHour = end.getHours() + end.getMinutes() / 60;
    if (endHour <= startHour) endHour += 24;

    const duration = Math.max(endHour - startHour, 0.5);
    const top = (startHour - START_HOUR) * HOUR_HEIGHT;
    const height = duration * HOUR_HEIGHT;

    const color = SHIFT_COLORS[colorIndex % SHIFT_COLORS.length];
    const colWidth = 100 / totalColumns;
    const left = column * colWidth;
    const width = colWidth - 1;

    const fmt = (d: Date) =>
      d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

    const firstUser = s.schedules?.[0]?.user;
    const staffCount = s.schedules?.length ?? 0;

    return (
      <div
        key={s.pk_workshift}
        className="sh-shift-block"
        style={{
          top: `${top}px`,
          height: `${Math.max(height, 44)}px`,
          left: `${left}%`,
          width: `${width}%`,
          backgroundColor: color.bg,
          borderLeft: `4px solid ${color.border}`,
        }}
        onClick={() => openEdit(s)}
        title="Нажмите для редактирования"
      >
        <div className="sh-shift-block__header">
          <span className="sh-shift-block__time" style={{ color: color.text }}>
            {fmt(start)} — {fmt(end)}
          </span>
          <button
            className="sh-shift-block__delete"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(s.pk_workshift);
            }}
            title="Удалить"
          >
            ✕
          </button>
        </div>

        {height > 50 && (
          <div className="sh-shift-block__staff">
            {firstUser ? (
              <>
                <span className="sh-shift-block__person" style={{ color: color.text }}>
                  {firstUser.lastname} {firstUser.firstname?.charAt(0)}.
                </span>
                {firstUser.role?.role_title && (
                  <span className="sh-shift-block__role">{firstUser.role.role_title}</span>
                )}
                {staffCount > 1 && (
                  <span className="sh-shift-block__more" style={{ color: color.text }}>
                    +{staffCount - 1}
                  </span>
                )}
              </>
            ) : (
              <span className="sh-shift-block__empty">Нет сотрудников</span>
            )}
          </div>
        )}

        {height > 80 && staffCount > 0 && (
          <div className="sh-shift-block__avatars">
            {s.schedules?.slice(0, 3).map((sch) => (
              <span
                key={sch.fk_user}
                className="sh-shift-block__avatar"
                style={{ backgroundColor: color.border, borderColor: color.bg }}
                title={`${sch.user?.firstname} ${sch.user?.lastname}`}
              >
                {sch.user?.firstname?.charAt(0)}
                {sch.user?.lastname?.charAt(0)}
              </span>
            ))}
            {staffCount > 3 && (
              <span
                className="sh-shift-block__avatar sh-shift-block__avatar--more"
                style={{ backgroundColor: color.border }}
              >
                +{staffCount - 3}
              </span>
            )}
          </div>
        )}

        {s.active === 1 && <div className="sh-shift-block__active-dot" title="Активна" />}
      </div>
    );
  };

  const renderCalendar = () => {
    const { days, offset } = getDaysInMonth(calendarMonth);
    const cells = [];

    for (let i = 0; i < offset; i++) {
      cells.push(<div key={`e-${i}`} className="sh-cal-cell sh-cal-cell--empty" />);
    }

    for (let d = 1; d <= days; d++) {
      const date = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), d);

      const isSelected =
        date.getDate() === selectedDate.getDate() &&
        date.getMonth() === selectedDate.getMonth() &&
        date.getFullYear() === selectedDate.getFullYear();

      const isToday = new Date().toDateString() === date.toDateString();
      const hasDot = hasShiftOnDay(date);

      cells.push(
        <div
          key={d}
          className={`sh-cal-cell ${isSelected ? 'sh-cal-cell--selected' : ''} ${
            isToday ? 'sh-cal-cell--today' : ''
          }`}
          onClick={() => setSelectedDate(date)}
        >
          {d}
          {hasDot && <span className="sh-cal-cell__dot" />}
        </div>
      );
    }

    const monthName = calendarMonth.toLocaleString('ru-RU', {
      month: 'long',
      year: 'numeric',
    });

    return (
      <div className="sh-calendar">
        <div className="sh-calendar__nav">
          <button onClick={() => changeMonth(-1)}>‹</button>
          <span className="sh-calendar__title">
            {monthName.charAt(0).toUpperCase() + monthName.slice(1)}
          </span>
          <button onClick={() => changeMonth(1)}>›</button>
        </div>

        <div className="sh-calendar__weekdays">
          {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        <div className="sh-calendar__grid">{cells}</div>
      </div>
    );
  };

  const isToday = selectedDate.toDateString() === new Date().toDateString();
  const nowOffset =
    (currentTime.getHours() + currentTime.getMinutes() / 60 - START_HOUR) * HOUR_HEIGHT;

  if (loading) {
    return (
      <div className="sh-container">
        <div className="sh-timeline">
          <div className="sh-skeleton-header" />
          <div className="sh-skeleton-body">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="sh-skeleton-row" />
            ))}
          </div>
        </div>

        <div className="sh-sidebar">
          <div className="sh-skeleton-calendar" />
        </div>
      </div>
    );
  }

  return (
    <div className="sh-container">
      <div className="sh-timeline">
        <div className="sh-timeline__header">
          <div>
            <h2 className="sh-timeline__date">
              {selectedDate.toLocaleDateString('ru-RU', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </h2>
            <p className="sh-timeline__count">
              {dayShifts.length}{' '}
              {dayShifts.length === 1 ? 'смена' : dayShifts.length < 5 ? 'смены' : 'смен'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              className="sh-btn-add"
              onClick={() => setIsGenModalOpen(true)}
              style={{ background: 'var(--accent-hover, #3f51b5)' }}
            >
              ⚡ Автогенерация
            </button>

            <button className="sh-btn-add" onClick={openCreate}>
              + Смена
            </button>
          </div>
        </div>

        <div className="sh-timeline__body">
          {HOURS.map((hour) => (
            <div key={hour} className="sh-time-slot" style={{ height: HOUR_HEIGHT }}>
              <div className="sh-time-label">{String(hour).padStart(2, '0')}:00</div>
              <div className="sh-time-line" />
            </div>
          ))}

          <div className="sh-shifts-layer">
            {dayShifts.map((s) => renderShiftBlock(s))}

            {isToday &&
              nowOffset >= 0 &&
              nowOffset <= HOURS_COUNT * HOUR_HEIGHT && (
                <div className="sh-current-time-line" style={{ top: `${nowOffset}px` }}>
                  <div className="sh-current-time-dot" />
                </div>
              )}
          </div>

          {dayShifts.length === 0 && (
            <div className="sh-timeline-empty">
              <p>Нет смен на этот день</p>
              <button className="sh-btn-add" onClick={openCreate}>
                Создать смену
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="sh-sidebar">
        {renderCalendar()}

        <button className="sh-btn-create" onClick={openCreate}>
          + Добавить смену
        </button>

        <div className="sh-section">
          <h3 className="sh-section__title">
            Сейчас на смене
            {activeStaff.length > 0 && (
              <span className="sh-section__badge">{activeStaff.length}</span>
            )}
          </h3>

          {activeStaff.length === 0 ? (
            <p className="sh-section__empty">Нет активных смен</p>
          ) : (
            <div className="sh-staff-list-sidebar">
              {activeStaff.map((person) => (
                <div key={person.pk_user} className="sh-staff-chip">
                  <span className="sh-staff-chip__avatar">
                    {person.firstname?.[0]}
                    {person.lastname?.[0]}
                  </span>
                  <span className="sh-staff-chip__name">
                    {person.lastname} {person.firstname}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <ShiftModal
          shift={editing}
          initialDate={selectedDate}
          onSubmit={handleSubmit}
          onClose={() => {
            setIsModalOpen(false);
            setEditing(null);
          }}
        />
      )}

      {isGenModalOpen && (
        <GenerateShiftsModal
          onSubmit={handleGenerate}
          onClose={() => setIsGenModalOpen(false)}
        />
      )}
    </div>
  );
};
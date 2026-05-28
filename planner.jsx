import { useState, useEffect, useCallback } from "react";

// ─── Constants ────────────────────────────────────────────────────────────────
const STATUS_COLORS = { "진행중": "#6366f1", "완료": "#22c55e", "취소": "#ef4444", "지연": "#f59e0b" };
const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
const LS_TODOS = "planner_todos_v1";
const LS_SCHEDULES = "planner_schedules_v1";
const PRESET_COLORS = ["#6366f1","#ec4899","#f59e0b","#22c55e","#06b6d4","#ef4444","#8b5cf6","#14b8a6","#f97316","#64748b"];

// ─── Utilities ────────────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const today = () => new Date().toISOString().slice(0, 10);
const pad = (n) => String(n).padStart(2, "0");
function timeToMin(t) { const [h, m] = t.split(":").map(Number); return h * 60 + m; }
function loadLS(key, fb) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fb; } catch { return fb; } }
function saveLS(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

// ─── Shared input styles ──────────────────────────────────────────────────────
const inp = {
  width: "100%", padding: "7px 10px", border: "1.5px solid #e2e8f0", borderRadius: 7,
  fontSize: 13, color: "#0f172a", outline: "none", boxSizing: "border-box",
  fontFamily: "inherit", background: "#f8fafc", transition: "border 0.15s",
};
const ta = { ...inp, resize: "vertical", minHeight: 60, lineHeight: 1.5 };

// ─── ColorPicker ──────────────────────────────────────────────────────────────
function ColorPicker({ value, onChange }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
        {PRESET_COLORS.map(c => (
          <button key={c} onClick={() => onChange(c)}
            style={{ width: 20, height: 20, borderRadius: "50%", background: c,
              border: value === c ? "2.5px solid #1e293b" : "2px solid transparent",
              cursor: "pointer", outline: "none", flexShrink: 0 }} />
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <input type="color" value={value} onChange={e => onChange(e.target.value)}
          style={{ width: 28, height: 28, border: "none", background: "none", cursor: "pointer", borderRadius: 5 }} />
        <span style={{ fontSize: 11, color: "#64748b" }}>직접 선택</span>
      </div>
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.5)", zIndex: 1000,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background: "#fff", borderRadius: 14, width: "100%", maxWidth: 460,
        maxHeight: "88vh", overflow: "auto", boxShadow: "0 20px 50px rgba(0,0,0,0.18)",
        fontFamily: "inherit" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "16px 20px 0" }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#0f172a" }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer",
            fontSize: 20, color: "#94a3b8", lineHeight: 1, padding: "0 2px" }}>×</button>
        </div>
        <div style={{ padding: "12px 20px 20px" }}>{children}</div>
      </div>
    </div>
  );
}

function Field({ label, required, children, error }) {
  return (
    <div style={{ marginBottom: 11 }}>
      <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569",
        marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {label}{required && <span style={{ color: "#ef4444", marginLeft: 2 }}>*</span>}
      </label>
      {children}
      {error && <p style={{ margin: "3px 0 0", fontSize: 11, color: "#ef4444" }}>{error}</p>}
    </div>
  );
}

// ─── Todo Form ────────────────────────────────────────────────────────────────
function TodoForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState({
    color: initial?.color ?? "#6366f1", title: initial?.title ?? "",
    detail: initial?.detail ?? "", deadline: initial?.deadline ?? "", memo: initial?.memo ?? "",
  });
  const [errors, setErrors] = useState({});
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  function handleSave() {
    const e = {};
    if (!form.title.trim()) e.title = "제목을 입력하세요";
    if (Object.keys(e).length) { setErrors(e); return; }
    onSave({ ...form, title: form.title.trim() });
  }

  return (
    <>
      <Field label="색상"><ColorPicker value={form.color} onChange={v => set("color", v)} /></Field>
      <Field label="제목" required error={errors.title}>
        <input style={inp} value={form.title} onChange={e => set("title", e.target.value)} placeholder="할 일 제목" />
      </Field>
      <Field label="세부 내용">
        <textarea style={ta} value={form.detail} onChange={e => set("detail", e.target.value)} placeholder="세부 내용" />
      </Field>
      <Field label="마감 기한">
        <input type="date" style={inp} value={form.deadline} onChange={e => set("deadline", e.target.value)} />
      </Field>
      <Field label="메모">
        <textarea style={{ ...ta, minHeight: 50 }} value={form.memo} onChange={e => set("memo", e.target.value)} placeholder="메모" />
      </Field>
      <div style={{ display: "flex", gap: 7, marginTop: 6 }}>
        <button onClick={onClose} style={{ flex: 1, padding: "9px", border: "1.5px solid #e2e8f0", borderRadius: 8, background: "#fff", cursor: "pointer", fontSize: 13, color: "#475569" }}>취소</button>
        <button onClick={handleSave} style={{ flex: 1, padding: "9px", border: "none", borderRadius: 8, background: "#6366f1", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>저장</button>
      </div>
    </>
  );
}

// ─── Schedule Form ────────────────────────────────────────────────────────────
function ScheduleForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState({
    color: initial?.color ?? "#6366f1", title: initial?.title ?? "",
    startTime: initial?.startTime ?? "09:00", endTime: initial?.endTime ?? "10:00", memo: initial?.memo ?? "",
  });
  const [errors, setErrors] = useState({});
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  function handleSave() {
    const e = {};
    if (!form.title.trim()) e.title = "제목을 입력하세요";
    if (!form.startTime) e.startTime = "시작 시간을 입력하세요";
    if (!form.endTime) e.endTime = "종료 시간을 입력하세요";
    if (form.startTime && form.endTime && timeToMin(form.endTime) <= timeToMin(form.startTime))
      e.endTime = "종료 시간은 시작 시간보다 늦어야 합니다";
    if (Object.keys(e).length) { setErrors(e); return; }
    onSave({ ...form, title: form.title.trim() });
  }

  return (
    <>
      <Field label="색상"><ColorPicker value={form.color} onChange={v => set("color", v)} /></Field>
      <Field label="제목" required error={errors.title}>
        <input style={inp} value={form.title} onChange={e => set("title", e.target.value)} placeholder="일정 제목" />
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <Field label="시작 시간" required error={errors.startTime}>
          <input type="time" style={inp} value={form.startTime} onChange={e => set("startTime", e.target.value)} />
        </Field>
        <Field label="종료 시간" required error={errors.endTime}>
          <input type="time" style={inp} value={form.endTime} onChange={e => set("endTime", e.target.value)} />
        </Field>
      </div>
      <Field label="메모">
        <textarea style={{ ...ta, minHeight: 60 }} value={form.memo} onChange={e => set("memo", e.target.value)} placeholder="메모" />
      </Field>
      <div style={{ display: "flex", gap: 7, marginTop: 6 }}>
        <button onClick={onClose} style={{ flex: 1, padding: "9px", border: "1.5px solid #e2e8f0", borderRadius: 8, background: "#fff", cursor: "pointer", fontSize: 13, color: "#475569" }}>취소</button>
        <button onClick={handleSave} style={{ flex: 1, padding: "9px", border: "none", borderRadius: 8, background: "#6366f1", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>저장</button>
      </div>
    </>
  );
}

// ─── Todo Detail ──────────────────────────────────────────────────────────────
function TodoDetail({ todo, onUpdate, onDelete, onClose }) {
  const [editing, setEditing] = useState(false);
  function handleSave(data) { onUpdate({ ...todo, ...data, updatedAt: new Date().toISOString() }); setEditing(false); }

  if (editing) return (
    <Modal title="할 일 수정" onClose={() => setEditing(false)}>
      <TodoForm initial={todo} onSave={handleSave} onClose={() => setEditing(false)} />
    </Modal>
  );

  return (
    <Modal title="할 일 상세" onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <div style={{ width: 13, height: 13, borderRadius: "50%", background: todo.color, flexShrink: 0 }} />
        <h4 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#0f172a" }}>{todo.title}</h4>
      </div>
      {todo.detail && <InfoRow label="세부 내용" value={todo.detail} />}
      {todo.deadline && <InfoRow label="마감 기한" value={todo.deadline} />}
      {todo.memo && <InfoRow label="메모" value={todo.memo} />}
      <div style={{ marginBottom: 16 }}>
        <p style={{ margin: "0 0 3px", fontSize: 11, fontWeight: 600, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em" }}>상태</p>
        <span style={{ fontSize: 13, fontWeight: 600, color: STATUS_COLORS[todo.status] ?? "#6366f1" }}>{todo.status}</span>
      </div>
      <div style={{ display: "flex", gap: 7 }}>
        <button onClick={() => setEditing(true)} style={{ flex: 1, padding: "9px", border: "1.5px solid #6366f1", borderRadius: 8, background: "#fff", color: "#6366f1", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>수정하기</button>
        <button onClick={() => { if (window.confirm("삭제하시겠습니까?")) { onDelete(todo.id); onClose(); } }}
          style={{ flex: 1, padding: "9px", border: "none", borderRadius: 8, background: "#ef4444", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>삭제하기</button>
      </div>
    </Modal>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <p style={{ margin: "0 0 3px", fontSize: 11, fontWeight: 600, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
      <p style={{ margin: 0, fontSize: 13, color: "#334155", lineHeight: 1.6 }}>{value}</p>
    </div>
  );
}

// ─── Schedule Detail ──────────────────────────────────────────────────────────
function ScheduleDetail({ schedule, onUpdate, onDelete, onClose }) {
  const [editing, setEditing] = useState(false);
  function handleSave(data) { onUpdate({ ...schedule, ...data, updatedAt: new Date().toISOString() }); setEditing(false); }

  return (
    <Modal title="일정 상세" onClose={onClose}>
      {editing ? (
        <ScheduleForm initial={schedule} onSave={handleSave} onClose={() => setEditing(false)} />
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <div style={{ width: 13, height: 13, borderRadius: 4, background: schedule.color, flexShrink: 0 }} />
            <h4 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#0f172a" }}>{schedule.title}</h4>
          </div>
          <InfoRow label="시간" value={`${schedule.startTime} – ${schedule.endTime}`} />
          {schedule.memo && <InfoRow label="메모" value={schedule.memo} />}
          <div style={{ display: "flex", gap: 7, marginTop: 6 }}>
            <button onClick={() => setEditing(true)} style={{ flex: 1, padding: "9px", border: "1.5px solid #6366f1", borderRadius: 8, background: "#fff", color: "#6366f1", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>수정하기</button>
            <button onClick={() => { if (window.confirm("삭제하시겠습니까?")) { onDelete(schedule.id); onClose(); } }}
              style={{ flex: 1, padding: "9px", border: "none", borderRadius: 8, background: "#ef4444", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>삭제하기</button>
          </div>
        </>
      )}
    </Modal>
  );
}

// ─── Calendar ─────────────────────────────────────────────────────────────────
// Dots: max 4 per row, max 5 rows = 20 total; overflow shows "+N"
const DOTS_PER_ROW = 4;
const MAX_ROWS = 5;
const MAX_DOTS = DOTS_PER_ROW * MAX_ROWS; // 20

function Calendar({ selectedDate, onSelectDate, todos }) {
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
  const todayStr = today();
  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i);

  function prevMonth() { if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); } else setViewMonth(m => m - 1); }
  function nextMonth() { if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); } else setViewMonth(m => m + 1); }

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const todosByDate = {};
  todos.forEach(t => {
    if (!todosByDate[t.date]) todosByDate[t.date] = [];
    todosByDate[t.date].push(t);
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10, flexShrink: 0 }}>
        <button onClick={prevMonth}
          style={{ background: "none", border: "none", cursor: "pointer", fontSize: 17, color: "#475569",
            padding: "2px 5px", borderRadius: 6, lineHeight: 1 }}>‹</button>
        <select value={viewYear} onChange={e => setViewYear(+e.target.value)}
          style={{ border: "1.5px solid #e2e8f0", borderRadius: 7, padding: "4px 6px",
            fontSize: 13, fontWeight: 700, color: "#0f172a", background: "#fff", cursor: "pointer" }}>
          {years.map(y => <option key={y} value={y}>{y}년</option>)}
        </select>
        <select value={viewMonth} onChange={e => setViewMonth(+e.target.value)}
          style={{ border: "1.5px solid #e2e8f0", borderRadius: 7, padding: "4px 6px",
            fontSize: 13, fontWeight: 700, color: "#0f172a", background: "#fff", cursor: "pointer" }}>
          {Array.from({ length: 12 }, (_, i) => i).map(m =>
            <option key={m} value={m}>{m + 1}월</option>)}
        </select>
        <button onClick={nextMonth}
          style={{ background: "none", border: "none", cursor: "pointer", fontSize: 17, color: "#475569",
            padding: "2px 5px", borderRadius: 6, lineHeight: 1 }}>›</button>
      </div>

      {/* Day-of-week headers */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: 3, flexShrink: 0 }}>
        {DAYS.map((d, i) => (
          <div key={d} style={{ textAlign: "center", fontSize: 11, fontWeight: 700,
            color: i === 0 ? "#ef4444" : i === 6 ? "#6366f1" : "#94a3b8",
            padding: "3px 0", letterSpacing: "0.03em" }}>{d}</div>
        ))}
      </div>

      {/* Date cells – flex rows so height distributes evenly */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, gap: 2 }}>
        {/* Group cells into rows of 7 */}
        {Array.from({ length: cells.length / 7 }, (_, rowIdx) => (
          <div key={rowIdx} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", flex: 1, gap: 1 }}>
            {cells.slice(rowIdx * 7, rowIdx * 7 + 7).map((d, colIdx) => {
              if (!d) return <div key={`e${rowIdx}-${colIdx}`} />;
              const dateStr = `${viewYear}-${pad(viewMonth + 1)}-${pad(d)}`;
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;
              const dayTodos = todosByDate[dateStr] || [];
              const visibleDots = dayTodos.slice(0, MAX_DOTS);
              const extra = dayTodos.length - MAX_DOTS;
              const isSun = (firstDay + d - 1) % 7 === 0;
              const isSat = (firstDay + d - 1) % 7 === 6;

              // Build rows of dots (max 4 per row)
              const dotRows = [];
              for (let i = 0; i < visibleDots.length; i += DOTS_PER_ROW) {
                dotRows.push(visibleDots.slice(i, i + DOTS_PER_ROW));
              }

              return (
                <button key={dateStr} onClick={() => onSelectDate(dateStr)}
                  style={{
                    border: "none", borderRadius: 8, padding: "3px 2px 4px", cursor: "pointer",
                    background: isSelected ? "#6366f1" : isToday ? "#eef2ff" : "transparent",
                    display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
                    transition: "background 0.12s", outline: "none", width: "100%", height: "100%",
                    minHeight: 0,
                  }}>
                  <span style={{
                    fontSize: 15, fontWeight: isSelected || isToday ? 700 : 500, lineHeight: 1.3,
                    color: isSelected ? "#fff" : isToday ? "#6366f1" : isSun ? "#ef4444" : isSat ? "#6366f1" : "#1e293b",
                  }}>{d}</span>
                  {dotRows.length > 0 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 2, alignItems: "center" }}>
                      {dotRows.map((row, ri) => (
                        <div key={ri} style={{ display: "flex", gap: 2, justifyContent: "center" }}>
                          {row.map((t, ti) => (
                            <div key={ti} style={{
                              width: 7, height: 7, borderRadius: "50%", flexShrink: 0,
                              background: isSelected ? "rgba(255,255,255,0.85)" : t.color,
                            }} />
                          ))}
                        </div>
                      ))}
                      {extra > 0 && (
                        <span style={{ fontSize: 9, fontWeight: 700, lineHeight: 1,
                          color: isSelected ? "rgba(255,255,255,0.8)" : "#94a3b8" }}>+{extra}</span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Todo List ────────────────────────────────────────────────────────────────
function TodoList({ date, todos, onAdd, onUpdate, onDelete }) {
  const [showForm, setShowForm] = useState(false);
  const [detailTodo, setDetailTodo] = useState(null);
  const [delayTarget, setDelayTarget] = useState(null);
  const [delayDate, setDelayDate] = useState("");

  function handleAdd(data) {
    const now = new Date().toISOString();
    onAdd({ ...data, id: uid(), date, status: "진행중", createdAt: now, updatedAt: now });
    setShowForm(false);
  }

  function handleStatusChange(todo, newStatus) {
    if (newStatus === "취소") {
      if (!window.confirm("취소하면 해당 항목이 삭제됩니다. 계속하시겠습니까?")) return;
      onDelete(todo.id); return;
    }
    if (newStatus === "지연") { setDelayTarget(todo); setDelayDate(""); return; }
    onUpdate({ ...todo, status: newStatus, updatedAt: new Date().toISOString() });
  }

  function handleDelayMove() {
    if (!delayDate) return;
    onUpdate({ ...delayTarget, date: delayDate, status: "지연", updatedAt: new Date().toISOString() });
    setDelayTarget(null);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      {/* Section header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
        marginBottom: 7, flexShrink: 0 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b",
          textTransform: "uppercase", letterSpacing: "0.07em" }}>할 일</span>
        <button onClick={() => setShowForm(true)}
          style={{ width: 24, height: 24, borderRadius: "50%", background: "#6366f1", border: "none",
            color: "#fff", fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center",
            justifyContent: "center", lineHeight: 1, flexShrink: 0 }}>+</button>
      </div>

      {/* Scrollable list */}
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
        {todos.length === 0 ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
            minHeight: 40 }}>
            <p style={{ margin: 0, fontSize: 12, color: "#cbd5e1" }}>등록된 할 일이 없습니다</p>
          </div>
        ) : todos.map(todo => (
          <div key={todo.id} style={{
            display: "flex", alignItems: "center", gap: 7, padding: "6px 9px",
            borderRadius: 8, background: "#f8fafc", border: "1.5px solid #f1f5f9",
            opacity: todo.status === "완료" ? 0.52 : 1, flexShrink: 0,
          }}>
            <div style={{ width: 9, height: 9, borderRadius: "50%", background: todo.color, flexShrink: 0 }} />
            <span onClick={() => setDetailTodo(todo)} style={{
              flex: 1, fontSize: 13, color: "#0f172a", cursor: "pointer",
              textDecoration: todo.status === "완료" ? "line-through" : "none",
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>{todo.title}</span>
            <select value={todo.status} onChange={e => handleStatusChange(todo, e.target.value)}
              style={{ fontSize: 11, border: "1.5px solid #e2e8f0", borderRadius: 5, padding: "1px 3px",
                color: STATUS_COLORS[todo.status], fontWeight: 600, background: "#fff", cursor: "pointer",
                flexShrink: 0 }}>
              {Object.keys(STATUS_COLORS).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        ))}
      </div>

      {/* Delay UI */}
      {delayTarget && (
        <div style={{ marginTop: 6, padding: "8px 10px", background: "#fffbeb", borderRadius: 8,
          border: "1.5px solid #fde68a", flexShrink: 0 }}>
          <p style={{ margin: "0 0 6px", fontSize: 11, color: "#92400e", fontWeight: 600 }}>
            "{delayTarget.title}" 이동할 날짜 선택
          </p>
          <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
            <input type="date" value={delayDate} onChange={e => setDelayDate(e.target.value)} min={date}
              style={{ ...inp, flex: 1, fontSize: 12 }} />
            <button onClick={handleDelayMove} disabled={!delayDate}
              style={{ padding: "5px 10px", background: delayDate ? "#f59e0b" : "#e2e8f0", border: "none",
                borderRadius: 6, color: delayDate ? "#fff" : "#94a3b8", fontSize: 12, fontWeight: 700,
                cursor: delayDate ? "pointer" : "default", flexShrink: 0 }}>이동</button>
            <button onClick={() => setDelayTarget(null)}
              style={{ padding: "4px 6px", background: "none", border: "none", color: "#94a3b8",
                cursor: "pointer", fontSize: 14, flexShrink: 0 }}>×</button>
          </div>
        </div>
      )}

      {showForm && <Modal title="할 일 추가" onClose={() => setShowForm(false)}>
        <TodoForm onSave={handleAdd} onClose={() => setShowForm(false)} />
      </Modal>}
      {detailTodo && (
        <TodoDetail todo={detailTodo}
          onUpdate={t => { onUpdate(t); setDetailTodo(t); }}
          onDelete={id => { onDelete(id); setDetailTodo(null); }}
          onClose={() => setDetailTodo(null)} />
      )}
    </div>
  );
}

// ─── Timetable Grid ───────────────────────────────────────────────────────────
function TimetableGrid({ startHour, schedules, onClickSchedule }) {
  const hours = Array.from({ length: 12 }, (_, i) => startHour + i);
  const minOffsets = [0, 10, 20, 30, 40, 50];
  const tableStart = startHour * 60;
  const tableEnd = tableStart + 12 * 60;

  // Build cell → schedules map
  const cellMap = {};
  schedules.forEach(s => {
    const sm = timeToMin(s.startTime), em = timeToMin(s.endTime);
    if (sm >= tableEnd || em <= tableStart) return;
    hours.forEach(h => {
      minOffsets.forEach((m, ci) => {
        const cs = h * 60 + m, ce = cs + 10;
        if (sm < ce && em > cs) {
          const key = `${h}-${ci}`;
          if (!cellMap[key]) cellMap[key] = [];
          cellMap[key].push(s);
        }
      });
    });
  });

  // First visible cell per schedule (where title is shown)
  const firstCellOf = {};
  schedules.forEach(s => {
    const sm = timeToMin(s.startTime), em = timeToMin(s.endTime);
    if (sm >= tableEnd || em <= tableStart) return;
    const vis = Math.max(sm, tableStart);
    const h = Math.floor(vis / 60);
    const ci = Math.floor((vis % 60) / 10);
    firstCellOf[s.id] = `${h}-${ci}`;
  });

  return (
    <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
      <colgroup>
        <col style={{ width: 32 }} />
        {minOffsets.map(m => <col key={m} />)}
      </colgroup>
      <thead>
        <tr style={{ background: "#f8fafc" }}>
          <th style={{ padding: "3px 2px", borderBottom: "1.5px solid #e2e8f0" }} />
          {minOffsets.map(m => (
            <th key={m} style={{
              fontSize: 10, color: "#94a3b8", fontWeight: 700,
              padding: "3px 2px", textAlign: "center",
              borderBottom: "1.5px solid #e2e8f0", borderLeft: "1px solid #e8edf2",
            }}>
              :{pad(m)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {hours.map(h => (
          <tr key={h}>
            <td style={{
              fontSize: 11, fontWeight: 600, color: "#64748b",
              textAlign: "center", verticalAlign: "middle",
              background: "#f8fafc", borderBottom: "1px solid #f0f3f7",
              lineHeight: "22px", padding: 0,
            }}>
              {pad(h)}
            </td>
            {minOffsets.map((m, ci) => {
              const key = `${h}-${ci}`;
              const covering = cellMap[key] || [];
              const main = covering[0];
              const isFirst = main && firstCellOf[main.id] === key;
              return (
                <td key={ci}
                  onClick={() => main && onClickSchedule(main)}
                  style={{
                    height: 22, padding: "1px 2px",
                    background: main ? main.color + "30" : "transparent",
                    borderBottom: "1px solid #f0f3f7",
                    borderLeft: "1px solid #e8edf2",
                    cursor: main ? "pointer" : "default",
                    overflow: "hidden",
                    transition: "opacity 0.12s",
                  }}
                  onMouseEnter={e => { if (main) e.currentTarget.style.opacity = "0.7"; }}
                  onMouseLeave={e => { e.currentTarget.style.opacity = "1"; }}
                >
                  {isFirst && (
                    <span style={{
                      fontSize: 9, fontWeight: 700, color: main.color,
                      whiteSpace: "nowrap", overflow: "hidden",
                      textOverflow: "ellipsis", display: "block", lineHeight: "20px",
                    }}>
                      {main.title}
                    </span>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ─── Timetable ────────────────────────────────────────────────────────────────
function Timetable({ date, schedules, onAdd, onUpdate, onDelete }) {
  const [showForm, setShowForm] = useState(false);
  const [detailSchedule, setDetailSchedule] = useState(null);

  function handleAdd(data) {
    const now = new Date().toISOString();
    onAdd({ ...data, id: uid(), date, createdAt: now, updatedAt: now });
    setShowForm(false);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      {/* Section header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
        marginBottom: 6, flexShrink: 0 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b",
          textTransform: "uppercase", letterSpacing: "0.07em" }}>타임테이블</span>
        <button onClick={() => setShowForm(true)}
          style={{ width: 24, height: 24, borderRadius: "50%", background: "#6366f1", border: "none",
            color: "#fff", fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center",
            justifyContent: "center", lineHeight: 1, flexShrink: 0 }}>+</button>
      </div>

      {/* Two grid tables side by side 50/50 */}
      <div style={{ flex: 1, display: "flex", minHeight: 0, gap: 0, overflow: "hidden" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
          <p style={{ margin: "0 0 4px", fontSize: 10, fontWeight: 700, color: "#94a3b8",
            textTransform: "uppercase", letterSpacing: "0.05em", flexShrink: 0 }}>00:00 – 12:00</p>
          <div style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
            <TimetableGrid startHour={0} schedules={schedules} onClickSchedule={setDetailSchedule} />
          </div>
        </div>
        <div style={{ width: 1, background: "#e8edf2", flexShrink: 0 }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
          <p style={{ margin: "0 0 4px 6px", fontSize: 10, fontWeight: 700, color: "#94a3b8",
            textTransform: "uppercase", letterSpacing: "0.05em", flexShrink: 0 }}>12:00 – 24:00</p>
          <div style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
            <TimetableGrid startHour={12} schedules={schedules} onClickSchedule={setDetailSchedule} />
          </div>
        </div>
      </div>

      {showForm && <Modal title="일정 추가" onClose={() => setShowForm(false)}>
        <ScheduleForm onSave={handleAdd} onClose={() => setShowForm(false)} />
      </Modal>}
      {detailSchedule && (
        <ScheduleDetail schedule={detailSchedule}
          onUpdate={s => { onUpdate(s); setDetailSchedule(s); }}
          onDelete={id => { onDelete(id); setDetailSchedule(null); }}
          onClose={() => setDetailSchedule(null)} />
      )}
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [todos, setTodos] = useState(() => loadLS(LS_TODOS, []));
  const [schedules, setSchedules] = useState(() => loadLS(LS_SCHEDULES, []));
  const [selectedDate, setSelectedDate] = useState(today);

  useEffect(() => { saveLS(LS_TODOS, todos); }, [todos]);
  useEffect(() => { saveLS(LS_SCHEDULES, schedules); }, [schedules]);

  const addTodo = useCallback(t => setTodos(p => [...p, t]), []);
  const updateTodo = useCallback(t => setTodos(p => p.map(x => x.id === t.id ? t : x)), []);
  const deleteTodo = useCallback(id => setTodos(p => p.filter(x => x.id !== id)), []);
  const addSchedule = useCallback(s => setSchedules(p => [...p, s]), []);
  const updateSchedule = useCallback(s => setSchedules(p => p.map(x => x.id === s.id ? s : x)), []);
  const deleteSchedule = useCallback(id => setSchedules(p => p.filter(x => x.id !== id)), []);

  const dayTodos = todos.filter(t => t.date === selectedDate);
  const daySchedules = schedules.filter(s => s.date === selectedDate);

  return (
    <div className="app-root">
      {/* App Bar */}
      <header className="app-bar">
        <div style={{ width: 28, height: 28, background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
          borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0 }}>
          <span style={{ color: "#fff", fontSize: 14 }}>📅</span>
        </div>
        <h1 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a",
          letterSpacing: "-0.02em" }}>Planner</h1>
      </header>

      {/* Main: 40 / 60 split */}
      <main className="app-main">
        {/* Left 40%: Calendar */}
        <aside className="panel-left">
          <Calendar selectedDate={selectedDate} onSelectDate={setSelectedDate} todos={todos} />
        </aside>

        {/* Right 60%: Todo + Timetable */}
        <section className="panel-right">
          {/* Date badge */}
          <div className="date-bar">
            <span style={{ fontSize: 13, fontWeight: 700, color: "#6366f1",
              letterSpacing: "0.02em" }}>{selectedDate}</span>
          </div>

          {/* Todo (fixed 38%) */}
          <div className="todo-panel">
            <TodoList date={selectedDate} todos={dayTodos}
              onAdd={addTodo} onUpdate={updateTodo} onDelete={deleteTodo} />
          </div>

          {/* Timetable (remaining) */}
          <div className="tt-panel">
            <Timetable date={selectedDate} schedules={daySchedules}
              onAdd={addSchedule} onUpdate={updateSchedule} onDelete={deleteSchedule} />
          </div>
        </section>
      </main>

      <style>{`
        *, *::before, *::after { box-sizing: border-box; }
        html, body { margin: 0; padding: 0; height: 100%; overflow: hidden; }
        #root { height: 100%; }
        body { font-family: 'Pretendard', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif; background: #f1f5f9; }
        select, input, textarea, button { font-family: inherit; }

        /* Scrollbar */
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #d1d9e6; border-radius: 99px; }
        input:focus, textarea:focus, select:focus { border-color: #6366f1 !important; outline: none; }

        /* Layout */
        .app-root {
          height: 100vh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .app-bar {
          background: #fff;
          border-bottom: 1.5px solid #e8edf2;
          padding: 9px 18px;
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
          height: 46px;
        }
        .app-main {
          flex: 1;
          display: grid;
          grid-template-columns: 40% 60%;
          overflow: hidden;
          min-height: 0;
        }
        .panel-left {
          background: #fff;
          border-right: 1.5px solid #e8edf2;
          padding: 14px 14px 12px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          min-height: 0;
        }
        .panel-right {
          display: flex;
          flex-direction: column;
          overflow: hidden;
          min-height: 0;
          background: #f8fafc;
        }
        .date-bar {
          background: #fff;
          border-bottom: 1.5px solid #e8edf2;
          padding: 8px 16px;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          flex-shrink: 0;
          height: 36px;
        }
        /* Todo panel: fixed at 38% of remaining height */
        .todo-panel {
          flex: 0 0 38%;
          padding: 10px 16px 8px;
          overflow: hidden;
          border-bottom: 1.5px solid #e8edf2;
          display: flex;
          flex-direction: column;
          background: #fff;
          min-height: 0;
        }
        /* Timetable panel: takes the rest */
        .tt-panel {
          flex: 1;
          padding: 10px 16px 10px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          min-height: 0;
          background: #fff;
        }

        /* ── Responsive ── */
        @media (max-width: 768px) {
          html, body { overflow: auto; }
          #root { height: auto; }
          .app-root { height: auto; min-height: 100vh; overflow: visible; }
          .app-main {
            grid-template-columns: 1fr !important;
            overflow: visible;
          }
          .panel-left {
            border-right: none;
            border-bottom: 1.5px solid #e8edf2;
            min-height: 420px;
            height: 420px;
          }
          .panel-right {
            height: auto;
            overflow: visible;
          }
          .todo-panel {
            flex: none;
            height: auto;
            max-height: 320px;
            overflow: hidden;
          }
          .tt-panel {
            flex: none;
            height: 540px;
            overflow: hidden;
          }
        }
      `}</style>
    </div>
  );
}

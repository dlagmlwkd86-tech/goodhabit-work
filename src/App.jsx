import { useState, useEffect, useCallback, useRef } from "react";

const CATS = {
  member: { label: "회원관리", icon: "👥", color: "#2563EB", bg: "#EFF6FF" },
  coach: { label: "코치관리", icon: "🏋️", color: "#059669", bg: "#ECFDF5" },
  marketing: { label: "마케팅", icon: "📣", color: "#D97706", bg: "#FFFBEB" },
  operation: { label: "운영", icon: "⚙️", color: "#7C3AED", bg: "#F5F3FF" },
};
const PRI = {
  high: { label: "긴급", color: "#fff", bg: "#DC2626" },
  mid: { label: "보통", color: "#92400E", bg: "#FDE68A" },
  low: { label: "낮음", color: "#6B7280", bg: "#F3F4F6" },
};
const RECUR_LABELS = { none: "없음", weekly: "매주", biweekly: "격주", monthly: "매월" };

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const today = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const dday = (d) => { if (!d) return null; const diff = Math.ceil((new Date(d) - new Date(today())) / 86400000); return diff; };
const ddayLabel = (d) => { const n = dday(d); if (n === null) return ""; if (n < 0) return `D+${Math.abs(n)}`; if (n === 0) return "D-Day"; return `D-${n}`; };
const ddayColor = (d) => { const n = dday(d); if (n === null) return "#999"; if (n <= 0) return "#DC2626"; if (n <= 3) return "#EA580C"; if (n <= 7) return "#D97706"; return "#6B7280"; };

const DEFAULT = [
  { id:"t1", title:"4월 만료 회원 재등록 캠페인", cat:"member", pri:"high", due:"2026-04-05", memo:"", open:true, recur:"none",
    subs:[{id:"s1",t:"만료 예정 회원 리스트 추출",done:false},{id:"s2",t:"개별 연락 (카톡/전화)",done:false},{id:"s3",t:"재등록 혜택 안내문 작성",done:false},{id:"s4",t:"재등록 결과 집계",done:false}],
    comments:[]},
  { id:"t2", title:"미출석 회원 이탈 방지", cat:"member", pri:"mid", due:"", memo:"", open:true, recur:"none",
    subs:[{id:"s5",t:"2주 이상 미출석 회원 파악",done:false},{id:"s6",t:"안부 연락 + 복귀 유도",done:false},{id:"s7",t:"연락 결과 기록",done:false}],
    comments:[]},
  { id:"t3", title:"4월 코치 스케줄 확정", cat:"coach", pri:"high", due:"2026-03-31", memo:"", open:true, recur:"none",
    subs:[{id:"s8",t:"코치별 희망 시간 취합",done:false},{id:"s9",t:"수업 시간표 초안 작성",done:false},{id:"s10",t:"코치 확인 후 확정 공지",done:false}],
    comments:[]},
  { id:"t4", title:"HYROX 클래스 운영 점검", cat:"coach", pri:"mid", due:"", memo:"", open:true, recur:"none",
    subs:[{id:"s11",t:"FITR 프로그래밍 업데이트 확인",done:false},{id:"s12",t:"참여 회원 피드백 수집",done:false},{id:"s13",t:"장비 상태 점검",done:false}],
    comments:[]},
  { id:"t5", title:"4월 인스타그램 콘텐츠", cat:"marketing", pri:"mid", due:"2026-04-01", memo:"", open:true, recur:"none",
    subs:[{id:"s14",t:"4월 콘텐츠 캘린더 작성",done:false},{id:"s15",t:"촬영 소재 리스트업",done:false},{id:"s16",t:"1주차 콘텐츠 제작·업로드",done:false}],
    comments:[]},
  { id:"t6", title:"네이버플레이스 SEO 관리", cat:"marketing", pri:"mid", due:"", memo:"", open:true, recur:"weekly",
    subs:[{id:"s17",t:"키워드 순위 체크",done:false},{id:"s18",t:"만족 회원 리뷰 요청",done:false},{id:"s19",t:"블로그 포스트 1건 작성",done:false}],
    comments:[]},
  { id:"t7", title:"벤스러닝센터 협업 이벤트", cat:"marketing", pri:"high", due:"2026-03-31", memo:"3/31 청라호수공원 러닝", open:true, recur:"none",
    subs:[{id:"s20",t:"참가자 최종 확인",done:false},{id:"s21",t:"당일 준비물·동선 체크",done:false},{id:"s22",t:"이벤트 후 콘텐츠 업로드",done:false}],
    comments:[]},
  { id:"t8", title:"3월 매출·지출 정산", cat:"operation", pri:"high", due:"2026-04-03", memo:"", open:true, recur:"monthly",
    subs:[{id:"s23",t:"매출 데이터 정리",done:false},{id:"s24",t:"지출 내역 대조",done:false},{id:"s25",t:"정산 보고서 작성",done:false}],
    comments:[]},
  { id:"t9", title:"시설·장비 정기 점검", cat:"operation", pri:"low", due:"", memo:"", open:true, recur:"weekly",
    subs:[{id:"s26",t:"운동기구 안전 점검",done:false},{id:"s27",t:"소모품 재고 확인 및 발주",done:false},{id:"s28",t:"청소·위생 상태 체크",done:false}],
    comments:[]},
];

/* ─── Enhanced AI ─── */
async function callAnthropic(prompt) {
  const res = await fetch("/.netlify/functions/anthropic", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.error || "요청에 실패했습니다.");
  }

  return data.text || "응답을 불러올 수 없습니다.";
}

async function getAI(task) {
  const c = CATS[task.cat];
  const subList = task.subs.map((s, i) => `${i + 1}. [${s.done ? "✅완료" : "⬜미완료"}] ${s.t}`).join("\n");
  const prompt = `당신은 그룹PT 센터 "좋은습관PT 청라점"의 베테랑 매니저입니다.
현장 코치 선용에게 실행 지시를 내려야 합니다.

[선용 코치 특성]
- 성실하지만 기획력·기억력·자기주도성이 부족
- 추상적 조언은 못 알아듣고, "지금 이걸 해라"는 명확한 지시가 통함
- 시간 단위로 쪼개줘야 실행함 (예: "15분이면 됩니다")

[과제 정보]
- 분야: ${c.label}
- 과제명: ${task.title}
- 우선순위: ${PRI[task.pri].label}
- 마감: ${task.due || "미정"} ${task.due ? `(${ddayLabel(task.due)})` : ""}
${task.memo ? `- 메모: ${task.memo}` : ""}
- 세부과제:
${subList}

[답변 규칙 — 반드시 준수]
1. 미완료 세부과제 중 지금 바로 해야 할 것 1개를 콕 찍어주세요
2. 예상 소요시간을 알려주세요 (예: "약 10분")
3. 실행 전 준비할 것이 있으면 알려주세요
4. 해당 과제 유형에 맞는 실전 템플릿이나 멘트를 제공하세요
   - 회원 연락 과제 → 실제 카톡/전화 멘트 예시
   - 콘텐츠 과제 → 캡션·해시태그 예시
   - 정산 과제 → 체크 항목 리스트
   - 기타 → 해당 업무에 맞는 실전 가이드
5. 흔히 빠뜨리는 실수 1가지를 경고해주세요

총 6~8줄. 존댓말. 마크다운 없이 일반 텍스트. 번호 매기지 마세요.
"~하세요" 형태의 직접 지시로 작성하세요.`;

  return callAnthropic(prompt);
}

async function getWeeklyReview(tasks) {
  const summary = tasks.map(t => {
    const c = CATS[t.cat]; const done = t.subs.filter(s => s.done).length; const total = t.subs.length;
    return `- [${c.label}] ${t.title} (${done}/${total} 완료, 우선순위: ${PRI[t.pri].label}, 마감: ${t.due || "미정"})`;
  }).join("\n");

  const prompt = `당신은 그룹PT 센터 "좋은습관PT 청라점"의 운영 어드바이저입니다.
아래는 현재 전체 과제 현황입니다. 주간 리뷰를 작성하세요.

${summary}

[작성 규칙]
1. 이번 주 성과: 완료율이 높은 과제 칭찬 (1~2줄)
2. 주의 필요: 지연되거나 진행이 느린 과제 지적 (1~2줄)  
3. 다음 주 최우선: 지금 가장 집중해야 할 과제 1~2개 추천 (1~2줄)
4. 한 마디 응원 (1줄)

총 6~8줄. 존댓말. 마크다운·번호 없이 일반 텍스트.
코치가 읽기 편하게 따뜻하지만 명확한 톤으로 작성하세요.`;

  return callAnthropic(prompt);
}

/* ─── SubNode ─── */
function SubNode({ sub, isLast, color, onToggle, onDelete }) {
  return (
    <div style={{ display: "flex", alignItems: "stretch", minHeight: 38 }}>
      <div style={{ width: 28, position: "relative", flexShrink: 0 }}>
        <div style={{ position: "absolute", left: 13, top: 0, bottom: isLast ? "50%" : 0, width: 2, background: color + "25" }} />
        <div style={{ position: "absolute", left: 13, top: "50%", width: 12, height: 2, background: color + "25" }} />
        <div style={{ position: "absolute", left: 22, top: "50%", transform: "translate(-50%,-50%)", width: 7, height: 7, borderRadius: "50%", background: sub.done ? color : "#fff", border: `2px solid ${sub.done ? color : color + "50"}`, transition: "all 0.2s", zIndex: 1 }} />
      </div>
      <div onClick={() => onToggle(sub.id)} style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, padding: "6px 10px 6px 6px", borderRadius: 8, cursor: "pointer" }}>
        <div style={{ width: 18, height: 18, borderRadius: 5, flexShrink: 0, border: `2px solid ${sub.done ? "#34D399" : "#D1D5DB"}`, background: sub.done ? "#34D399" : "#fff", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s" }}>
          {sub.done && <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M2.5 6L5 8.5L9.5 3.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        </div>
        <span style={{ flex: 1, fontSize: 13.5, fontWeight: 500, color: sub.done ? "#B0B0B0" : "#1F2937", textDecoration: sub.done ? "line-through" : "none", lineHeight: 1.4 }}>{sub.t}</span>
        <button onClick={(e) => { e.stopPropagation(); onDelete(sub.id); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#E0E0E0", fontSize: 12, padding: "0 2px" }}>✕</button>
      </div>
    </div>
  );
}

/* ─── Comment Section ─── */
function Comments({ comments, onAdd, color }) {
  const [text, setText] = useState("");
  const [role, setRole] = useState("owner");
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [comments.length]);

  const submit = () => {
    if (!text.trim()) return;
    onAdd({ id: uid(), role, text: text.trim(), time: new Date().toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }), confirmed: false });
    setText("");
  };

  return (
    <div style={{ padding: "10px 14px 12px", borderTop: "1px solid #F3F4F6", background: "#FAFBFC" }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: "#6B7280", marginBottom: 8 }}>💬 코멘트</div>
      <div style={{ maxHeight: 200, overflowY: "auto", marginBottom: 8 }}>
        {comments.length === 0 && <div style={{ fontSize: 12, color: "#C0C0C0", padding: "8px 0" }}>아직 코멘트가 없습니다</div>}
        {comments.map((c) => (
          <div key={c.id} style={{ display: "flex", gap: 8, marginBottom: 8, flexDirection: c.role === "owner" ? "row" : "row-reverse" }}>
            <div style={{
              maxWidth: "80%", padding: "8px 12px", borderRadius: 12, fontSize: 13, lineHeight: 1.5,
              background: c.role === "owner" ? "#E0E7FF" : "#F0FDF4",
              borderTopLeftRadius: c.role === "owner" ? 4 : 12,
              borderTopRightRadius: c.role === "owner" ? 12 : 4,
            }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: c.role === "owner" ? "#4338CA" : "#059669", marginBottom: 2 }}>
                {c.role === "owner" ? "👤 대표" : "🏋️ 선용"}
              </div>
              {c.text}
              <div style={{ fontSize: 10, color: "#999", marginTop: 3, textAlign: "right" }}>{c.time}</div>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <select value={role} onChange={e => setRole(e.target.value)}
          style={{ padding: "7px 6px", borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12, fontFamily: "inherit", background: "#fff", color: "#555" }}>
          <option value="owner">👤 대표</option>
          <option value="coach">🏋️ 선용</option>
        </select>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="지시사항 또는 확인 메시지..."
          onKeyDown={e => { if (e.key === "Enter") submit(); }}
          style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 13, fontFamily: "inherit", outline: "none", background: "#fff" }} />
        <button onClick={submit} style={{ padding: "7px 14px", borderRadius: 8, border: "none", background: color, color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>전송</button>
      </div>
    </div>
  );
}

/* ─── Task Tree ─── */
function TaskTree({ task, onChange, onDelete }) {
  const [ai, setAi] = useState(null);
  const [aiLoad, setAiLoad] = useState(false);
  const [panel, setPanel] = useState(null); // 'ai' | 'comments' | null
  const [adding, setAdding] = useState(false);
  const [newSub, setNewSub] = useState("");

  const cat = CATS[task.cat];
  const overdue = task.due && dday(task.due) !== null && dday(task.due) < 0;
  const done = task.subs.filter(s => s.done).length;
  const total = task.subs.length;
  const pct = total === 0 ? 0 : Math.round(done / total * 100);
  const allDone = total > 0 && done === total;

  const toggleSub = (sid) => onChange({ ...task, subs: task.subs.map(s => s.id === sid ? { ...s, done: !s.done } : s) });
  const delSub = (sid) => onChange({ ...task, subs: task.subs.filter(s => s.id !== sid) });
  const addSub = () => { if (!newSub.trim()) return; onChange({ ...task, subs: [...task.subs, { id: uid(), t: newSub.trim(), done: false }] }); setNewSub(""); setAdding(false); };
  const addComment = (c) => onChange({ ...task, comments: [...(task.comments || []), c] });

  const doAI = async () => {
    if (panel === "ai") { setPanel(null); return; }
    setPanel("ai");
    if (ai) return;
    setAiLoad(true);
    try { setAi(await getAI(task)); } catch { setAi("네트워크 오류"); }
    setAiLoad(false);
  };
  const reAI = async () => { setAiLoad(true); try { setAi(await getAI(task)); } catch { setAi("오류"); } setAiLoad(false); };

  const unreadComments = (task.comments || []).length;

  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{
        background: allDone ? "#F0FDF4" : "#fff", borderRadius: 14, overflow: "hidden",
        border: `1.5px solid ${allDone ? "#BBF7D0" : overdue && !allDone ? "#FECACA" : "#E5E7EB"}`,
        boxShadow: overdue && !allDone ? "0 0 0 1px #FCA5A5" : "0 1px 3px rgba(0,0,0,0.03)",
        opacity: allDone ? 0.55 : 1, transition: "all 0.25s",
      }}>
        {/* Header */}
        <div onClick={() => onChange({ ...task, open: !task.open })} style={{ display: "flex", alignItems: "center", gap: 0, cursor: "pointer", padding: "14px 12px 10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
            <div style={{ width: 22, height: 22, borderRadius: 6, background: cat.bg, display: "flex", alignItems: "center", justifyContent: "center", transition: "transform 0.2s", transform: task.open ? "rotate(90deg)" : "rotate(0deg)" }}>
              <svg width="9" height="9" viewBox="0 0 10 10" fill="none"><path d="M3 1L7 5L3 9" stroke={cat.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
            <div style={{ width: 4, height: 26, borderRadius: 2, background: cat.color }} />
          </div>

          <div style={{ flex: 1, minWidth: 0, marginLeft: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 14.5, fontWeight: 700, color: allDone ? "#9CA3AF" : "#111", textDecoration: allDone ? "line-through" : "none", lineHeight: 1.35 }}>{task.title}</span>
              {task.recur !== "none" && <span style={{ fontSize: 9.5, background: "#E0E7FF", color: "#4338CA", padding: "1px 6px", borderRadius: 5, fontWeight: 700 }}>🔁 {RECUR_LABELS[task.recur]}</span>}
            </div>
            <div style={{ display: "flex", gap: 4, marginTop: 5, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 10, background: cat.bg, color: cat.color, padding: "2px 6px", borderRadius: 5, fontWeight: 700 }}>{cat.icon} {cat.label}</span>
              <span style={{ fontSize: 10, background: PRI[task.pri].bg, color: PRI[task.pri].color, padding: "2px 6px", borderRadius: 5, fontWeight: 700 }}>{PRI[task.pri].label}</span>
              {task.due && (
                <span style={{ fontSize: 10.5, fontWeight: 800, color: ddayColor(task.due), background: dday(task.due) <= 0 ? "#FEE2E2" : dday(task.due) <= 3 ? "#FFF7ED" : "transparent", padding: "1px 6px", borderRadius: 5 }}>
                  {ddayLabel(task.due)}
                </span>
              )}
            </div>
          </div>

          {/* Progress ring */}
          <div style={{ position: "relative", width: 42, height: 42, flexShrink: 0 }}>
            <svg width="42" height="42" viewBox="0 0 42 42" style={{ transform: "rotate(-90deg)" }}>
              <circle cx="21" cy="21" r="17" fill="none" stroke="#F3F4F6" strokeWidth="3.5" />
              <circle cx="21" cy="21" r="17" fill="none" stroke={allDone ? "#34D399" : cat.color} strokeWidth="3.5"
                strokeDasharray={`${2 * Math.PI * 17}`} strokeDashoffset={`${2 * Math.PI * 17 * (1 - pct / 100)}`}
                strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.5s" }} />
            </svg>
            <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10.5, fontWeight: 800, color: allDone ? "#059669" : "#374151" }}>{done}/{total}</span>
          </div>
        </div>

        {/* Memo */}
        {task.memo && <div style={{ margin: "0 12px 6px 48px", padding: "5px 10px", background: "#FAFAFA", borderRadius: 7, fontSize: 12, color: "#6B7280", borderLeft: `3px solid ${cat.color}25` }}>📝 {task.memo}</div>}

        {/* Sub-tasks tree */}
        {task.open && (
          <div style={{ paddingLeft: 32, paddingRight: 8, paddingBottom: 2 }}>
            {task.subs.map((sub, i) => (
              <SubNode key={sub.id} sub={sub} isLast={i === task.subs.length - 1 && !adding} color={cat.color} onToggle={toggleSub} onDelete={delSub} />
            ))}
            {adding ? (
              <div style={{ display: "flex", alignItems: "center", minHeight: 36 }}>
                <div style={{ width: 28, position: "relative", flexShrink: 0 }}>
                  <div style={{ position: "absolute", left: 13, top: 0, bottom: "50%", width: 2, background: cat.color + "25" }} />
                  <div style={{ position: "absolute", left: 13, top: "50%", width: 12, height: 2, background: cat.color + "25" }} />
                  <div style={{ position: "absolute", left: 22, top: "50%", transform: "translate(-50%,-50%)", width: 7, height: 7, borderRadius: "50%", background: "#fff", border: `2px dashed ${cat.color}50`, zIndex: 1 }} />
                </div>
                <div style={{ flex: 1, display: "flex", gap: 5, marginLeft: 4, padding: "3px 0" }}>
                  <input value={newSub} onChange={e => setNewSub(e.target.value)} placeholder="세부과제..."
                    onKeyDown={e => { if (e.key === "Enter") addSub(); if (e.key === "Escape") { setAdding(false); setNewSub(""); } }}
                    autoFocus style={{ flex: 1, padding: "6px 10px", borderRadius: 8, border: `1.5px solid ${cat.color}35`, fontSize: 13, fontFamily: "inherit", outline: "none", background: "#FAFAFA" }} />
                  <button onClick={addSub} style={{ padding: "5px 10px", borderRadius: 7, border: "none", background: cat.color, color: "#fff", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>추가</button>
                </div>
              </div>
            ) : (
              <div style={{ paddingLeft: 28 }}>
                <button onClick={() => setAdding(true)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, color: "#C0C0C0", fontFamily: "inherit", padding: "4px 0", fontWeight: 600 }}>
                  <span style={{ display: "inline-flex", width: 16, height: 16, borderRadius: 4, border: "1.5px dashed #D1D5DB", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#D1D5DB", marginRight: 4, verticalAlign: "middle" }}>+</span>
                  세부과제
                </button>
              </div>
            )}
          </div>
        )}

        {/* Action bar */}
        <div style={{ display: "flex", borderTop: "1px solid #F3F4F6", marginTop: 4 }}>
          <ActBtn onClick={doAI} active={panel === "ai"} icon="💡" label="AI 조언" />
          <div style={{ width: 1, background: "#F3F4F6" }} />
          <ActBtn onClick={() => setPanel(panel === "comments" ? null : "comments")} active={panel === "comments"} icon="💬" label={`코멘트${unreadComments > 0 ? ` ${unreadComments}` : ""}`} />
          <div style={{ width: 1, background: "#F3F4F6" }} />
          <button onClick={() => { if (confirm("삭제?")) onDelete(task.id); }} style={{ padding: "9px 12px", border: "none", cursor: "pointer", fontSize: 12, color: "#DEDEDE", fontFamily: "inherit", background: "transparent" }}>🗑</button>
        </div>

        {/* AI Panel */}
        {panel === "ai" && (
          <div style={{ padding: "12px 14px 14px", borderTop: "1px solid #FEF3C7", background: "linear-gradient(180deg,#FFFBEB,#FFFDFA)" }}>
            {aiLoad ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#D97706", fontSize: 13, padding: "6px 0" }}>
                <span style={{ display: "inline-block", animation: "sp 1s linear infinite" }}>⏳</span> 실행 가이드 작성 중...
                <style>{`@keyframes sp{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: "#92400E" }}>💡 실행 가이드</span>
                  <button onClick={reAI} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 11, color: "#D97706", fontFamily: "inherit", fontWeight: 600 }}>🔄 다시</button>
                </div>
                <div style={{ fontSize: 13, color: "#44403C", lineHeight: 1.85, whiteSpace: "pre-wrap", padding: "12px 14px", background: "#fff", borderRadius: 10, border: "1px solid #FDE68A" }}>{ai}</div>
              </>
            )}
          </div>
        )}

        {/* Comments Panel */}
        {panel === "comments" && <Comments comments={task.comments || []} onAdd={addComment} color={cat.color} />}
      </div>
    </div>
  );
}

function ActBtn({ onClick, active, icon, label }) {
  return (
    <button onClick={onClick} style={{
      flex: 1, padding: "9px 0", border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600,
      fontFamily: "inherit", background: active ? "#F8FAFC" : "transparent",
      color: active ? "#475569" : "#C0C0C0", display: "flex", alignItems: "center", justifyContent: "center", gap: 3,
    }}>{icon} {label}</button>
  );
}

/* ─── App ─── */
export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [nf, setNf] = useState({ title: "", cat: "member", pri: "mid", due: "", memo: "", subsText: "", recur: "none" });
  const [review, setReview] = useState(null);
  const [reviewLoad, setReviewLoad] = useState(false);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("gh-tree-v2");
      if (saved) setTasks(JSON.parse(saved));
      else setTasks(DEFAULT);
    } catch {
      setTasks(DEFAULT);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem("gh-tree-v2", JSON.stringify(tasks));
    } catch {
      // ignore storage write errors
    }
  }, [tasks, loaded]);

  const upd = useCallback((t) => setTasks(p => p.map(x => x.id === t.id ? t : x)), []);
  const del = useCallback((id) => setTasks(p => p.filter(x => x.id !== id)), []);

  const add = () => {
    if (!nf.title.trim()) return;
    const subs = nf.subsText.split("\n").map(s => s.trim()).filter(Boolean).map(s => ({ id: uid(), t: s, done: false }));
    setTasks(p => [...p, { id: uid(), title: nf.title.trim(), cat: nf.cat, pri: nf.pri, due: nf.due, memo: nf.memo, open: true, recur: nf.recur, subs, comments: [] }]);
    setNf({ title: "", cat: "member", pri: "mid", due: "", memo: "", subsText: "", recur: "none" });
    setShowAdd(false);
  };

  const doReview = async () => {
    setShowReview(true);
    if (review) return;
    setReviewLoad(true);
    try { setReview(await getWeeklyReview(tasks)); } catch { setReview("오류가 발생했습니다."); }
    setReviewLoad(false);
  };
  const reReview = async () => { setReviewLoad(true); try { setReview(await getWeeklyReview(tasks)); } catch { setReview("오류"); } setReviewLoad(false); };

  // Today's focus: tasks due within 3 days or overdue, not all done
  const focusTasks = tasks.filter(t => {
    if (!t.due) return false;
    const d = dday(t.due);
    const allD = t.subs.length > 0 && t.subs.every(s => s.done);
    return d !== null && d <= 3 && !allD;
  }).sort((a, b) => dday(a.due) - dday(b.due));

  const list = (filter === "all" ? [...tasks] : tasks.filter(t => t.cat === filter))
    .sort((a, b) => {
      const ad = a.subs.length > 0 && a.subs.every(s => s.done), bd = b.subs.length > 0 && b.subs.every(s => s.done);
      if (ad !== bd) return ad ? 1 : -1;
      const p = { high: 0, mid: 1, low: 2 }; if (p[a.pri] !== p[b.pri]) return p[a.pri] - p[b.pri];
      if (a.due && b.due) return a.due.localeCompare(b.due);
      return a.due ? -1 : 1;
    });

  const totalS = tasks.reduce((a, t) => a + t.subs.length, 0);
  const doneS = tasks.reduce((a, t) => a + t.subs.filter(s => s.done).length, 0);
  const pct = totalS === 0 ? 0 : Math.round(doneS / totalS * 100);

  if (!loaded) return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "'Pretendard',sans-serif", color: "#999" }}>로딩 중...</div>;

  return (
    <div style={{ minHeight: "100vh", background: "#F4F6F8", fontFamily: "'Pretendard',-apple-system,BlinkMacSystemFont,sans-serif" }}>
      <link href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" rel="stylesheet" />

      {/* Header */}
      <div style={{ background: "linear-gradient(135deg,#0F172A,#1E293B)", padding: "20px 16px 16px", color: "#fff" }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <span style={{ fontSize: 18, fontWeight: 800 }}>좋은습관PT</span>
              <span style={{ fontSize: 10, background: "rgba(255,255,255,0.1)", padding: "2px 9px", borderRadius: 20, marginLeft: 8 }}>청라점</span>
            </div>
            <button onClick={() => setShowAdd(true)} style={{ padding: "9px 16px", borderRadius: 10, border: "none", background: "#3B82F6", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>+ 과제</button>
          </div>
          {/* Progress */}
          <div style={{ marginTop: 12, background: "rgba(255,255,255,0.06)", borderRadius: 10, padding: "10px 14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "#CBD5E1" }}>전체 진행률</span>
              <span style={{ fontSize: 13, fontWeight: 800 }}>{pct}% <span style={{ fontWeight: 400, color: "#64748B", fontSize: 11 }}>({doneS}/{totalS})</span></span>
            </div>
            <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
              <div style={{ height: "100%", borderRadius: 3, width: `${pct}%`, background: "linear-gradient(90deg,#3B82F6,#60A5FA)", transition: "width 0.5s" }} />
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 600, margin: "0 auto", padding: "0 12px" }}>

        {/* ⏰ Today's Focus */}
        {focusTasks.length > 0 && (
          <div style={{ margin: "14px 0 6px", background: "linear-gradient(135deg,#FFF7ED,#FFFBEB)", border: "1.5px solid #FDE68A", borderRadius: 14, padding: "14px 14px 10px" }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: "#92400E", marginBottom: 10, display: "flex", alignItems: "center", gap: 5 }}>
              ⏰ 오늘의 집중 과제
              <span style={{ fontSize: 10, fontWeight: 600, color: "#D97706", background: "#FEF3C7", padding: "1px 7px", borderRadius: 10 }}>D-3 이내</span>
            </div>
            {focusTasks.map(t => {
              const cat = CATS[t.cat]; const d = t.subs.filter(s => s.done).length; const tot = t.subs.length;
              const nextSub = t.subs.find(s => !s.done);
              return (
                <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid #FDE68A50" }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: ddayColor(t.due), minWidth: 40, textAlign: "center", background: dday(t.due) <= 0 ? "#FEE2E2" : "#FFF", padding: "3px 6px", borderRadius: 6 }}>{ddayLabel(t.due)}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#1F2937", lineHeight: 1.3 }}>{t.title}</div>
                    {nextSub && <div style={{ fontSize: 11.5, color: "#D97706", marginTop: 2 }}>→ 다음: {nextSub.t}</div>}
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: cat.color, flexShrink: 0 }}>{d}/{tot}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* 📊 Weekly Review button */}
        <div style={{ margin: "10px 0 6px" }}>
          <button onClick={doReview} style={{
            width: "100%", padding: "12px", borderRadius: 12, border: "1.5px solid #E0E7FF", background: showReview ? "#EEF2FF" : "#fff",
            cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            fontSize: 13, fontWeight: 700, color: "#4338CA", transition: "all 0.2s",
          }}>
            📊 주간 리뷰 {showReview ? "(접기)" : "보기"}
          </button>
        </div>

        {showReview && (
          <div style={{ background: "#fff", border: "1.5px solid #E0E7FF", borderRadius: 14, padding: "16px", marginBottom: 8 }}>
            {reviewLoad ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#4338CA", fontSize: 13, padding: "8px 0" }}>
                <span style={{ display: "inline-block", animation: "sp 1s linear infinite" }}>⏳</span> 주간 리뷰 분석 중...
                <style>{`@keyframes sp{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 800, color: "#312E81" }}>📊 주간 리뷰</span>
                  <button onClick={reReview} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 11, color: "#4338CA", fontFamily: "inherit", fontWeight: 600 }}>🔄 다시</button>
                </div>
                <div style={{ fontSize: 13, color: "#374151", lineHeight: 1.85, whiteSpace: "pre-wrap" }}>{review}</div>
              </>
            )}
          </div>
        )}

        {/* Filters */}
        <div style={{ display: "flex", gap: 5, padding: "8px 0 10px", overflowX: "auto", alignItems: "center" }}>
          <Pill active={filter === "all"} onClick={() => setFilter("all")} color="#475569">전체 {tasks.length}</Pill>
          {Object.entries(CATS).map(([k, v]) => (
            <Pill key={k} active={filter === k} onClick={() => setFilter(filter === k ? "all" : k)} color={v.color}>{v.icon} {v.label}</Pill>
          ))}
          <span style={{ flex: 1 }} />
          <button onClick={() => setTasks(p => p.map(t => ({ ...t, open: true })))} title="모두 펼치기" style={tinyBtn}>▼</button>
          <button onClick={() => setTasks(p => p.map(t => ({ ...t, open: false })))} title="모두 접기" style={tinyBtn}>▲</button>
        </div>

        {/* Task tree */}
        <div style={{ paddingBottom: 24 }}>
          {list.length === 0 && <div style={{ textAlign: "center", padding: 48, color: "#B0B0B0", fontSize: 14 }}>등록된 과제가 없습니다</div>}
          {list.map(t => <TaskTree key={t.id} task={t} onChange={upd} onDelete={del} />)}
        </div>

        <div style={{ display: "flex", justifyContent: "center", padding: "0 0 36px" }}>
          <button onClick={() => { if (confirm("초기 데이터로 리셋?")) { setTasks(DEFAULT); setReview(null); } }}
            style={{ fontSize: 11, padding: "5px 14px", borderRadius: 8, border: "1px solid #E5E7EB", background: "#fff", color: "#B0B0B0", cursor: "pointer", fontFamily: "inherit" }}>🔄 초기화</button>
        </div>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 999 }}
          onClick={e => { if (e.target === e.currentTarget) setShowAdd(false); }}>
          <div style={{ background: "#fff", borderRadius: "22px 22px 0 0", padding: "24px 20px 34px", width: "100%", maxWidth: 500, boxShadow: "0 -10px 40px rgba(0,0,0,0.12)", maxHeight: "88vh", overflowY: "auto" }}>
            <div style={{ width: 36, height: 4, borderRadius: 2, background: "#D1D5DB", margin: "0 auto 18px" }} />
            <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 14 }}>새 과제 추가</div>

            <label style={lbl}>과제명</label>
            <input value={nf.title} onChange={e => setNf(p => ({ ...p, title: e.target.value }))} placeholder="예: 4월 회원 재등록 캠페인" style={inp} />

            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ flex: 1 }}><label style={lbl}>분야</label>
                <select value={nf.cat} onChange={e => setNf(p => ({ ...p, cat: e.target.value }))} style={inp}>
                  {Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
                </select></div>
              <div style={{ flex: 1 }}><label style={lbl}>우선순위</label>
                <select value={nf.pri} onChange={e => setNf(p => ({ ...p, pri: e.target.value }))} style={inp}>
                  <option value="high">🔴 긴급</option><option value="mid">🟡 보통</option><option value="low">⚪ 낮음</option>
                </select></div>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ flex: 1 }}><label style={lbl}>마감일</label>
                <input type="date" value={nf.due} onChange={e => setNf(p => ({ ...p, due: e.target.value }))} style={inp} /></div>
              <div style={{ flex: 1 }}><label style={lbl}>반복</label>
                <select value={nf.recur} onChange={e => setNf(p => ({ ...p, recur: e.target.value }))} style={inp}>
                  <option value="none">없음</option><option value="weekly">매주</option><option value="biweekly">격주</option><option value="monthly">매월</option>
                </select></div>
            </div>

            <label style={lbl}>세부과제 <span style={{ fontWeight: 400, color: "#bbb" }}>(한 줄에 하나씩)</span></label>
            <textarea value={nf.subsText} onChange={e => setNf(p => ({ ...p, subsText: e.target.value }))}
              placeholder={"대상 리스트 추출\n개별 연락\n결과 집계"} style={{ ...inp, minHeight: 80, resize: "vertical" }} />

            <label style={lbl}>메모</label>
            <input value={nf.memo} onChange={e => setNf(p => ({ ...p, memo: e.target.value }))} placeholder="참고사항" style={inp} />

            <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
              <button onClick={() => setShowAdd(false)} style={{ flex: 1, padding: "12px", borderRadius: 12, border: "1px solid #E5E7EB", background: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", color: "#888" }}>취소</button>
              <button onClick={add} style={{ flex: 1, padding: "12px", borderRadius: 12, border: "none", background: "#1E293B", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>추가</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Pill({ active, onClick, color, children }) {
  return (
    <button onClick={onClick} style={{
      padding: "6px 11px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 11.5, fontWeight: 700,
      fontFamily: "'Pretendard',sans-serif", whiteSpace: "nowrap",
      background: active ? color : "#fff", color: active ? "#fff" : "#888",
      boxShadow: active ? `0 2px 8px ${color}30` : "0 1px 2px rgba(0,0,0,0.04)",
    }}>{children}</button>
  );
}

const lbl = { display: "block", fontSize: 12, fontWeight: 600, color: "#6B7280", marginBottom: 4, marginTop: 12 };
const inp = { width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #E5E7EB", fontSize: 14, fontFamily: "'Pretendard',sans-serif", outline: "none", boxSizing: "border-box", background: "#F9FAFB" };
const tinyBtn = { width: 28, height: 28, borderRadius: 7, border: "1px solid #E5E7EB", background: "#fff", cursor: "pointer", fontSize: 10, color: "#aaa", display: "flex", alignItems: "center", justifyContent: "center" };

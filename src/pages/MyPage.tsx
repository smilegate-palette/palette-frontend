import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth/AuthContext";
import { getToken } from "@/lib/auth/token";
import { deleteUser, updateUser, UserUpdatePayload } from "@/lib/api/auth";

// 회원 정보 수정 화면 (Figma node 176:609 데스크탑 / 176:930 모바일 / 176:771 풀스크린)
// 닉네임·아이디(이메일)·비밀번호는 각 "변경" 버튼으로 한 줄씩 수정, 회원 탈퇴는 "신청" 버튼.
type Field = "username" | "email" | "password";

const FIELD_LABELS: Record<Field, string> = {
  username: "닉네임",
  email: "아이디",
  password: "비밀번호",
};

export default function MyPage() {
  const { isLoggedIn, userId, email, username, role, login, logout } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Field | null>(null);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!isLoggedIn || !userId) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-palette-muted">
        로그인 후 이용할 수 있어요.{" "}
        <Link to="/login" className="font-semibold text-palette-accent">
          로그인하기
        </Link>
      </div>
    );
  }

  const display: Record<Field, string> = {
    username: username || "이름",
    email: email || "",
    password: "********",
  };

  const startEdit = (field: Field) => {
    setEditing(field);
    setValue(field === "password" ? "" : display[field]);
    setMessage(null);
    setError(null);
  };

  const save = async () => {
    if (!editing) return;
    const next = value.trim();
    if (!next) {
      setError(`${FIELD_LABELS[editing]}을(를) 입력해주세요.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload: UserUpdatePayload = { [editing]: next };
      await updateUser(userId, payload);
      const token = getToken();
      if (token && editing !== "password") {
        login(
          token,
          editing === "email" ? next : email ?? "",
          userId,
          role ?? undefined,
          editing === "username" ? next : username ?? undefined
        );
      }
      setMessage(`${FIELD_LABELS[editing]}이(가) 변경되었어요.`);
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "변경에 실패했어요. 잠시 후 다시 시도해주세요.");
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteUser(userId);
      logout();
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "탈퇴 신청에 실패했어요. 잠시 후 다시 시도해주세요.");
      setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  };

  const rowClass = "flex items-center justify-between gap-3 border-b border-palette-border py-4 md:py-6";
  const btnClass =
    "shrink-0 rounded-lg bg-palette-accent px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50 md:px-6 md:py-2 md:text-sm";

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-6 md:py-12">
      <h1 className="mb-4 text-lg font-bold md:mb-8 md:text-2xl">회원 정보</h1>

      <div className="border-t border-palette-border">
        {(Object.keys(FIELD_LABELS) as Field[]).map((field) => (
          <div key={field} className={rowClass}>
            <span className="w-16 shrink-0 text-sm font-semibold md:w-28 md:text-base">
              {FIELD_LABELS[field]}
            </span>
            {editing === field ? (
              <input
                autoFocus
                type={field === "password" ? "password" : field === "email" ? "email" : "text"}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={field === "password" ? "새 비밀번호" : undefined}
                className="min-w-0 flex-1 rounded-lg bg-palette-section px-3 py-2 text-sm outline-none md:text-base"
              />
            ) : (
              <span className="min-w-0 flex-1 truncate text-sm text-palette-muted md:text-base">
                {display[field]}
              </span>
            )}
            {editing === field ? (
              <button type="button" onClick={save} disabled={busy} className={btnClass}>
                저장
              </button>
            ) : (
              <button type="button" onClick={() => startEdit(field)} disabled={busy} className={btnClass}>
                변경
              </button>
            )}
          </div>
        ))}

        <div className={rowClass}>
          <span className="flex-1 text-sm font-semibold md:text-base">회원 탈퇴</span>
          <button type="button" onClick={() => setConfirmDelete(true)} disabled={busy} className={btnClass}>
            신청
          </button>
        </div>
      </div>

      {message && <p className="mt-4 text-sm text-palette-accent">{message}</p>}
      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

      <div className="mt-8 flex justify-center md:mt-12">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="rounded-xl bg-palette-accent px-10 py-3 text-sm font-semibold text-white shadow-strong md:text-base"
        >
          확인
        </button>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-strong">
            <p className="text-sm md:text-base">정말 탈퇴하시겠어요? 탈퇴 후에는 되돌릴 수 없어요.</p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg bg-palette-section px-6 py-2 text-sm font-semibold"
              >
                취소
              </button>
              <button
                type="button"
                onClick={withdraw}
                disabled={busy}
                className="rounded-lg bg-palette-accent px-6 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                탈퇴
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Các cách đăng nhập. Server quyết định quyền; form này chỉ gửi dữ liệu. */
import { useState, type FormEvent } from 'react';
import { TextField } from '@/components/fields';
import { api, type Me } from '@/core/account';

type Props = { emailLogin?: boolean; onSignedIn: (me: Me) => void };

/** Gửi form, giữ câu báo lỗi và chặn bấm hai lần. */
function useSend() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async (event: FormEvent, work: () => Promise<void>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { send, busy, alert: error && <p role="alert">{error}</p> };
}

function EmailCodeForm({ onSignedIn }: Props) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState('');
  const { send, busy, alert } = useSend();

  const submit = (event: FormEvent) =>
    send(event, async () => {
      if (!sentTo) {
        await api('auth/code', { email });
        setSentTo(email);
        return;
      }
      await api('auth/code/login', { email: sentTo, code });
      onSignedIn(await api<Me>('me'));
    });

  return (
    <form className="card flex flex-col gap-3 p-4" onSubmit={submit}>
      <h2 className="heading-2">Nhận mã qua email</h2>
      <p className="text-muted">Dùng được cả khi quên mật khẩu. Mật khẩu cũ của email này sẽ bị bỏ.</p>
      {sentTo ? (
        <>
          <p role="status">Đã gửi mã tới {sentTo}. Mã dùng trong 10 phút.</p>
          <TextField label="Mã 6 số" value={code} onChange={setCode} maxLength={6} inputMode="numeric" autoComplete="one-time-code" required />
        </>
      ) : (
        <TextField label="Email nhận mã" type="email" value={email} onChange={setEmail} maxLength={200} autoComplete="email" required />
      )}
      {alert}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn" disabled={busy}>
          {sentTo ? 'Đăng nhập bằng mã' : 'Gửi mã'}
        </button>
        {sentTo && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setSentTo('');
              setCode('');
            }}
          >
            Đổi email hoặc gửi lại
          </button>
        )}
      </div>
    </form>
  );
}

const EMPTY = { username: '', email: '', phone: '', password: '' };

function PasswordForm({ onSignedIn }: Props) {
  const [creating, setCreating] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const { send, busy, alert } = useSend();
  const set = (key: keyof typeof EMPTY) => (value: string) => setValues({ ...values, [key]: value });

  const submit = (event: FormEvent) =>
    send(event, async () => {
      if (creating) await api('auth/register', values);
      else await api('auth/login', { id: values.username, password: values.password });
      onSignedIn(await api<Me>('me'));
    });

  return (
    <form className="card flex flex-col gap-3 p-4" onSubmit={submit}>
      <h2 className="heading-2">{creating ? 'Tạo tài khoản' : 'Dùng mật khẩu'}</h2>
      <TextField
        label={creating ? 'Tên đăng nhập' : 'Tên đăng nhập hoặc email'}
        hint={creating ? '3–30 ký tự: chữ không dấu, số, dấu chấm hoặc gạch dưới.' : undefined}
        value={values.username}
        onChange={set('username')}
        maxLength={creating ? 30 : 200}
        autoComplete="username"
        required
      />
      {creating && (
        <>
          <TextField label="Email" type="email" value={values.email} onChange={set('email')} maxLength={200} autoComplete="email" required />
          <TextField label="Số điện thoại" type="tel" value={values.phone} onChange={set('phone')} maxLength={20} autoComplete="tel" required />
        </>
      )}
      <TextField
        label="Mật khẩu"
        type="password"
        hint={creating ? 'Từ 8 ký tự.' : undefined}
        value={values.password}
        onChange={set('password')}
        maxLength={128}
        autoComplete={creating ? 'new-password' : 'current-password'}
        required
      />
      {alert}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn" disabled={busy}>
          {creating ? 'Tạo tài khoản' : 'Đăng nhập'}
        </button>
        <button type="button" className="btn" onClick={() => setCreating(!creating)}>
          {creating ? 'Tôi đã có tài khoản' : 'Tạo tài khoản mới'}
        </button>
      </div>
    </form>
  );
}

export function SignIn(props: Props) {
  return (
    <>
      <p>Đăng nhập để dùng thêm công cụ. Danh sách học sinh vẫn chỉ lưu trên máy bạn.</p>
      {/* Liên kết thường: cần tải lại trang để sang Google. */}
      <a href="/api/auth/google" className="btn btn-primary self-start">
        Đăng nhập với Google
      </a>
      {props.emailLogin && <EmailCodeForm {...props} />}
      <PasswordForm {...props} />
    </>
  );
}

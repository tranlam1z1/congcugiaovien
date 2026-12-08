import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router';
import { SelectField, TextField } from '@/components/fields';
import { api, useMe, type Me } from '@/core/account';
import { SavedList } from './SavedList';

const money = (n: number) => `${n.toLocaleString('vi-VN')} đ`;
const date = (utc: string) => new Date(`${utc.replace(' ', 'T')}Z`).toLocaleDateString('vi-VN');
const STATUS: Record<string, string> = { pending: 'Chờ thanh toán', paid: 'Đã thanh toán', refunded: 'Hoàn tiền' };

const LEVELS = [
  { value: '', label: 'Chưa chọn' },
  { value: 'mam-non', label: 'Mầm non' },
  { value: 'tieu-hoc', label: 'Tiểu học' },
  { value: 'thcs', label: 'THCS' },
  { value: 'thpt', label: 'THPT' },
];

type Profile = { school: string; level: string; subject: string };

function ProfileForm() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => {
    api<Profile>('profile').then(setProfile, (cause: Error) => setMessage(cause.message));
  }, []);

  // Chưa tải được thì không hiện ô trống, tránh bấm Lưu đè mất hồ sơ cũ.
  if (!profile) return message ? <p role="alert">{message}</p> : null;
  const set = (key: keyof Profile) => (value: string) => {
    setProfile({ ...profile, [key]: value });
    setMessage('');
  };

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        api('profile', profile).then(
          () => setMessage('Đã lưu hồ sơ.'),
          (cause: Error) => setMessage(cause.message),
        );
      }}
    >
      <h2 className="heading-2">Hồ sơ</h2>
      <p className="text-muted">Không bắt buộc.</p>
      <TextField label="Trường" value={profile.school} onChange={set('school')} maxLength={100} />
      <SelectField label="Cấp dạy" value={profile.level} onChange={set('level')} options={LEVELS} />
      <TextField label="Môn dạy" value={profile.subject} onChange={set('subject')} maxLength={100} />
      <button type="submit" className="btn self-start">
        Lưu hồ sơ
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}

export default function AccountPage() {
  const [me, setMe] = useMe();
  const [params] = useSearchParams();
  const { pathname, search } = useLocation();
  const paying = pathname === '/thanh-toan';
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [coupon, setCoupon] = useState('');
  const order = params.get('don');
  const paid = me.orders?.find((o) => String(o.code) === order)?.status === 'paid';

  // Webhook có thể tới sau khi trình duyệt quay về: hỏi lại tới khi đơn đã trả.
  useEffect(() => {
    if (!order || paid) return;
    const timer = setInterval(() => api<Me>('me').then(setMe, () => {}), 5000);
    return () => clearInterval(timer);
  }, [order, paid, setMe]);

  const act = async (work: () => Promise<void>) => {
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

  const buy = (period: 'month' | 'year') =>
    act(async () => {
      const { checkoutUrl } = await api<{ checkoutUrl: string }>('orders', { period, coupon });
      location.assign(checkoutUrl);
    });

  const trial = () =>
    act(async () => {
      await api('trial', {});
      setMe(await api<Me>('me'));
    });

  const logout = () =>
    act(async () => {
      await api('auth/logout', {});
      setMe({ user: null, config: me.config });
    });

  const { user, config } = me;
  const failure = params.get('loi');

  // Server vẫn trả PayOS về /tai-khoan?don=.
  if (order && !paying) return <Navigate to={`/thanh-toan${search}`} replace />;
  if (user && pathname === '/dang-nhap') return <Navigate to="/tai-khoan" replace />;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="heading-1">{paying ? 'Thanh toán' : pathname === '/dang-nhap' ? 'Đăng nhập' : 'Tài khoản'}</h1>
      {failure && (
        <p role="alert" className="rounded-lg border-2 border-accent bg-surface p-3">
          {failure === 'bi-khoa'
            ? 'Tài khoản đang bị khoá. Bạn gửi góp ý để được mở lại.'
            : 'Chưa đăng nhập được. Bạn thử lại nhé.'}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg border-2 border-accent bg-surface p-3">
          {error}
        </p>
      )}
      {order && <p role="status">{paid ? 'Đã nhận thanh toán. Cảm ơn bạn!' : 'Đang chờ xác nhận thanh toán…'}</p>}

      {!user ? (
        <>
          <p>Đăng nhập để dùng thêm công cụ. Danh sách học sinh vẫn chỉ lưu trên máy bạn.</p>
          {/* Liên kết thường: cần tải lại trang để sang Google. */}
          <a href="/api/auth/google" className="btn btn-primary self-start">
            Đăng nhập với Google
          </a>
        </>
      ) : (
        <>
          {!paying && (
            <div className="card flex flex-col gap-2 p-4">
              <p className="font-semibold">{user.name || user.email}</p>
              <p className="text-muted">{user.email}</p>
              <p>
                Gói <strong>{user.plan === 'pro' ? 'Pro' : 'Free'}</strong>
                {me.school ? ` theo trường ${me.school.name}` : user.plan === 'pro' && user.proUntil && `, hết hạn ${date(user.proUntil)}`}
                {user.plan === 'free' && `, đã dùng ${me.usedToday ?? 0}/${config.limitFree} lượt hôm nay`}
              </p>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn" disabled={busy} onClick={logout}>
                  Đăng xuất
                </button>
                {me.manager && (
                  <Link to="/truong" className="btn">
                    Quản lý trường
                  </Link>
                )}
                {(user.admin || user.editor) && (
                  <Link to="/admin" className="btn">
                    Mở trang quản trị
                  </Link>
                )}
              </div>
            </div>
          )}

          <section className="flex flex-col gap-3">
            <h2 className="heading-2">{user.plan === 'pro' ? 'Gia hạn Pro' : 'Nâng cấp Pro'}</h2>
            <p>Không giới hạn lượt in, không có dòng chữ chân trang. Thanh toán bằng mã VietQR.</p>
            {me.trialAvailable && (
              <button type="button" className="btn self-start" disabled={busy} onClick={trial}>
                Dùng thử Pro 7 ngày
              </button>
            )}
            <TextField label="Mã giảm giá (nếu có)" value={coupon} onChange={setCoupon} maxLength={20} />
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => buy('year')}>
                Mua 1 năm: {money(config.priceYear)}
              </button>
              <button type="button" className="btn" disabled={busy} onClick={() => buy('month')}>
                Mua 1 tháng: {money(config.priceMonth)}
              </button>
            </div>
          </section>

          {paying ? (
            <Link to="/tai-khoan" className="underline">
              Về trang tài khoản
            </Link>
          ) : (
            <>
              <ProfileForm />

              <SavedList />

              {!!me.orders?.length && (
                <section className="flex flex-col gap-3">
                  <h2 className="heading-2">Lịch sử thanh toán</h2>
                  <ul className="flex flex-col gap-2">
                    {me.orders.map((o) => (
                      <li key={o.code} className="card p-3">
                        {date(o.created_at)} · {o.period === 'year' ? '1 năm' : '1 tháng'} · {money(o.amount)} ·{' '}
                        {STATUS[o.status] ?? o.status}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

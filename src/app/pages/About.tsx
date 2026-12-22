import { useEffect, useRef, useState, type FormEvent } from 'react';
import { TextAreaField, TextField } from '@/components/fields';
import { useContent } from '@/core/content';
import { Markdown } from '@/core/Markdown';
import { SITE } from '@/core/site';

const FAQ = [
  {
    question: 'Có cần cài phần mềm không?',
    answer: 'Không. Bạn chỉ cần trình duyệt Chrome, Edge, Safari hoặc Firefox bản mới.',
  },
  {
    question: 'Danh sách học sinh có bị gửi đi đâu không?',
    answer: 'Không. Tên học sinh và file chỉ được xử lý trên máy của bạn.',
  },
  {
    question: 'In bị lệch kích thước thì làm sao?',
    answer: 'Trong hộp thoại in, chọn khổ A4, tỉ lệ 100% và tắt “Vừa với trang”.',
  },
];

const TURNSTILE_KEY: string | undefined = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};

/** Ô chống spam của Cloudflare. Mỗi token dùng một lần: đổi `key` để lấy token mới. */
function SpamCheck({ onToken }: { onToken: (token: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id: string | undefined;
    const render = () => {
      const turnstile = (window as { turnstile?: Turnstile }).turnstile;
      if (!turnstile || !box.current || id) return;
      id = turnstile.render(box.current, {
        sitekey: TURNSTILE_KEY,
        callback: onToken,
        'expired-callback': () => onToken(''),
      });
    };
    let script = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SRC}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = TURNSTILE_SRC;
      document.head.append(script);
    }
    script.addEventListener('load', render);
    render();
    return () => {
      script.removeEventListener('load', render);
      if (id) (window as { turnstile?: Turnstile }).turnstile?.remove(id);
    };
  }, [onToken]);
  return <div ref={box} />;
}

function FeedbackForm() {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const [token, setToken] = useState('');
  const [attempt, setAttempt] = useState(0);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!message.trim()) {
      setStatus('Bạn viết vài dòng nội dung rồi gửi nhé.');
      return;
    }
    if (TURNSTILE_KEY && !token) {
      setStatus('Bạn chờ ô kiểm tra chống spam chạy xong rồi bấm gửi lại nhé.');
      return;
    }
    setStatus('');
    setSending(true);
    try {
      const response = await fetch('/api/gop-y', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ subject, message, email, token }),
      });
      if (!response.ok) throw new Error(String(response.status));
      setSubject('');
      setMessage('');
      setStatus('Đã gửi góp ý. Cảm ơn bạn!');
    } catch {
      setStatus('Chưa gửi được. Nội dung vẫn còn đây, bạn kiểm tra mạng rồi bấm gửi lại.');
    } finally {
      setToken('');
      setAttempt((n) => n + 1);
      setSending(false);
    }
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={send} noValidate>
      <TextField label="Tiêu đề" value={subject} onChange={setSubject} />
      <TextAreaField
        label="Nội dung góp ý hoặc công cụ bạn muốn có"
        value={message}
        onChange={setMessage}
        hint="Đừng ghi tên học sinh."
      />
      <TextField label="Email nếu bạn muốn được trả lời (không bắt buộc)" value={email} onChange={setEmail} />
      {TURNSTILE_KEY && <SpamCheck key={attempt} onToken={setToken} />}
      {status && <p role="status">{status}</p>}
      <button type="submit" className="btn btn-primary self-start" disabled={sending}>
        {sending ? 'Đang gửi…' : 'Gửi góp ý'}
      </button>
    </form>
  );
}

export function About() {
  const { about, faq } = useContent().pages;
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h1 className="heading-1">Giới thiệu</h1>
        {about ? (
          <Markdown text={about} />
        ) : (
          <>
            <p>{SITE.description}</p>
            <p>{SITE.tagline}.</p>
          </>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="heading-2">Câu hỏi thường gặp</h2>
        {faq ? (
          <Markdown text={faq} />
        ) : (
          FAQ.map((item) => (
            <div key={item.question}>
              <h3 className="font-semibold">{item.question}</h3>
              <p>{item.answer}</p>
            </div>
          ))
        )}
      </section>

      <section id="gop-y" className="flex scroll-mt-4 flex-col gap-3">
        <h2 className="heading-2">Góp ý</h2>
        <FeedbackForm />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="heading-2">Nguồn font và biểu tượng</h2>
        <ul className="list-disc pl-6">
          <li>Font Nunito, Nunito Sans và Be Vietnam Pro, giấy phép SIL Open Font License 1.1.</li>
          <li>Biểu tượng Lucide, giấy phép ISC.</li>
        </ul>
      </section>
    </div>
  );
}

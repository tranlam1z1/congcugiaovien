import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { readDocx } from './readDocx';

export function ImportDocx({ onText }: { onText: (text: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');

  async function load(file: File) {
    setMessage('Đang đọc file…');
    try {
      const { text, skipped } = await readDocx(new Uint8Array(await file.arrayBuffer()));
      if (!text) {
        setMessage('File không có chữ nào. Nội dung đang nhập được giữ nguyên.');
        return;
      }
      onText(text);
      setMessage(
        skipped
          ? 'Đã nhập. File có công thức hoặc hình không đọc được, hãy xem lại các câu đó.'
          : 'Đã nhập. Kiểm tra dấu * trước đáp án đúng.',
      );
    } catch (error) {
      console.error(error);
      setMessage('Không đọc được file. Hãy lưu lại dạng .docx rồi chọn lại.');
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="btn" onClick={() => input.current?.click()}>
        <Upload aria-hidden className="size-5" />
        Nhập file Word
      </button>
      <input
        ref={input}
        type="file"
        accept=".docx"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Xoá để chọn lại đúng file đó vẫn nhận.
          event.target.value = '';
          if (file) void load(file);
        }}
      />
      <p role="status">{message}</p>
    </div>
  );
}

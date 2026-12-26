import { BookHeart, ChevronRight, Feather, Shuffle } from 'lucide-react';
import { Dialog } from './common';
import './memories.css';

export function Memories({
  close,
  quote,
  book,
  random,
}: {
  close: () => void;
  quote: () => void;
  book?: () => void;
  random?: () => void;
}) {
  return (
    <Dialog label="思い出をめくる" close={close} kind="small">
      <div className="dialog-body memories">
        <button onClick={quote} aria-label="あの日の自分">
          <Feather />
          <span>
            あの日の自分<small>会話に残した、あのときの言葉。</small>
          </span>
          <ChevronRight />
        </button>
        <button onClick={random} disabled={!random} aria-label="どこかの一日">
          <Shuffle />
          <span>
            どこかの一日
            <small>
              {random ? '日付を選ばず、ふと開いた一日へ。' : 'ほかの日の記録ができたら、ここから開けます。'}
            </small>
          </span>
          <ChevronRight />
        </button>
        <button onClick={book} disabled={!book} aria-label="一年を一冊に">
          <BookHeart />
          <span>
            一年を一冊に
            <small>
              {book ? '春、夏、秋、冬。季節のページをめくる。' : '最初の一日を残すと、年の本が開きます。'}
            </small>
          </span>
          <ChevronRight />
        </button>
      </div>
    </Dialog>
  );
}

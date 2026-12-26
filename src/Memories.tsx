import { ChevronRight, Feather, Shuffle } from 'lucide-react';
import { Dialog } from './common';
import './memories.css';

export function Memories({
  close,
  quote,
  random,
}: {
  close: () => void;
  quote: () => void;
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
      </div>
    </Dialog>
  );
}

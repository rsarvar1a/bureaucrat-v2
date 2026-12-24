import { Modal } from '../components/Modal';
import { setResult } from '../game/reveal';
import type { Alignment } from '../game/types';
import { apply, useGame } from '../store/games';
import { useUi } from '../store/ui';

const CHOICES: { side: Alignment | null; label: string }[] = [
  { side: 'good', label: 'Good' },
  { side: 'evil', label: 'Evil' },
  { side: null, label: 'Nothing' },
];

/** The reveal's last word: which side is written in the middle of the ring as having won, or nothing. */
export const ResultPane = () => {
  const close = useUi((state) => state.close);
  const result = useGame().reveal?.result ?? null;
  return (
    <Modal>
      <div className="result-choices">
        {CHOICES.map((choice) => (
          <button
            key={choice.label}
            className="result-choice"
            data-side={choice.side ?? undefined}
            data-on={choice.side === result || undefined}
            onClick={() => {
              apply((game) => setResult(game, choice.side));
              close();
            }}
          >
            <strong>{choice.label}</strong>
            {choice.side && <span>has won</span>}
          </button>
        ))}
      </div>
    </Modal>
  );
};

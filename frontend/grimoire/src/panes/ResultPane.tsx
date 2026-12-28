import { Modal } from '../components/Modal';
import { sideStyle } from '../components/paint';
import { setResult } from '../game/reveal';
import type { Alignment } from '../game/types';
import { apply, useGame } from '../store/games';
import { usePack } from '../store/hooks';
import { useUi } from '../store/ui';

/** The reveal's last word: which of the rulepack's sides is written in the middle of the ring as having won, or nothing. */
export const ResultPane = () => {
  const close = useUi((state) => state.close);
  const pack = usePack();
  const result = useGame().reveal?.result ?? null;
  const choices: { side: Alignment | null; label: string }[] = [
    ...pack.alignments.map((alignment) => ({ side: alignment.id, label: alignment.label })),
    { side: null, label: 'Nothing' },
  ];
  return (
    <Modal>
      <div className="result-choices">
        {choices.map((choice) => (
          <button
            key={choice.side ?? ''}
            className="result-choice"
            style={sideStyle(pack, choice.side)}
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

import { Modal } from '../components/Modal';
import { clearTable } from '../game/reduce';
import { apply } from '../store/games';
import { useUi } from '../store/ui';

/** Asks once before the tokens, reminders, bluffs and bag go. The seats stay, and Undo brings it all back. */
export const ClearPane = () => {
  const close = useUi((state) => state.close);
  return (
    <Modal title="Clear the grimoire?">
      <div className="row">
        <span className="spacer" />
        <button className="ghost" onClick={close}>
          Keep
        </button>
        <button
          className="danger"
          autoFocus
          onClick={() => {
            apply(clearTable);
            close();
          }}
        >
          Clear
        </button>
      </div>
    </Modal>
  );
};

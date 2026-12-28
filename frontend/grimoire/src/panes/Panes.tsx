import { useUi } from '../store/ui';
import { BluffPane } from './BluffPane';
import { ClearPane } from './ClearPane';
import { LibraryPane } from './LibraryPane';
import { NpcsPane } from './NpcsPane';
import { ReminderPane } from './ReminderPane';
import { ResultPane } from './ResultPane';
import { ScriptPane } from './ScriptPane';
import { SeatPane } from './SeatPane';
import { AddSeatPane, SeatsPane } from './SeatsPane';
import { SelectionPane } from './SelectionPane';
import { SettingsPane } from './SettingsPane';
import { StatePane } from './StatePane';
import { TokenPane } from './TokenPane';

/** Whichever pane is open, if any. Only one ever is. */
export const Panes = () => {
  const pane = useUi((state) => state.pane);
  switch (pane?.kind) {
    case 'seats':
      return <SeatsPane />;
    case 'addSeat':
      return <AddSeatPane />;
    case 'script':
      return <ScriptPane />;
    case 'npcs':
      return <NpcsPane />;
    case 'selection':
      return <SelectionPane />;
    case 'games':
      return <LibraryPane />;
    case 'settings':
      return <SettingsPane />;
    case 'clear':
      return <ClearPane />;
    case 'state':
      return <StatePane />;
    case 'result':
      return <ResultPane />;
    case 'seat':
      return <SeatPane key={pane.seatId} seatId={pane.seatId} />;
    case 'token':
      return <TokenPane key={pane.seatId} seatId={pane.seatId} />;
    case 'bluff':
      return <BluffPane key={pane.index} index={pane.index} />;
    case 'reminder':
      return (
        <ReminderPane
          key={`${pane.seatId}/${pane.reminderId ?? ''}`}
          seatId={pane.seatId}
          reminderId={pane.reminderId}
        />
      );
    default:
      return null;
  }
};

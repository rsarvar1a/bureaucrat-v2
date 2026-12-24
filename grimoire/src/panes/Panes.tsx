import { useUi } from '../store/ui';
import { BluffPane } from './BluffPane';
import { GamesPane } from './GamesPane';
import { NightPane } from './NightPane';
import { NpcsPane } from './NpcsPane';
import { ReferencePane } from './ReferencePane';
import { ScriptPane } from './ScriptPane';
import { SeatPane } from './SeatPane';
import { SeatsPane } from './SeatsPane';
import { SelectionPane } from './SelectionPane';
import { SettingsPane } from './SettingsPane';
import { TokenPane } from './TokenPane';

/** Whichever pane is open, if any. Only one ever is. */
export const Panes = () => {
  const pane = useUi((state) => state.pane);
  switch (pane?.kind) {
    case 'seats':
      return <SeatsPane />;
    case 'script':
      return <ScriptPane />;
    case 'npcs':
      return <NpcsPane />;
    case 'selection':
      return <SelectionPane />;
    case 'night':
      return <NightPane />;
    case 'reference':
      return <ReferencePane />;
    case 'games':
      return <GamesPane />;
    case 'settings':
      return <SettingsPane />;
    case 'seat':
      return <SeatPane key={pane.seatId} seatId={pane.seatId} />;
    case 'token':
      return <TokenPane key={pane.seatId} seatId={pane.seatId} />;
    case 'bluff':
      return <BluffPane key={pane.index} index={pane.index} />;
    default:
      return null;
  }
};

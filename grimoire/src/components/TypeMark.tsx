import { typeIcon } from '../pack/rules';
import { usePack } from '../store/hooks';
import { shapeOf, teamStyle } from './paint';

/**
 * What stands for a type where colour must not be all that tells types apart: the pack's own
 * picture of the type, or for a type with none a plain shape, by its place in the pack. It is on
 * the page always and seen only where Settings asks (`data-shapes` on the root).
 */
export const TypeMark = ({ team }: { team: string | null | undefined }) => {
  const pack = usePack();
  const icon = typeIcon(pack, team);
  return (
    <i
      className="type-shape"
      data-shape={icon ? undefined : shapeOf(pack, team)}
      data-pictured={icon ? true : undefined}
      style={teamStyle(pack, team)}
      aria-hidden="true"
    >
      {icon && <img src={icon} alt="" draggable={false} />}
    </i>
  );
};

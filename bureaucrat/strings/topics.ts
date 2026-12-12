export const KIND_NAMES: Record<string, string> = {
  plan: 'A plan',
  contingency: 'A contingency',
  read: 'A read',
  bluff: 'A bluff',
  mistake: 'A mistake',
  good_play: 'Good play',
  outcome: 'An outcome',
};

export const KIND_HINTS: Record<string, string> = {
  plan: 'What a player set out to do, over more than one step',
  contingency: 'What a player had ready in case something happened',
  read: 'A judgement of another player, and what it rested on',
  bluff: 'A false story, and how it was kept up',
  mistake: 'A choice that cost the player or their team',
  good_play: 'A choice that helped, and why',
  outcome: 'How something a player did turned out',
};

export const COVER_NAMES: Record<string, string> = {
  socials: 'Socials',
  mechanics: 'Mechanics',
  strategy: 'Strategic planning',
  deception: 'Interesting deception',
  information: 'Handling information',
  voting: 'Nominations and votes',
  storytelling: 'Storytelling',
};

export const opened = (thread: bigint): string => `Opened <#${thread}>.`;
export const title = (brief: string): string => `### 📝 ${brief}`;
export const unset = '*not said yet*';
export const scope = (kind: string | null, span: string | null, covers: string[]): string =>
  [
    `**Kind** ${kind ? (KIND_NAMES[kind] ?? kind) : unset}`,
    `**When** ${span ?? unset}`,
    `**Covers** ${covers.length > 0 ? covers.map((cover) => COVER_NAMES[cover] ?? cover).join(', ') : unset}`,
  ].join('\n');
export const count = (n: number): string => (n === 1 ? '1 annotation so far.' : `${n} annotations so far.`);
export const how = (bot: string): string =>
  `-# Talk here freely: only what you mark is kept. Begin a message with <@${bot}> \`annotate\` to make it an annotation. ` +
  `Forward messages of the game in first and it takes them with it; a link to a message works too. ` +
  `Reply to an annotation with another to add to the same thought. Or right-click any message of the game → Apps → Add to Topic.`;
export const pickKind = 'What kind of annotation is this?';
export const pickCovers = 'What does it cover?';
export const whenButton = 'Day or phase…';
export const briefButton = 'Edit brief…';
export const whenTitle = 'When in the game';
export const whenLabel = 'Day, phase or stretch';
export const whenHint = 'Day 2, Night 3, Days 1 to 3, the whole game';
export const briefTitle = 'What this topic is about';
export const briefLabel = 'Brief';

export const addTitle = (count: number): string =>
  count === 1 ? 'Add this message to a topic' : `Add this message to one of ${count} topics`;
export const addPick = 'Pick the topic';
export const addModal = 'Add to topic';
export const addLabel = 'What does it show?';
export const addHint = 'Optional. Leave it empty to add the message alone.';
export const added = (thread: bigint): string => `Added to <#${thread}>.`;
export const addedLine = (name: string, link: string, comment: string): string =>
  `📎 **${name}** added ${link}${comment ? `\n${comment}` : ''}`;

export const manageTitle = '### Topics';
export const manageBody = (roles: string): string =>
  `Who may open topics on ended games, set their scope and annotate in them.\n**Roles** ${roles}\n` +
  `-# With none picked, anyone who can see the archive may. Managers always may. What is typed in a topic's thread without being marked is never kept, whoever types it.`;
export const manageEveryone = '*everyone*';
export const managePick = 'Roles that may take part';

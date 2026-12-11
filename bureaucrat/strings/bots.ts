/** Bot seats (ADR-008): programs that play through the interface, and the Managers who register them. */

export const tab = 'Bots';

export const adminHeading = '### Bots';
export const adminAbout =
  "A bot is a program that plays a seat through Bureaucrat's interface. It has no Discord account: register it here, give its owner the token, and a game's Storytellers can then add it as a Player (Signups → Members).";
export const adminNone = '*No bots registered.*';
export const adminLine = (name: string, hasToken: boolean, since: number) =>
  `**${name}** · ${hasToken ? 'token issued' : '*no valid token*'} · registered <t:${since}:d>`;

export const registerButton = 'Register…';
export const registerTitle = 'Register a bot';
export const registerName = 'Name';
export const pick = 'Pick a bot…';
export const tokenButton = 'New token';
export const retireButton = 'Retire';

export const token = (name: string, value: string) =>
  [
    `**${name}**'s token, shown this once:`,
    `\`\`\`\n${value}\n\`\`\``,
    '-# Whoever holds it plays as this bot. A new token replaces it.',
  ].join('\n');
export const retired = (name: string) => `**${name}** is retired: its token is void and it is offered to no new game.`;

/** How a bot is written where a person would be mentioned. */
export const named = (name: string) => `**${name}**`;
export const unknown = '**a bot**';

export const addPick = 'Add a bot as a Player';
export const addDescription = 'Bot';

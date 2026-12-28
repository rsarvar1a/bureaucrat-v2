// The conversation: one loop in the browser, straight to the API with the user's own key. The model
// talks, and where it wants the timeline continued it calls a tool, which grafts a branch onto the
// tree as a proposal. Nothing leaves this page except the requests to the API.

import Anthropic from '@anthropic-ai/sdk';
import { create } from 'zustand';
import { describe } from '../engine/mutate';
import { graft, tag } from '../engine/tree';
import { scriptOf } from '../pack/script';
import { useStore } from '../store';
import { lookUp, stateText, systemPrompt } from './context';
import { resolveStep, startOf, STEP_KINDS, type Step } from './steps';
import { remembered } from './vault';

export const MODELS = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5' },
  { id: 'claude-fable-5-2', label: 'Claude Fable 5.2' },
] as const;
/** Where a request the model declines is run again on another model by the API itself. */
const FALLBACKS = new Set<string>(['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-fable-5-2']);
const MODEL_KEY = 'feynmann.assistant.model';
const MAX_ROUNDS = 12;

type Param = Anthropic.Beta.BetaMessageParam;

/** What the panel draws. A proposal is the nodes one turn added, in order, from the state they follow. */
export type Item =
  | { kind: 'user'; text: string }
  | { kind: 'assistant'; text: string }
  | { kind: 'proposal'; from: string; ids: string[] }
  | { kind: 'info'; text: string }
  | { kind: 'error'; text: string };

type Assistant = {
  /** In memory only: see `vault.ts` for what is kept. */
  apiKey: string | null;
  /** Whether a key is kept on this device, encrypted (`vault.ts`). */
  kept: boolean;
  setKept: (kept: boolean) => void;
  model: string;
  items: Item[];
  history: Param[];
  busy: boolean;
  setKey: (apiKey: string | null) => void;
  setModel: (model: string) => void;
  send: (text: string) => Promise<void>;
  stop: () => void;
  clear: () => void;
};

const keptModel = (): string => {
  const kept = typeof localStorage === 'undefined' ? null : localStorage.getItem(MODEL_KEY);
  return MODELS.some((m) => m.id === kept) ? kept! : MODELS[0].id;
};

const TOOLS: Anthropic.Beta.BetaToolUnion[] = [
  {
    name: 'propose_steps',
    description:
      "Add steps to the timeline as a proposal: a branch that the user may make the main line. It begins where from says (the user's cursor unless told otherwise). Steps apply in order, each to the state the one before left. Returns what each step did and the state after. If any step cannot be resolved, none is applied.",
    eager_input_streaming: true,
    input_schema: {
      type: 'object',
      properties: {
        steps: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              do: {
                type: 'string',
                enum: [...STEP_KINDS],
                description:
                  "clock: move to night, day or dusk. act: a player uses a modelled action of an ability. note: something said or learned that changes no state. nominate: player nominates target_player. vote: the players in targets vote on the open nomination, which closes it. execute: the day's execution, of whoever is on the block, or of player. leave: a player leaves the game. add: seat a new player, or, with a character the Storyteller holds (a Fabled, a Loric), put that on the table. swap: two players trade seats (player, target_player). table: lay the whole table at once from seats, before the first night. pick: take another of the consistent arrangements of fields the state lists, by option.",
              },
              player: {
                type: 'string',
                description:
                  'Who acts or is affected, by name (act, nominate, execute, leave, swap). act: "Storyteller" for an ability the Storyteller holds.',
              },
              character: {
                type: 'string',
                description:
                  'act: which ability of the player, when not their own character. add: the character. note: who the note is about.',
              },
              action: { type: 'string', description: 'act: the action id, when the ability has more than one.' },
              target_player: {
                type: 'string',
                description: 'act: the player chosen. nominate: who is nominated. swap: the other player.',
              },
              target_character: { type: 'string', description: 'act: the character chosen.' },
              targets: {
                type: 'array',
                items: { type: 'string' },
                description:
                  'act: every player chosen, in order, when more than one is. vote: everyone who votes (none: the vote closes with no votes).',
              },
              with: {
                type: 'array',
                description:
                  'act, at night: the other abilities that share this place on the night sheet (two of one character). They are one tick, so each is given here with its own choices, and none is a step of its own.',
                items: {
                  type: 'object',
                  properties: {
                    player: {
                      type: 'string',
                      description: 'Who holds it ("Storyteller" for one the Storyteller holds).',
                    },
                    character: {
                      type: 'string',
                      description: 'Which ability of theirs, when not their own character.',
                    },
                    action: { type: 'string' },
                    target_player: { type: 'string' },
                    target_character: { type: 'string' },
                    targets: { type: 'array', items: { type: 'string' } },
                    option: { type: 'integer' },
                  },
                  required: ['player'],
                },
              },
              storyteller: {
                type: 'array',
                description:
                  'Any step: the Storyteller\'s choices inside it, for abilities the step sets off that are marked "storyteller chooses".',
                items: {
                  type: 'object',
                  properties: {
                    player: { type: 'string', description: 'Whose ability asks.' },
                    character: {
                      type: 'string',
                      description: 'Which ability of theirs, when not their own character.',
                    },
                    action: { type: 'string', description: 'Which choice, when the ability asks for more than one.' },
                    target_player: { type: 'string' },
                    targets: {
                      type: 'array',
                      items: { type: 'string' },
                      description:
                        'Every player chosen, in order, when the choice is of more than one. None: declined.',
                    },
                    ask: {
                      type: 'string',
                      description:
                        'Instead of player: one of the numbered alternatives the state lists, by the name it gives ("Name/part/registers/Other", "Name/part/prevent", "Name/answers"), with option.',
                    },
                    option: { type: 'integer', description: 'With ask: which alternative, from 1.' },
                    target_character: { type: 'string' },
                  },
                },
              },
              to: { type: 'string', enum: ['night', 'day', 'dusk'] },
              name: { type: 'string', description: 'add: what the new player is called.' },
              text: { type: 'string', description: 'note: what happened, in a sentence. table: what to call it.' },
              seats: {
                type: 'array',
                description: 'table: every seat, in seat order.',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    character: { type: 'string' },
                  },
                  required: ['name'],
                },
              },
              option: {
                type: 'integer',
                description:
                  "pick: the number of the arrangement, as the state lists them. act: which of an action's alternatives the Storyteller takes, when it ends in one.",
              },
            },
            required: ['do'],
          },
        },
        from: {
          type: ['string', 'integer'],
          description:
            'Where the steps go. "cursor": a new branch from the state the user is looking at. "start": a new branch from the empty table, before any step. A number N: a new branch after step N of the user\'s line, as numbered in "Steps so far" (0 is the start). "branch": carry on the branch this turn has been building. Left out: "branch" if this turn has built one, else "cursor".',
        },
        label: { type: 'string', description: 'A few words naming a new branch, shown on it in Variations.' },
      },
      required: ['steps'],
    },
  },
  {
    name: 'get_state',
    description:
      "The state at the end of the branch this turn has built, or at the user's cursor if it has built none.",
    eager_input_streaming: true,
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'look_up_character',
    description: 'One character in full: ability, almanac, modelled actions and night reminders.',
    eager_input_streaming: true,
    input_schema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
  },
];

/** The steps from the start to a node, as the timeline heads them. */
const stepsTo = (id: string): string[] => {
  const { tree, at, pack } = useStore.getState(),
    out: string[] = [];
  for (let node = tree.nodes[id]; node?.parent && node.mutation; node = tree.nodes[node.parent])
    out.unshift(describe(at(tree, node.parent), node.mutation, pack));
  return out;
};
const stateAt = (id: string): string => {
  const { tree, at, pack } = useStore.getState();
  return stateText(at(tree, id), pack, stepsTo(id));
};

let running: { abort: () => void } | null = null;

export const useAssistant = create<Assistant>((set, get) => {
  const show = (item: Item) => set((s) => ({ items: [...s.items, item] }));
  // Text arrives in pieces: they join the reply being written, or begin one.
  const say = (delta: string) =>
    set((s) => {
      const last = s.items.at(-1);
      return last?.kind === 'assistant'
        ? { items: [...s.items.slice(0, -1), { kind: 'assistant', text: last.text + delta }] }
        : { items: [...s.items, { kind: 'assistant', text: delta }] };
    });

  // One turn's tools share where its branch has got to.
  const toolsFor = (anchor: string) => {
    let tip: string | null = null;
    const propose = (input: {
      steps?: unknown;
      restart?: unknown;
      from?: unknown;
      label?: unknown;
    }): { text: string; failed: boolean } => {
      if (!Array.isArray(input.steps) || input.steps.length === 0)
        return { text: 'steps must be a list with at least one step.', failed: true };
      const { at, pack } = useStore.getState();
      let tree = useStore.getState().tree;
      const cursor = tree.nodes[anchor] ? anchor : tree.cursor,
        built = tip && tree.nodes[tip] ? tip : null;
      const begin = startOf(tree, cursor, built, input.restart === true ? 'cursor' : input.from);
      if (typeof begin !== 'string') return { text: begin.error, failed: true };
      const start = begin;
      let parent = start;
      const ids: string[] = [],
        did: string[] = [];
      for (const [n, step] of (input.steps as Step[]).entries()) {
        const before = at(tree, parent),
          resolved = resolveStep(before, pack, step && typeof step === 'object' ? step : {});
        if (!resolved.ok)
          return {
            text:
              'Step ' + (n + 1) + ' could not be resolved: ' + resolved.error + '. Nothing in this call was applied.',
            failed: true,
          };
        const grafted = graft(tree, parent, resolved.mutation);
        tree = grafted.tree;
        ids.push(grafted.id);
        parent = grafted.id;
        did.push(
          n +
            1 +
            '. ' +
            describe(before, resolved.mutation, pack) +
            ' => ' +
            (at(tree, parent).log.join(' ') || 'no change'),
        );
      }
      const label = typeof input.label === 'string' ? input.label : '';
      if (label.trim() && start !== built && ids[0] && !tree.nodes[ids[0]]?.tag) tree = tag(tree, ids[0], label);
      useStore.setState({ tree });
      // A call that carries on the branch adds to the card that shows it.
      const continues = start === tip;
      set((s) => {
        const last = s.items.at(-1);
        return continues && last?.kind === 'proposal'
          ? { items: [...s.items.slice(0, -1), { ...last, ids: [...last.ids, ...ids] }] }
          : { items: [...s.items, { kind: 'proposal', from: start, ids }] };
      });
      tip = parent;
      return { text: did.join('\n') + '\n\nState after:\n' + stateAt(parent), failed: false };
    };
    return (name: string, input: unknown): { text: string; failed: boolean } => {
      const args = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
      if (name === 'propose_steps') return propose(args);
      if (name === 'get_state')
        return {
          text: stateAt(tip && useStore.getState().tree.nodes[tip] ? tip : useStore.getState().tree.cursor),
          failed: false,
        };
      if (name === 'look_up_character') return { text: lookUp(useStore.getState().pack, args['name']), failed: false };
      return { text: 'There is no tool called ' + name + '.', failed: true };
    };
  };

  return {
    apiKey: null,
    kept: typeof localStorage !== 'undefined' && remembered(localStorage),
    setKept: (kept) => set({ kept }),
    model: keptModel(),
    items: [],
    history: [],
    busy: false,
    setKey: (apiKey) => set({ apiKey }),
    setModel: (model) => {
      try {
        localStorage.setItem(MODEL_KEY, model);
      } catch {
        /* storage shut: the choice holds for the session */
      }
      set({ model });
    },
    clear: () => set({ items: [], history: [] }),
    stop: () => running?.abort(),
    send: async (text) => {
      const { apiKey, model, busy } = get();
      if (!apiKey || busy || !text.trim()) return;
      const { tree, pack } = useStore.getState(),
        anchor = tree.cursor;
      // The key goes to the API from this page and nowhere else; the SDK asks that this be said out loud.
      const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
      const system = systemPrompt(pack, scriptOf(pack, tree.script));
      const history: Param[] = [
        ...get().history,
        { role: 'user', content: text.trim() + '\n\n<state where="at the cursor">\n' + stateAt(anchor) + '\n</state>' },
      ];
      const run = toolsFor(anchor);
      set({ busy: true });
      show({ kind: 'user', text: text.trim() });
      try {
        for (let round = 0; round < MAX_ROUNDS; round += 1) {
          const stream = client.beta.messages.stream({
            model,
            max_tokens: 64000,
            // Unchanging for a rulepack and script, so later turns read it from the cache.
            system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
            tools: TOOLS,
            messages: history,
            output_config: { effort: 'medium' },
            ...(FALLBACKS.has(model)
              ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
              : {}),
          });
          running = stream;
          stream.on('text', say);
          const reply = await stream.finalMessage();
          history.push({ role: 'assistant', content: reply.content });
          if (reply.stop_reason === 'refusal') {
            show({
              kind: 'error',
              text:
                'The model declined this request' +
                (reply.stop_details?.type === 'refusal' && reply.stop_details.explanation
                  ? ': ' + reply.stop_details.explanation
                  : '.'),
            });
            break;
          }
          if (reply.stop_reason === 'max_tokens') {
            show({
              kind: 'error',
              text: 'The reply was cut off at its length limit; anything it was in the middle of proposing was not applied.',
            });
            break;
          }
          if (reply.stop_reason !== 'tool_use') break;
          // Every call of the reply is answered in one message, in order.
          const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
          for (const block of reply.content) {
            if (block.type !== 'tool_use') continue;
            const out = run(block.name, block.input);
            if (block.name === 'look_up_character')
              show({
                kind: 'info',
                text: 'Looked up ' + String((block.input as { name?: unknown } | null)?.name ?? 'a character') + '.',
              });
            results.push({
              type: 'tool_result',
              tool_use_id: block.id,
              content: out.text,
              ...(out.failed ? { is_error: true } : {}),
            });
          }
          history.push({ role: 'user', content: results });
          if (round === MAX_ROUNDS - 1)
            show({ kind: 'error', text: 'Stopped after ' + MAX_ROUNDS + ' rounds of tool calls.' });
        }
        set({ history });
      } catch (error) {
        // What was said before the failure is kept out of the history, so the next message starts clean.
        if (error instanceof Anthropic.APIUserAbortError) show({ kind: 'info', text: 'Stopped.' });
        else if (error instanceof Anthropic.AuthenticationError)
          show({ kind: 'error', text: 'The API rejected the key. Check it, or enter another.' });
        else if (error instanceof Anthropic.PermissionDeniedError)
          show({ kind: 'error', text: 'This key may not use that model: ' + error.message });
        else if (error instanceof Anthropic.RateLimitError)
          show({ kind: 'error', text: 'Rate limited. Wait a little and send again.' });
        else if (error instanceof Anthropic.APIConnectionError)
          show({ kind: 'error', text: 'Could not reach the API. Check the connection.' });
        else if (error instanceof Anthropic.APIError)
          show({ kind: 'error', text: 'The API answered ' + String(error.status) + ': ' + error.message });
        else show({ kind: 'error', text: error instanceof Error ? error.message : 'Something went wrong.' });
      } finally {
        running = null;
        set({ busy: false });
      }
    },
  };
});

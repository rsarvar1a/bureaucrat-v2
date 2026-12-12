import { test, expect } from 'bun:test';
import { resolveEventTemplate } from '../../../engine/discord/views/notify';
import {
  annotationOf,
  forwardsBefore,
  linksIn,
  mayAnnotate,
  threadName,
  COVERS,
  KINDS,
} from '../../../impl/discord/games/topics/rules';
import { TopicEvents, topicEvents } from '../../../impl/discord/views/topics/events';
import { COVER_NAMES, KIND_HINTS, KIND_NAMES } from '../../../strings/topics';

const BOT = '123';

test('only a message that begins by asking the bot to annotate is an annotation', () => {
  expect(annotationOf(BOT, '<@123> annotate she holds it back to test him')).toBe('she holds it back to test him');
  expect(annotationOf(BOT, '  <@!123>   Annotate: the tell is here')).toBe('the tell is here');
  // The text may be empty: the forwards before it are the whole of it.
  expect(annotationOf(BOT, '<@123> annotate')).toBe('');
  expect(annotationOf(BOT, '<@123>annotate\nsecond line')).toBe('second line');
});

test('talk in the thread is not an annotation', () => {
  expect(annotationOf(BOT, 'I think she was bluffing here')).toBeNull();
  expect(annotationOf(BOT, 'hey <@123> annotate this')).toBeNull();
  expect(annotationOf(BOT, '<@123> what do you think')).toBeNull();
  expect(annotationOf(BOT, '<@123> annotated it already')).toBeNull();
  expect(annotationOf(BOT, '<@999> annotate not for this bot')).toBeNull();
});

test('message links are found once each, in order', () => {
  const text =
    'see https://discord.com/channels/1/2/3 and https://ptb.discord.com/channels/1/4/5, again https://discord.com/channels/1/2/3';
  expect(linksIn(text)).toEqual([
    { guild: '1', channel: '2', message: '3' },
    { guild: '1', channel: '4', message: '5' },
  ]);
  expect(linksIn('no links, https://discord.com/channels/1/2 is a channel')).toEqual([]);
});

test('an annotation takes the forwards its author sent in just before it', () => {
  const forward = (message: string) => ({ channel: 'c', message });
  const earlier = [
    { author: 'amy', forwardOf: forward('3') },
    { author: 'ben', forwardOf: null }, // somebody else talking does not break the run
    { author: 'ben', forwardOf: forward('9') }, // nor do their forwards join it
    { author: 'amy', forwardOf: forward('2') },
    { author: 'amy', forwardOf: null }, // her own earlier message ends it
    { author: 'amy', forwardOf: forward('1') },
  ];
  expect(forwardsBefore('amy', earlier)).toEqual([forward('2'), forward('3')]);
  expect(forwardsBefore('cat', earlier)).toEqual([]);
});

test('a thread is named for its brief, on one line and within the limit', () => {
  expect(threadName('Amy tests\n  Ben before claiming')).toBe('📝 Amy tests Ben before claiming');
  expect(threadName('x'.repeat(400)).length).toBeLessThanOrEqual(100);
});

test('every kind and cover has its words', () => {
  for (const kind of KINDS) expect(KIND_NAMES[kind] && KIND_HINTS[kind], kind).toBeTruthy();
  for (const cover of COVERS) expect(COVER_NAMES[cover], cover).toBeTruthy();
});

test('the topic card subscribes to the label the handlers publish', () => {
  const topic = '00000000-0000-0000-0000-000000000001';
  for (const key of Object.keys(TopicEvents) as (keyof typeof TopicEvents)[]) {
    expect(resolveEventTemplate(TopicEvents[key], { topic }), key).toBe(topicEvents(topic)[key]);
  }
});

test('with no roles set anyone may annotate; with any set, one is needed, and a Manager needs none', () => {
  expect(mayAnnotate([], [1n], false)).toBe(true);
  expect(mayAnnotate([5n, 6n], [1n, 6n], false)).toBe(true);
  expect(mayAnnotate([5n, 6n], [1n, 2n], false)).toBe(false);
  expect(mayAnnotate([5n], [], true)).toBe(true);
});

/**
 * A topic's label, in both forms: the template for its card's own
 * subscription, the concrete label for the message handlers, which publish
 * from outside any view.
 */
export const TopicEvents = {
  Changed: 'topic::${topic}::changed',
} as const;

export const topicEvents = (topic: string) => ({
  Changed: `topic::${topic}::changed`,
});

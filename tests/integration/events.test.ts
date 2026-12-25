import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { eventSchema, eventsResponseSchema } from '@event-feedback/contracts';
import { createDatabaseFixture, createTestApp, type DatabaseFixture } from './helpers.js';

let fixture: DatabaseFixture;

beforeEach(() => {
  fixture = createDatabaseFixture();
});

afterEach(() => {
  fixture.dispose();
});

describe('GET /api/events', () => {
  it('lists the determined fictional seed events with contract fields only', async () => {
    const response = await request(createTestApp(fixture.db)).get('/api/events').expect(200);

    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.headers['x-request-id']).toBeTruthy();
    const body = eventsResponseSchema.parse(response.body);
    expect(body.events).toHaveLength(4);
    expect(body.events.map((event) => event.id)).toEqual([
      'evt-seed-001',
      'evt-seed-002',
      'evt-seed-003',
      'evt-seed-004',
    ]);
    expect(body.events[0]).toEqual({
      id: 'evt-seed-001',
      title: 'Community Tech Meetup',
      description:
        'An evening of short talks on web accessibility, local-first apps, and developer tooling.',
      eventDate: '2027-01-15',
    });
    for (const event of body.events) {
      expect(Object.keys(event).sort()).toEqual(['description', 'eventDate', 'id', 'title']);
      expect(eventSchema.parse(event).title.length).toBeGreaterThan(0);
    }
  });

  it('returns 200 with an empty list when no events are stored', async () => {
    const emptyFixture = createDatabaseFixture({ seed: false });
    try {
      const response = await request(createTestApp(emptyFixture.db)).get('/api/events').expect(200);
      expect(eventsResponseSchema.parse(response.body)).toEqual({ events: [] });
    } finally {
      emptyFixture.dispose();
    }
  });

  it('reflects persisted event rows rather than hard-coded fixtures', async () => {
    fixture.db
      .prepare('UPDATE events SET title = ? WHERE id = ?')
      .run('Renamed Community Meetup', 'evt-seed-001');
    const response = await request(createTestApp(fixture.db)).get('/api/events').expect(200);
    const body = eventsResponseSchema.parse(response.body);
    expect(body.events[0]?.title).toBe('Renamed Community Meetup');
  });
});

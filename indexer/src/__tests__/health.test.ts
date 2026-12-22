import { describe, expect, it, jest } from '@jest/globals';
import request from 'supertest';
jest.mock('../poller', () => ({
  getPollerHealth: () => ({
    isRunning: true,
    consecutiveFailures: 0,
    lastError: null,
    lastErrorAt: null,
    lastSuccessfulPollAt: null,
    eventsProcessed: 0,
  }),
}));

import app from '../server';
import { updateLastLedger } from '../health';

describe('GET /health', () => {
  it('should report starting and return 503 before processing a ledger', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({
      success: false,
      status: 'starting',
      lastLedger: null,
      cursorAge: null,
    });
  });

  it('should report healthy after processing a ledger', async () => {
    updateLastLedger(12345);

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('healthy');
    expect(response.body.success).toBe(true);
    expect(response.body.lastLedger).toBe(12345);
    expect(response.body.cursorAge).toBeGreaterThanOrEqual(0);
  });

  it('should track cursor age correctly', async () => {
    updateLastLedger(12346);

    // Wait a bit
    await new Promise(resolve => setTimeout(resolve, 100));

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.cursorAge).toBeGreaterThanOrEqual(100);
  });
});

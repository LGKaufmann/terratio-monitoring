import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

interface MonitoringRecordResponse {
  created: boolean;
  record: {
    id: string;
  };
}

const API_URL = process.env.TEST_API_URL ?? "http://localhost:3001";

test("GET /health responde correctamente", async () => {
  const response = await fetch(`${API_URL}/health`);
  const data = (await response.json()) as { status: string };

  assert.equal(response.status, 200);
  assert.equal(data.status, "ok");
});

test("GET /fields responde correctamente", async () => {
  const response = await fetch(`${API_URL}/fields`);
  const data = (await response.json()) as unknown[];

  assert.equal(response.status, 200);
  assert.equal(Array.isArray(data), true);
  assert.equal(data.length, 5);
});

test("POST multipart conserva UUID y foto en un reintento idempotente", async () => {
  const id = randomUUID();
  const bytes = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMQszUEAADxAIU9gPh7AAAAAElFTkSuQmCC",
    "base64"
  );
  const photo = new Blob([new Uint8Array(bytes)], { type: "image/png" });
  const createdAt = new Date().toISOString();

  function createBody() {
    const form = new FormData();
    form.set("id", id);
    form.set("fieldId", "1");
    form.set("pest", "Chinche");
    form.set("count", "15");
    form.set("createdAt", createdAt);
    form.set("photo", photo, "foto.png");
    return form;
  }

  const firstResponse = await fetch(`${API_URL}/monitoring-records`, {
    method: "POST",
    body: createBody(),
  });
  const firstData = (await firstResponse.json()) as MonitoringRecordResponse;
  assert.equal(firstResponse.status, 201);
  assert.equal(firstData.created, true);
  assert.equal(firstData.record.id, id);

  const secondResponse = await fetch(`${API_URL}/monitoring-records`, {
    method: "POST",
    body: createBody(),
  });
  const secondData = (await secondResponse.json()) as MonitoringRecordResponse;
  assert.equal(secondResponse.status, 200);
  assert.equal(secondData.created, false);
  assert.equal(secondData.record.id, id);

  const historyResponse = await fetch(`${API_URL}/fields/1/monitoring-records`);
  assert.equal(historyResponse.status, 200);
  const records = (await historyResponse.json()) as { id: string; photoPath: string }[];
  const matchingRecords = records.filter(record => record.id === id);
  assert.equal(matchingRecords.length, 1);

  const [saved] = matchingRecords;
  assert.ok(saved);
  const photoResponse = await fetch(`${API_URL}/${saved.photoPath}`);
  assert.equal(photoResponse.status, 200);
  assert.deepEqual(Buffer.from(await photoResponse.arrayBuffer()), bytes);
});

import assert from "node:assert/strict";
import test from "node:test";
import { createMonitoringSync } from "../src/services/monitoring-sync";
import type { MonitoringRecord } from "../src/types/monitoring-record";

const record: MonitoringRecord = {
  id: "c6bef63a-097a-4fab-9118-5b2003ad375c",
  fieldId: 4,
  pest: "Trips",
  count: 0,
  observation: "Observación original",
  createdAt: "2026-03-20T12:00:00.000Z",
  photo: new File(["bytes originales"], "foto.png", { type: "image/png" }),
  status: "pending",
};

function setup(send: (data: FormData) => Promise<Response>) {
  const records = new Map([[record.id, record]]);
  let online = true;
  const sync = createMonitoringSync({
    getRecords: async () => [...records.values()],
    saveRecord: async value => { records.set(value.id, value); },
    send,
    isOnline: () => online,
    withLock: task => task(),
  });
  return { records, sync, setOnline: (value: boolean) => { online = value; } };
}

test("una respuesta perdida conserva UUID, foto y fecha; un 200 en el reintento confirma el mismo registro", async () => {
  const accepted = new Set<string>();
  let attempts = 0;
  const harness = setup(async data => {
    const id = String(data.get("id"));
    assert.equal(id, record.id);
    assert.equal(data.get("fieldId"), "4");
    assert.equal(data.get("pest"), "Trips");
    assert.equal(data.get("count"), "0");
    assert.equal(data.get("createdAt"), record.createdAt);
    assert.equal(data.get("observation"), record.observation);
    const photo = data.get("photo");
    assert.ok(photo instanceof File);
    assert.equal(photo.type, "image/png");
    assert.deepEqual(await photo.arrayBuffer(), await record.photo?.arrayBuffer());

    const previous = accepted.has(id);
    accepted.add(id);
    attempts++;
    if (!previous) {
      harness.setOnline(false);
      // El servidor guardó la carga antes de que se cortara la respuesta.
      return new Response(new ReadableStream({ start: controller => controller.error(new TypeError("offline")) }), { status: 201 });
    }

    return Response.json({ record: { id }, created: false }, { status: 200 });
  });

  harness.setOnline(false);
  await harness.sync();
  assert.equal(attempts, 0);
  harness.setOnline(true);
  await harness.sync();
  assert.equal(attempts, 1);
  assert.equal(harness.records.get(record.id)?.status, "pending");
  assert.equal(harness.records.get(record.id)?.photo, record.photo);

  harness.setOnline(true);
  await harness.sync();
  assert.equal(attempts, 2);
  assert.equal(harness.records.get(record.id)?.status, "synced");
  await harness.sync();
  assert.equal(attempts, 2);
  assert.equal(accepted.size, 1);
});

test("solo un 200 o 201 con el UUID esperado marca el registro sincronizado", async () => {
  const responses = [
    Response.json({ record: { id: record.id } }, { status: 202 }),
    Response.json({ record: { id: "otro-id" } }, { status: 201 }),
    new Response("respuesta rota", { status: 200 }),
    Response.json({ message: "Conflicto" }, { status: 409 }),
    Response.json({ record: { id: record.id } }, { status: 201 }),
  ];
  const { sync, records } = setup(async () => responses.shift()!);

  for (let attempt = 0; attempt < 4; attempt++) {
    await sync();
    assert.equal(records.get(record.id)?.status, "error");
    assert.equal(records.get(record.id)?.photo, record.photo);
  }
  await sync();
  assert.equal(records.get(record.id)?.status, "synced");
});

test("comparte la ejecución y recoge una carga guardada mientras el envío está en curso", async () => {
  const started = Promise.withResolvers<void>();
  const finishFirst = Promise.withResolvers<void>();
  const submitted: string[] = [];
  const second = { ...record, id: "ab48e9e7-fd5b-401e-8f70-677aaca0785f" };
  const { sync, records } = setup(async data => {
    const id = String(data.get("id"));
    submitted.push(id);
    if (id === record.id) {
      started.resolve();
      await finishFirst.promise;
    }
    return Response.json({ record: { id } }, { status: 201 });
  });

  const running = sync();
  await started.promise;
  assert.equal(sync(), running);
  records.set(second.id, second);
  assert.equal(sync({ followUp: true }), running);
  finishFirst.resolve();

  await running;
  assert.deepEqual(submitted, [record.id, second.id]);
  assert.equal(records.get(second.id)?.status, "synced");
});

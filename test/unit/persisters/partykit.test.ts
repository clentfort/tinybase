import {createStore, Store} from 'tinybase';
import {Persister} from 'tinybase/persisters';
import {afterEach, beforeEach, describe, expect, test} from 'vitest';
import {mockPartyKit} from './common/mocks.ts';
import {pause} from '../common/other.ts';

describe('PartyKit Persister', () => {
  let location: string;
  let store: Store;
  let persister: Persister;

  beforeEach(async () => {
    mockPartyKit.beforeEach!();
    store = createStore();
    location = await mockPartyKit.getLocation();
    persister = await mockPartyKit.getPersister(store, location);
  });

  afterEach(async () => {
    await persister.destroy();
  });

  test('gets store', () => {
    expect(persister.getStore()).toEqual(store);
  });

  test('saves', async () => {
    store.setTables({t1: {r1: {c1: 1}}}).setValues({v1: 1});
    await persister.save();
    expect(await mockPartyKit.get(location)).toEqual([
      {t1: {r1: {c1: 1}}},
      {v1: 1},
    ]);
    expect(persister.getStats()).toEqual({loads: 0, saves: 1});
  });

  test('autoSaves', async () => {
    store.setTables({t1: {r1: {c1: 1}}}).setValues({v1: 1});
    await persister.startAutoSave();
    expect(await mockPartyKit.get(location)).toEqual([
      {t1: {r1: {c1: 1}}},
      {v1: 1},
    ]);
    expect(persister.getStats()).toEqual({loads: 0, saves: 1});

    store.setTables({t1: {r1: {c1: 1, c2: 2}}});
    await pause();
    expect(await mockPartyKit.get(location)).toEqual([
      {t1: {r1: {c1: 1, c2: 2}}},
      {v1: 1},
    ]);
    expect(persister.getStats()).toEqual({loads: 0, saves: 2});

    store.setValues({v1: 1, v2: 2});
    await pause();
    expect(await mockPartyKit.get(location)).toEqual([
      {t1: {r1: {c1: 1, c2: 2}}},
      {v1: 1, v2: 2},
    ]);
    expect(persister.getStats()).toEqual({loads: 0, saves: 3});
  });

  test('loads', async () => {
    await mockPartyKit.set(location, [{t1: {r1: {c1: 1}}}, {v1: 1}]);
    await persister.load();
    expect(store.getTables()).toEqual({t1: {r1: {c1: 1}}});
    expect(store.getValues()).toEqual({v1: 1});
    expect(persister.getStats()).toEqual({loads: 1, saves: 0});
  });

  test('autoLoads', async () => {
    await mockPartyKit.set(location, [{t1: {r1: {c1: 1}}}, {}]);
    await persister.startAutoLoad();
    await pause();
    expect(store.getTables()).toEqual({t1: {r1: {c1: 1}}});
    expect(persister.getStats()).toEqual({loads: 1, saves: 0});

    await mockPartyKit.set(location, [{t1: {r1: {c1: 2}}}, {}]);
    await pause();
    expect(store.getTables()).toEqual({t1: {r1: {c1: 2}}});
    expect(persister.getStats()).toEqual({loads: 2, saves: 0});
  });
});

import { describe, it, expect, beforeEach } from 'vitest';
import { QueueManager, type QueueItemConfig } from './queueManager';
import { makeTrack } from '../test/factories';

const config: QueueItemConfig = { transitionMode: 'mix', targetBpm: 120 };

describe('QueueManager', () => {
  let qm: QueueManager;

  beforeEach(() => {
    qm = new QueueManager();
  });

  describe('add', () => {
    it("appends with position 'end'", () => {
      qm.add(makeTrack('a'), 'end', config);
      qm.add(makeTrack('b'), 'end', config);
      expect(qm.getQueue().map(i => i.track.id)).toEqual(['a', 'b']);
    });

    it("prepends with position 'next'", () => {
      qm.add(makeTrack('a'), 'end', config);
      qm.add(makeTrack('b'), 'next', config);
      expect(qm.getQueue().map(i => i.track.id)).toEqual(['b', 'a']);
    });

    it('assigns unique ids and increments length', () => {
      const a = qm.add(makeTrack('a'), 'end', config);
      const b = qm.add(makeTrack('b'), 'end', config);
      expect(a.id).not.toBe(b.id);
      expect(qm.length).toBe(2);
    });
  });

  describe('createItem', () => {
    it('builds an item without enqueuing it', () => {
      const item = qm.createItem(makeTrack('a'), config);
      expect(item.track.id).toBe('a');
      expect(qm.length).toBe(0);
    });
  });

  describe('remove', () => {
    it('removes by id and returns the item', () => {
      const a = qm.add(makeTrack('a'), 'end', config);
      const removed = qm.remove(a.id);
      expect(removed?.id).toBe(a.id);
      expect(qm.length).toBe(0);
    });

    it('returns null for an unknown id', () => {
      expect(qm.remove('nope')).toBeNull();
    });
  });

  describe('reorder', () => {
    beforeEach(() => {
      qm.add(makeTrack('a'), 'end', config);
      qm.add(makeTrack('b'), 'end', config);
      qm.add(makeTrack('c'), 'end', config);
    });

    it('moves an item from one index to another', () => {
      qm.reorder(0, 2);
      expect(qm.getQueue().map(i => i.track.id)).toEqual(['b', 'c', 'a']);
    });

    it('is a no-op for equal indices', () => {
      qm.reorder(1, 1);
      expect(qm.getQueue().map(i => i.track.id)).toEqual(['a', 'b', 'c']);
    });

    it('is a no-op for out-of-bounds indices', () => {
      qm.reorder(0, 9);
      qm.reorder(-1, 1);
      expect(qm.getQueue().map(i => i.track.id)).toEqual(['a', 'b', 'c']);
    });
  });

  describe('shift / unshiftItem', () => {
    it('shifts items FIFO', () => {
      qm.add(makeTrack('a'), 'end', config);
      qm.add(makeTrack('b'), 'end', config);
      expect(qm.shift()?.track.id).toBe('a');
      expect(qm.shift()?.track.id).toBe('b');
      expect(qm.shift()).toBeNull();
    });

    it('unshifts an item to the front', () => {
      const a = qm.add(makeTrack('a'), 'end', config);
      qm.shift();
      qm.unshiftItem(a);
      expect(qm.getQueue()[0].track.id).toBe('a');
    });
  });

  describe('active item', () => {
    it('gets, sets, and clears the active item', () => {
      expect(qm.getActiveItem()).toBeNull();
      const item = qm.createItem(makeTrack('a'), config);
      qm.setActiveItem(item);
      expect(qm.getActiveItem()?.id).toBe(item.id);
      qm.clearActiveItem();
      expect(qm.getActiveItem()).toBeNull();
    });
  });

  describe('getNextTrack', () => {
    it('prioritises the active item, then the queue head, then null', () => {
      expect(qm.getNextTrack()).toBeNull();
      qm.add(makeTrack('queued'), 'end', config);
      expect(qm.getNextTrack()?.id).toBe('queued');
      qm.setActiveItem(qm.createItem(makeTrack('active'), config));
      expect(qm.getNextTrack()?.id).toBe('active');
    });
  });

  describe('getQueue immutability', () => {
    it('returns a copy that does not mutate internal state', () => {
      qm.add(makeTrack('a'), 'end', config);
      const copy = qm.getQueue();
      copy.pop();
      expect(qm.length).toBe(1);
    });
  });

  describe('isEmpty / clear', () => {
    it('reports empty only when queue and active item are both empty', () => {
      expect(qm.isEmpty).toBe(true);
      qm.setActiveItem(qm.createItem(makeTrack('a'), config));
      expect(qm.isEmpty).toBe(false);
    });

    it('clear() resets queue and active item', () => {
      qm.add(makeTrack('a'), 'end', config);
      qm.setActiveItem(qm.createItem(makeTrack('b'), config));
      qm.clear();
      expect(qm.isEmpty).toBe(true);
      expect(qm.length).toBe(0);
    });
  });
});

#pragma once
#include <stdint.h>

struct DoorState {
  bool closed = false, locked = true, alarm = false;
  uint32_t openedAt = 0;

  DoorState(uint32_t alarmDelay, uint32_t unlockWindow)
      : alarmDelay(alarmDelay), unlockWindow(unlockWindow) {}

  void begin(bool pressed, uint32_t now) {
    closed = raw = pressed;
    locked = true;
    alarm = false;
    openedSinceUnlock = !pressed;
    changedAt = openedAt = unlockedAt = now;
  }

  bool unlock(uint32_t now) {
    if (!closed || !locked || alarm) return false;
    locked = false;
    openedSinceUnlock = false;
    unlockedAt = now;
    return true;
  }

  void update(bool pressed, uint32_t now) {
    if (pressed != raw) { raw = pressed; changedAt = now; }
    if (now - changedAt >= 50 && closed != raw) {
      closed = raw;
      if (!closed) {
        openedAt = now;
        openedSinceUnlock = true;
      }
    }
    alarm = !closed && now - openedAt >= alarmDelay;
    if (closed && !locked && now - changedAt >= 500 &&
        (openedSinceUnlock || now - unlockedAt >= unlockWindow)) locked = true;
  }

 private:
  bool raw = false, openedSinceUnlock = false;
  uint32_t changedAt = 0, unlockedAt = 0;
  const uint32_t alarmDelay, unlockWindow;
};

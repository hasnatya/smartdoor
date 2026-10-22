#include <cassert>
#include <iostream>
#include "../firmware/SmartDoor/DoorState.h"

int main() {
  DoorState d(300000, 8000);
  d.begin(true, 0);
  assert(d.closed && d.locked && !d.alarm);
  assert(d.unlock(1000));
  d.update(true, 8999); assert(!d.locked);
  d.update(true, 9000); assert(d.locked);
  assert(d.unlock(10000));
  d.update(false, 11000);
  d.update(false, 11049); assert(d.closed); // Debounce.
  d.update(false, 11050); assert(!d.closed && !d.locked);
  d.update(false, 311049); assert(!d.alarm);
  d.update(false, 311050); assert(d.alarm && !d.locked);
  assert(!d.unlock(311051)); // An alarm must not reset through an access scan.
  d.update(true, 312000);
  d.update(true, 312050); assert(d.closed && !d.alarm && !d.locked);
  d.update(true, 312500); assert(d.locked);

  // A short contact bounce must not shorten the eight-second access window.
  d.begin(true, 0); d.unlock(1000);
  d.update(false, 1100); d.update(true, 1110); d.update(true, 1700);
  assert(d.closed && !d.locked);

  // Releasing the door sensor must never authorize a servo unlock.
  d.begin(true, 0); d.update(false, 100); d.update(false, 150);
  assert(!d.closed && d.locked);

  // millis() wraps after about 49 days; elapsed-time subtraction remains valid.
  const uint32_t boot = 0xFFFF0000U;
  d.begin(false, boot);
  d.update(false, boot + 299999U); assert(!d.alarm);
  d.update(false, boot + 300000U); assert(d.alarm);
  d.update(true, boot + 300100U); d.update(true, boot + 300150U);
  assert(d.closed && !d.alarm);
  d.update(true, boot + 300600U); assert(d.locked);
  std::cout << "PASS: debounce, unlock timeout, 5-minute alarm, close/reset, contact bounce, timer rollover\n";
}

"""Small in-memory rate limiter (per process). Fine for one server / one worker.
If you run several workers or servers, enforce limits at the proxy or use Redis instead."""
import time
from collections import defaultdict, deque

from fastapi import HTTPException, status


class RateLimiter:
    def __init__(self, max_events: int, window_seconds: int):
        self.max, self.window = max_events, window_seconds
        self.events: dict[str, deque] = defaultdict(deque)

    def _prune(self, key: str, now: float) -> deque:
        q = self.events[key]
        while q and now - q[0] > self.window:
            q.popleft()
        if not q:
            self.events.pop(key, None)
        return q

    def check(self, key: str) -> None:
        """Raise 429 if `key` already used up its allowance (does not record anything)."""
        now = time.monotonic()
        q = self._prune(key, now)
        if len(q) >= self.max:
            retry = int(self.window - (now - q[0])) + 1
            raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many attempts. Please try again later.",
                                headers={"Retry-After": str(retry)})

    def record(self, key: str) -> None:
        self.events[key].append(time.monotonic())

    def clear(self, key: str) -> None:
        self.events.pop(key, None)

    def reset(self) -> None:
        self.events.clear()


login_by_account = RateLimiter(max_events=5, window_seconds=300)   # failed logins per IP + email
login_by_ip = RateLimiter(max_events=30, window_seconds=300)       # failed logins per IP (any email)
register_by_ip = RateLimiter(max_events=10, window_seconds=3600)   # sign-ups per IP

feedback_by_user = RateLimiter(max_events=5, window_seconds=3600)    # feedback messages per student per hour

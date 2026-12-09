# Strategy

The gate is correctness on every hidden case; the ranking is CPU time. The design serves both.

**Correctness first.** The semantics were pinned down from the kit's own examples before any
optimising: non-integer amounts (2.5, 0.001) count for nothing, string/boolean/null amounts
count for nothing, lookalike keys count for nothing, and the sum is exact past 2^53 (float
arithmetic provably fails the public p2 case). The finished program was verified against all
four public examples byte-for-byte, against 400 randomised adversarial files with tracked
ground truth (escaped-quote keys, the one-key-that-looks-like-two-fields key from the rules,
`"amount": 5` inside string values, ±(2^53−1) amounts), and against an independent Python
computation on a 64 MiB input.

**Then speed.** A full JSON.parse per line pays for building every object and string. Here a
line costs one native byte-pattern search when it has no amount field, and a search plus a
short validation and digit scan when it does. No per-line allocations; the only BigInt work is
an occasional flush of the running total. Measured locally: the 2 MiB public case runs in
~0.19 s end to end (cap 2.4 s), and a full 64 MiB input in ~0.63 s including interpreter start.

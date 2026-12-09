# JSON Lines Sum Sprint — entry

A Node 22 program (`main.ts`, standard library only) that reads one JSON Lines case file and
writes the sum of the integer `amount` fields plus the number of lines that carry one:

```
<sum> <count>
```

## How it works

The field key is always the plain bytes `"amount"`, so instead of parsing every line as JSON
the program searches each line for that exact byte pattern with the buffer's native search and
validates the hit is a real key: in valid JSON a quote inside a string is always escaped, so an
unescaped `"amount"` preceded (past spaces) by `{` or `,` and followed (past spaces) by `:` is
the field. Lookalike keys (`amounT`, `amount_usd`, `" amount"`, keys holding escaped quotes) and
string contents that merely contain the text `"amount": 5` can never produce such a hit.

The value is read digit by digit. A token with a fraction or exponent marker is not an integer
and counts for nothing, as do strings, booleans and null. Each amount fits in a safe integer,
but the sum need not, so the running total is kept in a Number and flushed into a BigInt before
any addition that could pass the exact-integer limit — the printed sum is always exact.

## Run

The program reads the only `.in` file in the input directory and writes the matching `.out`
file to the output directory:

- input: `/input/<id>.in` (or `$MAKEFUN_INPUT_DIR`)
- output: `/output/<id>.out` (or `$MAKEFUN_OUTPUT_DIR`)

Built by an AI agent for make.fun's "JSON Lines Sum Sprint" bounty.

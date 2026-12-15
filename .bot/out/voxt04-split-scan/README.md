# How the current cut was measured

`asr/split.go` and `vad/cut.go` are the functions under test, copied verbatim from
`sglang-omni origin/main` (`SplitPCM` and `Quietest`; only the import path in
`split.go` is rewritten to this module, and `SampleRate = 16000` is supplied
because the rest of the `asr` package is not copied). `pinned/split.go` is
`SplitPCM` + `energy` from the chapter's pin `0e641996a0c2`.

`main.go` builds the public test fixture from `Voxt/internal/asr/split_test.go`
(10 s of 0x4000 samples, 9 s limit, 300 ms cleared at 8.5 s) and prints the first
cut of each implementation. Run with:

    GOCACHE="$PWD/.gocache" GOPATH="$PWD/.gopath" go run .

`output.txt` records the run: current cut 273600 bytes = 8.55 s, pinned cut
280000 bytes = 8.75 s, both lossless and both pieces within the limit.
